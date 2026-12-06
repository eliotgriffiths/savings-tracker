// v8.1.5 (queue-v8.1.5.md): the installed app's top strip is a real, solid bar as high as the status
// bar, so Safari fills the status bar from launch (v8.1.4's invisible strip was ignored; the solid
// band came from the Menu's overlay). Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_1_5.test.js
// Safari itself can't run here: Eliot checks the look on his iPhone.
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
  },
});
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stripShown = doc => doc.documentElement.classList.contains("vapp") && !!doc.getElementById("ios-top-strip")?.classList.contains("on");   // v8.2.0: in the HTML; shown by opacity in the app

setTimeout(async () => {
  const rule = (html.match(/html\.vapp #ios-top-strip \{[^}]*\}/) || [""])[0];
  ok(/height:max\(12px, env\(safe-area-inset-top, 0px\)\)/.test(rule), "the bar is as high as the status bar (v8.2.5: at least 12 px)");
  ok(/background:var\(--bg1\)/.test(rule) && !/background-clip|color:transparent/.test(rule), "…solid, in the top bar's colour (nothing clipped away)");
  ok(/position:fixed; top:0; left:0; right:0;/.test(rule) && /z-index:120/.test(rule) && /pointer-events:none/.test(rule), "…fixed across the top, under the tab bar and trays, taking no taps");
  ok(/#ios-top-strip \{ display:none; \}/.test(html), "…and shown only in the installed app (html.vapp)");
  const tz = +((html.match(/#toast \{[^}]*z-index:\s*(\d+)/) || [])[1] || 0);
  ok(tz > 120, "the toast stays above it (z-index " + tz + ")");
  const hdr = (html.match(/#header \{ padding: env\(safe-area-inset-top, 0px\) 16px 0; height: calc\(52px \+ env\(safe-area-inset-top, 0px\)\); \}/) || [])[0];
  ok(!!hdr, "the top bar still starts right under the status bar, so the two meet with no gap");

  // the installed app: the bar goes in after the start-up fade and stays
  const a = load(true), w = a.window, d = w.document;
  await sleep(1200);
  const s = d.getElementById("ios-top-strip");
  ok(d.documentElement.classList.contains("vapp") && !!s && s.parentElement === d.body, "installed app: the bar is in the page after start-up");
  ok(w.getComputedStyle(s).position === "fixed" && w.getComputedStyle(s).display === "block", "…fixed and shown");
  s.remove(); d.documentElement.classList.add("vboot"); w.eval(`iosStripAdd()`);
  ok(!d.getElementById("ios-top-strip"), "…not added during the start-up fade");
  w.eval(`vaultBootReveal()`); await sleep(450);
  ok(d.querySelectorAll("#ios-top-strip").length === 1, "…added once the fade has finished");
  w.eval(`openMenuSheet(); closeSheets();`); await sleep(350);
  ok(d.querySelectorAll("#ios-top-strip").length === 1, "…and still there, once, after the Menu opens and closes");
  ok(d.getElementById("about-version-meta").textContent.trim() === "Version " + d.getElementById("version-footer").textContent.trim() && /^v8\.(1\.([5-9]|\d\d)|[2-9])|^v9/.test(d.getElementById("version-footer").textContent.trim()), "version v8.1.5 or later, About matches the footer");
  w.close();

  // Safari's browser: nothing
  const b = load(false); await sleep(1200);
  ok(!b.window.document.documentElement.classList.contains("vapp") && !stripShown(b.window.document), "Safari's browser: no bar shown");
  b.window.close();

  ok(!errors.filter(e => !/Not implemented|offline \(test\)/.test(e)).length, "no page errors: " + errors.join(" | "));
  console.log(`v8_1_5: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 300);
