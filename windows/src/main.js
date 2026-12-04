"use strict";
const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, nativeTheme, screen, globalShortcut, clipboard, shell, Notification, safeStorage, net, dialog } = require("electron");
const os = require("os");
const path = require("path");
const fs = require("fs");
const LU = require("./shared.js");
const FS = require("./fullscreen.js");
const PI = require("./pageinfo.js");
const MEDIA = require("./media.js");

const APP_NAME = "Cais";
app.setName(APP_NAME);
const PROFILE = process.env.LINKS_UTEIS_PROFILE ? "-" + process.env.LINKS_UTEIS_PROFILE : "";
app.setPath("userData", path.join(app.getPath("appData"), "Cais" + PROFILE));
/* Quem usava o app com o nome antigo (Links Úteis) leva os dados junto na primeira abertura. */
(function migrateOldData() {
  try {
    const oldDir = path.join(app.getPath("appData"), "Links Uteis" + PROFILE);
    const newDir = app.getPath("userData");
    if (fs.existsSync(path.join(newDir, "dados.json")) || !fs.existsSync(path.join(oldDir, "dados.json"))) return;
    fs.mkdirSync(newDir, { recursive: true });
    ["dados.json", "icones.json"].forEach(f => { if (fs.existsSync(path.join(oldDir, f))) fs.copyFileSync(path.join(oldDir, f), path.join(newDir, f)); });
  } catch (e) {}
})();
if (process.platform === "win32") app.setAppUserModelId("com.christian.cais");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

const ASSETS = path.join(__dirname, "..", "assets");
const NOTCH_MARGIN = 14;

let managerWin = null, notchWin = null, tray = null;
let notchOpen = false, quitting = false;
let DATA_FILE = "";
let db = null;

/* ---------------- dados ---------------- */
function defaultSettings() {
  return {
    autoAI: true, notch: true, startWithWindows: false,
    clipEnabled: true, clipMax: 40, focusMin: 25, breakMin: 5,
    geminiKey: "", model: "", sort: "recent", layout: "grid", ghTip: true, hideTrayTip: false,
    notchPos: "top-center", notchDisplay: "primary", notchPill: "m", notchW: 780, notchH: 500,
    accent: "azul", favicons: true,
    syncDir: "", deviceId: "", syncTasks: true, syncClips: true,
    notchEdge: 160, hideFullscreen: true, media: true,
    notchMode: "fixed", notchWhen: "maximized", notchApps: LU.DEFAULT_APPS, notchTheme: "dark", notchShape: "attached",
    notchIdle: "auto", notchOpacity: 100, notchTrigger: "hover", notchDelay: 70
  };
}
function defaults() {
  let seed = {};
  try { seed = require("./seed.json"); } catch (e) {}
  const s = LU.sanitize(seed);
  return Object.assign(s, { tasks: [], clips: [], shelf: [], notes: [], noteWins: {}, del: LU.emptyDel(), settings: defaultSettings() });
}
function normalizeDb(raw) {
  const s = LU.sanitize(raw);
  return Object.assign(s, {
    tasks: Array.isArray(raw.tasks) ? raw.tasks.filter(t => t && t.id && t.text) : [],
    clips: Array.isArray(raw.clips) ? raw.clips.filter(c => c && c.id && typeof c.text === "string") : [],
    shelf: Array.isArray(raw.shelf) ? raw.shelf.filter(f => f && f.id && f.path) : [],
    notes: LU.cleanNotes(raw.notes),
    noteWins: raw.noteWins && typeof raw.noteWins === "object" ? raw.noteWins : {},
    del: LU.normDel(raw.del),
    settings: Object.assign(defaultSettings(), raw.settings || {})
  });
}
/* Itens antigos sem carimbo de alteração recebem a data de criação, para não passarem por cima de mudanças de outros aparelhos. */
function ensureStamps() {
  const t = s => { const v = Date.parse(s || ""); return isFinite(v) ? v : 1; };
  db.categories.forEach(c => { if (!c.u) c.u = 1; });
  db.links.forEach(l => { if (!l.u) l.u = t(l.createdAt); });
  db.tasks.forEach(x => { if (!x.u) x.u = t(x.doneAt || x.createdAt); });
  db.clips.forEach(x => { if (!x.u) x.u = t(x.at); });
  db.notes.forEach(x => { if (!x.u) x.u = t(x.createdAt); });
  if (!db.settings.deviceId) db.settings.deviceId = LU.uid("pc").replace(/[^a-z0-9-]/gi, "");
}
function load() {
  DATA_FILE = path.join(app.getPath("userData"), "dados.json");
  if (!fs.existsSync(DATA_FILE)) { db = defaults(); writeNow(); return; }
  try {
    db = normalizeDb(JSON.parse(fs.readFileSync(DATA_FILE, "utf8")));
  } catch (e) {
    try { fs.renameSync(DATA_FILE, DATA_FILE.replace(/\.json$/, "") + ".com-erro-" + Date.now() + ".json"); } catch (e2) {}
    db = defaults();
    writeNow();
  }
}
let saveTimer = null;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(writeNow, 250); scheduleSyncWrite(); }
function writeNow() {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    const tmp = DATA_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(db, null, 1), "utf8");
    fs.renameSync(tmp, DATA_FILE);
  } catch (e) { console.error("Falha ao salvar", e); }
}
function touch() { db.updatedAt = new Date().toISOString(); save(); broadcast(); ensureIcons(); }

/* ---------------- chave do Gemini ---------------- */
function setKey(key) {
  key = String(key || "").trim();
  if (!key) { db.settings.geminiKey = ""; return; }
  if (safeStorage.isEncryptionAvailable()) db.settings.geminiKey = "enc:" + safeStorage.encryptString(key).toString("base64");
  else db.settings.geminiKey = "raw:" + Buffer.from(key, "utf8").toString("base64");
}
function getKey() {
  const v = db.settings.geminiKey || "";
  try {
    if (v.startsWith("enc:")) return safeStorage.decryptString(Buffer.from(v.slice(4), "base64"));
    if (v.startsWith("raw:")) return Buffer.from(v.slice(4), "base64").toString("utf8");
  } catch (e) {}
  return "";
}
function hasKey() { return !!db.settings.geminiKey; }

/* ---------------- estado público ---------------- */
function publicState() {
  const settings = Object.assign({}, db.settings);
  delete settings.geminiKey;
  delete settings.gh;
  settings.hasKey = hasKey();
  return {
    version: 1, updatedAt: db.updatedAt, categories: db.categories, links: db.links,
    tasks: db.tasks, clips: db.clips, shelf: db.shelf, notes: db.notes, settings,
    pomo: pomoPublic(), platform: process.platform, layout: notchLayout(), sync: syncPublic(), update: updatePublic(), notchStatus: notchStatus()
  };
}
/* ---------------- atualizações (GitHub Releases) ---------------- */
const REPO = "ChristianDonatti/cais";
const RELEASES_URL = "https://github.com/" + REPO + "/releases/latest";
const IS_PORTABLE = !!process.env.PORTABLE_EXECUTABLE_FILE;
const upd = { status: "idle", version: "", error: "" };
let updater = null;
function updatePublic() {
  return { current: app.getVersion(), portable: IS_PORTABLE, packaged: app.isPackaged, status: upd.status, version: upd.version, error: upd.error, page: RELEASES_URL };
}
function newer(a, b) {
  const pa = String(a).replace(/^v/, "").split(".").map(Number), pb = String(b).replace(/^v/, "").split(".").map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) > (pb[i] || 0)) return true; if ((pa[i] || 0) < (pb[i] || 0)) return false; }
  return false;
}
function setUpd(patch) {
  const before = upd.status;
  Object.assign(upd, patch);
  if (upd.status !== before) { refreshTray(); broadcast(); }
  if (patch.status === "ready" && Notification.isSupported()) {
    const n = new Notification({ title: APP_NAME + " " + upd.version + " pronto", body: "Clique para reiniciar e atualizar agora. Se preferir, ele atualiza sozinho quando você sair." });
    n.on("click", installUpdate); n.show();
  }
  if (patch.status === "available" && IS_PORTABLE && Notification.isSupported()) {
    const n = new Notification({ title: "Nova versão do " + APP_NAME + ": " + upd.version, body: "Clique para abrir a página de download." });
    n.on("click", () => shell.openExternal(RELEASES_URL)); n.show();
  }
}
/* Versão portátil não se atualiza sozinha: só confere no GitHub e avisa. */
async function checkPortable(manual) {
  try {
    const res = await net.fetch("https://api.github.com/repos/" + REPO + "/releases/latest", { headers: { "User-Agent": "Cais", Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const j = await res.json();
    const v = String(j.tag_name || "").replace(/^v/, "");
    if (v && newer(v, app.getVersion())) setUpd({ status: "available", version: v, error: "" });
    else setUpd({ status: "latest", version: "", error: "" });
  } catch (e) { if (manual) setUpd({ status: "error", error: "Não consegui falar com o GitHub." }); }
}
function setupUpdates() {
  if (!app.isPackaged || IS_PORTABLE) return;
  try { updater = require("electron-updater").autoUpdater; } catch (e) { updater = null; return; }
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.on("checking-for-update", () => setUpd({ status: "checking", error: "" }));
  updater.on("update-available", i => setUpd({ status: "downloading", version: i.version }));
  updater.on("update-not-available", () => setUpd({ status: "latest", version: "" }));
  updater.on("update-downloaded", i => setUpd({ status: "ready", version: i.version }));
  updater.on("error", e => setUpd({ status: upd.status === "ready" ? "ready" : "error", error: "Não consegui baixar a atualização." }));
}
function checkUpdates(manual) {
  if (!app.isPackaged) { if (manual) setUpd({ status: "error", error: "Atualizações só funcionam no app instalado." }); return; }
  if (IS_PORTABLE) return checkPortable(manual);
  if (!updater || upd.status === "ready" || upd.status === "downloading") return;
  updater.checkForUpdates().catch(() => { if (manual) setUpd({ status: "error", error: "Não consegui falar com o GitHub." }); });
}
function installUpdate() {
  if (IS_PORTABLE) return shell.openExternal(RELEASES_URL);
  if (!updater || upd.status !== "ready") return;
  quitting = true;
  setImmediate(() => updater.quitAndInstall(true, true));
}

function broadcast() {
  const s = publicState();
  for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send("state", s);
}

/* ---------------- IA (Gemini) ---------------- */
async function geminiText(prompt) {
  const key = getKey();
  if (!key) throw { code: "no_key" };
  const models = [db.settings.model, "gemini-flash-latest", "gemini-3.5-flash", "gemini-2.5-flash"].filter((m, i, a) => m && a.indexOf(m) === i);
  let lastErr = { code: "model" };
  for (const m of models) {
    let res;
    try {
      res = await net.fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(m) + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: "application/json" } })
      });
    } catch (e) { throw { code: "network" }; }
    if (res.status === 404) { lastErr = { code: "model" }; continue; }
    let body = {};
    try { body = await res.json(); } catch (e) {}
    if (!res.ok) {
      const msg = (body.error && body.error.message) || "";
      if ((res.status === 400 && /api key/i.test(msg)) || res.status === 401 || res.status === 403) throw { code: "bad_key" };
      if (res.status === 429) throw { code: "rate_limited" };
      throw { code: "api", message: msg.slice(0, 200) };
    }
    if (db.settings.model !== m) { db.settings.model = m; save(); }
    const parts = (body.candidates && body.candidates[0] && body.candidates[0].content && body.candidates[0].content.parts) || [];
    return parts.map(p => p.text || "").join("");
  }
  throw lastErr;
}
async function enrichItems(items) {
  const todo = items.filter(it => it && it.url && !it.page);
  let i = 0;
  const worker = async () => { while (i < todo.length) { const it = todo[i++]; try { it.page = await PI.fetchPageInfo(it.url); } catch (e) {} } };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return items;
}
async function aiClassify(items) {
  await enrichItems(items);
  const out = [];
  for (let i = 0; i < items.length; i += 25) {
    const chunk = items.slice(i, i + 25);
    const text = await geminiText(LU.aiPrompt(db, chunk));
    const parsed = LU.extractJSON(text);
    const arr = parsed && Array.isArray(parsed.items) ? parsed.items : [];
    arr.forEach(r => { const k = Number(r.i); if (k >= 0 && k < chunk.length) out[i + k] = r; });
  }
  if (!out.some(Boolean)) throw { code: "empty" };
  return out;
}
function errCode(e) { return { ok: false, code: (e && e.code) || "api", message: (e && e.message) || "" }; }

