// v8.1.3: the top bar rests below iOS 26's top blur (queue-v8.1.2.md #3, option A). Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_1_3.test.js
// Safari's blur itself can't run here: Eliot checks the look on his iPhone.
// v8.1.4 retired the gap (#3) and the pin (#1): those checks now say they're gone, and
// tests/v8_1_4.test.js checks what replaced them.
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const SEED = fs.readFileSync(path.join(__dirname, "fixtures", "sample-vault.js"), "utf8");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", e => errors.push(String(e.message || e)));
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
  beforeParse(w) {
    w.fetch = () => Promise.reject(new Error("offline (test)"));
    w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
    w.scrollTo = () => {};
    w.Element.prototype.scrollIntoView = () => {};
    Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
  },
});
const w = dom.window, d = w.document;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const E = s => w.eval(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const $ = id => d.getElementById(id);

setTimeout(async () => {
  // v8.1.2's on-and-off strip is gone for good (v8.1.4 brings a strip back, but only in the
  // installed app and kept in the page)
  ok(!/iosStripSync|iosStripQueue/.test(html), "no strip that comes and goes with scrolling");
  // v8.1.4 #3: the gap below the blur went ("remove the spacing because it look way to big now")
  ok(!/--top-clear/.test(html), "the gap went in v8.1.4: no --top-clear");
  ok(/#header \{ padding: env\(safe-area-inset-top, 0px\) 16px 0; height: calc\(52px \+ env\(safe-area-inset-top, 0px\)\); \}/.test(html), "the top bar is right under the status bar again (v8.1.4)");
  ok(!/\.as-top\.pinned/.test(html), "Transactions' search bar doesn't pin (v8.1.4 #1)");

  // v8.1.4 #1: the search bar no longer pins, so the pin-spot checks are retired
  E(SEED);
  E(`document.getElementById("welcome-modal")?.classList.add("hidden"); switchTab("all"); asRender();`);
  ok(!$("as-top-spacer") && typeof w.asPinTop === "undefined" && !$("as-top").classList.contains("pinned"), "the search bar has no pin and no spacer (v8.1.4)");

  // Start-up still fades in once; in Safari's browser (as jsdom is) no strip is added
  E(`document.documentElement.classList.add("vboot"); vaultBootReveal();`);
  await sleep(400);
  ok(!d.documentElement.classList.contains("vboot") && !d.documentElement.classList.contains("vboot-in") && !$("ios-top-strip").classList.contains("on"), "start-up fade unchanged, no strip shown (v8.2.0: the bar is in the HTML; Safari's browser never shows it)");

  ok($("about-version-meta").textContent.trim() === "Version " + $("version-footer").textContent.trim() && /^v8\.(1\.([3-9]|\d\d)|[2-9])|^v9/.test($("version-footer").textContent.trim()), "version v8.1.3 or later, About matches the footer");
  ok(!errors.filter(e => !/Not implemented|offline \(test\)/.test(e)).length, "no page errors: " + errors.join(" | "));
  console.log(`v8_1_3: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 400);
