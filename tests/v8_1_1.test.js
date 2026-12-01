// v8.1.1: backups (queue-v8.1.1.md #1–#2). Run from the repo root:
//   npm install jsdom && TZ=Australia/Brisbane node tests/v8_1_1.test.js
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
    Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
  },
});
const w = dom.window, d = w.document;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const E = s => w.eval(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const $ = id => d.getElementById(id);
const btns = () => [...$("ss-now-btns").querySelectorAll("button")].map(b => b.textContent.trim());
const open = id => !$(id).classList.contains("hidden");

setTimeout(async () => {
  E(SEED);
  E(`document.getElementById("welcome-modal")?.classList.add("hidden"); triggerCloudSync = () => {};
     window.__toasts = []; toast = (m, k) => { window.__toasts.push([m, k]); };
     window.__asked = 0; showDriveMergeDialog = async () => { window.__asked++; return "merge"; };
     setSaveStatus("warn", "No backup"); render();`);
  await sleep(50);
  ok(/v8\.1\.[1-9]|v8\.[2-9]|v9/.test($("about-version-meta").textContent) && $("about-version-meta").textContent.includes($("version-footer").textContent), "version is v8.1.1 or later, About matches the footer");

  // A backup of the sample, to load back later
  await E(`buildVaultPayload().then(p => { window.__file = typeof p === "string" ? p : JSON.stringify(p); })`);
  const total = E(`vhAllTx().length`);
  ok(total > 0, "the sample has transactions");

  // ══ #1 Backup status ══════════════════════════════════════════════════════
  E(`openSaveStatusLegend()`); await sleep(20);
  ok(JSON.stringify(btns().filter(b => b !== "Done")) === JSON.stringify(["Set up backup"]), "with data: Set up backup, and no Google-only button: " + JSON.stringify(btns()));
  ok(!btns().some(b => /Google Drive/.test(b)), "…no 'Use Google Drive'");
  E(`closeSaveStatusLegend()`); await sleep(800);

  E(`data = {}; reconcileYears && reconcileYears(); render();`);
  ok(E(`vaultIsEmpty()`), "the app is empty now");
  E(`openSaveStatusLegend()`); await sleep(20);
  ok(JSON.stringify(btns().filter(b => b !== "Done")) === JSON.stringify(["Reconnect existing Vault", "Set up new backup"]), "empty: 'Reconnect existing Vault', and 'Set up new backup' for a new user: " + JSON.stringify(btns()));
  ok(!btns().some(b => /Restore from Google Drive/.test(b)), "…not 'Restore from Google Drive'");
  ok($("ss-now-btns").querySelector(".pbtn-primary") && /Reconnect existing Vault/.test($("ss-now-btns").querySelector(".pbtn-primary").textContent), "…Reconnect is the primary button");
  const rb = [...$("ss-now-btns").querySelectorAll("button")].find(b => /Reconnect existing Vault/.test(b.textContent));
  rb.click();
  await sleep(30);
  ok(open("setup-modal") && !open("save-status-legend-popup"), "it opens Save & backup, in place of Backup status");
  ok(E(`document.getElementById("setup-modal")._vpParent && document.getElementById("setup-modal")._vpParent.id`) === "save-status-legend-popup", "Save & backup's ‹ leads back to Backup status (tray parent)");
  ok(/Cloud service/.test($("setup-modal").textContent) && /Network location/.test($("setup-modal").textContent), "…which offers the backup places");
  ok(E(`typeof VP_REOPEN["save-status-legend-popup"]`) === "function", "Backup status can be reopened by ‹");
  E(`vpCloseAll(document.getElementById("setup-modal"))`); await sleep(800);
  E(`openSaveStatusLegend()`); await sleep(20);
  [...$("ss-now-btns").querySelectorAll("button")].find(b => /Set up new backup/.test(b.textContent)).click();
  await sleep(30);
  ok(open("setup-modal") && !open("save-status-legend-popup"), "'Set up new backup' opens Save & backup too");
  E(`vpCloseAll(document.getElementById("setup-modal"))`); await sleep(800);

  // ══ #2 an empty app loads without asking ═══════════════════════════════════
  // Local file › Load file
  E(`window.showOpenFilePicker = async () => [{ getFile: async () => ({ text: async () => window.__file }) }];
     window.__asked = 0; setLocalFileStatus = (m) => { window.__lfs = m; };`);
  await E(`loadFromLocalFile()`);
  await sleep(50);
  ok(E(`window.__asked`) === 0 && E(`vhAllTx().length`) === total && E(`window.__lfs`) === "Loaded", "Load file with an empty app: loaded straight in, no merge question: " + E(`window.__lfs`));
  // with data, it still asks
  E(`window.__asked = 0`);
  await E(`loadFromLocalFile()`);
  await sleep(50);
  ok(E(`window.__asked`) === 1, "Load file with data here: still asks");

  // Network location › Load from server
  E(`data = {}; reconcileYears && reconcileYears(); render();
     nasConfig = { url: "https://nas.example/vault.json", user: "u", pass: "p" };
     readFromNAS = async () => window.__file; setNASStatus = (m) => { window.__nas = m; }; window.__asked = 0;`);
  await E(`loadFromNAS()`);
  await sleep(50);
  ok(E(`window.__asked`) === 0 && E(`vhAllTx().length`) === total, "Load from server with an empty app: loaded straight in, no merge question: " + E(`window.__nas`));
  E(`window.__asked = 0`);
  await E(`loadFromNAS()`);
  await sleep(50);
  ok(E(`window.__asked`) === 1, "Load from server with data here: still asks");

  // Switching backup places: the old place's data, with nothing in the app
  E(`data = {}; reconcileYears && reconcileYears(); render(); window.__asked = 0;`);
  await E(`applyOldBackupMergeChoice({ data: sanitiseData(unwrapPayload(JSON.parse(window.__file)).data), tombstones: [], settings: {} })`);
  ok(E(`window.__asked`) === 0 && E(`vhAllTx().length`) === total, "switching places with an empty app: the old place's data loads without asking");

  ok(!errors.filter(e => !/Not implemented|offline \(test\)/.test(e)).length, "no page errors: " + errors.join(" | "));
  console.log(`v8_1_1: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}, 400);
