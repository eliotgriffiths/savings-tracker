// v7.2.1 regression tests: sheets and trays stop at their ends (no bounce); the handle floats over
// the rows (no strip behind it); the "changes since your last backup" reminder counts changes only,
// stays quiet with a backup set up and resets on a backup; Charts: one Customise; Customise is a
// shorter tray. v8.2.0 (charts round 2) drew the charts as SVG without the library, so pan, pinch
// and their gestures are gone, and the three tabs became four parts: those checks say so.
// Run from the repo root: npm install jsdom && TZ=Australia/Brisbane node tests/v7_2_1.test.js
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const FIXTURE = fs.readFileSync(path.join(__dirname, "export", "fixture.js"), "utf8");
const NOW = new Date("2026-11-16T08:30:00+10:00").getTime();
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", e => errors.push(String(e.message || e)));
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
  beforeParse(w) {
    const RD = w.Date;
    class MD extends RD { constructor(...a) { if (!a.length) super(NOW); else super(...a); } static now() { return NOW; } }
    MD.UTC = RD.UTC; MD.parse = RD.parse; w.Date = MD;
    w.fetch = () => Promise.reject(new Error("offline (test)"));
    w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
    w.__scrolls = 0; w.scrollTo = () => { w.__scrolls++; }; w.Element.prototype.scrollIntoView = () => {};
    Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
    Object.defineProperty(w, "innerHeight", { value: 844, configurable: true, writable: true });
    // Eliot's phone: the reminder had counted 50 redraws
    w.localStorage.setItem("vault_tx_since_export", "50");
  },
});
const w = dom.window, d = w.document;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const E = s => w.eval(s);
const J = s => JSON.parse(E(`JSON.stringify(${s})`));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const $ = id => d.getElementById(id);
const isOpen = id => { const el = $(id); return !!el && !el.classList.contains("hidden"); };
const txt = id => ($(id)?.textContent || "").replace(/\s+/g, " ").trim();
const css = [...d.querySelectorAll("style")].map(s => s.textContent).join("\n");
const touch = (el, type, pts, changed) => {
  const ev = new w.Event(type, { bubbles: true, cancelable: true });
  ev.touches = pts.map(([x, y]) => ({ clientX: x, clientY: y }));
  ev.changedTouches = (changed || pts).map(([x, y]) => ({ clientX: x, clientY: y }));
  el.dispatchEvent(ev); return ev;
};

