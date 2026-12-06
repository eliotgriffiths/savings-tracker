// v8.1.0: Transactions' dates and search (queue-v8.1.0.md #1–#13). Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_1_0.test.js
// "Now" is pinned to Sat 21 Nov 2026, 9 am in Brisbane (the dates in the queue doc).
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const SEED = fs.readFileSync(path.join(__dirname, "fixtures", "sample-vault.js"), "utf8");
const FIXED = new Date("2026-11-21T09:00:00+10:00").getTime();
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
const chips = () => [...d.querySelectorAll("#as-chips .as-chip")].map(c => c.querySelector(".as-chip-l").textContent + (c.querySelector(".as-fix") ? " " + c.querySelector(".as-fix").textContent : ""));
const reset = () => E(`asF = asBlank(); asSetQuery(""); asPage = 1; sortKey = "date"; sortDir = "asc"; yearMode = "calendar"; document.activeElement && document.activeElement.blur && document.activeElement.blur(); asRender();`);
const cnt = (q, f = "asF") => E(`asResults(${f}, ${JSON.stringify(q)}).length`);
const n = js => E(`vhAllTx().filter(t => ${js}).length`);
const shown = () => E(`_asRows.length`);
const fire = (el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true }));
const words = q => E(`JSON.stringify(vsParse(${JSON.stringify(q)}).words.map(w => ({ k: w.kind, win: w.win, md: w.md, iso: w.iso, l: w.kind === "unknown" ? null : vsWordLabel(w, false), wit: !!w.wit, pending: !!w.pending })))`);
const W = q => JSON.parse(words(q));
const homeQ = q => E(`(vhSearchMatches(${JSON.stringify(q)}) || []).length`);
const showN = () => +$("as-show").textContent.replace(/\D/g, "");
// v8.1.2 (#2): the Dates panel replaced iPhone's own list. Ticks the rows in the panel until exactly
// `vals` are ticked: Choose dates… first (so it fills from what's picked), then unticks, picks, All time.
const dpSet = vals => {
  E(`asDatesPanel(true)`);
  const want = new Set(vals), was = new Set([...d.querySelectorAll("#as-dpanel [data-dp].on")].map(b => b.dataset.dp));
  const order = v => v === "custom" && want.has(v) ? -1 : v === "all" ? 3 : v === "custom" ? 2 : want.has(v) ? 1 : 0;
  [...new Set([...was, ...want])].filter(v => was.has(v) !== want.has(v)).sort((a, b) => order(a) - order(b)).forEach(v => {
    if (v === "all" && !want.has("all")) return;            // All time unticks itself when something's picked
    if (d.querySelector(`#as-dpanel [data-dp="${v}"]`).classList.contains("on") === want.has(v)) return;
    d.querySelector(`#as-dpanel [data-dp="${v}"]`).click();
  });
};
const dpGroups = () => [...d.querySelectorAll("#as-dpanel [data-group]")].map(g => g.dataset.group);
const dpOpts = g => [...d.querySelectorAll(`#as-dpanel [data-group="${g}"] [data-dp]`)].map(b => ({ value: b.dataset.dp, textContent: b.textContent }));
const tickDates = vals => dpSet(vals);
const rebucket = mode => E(`yearMode = "${mode}"; fyStartMonth = 7; fyStartDay = 1; data = (() => { const out = {}; for (const y in data) for (const tab of ["saved", "removed"]) data[y][tab].forEach(r => { const k = yearKeyForDate(r[0]); out[k] = out[k] || { saved: [], removed: [] }; out[k][tab].push(r); }); return out; })(); _dataVersion++; _invalidateYearCache();`);

