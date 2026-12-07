// v8.2.8 (usability review, 7 Dec 2026, H1 and H2): changing the main currency.
// H1: Convert rebuilt every row as [date, amount, id, ts], so each lost its type, recurring link
// and account; it also multiplied rows in accounts that have a currency of their own, left
// recurring rules and goal targets alone, and didn't stamp the rows, so another device kept its
// old amounts on a tie (rules §8).
// H2: Reformat only left the accounts labelled with the old main currency, so they turned into
// foreign accounts and every total was converted.
// Every check below failed on v8.2.6 unless it says it guards something that already worked
// or that it's left as it was.
// Run from the repo root: npm install jsdom && TZ=Australia/Brisbane node tests/v8_2_8.test.js
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const errors = [];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

let clock = new Date("2026-12-07T08:30:00+10:00").getTime();
const tick = (ms = 1000) => (clock += ms);
const drive = { text: null };

// One device: its own page and storage. Drive is an in-memory file shared by every device.
function device(storage) {
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(String(e.message || e)));
  const dom = new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
    beforeParse(w) {
      const RD = w.Date;
      class MD extends RD { constructor(...a) { if (!a.length) super(clock); else super(...a); } static now() { return clock; } }
      MD.UTC = RD.UTC; MD.parse = RD.parse; w.Date = MD;
      w.fetch = () => Promise.reject(new Error("offline (test)"));
      w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
      w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
      Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
      Object.defineProperty(w, "crypto", { value: require("crypto").webcrypto, configurable: true });
      Object.entries(storage).forEach(([k, v]) => w.localStorage.setItem(k, v));
    },
  });
  const w = dom.window, E = s => w.eval(s);
  w.__drive = drive;
  E(`gdLinked = true; gdTokens = { accessToken: "x", refreshToken: "r", expiresAt: 9e15, fileId: "f" };
     gdReadFile = async () => window.__drive.text;
     gdWriteFile = async () => { window.__drive.text = await buildVaultPayload(); return true; };`);
  return {
    w, E, d: w.document, J: s => JSON.parse(E(`JSON.stringify(${s})`)),
    rows: () => JSON.parse(E(`JSON.stringify(Object.values(data).flatMap(y => [...y.saved, ...y.removed]))`)),
    sync: async () => { await E("triggerCloudSync()"); await sleep(5); },
  };
}