/* ---------------- links rápidos (notch) ---------------- */
function addLinkQuick(url) {
  const n = LU.normUrl(url);
  if (!n) return { ok: false, code: "invalid" };
  const dup = LU.findDuplicate(db, n);
  if (dup) return { ok: false, code: "dup", title: dup.title || LU.hostOf(dup.url) };
  const link = {
    id: LU.uid("l"), url: n, title: LU.guessTitle(n) || LU.hostOf(n), description: "", categoryId: "", tags: [],
    favorite: false, createdAt: new Date().toISOString(), repo: LU.parseRepo(n), language: "", version: "", u: Date.now()
  };
  db.links.unshift(link);
  touch();
  fillFromPage(link.id).then(() => {
    if (db.settings.autoAI && hasKey()) return organizeIds([link.id]);
  }).catch(() => {});
  return { ok: true, id: link.id, title: link.title };
}

/* ---------------- sincronização (pasta do Google Drive) ----------------
   Cada PC grava só o próprio arquivo (dev-<id>.json). A página no celular cria arquivos cel-<id>-<hora>.json.
   Todos leem os arquivos dos outros e juntam as mudanças, item por item. */
const SYNC_FOLDER = "Links Uteis Sync";
let syncSeen = {}, syncWriteT = null, syncBusy = false;
const syncInfo = { last: 0, error: "", devices: {} };
function detectDriveRoots() {
  const out = [];
  const tryDir = p => { try { if (fs.statSync(p).isDirectory() && out.indexOf(p) < 0) out.push(p); } catch (e) {} };
  if (process.platform === "win32") {
    for (const L of "DEFGHIJKLMNOPQRSTUVWXYZ") { tryDir(L + ":\\Meu Drive"); tryDir(L + ":\\My Drive"); }
  }
  const home = os.homedir();
  ["Google Drive/Meu Drive", "Google Drive/My Drive", "Meu Drive", "My Drive", "Google Drive"].forEach(n => tryDir(path.join(home, n)));
  return out;
}
function setSyncDir(dir) {
  try { fs.mkdirSync(dir, { recursive: true }); } catch (e) { return { ok: false, code: "mkdir", message: e.message }; }
  db.settings.syncDir = dir;
  syncSeen = {}; syncInfo.error = "";
  save();
  syncNow();
  return { ok: true, dir };
}
function syncPublic() {
  const devs = Object.keys(syncInfo.devices).map(k => syncInfo.devices[k]).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
  const mode = ghOn() ? "github" : db.settings.syncDir ? "folder" : "";
  return { on: !!mode, mode, user: (db.settings.gh && db.settings.gh.user) || "", dir: db.settings.syncDir || "", last: syncInfo.last, error: syncInfo.error, devices: devs, me: os.hostname(),
    login: { stage: ghLogin.stage, code: ghLogin.code, uri: ghLogin.uri, error: ghLogin.error, user: ghLogin.user } };
}
function syncSkip() {
  const s = [];
  if (!db.settings.syncTasks) s.push("tasks");
  if (!db.settings.syncClips) s.push("clips");
  return s;
}
function localSyncState() {
  return {
    categories: db.categories, links: db.links,
    tasks: db.settings.syncTasks ? db.tasks : [], clips: db.settings.syncClips ? db.clips : [],
    notes: db.notes, del: db.del
  };
}
function ownSyncFile() { return path.join(db.settings.syncDir, "dev-" + db.settings.deviceId + ".json"); }
function scheduleSyncWrite() {
  if (!db) return;
  if (ghOn()) {
    // No GitHub, grava no máximo a cada 20 s para não passar dos limites da API.
    clearTimeout(syncWriteT);
    syncWriteT = setTimeout(ghWrite, Math.max(4000, 20000 - (Date.now() - ghLastWriteAt)));
    return;
  }
  if (!db.settings.syncDir) return;
  clearTimeout(syncWriteT);
  syncWriteT = setTimeout(syncWrite, 2500);
}
function syncWrite() {
  if (!db.settings.syncDir) return;
  try {
    const doc = LU.syncDoc(Object.assign({}, localSyncState(), { del: LU.gcDel(db.del, 90) }), { id: db.settings.deviceId, name: os.hostname(), kind: "pc" });
    fs.writeFileSync(ownSyncFile(), JSON.stringify(doc), "utf8");
    syncInfo.last = Date.now();
    if (syncInfo.error) { syncInfo.error = ""; broadcast(); }
  } catch (e) {
    syncInfo.error = "Não consegui gravar na pasta de sincronização. Confira se o Google Drive está aberto.";
    broadcast();
  }
}
function syncRead() {
  const dir = db.settings.syncDir;
  if (!dir || syncBusy) return false;
  syncBusy = true;
  let changed = false;
  try {
    if (!fs.existsSync(dir)) { syncInfo.error = "A pasta de sincronização não foi encontrada. Confira se o Google Drive está aberto."; return false; }
    const own = path.basename(ownSyncFile());
    const files = fs.readdirSync(dir).filter(n => /^(dev|cel)-.+\.json$/.test(n) && n !== own);
    const celGroups = {};
    for (const name of files) {
      const full = path.join(dir, name);
      let st; try { st = fs.statSync(full); } catch (e) { continue; }
      const m = /^cel-(.+)-(\d+)\.json$/.exec(name);
      if (m) (celGroups[m[1]] = celGroups[m[1]] || []).push({ name, full, mtime: st.mtimeMs, ts: Number(m[2]) });
      if (syncSeen[name] === st.mtimeMs) continue;
      let doc = null;
      try { doc = LU.parseSyncDoc(fs.readFileSync(full, "utf8")); } catch (e) { doc = null; }
      if (!doc) continue;
      syncSeen[name] = st.mtimeMs;
      if (applyDoc(doc)) changed = true;
    }
    // Limpeza: de cada celular, fica só o arquivo mais novo (os antigos já foram juntados).
    const now = Date.now();
    Object.keys(celGroups).forEach(g => {
      const list = celGroups[g].sort((a, b) => b.ts - a.ts);
      list.forEach((f, i) => {
        const old = now - f.mtime;
        if ((i > 0 && old > 10 * 60000) || old > 45 * 864e5) { try { fs.unlinkSync(f.full); delete syncSeen[f.name]; } catch (e) {} }
      });
    });
    syncInfo.last = now;
    syncInfo.error = "";
  } catch (e) {
    syncInfo.error = "Erro ao ler a pasta de sincronização: " + (e.code || e.message);
  } finally { syncBusy = false; }
  finishMerge(changed);
  return changed;
}
/* Junta o arquivo de outro aparelho com os dados daqui. */
function applyDoc(doc) {
  if (doc.device && doc.device.id && doc.device.id !== "inicial") syncInfo.devices[doc.device.id] = { name: doc.device.name || "Aparelho", kind: doc.device.kind || "pc", savedAt: doc.savedAt };
  const res = LU.mergeSync(Object.assign({}, localSyncState(), { tasks: db.tasks, clips: db.clips }), doc, { skip: syncSkip() });
  if (!res.changed) return false;
  db.categories = res.state.categories; db.links = res.state.links;
  if (db.settings.syncTasks) db.tasks = res.state.tasks;
  if (db.settings.syncClips) db.clips = res.state.clips;
  db.notes = res.state.notes;
  db.del = res.state.del;
  return true;
}
function finishMerge(changed) {
  if (!changed) return;
  trimClips();
  db.updatedAt = new Date().toISOString();
  save(); broadcast(); ensureIcons();
  syncNoteWindows();
  processPendingAI();
}
function ownDoc() {
  return LU.syncDoc(Object.assign({}, localSyncState(), { del: LU.gcDel(db.del, 90) }), { id: db.settings.deviceId, name: os.hostname(), kind: "pc" });
}
async function syncNow() {
  if (ghOn()) {
    await ghRead(true);
    await ghWrite();
    broadcast();
    return { ok: !syncInfo.error, error: syncInfo.error };
  }
  if (!db.settings.syncDir) return { ok: false, code: "off" };
  syncRead();
  syncWrite();
  broadcast();
  return { ok: !syncInfo.error, error: syncInfo.error };
}

