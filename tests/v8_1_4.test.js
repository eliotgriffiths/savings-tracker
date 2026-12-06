// v8.1.4 (queue-v8.1.4.md): Transactions' search bar scrolls (#1), trays stay above the keyboard (#2),
// a solid top bar in the installed app only, and no gap (#3). Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_1_4.test.js
// The keyboard is simulated with a stub visualViewport that loses ~336 px, as an iPhone's does.
// Safari's top edge and the real keyboard can't run here: Eliot checks them on his iPhone.
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const SEED = fs.readFileSync(path.join(__dirname, "fixtures", "sample-vault.js"), "utf8");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", e => errors.push(String(e.message || e)));
const H = 844, KB = 336;

// opts.standalone: navigator.standalone; opts.displayMode: matchMedia("(display-mode: standalone)")
function load(opts = {}) {
  return new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
    beforeParse(w) {
      w.fetch = () => Promise.reject(new Error("offline (test)"));
      w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog used"); };
      w.scrollTo = () => {};
      w.Element.prototype.scrollIntoView = () => {};
      Object.defineProperty(w, "innerWidth", { value: opts.width || 390, configurable: true, writable: true });
      Object.defineProperty(w, "innerHeight", { value: H, configurable: true, writable: true });
      if (opts.standalone !== undefined) Object.defineProperty(w.navigator, "standalone", { value: opts.standalone, configurable: true });
      if (opts.displayMode !== undefined) {
        w.matchMedia = q => ({ media: q, matches: /display-mode:\s*standalone/.test(q) ? opts.displayMode : false,
          addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      }
      const vv = new w.EventTarget();
      vv.height = H; vv.width = opts.width || 390; vv.offsetTop = 0; vv.offsetLeft = 0; vv.scale = 1;
      Object.defineProperty(w, "visualViewport", { value: vv, configurable: true });
    },
  });
}

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const imp = (el, p) => el.style.getPropertyValue(p) + (el.style.getPropertyPriority(p) === "important" ? "!" : "");

