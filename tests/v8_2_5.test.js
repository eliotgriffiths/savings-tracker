// v8.2.5: no status bar style tag. With "black-translucent" (v8.2.1–v8.2.4) iOS blurred the status bar
// whatever the page did (Eliot, 6 Dec 22:33: blurred even under the Menu and the debug log). Apple on
// WebKit bug 317153: "Please remove this key, and the status bar should automatically appear in the same
// color as the webpage." The page then starts below the status bar (inset 0), so the top bar is at least
// 12 px: iOS reads a box's colour only when it's over 10 px, 4 px down from the top.
// Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_2_5.test.js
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
const load = standalone => new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
  beforeParse(w) {
    w.fetch = () => Promise.reject(new Error("offline (test)"));
    w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
    w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
    Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
    Object.defineProperty(w.navigator, "standalone", { value: standalone, configurable: true });
  },
});

setTimeout(async () => {
  try {
    const head = html.slice(0, html.indexOf("</head>"));
    ok(!/<meta name="apple-mobile-web-app-status-bar-style"/.test(head), "no status bar style tag in <head>");
    ok(/<meta name="apple-mobile-web-app-capable" content="yes">/.test(head) && /<meta name="viewport" content="[^"]*viewport-fit=cover/.test(head), "still a Home Screen app, viewport-fit=cover");
    const rule = (css.match(/html\.vapp #ios-top-strip \{[^}]*\}/) || [""])[0];
    ok(/height:max\(12px, env\(safe-area-inset-top, 0px\)\)/.test(rule), "the top bar is at least 12 px, or the status bar's height where the page runs under it");
    ok(/position:fixed; top:0; left:0; right:0;/.test(rule) && /background:var\(--bg1\)/.test(rule) && !/opacity|transition|background-clip/.test(rule), "…fixed across the top, solid in the top bar's colour");
    ok(/#sheet-overlay \{[^}]*visibility: hidden;/.test(css) && /\.as-scrim \{[^}]*visibility:hidden;/.test(css), "closed overlays stay hidden (v8.2.4)");
    const a = load(true); await sleep(1400);
    const d = a.window.document;
    ok(d.documentElement.classList.contains("vapp") && !!d.getElementById("ios-top-strip"), "installed app: the bar is in the page after start-up");
    ok(/status bar style: not set/.test(a.window.eval("vaultEnvReport()")), "the debug log says there's no status bar style");
    const v = (d.getElementById("version-footer").textContent.trim().match(/^v(\d+)\.(\d+)\.(\d+)$/) || []).slice(1).map(Number);
    ok(v.length === 3 && (v[0] > 8 || (v[0] === 8 && (v[1] > 2 || (v[1] === 2 && v[2] >= 5)))) && d.getElementById("about-version-meta").textContent.trim() === "Version " + d.getElementById("version-footer").textContent.trim(), "version v8.2.5 or later, About matches the footer");
    a.window.close();
    const b = load(false); await sleep(1400);
    ok(!b.window.document.getElementById("ios-top-strip"), "Safari's browser: no bar");
    b.window.close();
  } catch (e) { fail++; console.log("FAIL (threw):", e.stack.split("\n").slice(0, 3).join(" | ")); }
  const pageErrors = errors.filter(e => !/Not implemented|offline \(test\)/.test(e));
  pageErrors.forEach(e => { fail++; console.log("PAGE ERROR:", e); });
  console.log(`v8.2.5: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 300);