/* ---------------- sincronização pelo GitHub ---------------- */
const GH = require("./ghsync");
const GH_CLIENT_ID = process.env.CAIS_GH_CLIENT_ID || "Ov23liEcJ74nNPbVmgJo";
const gh = GH.create((u, o) => net.fetch(u, o));
let ghEtag = "", ghSeen = {}, ghBusy = false, ghLastSent = "", ghLastWriteAt = 0, ghPendingToken = "";
const ghLogin = { stage: "idle", code: "", uri: "", error: "", user: "" };
function encStr(s) {
  if (!s) return "";
  if (safeStorage.isEncryptionAvailable()) return "enc:" + safeStorage.encryptString(s).toString("base64");
  return "raw:" + Buffer.from(s, "utf8").toString("base64");
}
function decStr(v) {
  try {
    if (String(v).startsWith("enc:")) return safeStorage.decryptString(Buffer.from(v.slice(4), "base64"));
    if (String(v).startsWith("raw:")) return Buffer.from(v.slice(4), "base64").toString("utf8");
  } catch (e) {}
  return "";
}
function ghOn() { return !!(db && db.settings.gh && db.settings.gh.gistId); }
function ghCreds() { const g = db.settings.gh || {}; return { token: decStr(g.token), key: decStr(g.key), gistId: g.gistId, user: g.user || "" }; }
function ownGhFile() { return "dev-" + db.settings.deviceId + ".cais"; }
function ghErrText(e) {
  if (e && (e.status === 401 || e.status === 403)) return "O GitHub recusou o acesso. Desconecte e conecte de novo.";
  if (e && e.status === 404) return "A sincronização não existe mais no GitHub. Desconecte e conecte de novo.";
  return "Sem conexão com o GitHub agora. Tento de novo sozinho.";
}
function setGh(c) {
  db.settings.gh = { gistId: c.gistId, user: c.user || "", token: encStr(c.token), key: encStr(c.key) };
  db.settings.syncDir = "";
  ghEtag = ""; ghSeen = {}; ghLastSent = ""; syncInfo.error = ""; syncInfo.devices = {};
  Object.assign(ghLogin, { stage: "idle", code: "", uri: "", error: "" });
  save(); broadcast();
  syncNow();
}
async function ghRead(force) {
  if (!ghOn() || ghBusy) return false;
  ghBusy = true;
  let changed = false;
  try {
    const c = ghCreds();
    const r = await gh.readAll(c.token, c.gistId, force ? "" : ghEtag);
    if (!r.notModified) {
      ghEtag = r.etag || "";
      const own = ownGhFile();
      for (const name of Object.keys(r.files)) {
        if (name === own || ghSeen[name] === r.files[name]) continue;
        ghSeen[name] = r.files[name];
        let doc = null;
        try { doc = LU.parseSyncDoc(GH.decrypt(c.key, r.files[name])); } catch (e) { doc = null; }
        if (doc && applyDoc(doc)) changed = true;
      }
    }
    syncInfo.last = Date.now();
    if (syncInfo.error) { syncInfo.error = ""; broadcast(); }
  } catch (e) {
    syncInfo.error = ghErrText(e); broadcast();
  } finally { ghBusy = false; }
  finishMerge(changed);
  return changed;
}
async function ghWrite() {
  if (!ghOn()) return;
  const doc = ownDoc();
  const cmp = JSON.stringify(Object.assign({}, doc, { savedAt: "" }));
  if (cmp === ghLastSent) return;
  const c = ghCreds();
  try {
    await gh.writeFile(c.token, c.gistId, ownGhFile(), GH.encrypt(c.key, JSON.stringify(doc)));
    ghLastSent = cmp; ghLastWriteAt = Date.now();
    syncInfo.last = Date.now();
    if (syncInfo.error) { syncInfo.error = ""; broadcast(); }
  } catch (e) {
    syncInfo.error = ghErrText(e); broadcast();
    scheduleSyncWrite();
  }
}
async function ghStartLogin() {
  if (!/^Ov|^Iv/.test(GH_CLIENT_ID)) { Object.assign(ghLogin, { stage: "error", error: "O login pelo GitHub ainda não foi configurado neste app." }); broadcast(); return; }
  Object.assign(ghLogin, { stage: "working", code: "", uri: "", error: "" }); broadcast();
  let d;
  try { d = await gh.deviceStart(GH_CLIENT_ID); }
  catch (e) { Object.assign(ghLogin, { stage: "error", error: "Não consegui falar com o GitHub. Confira a internet." }); broadcast(); return; }
  Object.assign(ghLogin, { stage: "code", code: d.user_code, uri: d.verification_uri });
  broadcast();
  shell.openExternal(d.verification_uri);
  let wait = (d.interval || 5) * 1000;
  const until = Date.now() + (d.expires_in || 900) * 1000;
  const myCode = d.user_code;
  while (Date.now() < until && ghLogin.code === myCode && ghLogin.stage === "code") {
    await new Promise(r => setTimeout(r, wait));
    if (ghLogin.code !== myCode || ghLogin.stage !== "code") return;
    let r;
    try { r = await gh.devicePoll(GH_CLIENT_ID, d.device_code); } catch (e) { continue; }
    if (r.token) return ghAfterLogin(r.token);
    if (r.error === "slow_down") wait += 5000;
    else if (r.error === "access_denied") { Object.assign(ghLogin, { stage: "error", code: "", error: "O acesso foi negado no GitHub." }); broadcast(); return; }
    else if (r.error !== "authorization_pending") break;
  }
  if (ghLogin.code === myCode) { Object.assign(ghLogin, { stage: "error", code: "", error: "O código expirou. Tente de novo." }); broadcast(); }
}
async function ghAfterLogin(token) {
  Object.assign(ghLogin, { stage: "working", code: "", uri: "" }); broadcast();
  try {
    const u = await gh.user(token);
    const existing = await gh.findGist(token);
    if (existing) {
      ghPendingToken = token;
      Object.assign(ghLogin, { stage: "exists", user: u.login || "" }); broadcast();
      return;
    }
    const key = GH.newKey();
    const gistId = await gh.createGist(token, key);
    setGh({ token, key, gistId, user: u.login || "" });
  } catch (e) {
    Object.assign(ghLogin, { stage: "error", error: "Não consegui criar a sincronização no GitHub." }); broadcast();
  }
}
/* Já havia uma sincronização nessa conta, mas a chave está em outro aparelho: apaga e começa de novo. */
async function ghRecreate() {
  const token = ghPendingToken;
  if (!token) return { ok: false };
  Object.assign(ghLogin, { stage: "working" }); broadcast();
  try {
    const old = await gh.findGist(token);
    if (old) await gh.deleteGist(token, old);
    const key = GH.newKey();
    const gistId = await gh.createGist(token, key);
    const u = await gh.user(token);
    ghPendingToken = "";
    setGh({ token, key, gistId, user: u.login || "" });
    return { ok: true };
  } catch (e) {
    Object.assign(ghLogin, { stage: "error", error: "Não consegui recriar a sincronização." }); broadcast();
    return { ok: false };
  }
}
async function ghUsePairCode(code) {
  const p = GH.parsePairCode(code);
  if (!p) return { ok: false, error: "Esse código não é do Cais. Copie de novo no outro aparelho." };
  try {
    if (!(await gh.checkKey(p.token, p.gistId, p.key))) throw new Error("chave");
  } catch (e) {
    return { ok: false, error: e.status === 401 ? "Esse código não vale mais. Gere outro no aparelho já conectado." : "Não consegui conectar com esse código." };
  }
  ghPendingToken = "";
  setGh(p);
  return { ok: true };
}
async function ghPairInfo() {
  if (!ghOn()) return { ok: false };
  const c = ghCreds();
  const code = GH.makePairCode(c);
  let qr = "";
  try { qr = await require("qrcode").toDataURL(code, { margin: 1, width: 280, errorCorrectionLevel: "M" }); } catch (e) {}
  return { ok: true, code, qr };
}
function ghOff() {
  delete db.settings.gh;
  ghEtag = ""; ghSeen = {}; ghLastSent = ""; ghPendingToken = "";
  syncInfo.error = ""; syncInfo.devices = {};
  Object.assign(ghLogin, { stage: "idle", code: "", uri: "", error: "", user: "" });
  save(); broadcast();
}

