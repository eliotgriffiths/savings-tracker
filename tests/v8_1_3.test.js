// v8.1.3: the top bar rests below iOS 26's top blur (queue-v8.1.2.md #3, option A). Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_1_3.test.js
// Safari's blur itself can't run here: Eliot checks the look on his iPhone.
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
  // The strip is gone for good
  ok(!/ios-top-strip/.test(html) && !/iosStripSync|iosStripQueue/.test(html), "no strip: nothing turns Safari's blur off");
  // --top-clear: the status bar plus the larger of 44 px or 72 % of it, on a phone; just the status bar on a computer
  ok(/:root \{ --top-clear: env\(safe-area-inset-top, 0px\); \}/.test(html), "a computer: the status bar only");
  ok(/@media \(max-width: 640px\) \{\s*:root \{ --top-clear: calc\(env\(safe-area-inset-top, 0px\) \+ max\(44px, calc\(env\(safe-area-inset-top, 0px\) \* 0\.72\)\)\); \}/.test(html), "a phone: the status bar + max(44 px, 72 % of it)");
  ok(/#header \{ padding: var\(--top-clear\) 16px 0; height: calc\(52px \+ var\(--top-clear\)\); \}/.test(html), "the top bar rests below it (52 px bar, same height as before)");
  ok(/\.as-top\.pinned \{ position:fixed; top:var\(--top-clear\);/.test(html), "Transactions' search bar pins below it too");
  // What it works out to (the CSS, done by hand for the status bars we know)
  const clear = inset => inset + Math.max(44, inset * 0.72);
  ok(Math.round(clear(62)) === 107 && clear(20) === 64 && Math.round(clear(68)) === 117, "62 pt → 107 (Eliot's phone, blur measured to ~96–105), 20 → 64 (SE), 68 → 117");
  ok(clear(62) >= 105, "…covers the furthest blur measured (~105 pt on a 62 pt status bar)");

  // The search bar pins when it reaches its pinned spot
  E(SEED);
  E(`document.getElementById("welcome-modal")?.classList.add("hidden"); switchTab("all"); asRender();`);
  const sp = $("as-top-spacer"), hdr = $("header");
  hdr.style.paddingTop = "107px";
  let spTop = 200;
  sp.getBoundingClientRect = () => ({ top: spTop, bottom: spTop + 60, left: 0, right: 390, width: 390, height: 60 });
  E(`asPinTop()`);
  ok(!$("as-top").classList.contains("pinned"), "below its pinned spot: not pinned");
  spTop = 108; E(`asPinTop()`);
  ok(!$("as-top").classList.contains("pinned"), "just short of it: not yet");
  spTop = 106; E(`asPinTop()`);
  ok($("as-top").classList.contains("pinned"), "reaching it: pinned (no jump down)");
  spTop = 300; E(`asPinTop()`);
  ok(!$("as-top").classList.contains("pinned"), "scrolled back: unpinned");
  w.innerWidth = 1024; spTop = 50; E(`asPinTop()`);
  ok(!$("as-top").classList.contains("pinned"), "a computer: pins at the very top, as before");
  spTop = -1; E(`asPinTop()`);
  ok($("as-top").classList.contains("pinned"), "…once it's past the top");
  w.innerWidth = 390;

  // Start-up still fades in once, and nothing about the strip runs
  E(`document.documentElement.classList.add("vboot"); vaultBootReveal();`);
  await sleep(400);
  ok(!d.documentElement.classList.contains("vboot") && !d.documentElement.classList.contains("vboot-in") && !$("ios-top-strip"), "start-up fade unchanged, no strip added");

  ok($("about-version-meta").textContent.trim() === "Version " + $("version-footer").textContent.trim() && /^v8\.(1\.([3-9]|\d\d)|[2-9])|^v9/.test($("version-footer").textContent.trim()), "version v8.1.3 or later, About matches the footer");
  ok(!errors.filter(e => !/Not implemented|offline \(test\)/.test(e)).length, "no page errors: " + errors.join(" | "));
  console.log(`v8_1_3: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 400);
