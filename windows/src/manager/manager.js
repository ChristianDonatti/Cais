(function () {
"use strict";
var api = window.api;
var L = window.LU;

/* ---------- constantes ---------- */
var COLORS = L.COLORS;
var MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function svg(d) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
var I = {
  link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  star: svg('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'),
  copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>'),
  edit: svg('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
  grid: svg('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  rows: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  swap: svg('<path d="M7 4v14M4 15l3 3 3-3M17 20V6M14 9l3-3 3 3"/>'),
  layers: svg('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
  inbox: svg('<path d="M4 13h4l2 3h4l2-3h4"/><path d="M5 5h14l1 8v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5z"/>'),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  branch: svg('<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>'),
  tagi: svg('<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="7.5" r="1.2"/>'),
  spark: svg('<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  notch: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v2a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1V4"/>'),
  calc: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>')
};

/* ---------- utilidades ---------- */
function $(s, el) { return (el || document).querySelector(s); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function trunc(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
function fmtDate(iso) { var d = new Date(iso); if (isNaN(d)) return ""; return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear(); }
function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }
var fold = L.fold, uid = L.uid, normUrl = L.normUrl, urlKey = L.urlKey, hostOf = L.hostOf, guessTitle = L.guessTitle, parseTags = L.parseTags, parseRepo = L.parseRepo, repoUrl = L.repoUrl;

/* ---------- estado ---------- */
var data = { version: 1, updatedAt: null, categories: [], links: [] };
var settings = { autoAI: true, sort: "recent", layout: "grid", ghTip: true, hasKey: false };
var prefs = { sort: "recent", layout: "grid", autoAI: true, ghTip: true };
var ui = { view: "all", tag: null, q: "", draft: "" };
var aiOn = false;
var lastState = null;
var ICONS = {};

function catById(id) { return L.catById(data, id); }
function ensureCategory(name) { return L.ensureCategory(data, name); }
function tagCounts() { return L.tagCounts(data); }
function findLink(id) { return data.links.find(function (x) { return x.id === id; }) || null; }

function savePrefs(patch) { Object.assign(prefs, patch); api.setSettings(patch); }
function commit() {
  data.updatedAt = new Date().toISOString();
  api.setLinks({ categories: data.categories, links: data.links, updatedAt: data.updatedAt });
  render();
}
function applyAccent() {
  var a = L.ACCENTS[settings.accent] || L.ACCENTS.azul;
  var st = document.getElementById("accent-style");
  if (!st) { st = document.createElement("style"); st.id = "accent-style"; document.head.appendChild(st); }
  st.textContent = ":root{--accent:" + a.light + ";--accent-ink:#fff}" +
    "@media (prefers-color-scheme: dark){:root:not([data-theme=\"light\"]){--accent:" + a.dark + ";--accent-ink:#0b0e1c}}";
}
function applyState(s, first) {
  lastState = s;
  settings = s.settings || settings;
  applyAccent();
  aiOn = !!settings.hasKey;
  document.documentElement.classList.toggle("has-ai", aiOn);
  if (first) prefs = { sort: settings.sort || "recent", layout: settings.layout || "grid", autoAI: settings.autoAI !== false, ghTip: settings.ghTip !== false };
  else { prefs.autoAI = settings.autoAI !== false; }
  if (first || s.updatedAt !== data.updatedAt) {
    data = L.sanitize(s);
    data.updatedAt = s.updatedAt;
  }
  render();
  if (settingsOpen) renderSettingsStatus();
}

/* ---------- casca ---------- */
var root = $("#root");
root.innerHTML =
'<div class="titlebar"></div>' +
'<div class="app">' +
  '<aside class="side" aria-label="Navegação">' +
    '<div class="brand"><span class="brand-mark"><img src="../../assets/icon.png" alt=""></span><div><h1>Cais</h1><small id="total"></small></div></div>' +
    '<nav class="nav" id="nav-main" aria-label="Visões"></nav>' +
    '<div class="group"><div class="nav-h"><span>Coleções</span><button class="ib sm" data-act="new-cat" title="Nova coleção" aria-label="Nova coleção">' + I.plus + '</button></div><nav class="nav" id="nav-cats" aria-label="Coleções"></nav></div>' +
    '<div class="group" id="tags-group"><div class="nav-h"><span>Tags</span></div><div class="tagcloud" id="tagcloud"></div></div>' +
    '<div class="side-foot">' +
      '<button class="nav-item" data-act="manage">' + I.folder + '<span class="label">Gerenciar coleções</span></button>' +
      '<button class="nav-item" data-act="io">' + I.swap + '<span class="label">Importar e exportar</span></button>' +
      '<button class="nav-item" data-act="settings">' + I.gear + '<span class="label">Configurações</span></button>' +
    '</div>' +
  '</aside>' +
  '<main>' +
    '<div id="banner"></div>' +
    '<div class="top">' +
      '<form class="quick" id="quick" autocomplete="off">' + I.plus +
        '<input id="quick-in" type="text" placeholder="Cole um link e aperte Enter" aria-label="Novo link">' +
        '<button class="btn primary" type="submit">Adicionar</button>' +
      '</form>' +
      '<label class="search">' + I.search + '<input id="q" type="search" placeholder="Buscar ou calcular" aria-label="Buscar links"><kbd>/</kbd></label>' +
      '<select id="sort" class="select" aria-label="Ordenar">' +
        '<option value="recent">Mais recentes</option><option value="oldest">Mais antigos</option><option value="az">Nome (A a Z)</option><option value="fav">Favoritos primeiro</option>' +
      '</select>' +
      '<div class="seg" role="group" aria-label="Visualização">' +
        '<button class="ib" data-act="layout" data-layout="grid" title="Cartões" aria-label="Ver em cartões">' + I.grid + '</button>' +
        '<button class="ib" data-act="layout" data-layout="rows" title="Lista" aria-label="Ver em lista">' + I.rows + '</button>' +
      '</div>' +
    '</div>' +
    '<div id="calc"></div>' +
    '<div class="view-h"><h2 id="vh-title"></h2><span class="n" id="vh-n"></span><span id="vh-chips"></span><span id="vh-ai"></span></div>' +
    '<div id="vh-tip"></div>' +
    '<div id="list" class="list"></div>' +
  '</main>' +
'</div>' +
'<div id="modal-root"></div>' +
'<div class="toast-wrap" id="toast-root" aria-live="polite"></div>';

/* ---------- render ---------- */
function visibleLinks() {
  var Ls = data.links.slice();
  if (ui.view === "fav") Ls = Ls.filter(function (l) { return l.favorite; });
  else if (ui.view === "gh") Ls = Ls.filter(function (l) { return !!l.repo; });
  else if (ui.view === "none") Ls = Ls.filter(function (l) { return !catById(l.categoryId); });
  else if (ui.view.indexOf("cat:") === 0) { var id = ui.view.slice(4); Ls = Ls.filter(function (l) { return l.categoryId === id; }); }
  if (ui.tag) Ls = Ls.filter(function (l) { return (l.tags || []).indexOf(ui.tag) >= 0; });
  var q = fold(ui.q.trim());
  if (q && !L.looksLikeMath(ui.q)) {
    var terms = q.split(/\s+/);
    Ls = Ls.filter(function (l) {
      var c = catById(l.categoryId);
      var hay = fold([l.title, l.url, l.description, (l.tags || []).join(" "), c ? c.name : "", l.repo, l.language].join(" "));
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
  }
  var byDate = function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); };
  var sort = prefs.sort;
  if (sort === "oldest") Ls.sort(function (a, b) { return -byDate(a, b); });
  else if (sort === "az") Ls.sort(function (a, b) { return (a.title || hostOf(a.url)).localeCompare(b.title || hostOf(b.url), "pt-BR", { sensitivity: "base" }); });
  else if (sort === "fav") Ls.sort(function (a, b) { return (b.favorite - a.favorite) || byDate(a, b); });
  else Ls.sort(byDate);
  return Ls;
}
function navItem(view, icon, label, count) {
  return '<button class="nav-item" data-act="view" data-view="' + esc(view) + '" aria-current="' + (ui.view === view) + '">' + icon + '<span class="label">' + esc(label) + '</span><span class="count">' + count + '</span></button>';
}
function renderSide() {
  if (ui.view.indexOf("cat:") === 0 && !catById(ui.view.slice(4))) ui.view = "all";
  var n = data.links.length;
  $("#total").textContent = plural(n, "link salvo", "links salvos");
  var fav = data.links.filter(function (l) { return l.favorite; }).length;
  var gh = data.links.filter(function (l) { return l.repo; }).length;
  var none = data.links.filter(function (l) { return !catById(l.categoryId); }).length;
  var h = navItem("all", I.layers, "Todos", n) + navItem("fav", I.star, "Favoritos", fav) + navItem("gh", I.branch, "GitHub", gh);
  if (none > 0 || ui.view === "none") h += navItem("none", I.inbox, "Sem coleção", none);
  $("#nav-main").innerHTML = h;
  $("#nav-cats").innerHTML = data.categories.length ? data.categories.map(function (c) {
    var cnt = data.links.filter(function (l) { return l.categoryId === c.id; }).length;
    return '<button class="nav-item" data-act="view" data-view="cat:' + esc(c.id) + '" aria-current="' + (ui.view === "cat:" + c.id) + '" style="--c:' + c.color + '"><span class="dot"></span><span class="label">' + esc(c.name) + '</span><span class="count">' + cnt + '</span></button>';
  }).join("") : '<div class="nav-empty">Nenhuma coleção ainda.</div>';
  var tc = tagCounts();
  $("#tags-group").hidden = tc.length === 0;
  $("#tagcloud").innerHTML = tc.slice(0, 30).map(function (t) {
    return '<button class="tag" data-act="tag" data-tag="' + esc(t[0]) + '" aria-pressed="' + (ui.tag === t[0]) + '" title="' + plural(t[1], "link", "links") + '">#' + esc(t[0]) + '</button>';
  }).join("");
}
function actionsHTML() {
  return '<div class="actions">' +
    '<button class="ib" data-act="copy" title="Copiar link" aria-label="Copiar link">' + I.copy + '</button>' +
    '<button class="ib" data-act="edit" title="Editar" aria-label="Editar">' + I.edit + '</button>' +
    '<button class="ib del" data-act="del" title="Remover" aria-label="Remover">' + I.trash + '</button>' +
  '</div>';
}
function starHTML(l) {
  var lbl = l.favorite ? "Tirar dos favoritos" : "Favoritar";
  return '<button class="ib star" data-act="fav" aria-pressed="' + !!l.favorite + '" title="' + lbl + '" aria-label="' + lbl + '">' + I.star + '</button>';
}
function ghLink(href, label) { return '<a class="mini" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>'; }
function repoHTML(l) {
  var base = repoUrl(l.repo);
  var meta = (l.language ? '<span class="lang"><i></i>' + esc(l.language) + '</span>' : '') +
    (l.version ? '<span class="ver" title="Versão que você acompanha">' + I.tagi + esc(l.version) + '</span>' : '');
  return '<div class="gh">' + (meta ? '<div class="gh-meta">' + meta + '</div>' : '') +
    '<div class="gh-links">' + ghLink(base + "/releases", "Lançamentos") + ghLink(base + "/commits", "Commits") + ghLink(base + "/issues", "Issues") + '</div></div>';
}
function iconSrc(l) { return settings.favicons !== false ? ICONS[L.iconKey(l)] || "" : ""; }
function cardHTML(l) {
  var c = catById(l.categoryId), host = l.repo || hostOf(l.url), name = l.title || host;
  var src = iconSrc(l);
  var tile = src ? '<img src="' + esc(src) + '" alt="">' : l.repo ? I.branch : esc(name.trim().charAt(0).toUpperCase());
  var monoCls = src ? " img" + (l.repo ? " avatar" : "") : "";
  var color = c ? c.color : "var(--muted)";
  var tags = (l.tags || []).map(function (t) { return '<button class="tag" data-act="tag" data-tag="' + esc(t) + '" aria-pressed="' + (ui.tag === t) + '">#' + esc(t) + '</button>'; }).join("");
  if (prefs.layout === "rows") {
    return '<article class="row" style="--c:' + color + '" data-id="' + esc(l.id) + '">' +
      '<div class="mono sm' + monoCls + '" aria-hidden="true">' + tile + '</div>' +
      '<div class="head"><a class="title" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(name) + '</a><div class="domain" title="' + esc(l.url) + '">' + esc(host) + '</div></div>' +
      '<span class="pill"><span class="dot"></span>' + esc(c ? c.name : "Sem coleção") + '</span>' +
      '<span class="date">' + fmtDate(l.createdAt) + '</span>' + starHTML(l) + actionsHTML() + '</article>';
  }
  return '<article class="card" style="--c:' + color + '" data-id="' + esc(l.id) + '">' +
    '<div class="mono' + monoCls + '" aria-hidden="true">' + tile + '</div>' +
    '<div class="head"><a class="title" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(name) + '</a><div class="domain" title="' + esc(l.url) + '">' + esc(host) + '</div></div>' +
    starHTML(l) +
    (l.description ? '<p class="desc">' + esc(l.description) + '</p>' : '') +
    (tags ? '<div class="tags">' + tags + '</div>' : '') +
    (l.repo ? repoHTML(l) : '') +
    '<div class="foot"><span class="pill" title="Adicionado em ' + fmtDate(l.createdAt) + '"><span class="dot"></span>' + esc(c ? c.name : "Sem coleção") + '</span>' + actionsHTML() + '</div>' +
  '</article>';
}
function renderCalc() {
  var r = L.tryCalc(ui.q);
  $("#calc").innerHTML = r === null ? "" : '<div class="tip" style="margin:16px 0 0"><p><strong>' + esc(ui.q.replace(/=+\s*$/, "").trim()) + ' = ' + esc(r) + '</strong></p><button class="btn sm" data-act="copy-calc" data-v="' + esc(r) + '">Copiar resultado</button></div>';
}
function renderMain() {
  var title = ui.view === "all" ? "Todos os links" : ui.view === "fav" ? "Favoritos" : ui.view === "gh" ? "Projetos do GitHub" : ui.view === "none" ? "Sem coleção" : (catById(ui.view.slice(4)) || {}).name || "Todos os links";
  $("#vh-title").textContent = title;
  var Ls = visibleLinks();
  $("#vh-n").textContent = ui.view === "gh" ? plural(Ls.length, "projeto", "projetos") : plural(Ls.length, "link", "links");
  $("#vh-tip").innerHTML = (ui.view === "gh" && prefs.ghTip !== false) ? '<div class="tip"><p><strong>Dica:</strong> para receber aviso de versão nova por e-mail, abra o projeto no GitHub e use Watch, depois Custom, depois Releases.</p><button class="btn sm" data-act="hide-tip">Entendi</button></div>' : "";
  var chips = "";
  if (ui.tag) chips += '<span class="chip">#' + esc(ui.tag) + '<button data-act="clear-tag" aria-label="Tirar filtro de tag">' + I.x + '</button></span> ';
  if (ui.q.trim() && !L.looksLikeMath(ui.q)) chips += '<span class="chip">“' + esc(trunc(ui.q.trim(), 30)) + '”<button data-act="clear-q" aria-label="Limpar busca">' + I.x + '</button></span>';
  $("#vh-chips").innerHTML = chips;
  var unc = data.links.filter(function (l) { return !catById(l.categoryId); }).length;
  $("#vh-ai").innerHTML = (aiOn && unc && (ui.view === "all" || ui.view === "none")) ? '<button class="btn ai sm" data-act="ai-organize">' + I.spark + '<span>Organizar ' + plural(unc, "link sem coleção", "links sem coleção") + ' com IA</span></button>' : "";
  var list = $("#list");
  list.className = "list" + (prefs.layout === "rows" ? " rows" : "");
  if (!Ls.length) {
    var msg;
    if (ui.view === "gh" && !ui.q.trim() && !ui.tag) msg = "<strong>Nenhum projeto seguido ainda</strong>Cole o endereço de um repositório no campo lá em cima, ou só dono/projeto, como lucide-icons/lucide.";
    else if (!data.links.length) msg = "<strong>Nenhum link salvo ainda</strong>Cole um endereço no campo lá em cima e aperte Enter.";
    else if (ui.q.trim() || ui.tag) msg = "<strong>Nada encontrado</strong>Tente outra palavra ou limpe os filtros.";
    else if (ui.view === "fav") msg = "<strong>Nenhum favorito</strong>Clique na estrela de um link para ele aparecer aqui.";
    else msg = "<strong>Coleção vazia</strong>Cole um link no campo lá em cima: ele já entra nesta coleção.";
    list.innerHTML = '<div class="empty">' + msg + '</div>';
  } else list.innerHTML = Ls.map(cardHTML).join("");
  $("#sort").value = prefs.sort;
  document.querySelectorAll('[data-act="layout"]').forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.layout === prefs.layout)); });
  renderCalc();
}
function render() { renderSide(); renderMain(); }

/* ---------- toast ---------- */
var toastTimer = null;
function toast(msg, action) {
  var r = $("#toast-root");
  r.innerHTML = '<div class="toast"><span>' + esc(msg) + '</span>' + (action ? '<button type="button" id="toast-act">' + esc(action.label) + '</button>' : '') + '</div>';
  if (action) $("#toast-act").onclick = function () { r.innerHTML = ""; action.run(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { r.innerHTML = ""; }, action ? 6000 : 2600);
}

/* ---------- IA ---------- */
function aiErrorText(res) {
  var code = (res && res.code) || "";
  if (code === "no_key") return "Coloque sua chave do Gemini em Configurações para usar a IA.";
  if (code === "bad_key") return "A chave do Gemini foi recusada. Confira em Configurações.";
  if (code === "rate_limited") return "Muitas consultas seguidas ao Gemini. Espere um pouco e tente de novo.";
  if (code === "network") return "Sem conexão com o Gemini agora. Confira a internet.";
  if (code === "empty") return "A IA não devolveu uma sugestão. Tente de novo ou preencha à mão.";
  if (code === "model") return "Nenhum modelo do Gemini respondeu. Tente de novo mais tarde.";
  return "Não deu para consultar a IA agora. Preencha à mão ou tente de novo.";
}
function aiClassify(items) {
  return api.aiClassify(items).then(function (res) {
    if (!res || !res.ok) throw res || { code: "api" };
    return res.items;
  });
}
function organizeIds(ids) {
  var items = ids.map(function (id) { var l = findLink(id); return l ? { url: l.url, title: l.title, description: l.description } : null; });
  var valid = []; var map = [];
  items.forEach(function (it, i) { if (it) { valid.push(it); map.push(ids[i]); } });
  if (!valid.length) return Promise.resolve(0);
  return aiClassify(valid).then(function (arr) {
    var n = 0;
    arr.forEach(function (r, i) { var l = findLink(map[i]); if (l && r && L.applyAIToLink(data, l, r)) n++; });
    return n;
  });
}
function runOrganize(btn) {
  var ids = data.links.filter(function (l) { return !catById(l.categoryId); }).map(function (l) { return l.id; });
  if (!ids.length || !aiOn) return;
  var snap = JSON.stringify({ categories: data.categories, links: data.links });
  btn.disabled = true; btn.setAttribute("aria-busy", "true"); btn.querySelector("span").textContent = "Organizando…";
  organizeIds(ids).then(function (n) {
    commit();
    toast(n ? plural(n, "link organizado", "links organizados") + " pela IA" : "A IA não conseguiu organizar esses links", n ? { label: "Desfazer", run: function () { var s = JSON.parse(snap); data.categories = s.categories; data.links = s.links; commit(); } } : null);
  }, function (err) { renderMain(); toast(aiErrorText(err)); });
}

/* ---------- modais ---------- */
var modalEl = null, lastFocus = null, modalCleanup = null, settingsOpen = false;
function showModal(html, label) {
  if (modalCleanup) { try { modalCleanup(); } catch (e) {} modalCleanup = null; }
  if (!modalEl) lastFocus = document.activeElement;
  $("#modal-root").innerHTML = '<div class="scrim"><div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(label || "") + '">' + html + '</div></div>';
  modalEl = $("#modal-root .scrim");
  modalEl.addEventListener("mousedown", function (e) { if (e.target === modalEl) closeModal(); });
  var f = modalEl.querySelector("[autofocus]") || modalEl.querySelector("input:not([type=checkbox]):not([readonly]), textarea:not([readonly]), select");
  if (f) f.focus();
  return modalEl;
}
function closeModal() {
  if (modalCleanup) { try { modalCleanup(); } catch (e) {} modalCleanup = null; }
  settingsOpen = false;
  $("#modal-root").innerHTML = "";
  if (!modalEl) return;
  modalEl = null;
  if (lastFocus && lastFocus.isConnected && lastFocus.focus) lastFocus.focus();
}
function catOptions(selected) {
  return '<option value="">Sem coleção</option>' + data.categories.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === selected ? " selected" : "") + '>' + esc(c.name) + '</option>'; }).join("");
}