setTimeout(async () => {
  try {
    // ── the backup reminder ────────────────────────────────────────────────────────────────
    ok(E(`localStorage.getItem("vault_tx_since_export")`) === "0", "the count left from counting redraws is cleared once");
    E(FIXTURE);
    E(`_dataVersion++; _invalidateYearCache(); document.getElementById("welcome-modal")?.classList.add("hidden");
       window.__toasts = []; toast = (m, k) => { window.__toasts.push(m); };
       gdLinked = false; nasLinked = false; localFileLinked = false; localStorage.removeItem("vault_gd_v1");`);
    ok(E(`fsapiSupported()`) === false, "(this browser can't save files, like an iPhone)");
    for (let i = 0; i < 25; i++) E(`render()`);
    ok(E(`localStorage.getItem("vault_tx_since_export")`) === "0", "redraws don't count");
    for (let i = 0; i < 10; i++) E(`saveAndRender(null)`);
    ok(E(`localStorage.getItem("vault_tx_since_export")`) === "10" && E(`__toasts.some(t => /^10 changes since your last backup/.test(t))`), "ten changes with no backup: the reminder");
    E(`setSaveStatus("ok", "Backed up")`);
    ok(E(`localStorage.getItem("vault_tx_since_export")`) === "0", "a backup resets it");
    E(`localStorage.setItem("vault_gd_v1", JSON.stringify({ access_token: "x", refresh_token: "y", expires_at: 0, fileId: "f" })); window.__toasts = [];`);
    for (let i = 0; i < 12; i++) E(`saveAndRender(null)`);
    ok(E(`localStorage.getItem("vault_tx_since_export")`) === "0" && !E(`__toasts.some(t => /since your last backup/.test(t))`),
       "Drive set up but still checking its sign-in at start-up: no counting, no reminder");
    E(`localStorage.removeItem("vault_gd_v1"); nasLinked = true;`);
    E(`saveAndRender(null)`);
    ok(E(`localStorage.getItem("vault_tx_since_export")`) === "0", "a NAS backup: quiet too");
    E(`nasLinked = false;`);

    // ── no bounce; the handle floats ───────────────────────────────────────────────────────
    ok(/#add-sheet[^{]*\{[^}]*max-height: 90vh; overflow-y: auto; overflow-x: hidden; overscroll-behavior: none;/.test(css), "the Menu, period and Add sheets don't bounce");
    ok(/\.pop-anim\.vp \.vp-panel \{[^}]*overscroll-behavior: none;/.test(css), "trays don't bounce");
    ok(/\.as-sh-body \{[^}]*overscroll-behavior:none;/.test(css), "Search's filter sheet doesn't bounce");
    ok(!/overscroll-behavior:\s*contain/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "nothing is left on contain (it still lets the scroller bounce)");
    ok(/\.sheet-handle \{[^}]*background: transparent;/.test(css) && /\.vp:not\(\.vp-alert\) \.vp-grab \{[^}]*background: transparent;/.test(css), "no strip behind the handle: rows scroll up to the sheet's own edge");
    const bar = /\.sheet-handle::before \{[^}]*background: ([^;]+);/.exec(css), bar2 = /\.vp-grab::before \{[^}]*background: ([^;]+);/.exec(css);
    ok(bar && /color-mix\(in srgb, var\(--text-3\) 70%, var\(--bg2\)\)/.test(bar[1]) && bar2 && bar2[1] === bar[1], "the bar is solid, so it shows over the rows: " + (bar && bar[1]));
    ok(/\.sheet-handle::before \{[^}]*top: 9px; width: 36px; height: 4px;/.test(css), "the bar keeps its place and size (the hand-over on tray moves is unchanged)");

    // ── Charts: one Customise; the legend is a key ─────────────────────────────────────────
    E(`switchTab("charts")`); await sleep(20);
    const custs = [...d.querySelectorAll("#charts-panel button")].filter(b => /Customise/.test(b.textContent));
    ok(custs.length === 1 && custs[0].id === "ch-cust-btn", "one Customise button on Charts: " + custs.length);
    ok($("ch-legend").tagName === "DIV" && !$("ch-legend").getAttribute("onclick") && !/Customise/.test(txt("ch-legend")), "the legend is just the key");
    ok(d.documentElement.classList.contains("ch-page") && /html\.ch-page, html\.ch-page body \{ overscroll-behavior-y: none; \}/.test(css), "the page doesn't bounce on Charts");
    E(`switchTab("home")`); ok(!d.documentElement.classList.contains("ch-page"), "…only on Charts");
    E(`switchTab("charts")`);
    // v8.2.0 (D7): the readout went from a minimum to one fixed height, so the chart never shifts
    ok(/\.ch-readout \{[^}]*height: 92px;/.test(css), "the figures above the chart keep their room, so the chart doesn't shift");

    // ── Customise: a shorter tray, a light dim, the page doesn't move ──────────────────────
    // v8.2.0 (charts round 2): the three tabs became four parts, each a layer (checked in v8_2_0)
    const scrolls0 = E(`__scrolls`), y0 = E(`document.scrollingElement ? document.scrollingElement.scrollTop : 0`);
    E(`openChartCustomise()`); await sleep(30);
    ok(isOpen("chart-custom-popup") && txt("chc-title") === "Customise", "Customise opens");
    ok(!$("chc-tabs") && !d.querySelector(".chc-pane") && d.querySelectorAll("#chc-body .ch-frow").length === 4, "v8.2.0: no tabs; four parts, each opening its own layer");
    const panel = d.querySelector("#chart-custom-popup .vp-panel");
    ok(/^\d+px$/.test(panel.style.getPropertyValue("height")) && panel.style.getPropertyPriority("height") === "important", "the tray's height is set when it opens: " + panel.style.getPropertyValue("height"));
    const hpx = parseInt(panel.style.getPropertyValue("height"), 10);
    ok(hpx >= 844 * 0.5 - 1 && hpx <= 844 * 0.56 + 1, "between half and 56 % of the screen: " + hpx);
    ok(E(`__scrolls`) === scrolls0 && E(`document.scrollingElement ? document.scrollingElement.scrollTop : 0`) === y0, "opening it doesn't scroll the page");
    ok(/#chart-custom-popup\.vp \{ background: color-mix\(in srgb, var\(--bg0\) 18%, transparent\) !important; \}/.test(css), "a light dim, so the chart shows above it");
    E(`document.querySelector('#chc-body [data-go="chart"]').click()`); await sleep(20);
    ok(J(`[...document.querySelectorAll("#chc-body [data-st]")].map(b => b.textContent)`).join() === "Area,Line,Steps,Candles", "Balance's styles: Area, Line, Steps, Candles (v8.2.0: pills under Style, with the eight kinds above)");
    E(`ChartsV2.innerBack("chart-custom-popup")`);
    E(`document.querySelector('#chc-body [data-go="incl"]').click()`); await sleep(20);
    ok(d.querySelectorAll("#chc-body [data-acc] i").length === 4, "accounts with their colour dots");
    E(`ChartsV2.innerBack("chart-custom-popup")`);
    E(`document.querySelector('#chc-body [data-go="lines"]').click()`); await sleep(20);
    ok(d.querySelectorAll("#chc-body .ch-sw-row small").length >= 5, "each line says what it draws");
    E(`document.querySelector('#chc-body [data-sw="avg"]').click()`);
    ok(J(`ChartsV2.cfg.lines.avg`) === true && !d.querySelector("#chc-ma-n") && !d.querySelector("[data-chc-ma-kind]"), "v8.2.0: Average is one switch (three points); its lengths and weighting are gone");
    ok(txt("ch-preset-name") === "Custom" && !$("ch-preset-dot").hidden, "the chart changes as you go (v8.2.0: named Custom, with the gold dot)");
    ok(/Log scale/.test(txt("chc-body")) && /Grid/.test(txt("chc-body")) && /Zero line/.test(txt("chc-body")), "display settings sit with the lines: Log scale, Grid, Zero line");
    E(`closeChartCustomise(); ChartsV2.pickPreset("b-balance");`);

    // ── Charts: touch ──────────────────────────────────────────────────────────────────────
    // v8.2.0 (charts round 2): the chart is SVG drawn by Vault; pinch, pan and the library's
    // gestures went with the library. A tap or a drag reads the point under the finger.
    ok(/\.ch-chart svg \{[^}]*touch-action: pan-y;/.test(css), "the browser may scroll the page up and down over the chart, never sideways");
    ok(E(`typeof chBindGestures`) === "undefined" && E(`typeof chOnViewMoved`) === "undefined" && !/fixLeftEdge|horzTouchDrag|TrackingModeExitMode/.test(html), "v8.2.0: no pan, pinch or double-tap snap-back: the chart always shows the whole range");
    ok(d.querySelectorAll("#ch-row .ch-ranges .on").length === 1, "the chosen range is lit");
    E(`ChartsV2.hit(0, 50, "move")`);
    ok(/^January 2025/.test(txt("ch-readout")), "a drag reads the point under the finger: " + txt("ch-readout"));

    // ── version ────────────────────────────────────────────────────────────────────────────
    const vf = txt("version-footer");
    const v = (vf.match(/^v(\d+)\.(\d+)\.(\d+)$/) || []).slice(1).map(Number);
    ok(v.length === 3 && (v[0] > 7 || (v[0] === 7 && (v[1] > 2 || (v[1] === 2 && v[2] >= 1)))) && html.includes(`Version ${vf}<`), "version v7.2.1 or later, About matches: " + vf);
  } catch (e) { fail++; console.log("FAIL (threw):", e.stack.split("\n").slice(0, 3).join(" | ")); }
  const pageErrors = errors.filter(e => !/Not implemented|offline \(test\)/.test(e));
  pageErrors.forEach(e => { fail++; console.log("PAGE ERROR:", e); });
  console.log(`v7.2.1: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 400);
