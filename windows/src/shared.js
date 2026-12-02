/* Lógica compartilhada entre o processo principal e as janelas. */
(function (root) {
  "use strict";

  var COLORS = ["#2f45d6", "#0e8a6c", "#c2410c", "#a21caf", "#b7791f", "#0369a1", "#be123c", "#4d7c0f"];
  var GH_RESERVED = ["orgs", "topics", "features", "marketplace", "settings", "explore", "sponsors", "collections", "trending", "about", "pricing", "login", "signup", "notifications", "search", "enterprise", "apps", "users", "site", "security", "customer-stories", "readme", "events", "new", "organizations", "codespaces", "issues", "pulls", "dashboard", "stars", "watching", "account"];

  function fold(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function uid(p) { return p + "-" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
  function readJSON(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function validColor(c) { return /^#[0-9a-f]{6}$/i.test(String(c || "")) ? c : null; }

  function parseRepo(href) {
    try {
      var u = new URL(href);
      if (u.hostname.replace(/^www\./, "").toLowerCase() !== "github.com") return "";
      var p = u.pathname.split("/").filter(Boolean);
      if (p.length < 2 || GH_RESERVED.indexOf(p[0].toLowerCase()) >= 0) return "";
      return p[0] + "/" + p[1].replace(/\.git$/, "");
    } catch (e) { return ""; }
  }
  function repoUrl(r) { return "https://github.com/" + r; }

  function normUrl(raw) {
    var s = String(raw || "").trim();
    if (!s) return null;
    if (/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+\/?$/.test(s)) s = "https://github.com/" + s.replace(/\/$/, "");
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "https://" + s;
    try {
      var u = new URL(s);
      if (!/^https?:$/.test(u.protocol)) return null;
      if (u.hostname.indexOf(".") < 0 && u.hostname !== "localhost") return null;
      return u.href;
    } catch (e) { return null; }
  }
  /* Só considera link um texto que claramente é um endereço (usado no histórico da área de transferência). */
  function strictUrl(raw) {
    var s = String(raw || "").trim();
    if (!s || /\s/.test(s) || s.length > 2000) return null;
    if (!/^(https?:\/\/|www\.)/i.test(s)) return null;
    return normUrl(s);
  }
  function urlKey(href) { try { var u = new URL(href); return (u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "") + u.search).toLowerCase(); } catch (e) { return String(href).toLowerCase(); } }
  function hostOf(href) { try { return new URL(href).hostname.replace(/^www\./, ""); } catch (e) { return String(href || ""); } }
  function guessTitle(href) {
    var rp = parseRepo(href);
    if (rp) return rp.split("/")[1];
    try {
      var parts = new URL(href).hostname.replace(/^www\./, "").split(".");
      if (parts.length < 2) return parts[0];
      var main = (parts.length >= 3 && parts[parts.length - 2].length <= 3 && parts[parts.length - 1].length === 2) ? parts.slice(0, -2) : parts.slice(0, -1);
      var cap = function (w) { return w.split("-").map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }).join(" "); };
      var name = main[main.length - 1];
      return [name].concat(main.slice(0, -1).reverse()).map(cap).join(" ");
    } catch (e) { return ""; }
  }
  function parseTags(s) {
    var out = [];
    String(s || "").split(",").forEach(function (t) { t = t.trim().replace(/^#+/, "").toLowerCase().replace(/\s+/g, " "); if (t && out.indexOf(t) < 0) out.push(t); });
    return out;
  }

  function sanitize(d) {
    d = d || {};
    return {
      version: 1,
      updatedAt: d.updatedAt || null,
      categories: (d.categories || []).filter(function (c) { return c && c.id && c.name; }).map(function (c) { return { id: String(c.id), name: String(c.name), color: validColor(c.color) || COLORS[0], u: Number(c.u) || 0 }; }),
      links: (d.links || []).filter(function (l) { return l && l.url && normUrl(l.url); }).map(function (l) {
        var nu = normUrl(l.url), rp = parseRepo(nu);
        return {
          id: String(l.id || uid("l")), url: nu, title: String(l.title || ""), description: String(l.description || ""),
          categoryId: l.categoryId ? String(l.categoryId) : "", tags: Array.isArray(l.tags) ? parseTags(l.tags.join(",")) : [],
          favorite: !!l.favorite, createdAt: l.createdAt || new Date().toISOString(),
          repo: rp, language: rp ? String(l.language || "").slice(0, 30) : "", version: rp ? String(l.version || "").slice(0, 40) : "",
          u: Number(l.u) || 0, ai: l.ai === "pending" ? "pending" : ""
        };
      })
    };
  }
  function catById(data, id) { for (var i = 0; i < data.categories.length; i++) if (data.categories[i].id === id) return data.categories[i]; return null; }
  function nextColor(data) {
    for (var i = 0; i < COLORS.length; i++) { var c = COLORS[i]; if (!data.categories.some(function (x) { return x.color === c; })) return c; }
    return COLORS[data.categories.length % COLORS.length];
  }
  function ensureCategory(data, name) {
    var f = fold(String(name).trim());
    var hit = data.categories.find(function (c) { return fold(c.name) === f; });
    if (hit) return hit;
    var c = { id: uid("c"), name: String(name).trim(), color: nextColor(data) };
    data.categories.push(c);
    return c;
  }
  function tagCounts(data) {
    var m = {};
    data.links.forEach(function (l) { (l.tags || []).forEach(function (t) { m[t] = (m[t] || 0) + 1; }); });
    return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"); });
  }
  function findDuplicate(data, href, exceptId) {
    var k = urlKey(href);
    return data.links.find(function (x) { return urlKey(x.url) === k && x.id !== exceptId; }) || null;
  }

  /* ---------- IA ---------- */
  function aiPrompt(data, items) {
    var cats = data.categories.map(function (c) { return c.name; });
    var tags = tagCounts(data).map(function (t) { return t[0]; }).slice(0, 60);
    return "Você organiza uma biblioteca pessoal de links úteis. Para cada link abaixo, sugira nome, descrição, coleção e tags.\n\n" +
      "Regras:\n" +
      "- Quando vierem título, descrição ou trecho da página, eles foram lidos do próprio site agora: baseie-se neles. Sem isso, use o que você sabe sobre o site a partir do endereço e, se não conhecer, seja conservador.\n" +
      "- collection: prefira uma das coleções existentes, escrita exatamente igual. Só invente uma coleção nova se nenhuma servir; nesse caso use um nome curto em português (2 a 4 palavras) no estilo das existentes.\n" +
      "- tags: de 1 a 4, minúsculas, em português quando houver termo comum (nomes de tecnologias ficam como são, ex.: react, figma). Prefira tags que já existem. Evite tags genéricas como site, ferramenta, web.\n" +
      "- title: nome oficial do site ou produto, curto.\n" +
      "- description: uma frase curta em português, até 110 caracteres, dizendo para que o site serve (traduza e resuma a descrição da página se ela estiver em outra língua). Não use travessão.\n" +
      "- language: só para repositórios do GitHub, a linguagem principal (ex.: TypeScript, Python). Para outros links, deixe vazio.\n" +
      "- Para repositórios do GitHub, a descrição diz o que o projeto faz. Não informe versões, estrelas ou datas.\n" +
      "- confidence: \"alta\" se você conhece o site, \"baixa\" se está deduzindo.\n\n" +
      "Coleções existentes: " + (cats.length ? JSON.stringify(cats) : "nenhuma") + "\n" +
      "Tags já usadas: " + (tags.length ? JSON.stringify(tags) : "nenhuma") + "\n\n" +
      "Links:\n" + items.map(function (it, i) { return i + ". " + it.url + (parseRepo(it.url) ? " (repositório do GitHub)" : "") + (it.title ? " | nome: " + it.title : "") + (it.description ? " | nota: " + it.description : "") +
        (it.page ? (it.page.title ? " | título da página: " + it.page.title : "") + (it.page.description ? " | descrição da página: " + it.page.description : "") + (it.page.snippet ? " | trecho: " + it.page.snippet.slice(0, 300) : "") : ""); }).join("\n") + "\n\n" +
      "Responda só com JSON, sem texto antes ou depois, neste formato:\n" +
      '{"items":[{"i":0,"title":"...","description":"...","collection":"...","tags":["..."],"language":"","confidence":"alta"}]}';
  }
  function extractJSON(t) {
    t = String(t || "");
    var a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b <= a) return null;
    return readJSON(t.slice(a, b + 1));
  }
  function resolveCollection(data, name) {
    name = String(name || "").trim().slice(0, 40);
    if (!name) return null;
    var f = fold(name);
    var hit = data.categories.find(function (c) { return fold(c.name) === f; });
    return hit ? { id: hit.id } : { newName: name };
  }
  function applyAIToLink(data, link, r) {
    if (!link || !r) return false;
    if (!catById(data, link.categoryId) && r.collection) { var rc = resolveCollection(data, r.collection); if (rc) link.categoryId = rc.id || ensureCategory(data, rc.newName).id; }
    var t = parseTags((r.tags || []).join(","));
    if (t.length) link.tags = parseTags((link.tags || []).concat(t).join(",")).slice(0, 6);
    if (!link.description && r.description) link.description = String(r.description).slice(0, 200);
    if (link.repo && !link.language && r.language) link.language = String(r.language).slice(0, 30);
    if (r.title && (!link.title || link.title === guessTitle(link.url) || link.title === hostOf(link.url))) link.title = String(r.title).slice(0, 80);
    return true;
  }

  /* ---------- calculadora ---------- */
  function looksLikeMath(s) {
    s = String(s || "").trim().replace(/=+$/, "").trim();
    if (!s || s.length > 120) return false;
    if (!/^[\d\s.,+\-*/x×÷^%()]+$/i.test(s)) return false;
    if (!/\d/.test(s)) return false;
    return /\d\s*[+\-*/x×÷^%]/i.test(s) || /^\(/.test(s);
  }
  function calc(input) {
    var s = String(input || "").trim().replace(/=+$/, "").replace(/[x×]/gi, "*").replace(/÷/g, "/");
    var i = 0;
    function peek() { while (s[i] === " ") i++; return s[i]; }
    function num() {
      peek();
      var m = /^\d+(?:[.,]\d+)?/.exec(s.slice(i));
      if (!m) throw new Error("num");
      i += m[0].length;
      var v = parseFloat(m[0].replace(",", "."));
      if (peek() === "%") { i++; return { v: v / 100, pct: true }; }
      return { v: v, pct: false };
    }
    function primary() {
      var c = peek();
      if (c === "(") { i++; var r = add(); if (peek() !== ")") throw new Error(")"); i++; return { v: r, pct: false }; }
      if (c === "-") { i++; var p = primary(); return { v: -p.v, pct: p.pct }; }
      if (c === "+") { i++; return primary(); }
      return num();
    }
    function power() {
      var b = primary();
      if (peek() === "^") { i++; var e = power(); return { v: Math.pow(b.v, e.v), pct: false }; }
      return b;
    }
    function mul() {
      var a = power();
      for (;;) {
        var c = peek();
        if (c === "*") { i++; a = { v: a.v * power().v, pct: false }; }
        else if (c === "/") { i++; var d = power().v; if (d === 0) throw new Error("div0"); a = { v: a.v / d, pct: false }; }
        else return a;
      }
    }
    function add() {
      var a = mul().v;
      for (;;) {
        var c = peek();
        if (c === "+" || c === "-") {
          i++;
          var b = mul();
          var delta = b.pct ? a * b.v : b.v;
          a = c === "+" ? a + delta : a - delta;
        } else return a;
      }
    }
    var v = add();
    if (peek() !== undefined) throw new Error("rest");
    if (!isFinite(v)) throw new Error("inf");
    return v;
  }
  function formatNumber(v) {
    var r = Math.round(v * 1e10) / 1e10;
    return r.toLocaleString("pt-BR", { maximumFractionDigits: 10 });
  }
  function tryCalc(s) {
    if (!looksLikeMath(s)) return null;
    try { return formatNumber(calc(s)); } catch (e) { return null; }
  }

  /* ---------- sincronização ----------
     Cada item tem "u" (quando mudou, em ms). Exclusões ficam em "del" (id -> quando foi apagado).
     Juntar dois estados: fica a versão mais nova de cada item; um item apagado só volta se mudou depois. */
  var SYNC_KEYS = ["categories", "links", "tasks", "clips", "notes"];
  var NOTE_COLORS = {
    amarelo: { bg: "#fde68a", ink: "#3b2f05" }, rosa: { bg: "#fbcfe8", ink: "#4a1230" }, verde: { bg: "#bbf7d0", ink: "#0f3b22" },
    azul: { bg: "#bfdbfe", ink: "#0f2a4d" }, roxo: { bg: "#ddd6fe", ink: "#2a1a5e" }, cinza: { bg: "#e5e7eb", ink: "#1f2937" }
  };
  function cleanNotes(arr) {
    return (Array.isArray(arr) ? arr : []).filter(function (n) { return n && n.id && typeof n.text === "string"; }).map(function (n) {
      return { id: String(n.id), text: n.text.slice(0, 20000), color: NOTE_COLORS[n.color] ? n.color : "amarelo", createdAt: n.createdAt || "", u: Number(n.u) || 0 };
    });
  }
  function stableStr(v) {
    if (Array.isArray(v)) return "[" + v.map(stableStr).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).filter(function (k) { return k !== "u" && v[k] !== undefined; }).sort().map(function (k) { return JSON.stringify(k) + ":" + stableStr(v[k]); }).join(",") + "}";
    return JSON.stringify(v === undefined ? null : v);
  }
  function emptyDel() { return { categories: {}, links: {}, tasks: {}, clips: {}, notes: {} }; }
  function normDel(d) {
    var out = emptyDel();
    SYNC_KEYS.forEach(function (k) { var src = (d && d[k]) || {}; Object.keys(src).forEach(function (id) { var t = Number(src[id]); if (t > 0) out[k][id] = t; }); });
    return out;
  }
  /* Marca com "u" os itens novos ou alterados e registra os que sumiram. */
  function stamp(prevArr, nextArr, delMap, now) {
    var prev = {}, seen = {};
    (prevArr || []).forEach(function (x) { prev[x.id] = x; });
    var out = (nextArr || []).map(function (x) {
      seen[x.id] = 1;
      var p = prev[x.id], y = Object.assign({}, x);
      if (!p) y.u = Math.max(Number(x.u) || 0, now);
      else y.u = stableStr(p) === stableStr(x) ? (Number(p.u) || Number(x.u) || now) : now;
      if (delMap && delMap[x.id] && delMap[x.id] < y.u) delete delMap[x.id];
      return y;
    });
    (prevArr || []).forEach(function (x) { if (!seen[x.id] && delMap) delMap[x.id] = now; });
    return out;
  }
  function mergeList(a, b, delMap, key) {
    var map = {}, order = [];
    (a || []).forEach(function (x) { if (!map[x.id]) order.push(x.id); map[x.id] = x; });
    (b || []).forEach(function (x) {
      var cur = map[x.id];
      if (!cur) { order.push(x.id); map[x.id] = x; }
      else if ((Number(x.u) || 0) > (Number(cur.u) || 0)) map[x.id] = x;
    });
    return order.map(function (id) { return map[id]; }).filter(function (x) { return !(delMap[x.id] && delMap[x.id] >= (Number(x.u) || 0)); });
  }
  /* Junta o estado local com o de outro aparelho. Devolve {state, changed}. */
  function mergeSync(local, remote, opts) {
    opts = opts || {};
    var del = normDel(local.del);
    var rdel = normDel(remote && remote.del);
    SYNC_KEYS.forEach(function (k) { Object.keys(rdel[k]).forEach(function (id) { if (!del[k][id] || rdel[k][id] > del[k][id]) del[k][id] = rdel[k][id]; }); });
    var rd = (remote && remote.data) || {};
    var out = { del: del };
    SYNC_KEYS.forEach(function (k) {
      if (opts.skip && opts.skip.indexOf(k) >= 0) { out[k] = local[k] || []; return; }
      out[k] = mergeList(local[k] || [], Array.isArray(rd[k]) ? rd[k] : [], del[k], k);
    });
    var changed = SYNC_KEYS.some(function (k) { return stableStr((local[k] || []).map(withU)) !== stableStr(out[k].map(withU)); }) ||
      stableStr(normDel(local.del)) !== stableStr(del);
    return { state: out, changed: changed };
  }
  function withU(x) { return { x: x, u: Number(x.u) || 0 }; }
  function gcDel(del, days) {
    var lim = Date.now() - (days || 90) * 864e5, out = normDel(del);
    SYNC_KEYS.forEach(function (k) { Object.keys(out[k]).forEach(function (id) { if (out[k][id] < lim) delete out[k][id]; }); });
    return out;
  }
  function syncDoc(state, device) {
    return { app: "links-uteis", v: 1, device: device, savedAt: new Date().toISOString(),
      data: { categories: state.categories || [], links: state.links || [], tasks: state.tasks || [], clips: state.clips || [], notes: state.notes || [] },
      del: normDel(state.del) };
  }
  function parseSyncDoc(text) {
    var d = typeof text === "string" ? readJSON(text) : text;
    if (!d || d.app !== "links-uteis" || !d.data) return null;
    var s = sanitize({ categories: d.data.categories, links: d.data.links });
    return { device: d.device || {}, savedAt: d.savedAt || "", data: { categories: s.categories, links: s.links,
      tasks: (Array.isArray(d.data.tasks) ? d.data.tasks : []).filter(function (t) { return t && t.id && t.text; }),
      clips: (Array.isArray(d.data.clips) ? d.data.clips : []).filter(function (c) { return c && c.id && typeof c.text === "string"; }),
      notes: cleanNotes(d.data.notes) },
      del: normDel(d.del) };
  }

  /* ---------- aparência ---------- */
  var ACCENTS = {
    azul: { name: "Azul", light: "#2f45d6", dark: "#8a97ff" },
    violeta: { name: "Violeta", light: "#6d3fd8", dark: "#b49cff" },
    verde: { name: "Verde", light: "#0e7a5f", dark: "#45d4a2" },
    laranja: { name: "Laranja", light: "#c2410c", dark: "#ff9d5c" },
    rosa: { name: "Rosa", light: "#be185d", dark: "#ff80b5" },
    grafite: { name: "Grafite", light: "#334155", dark: "#d4dae3" }
  };
  var PILLS = { f: { w: 180, h: 8, f: 0 }, p: { w: 200, h: 28, f: 11 }, m: { w: 250, h: 34, f: 12 }, g: { w: 320, h: 42, f: 14 } };
  var POSITIONS = [
    ["top-left", "Topo à esquerda"], ["top-center", "Topo no centro"], ["top-right", "Topo à direita"],
    ["middle-left", "Na lateral esquerda"], ["middle-right", "Na lateral direita"],
    ["bottom-left", "Embaixo à esquerda"], ["bottom-center", "Embaixo no centro"], ["bottom-right", "Embaixo à direita"]
  ];
  /* Como o notch se comporta quando atrapalha (por exemplo, cobrindo as abas do navegador). */
  var NOTCH_MODES = [
    ["fixed", "Sempre visível", "Fica sempre na tela, do jeito que está."],
    ["discreet", "Discreto", "Vira uma linha fina que deixa os cliques passarem. Pare o mouse em cima para abrir."],
    ["hidden", "Escondido", "Some de vez. Encoste o mouse na borda, no lugar dele, para abrir."],
    ["reserve", "Reservar espaço", "Separa uma faixa da tela só para ele: janelas maximizadas ficam abaixo do notch, sem nada atrás."]
  ];
  var NOTCH_WHEN = [["maximized", "Com janela maximizada"], ["apps", "Só nos apps da lista"], ["always", "Sempre"]];
  var NOTCH_THEMES = [["dark", "Escuro"], ["light", "Claro"], ["system", "Do sistema"], ["glass", "Translúcido"]];
  var NOTCH_IDLE = [["auto", "Completa"], ["clock", "Só a hora"], ["empty", "Vazia"]];
  var DEFAULT_APPS = "chrome, msedge, firefox, brave, opera, vivaldi, arc, zen";
  function iconKey(link) {
    if (!link || !link.url) return "";
    if (link.repo) return "gh:" + link.repo.split("/")[0].toLowerCase();
    return hostOf(link.url).toLowerCase();
  }

  var api = {
    ACCENTS: ACCENTS, PILLS: PILLS, POSITIONS: POSITIONS, NOTCH_MODES: NOTCH_MODES, NOTCH_WHEN: NOTCH_WHEN, NOTCH_THEMES: NOTCH_THEMES, NOTCH_IDLE: NOTCH_IDLE, DEFAULT_APPS: DEFAULT_APPS, iconKey: iconKey,
    SYNC_KEYS: SYNC_KEYS, NOTE_COLORS: NOTE_COLORS, cleanNotes: cleanNotes, stableStr: stableStr, emptyDel: emptyDel, normDel: normDel, stamp: stamp, mergeSync: mergeSync, gcDel: gcDel, syncDoc: syncDoc, parseSyncDoc: parseSyncDoc,
    COLORS: COLORS, fold: fold, uid: uid, readJSON: readJSON, validColor: validColor,
    parseRepo: parseRepo, repoUrl: repoUrl, normUrl: normUrl, strictUrl: strictUrl, urlKey: urlKey, hostOf: hostOf,
    guessTitle: guessTitle, parseTags: parseTags, sanitize: sanitize, catById: catById, nextColor: nextColor,
    ensureCategory: ensureCategory, tagCounts: tagCounts, findDuplicate: findDuplicate,
    aiPrompt: aiPrompt, extractJSON: extractJSON, resolveCollection: resolveCollection, applyAIToLink: applyAIToLink,
    looksLikeMath: looksLikeMath, calc: calc, formatNumber: formatNumber, tryCalc: tryCalc
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LU = api;
})(typeof self !== "undefined" ? self : this);
