// v8.2.1: the installed app's page runs under the status bar (status bar style black-translucent), so
// the top bar finally has the status bar's height and paints it (v8.2.0's debug log on Eliot's iPhone:
// the bar was shown but 0 px high, the page started below the status bar). Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_2_1.test.js
// Safari itself can't run here: Eliot checks the look on his iPhone (the Chrome sweep in the build
// checked every screen, sheet and tray with a 59 px status bar).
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
const css = (html.match(/<style>[\s\S]*?<\/style>/g) || []).join("\n");

setTimeout(async () => {
  try {
    // ── the page goes under the status bar ──────────────────────────────────────────────
    const metas = html.match(/<meta name="apple-mobile-web-app-status-bar-style"[^>]*>/g) || [];
    // v8.2.5: the tag is gone (black-translucent kept iOS's blur whatever the page did): tests/v8_2_5.test.js
    ok(metas.length === 0, "no status bar style tag (v8.2.5): " + metas.join(" "));
    ok(/<meta name="viewport" content="[^"]*viewport-fit=cover/.test(html), "viewport-fit=cover, so the insets are real");
    // ── and everything at the top clears it ─────────────────────────────────────────────
    const rule = (css.match(/html\.vapp #ios-top-strip \{[^}]*\}/) || [""])[0];
    ok(/top:0;/.test(rule) && /height:max\(12px, env\(safe-area-inset-top, 0px\)\)/.test(rule) && /background:var\(--bg1\)/.test(rule), "the bar is as high as the status bar (v8.2.5: and at least 12 px), solid in the top bar's colour");
    ok(/#header \{ padding: env\(safe-area-inset-top, 0px\) 16px 0; height: calc\(52px \+ env\(safe-area-inset-top, 0px\)\); \}/.test(css), "the top bar starts under the status bar");
    ok(/top: max\(18px, calc\(env\(safe-area-inset-top\) \+ 8px\)\);/.test(css), "toasts start under it");
    ok(/#debug-panel \{ top: env\(safe-area-inset-top, 0px\);/.test(css), "the debug log starts under it");
    // ── the installed app ───────────────────────────────────────────────────────────────
    const a = load(true); await sleep(1400);
    const d = a.window.document;
    ok(d.documentElement.classList.contains("vapp"), "installed: html.vapp");
    ok(d.getElementById("ios-top-strip").classList.contains("on"), "the bar is shown after the start-up fade");
    const log = d.getElementById("debug-log").textContent;
    ok(/── Start-up ──/.test(log) && /status bar style: not set/.test(log), "the start-up log says the status bar style (v8.2.5: none)");
    ok(/page \d+×\d+ · screen \d+×\d+/.test(log), "and the page's size beside the screen's, so a page that stops below the status bar shows");
    a.window.close();
    // ── Safari's browser: unchanged ─────────────────────────────────────────────────────
    const b = load(false); await sleep(1400);
    const bd = b.window.document;
    ok(!bd.documentElement.classList.contains("vapp") && !(bd.documentElement.classList.contains("vapp") && bd.getElementById("ios-top-strip").classList.contains("on")), "Safari's browser: no bar shown");
    ok(/#ios-top-strip \{ display:none; \}/.test(css), "…the bar is hidden outside the installed app");
    // ── version ──
    const vf = bd.getElementById("version-footer").textContent.trim();
    const v = (vf.match(/^v(\d+)\.(\d+)\.(\d+)$/) || []).slice(1).map(Number);
    ok(v.length === 3 && (v[0] > 8 || (v[0] === 8 && (v[1] > 2 || (v[1] === 2 && v[2] >= 1)))) && html.includes(`Version ${vf}<`), "version v8.2.1 or later, About matches: " + vf);
    b.window.close();
  } catch (e) { fail++; console.log("FAIL (threw):", e.stack.split("\n").slice(0, 3).join(" | ")); }
  const pageErrors = errors.filter(e => !/Not implemented|offline \(test\)/.test(e));
  pageErrors.forEach(e => { fail++; console.log("PAGE ERROR:", e); });
  console.log(`v8.2.1: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 300);