setTimeout(async () => {
  E(SEED);
  // Rows for the typed dates and withdrawals: a deposit and a withdrawal of $139.07 on 18 Nov
  // 2026 (the list shows "−$139.07" for the second), 18 Nov a year earlier, and an $18 in November.
  E(`(() => {
       const put = (ds, amt, tab, acc, id, sub) => { const k = yearKeyForDate(ds); data[k] = data[k] || { saved: [], removed: [] }; data[k][tab].push([ds, amt, id, 1800000000000, sub || null, null, acc]); };
       put("2026-11-18", 139.07, "saved", "ing", "t1");
       put("2026-11-18", 139.07, "removed", "ing", "t2");
       put("2025-11-18", 77, "saved", "ub", "t3");
       put("2026-11-02", 18, "saved", "ing", "t4");
     })();
     _dataVersion++; _invalidateYearCache(); document.getElementById("welcome-modal")?.classList.add("hidden");
     window.__toasts = []; toast = (m, k) => { window.__toasts.push([m, k]); };
     window.__pdf = null; openPdfWindow = o => { window.__pdf = o; };
     switchTab("all");`);
  await sleep(50);
  const total = E(`vhAllTx().length`);
  reset();

  // ══ #1, #2 the Dates menu ══════════════════════════════════════════════
  E(`asOpenSheet()`);
  const dsel = $("as-dpanel");   // v8.1.2: the Dates panel's sections and rows
  const groups = dpGroups;
  const opts = dpOpts;
  ok(groups()[0] === "Quick" && groups()[1] === "Years" && JSON.stringify(groups().slice(2)) === JSON.stringify(["2026", "2025"]), "#1 Quick, Years, then a section per year: " + groups());
  ok(opts("Quick").map(o => o.textContent).join() === "This month,Last month,This year,Last year,All time,Choose dates…", "#1 Choose dates… is the last Quick pick; #2 no Last 30 days: " + opts("Quick").map(o => o.textContent));
  ok(!groups().includes("Custom") && !/Whole year/.test(dsel.textContent), "#1 no Custom section, no Whole year");
  ok(opts("Years").map(o => o.value + "=" + o.textContent).join() === "y:2026=2026,y:2025=2025", "#1 Years: y: picks, newest first, named as the row shows them");
  ok(opts("2026").every(o => /^m:2026-/.test(o.value)) && opts("2026")[0].value === "m:2026-11" && opts("2025").every(o => /^m:2025-/.test(o.value)), "#1 each year's section: its months only, newest first");
  // #1 the year format: rebuilt each time Filters opens
  tickDates(["y:2026", "m:2026-10"]); $("as-show").click();
  ok(chips().join("|") === "2026|October 2026", "two picks applied: " + chips());
  rebucket("financial"); E(`asOpenSheet()`);
  ok(groups()[1] === "Years" && opts("Years")[0].textContent === "FY 2026-27" && groups()[2] === E(`yearLabel("26-27")`), "#1 after switching to FY: Years and sections are FYs: " + groups());
  ok(E(`asF.dates.join()`) === "m:2026-10" && $("as-v-dates").textContent === "October 2026", "#1 a picked whole year that's gone after the switch is dropped; the month stays");
  ok(opts("Quick").map(o => o.textContent).join() === "This month,Last month,This FY,Last FY,This calendar year,All time,Choose dates…", "#2 FY Quick picks");
  E(`asCloseSheet(false)`); rebucket("calendar"); reset();
  // #2 Last 30 days: gone; an old "30" cleans away
  E(`asF.date = "30"; asRender();`);
  ok(E(`asF.dates.length`) === 0 && shown() === total && E(`asPickWindow("30")`) === null, "#2 \"30\" isn't a pick any more");

  // ══ #3 several dates ═══════════════════════════════════════════════════
  E(`asOpenSheet()`);
  ok(!$("as-s-dates") && !!d.querySelector('#as-f-body [data-row="dates"]') && !d.querySelector('#as-f-body [data-row="dates"] select'), "#3 (v8.1.2) the Dates row opens the styled panel: several picks, no native menu");
  ok([...d.querySelectorAll("#as-dpanel [data-dp].on")].map(b => b.dataset.dp).join() === "all", "#3 nothing picked = All time ticked");
  tickDates(["all", "m:2026-10", "m:2025-12"]);
  const octs = n(`t.date.startsWith("2026-10") || t.date.startsWith("2025-12")`);
  ok(E(`asD.dates.join()`) === "m:2026-10,m:2025-12" && showN() === octs, "#3 October 2026 and December 2025: either (" + showN() + ")");
  ok($("as-v-dates").textContent === "October 2026 + 1 more" && $("as-v-dates").classList.contains("set"), "#3 the row: the first pick + 1 more, in gold: " + $("as-v-dates").textContent);
  ok(![...d.querySelectorAll("#as-dpanel [data-dp].on")].some(b => b.dataset.dp === "all"), "#3 All time unticks");
  tickDates(["all", "m:2026-10", "m:2025-12"]);   // All time ticked again: clears the picks
  ok(E(`asD.dates.length`) === 0 && showN() === total, "#3 ticking All time clears every pick");
  tickDates(["month", "m:2026-11"]);
  ok(showN() === n(`t.date.startsWith("2026-11")`), "#3 overlapping picks just union");
  tickDates(["m:2026-10", "m:2025-12"]);
  $("as-show").click();
  ok(chips().join("|") === "October 2026|December 2025" && shown() === octs, "#3 one chip per pick");
  ok(E(`asTitle()`) === "October 2026 and December 2025" && / or /.test(E(`asDescribe()`)), "#3 print/export title and subtitle: " + E(`asTitle()`) + " · " + E(`asDescribe()`));
  ok(/^\d+ transactions · October 2026 and December 2025$/.test(E(`viewScopeLabel()`)), "#3 the Menu's line: " + E(`viewScopeLabel()`));
  d.querySelector("#as-chips .as-chip button").click();
  ok(chips().join() === "December 2025" && shown() === n(`t.date.startsWith("2025-12")`), "#3 a chip's ✕ removes just that pick");
  E(`asSetQuery("june"); asRender();`);
  ok(shown() === 0 && /Remove June/.test($("as-empty").textContent), "#3 typed dates still narrow the picks");
  reset();
  E(`navRestore({ vault: "view", tab: "saved", year: "2026", month: "2026-10", acc: "ing" })`);
  ok(E(`asF.dates.join()`) === "m:2026-10" && E("activeTab") === "all", "#3 an old Back entry becomes one pick");
  reset();

  // ══ #4 several ranges ═════════════════════════════════════════════════
  E(`asOpenSheet()`);
  tickDates(["m:2026-10"]);
  tickDates(["m:2026-10", "custom"]);
  ok(!$("as-fold-dates").classList.contains("folded") && $("as-rf-0").value === "2026-10-01" && $("as-rt-0").value === "2026-10-31", "#4 Choose dates… folds out a range, filled from the dates picked");
  $("as-addrange").click(); await sleep(30);
  ok(d.querySelectorAll("#as-ranges .as-rrow").length === 2 && $("as-rf-1").value === "" && $("as-rt-1").value === "", "#4 + Add range: a second, empty range");
  ok(showN() === n(`t.date.startsWith("2026-10")`), "#4 an empty range adds nothing");
  $("as-rf-1").value = "2025-01-01"; fire($("as-rf-1"), "input"); $("as-rt-1").value = "2025-01-31"; fire($("as-rt-1"), "change");
  ok(showN() === n(`t.date.startsWith("2026-10") || t.date.startsWith("2025-01")`), "#4 ranges and picks: either (" + showN() + ")");
  $("as-addrange").click(); await sleep(30);
  $("as-show").click();
  ok(chips().join("|") === "October 2026|1 Oct – 31 Oct 2026|1 Jan – 31 Jan 2025", "#4 one chip per range; the empty one went: " + chips());
  E(`asOpenSheet()`);
  ok(d.querySelectorAll("#as-ranges .as-rrow").length === 2 && $("as-rf-1").value === "2025-01-01", "#4 the ranges come back when Filters reopens");
  d.querySelector('#as-ranges .as-rrow[data-ri="0"] [data-rx]').click();
  ok(E(`asD.dates.join()`) === "m:2026-10,r:2025-01-01:2025-01-31" && $("as-rf-0").value === "2025-01-01", "#4 a range's ✕ removes it; the rest move up: " + E(`asD.dates.join()`) + " " + $("as-rf-0").value);
  await sleep(360);
  ok(d.querySelectorAll("#as-ranges .as-rrow").length === 1, "#4 …and its row folds away");
  $("as-rt-0").value = ""; fire($("as-rt-0"), "input");
  ok(E(`asD.dates[1]`) === "r:2025-01-01:" && showN() === n(`t.date.startsWith("2026-10") || t.date >= "2025-01-01"`), "#4 one date alone is open-ended");
  tickDates(["m:2026-10"]);   // Choose dates… unticked: every range goes
  ok(E(`asD.dates.join()`) === "m:2026-10" && $("as-fold-dates").classList.contains("folded"), "#4 unticking Choose dates… takes the ranges away and folds them");
  E(`asCloseSheet(false)`); reset();

  // ══ #5 several numbers ═════════════════════════════════════════════════
  ok(cnt("250 50") === n(`t.amt.toFixed(2).includes("250") || t.amt.toFixed(2).includes("50")`) && cnt("250 50") > cnt("250"), "#5 \"250 50\": either");
  ok(cnt("=250 =50") === n(`t.amt === 250 || t.amt === 50`) && cnt("=250 =50") > 0, "#5 \"=250 =50\": the two exact amounts");
  ok(cnt("250 2026") === n(`(t.amt.toFixed(2).includes("250")) && (t.date.startsWith("2026") || t.amt.toFixed(2).includes("2026"))`), "#5 \"250 2026\": 250 in 2026, as before");
  ok(cnt("250 50 2026") === n(`(t.amt.toFixed(2).includes("250") || t.amt.toFixed(2).includes("50")) && t.date.startsWith("2026")`), "#5 \"250 50 2026\": either, in 2026");
  E(`asF.amin = "100"; asF.amax = "300";`);
  ok(cnt("250 50") === n(`t.amt >= 100 && t.amt <= 300 && (t.amt.toFixed(2).includes("250") || t.amt.toFixed(2).includes("50"))`), "#5 Between 100–300 still narrows the numbers");
  reset();
  ok(homeQ("250 50") === cnt("250 50"), "#5 Home's quick-find: the same");
  E(`asSetQuery("250 50"); asRender();`);
  ok(chips().join("|") === "Contains 250|Contains 50", "#5 each number its own chip");
  d.querySelector("#as-chips [data-flip]").click();
  ok(E("asQ") === "=250 50" && chips().join("|") === "Exactly $250.00|Contains 50", "#5 ⇄ changes just that number: " + E("asQ"));
  reset();

  // ══ #6 Remove … counts what you'd see ════════════════════════════════════
  const inp = $("as-q");
  inp.focus(); inp.value = "foo 6 bar "; fire(inp, "input"); await sleep(200);
  const offers = [...d.querySelectorAll("#as-empty .as-sugg button[data-i]")].map(b => b.textContent);
  ok(offers.length === 1 && /^Remove “foo” and “bar”/.test(offers[0]), "#6 two words not recognised: one offer removes both: " + offers);
  const offerN = +offers[0].replace(/^.*?”(?: and “[^”]*”)?/, "").replace(/\D/g, "");
  d.querySelector("#as-empty .as-sugg button[data-i]").click();
  ok(E("asQ") === "6 ", "#6 the box keeps its trailing space: " + JSON.stringify(E("asQ")));
  inp.blur(); await sleep(260);
  ok(shown() === offerN && shown() === cnt("6"), "#6 its count is what the tap and leaving the box show (" + offerN + " / " + shown() + ")");
  reset();

  // ══ #7 a word being typed that can't become anything ═════════════════════
  inp.focus(); inp.value = "nng"; fire(inp, "input"); await sleep(200);
  ok(chips().join() === "“nng” did you mean ING" && shown() === 0, "#7 \"nng\" while typing: a red chip at once, 0 results: " + chips());
  ok(/ING/.test($("as-recent").textContent), "#7 the typing list offers ING");
  inp.value = "ub"; fire(inp, "input"); await sleep(200);
  ok(chips().length === 0 && shown() === n(`t.accId === "ub"`), "#7 \"ub\" while typing: no chip yet (v8.0.0 kept)");
  inp.value = "18/"; fire(inp, "input"); await sleep(200);
  ok(chips().length === 0 && shown() === total, "#7 \"18/\" on its way to a date: left out, list full");
  ok(E(`vsSuggest("aux")[0]?.label`) === "AUD" && E(`vsSuggest("nng")[0]?.label`) === "ING", "#7 3 letters: one letter changed (aux → AUD, nng → ING)");
  inp.blur(); reset();

  // ══ #8 periods ═════════════════════════════════════════════════════════
  const win = q => (W(q)[0] || {}).win ? W(q)[0].win.join("…") : "none";
  ok(win("last 6 months") === "2026-05-21…2026-11-21", "#8 last 6 months, rolling: " + win("last 6 months"));
  ok(win("past 2 weeks") === "2026-11-08…2026-11-21", "#8 past 2 weeks: " + win("past 2 weeks"));
  ok(win("last 90 days") === "2026-08-24…2026-11-21", "#8 last 90 days: " + win("last 90 days"));
  ok(win("last 30 days") === "2026-10-23…2026-11-21", "#8 last 30 days (the old Quick pick's window)");
  ok(win("last 1 year") === "2025-11-21…2026-11-21" && win("last 2 years") === "2024-11-21…2026-11-21", "#8 years");
  ok(win("last month") === "2026-10-01…2026-10-31" && win("last 1 month") === "2026-10-21…2026-11-21", "#8 last month (calendar) vs last 1 month (rolling)");
  ok(win("this month") === "2026-11-01…2026-11-30" && win("this year") === "2026-01-01…2026-12-31" && win("last year") === "2025-01-01…2025-12-31", "#8 this month, this year, last year");
  ok(win("this fy") === "2026-07-01…2027-06-30" && win("last fy") === "2025-07-01…2026-06-30", "#8 this fy, last fy (FY start)");
  ok(win("today") === "2026-11-21…2026-11-21" && win("yesterday") === "2026-11-20…2026-11-20", "#8 today, yesterday");
  ok(E(`isoDate(vsMonthsBack(new Date(2026, 7, 31), 6))`) === "2026-02-28" && E(`isoDate(vsMonthsBack(new Date(2028, 1, 29), 12))`) === "2027-02-28", "#8 31 Aug − 6 months → 28 Feb; 29 Feb − 1 year → 28 Feb");
  E(`yearMode = "financial"`);
  ok(win("this year") === "2026-07-01…2027-06-30" && /^This FY · /.test(W("this year")[0].l), "#8 FY mode: this year is the FY");
  E(`yearMode = "calendar"`);
  ok(W("6")[0].k === "amt", "#8 \"6\" alone stays a number");
  E(`asSetQuery("last 6 months "); asRender();`);
  ok(chips().join() === "Last 6 months · 21 May – 21 Nov 2026" && shown() === n(`t.date >= "2026-05-21" && t.date <= "2026-11-21"`) && shown() > 0, "#8 the screenshot's search: one chip, its rows: " + chips());
  d.querySelector("#as-chips [data-unword]").click();
  ok(E("asQ") === "" && chips().length === 0, "#8 the chip's ✕ removes the whole phrase");
  ok(cnt("last 6 months ubank") === n(`t.accId === "ub" && t.date >= "2026-05-21" && t.date <= "2026-11-21"`), "#8 last 6 months ubank");
  E(`asF.dates = ["m:2026-10"];`);
  ok(cnt("last 30 days") === n(`t.date >= "2026-10-23" && t.date <= "2026-10-31"`), "#8 narrows Filters' dates");
  reset();
  ok(homeQ("last 6 months") === n(`t.date >= "2026-05-21" && t.date <= "2026-11-21"`), "#8 Home's quick-find");
  // The typing list, and pending words
  inp.focus(); inp.value = "last"; fire(inp, "input"); await sleep(200);
  ok(/Last month/.test($("as-recent").textContent) && /Last year/.test($("as-recent").textContent) && chips().length === 0 && shown() === total, "#8 \"last\": Last month, Last year…, nothing filtered yet");
  inp.value = "last 6"; fire(inp, "input"); await sleep(200);
  ok(/Last 6 months/.test($("as-recent").textContent) && chips().length === 0 && shown() === total, "#8 \"last 6\": Last 6 months offered, 6 isn't a number chip");
  inp.value = "last 6 "; fire(inp, "input"); await sleep(200);
  ok(chips().length === 0 && shown() === total && /Last 6 months/.test($("as-recent").textContent), "#8 \"last 6 \" (a space, the next word coming): still being typed");
  inp.value = "last 6 mo"; fire(inp, "input"); await sleep(200);
  ok($("as-recent").textContent.includes("Last 6 months") && !$("as-recent").textContent.includes("weeks"), "#8 \"last 6 mo\": months only");
  d.querySelector("#as-recent [data-sg]").dispatchEvent(new w.MouseEvent("mousedown", { bubbles: true, cancelable: true }));
  ok(inp.value === "last 6 months " && chips().join() === "Last 6 months · 21 May – 21 Nov 2026", "#8 a tap fills it in");
  inp.value = "lsat 6 monts"; fire(inp, "input"); inp.blur(); await sleep(260);
  ok(chips().join() === "“lsat 6 monts” did you mean Last 6 months" && /Did you mean Last 6 months\?/.test($("as-empty").textContent), "#8 misspelt: did you mean Last 6 months: " + chips());
  d.querySelector("#as-chips .as-fix").click();
  ok(E("asQ") === "last 6 months" && shown() > 0, "#8 …and the fix replaces the whole phrase");
  reset();

  // ══ #9 dates as Vault shows them ═══════════════════════════════════════
  const any18 = n(`t.date.slice(5) === "11-18"`), on18 = n(`t.date === "2026-11-18"`);
  for (const q of ["18 nov", "nov 18", "18 november", "18th nov", "18/11", "18-11"])
    ok(cnt(q) === any18 && W(q).length === 1 && W(q)[0].l === "18 Nov", `#9 "${q}": 18 Nov, any year (${cnt(q)})`);
  for (const q of ["18 nov 2026", "nov 18 2026", "18 november 2026", "18/11/2026", "18/11/26", "18-11-2026", "18.11.2026"])
    ok(cnt(q) === on18 && W(q).length === 1 && W(q)[0].l === "18 Nov 2026", `#9 "${q}": 18 Nov 2026`);
  ok(any18 === 3 && on18 === 2, "fixture: 18 Nov twice in 2026, once in 2025");
  for (const q of ["31/11", "18/13", "2026-13", "31 nov"]) ok(W(q).some(x => x.k === "unknown") && cnt(q) === 0, `#9 "${q}" isn't a real day: not recognised`);
  for (const q of ["nov 2026", "november 2026", "2026 nov"]) ok(W(q).length === 1 && W(q)[0].l === "November 2026" && cnt(q) === n(`t.date.startsWith("2026-11")`), `#9 "${q}": November 2026 only, one chip`);
  ok(cnt("$18 nov") === n(`t.date.slice(5, 7) === "11" && t.amt.toFixed(2).includes("18")`) && W("$18 nov").map(x => x.k).join() === "amt,month", "#9 \"$18 nov\": an amount and the month");
  ok(cnt("=18 nov") === 1, "#9 \"=18 nov\": exactly $18 in November");
  ok(cnt("18 nov ubank") === 1 && cnt("18 nov 19 nov") === any18 + n(`t.date.slice(5) === "11-19"`), "#9 18 nov ubank; two days mean either");
  E(`asSetQuery("ing 18 nov 2026"); asRender();`);
  d.querySelectorAll("#as-chips [data-unword]")[1].click();
  ok(E("asQ") === "ing" && chips().join() === "ING", "#9 the date chip's ✕ removes the whole date");
  ok(homeQ("18 nov") === any18 && homeQ("18/11/2026") === on18, "#9 Home's quick-find");
  reset();

  // ══ #10 typed withdrawals ═════════════════════════════════════════════
  for (const q of ["-139.07", "−139.07", "-$139.07"])
    ok(JSON.stringify(E(`asResults(asF, ${JSON.stringify(q)}).map(t => t.id)`)) === '["t2"]', `#10 "${q}": the withdrawal, not the deposit`);
  ok(W("-139.07")[0].l === "Withdrawals · Contains 139.07", "#10 the chip: Withdrawals · Contains 139.07");
  ok(cnt("=-139.07") === 1 && cnt("-=139.07") === 1 && W("=-139.07")[0].l === "Withdrawals · Exactly $139.07", "#10 exact");
  E(`asSetQuery("-139.07"); asRender();`);
  d.querySelector("#as-chips [data-flip]").click();
  ok(E("asQ") === "=-139.07" && chips().join() === "Withdrawals · Exactly $139.07", "#10 ⇄ keeps the minus: " + E("asQ"));
  ok(cnt("-50 100") === n(`(t.kind === "wit" && t.amt.toFixed(2).includes("50")) || t.amt.toFixed(2).includes("100")`), "#10 \"-50 100\": withdrawals with 50, or anything with 100");
  ok(homeQ("-139.07") === 1, "#10 Home's quick-find");
  ok(E(`vsSuggest("-13").length`) === 0, "#10 no Did you mean for a minus");
  reset();

  // ══ #11 Home's quick-find on the phone ═════════════════════════════════
  ok(!/#vh-search-corner \{ display: none; \}/.test(html), "#11 the phone rule hiding it is gone");
  E(`switchTab("home")`); await sleep(30);
  E(`vhSearchToggle()`);
  ok(d.activeElement && d.activeElement.id === "vh-search-input" && $("vh-search-corner").classList.contains("open"), "#11 tapping 🔍 focuses the field in the same task (the keyboard opens on iPhone)");
  $("vh-search-input").value = "last 6 months"; fire($("vh-search-input"), "input"); await sleep(200);
  ok(/See all in Transactions/.test($("vh-search-results").textContent), "#11 results, and See all in Transactions →");
  ok(E(`navCloseTop()`) === true && !$("vh-search-corner").classList.contains("open"), "#11 Back closes it first");
  E(`vhSearchToggle()`); $("vh-search-input").value = "18 nov"; fire($("vh-search-input"), "input"); await sleep(200);
  $("vh-search-all").click(); await sleep(30);
  ok(E("activeTab") === "all" && E("asQ") === "18 nov" && chips().join() === "18 Nov", "#11 See all lands on Transactions with the search");
  ok(/#home-panel \.vh-search-list \{ max-height: min\(50vh, 400px\); overflow-y: auto; overscroll-behavior: none; \}/.test(html), "#11 long results scroll inside the drop");
  reset();

  // ══ #12 the title says what's shown ════════════════════════════════════
  ok(E(`asTitle()`) === "All transactions" && E(`exportScope().slug`) === "all-transactions", "#12 nothing narrows: All transactions");
  E(`asF.accs = ["ing"]; asSetQuery("250"); asRender();`);
  ok(E(`asTitle()`) === "Transactions" && E(`exportFileName(exportScope(), "xlsx")`) === "vault-transactions-2026-11-21.xlsx", "#12 ING + 250: Transactions, vault-transactions-…: " + E(`asTitle()`));
  E(`printSearchResults()`);
  ok(E(`__pdf.title`) === "Transactions" && /ING/.test(E(`__pdf.subLine`)) && /250/.test(E(`__pdf.subLine`)), "#12 printed title Transactions; the subtitle names ING and 250: " + E(`__pdf.subLine`));
  E(`openExportPopup()`);
  ok($("exp-sub").textContent === "Transactions", "#12 the Export tray's heading");
  E(`closeExportPopup()`); await sleep(20);
  E(`asSetQuery(""); asF.dates = ["m:2026-10"]; asRender();`);
  ok(E(`asTitle()`) === "October 2026" && E(`exportScope().slug`) === "october-2026", "#12 October 2026 + ING: October 2026");
  reset(); E(`asSetQuery("ubank"); asRender();`);
  ok(E(`asTitle()`) === "Transactions", "#12 a search alone narrows too");
  reset();

  // ══ #13 the invisible strip at the top ══════════════════════════════════
  // v8.1.3 took the strip out; v8.1.4 brings it back in the installed app only, added from script
  // after the start-up fade and kept in the page (tests/v8_1_4.test.js). v8.2.0 (top-bar #2) puts it
  // in the HTML from the start, shown by opacity after the fade (tests/v8_2_0.test.js).
  // v8.2.2 took it out of the HTML again: appended by iosStripAdd() after the fade (tests/v8_2_2.test.js).
  ok(/function iosStripAdd\(/.test(html) && !/iosStripSync/.test(html) && /html\.vapp #ios-top-strip \{ display:block; position:fixed; top:0;/.test(html) && /function iosStripAdd\(/.test(html),
     "#13 the strip is back in v8.1.4, in the installed app only (v8.2.0: in the HTML, shown by script after the fade)");
  // v8.2.1 changed it to black-translucent, so the page runs under the status bar and the bar can paint it
  // (with "black" it was 0 px high: v8.2.0's debug log). Checked in tests/v8_2_1.test.js.
  // v8.2.5 took the tag out: with black-translucent iOS blurred the status bar whatever the page did (tests/v8_2_5.test.js)
  ok(!/<meta name="apple-mobile-web-app-status-bar-style"/.test(html), "#13 no status bar style tag (v8.2.5)");

  // ══ Version ═══════════════════════════════════════════════════════════
  const vv = E(`document.getElementById("version-footer").textContent.trim()`).replace("v", "").split(".").map(Number);
  ok((vv[0] > 8 || (vv[0] === 8 && vv[1] >= 1)) && E(`document.getElementById("about-version-meta").textContent.trim()`) === "Version " + E(`document.getElementById("version-footer").textContent.trim()`), "v8.1.0 or later, About matching the footer");

  const errs = errors.filter(e => !/offline \(test\)|Could not parse CSS|Not implemented/.test(e));
  ok(errs.length === 0, "no page errors: " + errs.join(" | "));
  console.log(`v8.1.0: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 400);