setTimeout(async () => {
  const dom = load();
  const w = dom.window, d = w.document, E = s => w.eval(s), $ = id => d.getElementById(id);
  await sleep(600);
  E(SEED);
  E(`document.getElementById("welcome-modal")?.classList.add("hidden"); render();`);

  // ══ #1 the search bar scrolls with the page ═══════════════════════════
  E(`switchTab("all"); asF = asBlank(); asSetQuery(""); asRender();`);
  ok(!$("as-top-spacer") && typeof w.asPinTop === "undefined" && typeof w.asQueuePin === "undefined", "#1 no pin and no spacer any more");
  w.dispatchEvent(new w.Event("scroll")); $("report-panel").dispatchEvent(new w.Event("scroll")); w.dispatchEvent(new w.Event("resize"));
  await sleep(50);
  ok(!$("as-top").classList.contains("pinned") && $("as-top").style.position === "" && $("as-top").style.left === "", "#1 scrolling doesn't fix the bar to the top");
  ok(!/\.as-top\.pinned/.test(html) && /\.as-top \{ position:relative;/.test(html), "#1 the bar sits in the page (no pinned rule)");
  E(`asF.accs = ["ing"]; asRender();`);
  ok(!$("as-top").classList.contains("pinned"), "#1 …also after a filter adds a chip");
  E(`asF = asBlank(); asRender();`);

  // ══ #3 the top: no gap, and no strip in Safari's browser ═══════════════
  const stripShown = doc => doc.documentElement.classList.contains("vapp") && !!doc.getElementById("ios-top-strip")?.classList.contains("on");   // v8.2.0: in the HTML; shown by opacity in the app
  ok(!/--top-clear/.test(html), "#3 the v8.1.3 gap is gone (no --top-clear)");
  ok(/#header \{ padding: env\(safe-area-inset-top, 0px\) 16px 0; height: calc\(52px \+ env\(safe-area-inset-top, 0px\)\); \}/.test(html), "#3 the phone's top bar sits right under the status bar (v8.1.2's padding)");
  // v8.1.5: the invisible 11 px strip became a solid bar as high as the status bar (Safari ignored
  // the invisible one). tests/v8_1_5.test.js checks the new look.
  ok(/#ios-top-strip \{ display:none; \}/.test(html) && /html\.vapp #ios-top-strip \{ display:block; position:fixed; top:0; left:0; right:0;[^}]*z-index:120; pointer-events:none;/.test(html),
     "#3 the strip: fixed at the top, no taps, only under html.vapp");
  // v8.2.0 (top-bar #2): the bar went into the HTML, so it's there from the first paint (hidden outside the app)
  ok(/<div id="ios-top-strip" aria-hidden="true"><\/div>/.test(html) && /#ios-top-strip \{ display:none; \}/.test(html), "#3 v8.2.0: the bar is in the HTML from the start, hidden outside the installed app");
  const headEnd = html.indexOf("</head>");
  ok(!/vapp/.test(html.slice(0, headEnd).replace(/<style[\s\S]*?<\/style>/g, "")), "#3 nothing added to <head> outside the styles (rules §8)");
  ok(!d.documentElement.classList.contains("vapp") && !E(`vaultInstalled()`), "#3 Safari's browser (no standalone): not the app");
  ok(!stripShown(d), "#3 …so no strip shown after start-up");
  E(`document.documentElement.classList.add("vboot"); vaultBootReveal();`);
  await sleep(400);
  w.dispatchEvent(new w.Event("pageshow")); d.dispatchEvent(new w.Event("visibilitychange"));
  ok(!stripShown(d), "#3 …nor after a reveal, pageshow or coming back");
  w.innerWidth = 1024; E(`iosStripAdd()`); w.innerWidth = 390;
  ok(!stripShown(d), "#3 …at any width");

  // ══ #2 the keyboard ══════════════════════════════════════════════════
  const vv = w.visualViewport;
  const kbUp = async () => { vv.height = H - KB; vv.dispatchEvent(new w.Event("resize")); await sleep(50); };
  const kbDown = async () => { vv.height = H; vv.dispatchEvent(new w.Event("resize")); await sleep(50); };
  const room = H - KB - 12;   // jsdom's status bar inset is 0, so the 12 px floor applies
  ok(typeof E(`kbApply`) === "function" && /visualViewport\.addEventListener\("resize", kbQueue\)/.test(html) && /visualViewport\.addEventListener\("scroll", kbQueue\)/.test(html), "#2 follows the visual viewport on resize and scroll");

  // Accounts: rename ING (the recording)
  E(`openAccountsModal()`);
  const accId = E(`accounts[0].id`);
  E(`startRenameAccount(${JSON.stringify(accId)})`);
  let inp = d.querySelector("#accounts-modal input.acc-manager-rename-input");
  ok(!!inp && d.activeElement === inp, "#2 Accounts: the rename field has focus");
  const host = $("accounts-modal"), panel = host.querySelector(".vp-panel");
  await sleep(40);
  ok(imp(host, "padding-bottom") === "", "#2 focus alone (no keyboard yet) moves nothing");
  // the field low in the tray, under where the keyboard will be
  let scrolled = 0;
  Object.defineProperty(panel, "scrollTop", { configurable: true, get: () => scrolled, set: v => { scrolled = v; } });
  inp.getBoundingClientRect = () => ({ top: 700, bottom: 748, left: 20, right: 370, width: 350, height: 48 });
  panel.getBoundingClientRect = () => ({ top: 100, bottom: H - KB, left: 0, right: 390, width: 390, height: H - KB - 100 });
  const grab = panel.querySelector(".vp-grab"), foot = panel.querySelector(".vp-foot");
  if (grab) grab.getBoundingClientRect = () => ({ top: 100, bottom: 120, left: 0, right: 390, width: 390, height: 20 });
  if (foot) foot.getBoundingClientRect = () => ({ top: 440, bottom: H - KB, left: 0, right: 390, width: 390, height: 68 });
  await kbUp();
  ok(imp(host, "padding-bottom") === KB + "px!" || parseFloat(host.style.paddingBottom) === KB + (parseFloat(w.getComputedStyle(host).paddingBottom) - KB || 0), "#2 Accounts: the tray lifts by the keyboard's height: " + imp(host, "padding-bottom"));
  ok(host.style.getPropertyPriority("padding-bottom") === "important", "#2 …set as important, so the shell's rules can't undo it (vpSet)");
  ok(imp(panel, "max-height") === room + "px!", "#2 …and it's capped to the room above the keyboard: " + imp(panel, "max-height"));
  const limit = foot ? 440 - 8 : (H - KB) - 12;
  ok(scrolled === 748 - limit, "#2 …and the field is scrolled into view inside the tray, clear of its foot: scrolled " + scrolled);
  ok(!/transition/.test(host.getAttribute("style") || "") && !/transition/.test(panel.getAttribute("style") || ""), "#2 no transition added (the tray's own are left alone)");
  // a viewport scroll with the same keyboard doesn't scroll the tray again (the user may be scrolling it)
  scrolled = 0; vv.dispatchEvent(new w.Event("scroll")); await sleep(50);
  ok(scrolled === 0 && imp(host, "padding-bottom") !== "", "#2 the tray isn't scrolled again on every viewport scroll");
  await kbDown();
  ok(imp(host, "padding-bottom") === "" && imp(panel, "max-height") === "", "#2 the keyboard closes: the tray goes back down");
  await kbUp();
  ok(imp(host, "padding-bottom") !== "", "#2 …and up again with it");
  inp.blur(); await sleep(150);
  ok(imp(host, "padding-bottom") === "" && imp(panel, "max-height") === "", "#2 the field blurs: everything is put back (" + host.getAttribute("style") + " | " + panel.getAttribute("style") + " | " + d.activeElement.tagName + ")");
  await kbDown();
  ok(/function startRenameAccount[\s\S]{0,800}maximum-scale=1\.0/.test(html), "#2 the rename's viewport swap is kept (no zoom on focus)");

  // Add account's name, in the same tray
  E(`openAddAccountForm()`);
  inp = $("account-new-name"); inp.focus(); await kbUp();
  ok(imp(host, "padding-bottom") !== "" && imp(panel, "max-height") === room + "px!", "#2 Add account's name lifts the tray too");
  // the tray closes under the focused field (it keeps focus while it slides away)
  E(`closeAccountsModal()`); await sleep(60);
  ok(imp(host, "padding-bottom") === "" && imp(panel, "max-height") === "", "#2 the tray closing under the field puts it back");
  inp.blur(); await kbDown(); await sleep(100);

  // The sweep: every field that opens a keyboard in a tray, a sheet or the lock screen
  const show = el => {
    const s = el.closest("#add-sheet, #menu-sheet, #as-sheet");
    if (s) { const was = s.style.display; s.classList.add("open"); if (w.getComputedStyle(s).display === "none") s.style.setProperty("display", "block", "important");
      return () => { s.classList.remove("open"); s.style.removeProperty("display"); if (was) s.style.display = was; }; }
    const h = el.closest(".vp, #vault-lock-screen");
    const hidden = [];
    for (let n = el; n && n !== d.body; n = n.parentElement) if (n.classList.contains("hidden")) { hidden.push(n); n.classList.remove("hidden"); }
    // jsdom applies no media queries, so a phone-only or inner panel can be display:none here
    for (let n = el; n && n !== d.body; n = n.parentElement) if (w.getComputedStyle(n).display === "none") { hidden.push([n, n.style.display]); n.style.setProperty("display", "block", "important"); }
    return () => hidden.reverse().forEach(n => Array.isArray(n) ? (n[0].style.removeProperty("display"), n[0].style.display = n[1]) : n.classList.add("hidden"));
  };
  const sweep = async (label, el) => {
    if (!el) { ok(false, "#2 sweep: " + label + " not found"); return; }
    const undo = show(el);
    el.focus();
    const isActive = d.activeElement === el;
    await kbUp();
    const sheet = el.closest("#add-sheet, #menu-sheet, #as-sheet");
    let lifted;
    if (sheet) lifted = imp(sheet, "bottom") === KB + "px!" && imp(sheet, "max-height") === room + "px!";
    else {
      const h = el.closest(".vp, #vault-lock-screen"), p = h.querySelector(".vp-panel");
      lifted = parseFloat(h.style.paddingBottom) >= KB && h.style.getPropertyPriority("padding-bottom") === "important"
        && (p && p.contains(el) ? imp(p, "max-height") === room + "px!" : imp(h, "overflow-y") === "auto!");
    }
    const why = () => { const h = sheet || el.closest(".vp, #vault-lock-screen"); const p = h.querySelector(".vp-panel"); return " (focus " + isActive + ", " + (h.getAttribute("style") || "").slice(-160) + " | " + ((p && p.getAttribute("style")) || "") + ")"; };
    ok(isActive && lifted, "#2 sweep: " + label + " stays above the keyboard" + (isActive && lifted ? "" : why()));
    el.blur(); await sleep(120);
    const back = sheet ? imp(sheet, "bottom") === "" : imp(el.closest(".vp, #vault-lock-screen"), "padding-bottom") === "";
    ok(back, "#2 sweep: " + label + " goes back on blur");
    await kbDown(); undo(); await sleep(30);
  };
  E(`openGoalsModal && openGoalsModal()`); await sleep(50);
  await sweep("Goals' name", $("goal-name"));
  await sweep("Goals' target", $("goal-target"));
  await sweep("Goals' deadline", $("goal-deadline"));
  E(`closeGoalsModal && closeGoalsModal()`); await sleep(30);
  await sweep("Add sheet's amount", $("mob-inp-amount"));
  await sweep("Edit transaction's amount", $("popup-amount"));
  await sweep("Import review's amount", $("import-review-amount"));
  await sweep("Add recurring's amount", $("recur-amount"));
  await sweep("Edit recurring's amount", $("rep-amt"));
  await sweep("Currency search", $("currency-search"));
  await sweep("Set password", $("enc-set-pass"));
  await sweep("Confirm password", $("enc-set-confirm"));
  await sweep("Unlock backup's password", $("enc-decrypt-pass"));
  await sweep("The shared prompt", $("vd-p-input"));
  await sweep("Network location's address", $("nas-url"));
  await sweep("Network location's username", $("nas-user"));
  await sweep("Network location's password", $("nas-pass"));
  await sweep("Lock screen's password", $("lock-screen-pass"));
  E(`switchTab("all"); asOpenSheet();`); await sleep(400);
  await sweep("Filters' amount", d.querySelector('#as-f-body input[inputmode="decimal"]') || d.querySelector('#as-f-body input[type="number"]'));
  E(`asDatesPanel(true)`); await sleep(400);
  const choose = [...d.querySelectorAll("#as-dpanel [data-dpick], #as-dpanel button, #as-dpanel [role=option]")].find(b => /Choose dates/.test(b.textContent));
  if (choose) choose.click();
  await sleep(300);
  await sweep("Filters' From date", d.querySelector('#as-dpanel input[data-rf]'));
  await sweep("Filters' To date", d.querySelector('#as-dpanel input[data-rt]'));
  E(`asCloseSheet(false)`); await sleep(400);
  E(`openAIProviderSettings && openAIProviderSettings()`); await sleep(100);
  await sweep("AI provider's key", d.querySelector('input.ai-provider-key-input'));
  // Not in a tray: the page scrolls there and iOS handles it, so nothing is moved
  E(`switchTab("all")`); $("as-q").focus(); await kbUp();
  ok(![...d.querySelectorAll(".vp, #add-sheet, #menu-sheet, #as-sheet, #vault-lock-screen")].some(el => el.getAttribute("style") && /padding-bottom: 336|bottom: 336/.test(el.getAttribute("style"))), "#2 Transactions' search box (in the page) moves no tray");
  $("as-q").blur(); await kbDown();

  // ══ Version ══════════════════════════════════════════════════════════
  ok($("about-version-meta").textContent.trim() === "Version " + $("version-footer").textContent.trim() && /^v8\.(1\.([4-9]|\d\d)|[2-9])|^v9/.test($("version-footer").textContent.trim()), "version v8.1.4 or later, About matches the footer");
  w.close();

  // ══ #3 the installed app (navigator.standalone) ═══════════════════════
  const a = load({ standalone: true }), aw = a.window, ad = aw.document;
  await sleep(1200);
  ok(ad.documentElement.classList.contains("vapp") && aw.eval(`vaultInstalled()`), "#3 the installed app is recognised (navigator.standalone)");
  ok(ad.querySelectorAll("#ios-top-strip").length === 1 && ad.getElementById("ios-top-strip").parentElement === ad.body, "#3 …and the strip is in the page after start-up, once");
  // during the fade it isn't added; after it, it is
  ad.getElementById("ios-top-strip").remove();
  ad.documentElement.classList.add("vboot");
  aw.eval(`iosStripAdd()`);
  ok(!ad.getElementById("ios-top-strip"), "#3 not during the start-up fade (Safari ignores it at opacity 0)");
  aw.eval(`vaultBootReveal()`);
  await sleep(120);
  ok(!ad.getElementById("ios-top-strip") && ad.documentElement.classList.contains("vboot-in"), "#3 …nor while it's fading in");
  await sleep(300);
  ok(!!ad.getElementById("ios-top-strip"), "#3 …added once the fade has finished");
  ok(ad.getElementById("ios-top-strip").getAttribute("aria-hidden") === "true" && ad.getElementById("ios-top-strip").textContent === "", "#3 it's empty and hidden from screen readers");
  // it stays put
  aw.dispatchEvent(new aw.Event("scroll")); await sleep(50);
  ok(!!ad.getElementById("ios-top-strip"), "#3 it stays after scrolling (v8.1.2 took it out)");
  aw.eval(`openMenuSheet && openMenuSheet()`); await sleep(50); aw.eval(`closeSheets && closeSheets()`); await sleep(350);
  ok(ad.querySelectorAll("#ios-top-strip").length === 1, "#3 …and after the Menu opens and closes");
  ad.getElementById("ios-top-strip").remove();
  aw.dispatchEvent(new aw.Event("pageshow"));
  ok(ad.querySelectorAll("#ios-top-strip").length === 1, "#3 pageshow puts it back if it's gone");
  aw.dispatchEvent(new aw.Event("pageshow")); ad.dispatchEvent(new aw.Event("visibilitychange"));
  ok(ad.querySelectorAll("#ios-top-strip").length === 1, "#3 …and never adds a second one");
  aw.innerWidth = 1024; aw.dispatchEvent(new aw.Event("resize")); await sleep(30);
  ok(ad.querySelectorAll("#ios-top-strip").length === 1, "#3 any width (an iPad's app too)");
  aw.close();

  // ══ #3 the installed app found by display-mode, and a browser that says no ═══
  const m = load({ displayMode: true }); await sleep(1200);
  ok(m.window.document.documentElement.classList.contains("vapp") && !!m.window.document.getElementById("ios-top-strip"), "#3 display-mode: standalone also counts as the app");
  m.window.close();
  const b = load({ standalone: false, displayMode: false, width: 1024 }); await sleep(1200);
  ok(!b.window.document.documentElement.classList.contains("vapp") && !stripShown(b.window.document), "#3 standalone false and display-mode not standalone: no strip shown");
  b.window.close();

  ok(!errors.filter(e => !/Not implemented|offline \(test\)/.test(e)).length, "no page errors: " + errors.join(" | "));
  console.log(`v8_1_4: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 400);
