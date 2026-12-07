// v8.2.6 (queue-v8.2.6.md, design-review-2026-12-06.md): the design review. Gold only for the hero,
// your actions and what's selected; newest first; chart axes as "Dec" / "Jan 2025"; a drawn chevron;
// the header with the logo and "Balance" (none on Home); flat Home tiles and sentence-case labels;
// This Month says "Nothing yet"; fine print in the fold; Drawdown's currency code; the Add tray's
// recurring link; the chart key's marks; Upcoming without repeats; no Settings heading in the Menu;
// the brass account colour moves to teal; calm two-line Transactions rows and the calm print.
// jsdom has no layout or media queries: the look is checked in Chrome at 393 and 360 px.
// Run from the repo root: npm install jsdom && TZ=Australia/Brisbane node tests/v8_2_6.test.js
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const FIXTURE = fs.readFileSync(path.join(__dirname, "export", "fixture.js"), "utf8");
const NOW = new Date("2026-12-07T08:30:00+10:00").getTime();
const errors = [];
const load = (seedAccounts) => {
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
      if (seedAccounts) w.localStorage.setItem("vault_accounts_v1", JSON.stringify(seedAccounts));
    },
  });
};
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// The v8.2.6 stylesheet, as text (jsdom can't resolve var() or media queries).
const css = (html.match(/<style id="v826-styles">([\s\S]*?)<\/style>/) || [, ""])[1];
const rule = sel => { const i = css.indexOf(sel + " {"); return i < 0 ? "" : css.slice(i, css.indexOf("}", i) + 1); };
const body = sel => rule(sel).replace(/^[^{]*\{/, "");

setTimeout(async () => {
  const dom = load(), w = dom.window, d = w.document, E = s => w.eval(s), $ = id => d.getElementById(id);
  const J = s => JSON.parse(E(`JSON.stringify(${s})`));
  const txt = el => (el?.textContent || "").replace(/\s+/g, " ").trim();
  await sleep(1200);
  try {
    E(FIXTURE); E(`render()`);
    await sleep(150);

    // ══ the version ═══════════════════════════════════════════════════════════
    const vf = $("version-footer").textContent.trim();
    ok(/^v8\.(2\.([6-9]|\d\d)|([3-9]|\d\d)\.\d+)$|^v9/.test(vf) && $("about-version-meta").textContent.trim() === "Version " + vf, "version v8.2.6 or later, About matches: " + vf);
    ok(!!css, "the v8.2.6 stylesheet is there");

    // ══ #5 the header: logo, "Balance", none on Home ══════════════════════════
    const brand = d.querySelector("#header .hdr-brand");
    ok(!!brand && !!brand.querySelector("svg.hdr-logo[aria-hidden=true]") && txt(brand.querySelector("h1")) === "Vault", "#5: the logo sits before \"Vault\"");
    ok(brand.querySelector("svg.hdr-logo").previousElementSibling === null, "#5: the logo comes first");
    ok(![...brand.querySelectorAll("[stroke],[fill]")].some(e => /#[0-9a-f]{3,6}/i.test((e.getAttribute("stroke") || "") + (e.getAttribute("fill") || ""))), "#5: the logo is drawn in the accent role, not a typed colour");
    const sub = d.querySelector("#header .sub");
    ok(/^Balance \$/.test(txt(sub)) && !/Net:/.test(txt(sub)), "#5: the header says Balance, not Net: " + txt(sub));
    ok(/color: var\(--text-1\)/.test(rule("#grand-net")) && /color: var\(--red\)/.test(rule("#grand-net.neg")), "#5: the balance is white, red below zero (it was green as a net)");
    ok(/display: none/.test(rule('body[data-tab="home"] #header .sub')), "#5: hidden on Home, where the big balance is");
    E(`switchTab("home")`); ok(d.body.dataset.tab === "home", "#5: Home marks the body");
    E(`switchTab("all")`); ok(d.body.dataset.tab === "all", "#5: Transactions marks the body");
    E(`switchTab("charts")`); ok(d.body.dataset.tab === "charts", "#5: Charts marks the body");
    E(`switchTab("home")`);

    // ══ #1 gold only for the hero, actions and what's selected ════════════════
    ["#home-panel .vh-rcd-val.gold", "#home-panel .vh-cx-pct", "#home-panel .vh-month-pace-fill", "#home-panel .vh-yoy-bar.current"].forEach(sel =>
      ok(rule(sel) && !/accent|gold/.test(body(sel)), "#1: not gold: " + sel));
    ok(/var\(--interest\)/.test(rule("#home-panel .vh-int-fig-val, #home-panel .vh-int-proj-val")) && /var\(--interest\)/.test(rule("#home-panel .vh-int-spark-fill")), "#1: Interest Earned is blue");
    ok(!/var\(--(gold|accent)/.test(rule("#home-panel .vh-streak-bar-fill,\n#home-panel .vh-streak-card.record .vh-streak-bar-fill")), "#1: the streak bar isn't gold");
    ok(J(`vhCxColors(["AUD", "USD"]).AUD`) === "var(--text-3)", "#1: your own currency isn't gold in Currency Exposure");

    // ══ #2 newest first until you pick ════════════════════════════════════════
    ok(E(`sortKey`) === "date" && E(`sortDir`) === "desc", "#2: a device with no sort set lists newest first");
    E(`switchTab("all")`); await sleep(50);
    const dates = [...d.querySelectorAll("#as-body tr[data-date]")].map(r => r.dataset.date);
    ok(dates.length > 3 && dates[0] >= dates[1] && dates[1] >= dates[dates.length - 1], "#2: Transactions opens on the newest: " + dates.slice(0, 2).join(", "));
    ok(/^Date ↓/.test(txt($("as-sort-date"))), "#2: the Date header shows ↓");

    // ══ #3 chart axes: "Dec", the year where it changes, never "Dec 24" ══════
    E(`switchTab("charts"); ChartsV2.pickPreset("b-balance"); renderCharts();`); await sleep(50);
    const ax = [...d.querySelectorAll("#ch-chart svg text")].map(t => t.textContent.trim()).filter(t => /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Q[1-4])\b/.test(t));
    ok(ax.length >= 2, "#3: the axis has month labels: " + ax.join(" · "));
    ok(!ax.some(t => /^[A-Z][a-z]{2} \d{2}$/.test(t)), "#3: no \"Mon YY\": " + ax.join(" · "));
    ok(/^[A-Z][a-z]{2} \d{4}$/.test(ax[0]), "#3: the first label carries its year: " + ax[0]);
    const st = { unit: "month", y: null }, lab = k => E(`ChartsV2.helpers().axisLabel({ k: "${k}", lab: "x" }, ${JSON.stringify(st)})`);
    ok(E(`(() => { const s = { unit: "month", y: null }; return ["2024-11-01", "2024-12-01", "2025-01-01", "2025-02-01"].map(k => ChartsV2.helpers().axisLabel({ k, lab: "x" }, s)).join("|"); })()`) === "Nov 2024|Dec|Jan 2025|Feb", "#3: Nov 2024 · Dec · Jan 2025 · Feb");
    ok(E(`(() => { const s = { unit: "quarter", y: null }; return ["2025-01-01", "2025-04-01", "2026-01-01"].map(k => ChartsV2.helpers().axisLabel({ k, lab: "x" }, s)).join("|"); })()`) === "Q1 2025|Q2|Q1 2026", "#3: quarters the same way");
    ok(E(`ChartsV2.helpers().axisLabel({ k: "2025-01-06", lab: "6 Jan" }, { unit: "week", y: null })`) === "6 Jan", "#3: weeks keep their own label");

    // ══ #4 a drawn chevron ════════════════════════════════════════════════════
    ok(/font-size: 0/.test(rule("#home-panel .vh-chevron")) && /border-right: 1\.7px solid var\(--text-2\)/.test(rule("#home-panel .vh-chevron")), "#4: the collapse control is drawn, not ▾");
    ok(/rotate\(-45deg\)/.test(rule("#home-panel .vh-section.collapsed .vh-chevron")), "#4: collapsed, it points right");

    // ══ #6 flat tiles, #15 sentence-case labels ═══════════════════════════════
    ok(/background: none; border: 0/.test(rule("#home-panel .vh-month-card")) && /background: none; border: 0/.test(rule("#home-panel .vh-rcd-tile")), "#6: no boxed tiles inside This Month and Records");
    ok(/border-left: 1px solid var\(--border\)/.test(rule("#home-panel .vh-rcd-tile")), "#6: hairlines between them");
    const labels = (css.match(/#15[\s\S]*?\{([^}]*)\}/) || [, ""])[1];
    ok(/text-transform: none/.test(labels), "#15: labels inside Home's cards are sentence case");
    ["vh-rcd-cap", "vh-month-card-label", "vh-recap-label", "vh-int-fig-label", "vh-streak-stat-label", "vh-yoy-label"].forEach(c => ok(css.includes("#home-panel ." + c), "#15: covers ." + c));
    ok(!css.includes(".vh-section-title {") && /\.vh-section-title \{[^}]*text-transform:uppercase/.test(html), "#15: section headers stay small capitals (design-rules §2)");

    // ══ #7 This Month before the month's first transaction ════════════════════
    E(`data = {}; recurRules = []; render(); switchTab("home"); vhRenderMonth();`);
    const mb = $("vh-month-body");
    ok(!!mb && [...mb.querySelectorAll(".vh-month-delta")].every(e => txt(e) === "Nothing yet") && !/vs Nov/.test(txt(mb)), "#7: no \"vs Nov\" before the month has a transaction: " + txt(mb).slice(0, 80));
    ok(!!mb.querySelector(".vh-month-card.wit.zero") && !!mb.querySelector(".vh-month-card.saved.zero"), "#7: zero tiles are marked, so they aren't red or green");
    ok(!mb.querySelector(".vh-month-note"), "#7: no comparison note either");
    E(FIXTURE); E(`data[yearKeyForDate("2026-12-03")] = data[yearKeyForDate("2026-12-03")] || { saved: [], removed: [] }; data[yearKeyForDate("2026-12-03")].saved.push(["2026-12-03", 40, "dec1", 1, null, null, "ing"]); _yearTotalsCache = {}; _dataVersion++; render(); vhRenderMonth();`);
    ok(/vs Nov/.test(txt($("vh-month-body"))) && !$("vh-month-body").querySelector(".vh-month-card.saved.zero"), "#7: with a December transaction the comparison is back");

    // ══ #8 fine print in the fold, plain sentences ════════════════════════════
    ok(!/&mdash; \$\{move\}|New personal record &mdash;|tap to manage/.test(html), "#8: no spaced em dashes in those lines");
    ok(/Shares of the <b>\$\{aud\(total\)\}<\/b> in positive balances\./.test(html) && /if \(excluded\.length\) note \+= basisNote;/.test(html), "#8: one line on show, the why in Rates & notes");
    ok(/below zero, so not in the ring\./.test(html), "#8: Allocation's note is short");

    // ══ #9 Drawdown's second figure says its currency ═════════════════════════
    ok(/vh-draw-conv">&minus;\$\{fmtCurrency\(d\.native, d\.cur\)\} <span class="vh-code">/.test(html), "#9: the converted figure carries its code");

    // ══ #11 the Add tray ══════════════════════════════════════════════════════
    E(`recurRules = [{ id: 1, type: "deposit", amount: 10, freq: "weekly", startDate: "2026-01-01", endDate: null, dow: 1, nextDate: "2099-01-01", account: "ing" }, { id: 2, type: "deposit", amount: 20, freq: "monthly", startDate: "2026-01-01", endDate: null, dow: null, nextDate: "2099-01-01", account: "ing" }]; updateRecurManagePill();`);
    ok(txt($("mob-manage-recur-btn")) === "Manage 2 recurring transactions", "#11: a plain link: " + txt($("mob-manage-recur-btn")));
    ok(/color: var\(--text-2\) !important; background: none !important; border: 0 !important/.test(css), "#11: grey, not gold");
    ok(/#add-sheet \.sheet-header \{ padding-left: 0;/.test(css), "#11: Add's title lines up with the other trays");

    // ══ #12 the chart key draws the marks ═════════════════════════════════════
    ok(/sym: "★", t: "Milestones"/.test(html) && /sym: "↓", t: "Biggest withdrawal"/.test(html) && /sym: "\+", t: "New account"/.test(html), "#12: the key uses ★, ↓ and +");
    E(`switchTab("charts"); ChartsV2.pickPreset("b-balance"); renderCharts();`); await sleep(30);
    const syms = [...d.querySelectorAll("#ch-legend .ch-key i.sym")].map(i => i.textContent);
    ok(syms.length === 0 || syms.every(s => ["★", "↓", "+"].includes(s)), "#12: the key's marks are symbols: " + syms.join(" "));

    // ══ #13 Upcoming ══════════════════════════════════════════════════════════
    E(`switchTab("home"); vhRenderUpcoming();`);
    const up = $("vh-upcoming-list");
    ok(!!up && up.classList.contains("one-acc") && !up.querySelector(".vh-recent-acct"), "#13: every row the same account: no account name");
    const whens = [...up.querySelectorAll(".vh-up-when")].map(txt);
    ok(whens.every(t => t === "today" || t === "tomorrow"), "#13: only today / tomorrow beside the date: " + whens.join(","));
    E(`recurRules.push({ id: 3, type: "withdraw", amount: 5, freq: "weekly", startDate: "2026-01-01", endDate: null, dow: 2, nextDate: "2099-01-01", account: "ub" }); vhRenderUpcoming();`);
    ok(!up.classList.contains("one-acc") && !!up.querySelector(".vh-recent-acct"), "#13: two accounts: names are back");

    // ══ #14 the Menu ══════════════════════════════════════════════════════════
    const labs = [...d.querySelectorAll("#menu-sheet .menu-section-label, .menu-section-label")].map(txt);
    ok(!labs.includes("Settings") && labs.includes("Manage") && labs.includes("Data"), "#14: no Settings heading in the Menu: " + labs.join(", "));
    ok(![...d.querySelectorAll(".dmenu-section-label")].map(txt).includes("Settings"), "#14: nor in the desktop menu");
    ok(!!d.querySelector(".menu-section-gap") && !!d.querySelector(".dmenu-section-gap"), "#14: a gap sets Settings apart");

    // ══ #18 the brass account colour moves to teal ════════════════════════════
    const acc = J(`ACCOUNT_COLORS`);
    ok(!acc.map(c => c.toLowerCase()).includes("#c9a84c") && acc[0] === "#3fb0a8", "#18: no brass preset; the first (the default) is teal");
    E(`accounts = [{ id: "a", name: "A", color: "#C9A84C", ts: 5 }, { id: "b", name: "B", color: "#e8834a", ts: 6 }]; migrateAccountColours(accounts);`);
    ok(J(`accounts.map(a => a.color + "/" + a.ts).join(",")`) === "#3fb0a8/5,#e8834a/6", "#18: brass (any case) moves; the ts stays, so it never outranks an edit");
    E(`applyPayloadSettings({ accounts: [{ id: "a", name: "A2", color: "#c9a84c", ts: 9 }, { id: "c", name: "C", color: "#c9a84c", ts: 2 }] })`);
    ok(J(`accounts.find(a => a.id === "a").color`) === "#3fb0a8" && J(`accounts.find(a => a.id === "a").name`) === "A2", "#18: a newer remote edit still arrives, in teal");
    ok(J(`accounts.find(a => a.id === "c").color`) === "#3fb0a8", "#18: a new remote account in brass arrives in teal");

    // ══ #10 Transactions: calm rows, the code only where it isn't yours ═══════
    E(FIXTURE); E(`render(); switchTab("all");`); await sleep(50);
    const rows = [...d.querySelectorAll("#as-body tr[data-date]")];
    const codes = rows.map(r => r.querySelector(".tx-currency-code")).filter(Boolean).map(txt);
    ok(codes.length > 0 && codes.every(c => c !== "AUD"), "#10: only foreign rows carry a code: " + [...new Set(codes)].join(","));
    ok(rows.some(r => /USD/.test(txt(r))), "#10: a USD row still says USD");
    ok(rows[0].querySelector(".acc-pill") && rows[0].querySelector("button.type-pill"), "#10: the pills are still buttons, so they still filter");
    const pill = rows[0].querySelector(".acc-pill"); pill.click(); await sleep(50);
    ok(E(`asF.accs.length`) === 1, "#10: tapping the account pill filters by it");
    ok(/background: var\(--bg3\); color: var\(--text-1\)/.test(rule("#as-table .acc-pill, #as-table .acc-pill.lo")) && /background: var\(--ac\)/.test(rule("#as-table .acc-pill::before")), "#10: calm account pill: grey with the account's dot");
    ok(/color: var\(--text-3\)/.test(rule("#as-table .type-pill.dep, #as-table .type-pill.wit")) && /color: var\(--interest\)/.test(rule("#as-table .type-pill.int")), "#10: outline type pills; interest stays blue (design-rules §1)");
    ok(/text-transform: none/.test(rule("#as-table th")), "#10: column headers in sentence case");
    ok(/@media \(max-width: 640px\)[\s\S]*grid-template-areas: "acc acc amt" "date type amt"/.test(css), "#10: two lines on a phone");

    // ══ #10 the calm print ════════════════════════════════════════════════════
    E(`asClearAll(); window.__pp = ""; showPdfPreview = h => { window.__pp = h; };`);
    E(`printSearchResults()`); const printed = String(E(`window.__pp`) || "");
    ok(/<html lang="en" class="calm">/.test(printed), "#10: the printout is calm");
    ok(/class="acct-pill"><span class="acct-dot"/.test(printed), "#10: the account is a pill with its dot on paper");
    ok(/Total saved/.test(printed) && /Total withdrawn/.test(printed) && !/Total Saved/.test(printed), "#10: card labels in sentence case");
    ok(/\.calm th \{ text-transform: none;/.test(printed) && /\.calm \.rate-banner \{ background: #f7f7f7;/.test(printed), "#10: headers in sentence case, the rates box grey");

    // ══ no page errors ════════════════════════════════════════════════════════
    ok(errors.length === 0, "no page errors: " + errors.slice(0, 3).join(" | "));
  } catch (e) { fail++; console.log("FAIL: threw", e && e.stack || e); }

  // ── #18 on load: stored brass accounts move, and are saved ──────────────────
  try {
    const dom2 = load([{ id: "acc_general", name: "General", color: "#c9a84c", ts: 7 }]), w2 = dom2.window;
    await sleep(1200);
    const a2 = JSON.parse(w2.eval(`JSON.stringify(accounts)`));
    ok(a2.length && a2[0].color === "#3fb0a8" && a2[0].ts === 7, "#18: a stored brass account loads as teal, ts unchanged: " + JSON.stringify(a2[0]));
    ok(/#3fb0a8/.test(w2.localStorage.getItem("vault_accounts_v1") || ""), "#18: and it's saved that way");
  } catch (e) { fail++; console.log("FAIL: load threw", e && e.stack || e); }

  console.log(`v8.2.6: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 0);
