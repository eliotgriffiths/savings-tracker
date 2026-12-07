// v8.2.7: the preview sandbox's sample data is made up. Until v8.2.6 PREVIEW_SEED held real
// transactions (review 7 Dec 2026). It's now built by buildPreviewSeed() from a seeded random
// generator, up to today, with accounts, recurring rules and goals that cover every feature.
// Run from the repo root: npm install jsdom && TZ=Australia/Brisbane node tests/v8_2_7.test.js
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const NOW = new Date("2026-12-07T08:30:00+10:00").getTime();
const errors = [];
const load = (sandbox) => {
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(String(e.message || e)));
  return new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
    beforeParse(w) {
      const RD = w.Date;
      class MD extends RD { constructor(...a) { if (!a.length) super(NOW); else super(...a); } static now() { return NOW; } }
      MD.UTC = RD.UTC; MD.parse = RD.parse; w.Date = MD;
      w.fetch = () => Promise.reject(new Error("offline (test)"));
      w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
      w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
      Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
      // The preview runs in an iframe: window.self !== window.top
      if (sandbox) Object.defineProperty(w, "self", { get: () => ({}), configurable: true });
    },
  });
};
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

setTimeout(async () => {
  try {
    // ══ the source ════════════════════════════════════════════════════════════
    ok(!/real transaction data/.test(html), "the seed no longer says it's real transaction data");
    ok(/PREVIEW_SEED: made-up transactions/.test(html), "the seed says it's made up");
    const seedStart = html.indexOf("const PREVIEW_SEED");
    ok(seedStart > 0 && /const PREVIEW_SEED = buildPreviewSeed\(\);/.test(html), "PREVIEW_SEED is built, not a literal list");
    ok(!/\["20\d\d-\d\d-\d\d",\s*[\d.]+\s*,\s*null/.test(html.slice(html.indexOf("const SEED"), seedStart + 200)), "no literal rows are left in the seed");

    // ══ production: nothing seeded ════════════════════════════════════════════
    const prod = load(false), pw = prod.window; await sleep(1200);
    const PE = s => pw.eval(s);
    ok(PE("inSandbox") === false, "production isn't the sandbox");
    ok(PE("Object.values(data).reduce((n,b)=>n+b.saved.length+b.removed.length,0)") === 0, "production starts empty");
    ok(PE("goals.length") === 0 && PE("recurRules.length") === 0, "production has no sample goals or rules");
    const vf = pw.document.getElementById("version-footer").textContent.trim();
    ok(/^v8\.(2\.([7-9]|\d\d)|([3-9]|\d\d)\.\d+)$|^v9/.test(vf) && pw.document.getElementById("about-version-meta").textContent.trim() === "Version " + vf, "version v8.2.7 or later, About matches: " + vf);
    ok(Number(PE("SANDBOX_SEED_VERSION")) >= 9, "the sandbox seed version is bumped, so old previews re-seed");

    // ══ the generator ═════════════════════════════════════════════════════════
    const rows = JSON.parse(PE(`JSON.stringify((() => { const o = buildPreviewSeed(), r = [];
      Object.values(o).forEach(b => { b.saved.forEach(t => r.push([...t, "dep"])); b.removed.forEach(t => r.push([...t, "wit"])); }); return r; })())`));
    const again = PE("JSON.stringify(buildPreviewSeed())") === PE("JSON.stringify(buildPreviewSeed())");
    ok(again, "the same day gives the same data");
    ok(rows.length > 150, "plenty of rows: " + rows.length);
    ok(rows.every(t => /^\d{4}-\d\d-\d\d$/.test(t[0]) && t[1] > 0 && Math.round(t[1] * 100) === Math.round(t[1] * 100 + 1e-9)), "every row has a date and a positive amount in cents");
    ok(rows.every(t => t[0] <= "2026-12-07"), "nothing is dated after today");
    ok(rows.some(t => t[0].startsWith("2026-12")), "this month has rows");
    ok(rows.some(t => t[0] <= "2024-12-31"), "two years of history");
    ok(new Set(rows.map(t => t[2])).size === rows.length, "every row has its own id");
    const accs = JSON.parse(PE("JSON.stringify(PREVIEW_ACCOUNTS)"));
    ok(accs.every(a => rows.some(t => t[6] === a.id)), "every sample account has rows");
    ok(new Set(accs.map(a => a.currency)).size >= 4, "four currencies");
    ok(accs.some(a => a.name.length > 32), "one account has a long name");
    ok(accs.every(a => PE("ACCOUNT_COLORS").includes(a.color)), "the accounts use the app's own colours");
    ok(rows.filter(t => t[4] === "interest").length >= 24, "monthly interest");
    ok(rows.some(t => t[7] === "wit") && rows.some(t => t[7] === "dep"), "deposits and withdrawals");
    ok(rows.some(t => t[1] >= 100000), "a six-figure amount");
    ok(rows.some(t => t[1] === 0.01), "a one-cent row");
    const days = {}; rows.forEach(t => days[t[0]] = (days[t[0]] || 0) + 1);
    ok(Object.values(days).some(n => n > 1), "some days have more than one row");

    // ══ the sandbox: data, rules and goals ════════════════════════════════════
    const sb = load(true), sw = sb.window; await sleep(1500);
    const SE = s => sw.eval(s), SJ = s => JSON.parse(SE(`JSON.stringify(${s})`));
    ok(SE("inSandbox") === true, "the iframe is the sandbox");
    const all = SJ(`(() => { const r = []; Object.values(data).forEach(b => r.push(...b.saved, ...b.removed)); return r; })()`);
    ok(all.length > rows.length, "the recurring rules posted their rows too: " + all.length + " > " + rows.length);
    ok(all.every(t => t[0] <= "2026-12-07"), "no row after today in the sandbox");
    ok(SJ("accounts.map(a => a.id)").join() === accs.map(a => a.id).join(), "the sandbox has the sample accounts");
    const rules = SJ("recurRules");
    ok(rules.length >= 6 && new Set(rules.map(r => r.freq)).size === 5, "rules of every frequency");
    ok(rules.every(r => accs.some(a => a.id === r.account)), "every rule is on a sample account");
    ok(rules.some(r => r.endDate && r.endDate < "2026-12-07") && rules.some(r => r.endDate && r.endDate > "2026-12-07"), "one rule ended, one ends later");
    ok(rules.every(r => all.some(t => t[5] === r.id)), "every rule has posted rows");
    const goals = SJ("goals");
    ok(goals.length >= 4 && goals.some(g => !g.accountId) && goals.some(g => g.since) && goals.some(g => g.deadline), "goals: whole vault, counted from a date, with a deadline");
    ok(goals.every(g => !g.accountId || accs.some(a => a.id === g.accountId)), "every goal is on a sample account");
    const home = sw.document.getElementById("home-panel").textContent;
    ok(!/NaN|undefined|Infinity/.test(home), "Home draws without NaN or undefined");
    ok(sw.document.querySelectorAll("#home-panel .vh-section, #home-panel section").length >= 10 || home.length > 2000, "Home has its sections");

    // ══ re-seeding drops the goals and tombstones too ═════════════════════════
    SE(`localStorage.setItem("vault_sandbox_seed_v", "8"); localStorage.setItem("vault_tombstones", JSON.stringify(["pv_1"])); localStorage.setItem("vault_goals", "[]")`);
    SE(`loadLocal(); loadAccounts(); loadGoals()`);
    ok(SE(`localStorage.getItem("vault_sandbox_seed_v")`) === SE("SANDBOX_SEED_VERSION"), "a stale preview re-seeds");
    ok(SE(`localStorage.getItem("vault_tombstones")`) === null, "re-seeding clears the tombstones");
    ok(SE("goals.length") >= 4, "re-seeding brings the goals back");
    ok(SE(`Object.values(data).some(b => b.saved.some(t => t[2] === "pv_1"))`), "the seeded row pv_1 isn't dropped by an old tombstone");
  } catch (e) { fail++; console.log("FAIL: threw", e.stack || e); }
  console.log(`v8.2.7: ${pass} passed, ${fail} failed, ${errors.length} page errors`);
  if (errors.length) console.log(errors.slice(0, 5));
  process.exit(fail || errors.length ? 1 : 0);
}, 0);
