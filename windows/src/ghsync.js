/* Sincronização pelo GitHub.
   Os dados ficam num gist secreto da conta do usuário, criptografados com AES-256-GCM.
   A chave nunca vai para o GitHub: ela passa de um aparelho para outro pelo código de pareamento (QR).
   Cada aparelho grava só o próprio arquivo (dev-<id>.cais) e lê os dos outros. */
const crypto = require("crypto");

const API = process.env.CAIS_GH_API || "https://api.github.com";
const WEB = process.env.CAIS_GH_WEB || "https://github.com";
const MARKER = "cais-sync.json";
const CHECK_TEXT = "cais-ok";

/* ---------- criptografia ---------- */
function newKey() { return crypto.randomBytes(32).toString("base64"); }
function encrypt(keyB64, text) {
  const key = Buffer.from(keyB64, "base64");
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([c.update(Buffer.from(text, "utf8")), c.final(), c.getAuthTag()]);
  return "c1." + iv.toString("base64") + "." + ct.toString("base64");
}
function decrypt(keyB64, s) {
  const parts = String(s || "").trim().split(".");
  if (parts.length !== 3 || parts[0] !== "c1") throw new Error("formato");
  const key = Buffer.from(keyB64, "base64");
  const iv = Buffer.from(parts[1], "base64");
  const all = Buffer.from(parts[2], "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", key, iv);
  d.setAuthTag(all.subarray(all.length - 16));
  return Buffer.concat([d.update(all.subarray(0, all.length - 16)), d.final()]).toString("utf8");
}

/* ---------- código de pareamento ---------- */
function makePairCode(p) {
  return "CAIS1:" + Buffer.from(JSON.stringify({ t: p.token, g: p.gistId, k: p.key, u: p.user || "" })).toString("base64url");
}
function parsePairCode(code) {
  const m = /CAIS1:([A-Za-z0-9_-]+)/.exec(String(code || "").replace(/\s+/g, ""));
  if (!m) return null;
  try {
    const j = JSON.parse(Buffer.from(m[1], "base64url").toString("utf8"));
    if (!j.t || !j.g || !j.k) return null;
    return { token: j.t, gistId: j.g, key: j.k, user: j.u || "" };
  } catch (e) { return null; }
}

function create(fetchFn) {
  const f = fetchFn;
  async function api(token, method, path, body, extraHeaders) {
    const headers = Object.assign({
      Accept: "application/vnd.github+json", "User-Agent": "Cais", "X-GitHub-Api-Version": "2022-11-28",
      Authorization: "Bearer " + token
    }, extraHeaders || {});
    if (body) headers["Content-Type"] = "application/json";
    const res = await f(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    if (res.status === 304) return { status: 304 };
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      const err = new Error((data && data.message) || ("HTTP " + res.status));
      err.status = res.status;
      throw err;
    }
    return { status: res.status, data, etag: res.headers.get("etag") || "" };
  }

  /* Login pelo GitHub sem senha: o app mostra um código e a pessoa aprova em github.com/login/device. */
  async function deviceStart(clientId) {
    const res = await f(WEB + "/login/device/code", {
      method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "Cais" },
      body: JSON.stringify({ client_id: clientId, scope: "gist" })
    });
    const j = await res.json();
    if (!res.ok || !j.device_code) throw new Error(j.error_description || j.error || "HTTP " + res.status);
    return j; // device_code, user_code, verification_uri, interval, expires_in
  }
  async function devicePoll(clientId, deviceCode) {
    const res = await f(WEB + "/login/oauth/access_token", {
      method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "Cais" },
      body: JSON.stringify({ client_id: clientId, device_code: deviceCode, grant_type: "urn:ietf:params:oauth:grant-type:device_code" })
    });
    const j = await res.json();
    if (j.access_token) return { token: j.access_token };
    return { error: j.error || "unknown" }; // authorization_pending, slow_down, expired_token, access_denied
  }

  async function user(token) { return (await api(token, "GET", "/user")).data; }

  async function findGist(token) {
    for (let page = 1; page <= 10; page++) {
      const r = await api(token, "GET", "/gists?per_page=100&page=" + page);
      const list = r.data || [];
      const g = list.find(x => x.files && x.files[MARKER]);
      if (g) return g.id;
      if (list.length < 100) break;
    }
    return "";
  }
  async function createGist(token, key) {
    const r = await api(token, "POST", "/gists", {
      description: "Cais: sincronização (dados criptografados, não edite)", public: false,
      files: { [MARKER]: { content: JSON.stringify({ app: "cais", v: 1, check: encrypt(key, CHECK_TEXT), created: new Date().toISOString() }, null, 1) } }
    });
    return r.data.id;
  }
  async function deleteGist(token, gistId) { await api(token, "DELETE", "/gists/" + gistId); }

  async function fileText(token, file) {
    if (!file) return "";
    if (!file.truncated && typeof file.content === "string") return file.content;
    const res = await f(file.raw_url, { headers: { Authorization: "Bearer " + token, "User-Agent": "Cais" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.text();
  }
  /* Confere se a chave abre esta sincronização. */
  async function checkKey(token, gistId, key) {
    const r = await api(token, "GET", "/gists/" + gistId);
    const marker = JSON.parse(await fileText(token, r.data.files[MARKER]));
    return decrypt(key, marker.check) === CHECK_TEXT;
  }
  /* Lê os arquivos dos aparelhos. Com etag igual, o GitHub responde 304 e nada muda. */
  async function readAll(token, gistId, etag) {
    const r = await api(token, "GET", "/gists/" + gistId, null, etag ? { "If-None-Match": etag } : null);
    if (r.status === 304) return { notModified: true };
    if (!r.data.files || !r.data.files[MARKER]) { const e = new Error("gist"); e.status = 404; throw e; }
    const out = {};
    for (const name of Object.keys(r.data.files)) {
      if (!/^dev-.+\.cais$/.test(name)) continue;
      out[name] = await fileText(token, r.data.files[name]);
    }
    return { files: out, etag: r.etag };
  }
  async function writeFile(token, gistId, name, content) {
    await api(token, "PATCH", "/gists/" + gistId, { files: { [name]: { content } } });
  }
  return { deviceStart, devicePoll, user, findGist, createGist, deleteGist, checkKey, readAll, writeFile };
}

module.exports = { create, newKey, encrypt, decrypt, makePairCode, parsePairCode, MARKER };