/* ---------------- ícones dos sites ---------------- */
let icons = {}, ICON_FILE = "", iconQueue = [], iconBusy = 0, iconTried = {};
function loadIcons() {
  ICON_FILE = path.join(app.getPath("userData"), "icones.json");
  try { icons = JSON.parse(fs.readFileSync(ICON_FILE, "utf8")) || {}; } catch (e) { icons = {}; }
}
let iconSaveT = null;
function saveIcons() {
  clearTimeout(iconSaveT);
  iconSaveT = setTimeout(() => { try { fs.writeFileSync(ICON_FILE, JSON.stringify(icons)); } catch (e) {} }, 500);
}
let iconBroadcastT = null;
function broadcastIcons() {
  clearTimeout(iconBroadcastT);
  iconBroadcastT = setTimeout(() => { for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send("icons", icons); }, 150);
}
async function fetchImage(url) {
  try {
    const res = await net.fetch(url, { redirect: "follow" });
    if (!res.ok) return "";
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 80) return "";
    let img = nativeImage.createFromBuffer(buf);
    if (img.isEmpty()) return "";
    const sz = img.getSize();
    if (sz.width < 16) return "";
    if (sz.width > 64) img = img.resize({ width: 64, height: 64, quality: "best" });
    return img.toDataURL();
  } catch (e) { return ""; }
}
async function fetchIcon(key) {
  if (key.startsWith("gh:")) return fetchImage("https://github.com/" + encodeURIComponent(key.slice(3)) + ".png?size=64");
  const g = await fetchImage("https://www.google.com/s2/favicons?domain=" + encodeURIComponent(key) + "&sz=64");
  if (g) return g;
  return fetchImage("https://icons.duckduckgo.com/ip3/" + encodeURIComponent(key) + ".ico");
}
function pumpIcons() {
  while (iconBusy < 4 && iconQueue.length) {
    const key = iconQueue.shift();
    iconBusy++;
    fetchIcon(key).then(data => {
      icons[key] = data || "";
      saveIcons(); broadcastIcons();
    }).finally(() => { iconBusy--; pumpIcons(); });
  }
}
function ensureIcons() {
  if (!db || !db.settings.favicons) return;
  db.links.forEach(l => {
    const k = LU.iconKey(l);
    if (!k || k in icons || iconTried[k]) return;
    iconTried[k] = true;
    iconQueue.push(k);
  });
  pumpIcons();
}

/* Preenche nome e descrição com o que a página diz (sem passar por cima do que você escreveu). */
function shortTitle(t, site) {
  t = String(t || "").trim();
  const parts = t.split(/\s+[|–—·•]\s+|\s+-\s+/).map(x => x.trim()).filter(Boolean);
  if (site && parts.some(p => p.toLowerCase() === site.toLowerCase())) return site;
  let first = parts[0] || t;
  if (first.length > 60 && first.indexOf(": ") > 0) first = first.split(": ")[0];
  return first.slice(0, 80);
}
async function fillFromPage(id) {
  const l0 = db.links.find(x => x.id === id);
  if (!l0) return null;
  const info = await PI.fetchPageInfo(l0.url);
  const l = db.links.find(x => x.id === id);
  if (!l || !info) return info;
  let changed = false;
  const guess = LU.guessTitle(l.url);
  if (info.title && (!l.title || l.title === guess || l.title === LU.hostOf(l.url))) { l.title = l.repo ? info.title : shortTitle(info.title, info.site); changed = true; }
  if (info.description && !l.description) { l.description = info.description.slice(0, 200); changed = true; }
  if (l.repo && info.language && !l.language) { l.language = info.language; changed = true; }
  if (changed) { l.u = Date.now(); touch(); }
  return info;
}
async function organizeIds(ids) {
  const links = ids.map(id => db.links.find(x => x.id === id)).filter(Boolean);
  if (!links.length) return 0;
  const arr = await aiClassify(links.map(l => ({ url: l.url, title: l.title, description: l.description })));
  let n = 0;
  arr.forEach((r, i) => {
    const cur = db.links.find(x => x.id === links[i].id);
    if (cur && r && LU.applyAIToLink(db, cur, r)) { cur.ai = ""; cur.u = Date.now(); n++; }
  });
  db.categories.forEach(c => { if (!c.u) c.u = Date.now(); });
  if (n) touch();
  return n;
}
/* Links salvos no celular chegam marcados como "pendentes": o PC lê o site e organiza com a IA. */
let pendingBusy = false;
async function processPendingAI() {
  if (pendingBusy) return;
  const ids = db.links.filter(l => l.ai === "pending").map(l => l.id).slice(0, 15);
  if (!ids.length) return;
  pendingBusy = true;
  try {
    for (const id of ids) await fillFromPage(id);
    if (db.settings.autoAI && hasKey()) await organizeIds(ids);
  } catch (e) {} finally { pendingBusy = false; }
}

/* ---------------- notas adesivas ---------------- */
const noteWins = new Map();
function noteById(id) { return db.notes.find(n => n.id === id) || null; }
function noteBoundsValid(b) {
  if (!b || !isFinite(b.x) || !isFinite(b.y)) return false;
  return screen.getAllDisplays().some(d => b.x + 40 > d.workArea.x && b.x < d.workArea.x + d.workArea.width - 40 && b.y >= d.workArea.y - 10 && b.y < d.workArea.y + d.workArea.height - 40);
}
function openNoteWin(id, focus) {
  const note = noteById(id);
  if (!note) return;
  if (noteWins.has(id)) { const w = noteWins.get(id); if (!w.isDestroyed()) { w.show(); if (focus) w.focus(); return; } }
  const st = db.noteWins[id] || {};
  const wa = screen.getPrimaryDisplay().workArea;
  const off = (noteWins.size % 6) * 28;
  const b = noteBoundsValid(st) ? st : { x: wa.x + wa.width - 330 - off, y: wa.y + 90 + off, w: 290, h: 270 };
  const col = LU.NOTE_COLORS[note.color] || LU.NOTE_COLORS.amarelo;
  const w = new BrowserWindow({
    x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.w || 290), height: Math.round(b.h || 270),
    minWidth: 190, minHeight: 150, frame: false, resizable: true, skipTaskbar: true, show: false,
    alwaysOnTop: !!st.top, backgroundColor: col.bg, title: "Nota", icon: path.join(ASSETS, "icon.png"), webPreferences: webPrefs()
  });
  guardNavigation(w);
  w.loadFile(path.join(__dirname, "note", "index.html"), { query: { id } });
  w.once("ready-to-show", () => { if (focus) w.show(); else w.showInactive(); });
  let bt = null;
  const keep = () => { clearTimeout(bt); bt = setTimeout(() => { if (w.isDestroyed()) return; const r = w.getBounds(); db.noteWins[id] = { x: r.x, y: r.y, w: r.width, h: r.height, open: true, top: w.isAlwaysOnTop() }; save(); }, 400); };
  w.on("moved", keep); w.on("resized", keep);
  w.on("closed", () => {
    noteWins.delete(id);
    if (!quitting && db.noteWins[id]) { db.noteWins[id].open = false; save(); }
  });
  noteWins.set(id, w);
  db.noteWins[id] = Object.assign({}, st, { open: true });
  save();
}
function syncNoteWindows() {
  for (const [id, w] of noteWins) {
    const n = noteById(id);
    if (!n) { if (!w.isDestroyed()) w.close(); delete db.noteWins[id]; continue; }
    const col = LU.NOTE_COLORS[n.color] || LU.NOTE_COLORS.amarelo;
    if (!w.isDestroyed()) w.setBackgroundColor(col.bg);
  }
}
function newNote(text, color, float) {
  const now = Date.now();
  const n = { id: LU.uid("n"), text: String(text || ""), color: LU.NOTE_COLORS[color] ? color : "amarelo", createdAt: new Date(now).toISOString(), u: now };
  db.notes.unshift(n);
  save(); broadcast();
  if (float) openNoteWin(n.id, true);
  return n;
}

/* ---------------- área de transferência ---------------- */
let lastClip = null;
function pollClipboard() {
  let t = "";
  try { t = clipboard.readText(); } catch (e) { return; }
  if (lastClip === null) { lastClip = t; return; }
  if (!t || t === lastClip) return;
  lastClip = t;
  if (!db.settings.clipEnabled) return;
  if (!t.trim() || t.length > 20000) return;
  const now = Date.now();
  db.clips.filter(c => c.text === t).forEach(c => { db.del.clips[c.id] = now; });
  db.clips = db.clips.filter(c => c.text !== t);
  db.clips.unshift({ id: LU.uid("k"), text: t, at: new Date(now).toISOString(), url: LU.strictUrl(t) || "", u: now });
  const max = Math.max(5, Math.min(200, Number(db.settings.clipMax) || 40));
  trimClips(max);
  save(); broadcast();
  if (LU.strictUrl(t)) sendNotch("notch:clip-link", { url: LU.strictUrl(t) });
}

function trimClips(max) {
  max = max || Math.max(5, Math.min(200, Number(db.settings.clipMax) || 40));
  let count = 0;
  const now = Date.now();
  db.clips.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  db.clips = db.clips.filter(c => { const keep = c.pinned || (++count <= max); if (!keep) db.del.clips[c.id] = now; return keep; });
}