function openLinkModal(existing, prefill) {
  var isEdit = !!existing;
  var editId = existing ? existing.id : null;
  var l = existing ? { url: existing.url, title: existing.title, description: existing.description, categoryId: existing.categoryId, tags: (existing.tags || []).slice(), favorite: existing.favorite, language: existing.language || "", version: existing.version || "" }
    : { url: prefill || "", title: "", description: "", categoryId: ui.view.indexOf("cat:") === 0 ? ui.view.slice(4) : "", tags: ui.tag ? [ui.tag] : [], favorite: ui.view === "fav", language: "", version: "" };
  var all = tagCounts().map(function (t) { return t[0]; }).slice(0, 18);
  var m = showModal(
    '<form id="lf" novalidate>' +
      '<h3>' + (isEdit ? "Editar link" : "Novo link") + '</h3>' +
      '<div class="field"><label for="f-url">Endereço</label><input class="input mono-in" id="f-url" value="' + esc(l.url) + '" placeholder="https://..." ' + (prefill || isEdit ? "" : "autofocus") + '><div class="warn" id="f-url-warn"></div><div class="hint" id="f-page" style="margin:0"></div></div>' +
      '<div class="ai-row ai-only"><button type="button" class="btn ai sm" data-m="ai">' + I.spark + '<span>Sugerir com IA</span></button>' +
        '<label class="check ai-auto"><input type="checkbox" id="f-auto"' + (prefs.autoAI !== false ? " checked" : "") + '> Sugerir sozinho ao adicionar</label>' +
        '<span class="ai-msg" id="ai-msg" role="status"></span></div>' +
      '<div class="field"><label for="f-title">Nome</label><input class="input" id="f-title" value="' + esc(l.title) + '" placeholder="Como você vai reconhecer este link" ' + (prefill && !isEdit ? "autofocus" : "") + '></div>' +
      '<div class="field"><label for="f-desc">Para que serve <span class="opt">(opcional)</span></label><textarea class="input" id="f-desc" rows="2" placeholder="Uma frase curta para lembrar por que salvou">' + esc(l.description) + '</textarea></div>' +
      '<div class="two" id="f-repo"' + (parseRepo(normUrl(l.url) || "") ? "" : " hidden") + '>' +
        '<div class="field"><label for="f-lang">Linguagem <span class="opt">(opcional)</span></label><input class="input" id="f-lang" value="' + esc(l.language) + '" placeholder="ex.: TypeScript"></div>' +
        '<div class="field"><label for="f-ver">Versão que você acompanha <span class="opt">(opcional)</span></label><input class="input mono-in" id="f-ver" value="' + esc(l.version) + '" placeholder="ex.: v2.4.0"></div>' +
      '</div>' +
      '<div class="two">' +
        '<div class="field"><label for="f-cat">Coleção</label><select class="input" id="f-cat">' + catOptions(l.categoryId) + '<option value="__new">+ Nova coleção…</option></select><input class="input" id="f-newcat" placeholder="Nome da nova coleção" hidden></div>' +
        '<div class="field"><label for="f-tags">Tags <span class="opt">(separe com vírgula)</span></label><input class="input" id="f-tags" value="' + esc(l.tags.join(", ")) + '" placeholder="ex.: fontes, ícones"></div>' +
      '</div>' +
      (all.length ? '<div class="tag-suggest">' + all.map(function (t) { return '<button type="button" class="tag" data-sugg="' + esc(t) + '" aria-pressed="' + (l.tags.indexOf(t) >= 0) + '">#' + esc(t) + '</button>'; }).join("") + '</div>' : '') +
      '<label class="check"><input type="checkbox" id="f-fav"' + (l.favorite ? " checked" : "") + '>' + I.star + ' Marcar como favorito</label>' +
      '<div class="modal-foot">' +
        (isEdit ? '<button type="button" class="btn danger" data-m="del" style="margin-right:auto">Remover</button>' : '') +
        '<button type="button" class="btn" data-m="cancel">Cancelar</button>' +
        '<button type="submit" class="btn primary">' + (isEdit ? "Salvar" : "Adicionar") + '</button>' +
      '</div>' +
    '</form>', isEdit ? "Editar link" : "Novo link");
  var url = $("#f-url", m), title = $("#f-title", m), cat = $("#f-cat", m), newcat = $("#f-newcat", m), tags = $("#f-tags", m), warn = $("#f-url-warn", m);
  var lang = $("#f-lang", m), ver = $("#f-ver", m), repoBox = $("#f-repo", m), desc = $("#f-desc", m);
  var aiBtn = $('[data-m="ai"]', m), aiMsg = $("#ai-msg", m);
  var lastGuess = isEdit ? null : "";
  var dirty = { title: false, desc: false, cat: !isEdit && !!l.categoryId, tags: false, lang: false };
  function mark(el) { el.classList.add("ai-filled"); }
  function unmark(el) { el.classList.remove("ai-filled"); }
  function checkUrl() {
    var n = normUrl(url.value);
    warn.textContent = "";
    repoBox.hidden = !parseRepo(n || "");
    if (!n) return null;
    var dup = L.findDuplicate(data, n, editId);
    if (dup) { var c = catById(dup.categoryId); warn.textContent = "Você já salvou este link como “" + (dup.title || hostOf(dup.url)) + "”" + (c ? " em " + c.name : "") + "."; }
    if (!isEdit && (title.value.trim() === "" || title.value === lastGuess)) { lastGuess = guessTitle(n); title.value = lastGuess; }
    return n;
  }
  url.addEventListener("input", checkUrl);
  var pageMsg = $("#f-page", m), pageT = null, pageFor = "", descFromPage = false;
  function shortTitle(t, site) {
    t = String(t || "").trim();
    var parts = t.split(/\s+[|–—·•]\s+|\s+-\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (site && parts.some(function (p) { return p.toLowerCase() === site.toLowerCase(); })) return site;
    var first = parts[0] || t;
    if (first.length > 60 && first.indexOf(": ") > 0) first = first.split(": ")[0];
    return first.slice(0, 80);
  }
  function fetchPage() {
    var n = normUrl(url.value);
    if (isEdit || !n || n === pageFor) return;
    pageFor = n;
    pageMsg.textContent = "Lendo o site…";
    api.pageInfo(n).then(function (info) {
      if (normUrl(url.value) !== n) return;
      if (!info) { pageMsg.textContent = "Não consegui ler o site. Preencha à mão, se quiser."; return; }
      pageMsg.textContent = "Nome e descrição lidos do próprio site" + (info.site ? " (" + info.site + ")" : "") + ".";
      if (info.title && !dirty.title && (title.value.trim() === "" || title.value === lastGuess)) { title.value = parseRepo(n) ? info.title : shortTitle(info.title, info.site); lastGuess = title.value; mark(title); }
      if (info.description && !dirty.desc && !desc.value.trim()) { desc.value = info.description.slice(0, 200); descFromPage = true; mark(desc); }
      if (info.language && !dirty.lang && !lang.value.trim() && parseRepo(n)) { lang.value = info.language; mark(lang); }
    });
  }
  url.addEventListener("input", function () { clearTimeout(pageT); pageT = setTimeout(fetchPage, 700); });
  if (prefill) { checkUrl(); title.select(); }
  title.addEventListener("input", function () { dirty.title = true; unmark(title); });
  desc.addEventListener("input", function () { dirty.desc = true; descFromPage = false; unmark(desc); });
  lang.addEventListener("input", function () { dirty.lang = true; unmark(lang); });
  newcat.addEventListener("input", function () { dirty.cat = true; unmark(newcat); });
  cat.addEventListener("change", function () { dirty.cat = true; unmark(cat); unmark(newcat); newcat.hidden = cat.value !== "__new"; if (!newcat.hidden) newcat.focus(); });
  function syncSugg() { var arr = parseTags(tags.value); m.querySelectorAll("[data-sugg]").forEach(function (b) { b.setAttribute("aria-pressed", String(arr.indexOf(b.dataset.sugg) >= 0)); }); }
  tags.addEventListener("input", function () { dirty.tags = true; unmark(tags); syncSugg(); });
  $("#f-auto", m).addEventListener("change", function (e) { savePrefs({ autoAI: e.target.checked }); });

  var aiRun = 0, aiRan = false;
  modalCleanup = function () { aiRun++; };
  function runAI() {
    if (!aiOn) return;
    var n = normUrl(url.value);
    if (!n) { aiMsg.textContent = "Coloque o endereço primeiro."; url.focus(); return; }
    var my = ++aiRun;
    aiRan = true;
    aiBtn.disabled = true; aiBtn.setAttribute("aria-busy", "true"); aiBtn.querySelector("span").textContent = "Analisando o link…";
    aiMsg.textContent = "";
    aiClassify([{ url: n, title: dirty.title ? title.value.trim() : "", description: desc.value.trim() }]).then(function (arr) {
      if (my !== aiRun) return;
      var r = arr[0] || {}, notes = [];
      if (r.title && !dirty.title && (title.value.trim() === "" || title.value === lastGuess)) { title.value = String(r.title).slice(0, 80); lastGuess = title.value; mark(title); }
      if (r.description && !dirty.desc && (!desc.value.trim() || descFromPage)) { desc.value = String(r.description).slice(0, 200); descFromPage = false; mark(desc); }
      if (r.language && !dirty.lang && !lang.value.trim() && parseRepo(n)) { lang.value = String(r.language).slice(0, 30); mark(lang); }
      if (r.collection && !dirty.cat) {
        var rc = L.resolveCollection(data, r.collection);
        if (rc && rc.id) { cat.value = rc.id; newcat.hidden = true; mark(cat); }
        else if (rc) { cat.value = "__new"; newcat.hidden = false; newcat.value = rc.newName; mark(cat); mark(newcat); notes.push("Ela sugeriu criar a coleção “" + rc.newName + "”."); }
      }
      var t = parseTags((r.tags || []).join(","));
      if (t.length && !dirty.tags) { tags.value = parseTags((ui.tag && !isEdit ? [ui.tag] : []).concat(t).join(",")).join(", "); syncSugg(); mark(tags); }
      aiMsg.textContent = (r.confidence === "baixa" ? "A IA não conhece bem este site e deduziu pelo endereço. Confira antes de salvar." : "Sugestão da IA aplicada nos campos destacados. Confira e salve.") + (notes.length ? " " + notes.join(" ") : "");
    }, function (err) {
      if (my !== aiRun) return;
      aiMsg.textContent = aiErrorText(err);
    }).then(function () {
      if (my !== aiRun) return;
      aiBtn.disabled = false; aiBtn.removeAttribute("aria-busy"); aiBtn.querySelector("span").textContent = "Sugerir de novo";
    });
  }
  url.addEventListener("change", function () { if (!isEdit && !aiRan && aiOn && prefs.autoAI !== false && normUrl(url.value)) runAI(); });
  m.addEventListener("click", function (e) {
    var s = e.target.closest("[data-sugg]");
    if (s) { var t = s.dataset.sugg, arr = parseTags(tags.value); arr = arr.indexOf(t) >= 0 ? arr.filter(function (x) { return x !== t; }) : arr.concat(t); tags.value = arr.join(", "); syncSugg(); return; }
    var b = e.target.closest("[data-m]");
    if (!b) return;
    if (b.dataset.m === "cancel") closeModal();
    if (b.dataset.m === "del") { closeModal(); var cur = findLink(editId); if (cur) deleteLink(cur); }
    if (b.dataset.m === "ai") runAI();
  });
  if (!isEdit && prefill) fetchPage();
  if (!isEdit && prefill && aiOn && prefs.autoAI !== false) runAI();
  $("#lf", m).addEventListener("submit", function (e) {
    e.preventDefault();
    aiRun++;
    var n = normUrl(url.value);
    if (!n) { warn.textContent = "Esse endereço não parece um link. Exemplo: https://site.com"; url.focus(); return; }
    var categoryId = cat.value;
    if (categoryId === "__new") { var nm = newcat.value.trim(); if (!nm) { newcat.focus(); return; } categoryId = ensureCategory(nm).id; }
    var rp = parseRepo(n);
    var rec = { url: n, title: title.value.trim() || guessTitle(n) || hostOf(n), description: desc.value.trim(), categoryId: categoryId, tags: parseTags(tags.value), favorite: $("#f-fav", m).checked,
      repo: rp, language: rp ? lang.value.trim().slice(0, 30) : "", version: rp ? ver.value.trim().slice(0, 40) : "" };
    if (isEdit) {
      var cur = findLink(editId);
      if (cur) Object.assign(cur, rec); else data.links.unshift(Object.assign({ id: editId, createdAt: new Date().toISOString() }, rec));
      closeModal(); commit(); toast("Alterações salvas");
    } else {
      data.links.unshift(Object.assign({ id: uid("l"), createdAt: new Date().toISOString() }, rec));
      $("#quick-in").value = ""; ui.draft = "";
      closeModal(); commit(); toast("Link adicionado");
    }
  });
}

function deleteLink(link) {
  var i = data.links.indexOf(link);
  if (i < 0) return;
  data.links.splice(i, 1);
  commit();
  toast("“" + trunc(link.title || hostOf(link.url), 36) + "” removido", { label: "Desfazer", run: function () { data.links.splice(Math.min(i, data.links.length), 0, link); commit(); } });
}

var confirmCat = null;
function catsHTML() {
  return '<h3>Coleções</h3>' +
    '<p class="hint">Renomeie, troque a cor ou apague. Links de uma coleção apagada vão para “Sem coleção”.</p>' +
    (data.categories.length ? data.categories.map(function (c) {
      var cnt = data.links.filter(function (l) { return l.categoryId === c.id; }).length;
      return '<div class="cat-row" data-cid="' + esc(c.id) + '">' +
        '<span class="dot" style="--c:' + c.color + '"></span>' +
        '<input class="input" data-cm="name" value="' + esc(c.name) + '" aria-label="Nome da coleção">' +
        '<div class="swatches">' + COLORS.map(function (col) { return '<button type="button" class="sw" style="--c:' + col + '" data-cm="color" data-color="' + col + '" aria-pressed="' + (col === c.color) + '" aria-label="Usar esta cor"></button>'; }).join("") + '</div>' +
        '<span class="count">' + plural(cnt, "link", "links") + '</span>' +
        '<button type="button" class="ib del" data-cm="del" aria-label="Apagar coleção" title="Apagar coleção">' + I.trash + '</button>' +
        (confirmCat === c.id ? '<div class="confirm">Apagar “' + esc(c.name) + '”?<button type="button" class="btn" data-cm="no">Cancelar</button><button type="button" class="btn danger solid" data-cm="yes">Apagar</button></div>' : '') +
      '</div>';
    }).join("") : '<p class="hint">Você ainda não tem coleções.</p>') +
    '<form class="cat-new" id="cat-new"><input class="input" id="cat-new-name" placeholder="Nome da nova coleção" aria-label="Nome da nova coleção"><button class="btn primary" type="submit">Criar</button></form>' +
    '<div class="modal-foot"><button type="button" class="btn" data-cm="close">Fechar</button></div>';
}
function openCatsModal(focusNew) {
  confirmCat = null;
  var m = showModal('<div id="cats-body">' + catsHTML() + '</div>', "Coleções");
  var body = $("#cats-body", m);
  function redraw(focusSel) { body.innerHTML = catsHTML(); if (focusSel) { var f = $(focusSel, body); if (f) f.focus(); } }
  if (focusNew) $("#cat-new-name", body).focus();
  body.addEventListener("click", function (e) {
    var b = e.target.closest("[data-cm]"); if (!b) return;
    var row = b.closest("[data-cid]"), c = row ? catById(row.dataset.cid) : null;
    switch (b.dataset.cm) {
      case "color": if (c) { c.color = b.dataset.color; commit(); redraw(); } break;
      case "del":
        if (!c) break;
        if (data.links.some(function (l) { return l.categoryId === c.id; })) { confirmCat = c.id; redraw('[data-cid="' + c.id + '"] [data-cm="yes"]'); }
        else { removeCat(c); redraw(); }
        break;
      case "yes": if (c) removeCat(c); confirmCat = null; redraw(); break;
      case "no": confirmCat = null; redraw(); break;
      case "close": closeModal(); break;
    }
  });
  body.addEventListener("change", function (e) {
    if (e.target.dataset.cm !== "name") return;
    var c = catById(e.target.closest("[data-cid]").dataset.cid), v = e.target.value.trim();
    if (!c) return;
    if (!v) { e.target.value = c.name; return; }
    if (v !== c.name) { c.name = v; commit(); }
  });
  body.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.dataset.cm === "name") { e.preventDefault(); e.target.blur(); } });
  body.addEventListener("submit", function (e) {
    e.preventDefault();
    var inp = $("#cat-new-name", body), v = inp.value.trim();
    if (!v) { inp.focus(); return; }
    ensureCategory(v); commit(); redraw("#cat-new-name");
  });
}
function removeCat(c) {
  data.categories = data.categories.filter(function (x) { return x.id !== c.id; });
  data.links.forEach(function (l) { if (l.categoryId === c.id) l.categoryId = ""; });
  if (ui.view === "cat:" + c.id) ui.view = "all";
  commit();
}

