// v8.1.0, second part: search and Transactions (queue-v8.1.0.md #14–#23). Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_1_0b.test.js
// "Now" is pinned to Tue 1 Dec 2026, 9 am in Brisbane.
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const SEED = fs.readFileSync(path.join(__dirname, "fixtures", "sample-vault.js"), "utf8");
const FIXED = new Date("2026-12-01T09:00:00+10:00").getTime();
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", e => errors.push(String(e.message || e)));
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
  beforeParse(w) {
    const RD = w.Date;
    class MD extends RD { constructor(...a) { if (!a.length) super(FIXED); else super(...a); } static now() { return FIXED; } }
    MD.UTC = RD.UTC; MD.parse = RD.parse; w.Date = MD;
    w.fetch = () => Promise.reject(new Error("offline (test)"));
    w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
    w.scrollTo = () => {};
    w.Element.prototype.scrollIntoView = () => {};
  },
});
const w = dom.window, d = w.document;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const E = s => w.eval(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const $ = id => d.getElementById(id);
const J = x => JSON.stringify(x);
const chips = () => [...d.querySelectorAll("#as-chips .as-chip")].map(c => c.querySelector(".as-chip-l").textContent);
const reset = () => E(`asF = asBlank(); asSetQuery(""); asPage = 1; sortKey = "date"; sortDir = "asc"; yearMode = "calendar"; fyStartMonth = 7; fyStartDay = 1;
  document.activeElement && document.activeElement.blur && document.activeElement.blur(); asRender();`);
const L = q => JSON.parse(E(`JSON.stringify(vsParse(${J(q)}).words.map(w => w.kind === "unknown" ? "?" + w.text : vsWordLabel(w, false)))`));
const K = q => JSON.parse(E(`JSON.stringify(vsParse(${J(q)}).words.map(w => w.kind))`));
const ids = q => JSON.parse(E(`JSON.stringify(asResults(asF, ${J(q)}).map(t => t.id).sort())`));
const sorted = q => JSON.parse(E(`JSON.stringify(asSorted(asResults(asF, ${J(q)}), asF, ${J(q)}).map(t => t.id))`));
const homeIds = q => JSON.parse(E(`JSON.stringify((vhSearchMatches(${J(q)}) || []).map(t => t.id).sort())`));
const fire = (el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true }));