/* ---------------- prateleira ---------------- */
async function shelfAdd(paths) {
  let added = 0;
  for (const p of paths || []) {
    if (!p || db.shelf.some(f => f.path === p)) continue;
    let st;
    try { st = fs.statSync(p); } catch (e) { continue; }
    let icon = "";
    try { icon = (await app.getFileIcon(p, { size: "normal" })).toDataURL(); } catch (e) {}
    db.shelf.unshift({ id: LU.uid("f"), path: p, name: path.basename(p) || p, dir: st.isDirectory(), size: st.isDirectory() ? 0 : st.size, icon, at: new Date().toISOString() });
    added++;
  }
  db.shelf = db.shelf.slice(0, 40);
  if (added) { save(); broadcast(); }
  return { ok: true, added };
}
function shelfCheck() {
  let changed = false;
  db.shelf.forEach(f => { const gone = !fs.existsSync(f.path); if (!!f.missing !== gone) { f.missing = gone; changed = true; } });
  if (changed) { save(); broadcast(); }
}

/* ---------------- tarefas e pomodoro ---------------- */
function notify(title, body, onClick) {
  try {
    if (!Notification.isSupported()) return;
    const n = new Notification({ title, body, icon: path.join(ASSETS, "icon.png") });
    if (onClick) n.on("click", onClick);
    n.show();
  } catch (e) {}
}
function checkTasks() {
  const now = Date.now();
  let changed = false;
  db.tasks.forEach(t => {
    if (!t.done && t.due && !t.notified && new Date(t.due).getTime() <= now) {
      t.notified = true; changed = true;
      notify("Lembrete de tarefa", t.text, () => openNotch("tasks", true));
      sendNotch("notch:alert", { kind: "task", text: t.text });
    }
  });
  if (changed) { save(); broadcast(); }
}
const pomo = { mode: "focus", running: false, endsAt: 0, remaining: 25 * 60000, cycles: 0 };
function dur(mode) { return (mode === "break" ? Number(db.settings.breakMin) || 5 : Number(db.settings.focusMin) || 25) * 60000; }
function pomoPublic() { return Object.assign({}, pomo, { now: Date.now() }); }
function pomoAction(a) {
  if (a === "start" && !pomo.running) { pomo.endsAt = Date.now() + pomo.remaining; pomo.running = true; }
  else if (a === "pause" && pomo.running) { pomo.remaining = Math.max(0, pomo.endsAt - Date.now()); pomo.running = false; }
  else if (a === "reset") { pomo.running = false; pomo.remaining = dur(pomo.mode); }
  else if (a === "focus" || a === "break") { pomo.mode = a; pomo.running = false; pomo.remaining = dur(a); }
  else if (a === "skip") { pomo.mode = pomo.mode === "focus" ? "break" : "focus"; pomo.running = false; pomo.remaining = dur(pomo.mode); }
  broadcast();
}
function pomoTick() {
  if (!pomo.running || Date.now() < pomo.endsAt) return;
  const was = pomo.mode;
  if (was === "focus") pomo.cycles++;
  pomo.mode = was === "focus" ? "break" : "focus";
  pomo.running = false;
  pomo.remaining = dur(pomo.mode);
  if (was === "focus") notify("Hora da pausa", "Você completou " + pomo.cycles + (pomo.cycles === 1 ? " ciclo" : " ciclos") + " de foco. Pausa de " + (Number(db.settings.breakMin) || 5) + " min.", () => openNotch("focus", true));
  else notify("Pausa encerrada", "Pronto para mais " + (Number(db.settings.focusMin) || 25) + " min de foco?", () => openNotch("focus", true));
  sendNotch("notch:alert", { kind: "pomo", mode: pomo.mode });
  broadcast();
}

/* ---------------- janelas ---------------- */
function webPrefs() {
  return { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: false, spellcheck: false };
}
function guardNavigation(win) {
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file:")) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
}
function createManager(show) {
  managerWin = new BrowserWindow({
    width: 1240, height: 820, minWidth: 860, minHeight: 560, show: false, title: APP_NAME,
    icon: path.join(ASSETS, "icon.png"), autoHideMenuBar: true, backgroundColor: themeColors().bg,
    titleBarStyle: "hidden", titleBarOverlay: themeColors().overlay, webPreferences: webPrefs()
  });
  managerWin.setMenu(null);
  guardNavigation(managerWin);
  managerWin.loadFile(path.join(__dirname, "manager", "index.html"));
  managerWin.once("ready-to-show", () => { if (show) managerWin.show(); });
  managerWin.on("focus", () => { if (ghOn()) ghRead(); else if (db.settings.syncDir) syncRead(); });
  managerWin.on("close", e => {
    if (quitting) return;
    e.preventDefault();
    managerWin.hide();
    if (!db.settings.hideTrayTip) {
      db.settings.hideTrayTip = true; save();
      notify(APP_NAME + " continua aberto", "O notch e a bandeja seguem funcionando. Para fechar de vez, use Sair no ícone da bandeja.");
    }
  });
}
function themeColors() {
  const dark = nativeTheme.shouldUseDarkColors;
  return dark ? { bg: "#0f1217", overlay: { color: "#0f1217", symbolColor: "#e7eaf0", height: 40 } }
              : { bg: "#eceef2", overlay: { color: "#eceef2", symbolColor: "#151922", height: 40 } };
}
function showManager(nav) {
  if (!managerWin || managerWin.isDestroyed()) createManager(true);
  if (managerWin.isMinimized()) managerWin.restore();
  managerWin.show();
  managerWin.focus();
  if (nav) managerWin.webContents.send("navigate", nav);
}
function notchDisplay() {
  const id = String(db.settings.notchDisplay || "primary");
  return screen.getAllDisplays().find(d => String(d.id) === id) || screen.getPrimaryDisplay();
}
function clamp(v, a, b) { v = Number(v); if (!isFinite(v)) v = a; return Math.max(a, Math.min(b, Math.round(v))); }
const FLOAT_GAP = 8;
let compact = false, fgCond = false, appbarRect = null;
function pick(v, list, def) { return list.some(x => x[0] === v) ? v : def; }
function notchLayout() {
  const d = notchDisplay();
  const pos = LU.POSITIONS.some(p => p[0] === db.settings.notchPos) ? db.settings.notchPos : "top-center";
  const pill = LU.PILLS[db.settings.notchPill] || LU.PILLS.m;
  const vertical = pos.startsWith("middle");
  const open = {
    w: clamp(db.settings.notchW, 560, Math.min(1400, d.workArea.width - 2 * NOTCH_MARGIN)),
    h: clamp(db.settings.notchH, 360, Math.min(900, d.workArea.height - 20))
  };
  let theme = pick(db.settings.notchTheme, LU.NOTCH_THEMES, "dark");
  if (theme === "system") theme = nativeTheme.shouldUseDarkColors ? "dark" : "light";
  const mode = pick(db.settings.notchMode, LU.NOTCH_MODES, "fixed");
  return {
    pos, vertical, pill: { w: pill.w, h: pill.h, f: pill.f, size: db.settings.notchPill || "m" }, open,
    mode, compact, theme, shape: db.settings.notchShape === "floating" ? "floating" : "attached",
    idle: pick(db.settings.notchIdle, LU.NOTCH_IDLE, "auto"),
    opacity: clamp(db.settings.notchOpacity == null ? 100 : db.settings.notchOpacity, 30, 100),
    trigger: db.settings.notchTrigger === "click" ? "click" : "hover",
    delay: clamp(db.settings.notchDelay == null ? 70 : db.settings.notchDelay, 0, 1500)
  };
}
/* Tamanho fino do notch recolhido nos modos discreto e escondido. */
function compactThickness(mode) { return mode === "hidden" ? 3 : 6; }
function notchBounds(open) {
  const d = notchDisplay(), lay = notchLayout();
  const parts = lay.pos.split("-"), v = parts[0], hz = parts[1];
  const isCompact = compact && !open;
  const gap = lay.shape === "floating" && !isCompact ? FLOAT_GAP : 0;
  let s;
  if (open) s = { w: lay.open.w, h: lay.open.h };
  else if (isCompact) { const t = compactThickness(lay.mode); s = lay.vertical ? { w: t, h: lay.pill.w } : { w: lay.pill.w, h: t }; }
  else s = lay.vertical ? { w: lay.pill.h, h: lay.pill.w } : { w: lay.pill.w, h: lay.pill.h };
  const band = appbarRect;
  if (lay.vertical) {
    const area = d.workArea;
    const leftEdge = band && hz === "left" ? band.x : area.x;
    const rightEdge = band && hz === "right" ? band.x + band.width : area.x + area.width;
    const x = hz === "left" ? leftEdge + gap : rightEdge - s.w - gap;
    const y = area.y + Math.round((area.height - s.h) / 2);
    return { x: Math.round(x), y: Math.round(y), width: s.w, height: s.h };
  }
  const area = v === "top" ? d.bounds : d.workArea;
  let x;
  const edge = clamp(db.settings.notchEdge == null ? 160 : db.settings.notchEdge, 0, Math.max(0, area.width - s.w));
  if (hz === "left") x = area.x + edge;
  else if (hz === "right") x = area.x + area.width - s.w - edge;
  else x = area.x + Math.round((area.width - s.w) / 2);
  let y;
  if (v === "top") y = d.bounds.y + gap;
  else y = (band ? band.y + band.height : d.workArea.y + d.workArea.height) - s.h - gap;
  return { x: Math.round(x), y: Math.round(y), width: s.w, height: s.h };
}
/* O Windows nem sempre avisa a janela do notch quando o mouse sai (principalmente sem foco).
   Por isso o próprio app confere onde está o cursor e avisa o notch quando ele entra ou sai. */