function openIOModal() {
  var json = JSON.stringify({ version: 1, categories: data.categories, links: data.links }, null, 2);
  var m = showModal(
    '<h3>Importar e exportar</h3>' +
    '<section><h4>Adicionar vários de uma vez</h4><p class="hint">Cole uma lista de links (um por linha ou misturados num texto) ou um backup. Para trazer links da página no Claude, copie o backup de lá em “Importar e exportar” e cole aqui.</p>' +
      '<div class="field"><textarea class="input mono-in" id="imp" rows="5" placeholder="https://exemplo.com&#10;https://outro-site.com" autofocus></textarea></div>' +
      '<div class="two"><div class="field"><label for="imp-cat">Coleção para os links novos</label><select class="input" id="imp-cat">' + catOptions(ui.view.indexOf("cat:") === 0 ? ui.view.slice(4) : "") + '</select></div>' +
      '<div class="field" style="justify-content:flex-end"><button class="btn primary" type="button" data-io="import">Importar</button></div></div>' +
      '<label class="check ai-only" style="margin-bottom:10px"><input type="checkbox" id="imp-ai" checked> Organizar os links novos com IA (coleção, tags e descrição)</label>' +
      '<p class="hint" id="imp-msg" role="status"></p></section>' +
    '<section><h4>Backup</h4><p class="hint">Copie e guarde este texto. Colando ele no campo acima, seus links e coleções voltam.</p>' +
      '<div class="field"><textarea class="input mono-in" rows="5" readonly aria-label="Backup em JSON">' + esc(json) + '</textarea></div>' +
      '<button class="btn" type="button" data-io="copy">Copiar backup</button></section>' +
    '<div class="modal-foot"><button type="button" class="btn" data-io="close">Fechar</button></div>', "Importar e exportar");
  m.addEventListener("click", function (e) {
    var b = e.target.closest("[data-io]"); if (!b) return;
    if (b.dataset.io === "close") closeModal();
    if (b.dataset.io === "copy") api.copyText(json).then(function () { toast("Backup copiado"); });
    if (b.dataset.io === "import") {
      var txt = $("#imp", m).value, msg = $("#imp-msg", m);
      var res = importText(txt, $("#imp-cat", m).value);
      if (res.added === 0 && res.skipped === 0) { msg.textContent = "Não encontrei nenhum link nesse texto."; return; }
      var summary = plural(res.added, "link importado", "links importados") + (res.skipped ? ", " + plural(res.skipped, "já existia", "já existiam") : "") + ".";
      $("#imp", m).value = "";
      var aiBox = $("#imp-ai", m);
      if (res.added && res.kind === "urls" && aiOn && aiBox && aiBox.checked) {
        commit();
        b.disabled = true; msg.textContent = summary + " Organizando com IA…";
        organizeIds(res.ids).then(function (n) { msg.textContent = summary + " A IA organizou " + plural(n, "link", "links") + "."; commit(); },
          function (err) { msg.textContent = summary + " " + aiErrorText(err); }).then(function () { b.disabled = false; });
      } else {
        msg.textContent = summary;
        if (res.added) commit();
      }
    }
  });
}
function importText(txt, categoryId) {
  var added = 0, skipped = 0, ids = [];
  var keys = {}; data.links.forEach(function (l) { keys[urlKey(l.url)] = 1; });
  var parsed = L.readJSON(txt);
  if (parsed && Array.isArray(parsed.links)) {
    var clean = L.sanitize(parsed), map = {};
    clean.categories.forEach(function (c) { map[c.id] = ensureCategory(c.name).id; });
    clean.links.forEach(function (l) {
      var k = urlKey(l.url);
      if (keys[k]) { skipped++; return; }
      keys[k] = 1; added++;
      l.id = uid("l"); l.categoryId = map[l.categoryId] || "";
      data.links.push(l);
    });
    return { added: added, skipped: skipped, kind: "backup", ids: [] };
  }
  var found = String(txt || "").match(/(?:https?:\/\/|www\.)[^\s<>"'()\[\]]+/gi) || [];
  var now = Date.now();
  found.forEach(function (raw, i) {
    var n = normUrl(raw.replace(/[.,;:!?]+$/, ""));
    if (!n) return;
    var k = urlKey(n);
    if (keys[k]) { skipped++; return; }
    keys[k] = 1; added++;
    var nl = { id: uid("l"), url: n, title: guessTitle(n) || hostOf(n), description: "", categoryId: categoryId || "", tags: [], favorite: false, createdAt: new Date(now - i).toISOString(), repo: parseRepo(n), language: "", version: "" };
    data.links.unshift(nl); ids.push(nl.id);
  });
  return { added: added, skipped: skipped, kind: "urls", ids: ids };
}

/* ---------- configurações ---------- */
function sw(id, checked) { return '<label class="switch"><input type="checkbox" id="' + id + '"' + (checked ? " checked" : "") + '><i></i></label>'; }
function openSettings() {
  var s = settings;
  var lay = { w: Number(s.notchW) || 780, h: Number(s.notchH) || 500 };
  var posName = function (k) { var f = L.POSITIONS.find(function (p) { return p[0] === k; }); return f ? f[1] : ""; };
  var m = showModal(
    '<h3>Configurações</h3>' +
    '<section><h4>Notch</h4><div id="s-nstatus"></div>' +
      '<div class="pos-wrap"><div class="screen" role="group" aria-label="Posição do notch">' + L.POSITIONS.map(function (p) {
        var parts = p[0].split("-");
        return '<button type="button" class="pp ' + parts[0] + ' ' + parts[1] + '" data-pos="' + p[0] + '" aria-pressed="' + ((s.notchPos || "top-center") === p[0]) + '" title="' + p[1] + '" aria-label="' + p[1] + '"></button>';
      }).join("") + '</div>' +
      '<div class="pos-label" id="s-posname">' + esc(posName(s.notchPos || "top-center")) + '<span>Clique num lugar da tela para fixar o notch. Embaixo, ele fica logo acima da barra de tarefas.</span></div></div>' +
      '<div class="set-row" id="s-disp-row" hidden><div class="txt"><strong>Tela</strong><span>Em qual monitor o notch aparece.</span></div><select class="input" id="s-disp" style="width:auto"></select></div>' +
      '<div class="set-row" id="s-edge-row"' + (/center|middle/.test(s.notchPos || "top-center") ? " hidden" : "") + ' style="display:block"><div class="txt" style="margin-bottom:6px"><strong>Distância da borda</strong><span>Afaste o notch do canto para ele não cobrir os botões de minimizar e fechar das janelas.</span></div>' +
        '<div class="range-row"><label for="s-edge">Distância</label><input type="range" id="s-edge" min="0" max="800" step="10" value="' + (s.notchEdge == null ? 160 : Number(s.notchEdge)) + '"><output id="s-edgev">' + (s.notchEdge == null ? 160 : Number(s.notchEdge)) + ' px</output></div></div>' +
      '<h5 class="subh">Quando atrapalhar</h5>' +
      '<p class="hint">Para o notch não ficar na frente das abas do navegador ou dos botões das janelas.</p>' +
      '<div class="modecards" id="s-mode">' + L.NOTCH_MODES.map(function (o) {
        return '<button type="button" class="modecard" data-mode="' + o[0] + '" aria-pressed="' + ((s.notchMode || "fixed") === o[0]) + '"><span class="mc-art mc-' + o[0] + '"><i></i></span><strong>' + o[1] + '</strong><span>' + o[2] + '</span></button>';
      }).join("") + '</div>' +
      '<div id="s-when-wrap"' + (/discreet|hidden/.test(s.notchMode || "") ? "" : " hidden") + '>' +
        '<div class="set-row"><div class="txt"><strong>Recolher quando</strong><span>Fora disso, ele fica normal.</span></div><select class="input" id="s-when" style="width:auto">' +
          L.NOTCH_WHEN.map(function (o) { return '<option value="' + o[0] + '"' + ((s.notchWhen || "maximized") === o[0] ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select></div>' +
        '<div class="set-row" id="s-apps-row" style="display:block"' + ((s.notchWhen || "maximized") === "apps" ? "" : " hidden") + '><div class="txt" style="margin-bottom:6px"><strong>Apps</strong><span>Nomes dos programas, separados por vírgula. Já vem com os navegadores.</span></div>' +
          '<input class="input mono-in" id="s-apps" value="' + esc(s.notchApps == null ? L.DEFAULT_APPS : s.notchApps) + '" spellcheck="false"></div>' +
      '</div>' +
      '<p class="hint" id="s-reserve-note"' + ((s.notchMode || "") === "reserve" ? "" : " hidden") + ' style="margin-top:8px">A faixa ocupa a borda inteira da tela, como a barra de tarefas. Use uma pílula pequena ou fina para perder menos espaço.</p>' +
      '<h5 class="subh">Estilo</h5>' +
      '<div class="set-row"><div class="txt"><strong>Tema</strong><span>"Do sistema" acompanha o modo claro ou escuro do Windows.</span></div><div class="segbtn" id="s-theme">' +
        L.NOTCH_THEMES.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + ((s.notchTheme || "dark") === o[0]) + '">' + o[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="set-row"><div class="txt"><strong>Formato</strong><span>Colado na borda, como um notch, ou solto, como uma ilha.</span></div><div class="segbtn" id="s-shape">' +
        [["attached", "Colado na borda"], ["floating", "Flutuante"]].map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + ((s.notchShape || "attached") === o[0]) + '">' + o[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="set-row"><div class="txt"><strong>Conteúdo da pílula</strong><span>Música, Pomodoro e avisos aparecem sempre.</span></div><div class="segbtn" id="s-idle">' +
        L.NOTCH_IDLE.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + ((s.notchIdle || "auto") === o[0]) + '">' + o[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="set-row"><div class="txt"><strong>Abrir com</strong><span>Com clique, ele não abre sem querer quando o mouse passa por cima.</span></div><div class="segbtn" id="s-trigger">' +
        [["hover", "Passar o mouse"], ["click", "Clique"]].map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + ((s.notchTrigger || "hover") === o[0]) + '">' + o[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="set-row" style="display:block"><div class="txt" style="margin-bottom:6px"><strong>Ajustes finos</strong><span>Espera antes de abrir ao passar o mouse, e transparência da pílula parada.</span></div>' +
        '<div class="range-row"><label for="s-delay">Espera</label><input type="range" id="s-delay" min="0" max="1000" step="50" value="' + (s.notchDelay == null ? 70 : Number(s.notchDelay)) + '"><output id="s-delayv">' + (s.notchDelay == null ? 70 : Number(s.notchDelay)) + ' ms</output></div>' +
        '<div class="range-row"><label for="s-op">Opacidade</label><input type="range" id="s-op" min="30" max="100" step="5" value="' + (s.notchOpacity == null ? 100 : Number(s.notchOpacity)) + '"><output id="s-opv">' + (s.notchOpacity == null ? 100 : Number(s.notchOpacity)) + '%</output></div></div>' +
      '<h5 class="subh">Mais</h5>' +
      '<div class="set-row"><div class="txt"><strong>Controle de mídia</strong><span>Mostra o que está tocando (Spotify, YouTube, players) na pílula e na aba Mídia do notch.</span></div>' + sw("s-media", s.media !== false) + '</div>' +
      '<div class="set-row"><div class="txt"><strong>Esconder em tela cheia</strong><span>Some enquanto um jogo, vídeo ou apresentação ocupa a tela, e volta quando você sai.</span></div>' + sw("s-fs", s.hideFullscreen !== false) + '</div>' +
      '<div class="set-row"><div class="txt"><strong>Tamanho da pílula</strong><span>A parte que fica sempre visível. A fina é só uma linha no topo, para quase não aparecer.</span></div><div class="segbtn" id="s-pill">' +
        [["f", "Fina"], ["p", "Pequena"], ["m", "Média"], ["g", "Grande"]].map(function (o) { return '<button type="button" data-pill="' + o[0] + '" aria-pressed="' + ((s.notchPill || "m") === o[0]) + '">' + o[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="set-row" style="display:block"><div class="txt" style="margin-bottom:6px"><strong>Tamanho do painel aberto</strong><span>Ao soltar o controle, o notch abre por um instante para você ver como ficou.</span></div>' +
        '<div class="range-row"><label for="s-w">Largura</label><input type="range" id="s-w" min="560" max="1400" step="20" value="' + lay.w + '"><output id="s-wv">' + lay.w + ' px</output></div>' +
        '<div class="range-row"><label for="s-h">Altura</label><input type="range" id="s-h" min="360" max="900" step="20" value="' + lay.h + '"><output id="s-hv">' + lay.h + ' px</output></div></div>' +
      '<div class="set-row"><div class="txt"><strong>Mostrar o notch</strong><span>Também dá para clicar com o botão direito no notch para mudar posição e tamanho.</span></div>' + sw("s-notch", !!s.notch) + '</div>' +
    '</section>' +
    '<section><h4>Sincronização</h4><div id="s-sync"></div>' +
      '<div class="set-row"><div class="txt"><strong>Sincronizar tarefas</strong><span>A lista de tarefas do notch.</span></div>' + sw("s-stasks", s.syncTasks !== false) + '</div>' +
      '<div class="set-row"><div class="txt"><strong>Sincronizar copiados</strong><span>O que você copia num PC aparece nos outros. Pode incluir coisas sensíveis, como senhas copiadas.</span></div>' + sw("s-sclips", s.syncClips !== false) + '</div>' +
    '</section>' +
    '<section><h4>Aparência</h4>' +
      '<div class="set-row"><div class="txt"><strong>Cor de destaque</strong><span>Vale para a janela e para o notch.</span></div><div class="accents" id="s-acc">' +
        Object.keys(L.ACCENTS).map(function (k) { var a = L.ACCENTS[k]; return '<button type="button" class="acc" data-acc="' + k + '" style="--c:' + a.light + '" title="' + a.name + '" aria-label="' + a.name + '" aria-pressed="' + ((s.accent || "azul") === k) + '"></button>'; }).join("") + '</div></div>' +
      '<div class="set-row"><div class="txt"><strong>Ícones dos sites</strong><span>Busca o ícone de cada site para mostrar nos cartões e no notch.</span></div>' + sw("s-fav", s.favicons !== false) + '</div>' +
    '</section>' +
    '<section><h4>IA com o Gemini</h4>' +
      '<p class="hint">A sugestão de nome, descrição, coleção e tags usa uma chave gratuita do Gemini. Gere a sua em <a class="ext" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">aistudio.google.com/apikey</a>, cole abaixo e clique em Salvar. A chave fica guardada protegida no seu PC.</p>' +
      '<div class="key-row"><input class="input mono-in" id="s-key" type="password" placeholder="' + (s.hasKey ? "Chave salva" : "Cole a chave aqui") + '" autocomplete="off" spellcheck="false">' +
      '<button class="btn primary" type="button" data-s="save-key">Testar e salvar</button>' + (s.hasKey ? '<button class="btn danger" type="button" data-s="del-key">Remover chave</button>' : '') + '</div>' +
      '<p class="ok-msg" id="s-key-ok"></p><p class="warn" id="s-key-warn"></p>' +
      '<div class="set-row"><div class="txt"><strong>Sugerir sozinho ao adicionar</strong><span>Também vale para links salvos pelo notch e pela área de transferência.</span></div>' + sw("s-auto", s.autoAI !== false) + '</div>' +
    '</section>' +
    '<section><h4>Versão</h4><div id="s-upd"></div></section>' +
    '<section><h4>Sistema</h4>' +
      '<div class="set-row"><div class="txt"><strong>Iniciar com o Windows</strong><span>Abre só o notch e o ícone da bandeja, sem a janela.</span></div>' + sw("s-login", !!s.startWithWindows) + '</div>' +
      '<div class="set-row"><div class="txt"><strong>Histórico da área de transferência</strong><span>Guarda os últimos textos copiados. Links copiados podem ser salvos com um clique.</span></div>' + sw("s-clip", !!s.clipEnabled) + '</div>' +
      '<div class="set-row"><div class="txt"><strong>Itens no histórico</strong><span>Os fixados não contam.</span></div><input class="input num" id="s-clipmax" type="number" min="5" max="200" value="' + (Number(s.clipMax) || 40) + '"></div>' +
    '</section>' +
    '<section><h4>Foco (Pomodoro)</h4>' +
      '<div class="set-row"><div class="txt"><strong>Tempo de foco</strong><span>Em minutos.</span></div><input class="input num" id="s-focus" type="number" min="1" max="180" value="' + (Number(s.focusMin) || 25) + '"></div>' +
      '<div class="set-row"><div class="txt"><strong>Tempo de pausa</strong><span>Em minutos.</span></div><input class="input num" id="s-break" type="number" min="1" max="60" value="' + (Number(s.breakMin) || 5) + '"></div>' +
    '</section>' +
    '<section><h4>Atalhos</h4><div class="shortcuts">' +
      '<kbd>Ctrl + Alt + Espaço</kbd><span>Abrir o notch com a busca</span>' +
      '<kbd>Ctrl + Alt + V</kbd><span>Abrir o histórico da área de transferência</span>' +
      '<kbd>Ctrl + Alt + L</kbd><span>Abrir esta janela</span>' +
      '<kbd>/</kbd><span>Buscar aqui na janela</span>' +
      '<kbd>N</kbd><span>Novo link aqui na janela</span>' +
    '</div></section>' +
    '<section><h4>Seus dados</h4><p class="hint">Tudo fica salvo no seu PC, num arquivo dados.json.</p><button class="btn" type="button" data-s="folder">Abrir pasta dos dados</button></section>' +
    '<div class="modal-foot"><button type="button" class="btn" data-s="close">Fechar</button></div>', "Configurações");
  settingsOpen = true;
  renderSyncBox();
  renderUpdBox();
  renderNotchStatus();
  $("#s-sync", m).addEventListener("click", function (e) {
    var b = e.target.closest("[data-sy]"); if (!b) return;
    var k = b.dataset.sy, msg = $("#s-sync-msg", m);
    var say = function (t) { if (msg) msg.textContent = t || ""; };
    if (k === "gh") { syncUi.codeOpen = false; syncUi.reset = false; say(""); api.ghLogin(); }
    if (k === "cancel") { syncUi.codeOpen = false; syncUi.reset = false; say(""); api.ghCancel(); renderSyncBox(); }
    if (k === "copy-login") { api.copyText(b.dataset.v); toast("Código copiado"); }
    if (k === "open-login") api.openUrl(b.dataset.v);
    if (k === "have-code") { syncUi.codeOpen = true; renderSyncBox(); var t = $("#s-paircode", m); if (t) t.focus(); }
    if (k === "use-code") {
      var t = $("#s-paircode", m), v = t ? t.value.trim() : "";
      if (!v) { say("Cole o código do outro aparelho."); return; }
      b.disabled = true; b.textContent = "Conectando…";
      api.ghPair(v).then(function (r) {
        b.disabled = false; b.textContent = "Conectar";
        if (r && r.ok) { syncUi.codeOpen = false; toast("Sincronização ligada"); renderSyncBox(); }
        else say((r && r.error) || "Não deu para conectar.");
      });
    }
    if (k === "reset") {
      if (!syncUi.reset) { syncUi.reset = true; renderSyncBox(); return; }
      syncUi.reset = false; api.ghRecreate();
    }
    if (k === "pair") {
      if (syncUi.pair) { syncUi.pair = null; renderSyncBox(); return; }
      api.ghPairInfo().then(function (r) { if (r && r.ok) { syncUi.pair = r; renderSyncBox(); } });
    }
    if (k === "copy-pair") { api.copyText(syncUi.pair && syncUi.pair.code); toast("Código copiado. Cole no outro aparelho."); }
    if (k === "off") { syncUi.pair = null; api.syncOff().then(function () { toast("Sincronização desligada"); }); }
    if (k === "now") { b.disabled = true; b.textContent = "Sincronizando…"; api.syncNow().then(function (r) { b.disabled = false; b.textContent = "Sincronizar agora"; toast(r && r.ok ? "Sincronizado" : "Não deu para sincronizar agora"); }); }
  });
  $("#s-stasks", m).addEventListener("change", function (e) { api.setSettings({ syncTasks: e.target.checked }); });
  $("#s-sclips", m).addEventListener("change", function (e) { api.setSettings({ syncClips: e.target.checked }); });
  var keyIn = $("#s-key", m), ok = $("#s-key-ok", m), warn = $("#s-key-warn", m);
  m.addEventListener("click", function (e) {
    var b = e.target.closest("[data-s]"); if (!b) return;
    var k = b.dataset.s;
    if (k === "close") closeModal();
    if (k === "folder") api.openDataFolder();
    if (k === "upd-check") api.checkUpdate();
    if (k === "upd-install") api.installUpdate();
    if (k === "upd-page") api.openUrl(lastState && lastState.update && lastState.update.page);
    if (k === "del-key") { api.setKey("").then(function () { toast("Chave removida"); closeModal(); }); }
    if (k === "save-key") {
      var v = keyIn.value.trim();
      ok.textContent = ""; warn.textContent = "";
      if (!v) { warn.textContent = "Cole a chave antes de salvar."; keyIn.focus(); return; }
      b.disabled = true; b.textContent = "Testando…";
      api.setKey(v).then(function (res) {
        b.disabled = false; b.textContent = "Testar e salvar";
        if (res && res.ok) { keyIn.value = ""; keyIn.placeholder = "Chave salva"; ok.textContent = "Chave funcionando" + (res.model ? " (modelo " + res.model + ")" : "") + ". A IA já está ligada."; }
        else warn.textContent = aiErrorText(res);
      });
    }
  });
  function num(id, min, max, key) {
    $(id, m).addEventListener("change", function (e) {
      var v = Math.round(Number(e.target.value));
      if (!isFinite(v)) v = min;
      v = Math.max(min, Math.min(max, v)); e.target.value = v;
      var p = {}; p[key] = v; api.setSettings(p);
    });
  }
  $("#s-auto", m).addEventListener("change", function (e) { savePrefs({ autoAI: e.target.checked }); });
  $("#s-notch", m).addEventListener("change", function (e) { api.setSettings({ notch: e.target.checked }); });
  $("#s-login", m).addEventListener("change", function (e) { api.setSettings({ startWithWindows: e.target.checked }); });
  $("#s-clip", m).addEventListener("change", function (e) { api.setSettings({ clipEnabled: e.target.checked }); });
  num("#s-clipmax", 5, 200, "clipMax"); num("#s-focus", 1, 180, "focusMin"); num("#s-break", 1, 60, "breakMin");
  $(".screen", m).addEventListener("click", function (e) {
    var b = e.target.closest("[data-pos]"); if (!b) return;
    m.querySelectorAll("[data-pos]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    $("#s-posname", m).firstChild.textContent = posName(b.dataset.pos);
    $("#s-edge-row", m).hidden = /center|middle/.test(b.dataset.pos);
    api.setSettings({ notchPos: b.dataset.pos });
  });
  $("#s-mode", m).addEventListener("click", function (e) {
    var b = e.target.closest("[data-mode]"); if (!b) return;
    m.querySelectorAll("[data-mode]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    $("#s-when-wrap", m).hidden = !/discreet|hidden/.test(b.dataset.mode);
    $("#s-reserve-note", m).hidden = b.dataset.mode !== "reserve";
    api.setSettings({ notchMode: b.dataset.mode });
  });
  $("#s-when", m).addEventListener("change", function (e) {
    $("#s-apps-row", m).hidden = e.target.value !== "apps";
    api.setSettings({ notchWhen: e.target.value });
  });
  $("#s-apps", m).addEventListener("change", function (e) { api.setSettings({ notchApps: e.target.value }); });
  [["#s-theme", "notchTheme"], ["#s-shape", "notchShape"], ["#s-idle", "notchIdle"], ["#s-trigger", "notchTrigger"]].forEach(function (r) {
    $(r[0], m).addEventListener("click", function (e) {
      var b = e.target.closest("[data-v]"); if (!b) return;
      $(r[0], m).querySelectorAll("[data-v]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      var p = {}; p[r[1]] = b.dataset.v; api.setSettings(p);
    });
  });
  [["#s-delay", "#s-delayv", "notchDelay", " ms"], ["#s-op", "#s-opv", "notchOpacity", "%"]].forEach(function (r) {
    var inp = $(r[0], m), out = $(r[1], m);
    inp.addEventListener("input", function () { out.textContent = inp.value + r[3]; });
    inp.addEventListener("change", function () { var p = {}; p[r[2]] = Number(inp.value); api.setSettings(p); });
  });
  $("#s-pill", m).addEventListener("click", function (e) {
    var b = e.target.closest("[data-pill]"); if (!b) return;
    m.querySelectorAll("[data-pill]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    api.setSettings({ notchPill: b.dataset.pill });
  });
  $("#s-acc", m).addEventListener("click", function (e) {
    var b = e.target.closest("[data-acc]"); if (!b) return;
    m.querySelectorAll("[data-acc]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    settings.accent = b.dataset.acc; applyAccent();
    api.setSettings({ accent: b.dataset.acc });
  });
  $("#s-fav", m).addEventListener("change", function (e) { settings.favicons = e.target.checked; api.setSettings({ favicons: e.target.checked }); renderMain(); });
  $("#s-fs", m).addEventListener("change", function (e) { api.setSettings({ hideFullscreen: e.target.checked }); });
  $("#s-media", m).addEventListener("change", function (e) { api.setSettings({ media: e.target.checked }); });
  [["#s-w", "#s-wv", "notchW"], ["#s-h", "#s-hv", "notchH"], ["#s-edge", "#s-edgev", "notchEdge"]].forEach(function (r) {
    var inp = $(r[0], m), out = $(r[1], m);
    inp.addEventListener("input", function () { out.textContent = inp.value + " px"; });
    inp.addEventListener("change", function () { var p = {}; p[r[2]] = Number(inp.value); api.setSettings(p); });
  });
  api.getDisplays().then(function (list) {
    if (!list || list.length < 2 || !modalEl) return;
    var sel = $("#s-disp", m); if (!sel) return;
    var cur = String(s.notchDisplay || "primary");
    sel.innerHTML = list.map(function (d) { return '<option value="' + esc(d.id) + '"' + (d.id === cur ? " selected" : "") + '>' + esc(d.label) + '</option>'; }).join("");
    $("#s-disp-row", m).hidden = false;
    sel.addEventListener("change", function () { api.setSettings({ notchDisplay: sel.value }); });
  });
}
function agoTxt(ms) {
  if (!ms) return "nunca";
  var d = (Date.now() - ms) / 1000;
  if (d < 60) return "agora há pouco"; if (d < 3600) return "há " + Math.floor(d / 60) + " min";
  if (d < 86400) return "há " + Math.floor(d / 3600) + " h"; return "há " + Math.floor(d / 86400) + " dias";
}
var syncUi = { codeOpen: false, reset: false, pair: null };
function renderSyncBox() {
  var box = modalEl && $("#s-sync", modalEl); if (!box) return;
  var sy = (lastState && lastState.sync) || { on: false };
  var lg = sy.login || { stage: "idle" };
  var keepMsg = $("#s-sync-msg", box) ? $("#s-sync-msg", box).textContent : "";
  var keepCode = $("#s-paircode", box) ? $("#s-paircode", box).value : "";
  var codeBox = function () {
    return syncUi.codeOpen ? '<div class="paste-code"><textarea class="input mono-in" id="s-paircode" rows="3" placeholder="Cole aqui o código que começa com CAIS1:" spellcheck="false">' + esc(keepCode) + '</textarea>' +
      '<div class="key-row"><button class="btn primary" type="button" data-sy="use-code">Conectar</button><button class="btn" type="button" data-sy="cancel">Cancelar</button></div></div>' : "";
  };
  var html = "";
  if (sy.mode !== "github") {
    if (sy.mode === "folder") {
      html += '<div class="set-row" style="display:block"><div class="txt"><strong>Usando uma pasta</strong><span class="mono-in" style="word-break:break-all">' + esc(sy.dir) + '</span>' +
        '<span>Troque pelo GitHub para não depender do Google Drive para computador.</span></div></div>';
    } else {
      html += '<p class="hint">Mantém links, notas, tarefas e copiados iguais nos seus PCs e no celular. Os dados ficam num gist secreto da sua conta do GitHub, criptografados: só os seus aparelhos conseguem ler.</p>';
    }
    if (lg.stage === "code") {
      html += '<div class="ghlogin"><p>No navegador, entre no GitHub e digite este código:</p><div class="ghcode">' + esc(lg.code) + '</div>' +
        '<p class="hint">Esperando você aprovar…</p>' +
        '<div class="key-row"><button class="btn" type="button" data-sy="copy-login" data-v="' + esc(lg.code) + '">Copiar código</button><button class="btn" type="button" data-sy="open-login" data-v="' + esc(lg.uri) + '">Abrir o GitHub</button><button class="btn" type="button" data-sy="cancel">Cancelar</button></div></div>';
    } else if (lg.stage === "working") {
      html += '<p class="hint">Conectando ao GitHub…</p>';
    } else if (lg.stage === "exists") {
      html += '<div class="ghlogin"><p><strong>A conta ' + esc(lg.user) + ' já tem uma sincronização do Cais.</strong></p>' +
        '<p class="hint">Para usar a mesma, abra Configurações num aparelho já conectado, clique em <strong>Conectar outro aparelho</strong> e cole o código aqui.</p>' +
        (syncUi.codeOpen ? codeBox() : '<div class="key-row"><button class="btn primary" type="button" data-sy="have-code">Colar código</button>' +
          '<button class="btn ' + (syncUi.reset ? "danger solid" : "danger") + '" type="button" data-sy="reset">' + (syncUi.reset ? "Confirmar: apagar a antiga" : "Começar do zero") + '</button>' +
          '<button class="btn" type="button" data-sy="cancel">Cancelar</button></div>') +
        (syncUi.reset ? '<p class="warn">Apaga a sincronização antiga no GitHub. Os dados deste PC continuam aqui, e os outros aparelhos vão precisar conectar de novo.</p>' : '') + '</div>';
    } else {
      if (lg.stage === "error" && lg.error) keepMsg = lg.error;
      html += syncUi.codeOpen ? codeBox() :
        '<div class="key-row"><button class="btn primary" type="button" data-sy="gh">Entrar com o GitHub</button><button class="btn" type="button" data-sy="have-code">Tenho um código</button>' +
        (sy.mode === "folder" ? '<button class="btn danger" type="button" data-sy="off">Desligar</button>' : '') + '</div>';
      if (!syncUi.codeOpen) html += '<p class="hint" style="margin-top:6px">Primeiro aparelho: entre com o GitHub. Os outros: use o código ou o QR code de um aparelho já conectado.</p>';
    }
    box.innerHTML = html + '<p class="warn" id="s-sync-msg">' + esc(keepMsg) + '</p>';
    return;
  }
  var devs = (sy.devices || []).map(function (d) {
    return '<li><strong>' + esc(d.name || "Aparelho") + '</strong> <span>' + (d.kind === "celular" ? "celular" : "PC") + ', ' + esc(agoTxt(Date.parse(d.savedAt))) + '</span></li>';
  }).join("");
  html = '<div class="set-row" style="display:block"><div class="txt"><strong>' + (sy.error ? "Com problema" : "Ligada") + '</strong>' +
      '<span>Pelo GitHub' + (sy.user ? ", conta " + esc(sy.user) : "") + '. Dados criptografados.</span>' +
      '<span>Última sincronização: ' + esc(agoTxt(sy.last)) + '</span></div>' +
      (sy.error ? '<p class="warn" style="margin:6px 0 0">' + esc(sy.error) + '</p>' : '') +
      (devs ? '<ul class="devs">' + devs + '</ul>' : '<p class="hint" style="margin:6px 0 0">Ainda não apareceu outro aparelho. Use Conectar outro aparelho.</p>') +
    '</div>' +
    '<div class="key-row" style="margin:4px 0 8px"><button class="btn primary" type="button" data-sy="pair">' + (syncUi.pair ? "Esconder código" : "Conectar outro aparelho") + '</button><button class="btn" type="button" data-sy="now">Sincronizar agora</button><button class="btn danger" type="button" data-sy="off">Desligar</button></div>';
  if (syncUi.pair) {
    html += '<div class="pairbox">' + (syncUi.pair.qr ? '<img src="' + syncUi.pair.qr + '" alt="QR code para conectar outro aparelho">' : '') +
      '<div><p><strong>No celular:</strong> abra o Cais, toque em Sincronização e em Ler QR code.</p>' +
      '<p><strong>Em outro PC:</strong> em Configurações, clique em Tenho um código e cole.</p>' +
      '<div class="key-row"><button class="btn" type="button" data-sy="copy-pair">Copiar código</button></div>' +
      '<p class="warn">Quem tiver este código consegue ler seus dados. Não mande para ninguém.</p></div></div>';
  }
  box.innerHTML = html + '<p class="warn" id="s-sync-msg">' + esc(keepMsg) + '</p>';
}
function renderUpdBox() {
  var box = modalEl && $("#s-upd", modalEl); if (!box) return;
  var u = (lastState && lastState.update) || {};
  var msg = {
    idle: "", checking: "Procurando atualizações…", latest: "Você está na versão mais nova.",
    downloading: "Baixando a versão " + u.version + "…", ready: "A versão " + u.version + " está pronta.",
    available: "A versão " + u.version + " já saiu.", error: u.error || "Não consegui procurar agora."
  }[u.status || "idle"];
  var btns = u.status === "ready" ? '<button class="btn primary" type="button" data-s="upd-install">Reiniciar e atualizar</button>'
    : u.status === "available" ? '<button class="btn primary" type="button" data-s="upd-page">Baixar a nova versão</button>'
    : '<button class="btn" type="button" data-s="upd-check"' + (u.status === "checking" || u.status === "downloading" ? " disabled" : "") + '>Procurar atualizações</button>';
  box.innerHTML = '<div class="set-row"><div class="txt"><strong>Cais ' + esc(u.current || "") + '</strong><span>' +
      esc(u.portable ? "Versão portátil: avisa quando sair uma nova, mas o download é com você." : "Atualiza sozinho pelo GitHub. A nova versão entra quando você reinicia o app.") + '</span>' +
      (msg ? '<span>' + esc(msg) + '</span>' : '') + '</div></div>' +
    '<div class="key-row" style="margin:4px 0 8px">' + btns + '<button class="btn" type="button" data-s="upd-page">Ver novidades</button></div>';
}
function renderNotchStatus() {
  var box = modalEl && $("#s-nstatus", modalEl); if (!box) return;
  var ns = (lastState && lastState.notchStatus) || {};
  var txt = "", warn = false, btn = "";
  var WHY = { d3d: "um jogo ou vídeo em tela cheia", presentation: "o modo apresentação do Windows", covers: "uma janela ocupando a tela toda" };
  if (!ns.on) { txt = "O notch está desligado."; warn = true; btn = "Ligar o notch"; }
  else if (ns.fs) { txt = "Escondido agora: " + (ns.exe ? ns.exe + " está em tela cheia" : (WHY[ns.why] || "tela cheia")) + " na " + ns.display + "."; warn = true; btn = "Mostrar mesmo assim"; }
  else if (ns.compact) txt = "Recolhido agora (" + (ns.mode === "hidden" ? "escondido" : "discreto") + ") na " + ns.display + ". Pare o mouse na borda para abrir.";
  else if (ns.visible) txt = "Aparecendo agora na " + ns.display + ".";
  else { txt = "Não está aparecendo agora."; warn = true; btn = "Mostrar o notch"; }
  box.innerHTML = '<div class="nstatus' + (warn ? " warn-box" : "") + '"><span class="dot"></span><span>' + esc(txt) + '</span>' +
    (btn ? '<button class="btn' + (warn ? " primary" : "") + '" type="button" id="s-force">' + btn + '</button>' : '') + '</div>';
  var b = $("#s-force", box);
  if (b) b.addEventListener("click", function () { api.forceShowNotch(); });
}
function renderSettingsStatus() {
  if (!modalEl) return;
  renderNotchStatus();
  renderSyncBox();
  renderUpdBox();
  var n = $("#s-notch", modalEl); if (n) n.checked = !!settings.notch;
  var c = $("#s-clip", modalEl); if (c) c.checked = !!settings.clipEnabled;
  var lg = $("#s-login", modalEl); if (lg) lg.checked = !!settings.startWithWindows;
}

/* ---------- eventos ---------- */
document.addEventListener("click", function (e) {
  var t = e.target.closest("[data-act]");
  if (!t || (modalEl && modalEl.contains(t))) return;
  var card = t.closest("[data-id]");
  var link = card ? findLink(card.dataset.id) : null;
  switch (t.dataset.act) {
    case "view": ui.view = t.dataset.view; ui.tag = null; render(); window.scrollTo(0, 0); break;
    case "tag": ui.tag = ui.tag === t.dataset.tag ? null : t.dataset.tag; render(); break;
    case "clear-tag": ui.tag = null; render(); break;
    case "clear-q": ui.q = ""; $("#q").value = ""; renderMain(); break;
    case "layout": savePrefs({ layout: t.dataset.layout }); renderMain(); break;
    case "fav": if (link) { link.favorite = !link.favorite; commit(); toast(link.favorite ? "Foi para os favoritos" : "Saiu dos favoritos"); } break;
    case "edit": if (link) openLinkModal(link); break;
    case "copy": if (link) api.copyText(link.url).then(function () { toast("Link copiado"); }); break;
    case "copy-calc": api.copyText(t.dataset.v).then(function () { toast("Resultado copiado"); }); break;
    case "del": if (link) deleteLink(link); break;
    case "manage": openCatsModal(false); break;
    case "new-cat": openCatsModal(true); break;
    case "io": openIOModal(); break;
    case "settings": openSettings(); break;
    case "ai-organize": runOrganize(t); break;
    case "hide-tip": savePrefs({ ghTip: false }); renderMain(); break;
  }
});
$("#quick").addEventListener("submit", function (e) {
  e.preventDefault();
  var v = $("#quick-in").value.trim();
  if (!v) { openLinkModal(null, ""); return; }
  var n = normUrl(v);
  if (!n) { toast("Isso não parece um link. Exemplo: site.com"); return; }
  openLinkModal(null, n);
});
$("#q").addEventListener("input", function (e) { ui.q = e.target.value; renderMain(); });
$("#q").addEventListener("keydown", function (e) { if (e.key === "Escape") { ui.q = ""; e.target.value = ""; renderMain(); e.target.blur(); } });
$("#sort").addEventListener("change", function (e) { savePrefs({ sort: e.target.value }); renderMain(); });
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && modalEl) { e.preventDefault(); closeModal(); return; }
  var tg = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || "") || tg.isContentEditable;
  if (typing || modalEl || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "/") { e.preventDefault(); $("#q").focus(); }
  else if (e.key === "n" || e.key === "N") { e.preventDefault(); $("#quick-in").focus(); }
});
document.addEventListener("paste", function (e) {
  var tg = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || "") || tg.isContentEditable;
  if (typing || modalEl) return;
  var txt = (e.clipboardData && e.clipboardData.getData("text")) || "";
  var n = normUrl(txt);
  if (n && !/\s/.test(txt.trim())) { e.preventDefault(); openLinkModal(null, n); }
});

/* ---------- início ---------- */
api.on("state", function (s) { applyState(s, false); });
api.on("icons", function (m) { ICONS = m || {}; renderMain(); });
api.on("navigate", function (nav) {
  if (!nav) return;
  if (nav.view) { ui.view = nav.view; ui.tag = null; render(); }
  if (nav.settings) openSettings();
  if (nav.edit) { var l = findLink(nav.edit); if (l) openLinkModal(l); }
});
Promise.all([api.getState(), api.getIcons()]).then(function (r) { ICONS = r[1] || {}; applyState(r[0], true); });
})();
