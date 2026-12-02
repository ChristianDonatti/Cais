"use strict";
/* Lê a página de um link para descobrir título, descrição e um trecho do texto.
   Para repositórios do GitHub, usa a API pública (descrição, linguagem e tópicos). */
const { net } = require("electron");
const LU = require("./shared.js");

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const cache = new Map();

function decodeEntities(s) {
  return String(s || "")
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch (e) { return m; } })
    .replace(/&#(\d+);/g, (m, d) => { try { return String.fromCodePoint(Number(d)); } catch (e) { return m; } })
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
function clean(s, max) {
  s = decodeEntities(s).replace(/\s+/g, " ").trim();
  return max && s.length > max ? s.slice(0, max - 1).trim() + "…" : s;
}
function meta(html, names) {
  for (const n of names) {
    const re1 = new RegExp('<meta[^>]+(?:property|name)\\s*=\\s*["\']' + n + '["\'][^>]*content\\s*=\\s*["\']([^"\']*)["\']', "i");
    const re2 = new RegExp('<meta[^>]+content\\s*=\\s*["\']([^"\']*)["\'][^>]*(?:property|name)\\s*=\\s*["\']' + n + '["\']', "i");
    const m = re1.exec(html) || re2.exec(html);
    if (m && m[1].trim()) return m[1];
  }
  return "";
}
function parseHtml(html) {
  const head = html.slice(0, 300000);
  const titleTag = (/<title[^>]*>([\s\S]*?)<\/title>/i.exec(head) || [])[1] || "";
  const title = clean(meta(head, ["og:title", "twitter:title"]) || titleTag, 140);
  const description = clean(meta(head, ["og:description", "description", "twitter:description"]), 300);
  const site = clean(meta(head, ["og:site_name", "application-name"]), 60);
  let body = (/<body[^>]*>([\s\S]*)/i.exec(html) || [])[1] || html;
  body = body.replace(/<(script|style|noscript|svg|nav|footer|header|form|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const snippet = clean(body, 600);
  return { title, description, site, snippet };
}
function charsetOf(contentType, buf) {
  let m = /charset=([\w-]+)/i.exec(contentType || "");
  if (!m) m = /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(buf.slice(0, 4000).toString("latin1"));
  return m ? m[1].toLowerCase() : "utf-8";
}
async function fetchWithTimeout(url, opts, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await net.fetch(url, Object.assign({ signal: ctrl.signal, redirect: "follow" }, opts)); }
  finally { clearTimeout(t); }
}
async function githubInfo(repo) {
  try {
    const res = await fetchWithTimeout("https://api.github.com/repos/" + repo, { headers: { "User-Agent": "Cais", Accept: "application/vnd.github+json" } }, 8000);
    if (!res.ok) return null;
    const j = await res.json();
    return {
      title: j.name || repo.split("/")[1], description: clean(j.description || "", 300), site: "GitHub",
      snippet: (j.topics || []).length ? "Tópicos: " + j.topics.join(", ") : "",
      language: j.language || "", stars: j.stargazers_count || 0
    };
  } catch (e) { return null; }
}
async function fetchPageInfo(url) {
  const n = LU.normUrl(url);
  if (!n) return null;
  const hit = cache.get(n);
  if (hit && Date.now() - hit.at < 15 * 60000) return hit.info;
  let info = null;
  const repo = LU.parseRepo(n);
  if (repo) info = await githubInfo(repo);
  if (!info) {
    try {
      const res = await fetchWithTimeout(n, { headers: { "User-Agent": UA, "Accept": "text/html,application/xhtml+xml", "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8" } }, 9000);
      const ct = res.headers.get("content-type") || "";
      if (res.ok && /html|xml/i.test(ct)) {
        let buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 1500000) buf = buf.slice(0, 1500000);
        let html;
        try { html = new TextDecoder(charsetOf(ct, buf)).decode(buf); } catch (e) { html = buf.toString("utf8"); }
        info = parseHtml(html);
      }
    } catch (e) { info = null; }
  }
  if (info && !info.title && !info.description && !info.snippet) info = null;
  cache.set(n, { at: Date.now(), info });
  return info;
}

module.exports = { fetchPageInfo, parseHtml };
