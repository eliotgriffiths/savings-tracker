// v8.2.2: the installed app's top bar is appended to the page, solid, once the start-up fade is over
// (and fresh each time Vault comes back), as v8.1.2's strip was: the only bar that ever filled the
// status bar. v8.2.0 and v8.2.1 had it in the HTML and faded it in, and iOS still blurred over it.
// Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_2_2.test.js
// Safari itself can't run here: whether the status bar fills is for Eliot's iPhone.
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", e => errors.push(String(e.message || e)));
const load = standalone => new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
  beforeParse(w) {
    w.fetch = () => Promise.reject(new Error("offline (test)"));
    w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
    w.scrollTo = () => {};
    w.Element.prototype.scrollIntoView = () => {};
    Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
    if (standalone !== undefined) Object.defineProperty(w.navigator, "standalone", { value: standalone, configurable: true });
    // record when the bar first appears, and at what opacity
    w.__seen = [];
    new w.MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
      if (n.id === "ios-top-strip") w.__seen.push({ boot: w.document.documentElement.className, op: w.getComputedStyle(n).opacity, last: !n.nextElementSibling });
    }))).observe(w.document, { childList: true, subtree: true });
  },
});
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const css = (html.match(/<style>[\s\S]*?<\/style>/g) || []).join("\n");

setTimeout(async () => {
  try {
    // ── the bar isn't in the HTML, and has no fade of its own ───────────────────────────
    ok(!/<div id="ios-top-strip"/.test(html), "the bar isn't in the HTML: it's added once the page has faded in");
    const rule = (css.match(/html\.vapp #ios-top-strip \{[^}]*\}/) || [""])[0];
    ok(!!rule && !/opacity/.test(rule) && !/transition/.test(rule) && !/#ios-top-strip\.on/.test(css), "…solid from the moment it's there: no opacity, no transition");
    ok(/height:max\(12px, env\(safe-area-inset-top, 0px\)\)/.test(rule) && /background:var\(--bg1\)/.test(rule) && /z-index:120/.test(rule), "…still as high as the status bar, in the top bar's colour (v8.2.1)");
    // v8.2.5 took the status bar style tag out (tests/v8_2_5.test.js)
    ok(!/<meta name="apple-mobile-web-app-status-bar-style"/.test(html), "no status bar style tag (v8.2.5)");
    // ── the installed app ───────────────────────────────────────────────────────────────
    const a = load(true), w = a.window, d = w.document;
    await sleep(60);
    ok(!d.getElementById("ios-top-strip"), "not in the page during the start-up fade");
    await sleep(1400);
    const bar = d.getElementById("ios-top-strip");
    ok(!!bar && bar.parentElement === d.body && d.querySelectorAll("#ios-top-strip").length === 1, "appended to the page once the fade is over, once");
    ok(w.__seen.length === 1 && !/vboot/.test(w.__seen[0].boot) && w.__seen[0].op === "1", "…it appears at full opacity, after the fade: " + JSON.stringify(w.__seen));
    ok(w.__seen[0].last, "…appended at the end of <body>, as v8.1.2's was");
    ok(w.getComputedStyle(bar).display === "block" && w.getComputedStyle(bar).position === "fixed", "…fixed and shown");
    ok(bar.getAttribute("aria-hidden") === "true" && bar.textContent === "" && bar.classList.contains("on"), "…empty, hidden from screen readers, marked shown for the debug log");
    // coming back appends a fresh one in place of the old
    w.dispatchEvent(new w.Event("pageshow"));
    const bar2 = d.getElementById("ios-top-strip");
    ok(bar2 && bar2 !== bar && !bar.isConnected && d.querySelectorAll("#ios-top-strip").length === 1, "pageshow: a fresh bar in place of the old, never two");
    d.dispatchEvent(new w.Event("visibilitychange"));
    const bar3 = d.getElementById("ios-top-strip");
    ok(bar3 && bar3 !== bar2 && d.querySelectorAll("#ios-top-strip").length === 1 && bar3.dataset.n === "3", "coming back to Vault: fresh again (added 3×)");
    // the Menu doesn't touch it
    w.eval(`openMenuSheet()`); await sleep(50); w.eval(`closeSheets()`); await sleep(350);
    ok(d.getElementById("ios-top-strip") === bar3, "the Menu opening and closing leaves it alone");
    // a plain call (the reveal) doesn't replace one that's there; it puts one back if it's gone
    w.eval(`iosStripAdd()`);
    ok(d.getElementById("ios-top-strip") === bar3, "a second reveal doesn't replace it");
    bar3.remove(); w.eval(`iosStripAdd()`);
    ok(d.querySelectorAll("#ios-top-strip").length === 1, "…and puts it back if it's gone");
    // never during a fade, even when coming back
    d.getElementById("ios-top-strip").remove(); d.documentElement.classList.add("vboot");
    w.dispatchEvent(new w.Event("pageshow"));
    ok(!d.getElementById("ios-top-strip"), "nothing is added while the page is still hidden");
    d.documentElement.classList.remove("vboot");
    // the debug log says how it arrived
    w.eval(`iosStripAdd()`);
    const rep = w.eval(`vaultEnvReport()`);
    ok(/top bar: in the page · shown true · [^\n]* · added \d+× · last in the page (yes|no)/.test(rep), "the debug log says how many times it was added and whether it's last in the page");
    ok(/status bar style: not set/.test(rep), "…and the status bar style (v8.2.5: none)");
    ok(d.getElementById("about-version-meta").textContent.trim() === "Version " + d.getElementById("version-footer").textContent.trim(), "About matches the footer");
    const v = (d.getElementById("version-footer").textContent.trim().match(/^v(\d+)\.(\d+)\.(\d+)$/) || []).slice(1).map(Number);
    ok(v.length === 3 && (v[0] > 8 || (v[0] === 8 && (v[1] > 2 || (v[1] === 2 && v[2] >= 2)))), "version v8.2.2 or later");
    w.close();
    // ── Safari's browser: nothing ───────────────────────────────────────────────────────
    const b = load(false); await sleep(1400);
    const bd = b.window.document;
    b.window.dispatchEvent(new b.window.Event("pageshow")); bd.dispatchEvent(new b.window.Event("visibilitychange"));
    ok(!bd.documentElement.classList.contains("vapp") && !bd.getElementById("ios-top-strip") && b.window.__seen.length === 0, "Safari's browser: no bar, ever, coming back included");
    b.window.close();
  } catch (e) { fail++; console.log("FAIL (threw):", e.stack.split("\n").slice(0, 3).join(" | ")); }
  const pageErrors = errors.filter(e => !/Not implemented|offline \(test\)/.test(e));
  pageErrors.forEach(e => { fail++; console.log("PAGE ERROR:", e); });
  console.log(`v8.2.2: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 300);