let hoverInside = false;
function hoverTick() {
  if (!notchWin || notchWin.isDestroyed()) return;
  let inside = false;
  if (notchWin.isVisible()) {
    const p = screen.getCursorScreenPoint(), b = notchWin.getBounds();
    inside = p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height;
  }
  if (inside !== hoverInside) { hoverInside = inside; sendNotch("notch:hover", { inside }); }
}
/* Discreto e escondido: o notch recolhe para uma linha que deixa os cliques passarem. */
function wantCompact() {
  if (!db || notchOpen) return false;
  const m = db.settings.notchMode;
  if (m !== "discreet" && m !== "hidden") return false;
  if ((db.settings.notchWhen || "maximized") === "always") return true;
  return fgCond;
}
function applyCompact(force) {
  const c = wantCompact();
  if (c === compact && !force) return;
  compact = c;
  if (!notchWin || notchWin.isDestroyed()) return;
  sendNotch("notch:compact", { compact, mode: db.settings.notchMode });
  try { notchWin.setIgnoreMouseEvents(compact, compact ? { forward: true } : undefined); } catch (e) {}
  notchWin.setBounds(notchBounds(notchOpen));
}
function notchApps() {
  return String(db.settings.notchApps == null ? LU.DEFAULT_APPS : db.settings.notchApps).toLowerCase().split(/[\s,;]+/).map(s => s.replace(/\.exe$/, "").trim()).filter(Boolean);
}
/* Reservar espaço: registra o notch como uma barra do Windows (como a barra de tarefas). */
function applyAppbar() {
  if (process.platform !== "win32" || !notchWin || notchWin.isDestroyed()) return;
  const want = db.settings.notch && db.settings.notchMode === "reserve";
  if (!want) {
    if (FS.appbarActive()) { FS.appbarRemove(); appbarRect = null; if (!notchWin.isDestroyed()) notchWin.setBounds(notchBounds(notchOpen)); }
    return;
  }
  const lay = notchLayout(), parts = lay.pos.split("-");
  const edge = lay.vertical ? parts[1] : parts[0];
  const d = notchDisplay();
  const thick = Math.max(4, Math.round((lay.pill.h + (lay.shape === "floating" ? 2 * FLOAT_GAP : 0)) * (d.scaleFactor || 1)));
  const r = FS.appbarSet(FS.bufAddr(notchWin.getNativeWindowHandle()), edge, thick);
  try { appbarRect = r ? screen.screenToDipRect(null, r) : null; } catch (e) { appbarRect = null; }
  notchWin.setBounds(notchBounds(notchOpen));
}
function previewNotch() {
  if (!notchWin || notchWin.isDestroyed() || !db.settings.notch) return;
  setNotchOpen(true);
  sendNotch("notch:preview");
}
function createNotch() {
  notchWin = new BrowserWindow(Object.assign(notchBounds(false), {
    frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false,
    fullscreenable: false, skipTaskbar: true, alwaysOnTop: true, hasShadow: false, show: false, focusable: true,
    thickFrame: false, backgroundColor: "#00000000", title: "Notch", webPreferences: webPrefs()
  }));
  notchWin.setAlwaysOnTop(true, "screen-saver");
  notchWin.setVisibleOnAllWorkspaces(true);
  guardNavigation(notchWin);
  notchWin.loadFile(path.join(__dirname, "notch", "index.html"));
  notchWin.once("ready-to-show", () => { if (db.settings.notch) notchWin.showInactive(); applyCompact(true); applyAppbar(); });
  let visT = null;
  const visChanged = () => { clearTimeout(visT); visT = setTimeout(() => { if (managerWin && !managerWin.isDestroyed()) broadcast(); }, 150); };
  notchWin.on("show", visChanged);
  notchWin.on("hide", visChanged);
  if (process.platform === "win32") {
    try {
      notchWin.hookWindowMessage(FS.APPBAR_MSG, (wParam) => {
        const code = wParam.length >= 4 ? wParam.readUInt32LE(0) : -1;
        if (code === 1) setTimeout(applyAppbar, 60); // ABN_POSCHANGED: a barra de tarefas ou outra faixa mudou
      });
    } catch (e) {}
  }
  notchWin.on("blur", () => sendNotch("notch:blur"));
}
function setNotchOpen(open) {
  if (!notchWin || notchWin.isDestroyed()) return;
  notchOpen = !!open;
  const c = wantCompact();
  if (c !== compact) {
    compact = c;
    sendNotch("notch:compact", { compact, mode: db.settings.notchMode });
    try { notchWin.setIgnoreMouseEvents(compact, compact ? { forward: true } : undefined); } catch (e) {}
  }
  notchWin.setBounds(notchBounds(notchOpen));
}
function openNotch(tab, focus) {
  if (!notchWin || notchWin.isDestroyed()) return;
  if (!notchWin.isVisible()) notchWin.showInactive();
  setNotchOpen(true);
  if (focus) notchWin.focus();
  sendNotch("notch:open", { tab: tab || "links", focus: !!focus });
}
function sendNotch(ch, payload) { if (notchWin && !notchWin.isDestroyed()) notchWin.webContents.send(ch, payload || {}); }
function applyNotchVisibility() {
  if (!notchWin || notchWin.isDestroyed()) return;
  if (db.settings.notch && !fsActive) { setNotchOpen(false); notchWin.showInactive(); } else notchWin.hide();
  applyAppbar();
}
/* Tela cheia: enquanto um jogo, vídeo ou apresentação ocupa a tela do notch, ele some. */
let fsActive = false;
function ownHandles() {
  return BrowserWindow.getAllWindows().filter(w => !w.isDestroyed()).map(w => FS.bufAddr(w.getNativeWindowHandle()));
}
function fullscreenTick() {
  if (!notchWin || notchWin.isDestroyed()) return;
  const m = db.settings.notchMode;
  if ((m === "discreet" || m === "hidden") && (db.settings.notchWhen || "maximized") !== "always" && db.settings.notch) {
    const f = FS.foreground(ownHandles(), FS.bufAddr(notchWin.getNativeWindowHandle()));
    if (f) {
      const when = db.settings.notchWhen || "maximized";
      fgCond = !!f.sameMonitor && (when === "apps" ? notchApps().indexOf(f.exe) >= 0 : !!f.maximized);
    }
    applyCompact();
  } else if (compact) applyCompact();
  if (!db.settings.notch || !db.settings.hideFullscreen) {
    if (fsActive) { fsActive = false; applyNotchVisibility(); }
    return;
  }
  const r = FS.check(ownHandles(), FS.bufAddr(notchWin.getNativeWindowHandle()), fsIgnore);
  if (r === null) return;
  fsLastHwnd = r.hwnd || "";
  if (fsIgnore && r.hwnd && r.hwnd !== fsIgnore && !r.full) fsIgnore = "";
  if (r.full) {
    const changed = !fsActive || fsWhy.exe !== r.exe;
    fsActive = true; fsWhy = { why: r.why, exe: r.exe };
    if (!notchOpen && notchWin.isVisible()) { sendNotch("notch:closed"); notchWin.hide(); }
    if (changed) { refreshTray(); broadcast(); }
  } else if (fsActive) {
    fsActive = false; fsWhy = { why: "", exe: "" };
    if (!notchWin.isVisible()) { setNotchOpen(false); notchWin.showInactive(); }
    refreshTray(); broadcast();
  }
}
/* "Mostrar mesmo assim": ignora a janela que está em tela cheia agora, até ela sair da frente. */
let fsIgnore = "", fsLastHwnd = "", fsWhy = { why: "", exe: "" };
function forceShowNotch() {
  if (fsActive) fsIgnore = fsLastHwnd;
  fsActive = false; fsWhy = { why: "", exe: "" };
  if (!db.settings.notch) db.settings.notch = true;
  save();
  applyNotchVisibility();
  refreshTray(); broadcast();
}
function notchStatus() {
  const d = notchDisplay();
  const all = screen.getAllDisplays();
  const idx = all.findIndex(x => x.id === d.id);
  return {
    on: !!db.settings.notch, visible: !!(notchWin && !notchWin.isDestroyed() && notchWin.isVisible()),
    fs: fsActive, why: fsWhy.why, exe: fsWhy.exe, compact, mode: db.settings.notchMode || "fixed",
    display: "Tela " + (idx + 1), detect: FS.available()
  };
}
function startMedia() {
  if (db.settings.media === false) return;
  MEDIA.start(p => sendNotch("media", p));
}
function applyLogin() {
  if (process.platform !== "win32" && process.platform !== "darwin") return;
  const exe = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
  try { app.setLoginItemSettings({ openAtLogin: !!db.settings.startWithWindows, path: exe, args: ["--hidden"] }); } catch (e) {}
}