setTimeout(async () => {
  E(SEED);
  // A small known set on top of the sample: accounts with punctuation and accents, a GBP and a USD
  // account, and amounts for cents, ranges and currencies (all in Nov 2025 – Nov 2026).
  E(`(() => {
       accounts.push({ id: "stg", name: "St. George", color: "#888", currency: "AUD" },
                     { id: "cafe", name: "Café Fund", color: "#999", currency: "AUD" },
                     { id: "ings", name: "ING Savings", color: "#aaa", currency: "AUD" },
                     { id: "uk", name: "Monzo", color: "#bbb", currency: "GBP" },
                     { id: "us", name: "Chase", color: "#ccc", currency: "USD" },
                     { id: "smj", name: "Smith, J.", color: "#ddd", currency: "AUD" });
       const put = (ds, amt, tab, acc, id, sub) => { const k = yearKeyForDate(ds); data[k] = data[k] || { saved: [], removed: [] };
         data[k][tab].push([ds, amt, id, 1800000000000, sub || null, null, acc]); };
       put("2026-11-03", 50, "saved", "stg", "x50");
       put("2026-11-04", 150, "saved", "stg", "x150");
       put("2026-11-05", 1250, "saved", "stg", "x1250");
       put("2026-11-06", 139.50, "saved", "stg", "x13950");
       put("2026-11-07", 0.50, "saved", "stg", "x050");
       put("2026-11-08", 75, "saved", "cafe", "xcafe");
       put("2026-11-09", 20, "saved", "ings", "xings");
       put("2026-11-10", 50, "saved", "uk", "xuk50");
       put("2026-11-11", 12.50, "saved", "uk", "xuk1250");
       put("2026-11-12", 50, "saved", "us", "xus50");
       put("2026-11-13", 1200.50, "saved", "us", "xus1200");
       put("2026-11-14", 300, "removed", "stg", "xw300");
       put("2026-11-15", 5, "saved", "smj", "xsmj");
     })();
     _dataVersion++; _invalidateYearCache(); document.getElementById("welcome-modal")?.classList.add("hidden");
     window.__toasts = []; toast = (m, k) => { window.__toasts.push([m, k]); };
     switchTab("all");`);
  await sleep(50);
  reset();
  const n = js => E(`vhAllTx().filter(t => ${js}).length`);

  // ══ #14 commas and full stops ═════════════════════════════════════════════
  ok(J(L("ing, june")) === J(["ING", "June"]), "#14 'ing, june' is ING and June: " + J(L("ing, june")));
  ok(J(L("ing,june")) === J(["ING", "June"]), "#14 'ing,june' splits too");
  ok(J(L("deposit.")) === J(["Deposits"]), "#14 a trailing full stop doesn't count: " + J(L("deposit.")));
  ok(J(L("deposits!")) === J(["Deposits"]) && J(L("interest?")) === J(["Interest"]), "#14 ! and ? at the end don't count");
  ok(J(L("1,250")) === J(["Contains 1250"]) && ids("1,250").includes("x1250"), "#14 '1,250' is still one number: " + J(L("1,250")));
  ok(J(L("139.50")) === J(["Contains 139.50"]), "#14 a decimal point inside a number stays");
  ok(J(L("st. george")) === J(["St. George"]) && J(L("st george")) === J(["St. George"]), "#14 'st. george' and 'st george' find St. George: " + J(L("st. george")) + J(L("st george")));
  ok(J(L("smith, j.")) === J(["Smith, J."]), "#14 'smith, j.' finds Smith, J.: " + J(L("smith, j.")));
  ok(ids("st. george 1250").join() === "x1250", "#14 the account and a number together");
  ok(E(`vsEditSpan("ing, june", vsParse("ing, june").words[0], "")`) === "june", "#14 removing a word takes its comma too");
  ok(E(`vsEditSpan("ing, june", vsParse("ing, june").words[1], "")`) === "ing", "#14 …from either side");

  // ══ #15 linking words ════════════════════════════════════════════════════
  ok(/^ING\b/.test(L("in")[0]) && L("in").length === 1, "#15 'in' alone matches as before (ING, and ING Savings here): " + J(L("in")));
  ok(J(L("deposits in june")) === J(["Deposits", "June"]), "#15 'deposits in june' = Deposits and June: " + J(L("deposits in june")));
  ok(J(L("ing or ubank")) === J(["ING", "UBank"]), "#15 'ing or ubank' = both: " + J(L("ing or ubank")));
  ok(J(L("interest from ubank")) === J(["Interest", "UBank"]), "#15 'interest from ubank'");
  ok(J(L("ing and the ubank")) === J(["ING", "UBank"]), "#15 several linking words go; none is 'not recognised'");
  ok(ids("deposits in june").length === n(`t.kind === "dep" && t.date.slice(5, 7) === "06"`), "#15 every June deposit");
  E(`accounts.push({ id: "thef", name: "The", color: "#123", currency: "AUD" })`);
  ok(J(L("the ing")) === J(["The", "ING"]), "#15 an account called 'The' still counts: " + J(L("the ing")));
  E(`accounts = accounts.filter(a => a.id !== "thef")`);

  // ══ #16 financial years ══════════════════════════════════════════════════
  const fyIds = n(`t.date >= "2025-07-01" && t.date <= "2026-06-30"`);
  ["fy26", "fy2026", "fy 2025-26", "fy25-26", "2025-26", "FY26"].forEach(q => {
    ok(J(L(q)) === J(["FY 2025-26"]) && ids(q).length === fyIds, `#16 '${q}' is FY 2025-26 (1 Jul 2025 – 30 Jun 2026): ` + J(L(q)) + " " + ids(q).length + "/" + fyIds);
  });
  ok(E(`yearMode`) === "calendar", "#16 the year format is unchanged");
  ok(J(L("2026")) === J(["Contains 2026 or dated 2026"]), "#16 a plain 2026 is still the calendar year");
  ok(J(L("2026-11")) === J(["November 2026"]), "#16 '2026-11' is still a month");
  E(`fyStartMonth = 4; fyStartDay = 6`);
  ok(E(`JSON.stringify(vsParse("fy26").words[0].win)`) === J(["2025-04-06", "2026-04-05"]), "#16 by the FY start (6 Apr): " + E(`JSON.stringify(vsParse("fy26").words[0].win)`));
  E(`fyStartMonth = 7; fyStartDay = 1`);
  // the note
  const note = () => $("as-fy-note");
  E(`localStorage.removeItem("vault_fy_note_hidden"); asSetQuery("fy26"); asRender()`);
  ok(note().style.display !== "none" && /Switch Vault to financial years\?/.test(note().textContent) && /Year format…/.test(note().textContent), "#16 the note shows in calendar mode: " + note().textContent);
  let opened = false;
  E(`window.__oyf = openYearFormatPopup; openYearFormatPopup = () => { window.__opened = true; }`);
  $("as-fy-go").click();
  ok(E(`!!window.__opened`) && E(`yearMode`) === "calendar", "#16 'Year format…' opens the Year format tray and changes nothing by itself");
  E(`openYearFormatPopup = window.__oyf`);
  $("as-fy-x").click();
  ok(note().style.display === "none" && E(`localStorage.getItem("vault_fy_note_hidden")`) === "2026-12-01", "#16 ✕ hides it for today");
  E(`asSetQuery("fy 2024-25"); asRender()`);
  ok(note().style.display === "none", "#16 …and another FY the same day doesn't bring it back");
  E(`localStorage.setItem("vault_fy_note_hidden", "2026-11-30"); asRender()`);
  ok(note().style.display !== "none", "#16 it's back on a later day");
  E(`yearMode = "financial"; asRender()`);
  ok(note().style.display === "none", "#16 never in FY mode");
  reset();
  E(`asSetQuery("ubank"); asRender()`);
  ok(note().style.display === "none", "#16 no note without a typed FY");
  E(`localStorage.removeItem("vault_fy_note_hidden")`);
  // still being typed
  ok(E(`vsParse("fy").words[0].pending`) && E(`vsParse("fy 2025-").words[0].pending`), "#16 'fy' and 'fy 2025-' are being typed");
  ok(J(L("this fy")) === J([E(`vsParse("this fy").words[0] && vsWordLabel(vsParse("this fy").words[0])`)]) && E(`vsParse("this fy").words[0].fy === true`), "#16 'this fy' still works, and counts as a typed FY");

  // ══ #17 cents ════════════════════════════════════════════════════════════
  const s50 = sorted("50").filter(id => /^x/.test(id));
  ok(s50.indexOf("x13950") > s50.indexOf("x50") && s50.indexOf("x13950") > s50.indexOf("x150") && s50.indexOf("x13950") > s50.indexOf("x1250"), "#17 '50' ranks $50, $150, $1,250 above $139.50: " + J(s50));
  ok(ids("50").includes("x13950"), "#17 …but still finds $139.50");
  ["50c", "50¢", "¢50", ".50", "0.50", "50 cents"].forEach(q => {
    const r = sorted(q).filter(id => /^x/.test(id));
    ok(r[0] === "x050" && r.includes("x13950") && !r.includes("x50") && !r.includes("x150"), `#17 '${q}': cents .50 only, exactly 50c first: ` + J(r));
  });
  ok(J(L("50 cents")) === J(["Cents · .50"]) && K("50 cents").length === 1, "#17 '50 cents' is one word, 'Cents · .50': " + J(L("50 cents")));
  ok(J(L("5c")) === J(["Cents · .05"]), "#17 '5c' is .05");

  // ══ #18 more words ═══════════════════════════════════════════════════════
  const lab = q => L(q).join("|");
  ok(lab("one off") === "One-off" && lab("once") === "One-off", "#18 'one off', 'once' = One-off: " + lab("one off") + "/" + lab("once"));
  ok(lab("interests") === "Interest" && lab("earned") === "Interest", "#18 'interests', 'earned' = Interest");
  ok(lab("removed") === "Withdrawals" && lab("withdrew") === "Withdrawals" && lab("withdrawing") === "Withdrawals", "#18 removed, withdrew, withdrawing = Withdrawals");
  ok(lab("deposited") === "Deposits", "#18 deposited = Deposits");
  ok(lab("regular") === "Recurring" && lab("repeating") === "Recurring" && lab("automatic") === "Recurring", "#18 regular, repeating, automatic = Recurring");
  ok(E(`["once", "earned", "removed", "regular"].every(t => vsVocab().some(v => v.term === t))`), "#18 the words are in the vocabulary (suggestions, typing)");
  ok(E(`vsSuggest("withdrwing")[0] && vsSuggest("withdrwing")[0].term`) === "withdrawing", "#18 'withdrwing' → withdrawing");

  // ══ #19 amount ranges ════════════════════════════════════════════════════
  const inR = (lo, hi, js = "true") => n(`t.amt >= ${lo} - 0.005 && t.amt <= ${hi} + 0.005 && (${js})`);
  ok(lab(">100") === "Over $100.00" && lab("over 100") === "Over $100.00" && lab("more than 100") === "Over $100.00" && lab("above 100") === "Over $100.00", "#19 the 'over' forms: " + lab(">100"));
  ok(lab("<50") === "Under $50.00" && lab("under 50") === "Under $50.00" && lab("less than 50") === "Under $50.00" && lab("below 50") === "Under $50.00", "#19 the 'under' forms");
  ok(lab("100-500") === "$100.00 – $500.00" && lab("100 to 500") === "$100.00 – $500.00" && lab("between 100 and 500") === "$100.00 – $500.00", "#19 the 'between' forms: " + lab("100-500"));
  ok(ids("over 100").length === n(`t.amt > 100.005`), "#19 over 100 = more than $100");
  ok(ids("under 50").length === n(`t.amt < 49.995`), "#19 under 50 = less than $50");
  ok(ids("100-500").length === inR(100, 500), "#19 100-500 includes both ends");
  ok(ids("under 20 over 1000").length === n(`t.amt < 19.995 || t.amt > 1000.005`), "#19 two ranges mean either");
  ok(J(L("10-12")) === J(["10 Dec"]), "#19 '10-12' is a date (Australian order): " + J(L("10-12")));
  ok(E(`(vsParse("10-12").words[0].comp || [])[0].fill`) === "10 to 12", "#19 …with the amounts offered while it's typed");
  ok(J(L("10-50")) === J(["$10.00 – $50.00"]), "#19 '10-50' isn't a day, so it's a range");
  ok(J(L("18-11")) === J(["18 Nov"]), "#19 '18-11' is still a date (#9)");
  ok(E(`vsParse("over").words[0].pending`) && E(`vsParse("between 100").words[0].pending`) && E(`vsParse("between 100 and").words[0].pending`) && E(`vsParse("more than").words[0].pending`), "#19 a range being typed is pending");
  E(`asF.amtMode = "range"; asF.amin = "1000"; asF.amax = ""`);
  ok(ids("under 20 over 1000").length === n(`t.amt > 1000.005`), "#19 Filters' Amount still narrows a typed range");
  reset();

  // ══ #20 accents, two-word names while typing ═══════════════════════════
  ok(J(L("cafe")) === J(["Café Fund"]) && J(L("café")) === J(["Café Fund"]) && J(L("CAFÉ")) === J(["Café Fund"]), "#20 'cafe' and 'café' find Café Fund: " + J(L("cafe")));
  ok(ids("cafe").join() === "xcafe", "#20 …and its rows");
  ok(J(L("ing sav")) === J(["ING Savings"]), "#20 'ing sav' while typing = ING Savings only: " + J(L("ing sav")));
  ok(ids("ing sav").join() === "xings", "#20 …its rows only");
  ok(J(L("ing sav ")) === J(["ING", "ING Savings"]), "#20 finished with a space, the words mean either again: " + J(L("ing sav ")));
  ok(J(L("ing savings")) === J(["ING Savings"]), "#20 the whole name");

  // ══ #21 currencies ═══════════════════════════════════════════════════════
  ["£50", "50£", "50 pounds", "gbp50", "50gbp", "50 gbp", "gbp 50", "50 quid"].forEach(q => {
    const r = sorted(q).filter(i => /^x/.test(i));
    ok(r[0] === "xuk50" && r.every(i => /^xuk/.test(i)) && /^GBP · /.test(lab(q)), `#21 '${q}' → GBP accounts only ($12.50 last, by its cents): ` + lab(q) + " " + J(r));
  });
  ok(ids("50").includes("xuk50") && ids("50").includes("xus50") && ids("50").includes("x50"), "#21 a plain '50' matches every currency");
  const dollars = ids("$50");
  ok(dollars.includes("x50") && dollars.includes("xus50") && !dollars.includes("xuk50"), "#21 '$50' → every dollar currency, not GBP: " + J(dollars.filter(i => /^x/.test(i))));
  ok(lab("$50") === "Dollars · Contains 50", "#21 '$50' chip: " + lab("$50"));
  ["AU$50", "A$50", "aud 50", "50aud", "aud50"].forEach(q => {
    const r = ids(q);
    ok(r.includes("x50") && !r.includes("xus50") && !r.includes("xuk50"), `#21 '${q}' → AUD only: ` + lab(q));
  });
  ["US$50", "usd50", "50 usd"].forEach(q => { const r = sorted(q).filter(i => /^x/.test(i)); ok(r[0] === "xus50" && r.every(i => /^xus/.test(i)), `#21 '${q}' → USD only: ` + J(r)); });
  ok(ids("NZ$50").length === 0 && lab("NZ$50") === "No NZD accounts", "#21 NZ$ with no NZD account: " + lab("NZ$50"));
  ok(ids("€1.200,50").length === 0 && lab("€1.200,50") === "No EUR accounts", "#21 '€1.200,50' with no EUR account → No EUR accounts: " + lab("€1.200,50"));
  ok(E(`vsParse("€1.200,50").words[0].val`) === 1200.5, "#21 '1.200,50' is 1,200.50");
  ok(ids("usd 1.200,50").join() === "xus1200", "#21 a European amount in a held currency");
  ok(J(sorted("50p").filter(i => /^x/.test(i))) === J(["xuk1250"]) && /^GBP · Cents · \.50$/.test(lab("50p")), "#21 '50p' → GBP amounts with .50: " + lab("50p"));
  ok(lab("gbp") === "GBP" && ids("gbp").length === n(`t.cur === "GBP"`), "#21 'gbp' on its own: GBP");
  ok(lab("pounds") === "GBP" && lab("£") === "GBP", "#21 'pounds' and '£' on their own: GBP");
  ok(lab("eur") === "No EUR accounts" && ids("eur").length === 0, "#21 a currency you hold no account in: 'No EUR accounts', not 'not recognised': " + lab("eur"));
  ok(lab("-£50") === "Withdrawals · GBP · Contains 50", "#21 with a minus: " + lab("-£50"));
  ok(lab("=£50") === "GBP · Exactly £50.00", "#21 exactly, in pounds: " + lab("=£50"));
  ok(lab("over £10") === "GBP · Over £10.00" && ids("over £10").join() === "xuk1250,xuk50", "#21 a range in pounds: " + lab("over £10"));
  // Typing a currency is a word on its way, not a typo
  ["50 po", "gb", "a$", "us$5", "fy2"].forEach(q => ok(E(`(() => { const ws = vsParse(${J(q)}).words; const l = ws[ws.length - 1]; return l.kind !== "unknown" || vsCanGrow(l); })()`), `#21 '${q}' can still grow`));
  // Home's quick-find shares the engine
  ok(homeIds("£50").every(i => /^xuk/.test(i)) && homeIds("£50").includes("xuk50") && homeIds("cafe").join() === "xcafe", "#21/#20 Home's quick-find reads them the same");

  // ══ chips: ⇄ only on a plain number ═════════════════════════════════════
  E(`asSetQuery("50 over 100 50c £20"); asRender()`);
  ok(d.querySelectorAll("#as-chips .as-flip").length === 2, "⇄ on '50' and '£20' only, not the range or the cents: " + d.querySelectorAll("#as-chips .as-flip").length);
  reset();

  // ══ #22 the export's money format ═══════════════════════════════════════
  ok(E(`EXPORT_MONEY`) === "#,##0.00" && !/;/.test(E(`EXPORT_MONEY`)), "#22 the money format has no negative section");

  // ══ #23 a row's type pill filters by its type ═════════════════════════════
  ok(!d.querySelector("#report-panel .as-sum") && !$("as-net"), "#23 no summary cards on Transactions");
  ok(/^Total \(/.test($("as-foot-label").textContent) && !!$("as-foot-total").textContent, "#23 the Total row still shows the net");
  const pill = k => d.querySelector(`#as-body button.type-pill[data-as-type="${k}"]`);
  ok(pill("dep") && pill("wit") && pill("int"), "#23 each row's type pill is a button (Deposit, Interest, Withdrawal)");
  pill("int").click();
  ok(E(`asF.types.join()`) === "int" && chips().join() === "Interest", "#23 tapping Interest shows only interest, with its chip: " + chips());
  ok(E(`_asRows.every(t => t.kind === "int")`) && E(`_asRows.length`) === n(`t.kind === "int"`), "#23 …the list is interest only");
  E(`asOpenSheet()`);
  ok([...d.querySelectorAll("#as-f-body [data-tp].on")].map(b => b.dataset.tp).join() === "int", "#23 Filters' Types shows it");
  E(`asCloseSheet(false)`);
  pill("int").click();
  ok(E(`asF.types.length`) === 0 && chips().length === 0, "#23 tapping it again shows every type");
  pill("wit").click();
  ok(E(`asF.types.join()`) === "wit", "#23 Withdrawal pill: withdrawals only");
  E(`asF.types = ["dep", "int"]; asRender()`);
  pill("dep").click();
  ok(E(`asF.types.join()`) === "dep", "#23 a pill replaces Filters' types with its own");
  reset();
  // a hold on the row still edits it, and the tap that ends the hold doesn't filter
  E(`_asHeldAt = Date.now()`);
  pill("dep").click();
  ok(E(`asF.types.length`) === 0, "#23 a tap just after a hold opened the edit tray is ignored");
  E(`_asHeldAt = 0`);
  reset();

  ok(!errors.length, "no page errors: " + errors.join(" | "));
  console.log(`v8_1_0b: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 400);
