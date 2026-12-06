// v8.2.3: Google Drive sign-in goes through the relay on Vault's own domain,
// https://signin.vaultsavings.app, instead of the Worker's workers.dev address. Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_2_3.test.js
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", e => errors.push(String(e.message || e)));
const calls = [];
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
  beforeParse(w) {
    w.fetch = (url, opts) => {
      calls.push({ url: String(url), opts });
      if (/\/refresh$/.test(String(url))) return Promise.resolve(new w.Response(JSON.stringify({ access_token: "a", expires_in: 3600 }), { status: 200, headers: { "Content-Type": "application/json" } }));
      return Promise.reject(new Error("offline (test)"));
    };
    w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
    w.scrollTo = () => {};
    w.Element.prototype.scrollIntoView = () => {};
    Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
  },
});
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

setTimeout(async () => {
  const w = dom.window, d = w.document;
  try {
    await sleep(400);
    ok(w.eval("GD_WORKER_URL") === "https://signin.vaultsavings.app", "the relay is on Vault's own domain");
    ok(!/workers\.dev/.test(html), "nothing in Vault calls a workers.dev address any more");
    ok(w.eval("GD_REDIRECT_URI") === "https://vaultsavings.app", "Google's redirect address is unchanged");
    // a refresh goes to the new address, with the same request as before
    calls.length = 0;
    w.eval(`gdTokens = { accessToken: "", refreshToken: "test-refresh", expiresAt: 0, fileId: "f" }`);
    await w.eval("gdRefreshAccessToken()");
    const c = calls.find(x => /\/refresh$/.test(x.url));
    ok(c && c.url === "https://signin.vaultsavings.app/refresh", "refresh posts to https://signin.vaultsavings.app/refresh: " + (c && c.url));
    ok(c && c.opts.method === "POST" && JSON.parse(c.opts.body).refresh_token === "test-refresh", "…with the same POST body as before");
    // the sign-in exchange uses the same constant
    ok(/fetch\(GD_WORKER_URL \+ "\/exchange"/.test(html) && /fetch\(GD_WORKER_URL \+ "\/refresh"/.test(html), "both routes use the one address");
    ok(d.getElementById("about-version-meta").textContent.trim() === "Version " + d.getElementById("version-footer").textContent.trim(), "About matches the footer");
    const v = (d.getElementById("version-footer").textContent.trim().match(/^v(\d+)\.(\d+)\.(\d+)$/) || []).slice(1).map(Number);
    ok(v.length === 3 && (v[0] > 8 || (v[0] === 8 && (v[1] > 2 || (v[1] === 2 && v[2] >= 3)))), "version v8.2.3 or later");
  } catch (e) { fail++; console.log("FAIL (threw):", e.stack.split("\n").slice(0, 3).join(" | ")); }
  const pageErrors = errors.filter(e => !/Not implemented|offline \(test\)/.test(e));
  pageErrors.forEach(e => { fail++; console.log("PAGE ERROR:", e); });
  console.log(`v8.2.3: ${pass} passed, ${fail} failed`);
  w.close();
  process.exit(fail ? 1 : 0);
}, 300);