/* ---------------- bandeja ---------------- */
function buildTrayMenu() {
  return Menu.buildFromTemplate([
    ...(upd.status === "ready" ? [{ label: "Reiniciar e atualizar para " + upd.version, click: installUpdate }, { type: "separator" }] : []),
    ...(upd.status === "available" && IS_PORTABLE ? [{ label: "Baixar a versão " + upd.version, click: installUpdate }, { type: "separator" }] : []),
    ...(fsActive && db.settings.notch ? [{ label: "Mostrar o notch (escondido por tela cheia)", click: forceShowNotch }, { type: "separator" }] : []),
    { label: "Abrir " + APP_NAME, click: () => showManager() },
    { label: "Abrir o notch", accelerator: "Ctrl+Alt+Space", click: () => openNotch("links", true) },
    { label: "Nova nota na tela", accelerator: "Ctrl+Alt+N", click: () => newNote("", "amarelo", true) },
    { type: "separator" },
    { label: "Mostrar o notch", type: "checkbox", checked: !!db.settings.notch, click: m => { db.settings.notch = m.checked; save(); applyNotchVisibility(); broadcast(); } },
    { label: "Posição do notch", submenu: positionMenu() },
    { label: "Histórico da área de transferência", type: "checkbox", checked: !!db.settings.clipEnabled, click: m => { db.settings.clipEnabled = m.checked; save(); broadcast(); } },
    { label: "Iniciar com o Windows", type: "checkbox", checked: !!db.settings.startWithWindows, click: m => { db.settings.startWithWindows = m.checked; save(); applyLogin(); broadcast(); } },
    { type: "separator" },
    { label: "Procurar atualizações", click: () => { checkUpdates(true); showManager({ settings: true }); } },
    { label: APP_NAME + " " + app.getVersion(), enabled: false },
    { label: "Sair", click: () => { quitting = true; app.quit(); } }
  ]);
}
function changeSettings(patch, preview) {
  Object.assign(db.settings, patch);
  if ("notchMode" in patch || "notchWhen" in patch) fgCond = false;
  if (patch.hideFullscreen === false && fsActive) { fsActive = false; applyNotchVisibility(); }
  save();
  setNotchOpen(false);
  sendNotch("notch:closed");
  applyAppbar(); applyCompact(true);
  refreshTray();
  broadcast();
  if (preview) previewNotch();
}
function positionMenu() {
  return LU.POSITIONS.map(p => ({ label: p[1], type: "radio", checked: db.settings.notchPos === p[0], click: () => changeSettings({ notchPos: p[0] }) }));
}
function notchMenu() {
  const displays = screen.getAllDisplays();
  const prim = screen.getPrimaryDisplay();
  const tpl = [
    { label: "Posição", submenu: positionMenu() },
    { label: "Tamanho da pílula", submenu: [["f", "Fina (só uma linha)"], ["p", "Pequena"], ["m", "Média"], ["g", "Grande"]].map(s => ({ label: s[1], type: "radio", checked: (db.settings.notchPill || "m") === s[0], click: () => changeSettings({ notchPill: s[0] }) })) },
    { label: "Tamanho do painel", submenu: [[640, 420, "Compacto"], [780, 500, "Padrão"], [960, 620, "Grande"], [1180, 740, "Muito grande"]].map(s => ({ label: s[2] + "  (" + s[0] + " × " + s[1] + ")", type: "radio", checked: Number(db.settings.notchW) === s[0] && Number(db.settings.notchH) === s[1], click: () => changeSettings({ notchW: s[0], notchH: s[1] }, true) })) }
  ];
  if (!/center|middle/.test(db.settings.notchPos || "")) {
    const cur = Number(db.settings.notchEdge == null ? 160 : db.settings.notchEdge);
    tpl.push({ label: "Distância da borda", submenu: [[16, "Colado na borda"], [160, "Longe dos botões de fechar (160 px)"], [320, "Mais longe (320 px)"], [520, "Bem longe (520 px)"]].map(o => ({ label: o[1], type: "radio", checked: cur === o[0], click: () => changeSettings({ notchEdge: o[0] }) })) });
  }
  const mode = db.settings.notchMode || "fixed", when = db.settings.notchWhen || "maximized";
  tpl.push({ label: "Quando atrapalhar", submenu: [
    ...LU.NOTCH_MODES.map(o => ({ label: o[1], type: "radio", checked: mode === o[0], click: () => changeSettings({ notchMode: o[0] }) })),
    { type: "separator" },
    ...LU.NOTCH_WHEN.map(o => ({ label: "Recolher: " + o[1].toLowerCase(), type: "radio", enabled: mode === "discreet" || mode === "hidden", checked: when === o[0], click: () => changeSettings({ notchWhen: o[0] }) }))
  ] });
  tpl.push({ label: "Tema", submenu: LU.NOTCH_THEMES.map(o => ({ label: o[1], type: "radio", checked: (db.settings.notchTheme || "dark") === o[0], click: () => changeSettings({ notchTheme: o[0] }) })) });
  tpl.push({ label: "Formato", submenu: [["attached", "Colado na borda"], ["floating", "Flutuante"]].map(o => ({ label: o[1], type: "radio", checked: (db.settings.notchShape || "attached") === o[0], click: () => changeSettings({ notchShape: o[0] }) })) });
  tpl.push({ label: "Esconder em tela cheia", type: "checkbox", checked: db.settings.hideFullscreen !== false, click: m => changeSettings({ hideFullscreen: m.checked }) });
  if (displays.length > 1) {
    tpl.push({ label: "Tela", submenu: displays.map((d, i) => ({ label: displayLabel(d, i, prim), type: "radio", checked: String(notchDisplay().id) === String(d.id), click: () => changeSettings({ notchDisplay: d.id === prim.id ? "primary" : String(d.id) }) })) });
  }
  tpl.push({ type: "separator" }, { label: "Mais ajustes do notch…", click: () => showManager({ settings: true }) }, { label: "Esconder o notch", click: () => { db.settings.notch = false; save(); applyNotchVisibility(); refreshTray(); broadcast(); } });
  return Menu.buildFromTemplate(tpl);
}
function displayLabel(d, i, prim) {
  return "Tela " + (i + 1) + " (" + d.size.width + " × " + d.size.height + (d.id === prim.id ? ", principal" : "") + ")";
}
function createTray() {
  const img = nativeImage.createFromPath(path.join(ASSETS, "tray.png"));
  tray = new Tray(img);
  tray.setToolTip(APP_NAME);
  tray.setContextMenu(buildTrayMenu());
  tray.on("click", () => showManager());
}
function refreshTray() { if (tray && !tray.isDestroyed()) tray.setContextMenu(buildTrayMenu()); }

