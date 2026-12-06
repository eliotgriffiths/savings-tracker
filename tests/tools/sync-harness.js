// Two-device harness: each device is its own jsdom page with its own localStorage;
// "Drive" is a shared in-memory file. gdReadFile/gdWriteFile are swapped for the fake.
// Built for the sync sweep of 15 Nov 2026. Usage: const { makeDevice, drive, tick } = require("./tools/sync-harness");
// let A = makeDevice("A", BASE), B = makeDevice("B", BASE); await A.sync(); await B.sync(); …
// drive.readFails = true makes the next read fail (finding #2). B.reload() restarts a device with its storage.
// Keep BASE at 8+ transactions: with fewer, the second device's merge loops forever (finding #10).
const { JSDOM, VirtualConsole } = require("jsdom");
const fs = require("fs");
const html = fs.readFileSync(process.env.VAULT || require("path").join(__dirname, "../../index.html"), "utf8");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const drive = { text: null, readFails: false, writes: 0 };
let clock = new Date("2026-11-15T08:00:00+10:00").getTime();
const tick = (ms = 1000) => { clock += ms; return clock; };

function makeDevice(name, storage = {}) {
  const errors = [], toasts = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", e => errors.push(String(e.message || e)));
  const dom = new JSDOM(html, {
    runScripts: "dangerously", pretendToBeVisual: true, url: "https://vaultsavings.app/", virtualConsole: vc,
    beforeParse(w) {
      const RD = w.Date;
      class MD extends RD { constructor(...a) { if (!a.length) super(clock); else super(...a); } static now() { return clock; } }
      MD.UTC = RD.UTC; MD.parse = RD.parse; w.Date = MD;
      w.fetch = () => Promise.reject(new Error("offline (test)"));
      w.confirm = w.alert = w.prompt = () => { throw new Error("native dialog"); };
      w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
      Object.defineProperty(w, "innerWidth", { value: 390, configurable: true, writable: true });
      try { Object.defineProperty(w, "crypto", { value: require("crypto").webcrypto, configurable: true }); } catch (e) {}
      w.localStorage.clear();
      Object.entries(storage).forEach(([k, v]) => w.localStorage.setItem(k, v));
    },
  });
  const w = dom.window;
  const E = s => w.eval(s);
  E(`window.__toasts = []; const __t = toast; toast = function(m, k, d) { window.__toasts.push(m); return __t(m, k, d); };`);
  w.__drive = drive;
  E(`gdLinked = true; gdTokens = { accessToken: "x", refreshToken: "r", expiresAt: 9e15, fileId: "f" };
     gdReadFile = async () => { if (window.__drive.readFails) return null; return window.__drive.text; };
     gdWriteFile = async () => { window.__drive.text = await buildVaultPayload(); window.__drive.writes++; return true; };`);
  const dev = {
    name, w, E, errors,
    toasts: () => w.__toasts,
    sync: async () => { await E("triggerCloudSync()"); await sleep(5); },
    storage: () => { const o = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); o[k] = w.localStorage.getItem(k); } return o; },
    rows: () => E("Object.values(data).flatMap(y => [...y.saved, ...y.removed])"),
    net: () => E("vhAllTx().reduce((s, t) => s + vhSigned(t), 0)"),
    close: () => w.close(),
  };
  dev.reload = () => { const s = dev.storage(); w.close(); return makeDevice(name, s); };
  return dev;
}
// A starting vault both devices share
const BASE = {
  vault_accounts_v1: JSON.stringify([{ id: "ing", name: "ING", color: "#e07a40", currency: "AUD", ts: 1 }, { id: "ub", name: "UBank", color: "#4a8fc0", currency: "AUD", ts: 1 }]),
  savings_data_v4: JSON.stringify({ "2026": { saved: Array.from({ length: 10 }, (_, i) => [`2026-${String(i + 1).padStart(2, "0")}-05`, 100 + i, "t" + i, 1000, null, null, i % 2 ? "ub" : "ing"]), removed: [] } }),
  vault_currency: "AUD",
};
module.exports = { makeDevice, drive, tick, sleep, BASE, clockNow: () => clock };
