// v8.2.4: nothing invisible sits over the installed app's top bar. iOS picks the status bar's colour
// from the element at the top centre of the screen, found by a hit test that ignores pointer-events.
// The Menu's overlay (#sheet-overlay) and Transactions' Filters scrim (#as-scrim) stayed laid out at
// opacity 0 over the top bar while closed, so iOS found nothing it could use and blurred the status
// bar; after the Menu had opened, it kept the overlay's dim (Eliot, 6 Dec 22:13, v8.2.3's log).
// Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_2_4.test.js
// jsdom has no layout or media queries: the hit test itself was checked in Chrome in the build
// (every screen, the Menu, Add, Settings, Filters, Customise and Presets, opened and closed).
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", e => errors.push(String(e.message || e)));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const css = (html.match(/<style>[\s\S]*?<\/style>/g) || []).join("\n");
const rule = sel => (css.match(new RegExp(sel.replace(/[.#]/g, m => "\\" + m) + " ?\\{[^}]*\\}")) || [""])[0];

setTimeout(async () => {
  try {
    // ── closed overlays are hidden, not only transparent ────────────────────────────────
    for (const [closed, open, ms] of [["#sheet-overlay", "#sheet-overlay.open", "0.26s"], [".as-scrim", ".as-scrim.open", "0.22s"]]) {
      const c = rule(closed), o = rule(open);
      ok(/opacity: ?0;/.test(c) && /visibility: ?hidden;/.test(c), `${closed}: hidden while closed, not just at opacity 0`);
      ok(new RegExp(`visibility 0s linear ${ms.replace(".", "\\.")}`).test(c), `${closed}: …only once its fade-out is over, so closing still fades`);
      ok(/visibility: ?visible;/.test(o) && /visibility 0s;/.test(o) && /opacity: ?1;/.test(o), `${open}: visible at once when it opens`);
    }
    ok(/html\.vapp #ios-top-strip \{[^}]*z-index:120/.test(css), "the top bar is still at z-index 120, under both");
    // ── the Menu, Add and Filters still open and close ──────────────────────────────────
    const dom = new JSDOM(html, {
      runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
      beforeParse(w) {
        w.fetch = () => Promise.reject(new Error("offline (test)"));
        w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
        w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
        Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
        Object.defineProperty(w.navigator, "standalone", { value: true, configurable: true });
      },
    });
    const w = dom.window, d = w.document; await sleep(1400);
    const sov = d.getElementById("sheet-overlay"), scrim = d.getElementById("as-scrim");
    ok(!sov.classList.contains("open") && !scrim.classList.contains("open"), "at rest both are closed");
    w.eval(`openMenuSheet()`); ok(sov.classList.contains("open"), "the Menu opens its overlay");
    w.eval(`closeSheets()`); await sleep(350); ok(!sov.classList.contains("open"), "…and closing the Menu closes it");
    w.eval(`switchTab("all"); asOpenSheet()`); await sleep(50); ok(scrim.classList.contains("open"), "Filters opens its scrim");
    w.eval(`asCloseSheet(false)`); await sleep(350); ok(!scrim.classList.contains("open"), "…and closing Filters closes it");
    ok(d.getElementById("ios-top-strip") && d.getElementById("ios-top-strip").parentElement === d.body, "the installed app's top bar is in the page");
    const v = (d.getElementById("version-footer").textContent.trim().match(/^v(\d+)\.(\d+)\.(\d+)$/) || []).slice(1).map(Number);
    ok(v.length === 3 && (v[0] > 8 || (v[0] === 8 && (v[1] > 2 || (v[1] === 2 && v[2] >= 4)))) && d.getElementById("about-version-meta").textContent.trim() === "Version " + d.getElementById("version-footer").textContent.trim(), "version v8.2.4 or later, About matches the footer");
    w.close();
  } catch (e) { fail++; console.log("FAIL (threw):", e.stack.split("\n").slice(0, 3).join(" | ")); }
  const pageErrors = errors.filter(e => !/Not implemented|offline \(test\)/.test(e));
  pageErrors.forEach(e => { fail++; console.log("PAGE ERROR:", e); });
  console.log(`v8.2.4: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 300);
