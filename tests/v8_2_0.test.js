// v8.2.0 (queue-v8.2.0.md, queue-v8.2.0-top-bar.md): Charts round 2 (eight kinds, Customise in four
// parts, presets with their own menu, chips, tap-through, compare any two periods, D1–D19), Export from
// Charts with a real chart (sample 7's settings), the installed app's top bar in the HTML (shown by
// opacity after the start-up fade), and the debug log opened by five taps on the Menu's version line.
// jsdom draws the SVG but can't lay it out; the look is checked in Chrome.
// Run from the repo root: npm install jsdom && TZ=Australia/Brisbane node tests/v8_2_0.test.js
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const FIXTURE = fs.readFileSync(path.join(__dirname, "export", "fixture.js"), "utf8");
const NOW = new Date("2026-11-21T08:30:00+10:00").getTime();
const errors = [];
const load = (standalone) => {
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
      if (standalone !== undefined) Object.defineProperty(w.navigator, "standalone", { value: standalone, configurable: true });
    },
  });
};
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

setTimeout(async () => {
  const dom = load(), w = dom.window, d = w.document, E = s => w.eval(s), $ = id => d.getElementById(id);
  const J = s => JSON.parse(E(`JSON.stringify(${s})`));
  const txt = id => ($(id)?.textContent || "").replace(/\s+/g, " ").trim();
  const isOpen = id => { const el = $(id); return !!el && !el.classList.contains("hidden"); };
  const set = cfg => E(`ChartsV2.cfg = ${JSON.stringify(cfg)}; renderCharts();`);
  await sleep(1200);
  try {
    E(FIXTURE);
    E(`goals = [{ id: "g1", name: "House deposit", target: 2000000, accountId: null, deadline: "2028-06-30", ts: 1 },
                { id: "g2", name: "Café fund", target: 50, accountId: "cf", deadline: null, ts: 1 }]; render(); switchTab("charts");`);
    await sleep(200);

    // ══ the version, and the library that's gone ═════════════════════════════
    const vf = $("version-footer").textContent.trim();
    ok(/^v8\.([2-9]|\d\d)\.\d+$|^v9/.test(vf) && $("about-version-meta").textContent.trim() === "Version " + vf, "version v8.2.0 or later, About matches: " + vf);
    ok(!/<!-- Lightweight Charts/.test(html) && E(`typeof LightweightCharts`) === "undefined" && !/TradingView Lightweight Charts™<\/a>/.test(html), "the charts library and its credit are gone: Vault draws its own charts");

    // ══ the screen: presets, the row under the title, chips, readout, chart, legend ══
    ok(!!$("ch-row") && !!$("ch-chips") && !!$("ch-readout") && !!$("ch-chart") && !!$("ch-legend") && !$("ch-strip") && !$("ch-ranges"), "the screen has the row, chips, readout, chart and legend (no changed-from strip)");
    ok(/\.ch-readout \{ margin: 12px 2px 4px; height: 92px; overflow: hidden; \}/.test(html), "D7: the readout keeps one height (92 px)");
    const B = J(`ChartsV2.BUILTIN.map(p => [p.id, p.name, !!p.isNew])`);
    ok(B.length === 7 && B.filter(p => p[2]).map(p => p[1]).join("|") === "This month vs last year|Where my money is|Year in days", "seven built-in presets, three new: " + B.map(p => p[1]).join(", "));
    E(`ChartsV2.pickPreset("b-balance")`);
    ok(txt("ch-preset-name") === "Balance" && $("ch-preset-dot").hidden, "Balance: named, no gold dot");
    ok(d.querySelectorAll("#ch-row .ch-ranges button").length === 6 && txt("ch-row").includes("All"), "Over time: the ranges under the title");
    ok(!!d.querySelector("#ch-chart svg[role=img][aria-label]") && /Balance/.test(d.querySelector("#ch-chart svg").getAttribute("aria-label")), "D19: the chart is an image with a summary for screen readers");
    ok(d.querySelectorAll("#ch-chips .ch-chip").length >= 4 && txt("ch-chips").startsWith("Showing"), "I3: chips under the title show what's drawn");

    // every kind draws, with nothing broken in it
    const views = [{}, { plot: "stack" }, { plot: "net", lines: { ly: true, typical: true, avg: true, trend: true } }, { plot: "net", netStyle: "cols" }, { plot: "rate" }, { style: "candles" },
      { lines: { proj: true, goals: true, cmpAccs: true, ly: true, log: true } }, { kind: "cmp" }, { kind: "cmp", cmp: "year" }, { kind: "cmp", cmpA: ["m:2026-10"], cmpB: ["r:2025-12-15:2025-12-31"] },
      { kind: "split" }, { kind: "split", split: { show: "in", by: "kind" } }, { kind: "split", split: { shape: "tree" } }, { kind: "cal" }, { kind: "cal", cal: { view: "year" } },
      { kind: "cal", cal: { show: "streak" } }, { kind: "cal", cal: { show: "season" } }, { kind: "flow" }, { kind: "flow", flow: { show: "sankey" } }, { kind: "spread", range: "1y" },
      { kind: "spread", spread: "hist" }, { kind: "goals" }, { kind: "accs" }, { unit: "week", range: "3m" }, { unit: "quarter" }, { unit: "year" }];
    const broken = views.filter(v => { set(v); const h = $("ch-chart").innerHTML + $("ch-readout").innerHTML + $("ch-legend").innerHTML;
      return !d.querySelector("#ch-chart svg") || /NaN|undefined|Infinity/.test(h) || [...d.querySelectorAll("#ch-chart text")].some(t => +t.getAttribute("font-size") < 10.5); });
    ok(!broken.length, "every kind draws, with no NaN or undefined and no text under 10.5 px (D12): " + JSON.stringify(broken).slice(0, 200));
    ok(!errors.length, "no page errors while drawing: " + errors.join(" | "));

    // ══ chips: tap hides for now; ✕ takes it out (Custom) ═══════════════════
    E(`ChartsV2.pickPreset("b-balance")`);
    const chip = d.querySelector('#ch-chips [data-tog="acc:ing"]');
    chip.click();
    ok(d.querySelector('#ch-chips [data-tog="acc:ing"]').classList.contains("off") && txt("ch-preset-name") === "Balance", "a chip tap hides it (faded), and the chart stays Balance");
    ok(/Running total of what's included/.test(txt("ch-readout") + txt("ch-legend")), "answer 11: with something left out, it's a running total of what's included");
    d.querySelector('#ch-chips [data-tog="acc:ing"]').click();
    ok(!d.querySelector('#ch-chips [data-tog="acc:ing"]').classList.contains("off"), "…and another tap shows it again");
    d.querySelector('#ch-chips [data-x="acc:ing"]').click();
    ok(!d.querySelector('#ch-chips [data-tog="acc:ing"]') && J(`ChartsV2.cfg.accs`).join() === "ub,us,cf" && txt("ch-preset-name") === "Custom" && !$("ch-preset-dot").hidden, "✕ takes it out of the chart, and the chart is Custom with the gold dot");
    E(`ChartsV2.pickPreset("b-balance")`);
    ok(txt("ch-preset-name") === "Balance" && J(`ChartsV2.cfg.accs`) === null, "picking a preset clears the changes");

    // ══ I1: tap-through only on a point that adds up a period or a group ═══════
    set({ range: "all" });
    E(`ChartsV2.hit(10000, 50, "tap")`);
    const link = J(`ChartsV2.roLink`);
    ok(!!link && link.n > 1 && !!d.getElementById("ch-ro-link") && /See these \d+ transactions →/.test(txt("ch-readout")), "a month on the balance line: See these N transactions →");
    d.getElementById("ch-ro-link").click(); await sleep(50);
    ok(E(`activeTab`) === "all" && J(`asF.dates`).length === 1 && /^r:2026-11-01:2026-11-21$/.test(J(`asF.dates`)[0]), "…which opens Transactions with that month's dates: " + J(`asF.dates`));
    E(`switchTab("charts")`); set({ kind: "spread", range: "all" });
    const dotc = [...d.querySelectorAll("#ch-chart svg circle")].find(c => +c.getAttribute("cx") > 0);
    E(`ChartsV2.hit(${dotc.getAttribute("cx")}, ${dotc.getAttribute("cy")}, "tap")`);
    ok(!J(`ChartsV2.roLink`) && !d.getElementById("ch-ro-link") && txt("ch-readout").length > 5, "one transaction (a dot): the readout shows it, with no link");
    set({ kind: "flow", flow: { show: "waterfall", period: "all" } });
    E(`ChartsV2.hit(80, 100, "tap")`);
    const wl = J(`ChartsV2.roLink`);
    ok(wl && JSON.stringify(wl.kind) === '"dep"', "a waterfall step links to just its kind: " + JSON.stringify(wl));

    // ══ Compare any two periods (I2), like-for-like (C1, C2), D3 ══════════════
    set({ kind: "cmp", cmpA: ["m:2026-10"], cmpB: ["r:2025-12-15:2025-12-31"] });
    ok(/31 days vs 17 days/.test(txt("ch-readout") + txt("ch-legend")) && /Different lengths/.test(txt("ch-legend")), "two periods of different lengths say so: 31 days vs 17 days");
    set({ kind: "cmp", cmp: "ly" });
    ok(/1–21 Nov 2026/.test(txt("ch-readout")) && /1–21 Nov 2025/.test(txt("ch-readout") + txt("ch-legend")) && /Like-for-like/.test(txt("ch-legend")), "C1: this month against the same days last year");
    ok(d.querySelectorAll("#ch-row .ch-ranges button").length === 3 && /vs Nov 2025/.test(txt("ch-row")), "the quick pairs are under the title");

    // ══ D2: one month step for "same day last year" ═══════════════════════════
    ok(E(`ChartsV2.helpers().sameDayLastYear("2028-02-29")`) === "2027-02-28" && E(`ChartsV2.helpers().addMonths("2026-03-31", -1)`) === "2026-02-28", "D2: 29 Feb 2028 a year back is 28 Feb 2027");

    // ══ Customise in four parts, each a layer ══════════════════════════════
    E(`ChartsV2.pickPreset("b-balance"); openChartCustomise()`); await sleep(50);
    ok(isOpen("chart-custom-popup") && d.querySelectorAll("#chc-body .ch-frow").length === 4 && /Chart.*Dates.*What's included.*Lines and display/.test(txt("chc-body")), "Customise: Chart, Dates, What's included, Lines and display");
    d.querySelector('#chc-body [data-go="chart"]').click(); await sleep(20);
    ok(txt("chc-title") === "Chart" && !d.querySelector("#chart-custom-popup .ch-lback").hidden && /Over time.*Compare.*Split.*Calendar.*Flow.*Spread.*Goals.*Accounts/.test(txt("chc-body")), "Chart: the eight kinds, with ‹ back");
    d.querySelector('#chc-body [data-k="split"]').click(); await sleep(20);
    ok(J(`ChartsV2.cfg.kind`) === "split" && !!d.querySelector("#ch-chart svg path") && txt("ch-preset-name") === "Custom", "picking a kind changes the chart as you go, and it's Custom");
    ok(E(`ChartsV2.innerBack("chart-custom-popup")`) === true && txt("chc-title") === "Customise", "Back steps out of the layer first (VP_INNER_BACK)");
    E(`ChartsV2.pickPreset("b-balance"); openChartCustomise()`);
    d.querySelector('#chc-body [data-go="dates"]').click(); await sleep(20);
    ok(txt("chc-title") === "Dates" && d.querySelectorAll('#chc-body [data-p^="m:"]').length > 10 && /Last 12 months/.test(txt("chc-body")), "Dates: Quick, Years and each year's months, as in Transactions");
    d.querySelector('#chc-body [data-p="m:2026-10"]').click(); d.querySelector('#chc-body [data-p="m:2026-08"]').click(); await sleep(20);
    ok(J(`ChartsV2.cfg.dates`).join() === "m:2026-10,m:2026-08" && d.querySelectorAll('#chc-body .ch-dp-row.on[data-p]').length === 2, "several dates can be picked, and stay ticked");
    E(`closeChartCustomise()`);
    E(`ChartsV2.pickPreset("b-balance"); openChartCustomise()`); d.querySelector('#chc-body [data-go="lines"]').click(); await sleep(20);
    ok(d.querySelector('#chc-body [data-sw="typical"]').classList.contains("na") && /Not for Balance/.test(d.querySelector('#chc-body [data-sw="typical"]').textContent), "a line that doesn't apply is greyed: Not for Balance");
    d.querySelector('#chc-body [data-sw="trend"]').click();
    ok(J(`ChartsV2.cfg.lines.trend`) === true && d.querySelector('#chc-body [data-sw="trend"]').getAttribute("aria-checked") === "true", "switches switch, and say so to screen readers");
    E(`closeChartCustomise()`);

    // ══ Presets: save, rename, delete; synced whole and in v8.1's shape (D13) ══════
    E(`openChartPresets()`); await sleep(20);
    ok(isOpen("chart-presets-popup") && /Custom/.test(txt("chp-body")) && /Built in/.test(txt("chp-body")) && d.querySelectorAll("#chp-body .ch-new").length === 3, "Presets: Custom (not saved yet), Built in, three tagged New");
    d.querySelector("#chp-body [data-save]").click(); await sleep(20);
    ok(txt("chp-title") === "Save as preset" && $("ch-pname").value === "Balance (mine)", "Save as preset suggests a name");
    $("ch-pname").value = "Balance"; $("ch-pname-ok").click();
    ok(/already have a preset called that/.test(txt("chp-body")), "a name you already have is refused");
    $("ch-pname").value = "Trend check"; $("ch-pname-ok").click(); await sleep(20);
    ok(!isOpen("chart-presets-popup") && txt("ch-preset-name") === "Trend check" && J(`ChartsV2.mine.length`) === 1 && J(`ChartsV2.mine[0].cfg.lines.trend`) === true, "saved: it's yours, with the chart as it was");
    const pay = J(`(() => { const p = ChartsV2.presetsForPayload(); return p; })()`);
    ok(pay.whole[0].cfg.kind === "time" && pay.old[0].cfg.plot === "balance" && pay.old[0].cfg.trend === true && !("kind" in pay.old[0].cfg), "synced twice: whole (_chartPresets2) and in v8.1's shape (_chartPresets)");
    ok(/_chartPresets2: ChartsV2\.presetsForPayload\(\)\.whole/.test(html) && /chartPresets2: obj\._chartPresets2 \|\| null/.test(html), "the backup carries _chartPresets2 and reads it back");
    const id = pay.whole[0].id;
    E(`openChartPresets()`); d.querySelector(`#chp-body [data-ren="${id}"]`).click(); $("ch-pname").value = "Trend"; $("ch-pname-ok").click(); await sleep(20);
    ok(J(`ChartsV2.mine[0].name`) === "Trend" && txt("ch-preset-name") === "Trend", "✎ renames it");
    // merge: a newer copy wins; a whole copy beats the old shape; tombstones hold
    E(`mergeChartPresets([{ id: "${id}", name: "Old shape", cfg: { plot: "inout", type: "columns", interval: "month" }, ts: Date.now() + 9e5 }], null,
                         [{ id: "${id}", name: "Whole", cfg: { kind: "cmp" }, ts: Date.now() + 9e5 }])`);
    ok(J(`ChartsV2.mine[0].name`) === "Whole" && J(`ChartsV2.mine[0].cfg.kind`) === "cmp", "merge: the whole preset wins over its v8.1 shape, and the newer one wins");
    E(`mergeChartPresets([{ id: "u-old1", name: "From an older phone", cfg: { plot: "inout", type: "columns", interval: "year", ma: { on: true } }, ts: 5 }], null, null)`);
    const old = J(`ChartsV2.mine.find(p => p.id === "u-old1").cfg`);
    ok(old.kind === "time" && old.plot === "net" && old.netStyle === "cols" && old.unit === "year" && old.lines.avg === true, "an older device's preset becomes the same chart: " + JSON.stringify(old).slice(0, 80));
    const c2 = J(`ChartsV2.chClean({ plot: "dep", interval: "week", account: "ub", cmpLastYear: true })`);
    ok(c2.plot === "net" && c2.types.dep && !c2.types.wit && !c2.types.int && c2.accs.join() === "ub" && c2.lines.ly, "v7.2's Deposits plot becomes Net saved with only deposits, one account");
    ok(J(`ChartsV2.chClean({ kind: "nope", range: "9y", lines: { avg: "yes" }, dates: ["m:2026-10", "<x>"] })`).kind === "time" && J(`ChartsV2.chClean({ dates: ["m:2026-10", "<x>"] }).dates`).join() === "m:2026-10", "a bad field takes its default, field by field");
    // delete through the delete tray: tombstoned
    E(`openChartPresets()`); d.querySelector(`#chp-body [data-del="u-old1"]`).click(); await sleep(30);
    ok(isOpen("del-popup") && /Delete preset\?/.test(txt("del-title")), "✕ asks in the delete tray: Delete preset?");
    $("del-ok").click(); await sleep(50);
    ok(!J(`ChartsV2.mine`).some(p => p.id === "u-old1") && J(`[...ChartsV2.deleted]`).includes("u-old1"), "deleted, with a tombstone so sync can't bring it back");
    E(`closeChartPresets()`);

    // ══ FY mode (D15) ══════════════════════════════════════════════════════
    E(`yearMode = "financial"; fyStartMonth = 7; fyStartDay = 1;`);
    set({ unit: "year" });
    ok(/FYTD/.test(txt("ch-row")) && /FY/.test($("ch-chart").textContent), "FY mode: FYTD under the title, financial years on the axis");
    set({ kind: "cmp", cmp: "year" });
    ok(/FY27 vs FY26/.test(txt("ch-row")), "…and the year pair is financial years: " + txt("ch-row"));
    E(`yearMode = "calendar";`);

    // ══ D1: empty states ═══════════════════════════════════════════════════
    set({ types: { dep: false, int: false, wit: false } });
    ok(/Nothing to chart with what's included/.test(txt("ch-chart")) && !!d.getElementById("ch-empty-btn"), "D1: nothing included says so, with Include everything");
    d.getElementById("ch-empty-btn").click();
    ok(!!d.querySelector("#ch-chart svg") && J(`ChartsV2.cfg.types.wit`) === true, "…which puts everything back");

    // ══ Print: the chart on screen, in the print palette ═══════════════════════
    E(`ChartsV2.pickPreset("b-net"); window.__pp = null; showPdfPreview = h => { window.__pp = h; }; printCharts();`);
    const pp = E(`window.__pp`) || "";
    ok(/<svg /.test(pp) && !/var\(--/.test(pp) && /#2a7a52|#a03030/.test(pp) && /<h1>Net saved<\/h1>/.test(pp), "Print: the chart's SVG with the roles mapped to the print palette");

    // ══ Export from Charts (#7) ════════════════════════════════════════════
    E(`ChartsV2.pickPreset("b-net"); openExportPopup()`); await sleep(20);
    ok(!$("exp-chart").hidden && d.querySelectorAll("#exp-incl .exp-opt").length === 2 && /The chart and its totals/.test(txt("exp-incl")) && /Also every transaction/.test(txt("exp-incl")), "Export from Charts: two option cards");
    ok(d.querySelector('#exp-incl [data-all="false"]').getAttribute("aria-checked") === "true" && /Open it in Numbers, Excel or Google Sheets to see the chart/.test(txt("exp-hint")), "\"The chart and its totals\" is preselected; the line says where to open it");
    E(`exportPick("csv")`);
    ok(/Figures only\. Choose Spreadsheet for the chart\./.test(txt("exp-hint")) && /each transaction under the table/.test(txt("exp-incl")), "CSV: figures only, and the wording changes");
    E(`exportPick("xlsx"); closeExportPopup()`);
    const unzip = bytes => E(`(() => { const z = XLSX.CFB.read(new Uint8Array(${JSON.stringify(Array.from(bytes))}), { type: "array" }); const o = {};
      z.FileIndex.forEach((f, i) => { if (f.type === 2 && f.content) o[z.FullPaths[i].replace(/^[^/]*\\//, "")] = new TextDecoder().decode(new Uint8Array(f.content)); }); return JSON.stringify(o); })()`);
    const parts = k => JSON.parse(unzip(J(`Array.from(ChartExport.xlsx(${k}))`)));
    let P1 = parts(true);
    const chart1 = Object.keys(P1).find(k => /charts\/chart1\.xml$/.test(k)), sheet1 = Object.keys(P1).find(k => /worksheets\/sheet1\.xml$/.test(k));
    const cx = P1[chart1] || "";
    ok(!!chart1 && Object.keys(P1).some(k => /worksheets\/sheet2\.xml$/.test(k)) && /<sheet name="Transactions"/.test(P1[Object.keys(P1).find(k => /workbook\.xml$/.test(k))]), "Also every transaction: the chart sheet, then Transactions");
    ok(/<barChart><barDir val="col"\/><grouping val="stacked"\/><varyColors val="0"\/>/.test(cx) && (cx.match(/<invertIfNegative val="0"\/>/g) || []).length === 2 && /<overlap val="100"\/>/.test(cx) && !/<dPt>/.test(cx), "Net saved: two series stacked (Saved, Took out), no per-bar colours (Numbers)");
    ok(/<legendPos val="t"\/><layout><manualLayout>/.test(cx) && /<dispBlanksAs val="gap"\/>/.test(cx) && /<tickLblPos val="low"\/>/.test(cx) && /rot="-2700000"/.test(cx), "legend at the top in its band, blanks as gaps, labels low and slanted");
    ok(/<numCache>/.test(cx) && /<strCache>/.test(cx), "the chart carries its figures too, for apps that don't recalculate");
    const dr = P1[Object.keys(P1).find(k => /drawings\/drawing1\.xml$/.test(k))] || "";
    ok(/<xdr:twoCellAnchor>/.test(dr) && !/oneCellAnchor|absoluteAnchor/.test(dr), "charts pinned to cells at both corners");
    const st = P1[Object.keys(P1).find(k => /styles\.xml$/.test(k))] || "";
    ok(/formatCode="&quot;\$&quot;#,##0\.00"/.test(st) && !/#,##0\.00;/.test(st) && /<dxf><font><color rgb="FFC0392B"\/><\/font><\/dxf>/.test(st) && /<conditionalFormatting sqref="B\d+:G\d+"><cfRule type="cellIs" dxfId="0"/.test(P1[sheet1]), "money in one section, red negatives by a conditional format (Numbers doubled the minus)");
    ok(/<row r="1" ht="15" customHeight="1">/.test(P1[sheet1]) && /The figures behind the chart are under it, from row 22\./.test(P1[Object.keys(P1).find(k => /sharedStrings\.xml$/.test(k))]), "fixed row heights over the chart, and a line saying where the figures are");
    set({ kind: "goals" }); const G = parts(false), gx = G[Object.keys(G).find(k => /charts\/chart1\.xml$/.test(k))] || "";
    ok(/<barDir val="bar"\/><grouping val="stacked"\/>/.test(gx) && !/percentStacked/.test(gx) && /<orientation val="maxMin"\/>/.test(gx) && /<max val="1"\/><min val="0"\/>/.test(gx) && /<crosses val="max"\/>/.test(gx), "Goals: plain stacked shares 0–1, the % axis at the bottom (crosses max)");
    ok(!Object.keys(G).some(k => /sheet2\.xml$/.test(k)), "The chart and its totals: one sheet");
    set({ kind: "flow", flow: { show: "waterfall", period: "all" } }); const F = parts(false), fx = F[Object.keys(F).find(k => /charts\/chart1\.xml$/.test(k))] || "";
    ok(/<a:srgbClr val="FFFFFF"><a:alpha val="0"\/><\/a:srgbClr>/.test(fx) && !/<spPr><a:noFill/.test(fx), "the waterfall's base is a solid fill with alpha 0 (Sheets ignores noFill)");
    set({ kind: "split" }); const S2 = parts(false), sx = S2[Object.keys(S2).find(k => /charts\/chart1\.xml$/.test(k))] || "";
    ok(/<doughnutChart><varyColors val="1"\/>/.test(sx) && (sx.match(/<dPt>/g) || []).length >= 3 && /<showPercent val="1"\/>/.test(sx) && /ING · \d+%/.test(sx), "Split: a doughnut with each slice's colour and its share in the name");
    set({ kind: "cal" }); const C = parts(false);
    ok(!Object.keys(C).some(k => /charts\//.test(k)) && /fgColor rgb="FF[0-9A-F]{6}"/.test(C[Object.keys(C).find(k => /styles\.xml$/.test(k))]), "Calendar: coloured cells, no chart");
    const csv = E(`ChartsV2.pickPreset("b-net"); ChartExport.csv(true)`);
    ok(/^﻿Month,Deposits,Interest,Withdrawals,Net saved,Saved,Took out\r\n/.test(csv) && /\r\nTransactions\r\nDate,Account,Type,Amount \(AUD\),Recurring\r\n/.test(csv), "CSV: the chart's table, then every transaction under it after a heading line");
    E(`switchTab("all")`);
    ok(E(`!!exportScope().chart`) === false, "Export from Transactions is unchanged");
    E(`switchTab("charts")`);

    ok(!errors.length, "no page errors: " + errors.join(" | "));
    w.close();

    // ══ the installed app's top bar (queue-v8.2.0-top-bar.md #2) ══════════════
    const a = load(true), aw = a.window, ad = aw.document;
    ok(/<body>\n<div id="ios-top-strip" aria-hidden="true"><\/div>/.test(html), "the bar is in the HTML from the start, first in the page");
    const rule = (html.match(/html\.vapp #ios-top-strip \{[^}]*\}/) || [""])[0];
    ok(/opacity:0; transition:opacity 0\.26s ease;/.test(rule) && /html\.vapp #ios-top-strip\.on \{ opacity:1; \}/.test(html), "…at opacity 0, and turned visible by an opacity change (as the Menu's overlay is)");
    ok(!ad.getElementById("ios-top-strip").classList.contains("on"), "during the start-up fade it isn't shown");
    await sleep(1400);
    const bar = ad.getElementById("ios-top-strip");
    ok(ad.documentElement.classList.contains("vapp") && bar.classList.contains("on") && aw.getComputedStyle(bar).display === "block", "installed app: shown once the fade has finished");
    ok(ad.querySelectorAll("#ios-top-strip").length === 1 && bar.parentElement === ad.body, "…once, in the page");
    bar.remove(); aw.eval(`iosStripAdd()`);
    ok(ad.querySelectorAll("#ios-top-strip.on").length === 1, "pageshow and coming back put it back if it's gone");
    // the debug log: five taps on the Menu's version line
    aw.eval(`openMenuSheet()`);
    const mv = ad.getElementById("menu-version");
    ok(/Vault v8\./.test(mv.textContent) && mv.getAttribute("onclick") === "menuVersionTap()", "the Menu's version line takes taps");
    for (let i = 0; i < 4; i++) mv.click();
    ok(ad.getElementById("debug-panel").style.display === "none", "four taps: nothing");
    mv.click();
    const log = ad.getElementById("debug-log").textContent;
    ok(ad.getElementById("debug-panel").style.display === "block", "five taps open the debug log");
    ok(/── Debug log opened ──/.test(log) && /navigator\.standalone: true/.test(log) && /display-mode: /.test(log) && /html\.vapp: true/.test(log), "…which says whether it's the installed app (standalone, display-mode, html.vapp)");
    ok(/top bar: in the page · shown true · height [^·]+ · opacity 1 · colour [^·]+ · display block/.test(log) && /status bar inset \(the top bar's padding-top\): /.test(log), "…and what the top bar is doing (height, opacity, colour) and the status bar inset");
    ok(/── Start-up ──/.test(log), "it logged at start-up too");
    for (let i = 0; i < 5; i++) mv.click();
    ok(ad.getElementById("debug-panel").style.display === "none", "five more taps close it");
    const dp = html.slice(html.indexOf('<div id="debug-panel"'), html.indexOf("</textarea>\n</div>", html.indexOf('<div id="debug-panel"')));
    ok(!/#[0-9a-f]{6}|#[0-9a-f]{3}\b/i.test(dp) && /#debug-panel \{\s*position: fixed;[^}]*background: var\(--bg1\)/.test(html), "the debug log uses the roles, no typed colours");
    ok(/@media \(max-width: 640px\) \{\n    #debug-panel \{ top: env\(safe-area-inset-top, 0px\); bottom: auto;/.test(html), "on a phone it sits at the top, so it doesn't cover the tab bar");
    aw.close();
    const b = load(false); await sleep(1400);
    const bb = b.window.document.getElementById("ios-top-strip");
    ok(!b.window.document.documentElement.classList.contains("vapp") && !bb.classList.contains("on") && b.window.getComputedStyle(bb).display === "none", "Safari's browser: the bar is never shown");
    b.window.close();
  } catch (e) { fail++; console.log("FAIL: threw", e && e.stack); }
  ok(!errors.filter(e => !/Not implemented|offline \(test\)/.test(e)).length, "no page errors: " + errors.join(" | "));
  console.log(`v8_2_0: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 100);
