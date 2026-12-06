// v7.2.0 regression tests: the Charts screen. One chart from Vault's transactions; presets
// (built in, and yours: synced with their own ts, deletes tombstoned); one Customise tray; the
// readout and legend; Print as set up.
// v8.2.0 (charts round 2) replaced the engine: Vault draws every chart as SVG itself, the library
// and its credit went, and Customise became four parts. Each check below is either moved to the new
// engine (the intent still holds) or replaced by one that the old thing is gone, saying so.
// Run from the repo root: npm install jsdom && TZ=Australia/Brisbane node tests/v7_2_0.test.js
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
    w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
    Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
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
const near = (a, b) => Math.abs(a - b) < 0.005;
setTimeout(async () => {
  try {
    E(FIXTURE);
    E(`goals = [{ id: "g1", name: "House deposit", target: 2000000, accountId: null, deadline: "2028-06-30", ts: 1 },
                { id: "g2", name: "ING buffer", target: 1500000, accountId: "ing", deadline: null, ts: 1 }];
       localStorage.removeItem("vault_chart_view"); loadChartPresets();
       _dataVersion++; _invalidateYearCache(); document.getElementById("welcome-modal")?.classList.add("hidden");
       window.__toasts = []; toast = (m, k) => { window.__toasts.push(m); }; window.__syncs = 0; triggerCloudSync = () => { window.__syncs++; };`);
    // v8.2.0: settings go through the engine's own config (Customise's controls are checked in v8_2_0)
    const set = c => E(`ChartsV2.pickPreset("b-balance"); ChartsV2.cfg = Object.assign(JSON.parse(JSON.stringify(ChartsV2.cfg)), ${JSON.stringify(c)}); renderCharts();`);
    const model = unit => J(`(() => { const D = ChartsV2.data(), h = ChartsV2.helpers(); if (!D.TX.length) return []; return h.series(D.XF, h.bucketList(D.FIRST, D.TODAY, "${unit}")).map(b => ({ time: b.k, long: b.long, close: b.close, int: b.int, wit: b.wit })); })()`);
    const chartText = () => ($("ch-chart").textContent || "");

    // ── the library and its credit: gone in v8.2.0 ─────────────────────────────────────────
    ok(E(`typeof LightweightCharts`) === "undefined" && !html.includes("<!-- Lightweight Charts"), "v8.2.0: the charts library is gone; Vault draws its own charts, so they still work offline");
    ok(!/TradingView Lightweight Charts/.test(html) && !/tradingview\.com/.test(html), "…and its licence header and About credit went with it");
    ok(!$("chart-net-monthly") && !$("charts-acct-row") && E(`typeof buildLineChart`) === "undefined", "the old four SVG charts are gone");

    // ── the screen ─────────────────────────────────────────────────────────────────────────
    E(`switchTab("charts")`); await sleep(20);
    ok(txt("ch-preset-name") === "Balance" && $("ch-preset-dot").hidden, "starts on the Balance preset, unchanged");
    ok(/Customise/.test(txt("ch-cust-btn")), "a Customise button beside it");
    ok(!$("ch-strip"), "no changed strip (v8.2.0: the name and its gold dot say it)");
    ok(J(`[...document.querySelectorAll("#ch-row .ch-ranges button")].map(b => b.textContent)`).join() === "3M,6M,YTD,1Y,2Y,All", "ranges (calendar years: YTD)");
    ok(d.querySelector("#ch-row .ch-ranges button.on")?.textContent === "All", "All chosen");
    ok(!!d.querySelector("#ch-chart svg") && !/can't draw charts/.test(txt("ch-chart")), "v8.2.0: SVG draws in any browser, so no \"This browser can't draw charts\"");
    // the model
    const total = E(`vhAllTx().reduce((s, t) => s + (t.kind === "wit" ? -1 : 1) * convertToGlobal(t.amt, t.cur), 0)`);
    const B = model("month");
    ok(B[0].time === "2025-01-01" && B[B.length - 1].time === "2026-11-01", "monthly buckets from the first transaction to now: " + B[0].time + " … " + B[B.length - 1].time);
    ok(near(B[B.length - 1].close, total), `the last balance is the vault's net: ${B[B.length - 1].close} vs ${total}`);
    ok(B.find(b => b.time === "2025-06-01").int === 7.5, "interest kept apart");
    ok(near(B.find(b => b.time === "2026-10-01").wit, 99999.99), "withdrawals counted");
    ok(/^November 2026 · so far/.test(txt("ch-readout")) && txt("ch-readout").includes(E(`aud(${total})`)), "readout: the latest month (v8.2.0: \"so far\") and balance: " + txt("ch-readout"));
    ok(/^Balance · All time · Monthly · Area/.test(txt("ch-legend")), "legend says what's shown: " + txt("ch-legend"));
    set({ lines: { goals: true } });
    ok(/House deposit/.test(chartText()) && !/ING buffer/.test(chartText()) && /Goals/.test(txt("ch-legend")), "whole-vault goals on All accounts, not an account's");
    // readout follows the finger
    E(`ChartsV2.hit(0, 50, "move")`);
    ok(/^January 2025/.test(txt("ch-readout")) && !/so far/.test(txt("ch-readout")), "readout under the finger: " + txt("ch-readout"));

    // ── the lines (v8.2.0: Customise › Lines and display; its controls are checked in v8_2_0) ──
    set({ lines: { avg: true } });
    ok(/Average, 3 points/.test(txt("ch-legend")) && /Average/.test(txt("ch-chips")), "Average on: drawn, keyed and chipped");
    ok(!d.querySelector("#chc-ma-n") && !html.includes('id="chc-f-ma"'), "v8.2.0: the average is over three points of whatever the chart shows; the length picker is gone");
    ok(model("week").every(b => new Date(b.time + "T00:00").getDay() === 1), "weeks start on Monday");
    set({ lines: { avg: true, trend: true, proj: true, ly: true } });
    ok(/Same time last year/.test(txt("ch-legend")) && /Trend/.test(txt("ch-legend")) && /Projection/.test(txt("ch-legend")), "trend, projection and last year added, and the legend keys every line: " + txt("ch-legend"));
    ok(txt("ch-legend").includes("Projection at " + E(`"+" + audWhole(vhGoalRate(null))`) + " a month"), "the projection runs at Home's own rate (vhGoalRate)");
    // a line that doesn't apply isn't drawn
    set({ plot: "net", lines: { proj: true, goals: true, log: true } });
    ok(!/Projection/.test(txt("ch-legend")) && !/Goals/.test(txt("ch-legend")) && !/Projection|Goals/.test(txt("ch-chips")), "Net saved: no Projection, Goals or Log scale");
    set({ plot: "net", lines: { typical: true } });
    ok(/Typical: /.test(txt("ch-legend")) && /Typical range/.test(txt("ch-chips")), "typical range for Net saved, in the legend");
    set({ plot: "net", netStyle: "cols" });
    ok(/In.*Out.*Net saved/.test(txt("ch-legend")), "In and out keys its colours: " + txt("ch-legend"));
    // accounts
    set({ accs: ["ing"], lines: { goals: true } });
    const ingNet = E(`vhAllTx().filter(t => t.accId === "ing").reduce((s, t) => s + (t.kind === "wit" ? -1 : 1) * convertToGlobal(t.amt, t.cur), 0)`);
    ok(near(model("month").slice(-1)[0].close, ingNet), "one account: the balance is that account's");
    ok(/ING buffer/.test(chartText()) && !/House deposit/.test(chartText()), "and its own goal");
    set({ lines: { cmpAccs: true } });
    ok(/Balance, together/.test(txt("ch-legend")) && ["ING", "Wise USD", "Café ✓ Savings"].every(n => txt("ch-legend").includes(n)), "each account as its own line");
    // year buckets follow Vault's year
    ok(model("year").map(b => b.time).join() === "2025-01-01,2026-01-01", "calendar years");
    E(`yearMode = "financial"; fyStartMonth = 7; fyStartDay = 1; renderCharts();`);
    ok(model("year").map(b => b.time).join() === "2024-07-01,2025-07-01,2026-07-01", "financial years when Vault is in FY mode");
    ok(model("year")[1].long === E(`yearLabelParts(yearKeyForDate("2025-07-01"))[0]`), "labelled as Vault labels them: " + model("year")[1].long);
    ok(J(`[...document.querySelectorAll("#ch-row .ch-ranges button")].map(b => b.textContent)`)[2] === "FYTD", "FYTD range in FY mode");
    ok(model("quarter").map(b => b.time).includes("2025-07-01") && model("quarter").map(b => b.time).includes("2025-10-01"), "quarters of the financial year");
    E(`yearMode = "calendar"; renderCharts();`);

    // ── Presets (v8.2.0: the tray's controls are checked in v8_2_0) ─────────────────────────
    E(`ChartsV2.pickPreset("b-balance"); openChartPresets();`); await sleep(20);
    ok(isOpen("chart-presets-popup"), "Presets opens");
    const items = J(`ChartsV2.BUILTIN.map(p => p.name)`);
    ok(items.slice(0, 4).join() === "Balance,Net saved,In and out,Year by year", "built in: " + items.join());
    ok(!d.querySelector('#chp-body [data-del^="b-"], #chp-body [data-ren^="b-"]'), "a built-in preset can't be renamed or deleted");
    d.querySelector("#chp-body [data-save]").click(); await sleep(20);
    $("ch-pname").value = "balance"; $("ch-pname-ok").click();
    ok(/already have a preset called that/.test(txt("chp-body")) && J(`ChartsV2.mine.length`) === 0, "names don't clash");
    $("ch-pname").value = "Everything on"; $("ch-pname-ok").click(); await sleep(20);
    ok(J(`ChartsV2.mine.length`) === 1 && J(`ChartsV2.mine[0].name`) === "Everything on" && J(`ChartsV2.mine[0].ts`) === NOW, "saved, with its own time");
    ok(!isOpen("chart-presets-popup") && !/Saved “/.test(E(`__toasts.slice(-1)[0]`) || ""), "closes (v7.3.1: no toast, the chart shows it)");
    ok(txt("ch-preset-name") === "Everything on" && $("ch-preset-dot").hidden, "the chart is on it now, unchanged");
    ok(E(`__syncs`) >= 1, "it syncs");
    ok(E(`vsIsSealed("vault_chart_presets")`) && JSON.parse(E(`vsGet("vault_chart_presets")`))[0].name === "Everything on", "kept with the encrypted data (VS_SEALED)");
    // change it, update it
    E(`ChartsV2.cfg = Object.assign(JSON.parse(JSON.stringify(ChartsV2.cfg)), { lines: Object.assign(ChartsV2.cfg.lines, { zero: false, grid: false }) }); renderCharts(); openChartPresets();`); await sleep(20);
    ok(!!d.querySelector("#chp-body [data-upd]") && !!d.querySelector(`#chp-body [data-del="${J(`ChartsV2.mine[0].id`)}"]`), "yours can be updated and deleted");
    d.querySelector("#chp-body [data-upd]").click(); await sleep(20);
    ok(J(`ChartsV2.mine[0].cfg.lines.grid`) === false && E(`__toasts.slice(-1)[0]`) !== "Preset saved", "update saves the changes");
    // switch presets
    E(`ChartsV2.pickPreset("b-net")`); await sleep(20);
    ok(E(`ChartsV2.presetId`) === "b-net" && J(`ChartsV2.cfg.plot`) === "net" && txt("ch-preset-name") === "Net saved" && !isOpen("chart-presets-popup"), "picking a preset switches the whole setup");
    ok(J(`ChartsV2.cfg.range`) === "1y" && J(`ChartsV2.cfg.lines.ly`) === true, "with its range and lines");
    // the view is remembered on this device
    ok(JSON.parse(E(`localStorage.getItem("vault_chart_view")`)).id === "b-net", "the chart you're on is remembered here");
    E(`ChartsV2.cfg = {}; loadChartPresets();`);
    ok(E(`ChartsV2.presetId`) === "b-net" && J(`ChartsV2.cfg.plot`) === "net", "…and comes back after a restart");
    // Customise › Save as preset opens Presets over it (v8.2.0: from Customise's footer)
    E(`ChartsV2.pickPreset("b-balance"); ChartsV2.cfg = Object.assign(JSON.parse(JSON.stringify(ChartsV2.cfg)), { range: "2y" }); renderCharts(); openChartPresets(true);`); await sleep(30);
    ok(isOpen("chart-presets-popup") && txt("chp-title") === "Save as preset", "Save as preset opens Presets on its name");
    $("ch-pname").value = "Two years"; $("ch-pname-ok").click(); await sleep(30);
    ok(!isOpen("chart-presets-popup") && !isOpen("chart-custom-popup") && J(`ChartsV2.mine.length`) === 2, "saving closes both");
    // delete (through the delete tray)
    const twoId = J(`ChartsV2.mine[1].id`);
    E(`openChartPresets()`); d.querySelector(`#chp-body [data-del="${twoId}"]`).click(); await sleep(20);
    ok(isOpen("del-popup") && txt("del-title") === "Delete preset?" && /Two years/.test(txt("del-sub")), "delete asks in the delete tray: " + txt("del-sub"));
    $("del-ok").click(); await sleep(30);
    ok(J(`ChartsV2.mine.map(p => p.name)`).join() === "Everything on" && J(`[...ChartsV2.deleted]`).length === 1, "deleted, and tombstoned");
    ok(E(`ChartsV2.presetId`) === "b-balance" && J(`ChartsV2.cfg.range`) === "2y" && txt("ch-preset-name") === "Custom", "the chart stays as it was, now changed from Balance (v8.2.0: named Custom)");
    ok(!/^Deleted “/.test(E(`__toasts.slice(-1)[0]`) || ""), "no toast: the list shows it (v7.3.1)");
    E(`closeChartPresets()`);

    // ── sync ─────────────────────────────────────────────────────────────────────────────
    const pay = J(`buildWrappedPayload()`);
    ok(Array.isArray(pay._chartPresets) && pay._chartPresets[0].name === "Everything on" && pay._chartPresetsDeleted.length === 1, "presets and tombstones travel in the backup");
    const un = J(`unwrapPayload(buildWrappedPayload())`);
    ok(un.chartPresets.length === 1 && un.chartPresetsDeleted.length === 1, "and are read back out of it");
    const mineId = J(`ChartsV2.mine[0].id`), deadId = J(`[...ChartsV2.deleted][0]`);
    E(`mergeChartPresets([{ id: "${mineId}", name: "Older name", cfg: { plot: "net" }, ts: 5 },
                         { id: "${deadId}", name: "Back from the dead", cfg: {}, ts: ${NOW + 9e6} },
                         { id: "uother1", name: "From the PC", cfg: { plot: "dep", type: "columns", interval: "quarter" }, ts: 10 },
                         { id: "bad id!", name: "x", cfg: {}, ts: 1 }, { id: "unoname", name: "  ", cfg: {}, ts: 1 }], ["ugone"]);`);
    const mineP = () => J(`ChartsV2.mine`);
    ok(mineP().find(p => p.id === mineId).name === "Everything on", "an older copy doesn't overwrite a newer one");
    ok(!mineP().some(p => p.id === deadId), "a tombstoned preset doesn't come back, however new the copy");
    ok(mineP().find(p => p.id === "uother1").cfg.unit === "quarter", "one made on another device arrives");
    ok(!mineP().some(p => p.id === "bad id!" || p.id === "unoname"), "malformed ones are dropped");
    ok(J(`[...ChartsV2.deleted]`).includes("ugone"), "remote tombstones are kept");
    E(`mergeChartPresets([{ id: "uother1", name: "From the PC, renamed", cfg: { plot: "dep", type: "bogus", range: "9y", ma: { on: 1, n: 7 } }, ts: 20 }], null)`);
    ok(mineP().find(p => p.id === "uother1").name === "From the PC, renamed", "a newer copy wins");
    const oc = mineP().find(p => p.id === "uother1").cfg;
    ok(oc.style === "area" && oc.range === "all" && oc.lines.avg === true, "bad settings in it fall back to their defaults, field by field");
    E(`ChartsV2.pickPreset("uother1"); mergeChartPresets(null, ["uother1"]);`);
    ok(J(`ChartsV2.current().id`) === "b-balance", "the preset you're on deleted elsewhere: you're on Balance");
    E(`applyPayloadSettings(unwrapPayload(Object.assign(buildWrappedPayload(), { _chartPresets: [{ id: "uviaapply", name: "Via sync", cfg: {}, ts: 30 }] })), false)`);
    ok(mineP().some(p => p.id === "uviaapply"), "a sync applies presets (applyPayloadSettings)");

    // ── Print ────────────────────────────────────────────────────────────────────────────
    E(`switchTab("charts"); ChartsV2.pickPreset("b-balance"); updateExportMenuSub();`);
    ok(txt("mob-print-sub") === "This chart", "Menu: Print covers this chart");
    E(`window.__pdfHtml = null; showPdfPreview = h => { window.__pdfHtml = h; }; menuPrint();`); await sleep(30);
    ok(/<svg[\s>]/.test(E(`window.__pdfHtml`) || "") && /Balance/.test(E(`window.__pdfHtml`) || ""), "v8.2.0: Print draws the chart's SVG in any browser (no \"can't draw the chart\")");

    // ── empty vault ──────────────────────────────────────────────────────────────────────
    E(`data = {}; _dataVersion++; _invalidateYearCache(); renderCharts();`);
    ok(/No transactions yet/.test(txt("ch-readout")) && /Add a transaction/.test(txt("ch-chart")), "an empty vault says so, and how to start");
    ok(J(`ChartsV2.data().TX.length`) === 0 && !errors.length, "…and the model is empty, not broken");

    // ── version ──────────────────────────────────────────────────────────────────────────
    const vf = txt("version-footer");
    const v = (vf.match(/^v(\d+)\.(\d+)\.(\d+)$/) || []).slice(1).map(Number);
    ok(v.length === 3 && (v[0] > 7 || (v[0] === 7 && v[1] >= 2)) && html.includes(`Version ${vf}<`), "version v7.2.0 or later, About matches: " + vf);
  } catch (e) { fail++; console.log("FAIL (threw):", e.stack.split("\n").slice(0, 3).join(" | ")); }
  const pageErrors = errors.filter(e => !/Not implemented|offline \(test\)/.test(e));
  pageErrors.forEach(e => { fail++; console.log("PAGE ERROR:", e); });
  console.log(`v7.2.0: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 400);