// The vault: ING and UBank in AUD (the main currency), Wise in EUR, Spare with no currency of
// its own (it follows the main one). Recurring rows, interest rows, withdrawals, a row with no
// account (the default's) and a row on a deleted account. The rules start later this month, so
// nothing posts while the test runs; a row's recurring link is the rule id as a string.
const T0 = 1000;
const rowsIn = [];
const put = (date, amt, id, kind, recur, acc, out) => rowsIn.push({ row: [date, amt, id, T0, kind, recur, acc], out: !!out });
for (let i = 1; i <= 9; i++) put(`2026-0${i}-03`, 100, "ub" + i, null, "111", "ub");
for (let i = 1; i <= 9; i++) put(`2026-0${i}-28`, 12.34 + i, "in" + i, "interest", null, i % 2 ? "ing" : "ub");
put("2026-05-10", 250, "ing1", null, "222", "ing");
put("2026-06-11", 80, "ing2", null, null, "ing", true);
put("2026-07-12", 500, "eur1", null, "333", "wise");
put("2026-08-13", 7.5, "eur2", "interest", null, "wise");
put("2026-09-14", 40, "eur3", null, null, "wise", true);
put("2026-10-15", 60, "sp1", null, null, "spare");
put("2026-10-16", 33, "noacc", null, null, undefined);
put("2026-10-17", 0.01, "tiny", null, null, "ing");
const vaultData = {};
rowsIn.forEach(({ row, out }) => {
  const y = row[0].slice(0, 4); vaultData[y] = vaultData[y] || { saved: [], removed: [] };
  const r = row.slice(); if (r[6] === undefined) r.length = 6;
  (out ? vaultData[y].removed : vaultData[y].saved).push(r);
});
const RULE = (id, amount, account) => ({ id, type: "deposit", amount, freq: "monthly", startDate: "2026-12-20", endDate: null, dow: null, nextDate: "2099-01-01", account, ts: T0 });
const BASE = {
  vault_accounts_v1: JSON.stringify([
    { id: "ing", name: "ING", color: "#e07a40", currency: "AUD", ts: 1 },
    { id: "ub", name: "UBank", color: "#4a8fc0", currency: "AUD", ts: 1 },
    { id: "wise", name: "Wise", color: "#7cc39a", currency: "EUR", ts: 1 },
    { id: "spare", name: "Spare", color: "#c9a14a", ts: 1 },
  ]),
  savings_data_v4: JSON.stringify(vaultData),
  vault_recurring_v1: JSON.stringify([RULE(111, 100, "ub"), RULE(222, 250, "ing"), RULE(333, 500, "wise")]),
  vault_goals: JSON.stringify([{ id: "g1", name: "House", target: 20000, accountId: null, ts: T0 }, { id: "g2", name: "Trip", target: 3000, accountId: "wise", ts: T0 }]),
  vault_currency: "AUD",
  vault_currency_ts: "1",
};
// Rates with AUD as the base, and with USD as the base once the main currency has changed.
const RATES_AUD = `exchangeRates = { date: todayLocal(), base: "AUD", rates: { AUD: 1, USD: 0.65, EUR: 0.6 } };`;
const RATES_USD = `exchangeRates = { date: todayLocal(), base: "USD", rates: { USD: 1, AUD: 1 / 0.65, EUR: 0.6 / 0.65 } };`;
const byId = rows => Object.fromEntries(rows.map(r => [r[2], r]));
const BEFORE = byId(rowsIn.map(x => x.row));
const inAud = r => ["ing", "ub", "spare", undefined, "gone"].includes(r[6]);

const pick = async (D, code, option) => {
  D.E(`onCurrencyChange("${code}"); selectCurrencyOption("${option}");`);
  await sleep(10);
  D.E(`confirmCurrencyChange()`);
  await sleep(60);   // ensureExchangeRates fails offline, then saves and draws
};