/* ---------------- IPC ---------------- */
function registerIpc() {
  ipcMain.handle("state:get", () => publicState());
  ipcMain.handle("links:set", (e, p) => {
    const s = LU.sanitize(p || {});
    const now = Date.now();
    db.categories = LU.stamp(db.categories, s.categories, db.del.categories, now);
    db.links = LU.stamp(db.links, s.links, db.del.links, now);
    db.updatedAt = (p && p.updatedAt) || new Date().toISOString();
    save(); broadcast(); ensureIcons();
    return { ok: true };
  });
  ipcMain.handle("settings:set", (e, patch) => {
    patch = patch || {};
    const allowed = ["autoAI", "notch", "startWithWindows", "clipEnabled", "clipMax", "focusMin", "breakMin", "sort", "layout", "ghTip",
      "notchPos", "notchDisplay", "notchPill", "notchW", "notchH", "accent", "favicons", "syncTasks", "syncClips", "notchEdge", "hideFullscreen", "media",
      "notchMode", "notchWhen", "notchApps", "notchTheme", "notchShape", "notchIdle", "notchOpacity", "notchTrigger", "notchDelay"];
    allowed.forEach(k => { if (k in patch) db.settings[k] = patch[k]; });
    if ("notchApps" in patch) db.settings.notchApps = String(patch.notchApps || "").slice(0, 500);
    if (["notchPos", "notchDisplay", "notchPill", "notchEdge", "notchShape", "notchMode", "notchWhen"].some(k => k in patch)) {
      if ("notchMode" in patch || "notchWhen" in patch) fgCond = false;
      setNotchOpen(false); sendNotch("notch:closed"); applyAppbar(); applyCompact(true);
    }
    if ("hideFullscreen" in patch && !patch.hideFullscreen && fsActive) { fsActive = false; applyNotchVisibility(); }
    if ("media" in patch) { if (patch.media) startMedia(); else { MEDIA.stop(); sendNotch("media", { state: { has: false }, artKey: "", art: "" }); } }
    if ("notchW" in patch || "notchH" in patch) previewNotch();
    if ("favicons" in patch && patch.favicons) ensureIcons();
    if ("syncTasks" in patch || "syncClips" in patch) { syncSeen = {}; ghSeen = {}; syncNow(); }
    if ("notch" in patch) applyNotchVisibility();
    if ("startWithWindows" in patch) applyLogin();
    if (("focusMin" in patch || "breakMin" in patch) && !pomo.running) pomo.remaining = dur(pomo.mode);
    save(); refreshTray(); broadcast();
    return { ok: true };
  });
  ipcMain.handle("key:set", async (e, key) => {
    const old = db.settings.geminiKey;
    setKey(key);
    if (!key) { save(); broadcast(); return { ok: true }; }
    try {
      await geminiText('Responda só com este JSON: {"ok":true}');
      save(); broadcast();
      return { ok: true, model: db.settings.model };
    } catch (err) {
      db.settings.geminiKey = old;
      return errCode(err);
    }
  });
  ipcMain.handle("ai:classify", async (e, items) => {
    try { return { ok: true, items: await aiClassify(Array.isArray(items) ? items : []) }; }
    catch (err) { return errCode(err); }
  });
  ipcMain.handle("open:url", (e, url) => { if (/^https?:\/\//i.test(String(url))) shell.openExternal(String(url)); });
  ipcMain.handle("open:manager", (e, nav) => { showManager(nav); });
  ipcMain.handle("open:dataFolder", () => shell.openPath(path.dirname(DATA_FILE)));
  ipcMain.handle("copy:text", (e, t) => { lastClip = String(t || ""); clipboard.writeText(String(t || "")); return { ok: true }; });

  ipcMain.handle("link:add", (e, url) => addLinkQuick(url));
  ipcMain.handle("page:info", (e, url) => PI.fetchPageInfo(url).catch(() => null));
  ipcMain.handle("note:add", (e, p) => { const n = newNote(p && p.text, p && p.color, p && p.float); return { ok: true, id: n.id }; });
  ipcMain.handle("note:update", (e, p) => {
    const n = p && noteById(p.id); if (!n) return { ok: false };
    if (typeof p.text === "string") n.text = p.text.slice(0, 20000);
    if (p.color && LU.NOTE_COLORS[p.color]) n.color = p.color;
    n.u = Date.now();
    save(); broadcast(); syncNoteWindows();
    return { ok: true };
  });
  ipcMain.handle("note:delete", (e, id) => {
    db.notes = db.notes.filter(n => n.id !== id); db.del.notes[id] = Date.now();
    const w = noteWins.get(id); if (w && !w.isDestroyed()) w.close();
    delete db.noteWins[id];
    save(); broadcast(); return { ok: true };
  });
  ipcMain.handle("note:float", (e, id) => { openNoteWin(id, true); return { ok: true }; });
  ipcMain.handle("note:top", (e, p) => {
    const w = noteWins.get(p && p.id); if (!w || w.isDestroyed()) return { ok: false };
    w.setAlwaysOnTop(!!p.on); db.noteWins[p.id] = Object.assign({}, db.noteWins[p.id], { top: !!p.on }); save();
    return { ok: true, on: !!p.on };
  });
  ipcMain.handle("note:info", (e, id) => { const w = noteWins.get(id); return { top: !!(w && !w.isDestroyed() && w.isAlwaysOnTop()) }; });
  ipcMain.handle("media:cmd", (e, c) => MEDIA.command(c));
  ipcMain.handle("media:get", () => MEDIA.current());
  ipcMain.handle("note:closeWin", (e, id) => { const w = noteWins.get(id); if (w && !w.isDestroyed()) w.close(); });
  ipcMain.handle("link:fav", (e, id) => { const l = db.links.find(x => x.id === id); if (l) { l.favorite = !l.favorite; l.u = Date.now(); touch(); } return { ok: !!l }; });

  ipcMain.handle("clip:copy", (e, id) => {
    const c = db.clips.find(x => x.id === id); if (!c) return { ok: false };
    lastClip = c.text; clipboard.writeText(c.text);
    db.clips = [c].concat(db.clips.filter(x => x !== c)); c.at = new Date().toISOString(); c.u = Date.now();
    save(); broadcast(); return { ok: true };
  });
  ipcMain.handle("clip:pin", (e, id) => { const c = db.clips.find(x => x.id === id); if (c) { c.pinned = !c.pinned; c.u = Date.now(); save(); broadcast(); } });
  ipcMain.handle("clip:delete", (e, id) => { db.del.clips[id] = Date.now(); db.clips = db.clips.filter(x => x.id !== id); save(); broadcast(); });
  ipcMain.handle("clip:clear", () => { const now = Date.now(); db.clips.forEach(x => { if (!x.pinned) db.del.clips[x.id] = now; }); db.clips = db.clips.filter(x => x.pinned); save(); broadcast(); });

  ipcMain.handle("shelf:add", (e, paths) => shelfAdd(paths));
  ipcMain.handle("shelf:remove", (e, id) => { db.shelf = db.shelf.filter(f => f.id !== id); save(); broadcast(); });
  ipcMain.handle("shelf:clear", () => { db.shelf = []; save(); broadcast(); });
  ipcMain.handle("shelf:open", (e, id) => { const f = db.shelf.find(x => x.id === id); if (f) return shell.openPath(f.path); });
  ipcMain.handle("shelf:reveal", (e, id) => { const f = db.shelf.find(x => x.id === id); if (f) shell.showItemInFolder(f.path); });
  ipcMain.on("shelf:drag", (e, id) => {
    const f = db.shelf.find(x => x.id === id);
    if (!f || !fs.existsSync(f.path)) return;
    let icon = f.icon ? nativeImage.createFromDataURL(f.icon) : null;
    if (!icon || icon.isEmpty()) icon = nativeImage.createFromPath(path.join(ASSETS, "drag.png"));
    e.sender.startDrag({ file: f.path, icon });
  });

  ipcMain.handle("task:add", (e, t) => {
    const text = String((t && t.text) || "").trim().slice(0, 300);
    if (!text) return { ok: false };
    db.tasks.unshift({ id: LU.uid("t"), text, done: false, due: (t && t.due) || "", notified: false, createdAt: new Date().toISOString(), u: Date.now() });
    save(); broadcast(); return { ok: true };
  });
  ipcMain.handle("task:toggle", (e, id) => { const t = db.tasks.find(x => x.id === id); if (t) { t.done = !t.done; t.doneAt = t.done ? new Date().toISOString() : ""; t.u = Date.now(); save(); broadcast(); } });
  ipcMain.handle("task:delete", (e, id) => { db.del.tasks[id] = Date.now(); db.tasks = db.tasks.filter(x => x.id !== id); save(); broadcast(); });
  ipcMain.handle("task:clearDone", () => { const now = Date.now(); db.tasks.forEach(x => { if (x.done) db.del.tasks[x.id] = now; }); db.tasks = db.tasks.filter(x => !x.done); save(); broadcast(); });

  ipcMain.handle("pomo", (e, a) => { pomoAction(a); return pomoPublic(); });
  ipcMain.handle("notch:expand", (e, open) => { setNotchOpen(open); });
  ipcMain.handle("notch:menu", () => { if (notchWin && !notchWin.isDestroyed()) notchMenu().popup({ window: notchWin }); });
  ipcMain.handle("displays:get", () => {
    const prim = screen.getPrimaryDisplay();
    return screen.getAllDisplays().map((d, i) => ({ id: d.id === prim.id ? "primary" : String(d.id), label: displayLabel(d, i, prim) }));
  });
  ipcMain.handle("icons:get", () => icons);
  ipcMain.handle("sync:detect", () => detectDriveRoots());
  ipcMain.handle("sync:useDrive", () => {
    const roots = detectDriveRoots();
    if (!roots.length) return { ok: false, code: "no_drive" };
    return setSyncDir(path.join(roots[0], SYNC_FOLDER));
  });
  ipcMain.handle("sync:choose", async () => {
    const r = await dialog.showOpenDialog(managerWin && !managerWin.isDestroyed() ? managerWin : undefined, {
      title: "Escolha a pasta de sincronização", buttonLabel: "Usar esta pasta",
      properties: ["openDirectory", "createDirectory"]
    });
    if (r.canceled || !r.filePaths[0]) return { ok: false, code: "canceled" };
    return setSyncDir(r.filePaths[0]);
  });
  ipcMain.handle("sync:off", () => { db.settings.syncDir = ""; ghOff(); return { ok: true }; });
  ipcMain.handle("gh:login", () => { ghStartLogin(); return { ok: true }; });
  ipcMain.handle("gh:cancel", () => { Object.assign(ghLogin, { stage: "idle", code: "", uri: "", error: "" }); ghPendingToken = ""; broadcast(); return { ok: true }; });
  ipcMain.handle("gh:recreate", () => ghRecreate());
  ipcMain.handle("gh:pair", (e, code) => ghUsePairCode(code));
  ipcMain.handle("gh:pairInfo", () => ghPairInfo());
  ipcMain.handle("sync:now", () => syncNow());
  ipcMain.handle("update:check", () => { checkUpdates(true); return updatePublic(); });
  ipcMain.handle("notch:force-show", () => { forceShowNotch(); return notchStatus(); });
  ipcMain.handle("update:install", () => { installUpdate(); return { ok: true }; });
}

/* ---------------- início ---------------- */
if (gotLock) {
  app.on("second-instance", () => showManager());
  app.whenReady().then(() => {
    load();
    ensureStamps();
    loadIcons();
    pomo.remaining = dur("focus");
    registerIpc();
    const hidden = process.argv.includes("--hidden");
    createManager(!hidden);
    createNotch();
    createTray();
    applyLogin();
    try { globalShortcut.register("Control+Alt+Space", () => openNotch("links", true)); } catch (e) {}
    try { globalShortcut.register("Control+Alt+V", () => openNotch("clips", true)); } catch (e) {}
    try { globalShortcut.register("Control+Alt+L", () => showManager()); } catch (e) {}
    try { globalShortcut.register("Control+Alt+N", () => newNote("", "amarelo", true)); } catch (e) {}
    Object.keys(db.noteWins).forEach(id => { if (db.noteWins[id] && db.noteWins[id].open && noteById(id)) openNoteWin(id, false); });
    setTimeout(processPendingAI, 4000);
    startMedia();
    setupUpdates();
    setTimeout(() => checkUpdates(false), 20000);
    setInterval(() => checkUpdates(false), 4 * 3600 * 1000);
    screen.on("display-metrics-changed", () => { applyAppbar(); setNotchOpen(notchOpen); });
    screen.on("display-added", () => { applyAppbar(); setNotchOpen(notchOpen); });
    screen.on("display-removed", () => { applyAppbar(); setNotchOpen(notchOpen); });
    setInterval(pollClipboard, 900);
    setInterval(pomoTick, 1000);
    if (FS.available()) setInterval(fullscreenTick, 700);
    setInterval(hoverTick, 90);
    setInterval(checkTasks, 10000);
    setInterval(shelfCheck, 30000);
    setInterval(() => { if (ghOn()) ghRead(); else if (db.settings.syncDir) syncRead(); }, 30000);
    if (ghOn() || db.settings.syncDir) setTimeout(syncNow, 1500);
    ensureIcons();
    nativeTheme.on("updated", () => {
      if (db.settings.notchTheme === "system") broadcast();
      if (managerWin && !managerWin.isDestroyed()) { try { managerWin.setTitleBarOverlay(themeColors().overlay); managerWin.setBackgroundColor(themeColors().bg); } catch (e) {} }
    });
  });
  app.on("before-quit", () => { quitting = true; try { MEDIA.stop(); } catch (e) {} clearTimeout(saveTimer); if (db) writeNow(); });
  app.on("will-quit", () => { globalShortcut.unregisterAll(); try { FS.appbarRemove(); } catch (e) {} });
  process.on("exit", () => { try { FS.appbarRemove(); } catch (e) {} });
  app.on("window-all-closed", () => { /* continua na bandeja */ });
}
