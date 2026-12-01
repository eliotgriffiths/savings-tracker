// v8.1.2: iPhone's top edge, option B (queue-v8.1.2.md #3). Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_1_2.test.js
// The strip is in the page only while the top bar is at rest (no blur on the bar), and is taken
// out once the bar has scrolled away (Safari's blur comes back). Safari itself can't run here:
// Eliot checks the look on his iPhone.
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
const fire = (el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true }));
const inPage = () => !!$("ios-top-strip");

setTimeout(async () => {
  ok(!/<div id="ios-top-strip"/.test(html), "the strip isn't in the HTML: script adds it once the page is visible");
  E(SEED);
  E(`document.getElementById("welcome-modal")?.classList.add("hidden"); render();`);
  // The top bar's position, stubbed (jsdom has no layout)
  const hdr = $("header");
  hdr.style.paddingTop = "62px";
  let bottom = 114;
  hdr.getBoundingClientRect = () => ({ top: bottom - 114, bottom, left: 0, right: 390, width: 390, height: 114 });

  // Start-up: nothing while the page is still fading in
  E(`document.documentElement.classList.add("vboot")`);
  E(`iosStripSync()`);
  ok(!inPage(), "during the start-up fade (html.vboot) the strip isn't added: Safari would ignore it at opacity 0");
  E(`document.documentElement.classList.remove("vboot"); document.documentElement.classList.add("vboot-in")`);
  E(`iosStripSync()`);
  ok(!inPage(), "…nor while the fade is still running");
  // The real reveal adds it once the fade has finished
  E(`document.documentElement.classList.remove("vboot-in"); document.documentElement.classList.add("vboot"); vaultBootReveal()`);
  await sleep(400);
  ok(inPage() && $("ios-top-strip").parentElement === d.body && $("ios-top-strip").getAttribute("aria-hidden") === "true", "after the fade the strip is in the page, at rest");

  bottom = 90; fire(w, "scroll"); await sleep(40);
  ok(inPage(), "the bar part way under the status bar: still in (the bar slides under a solid band)");
  bottom = 60; fire(w, "scroll"); await sleep(40);
  ok(!inPage(), "the bar scrolled past the status bar: the strip is taken out, so Safari's blur comes back");
  bottom = 62.4; fire(w, "scroll"); await sleep(40);
  ok(!inPage(), "…right at the edge, still out");
  bottom = 100; fire(w, "scroll"); await sleep(40);
  ok(inPage(), "scrolled back up: the strip is back");
  ok(d.querySelectorAll("#ios-top-strip").length === 1, "never more than one");

  // Coming back to the app checks again
  bottom = 40; fire(w, "pageshow"); await sleep(40);
  ok(!inPage(), "pageshow checks again");
  bottom = 114; Object.defineProperty(d, "hidden", { value: false, configurable: true }); fire(d, "visibilitychange"); await sleep(40);
  ok(inPage(), "coming back on screen checks again");

  // A screen without the top bar (hidden header): no strip
  hdr.style.display = "none"; E(`iosStripSync()`);
  ok(!inPage(), "no top bar showing: no strip");
  hdr.style.display = ""; E(`iosStripSync()`);
  ok(inPage(), "the bar back: the strip back");

  // A wide screen: never
  w.innerWidth = 1024; E(`iosStripSync()`);
  ok(!inPage(), "on a wide screen there's no strip");
  w.innerWidth = 390; E(`iosStripSync()`);
  ok(inPage(), "back on a phone width");

  // ══ #1 the account pill ═══════════════════════════════════════════════
  E(`switchTab("all"); asF = asBlank(); asSetQuery(""); asRender();`);
  const pills = () => [...d.querySelectorAll("#as-body button.acc-pill")];
  ok(pills().length > 0 && !d.querySelector("#as-body .tx-acc-dot-cell"), "#1 each row's account is a pill, not a dot");
  const p0 = pills().find(b => b.dataset.asAcc === "ing");
  ok(!!p0 && p0.textContent === E(`getAccountName("ing")`) && p0.style.getPropertyValue("--ac") === E(`getAccountColor("ing")`), "#1 the pill has the account's name and colour");
  ok(/\.acc-pill \{[^}]*border-radius:20px[^}]*\}/.test(html) && /\.acc-pill \{[^}]*text-overflow:ellipsis/.test(html) && /color-mix\(in srgb, var\(--ac\) 14%, transparent\)/.test(html), "#1 shaped like the type pill, the account's tint, long names cut with …");
  p0.click();
  const chipsNow = () => [...d.querySelectorAll("#as-chips .as-chip .as-chip-l")].map(c => c.textContent);
  ok(E(`asF.accs.join()`) === "ing" && chipsNow().join() === E(`getAccountName("ing")`) && E(`_asRows.every(t => t.accId === "ing")`), "#1 tapping it shows only that account, with its chip: " + chipsNow());
  d.querySelector('#as-body button.acc-pill[data-as-acc="ing"]').click();
  ok(E(`asF.accs.length`) === 0, "#1 tapping it again shows every account");
  E(`asF.accs = ["ing", "ub"]; asRender();`);
  d.querySelector('#as-body button.acc-pill[data-as-acc="ub"]').click();
  ok(E(`asF.accs.join()`) === "ub", "#1 it replaces Filters' accounts with its own");
  E(`asF.accs = []; asRender(); _asHeldAt = Date.now();`);
  pills()[0].click();
  ok(E(`asF.accs.length`) === 0, "#1 a tap just after a hold opened the edit tray is ignored");
  E(`_asHeldAt = 0`);
  ok(E(`asAccLow("#101418")`) === true && E(`asAccLow("#e8834a")`) === false && E(`asAccLow("var(--gold)")`) === false, "#1 a colour too dark to read gets the light-text look");
  E(`window.__accs = accounts; accounts = accounts.slice(0, 1); asRender();`);
  ok(pills().length === 0, "#1 one account: no account column, as before");
  E(`accounts = window.__accs; asRender();`);

  // ══ #2 the Dates panel ═════════════════════════════════════════════════
  E(`asF = asBlank(); asRender(); asOpenSheet();`);
  const sheet = $("as-sheet"), panel = $("as-dpanel"), row = d.querySelector('#as-f-body [data-row="dates"]');
  ok(!!row && !row.querySelector("select") && !$("as-s-dates") && /<path d="M1\.5 1\.5 6\.5 7l-5 5\.5"/.test(row.innerHTML), "#2 the Dates row has no native menu, and a › for the list it opens");
  ok(panel.hidden && !sheet.classList.contains("dmode"), "#2 the panel starts closed");
  row.click();
  ok(sheet.classList.contains("dmode") && !panel.hidden && /Dates/.test(panel.querySelector("h3").textContent) && !!$("as-dp-back") && !!$("as-dp-done"), "#2 the row opens the panel: ‹, Dates, Done");
  const secs = [...panel.querySelectorAll("[data-group]")].map(g => g.dataset.group);
  ok(secs[0] === "Quick" && secs[1] === "Years" && secs.length >= 3, "#2 Quick, Years, then each year's months: " + secs);
  const r = v => panel.querySelector(`[data-dp="${v}"]`);
  ok(r("all").classList.contains("on") && r("all").getAttribute("aria-pressed") === "true", "#2 nothing picked: All time ticked");
  const ys = [...panel.querySelectorAll('[data-group="Years"] [data-dp]')].map(b => b.dataset.dp);
  r(ys[0]).click(); r(ys[1]).click();
  ok(r(ys[0]).classList.contains("on") && r(ys[1]).classList.contains("on") && !r("all").classList.contains("on") && E(`asD.dates.join()`) === ys.slice(0, 2).join(), "#2 ticking a second year keeps the first (iPhone's list lost it)");
  r("custom").click();
  ok(r("custom").classList.contains("on") && !$("as-fold-dates").classList.contains("folded") && d.querySelectorAll("#as-ranges .as-rrow").length === 1 && E(`asD.dates.filter(p => p.startsWith("r:")).length`) === 1, "#2 Choose dates… ticks and opens its range right under it");
  ok(r("custom").nextElementSibling === $("as-fold-dates"), "#2 …the ranges sit straight after Choose dates…");
  r("custom").click();
  ok(!r("custom").classList.contains("on") && E(`asD.dates.some(p => p.startsWith("r:"))`) === false, "#2 tapping it again takes the range away");
  r("custom").click();
  ok(r("custom").classList.contains("on"), "#2 …and it ticks again (no flip-flopping)");
  $("as-dp-done").click();
  ok(!sheet.classList.contains("dmode") && panel.hidden && /\+ \d more/.test($("as-v-dates").textContent), "#2 Done goes back to Filters, the row shows the picks: " + $("as-v-dates").textContent);
  row.click(); $("as-dp-back").click();
  ok(!sheet.classList.contains("dmode"), "#2 ‹ goes back too");
  row.click();
  ok(E(`navCloseTop()`) === true && !sheet.classList.contains("dmode") && sheet.classList.contains("open"), "#2 Back steps out of the panel first, Filters stays open");
  $("as-show").click();
  ok(E(`asF.dates.filter(p => !p.startsWith("r:")).join()`) === ys.slice(0, 2).join() && !sheet.classList.contains("open"), "#2 Show applies the picks");
  E(`asOpenSheet()`); d.querySelector('#as-f-body [data-row="dates"]').click(); E(`asCloseSheet(false); asOpenSheet();`);
  ok(!sheet.classList.contains("dmode") && $("as-dpanel").hidden && sheet.style.height === "", "#2 Filters always opens on its list, not the panel");
  E(`asCloseSheet(false); asF = asBlank(); asRender();`);

  // Version
  ok($("version-footer").textContent.trim() === "v8.1.2" || /^v8\.(1\.[2-9]|[2-9])|^v9/.test($("version-footer").textContent.trim()), "version v8.1.2 or later");
  ok($("about-version-meta").textContent.trim() === "Version " + $("version-footer").textContent.trim(), "About matches the footer");

  ok(!errors.filter(e => !/Not implemented|offline \(test\)/.test(e)).length, "no page errors: " + errors.join(" | "));
  console.log(`v8_1_2: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 400);