setTimeout(async () => {
  try {
    // ══ H1: Convert amounts ══════════════════════════════════════════════════
    {
      const D = device(BASE); await sleep(1200);
      D.E(`data["2026"].saved.push(["2026-11-01", 20, "orphan", ${T0}, null, null, "gone"]); saveLocal();`);   // an account deleted elsewhere
      BEFORE.orphan = ["2026-11-01", 20, "orphan", T0, null, null, "gone"];
      D.E(RATES_AUD);
      const warnBox = () => D.d.querySelector("#cc-convert-warn .vp-show-box") || D.d.getElementById("cc-convert-warn");
      D.E(`onCurrencyChange("USD"); selectCurrencyOption("convert");`); await sleep(10);
      const warn = warnBox().textContent.replace(/\s+/g, " ").trim();
      ok(/24 AUD transactions, 2 recurring rules and 2 goals/.test(warn), "the warning counts only what's in AUD: " + warn);
      ok(/Accounts in EUR keep their own amounts/.test(warn) && /Can't be undone/.test(warn), "the warning says EUR keeps its amounts: " + warn);
      D.E(`confirmCurrencyChange()`); await sleep(60);
      ok(D.E(`currencyCode`) === "USD", "the main currency is USD (guard)");

      const after = byId(D.rows());
      const ids = Object.keys(BEFORE);
      ok(Object.keys(after).length === ids.length, "no row lost or added: " + Object.keys(after).length + " of " + ids.length);
      const kept = ids.filter(id => after[id] && [0, 2, 4, 5, 6].every(k => after[id][k] === BEFORE[id][k]));
      ok(kept.length === ids.length, "every row keeps its date, id, type, recurring link and account: " + kept.length + " of " + ids.length +
        " (e.g. " + JSON.stringify(after.ub1) + ")");
      ok(ids.filter(id => after[id][4] === "interest").length === 10, "all 10 interest rows are still interest");
      ok(ids.filter(id => after[id][5] === "111").length === 9, "all 9 rows still link to their recurring rule");
      ok(ids.filter(id => after[id][6] === "ub").length === 13, "UBank still has its 13 rows");

      const conv = ids.filter(id => inAud(BEFORE[id]));
      ok(conv.every(id => after[id][1] === Math.max(0.01, +(BEFORE[id][1] * 0.65).toFixed(2))), "AUD rows are converted at the rate: " +
        conv.filter(id => after[id][1] !== +(BEFORE[id][1] * 0.65).toFixed(2)).map(id => id + " " + after[id][1]).join(", "));
      ok(conv.every(id => after[id][3] === clock), "…and stamped, so the new amounts win on every device (rules §8)");
      ok(after.noacc[1] === 21.45 && after.orphan[1] === 13, "a row with no account, or on a deleted one, counts as the main currency's");
      ok(after.tiny[1] === 0.01, "a cent never converts to nothing");
      ["eur1", "eur2", "eur3"].forEach(id =>
        ok(after[id][1] === BEFORE[id][1] && after[id][3] === T0, `${id}: a EUR row keeps its amount and time (it was multiplied too)`));

      const rules = Object.fromEntries(D.J(`recurRules`).map(r => [r.id, r]));
      ok(rules[111].amount === 65 && rules[222].amount === 162.5 && rules[111].ts === clock, "AUD recurring rules are converted and stamped: " + rules[111].amount + ", " + rules[222].amount);
      ok(rules[333].amount === 500 && rules[333].ts === T0, "the EUR rule keeps its amount");
      ok(D.J(`JSON.parse(vsGet(RECUR_KEY)).map(r => r.amount)`).join() === "65,162.5,500", "…and the rules are saved");
      const goals = D.J(`goals`);
      ok(goals[0].target === 13000 && goals[1].target === 1950 && goals.every(g => g.ts === clock), "goal targets (in the main currency) are converted and stamped: " + goals.map(g => g.target));
      ok(D.J(`JSON.parse(vsGet(GOALS_KEY)).map(g => g.target)`).join() === "13000,1950", "…and saved");

      const accs = Object.fromEntries(D.J(`accounts`).map(a => [a.id, a]));
      ok(accs.ing.currency === "USD" && accs.ub.currency === "USD" && accs.ing.ts === clock, "ING and UBank move to USD with their amounts (stamped)");
      ok(accs.wise.currency === "EUR" && accs.wise.ts === 1, "Wise stays EUR");
      ok(accs.spare.currency === undefined && D.E(`getAccountCurrency("spare")`) === "USD", "Spare still follows the main currency");
      ok(D.J(`JSON.parse(vsGet(ACCOUNTS_KEY)).map(a => a.currency || "-")`).join() === "USD,USD,EUR,-", "…and the accounts are saved");
      const stored = byId(D.J(`Object.values(JSON.parse(vsGet(DATA_KEY))).flatMap(y => [...y.saved, ...y.removed])`));
      ok(stored.ub1 && stored.ub1[6] === "ub" && stored.ub1[5] === "111" && stored.ub1[1] === 65, "the saved rows keep their fields too: " + JSON.stringify(stored.ub1));
      ok(D.d.getElementById("currency-change-popup").classList.contains("hidden"), "the dialog closes (guard)");
      D.w.close();
    }

    // ══ The balance is the same money after either choice ═════════════════════
    const balance = D => D.d.getElementById("grand-net").textContent.replace(/[^\d.\-]/g, "");
    {
      const D = device(BASE); await sleep(1200);
      D.E(RATES_AUD); D.E(`saveAndRender(null)`);
      const aud = parseFloat(balance(D));
      await pick(D, "USD", "convert");
      D.E(RATES_USD); D.E(`saveAndRender(null)`);
      const usd = parseFloat(balance(D));
      ok(Math.abs(usd - aud * 0.65) < 0.05, `after Convert the balance is the AUD balance in USD: ${aud} AUD → ${usd} USD (expected ${(aud * 0.65).toFixed(2)})`);
      D.w.close();
    }

    // ══ H2: Reformat only ════════════════════════════════════════════════════
    {
      const D = device(BASE); await sleep(1200);
      D.E(RATES_AUD); D.E(`saveAndRender(null)`);
      const before = balance(D);
      const rows0 = JSON.stringify(D.rows()), rules0 = D.E(`JSON.stringify(recurRules)`), goals0 = D.E(`JSON.stringify(goals)`);
      await pick(D, "USD", "reformat");
      D.E(RATES_USD); D.E(`saveAndRender(null)`);
      ok(JSON.stringify(D.rows()) === rows0, "Reformat leaves every row exactly as it was (guard)");
      ok(D.E(`JSON.stringify(recurRules)`) === rules0 && D.E(`JSON.stringify(goals)`) === goals0, "…and the rules and goals (guard)");
      const accs = Object.fromEntries(D.J(`accounts`).map(a => [a.id, a]));
      ok(accs.ing.currency === "USD" && accs.ub.currency === "USD", "ING and UBank are relabelled USD (they stayed AUD, so every total was converted)");
      ok(accs.wise.currency === "EUR", "Wise stays EUR");
      ok(D.E(`accounts.filter(a => getAccountCurrency(a.id) !== currencyCode).map(a => a.id).join()`) === "wise", "only Wise is foreign now");
      // The AUD accounts' amounts read the same; only Wise's EUR is valued from the new base.
      const wiseNet = 500 + 7.5 - 40;
      const audNet = parseFloat(before) - wiseNet / 0.6;
      const expect = audNet + wiseNet * 0.65 / 0.6;
      ok(Math.abs(parseFloat(balance(D)) - expect) < 0.05, `the balance keeps the AUD accounts' figures: ${before} → ${balance(D)} (expected ${expect.toFixed(2)}; v8.2.6 converted them)`);
      D.w.close();
    }

    // ══ No rates: Convert refuses and changes nothing ════════════════════════
    {
      const D = device(BASE); await sleep(1200);
      D.E(`exchangeRates = {}`);
      const rows0 = JSON.stringify(D.rows()), accs0 = D.E(`JSON.stringify(accounts)`);
      D.E(`onCurrencyChange("USD"); _selectedCurrencyOption = "convert"; confirmCurrencyChange();`); await sleep(30);
      ok(D.E(`currencyCode`) === "AUD" && JSON.stringify(D.rows()) === rows0 && D.E(`JSON.stringify(accounts)`) === accs0, "without a rate nothing changes (guard)");
      ok(!D.d.getElementById("currency-change-popup").classList.contains("hidden"), "…and the dialog stays open (guard)");
      D.E(`cancelCurrencyChange()`);
      D.w.close();
    }

    // ══ The warning keeps its fold after the per-account dialog ══════════════
    {
      const D = device(BASE); await sleep(1200);
      D.E(RATES_AUD);
      const warnEl = () => D.d.getElementById("cc-convert-warn");
      D.E(`onCurrencyChange("USD"); selectCurrencyOption("convert");`); await sleep(10);
      D.E(`cancelCurrencyChange()`); await sleep(10);
      D.E(`askAndChangeAccountCurrency("ub", "USD"); selectCurrencyOption("convert");`); await sleep(10);
      const box = warnEl().querySelector(".vp-show-box");
      ok(!!box && /all transaction amounts for this account/.test(box.textContent) && /1<\/strong> recurring rule/.test(box.innerHTML),
        "the account's warning is written inside the fold (it replaced the fold and its look)");
      D.E(`cancelCurrencyChange()`); await sleep(10);
      ok(/This changes every transaction's amount/.test(warnEl().textContent), "cancel puts the default text back (guard)");
      D.E(`onCurrencyChange("USD")`); await sleep(10);
      ok(/23 AUD transactions/.test(warnEl().querySelector(".vp-show-box").textContent), "the main currency's warning is written there again");
      D.E(`cancelCurrencyChange()`);
      D.w.close();
    }

    // ══ One account's Convert still works through the shared path ════════════
    {
      const D = device(BASE); await sleep(1200);
      D.E(RATES_AUD);
      D.E(`askAndChangeAccountCurrency("ub", "USD"); selectCurrencyOption("convert"); confirmCurrencyChange();`); await sleep(30);
      const after = byId(D.rows());
      ok(after.ub1[1] === 65 && after.ub1[3] === clock && after.ub1[5] === "111" && after.ub1[6] === "ub", "UBank's rows convert and keep their fields (guard): " + JSON.stringify(after.ub1));
      ok(after.ing1[1] === 250 && after.ing1[3] === T0 && after.in1[1] === BEFORE.in1[1], "ING's rows aren't touched (guard)");
      ok(D.J(`recurRules.map(r => r.amount)`).join() === "65,250,500", "only UBank's rule converts (guard)");
      ok(D.J(`goals.map(g => g.target)`).join() === "20000,3000", "goals keep their targets: they're in the main currency (guard)");
      ok(D.E(`getAccountCurrency("ub")`) === "USD" && D.E(`currencyCode`) === "AUD", "UBank is USD and the main currency stays AUD (guard)");
      D.w.close();
    }

    // ══ The other device gets the converted amounts ═════════════════════════
    {
      drive.text = null;
      const A = device(BASE), B = device(BASE); await sleep(1200);
      await A.sync(); await B.sync();
      tick();
      A.E(RATES_AUD); await pick(A, "USD", "convert");
      // The device that changed it is asked too, by its own next sync, since the file still says
      // AUD (as on v8.2.6). "Keep USD" writes the file in USD.
      const asked = D => !D.d.getElementById("currency-mismatch-popup").classList.contains("hidden");
      tick(); await A.sync(); await sleep(60);
      ok(asked(A), "the device that changed it is asked about the file's AUD (as before; not changed here)");
      await A.E(`resolveCurrencyMismatch("keep-local")`); await sleep(60);
      ok(JSON.parse(drive.text)._currency === "USD", "…and Keep USD writes the file in USD (guard)");
      tick(); B.E(`triggerCloudSync()`); await sleep(60);
      ok(asked(B), "the other device asks about the new currency (guard)");
      await B.E(`resolveCurrencyMismatch("keep-remote")`); await sleep(60);
      const b = byId(B.rows());
      ok(b.ub1[1] === 65 && b.ub1[5] === "111" && b.ub1[6] === "ub" && b.in1[4] === "interest", "it takes the converted rows, fields and all (it kept 100 under USD): " + JSON.stringify(b.ub1));
      ok(b.eur1[1] === 500, "…and leaves the EUR rows alone");
      ok(B.E(`currencyCode`) === "USD" && B.E(`getAccountCurrency("ub")`) === "USD" && B.E(`getAccountCurrency("wise")`) === "EUR", "…in USD, with Wise still EUR");
      ok(B.J(`recurRules.map(r => r.amount)`).join() === "65,162.5,500" && B.J(`goals.map(g => g.target)`).join() === "13000,1950", "…and the converted rules and goals");
      A.w.close(); B.w.close();
    }

    // ══ The version ══════════════════════════════════════════════════════════
    {
      const D = device(BASE); await sleep(1200);
      const vf = D.d.getElementById("version-footer").textContent.trim();
      ok(/^v8\.(2\.([8-9]|\d\d)|([3-9]|\d\d)\.\d+)$|^v9/.test(vf) && D.d.getElementById("about-version-meta").textContent.trim() === "Version " + vf, "version v8.2.8 or later, About matches: " + vf);
      D.w.close();
    }
  } catch (e) { fail++; console.log("FAIL: threw", e.stack); }
  const real = errors.filter(e => !/offline \(test\)|Not implemented/.test(e));
  ok(!real.length, "no page errors: " + real.slice(0, 3).join(" | "));
  console.log(`v8.2.8: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 50);
