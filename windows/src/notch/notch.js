(function () {
"use strict";
var api = window.api, L = window.LU;

function svg(d) { return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
var I = {
  link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
  clip: svg('<rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/>'),
  tray: svg('<path d="M4 13h4l2 3h4l2-3h4"/><path d="M5 5h14l1 8v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5z"/>'),
  check: svg('<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>'),
  timer: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  star: svg('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'),
  copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>'),
  edit: svg('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  pin: svg('<path d="M12 17v5M5 17h14l-2-4V5a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v8z"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  expand: svg('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'),
  dots: svg('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'),
  branch: svg('<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>'),
  text: svg('<path d="M4 7V5h16v2M9 19h6M12 5v14"/>'),
  ok: svg('<path d="M20 6 9 17l-5-5"/>'),
  alarm: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M22 6l-3-3"/>'),
  cloudOff: svg('<path d="M2 2l20 20M6.5 6.6A7 7 0 0 0 5 17h12M20.4 15.6A4.5 4.5 0 0 0 17 9h-1.3A7 7 0 0 0 10 5.1"/>'),
  upload: svg('<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>'),
  ext: svg('<path d="M7 17 17 7M9 7h8v8"/>'),
  note: svg('<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/>'),
  float: svg('<rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 3h13v13"/>'),
  music: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
  play: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 6.2v11.6a1 1 0 0 0 1.55.83L15 13v4.5a1 1 0 0 0 2 0v-11a1 1 0 0 0-2 0V11L6.55 5.37A1 1 0 0 0 5 6.2z" fill="currentColor"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M19 6.2v11.6a1 1 0 0 1-1.55.83L9 13v4.5a1 1 0 0 1-2 0v-11a1 1 0 0 1 2 0V11l8.45-5.63A1 1 0 0 1 19 6.2z" fill="currentColor"/></svg>',
  volDown: svg('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 12h5"/>'),
  volUp: svg('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 12h5M18 9.5v5"/>'),
  mute: svg('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6M21 9l-5 6"/>')
};

function $(s, el) { return (el || document).querySelector(s); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function pad(n) { return String(n).padStart(2, "0"); }
function mmss(ms) { var s = Math.max(0, Math.round(ms / 1000)); return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
function ago(iso) {
  var d = new Date(iso), diff = (Date.now() - d.getTime()) / 1000;
  if (isNaN(diff)) return "";
  if (diff < 60) return "agora";
  if (diff < 3600) return "há " + Math.floor(diff / 60) + " min";
  if (diff < 86400) return "há " + Math.floor(diff / 3600) + " h";
  if (diff < 172800) return "ontem";
  return d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}
function fmtSize(b) { if (!b) return ""; var u = ["B", "KB", "MB", "GB"], i = 0; while (b >= 1024 && i < 3) { b /= 1024; i++; } return (i ? b.toFixed(1).replace(".", ",") : b) + " " + u[i]; }
function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }

var S = { categories: [], links: [], tasks: [], clips: [], shelf: [], settings: {}, pomo: { mode: "focus", running: false, remaining: 0 } };
var ICONS = {};
var MEDIA = { state: { has: false }, artKey: "", art: "" };
var tab = "links", isOpen = false, closeT = null, openT = null, dragDepth = 0;
var q = "", catFilter = "all", sel = 0;
var pillMsg = "", pillIcon = "", pillMsgT = null, clipLinkAt = 0;
var n = $("#n"), pill = $("#pill"), head = $("#head"), body = $("#body");
var root = document.documentElement;

/* ---------- aparência e posição ---------- */
function applyLayout() {
  var lay = S.layout; if (!lay) return;
  var parts = lay.pos.split("-");
  root.dataset.v = parts[0]; root.dataset.h = parts[1];
  root.style.setProperty("--pw", lay.pill.w + "px");
  root.style.setProperty("--ph", lay.pill.h + "px");
  root.style.setProperty("--pf", lay.pill.f + "px");
  root.style.setProperty("--ow", lay.open.w + "px");
  root.style.setProperty("--oh", lay.open.h + "px");
  root.dataset.size = lay.pill.size;
  root.dataset.theme = lay.theme || "dark";
  root.dataset.shape = lay.shape || "attached";
  root.dataset.mode = lay.mode || "fixed";
  root.dataset.compact = lay.compact ? "1" : "0";
  root.style.setProperty("--idle-op", String((lay.opacity || 100) / 100));
  var accs = L.ACCENTS[S.settings.accent] || L.ACCENTS.azul;
  root.style.setProperty("--accent", lay.theme === "light" ? accs.light : accs.dark);
}
function lay() { return S.layout || {}; }

/* ---------- abrir e fechar ---------- */
function open(t, focusInput) {
  clearTimeout(closeT); clearTimeout(openT); hoverWait = false;
  if (t && t !== tab) { tab = t; renderHead(); renderView(); }
  if (!isOpen) {
    isOpen = true;
    Promise.resolve(api.notchExpand(true)).then(function () { requestAnimationFrame(function () { if (isOpen) { n.classList.add("open"); placeInd(); } }); });
  } else n.classList.add("open");
  if (focusInput) setTimeout(function () { var i = body.querySelector("[data-autofocus]"); if (i) { i.focus(); if (i.select) i.select(); } }, 90);
}
function close() {
  if (!isOpen) return;
  isOpen = false;
  n.classList.remove("open");
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  clearTimeout(closeT);
  closeT = setTimeout(function () { if (!isOpen) { api.notchExpand(false); document.body.classList.remove("dragging"); } }, 330);
}
/* Segura aberto enquanto você arrasta um arquivo ou está digitando (até alguns segundos depois da última tecla). */
var lastKey = 0;
document.addEventListener("keydown", function () { lastKey = Date.now(); }, true);
function holdOpen() {
  if (dragDepth > 0) return true;
  var a = document.activeElement, idle = Date.now() - lastKey;
  if (a && (a.tagName === "TEXTAREA" || a.isContentEditable)) return idle < 8000;
  return !!(a && a.tagName === "INPUT" && a.type !== "checkbox" && a.value && idle < 4000);
}
function scheduleClose(ms) {
  clearTimeout(closeT);
  closeT = setTimeout(function () {
    if (!isOpen || root.classList.contains("hot")) return;
    if (holdOpen()) scheduleClose(1000); // tenta de novo enquanto o mouse continuar fora
    else close();
  }, ms);
}

function openFromPill() { open(Date.now() - clipLinkAt < 10000 ? "clips" : null); }
/* Recolhido (discreto ou escondido): a janela deixa os cliques passarem e só abre se o mouse parar em cima. */
var hoverWait = false;
function hoverEnter() {
  if (isOpen || hoverWait) return;
  if (root.dataset.compact === "1") {
    hoverWait = true; clearTimeout(openT);
    n.classList.add("peek");
    openT = setTimeout(function () { hoverWait = false; n.classList.remove("peek"); openFromPill(); }, Math.max(lay().mode === "hidden" ? 220 : 320, lay().delay || 0));
    return;
  }
  if (lay().trigger === "click") return;
  hoverWait = true; clearTimeout(openT);
  openT = setTimeout(function () { hoverWait = false; openFromPill(); }, lay().delay == null ? 70 : lay().delay);
}
function hoverLeave() {
  hoverWait = false; clearTimeout(openT); n.classList.remove("peek");
  if (isOpen) scheduleClose(300);
}
n.addEventListener("mouseenter", function () { if (root.dataset.compact === "1") hoverEnter(); });
n.addEventListener("mouseleave", function () { if (root.dataset.compact === "1") hoverLeave(); });
pill.addEventListener("mouseenter", function () { if (root.dataset.compact !== "1") hoverEnter(); });
pill.addEventListener("mouseleave", function () { if (root.dataset.compact !== "1" && !isOpen) { hoverWait = false; clearTimeout(openT); } });
/* Aviso do processo principal: é ele quem sabe de verdade se o cursor está sobre o notch. */
api.on("notch:hover", function (p) {
  var inside = !!(p && p.inside);
  root.classList.toggle("hot", inside);
  if (inside) { if (isOpen) clearTimeout(closeT); else hoverEnter(); }
  else hoverLeave();
});
pill.addEventListener("click", function () { if (!isOpen && root.dataset.compact !== "1") openFromPill(); });
root.addEventListener("mouseleave", function () { if (isOpen) scheduleClose(300); });
root.addEventListener("mouseenter", function () { if (isOpen) clearTimeout(closeT); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); close(); } });
document.addEventListener("contextmenu", function (e) {
  if (e.target.closest("[data-fid]") || e.target.closest("input") || e.target.closest(".nedit")) return;
  e.preventDefault();
  api.notchMenu();
});

/* ---------- arrastar e soltar ---------- */
function hasFiles(e) { var t = e.dataTransfer && e.dataTransfer.types; return !!t && Array.prototype.indexOf.call(t, "Files") >= 0; }
document.addEventListener("dragenter", function (e) {
  e.preventDefault();
  dragDepth++;
  document.body.classList.add("dragging");
  if (hasFiles(e)) open("shelf"); else open();
});
document.addEventListener("dragleave", function () {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) { document.body.classList.remove("dragging"); scheduleClose(700); }
});
document.addEventListener("dragover", function (e) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"; });
document.addEventListener("drop", function (e) {
  e.preventDefault();
  dragDepth = 0; document.body.classList.remove("dragging");
  var dt = e.dataTransfer; if (!dt) return;
  if (dt.files && dt.files.length) {
    var paths = Array.prototype.map.call(dt.files, function (f) { return api.pathForFile(f); }).filter(Boolean);
    if (paths.length) api.shelfAdd(paths).then(function (r) { toast(r && r.added ? plural(r.added, "arquivo na prateleira", "arquivos na prateleira") : "Esses arquivos já estão na prateleira"); });
    return;
  }
  var txt = dt.getData("text/uri-list") || dt.getData("text/plain") || "";
  var url = L.normUrl(txt.split(/\r?\n/).filter(function (x) { return x && x[0] !== "#"; })[0] || "");
  if (url) saveLink(url);
});

/* ---------- cabeçalho com abas ---------- */
var TABS = [["links", "Links", I.link], ["notes", "Notas", I.note], ["media", "Mídia", I.music], ["clips", "Copiados", I.clip], ["shelf", "Prateleira", I.tray], ["tasks", "Tarefas", I.check], ["focus", "Foco", I.timer]];
function pendingTasks() { return S.tasks.filter(function (t) { return !t.done; }).length; }
function badge(id) {
  if (id === "tasks") { var p = pendingTasks(); return p ? '<span class="badge">' + p + '</span>' : ""; }
  if (id === "shelf") return S.shelf.length ? '<span class="badge">' + S.shelf.length + '</span>' : "";
  if (id === "focus" && S.pomo && S.pomo.running) return '<span class="badge" data-fbadge>' + mmss(S.pomo.endsAt - Date.now()) + '</span>';
  return "";
}
function renderHead() {
  var compact = S.layout && S.layout.open.w < 700;
  head.innerHTML = '<div class="seg" role="tablist" id="seg"><span class="ind" id="ind"></span>' + TABS.map(function (t) {
    return '<button class="tab" role="tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '" title="' + t[1] + '">' + t[2] + (compact ? "" : t[1]) + badge(t[0]) + '</button>';
  }).join("") + '</div><span class="spacer"></span>' +
    '<button class="ib" data-act="menu" title="Posição e tamanho" aria-label="Posição e tamanho">' + I.dots + '</button>' +
    '<button class="ib" data-act="manager" title="Abrir a janela do Cais" aria-label="Abrir a janela do Cais">' + I.expand + '</button>';
  placeInd();
}
function placeInd() {
  var ind = $("#ind"), b = head.querySelector('[data-tab="' + tab + '"]');
  if (!ind || !b || !b.offsetWidth) return;
  ind.style.width = b.offsetWidth + "px";
  ind.style.transform = "translateX(" + (b.offsetLeft - 3) + "px)";
  ind.style.left = "3px";
}
head.addEventListener("click", function (e) {
  var b = e.target.closest("[data-tab]");
  if (!b) return;
  tab = b.dataset.tab;
  head.querySelectorAll("[data-tab]").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
  placeInd();
  renderView();
  var i = body.querySelector("[data-autofocus]"); if (i && tab !== "focus") i.focus();
});

function renderView() {
  if (tab === "links") {
    body.innerHTML = '<div class="view">' +
      '<label class="field">' + I.search + '<input id="lq" data-autofocus placeholder="Buscar, colar um endereço ou fazer uma conta" value="' + esc(q) + '" spellcheck="false"><kbd>Esc</kbd></label>' +
      '<div class="chips" id="lcats"></div><div class="scroll" id="lres"></div></div>';
    var inp = $("#lq");
    inp.addEventListener("input", function () { q = inp.value; sel = 0; updateLinks(); });
    inp.addEventListener("keydown", linksKey);
  } else if (tab === "media") {
    body.innerHTML = '<div class="view" id="mview"></div>';
  } else if (tab === "notes") {
    body.innerHTML = '<div class="view"><div class="h" style="margin-bottom:0">Notas<span class="grow"></span><span class="note">Ctrl + Alt + N cria uma nota direto na tela</span><button class="btn primary" data-act="note-new">Nova nota</button></div><div class="scroll" id="nlist"></div></div>';
  } else if (tab === "clips") {
    body.innerHTML = '<div class="view"><div class="h" style="margin-bottom:0">Área de transferência<span class="grow"></span><span id="cstat"></span><button class="btn ghost" data-act="clip-clear">Limpar</button></div><div class="scroll" id="clist"></div></div>';
  } else if (tab === "shelf") {
    body.innerHTML = '<div class="view"><div class="h" style="margin-bottom:0">Prateleira<span class="grow"></span><span class="note">Arraste para fora, ou clique duas vezes para abrir</span><button class="btn ghost" data-act="shelf-clear">Limpar</button></div><div class="scroll" id="slist" style="display:flex;flex-direction:column"></div></div>';
  } else if (tab === "tasks") {
    body.innerHTML = '<div class="view">' +
      '<form class="field" id="tform" autocomplete="off">' + I.plus + '<input id="tt" data-autofocus placeholder="Nova tarefa" maxlength="300"><input id="tdue" type="time" title="Horário do lembrete (opcional)" aria-label="Horário do lembrete"><button class="btn primary" type="submit">Adicionar</button></form>' +
      '<div id="tprog"></div><div class="scroll" id="tlist"></div></div>';
    $("#tform").addEventListener("submit", function (e) {
      e.preventDefault();
      var t = $("#tt").value.trim(); if (!t) return;
      var due = "", tv = $("#tdue").value;
      if (tv) {
        var parts = tv.split(":"), d = new Date(); d.setHours(+parts[0], +parts[1], 0, 0);
        if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
        due = d.toISOString();
      }
      api.taskAdd({ text: t, due: due }).then(function () { $("#tt").value = ""; $("#tdue").value = ""; $("#tt").focus(); });
    });
  } else if (tab === "focus") {
    var C = 2 * Math.PI * 104;
    body.innerHTML = '<div class="focus">' +
      '<div class="ringwrap" id="fring"><svg viewBox="0 0 240 240"><circle class="bg" cx="120" cy="120" r="104"/><circle class="fg" id="farc" cx="120" cy="120" r="104" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="0"/></svg>' +
        '<div class="in"><div class="timer" id="ftime">25:00</div><div class="lbl" id="flbl">Foco</div></div></div>' +
      '<div class="fside"><div class="modes"><button class="chip" data-act="pomo" data-a="focus" id="mfocus">Foco</button><button class="chip" data-act="pomo" data-a="break" id="mbreak">Pausa</button></div>' +
        '<div class="ctl"><button class="btn primary" data-act="pomo" id="fmain">Iniciar</button><button class="btn" data-act="pomo" data-a="reset">Reiniciar</button><button class="btn ghost" data-act="pomo" data-a="skip">Pular</button></div>' +
        '<div class="dots" id="fdots"></div><div class="cycles" id="fcyc"></div></div></div>';
  }
  update();
}
function update() {
  if (tab === "links") updateLinks();
  else if (tab === "notes") updateNotes();
  else if (tab === "media") updateMedia(true);
  else if (tab === "clips") updateClips();
  else if (tab === "shelf") updateShelf();
  else if (tab === "tasks") updateTasks();
  else if (tab === "focus") updateFocus();
}

/* ---------- links ---------- */
function catById(id) { return L.catById(S, id); }
function tileHTML(l, big) {
  var k = L.iconKey(l), src = S.settings.favicons !== false ? ICONS[k] : "";
  var cls = "tile" + (big ? " big" : "");
  if (src) return '<span class="' + cls + ' img' + (l.repo ? " gh" : "") + '"><img src="' + esc(src) + '" alt=""></span>';
  var c = catById(l.categoryId), name = l.title || L.hostOf(l.url);
  return '<span class="' + cls + '" style="--c:' + (c ? c.color : "#8d93a3") + '">' + (l.repo ? I.branch : esc(name.trim().charAt(0).toUpperCase())) + '</span>';
}
function rowHTML(l) {
  return '<div class="row" data-nav data-id="' + esc(l.id) + '">' + tileHTML(l) +
    '<button class="main" data-act="open" data-url="' + esc(l.url) + '" title="' + esc(l.url) + '"><span class="t">' + esc(l.title || L.hostOf(l.url)) + '</span><span class="s">' + esc(l.repo || L.hostOf(l.url)) + '</span></button>' +
    '<div class="acts"><button class="ib star" data-act="fav" aria-pressed="' + !!l.favorite + '" title="' + (l.favorite ? "Tirar dos favoritos" : "Favoritar") + '">' + I.star + '</button>' +
    '<button class="ib" data-act="copy-url" data-url="' + esc(l.url) + '" title="Copiar link">' + I.copy + '</button>' +
    '<button class="ib" data-act="edit" title="Editar na janela">' + I.edit + '</button></div></div>';
}
function filterLinks() {
  var Ls = S.links.slice();
  if (catFilter === "fav") Ls = Ls.filter(function (l) { return l.favorite; });
  else if (catFilter === "gh") Ls = Ls.filter(function (l) { return l.repo; });
  else if (catFilter.indexOf("cat:") === 0) { var id = catFilter.slice(4); Ls = Ls.filter(function (l) { return l.categoryId === id; }); }
  var fq = L.fold(q.trim());
  if (fq) {
    var terms = fq.split(/\s+/);
    Ls = Ls.filter(function (l) {
      var c = catById(l.categoryId);
      var hay = L.fold([l.title, l.url, l.description, (l.tags || []).join(" "), c ? c.name : "", l.repo].join(" "));
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
  }
  return Ls.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
}
function updateLinks() {
  var cats = $("#lcats"), res = $("#lres"); if (!cats || !res) return;
  var chips = [["all", "Todos", ""], ["fav", "Favoritos", ""], ["gh", "GitHub", ""]].concat(S.categories.map(function (c) { return ["cat:" + c.id, c.name, c.color]; }));
  if (catFilter.indexOf("cat:") === 0 && !catById(catFilter.slice(4))) catFilter = "all";
  cats.innerHTML = chips.map(function (c) { return '<button class="chip" data-act="cat" data-cat="' + esc(c[0]) + '" aria-pressed="' + (catFilter === c[0]) + '">' + (c[2] ? '<span class="d" style="--c:' + c[2] + '"></span>' : "") + esc(c[1]) + '</button>'; }).join("");

  var h = "";
  var calc = L.tryCalc(q);
  if (calc !== null) h += '<div class="calc" data-nav data-calc="' + esc(calc) + '"><div style="flex:1;min-width:0"><span class="e">' + esc(q.replace(/=+\s*$/, "").trim()) + ' =</span><span class="r">' + esc(calc) + '</span></div><button class="btn" data-act="copy-calc" data-v="' + esc(calc) + '">Copiar</button></div>';
  var qt = q.trim(), asUrl = (!calc && qt && !/\s/.test(qt) && (qt.indexOf(".") > 0 || /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(qt))) ? L.normUrl(qt) : null;
  if (asUrl) {
    var dup = L.findDuplicate(S, asUrl);
    if (dup) h += '<div class="sec"><div class="h">Já está salvo</div><div class="rows">' + rowHTML(dup) + '</div></div>';
    else h += '<div class="rows"><div class="row" data-nav><span class="tile" style="--c:var(--accent)">' + I.plus + '</span><button class="main" data-act="save-q" data-url="' + esc(asUrl) + '"><span class="t">Salvar este link</span><span class="s">' + esc(asUrl) + '</span></button></div></div>';
  }
  if (!S.links.length) {
    h += '<div class="empty"><strong>Nenhum link salvo ainda</strong>Cole um endereço no campo acima e aperte Enter.</div>';
  } else if (!qt && catFilter === "all") {
    var favs = S.links.filter(function (l) { return l.favorite; }).slice(0, 16);
    if (favs.length) {
      h += '<div class="sec"><div class="h">Favoritos</div><div class="dock">' + favs.map(function (l) {
        return '<button class="app" data-act="open" data-url="' + esc(l.url) + '" title="' + esc((l.title || "") + "\n" + l.url) + '">' + tileHTML(l, true) + '<span class="t">' + esc(l.title || L.hostOf(l.url)) + '</span></button>';
      }).join("") + '</div></div>';
    }
    h += '<div class="sec"><div class="h">Recentes</div><div class="rows">' + filterLinks().slice(0, 10).map(rowHTML).join("") + '</div></div>';
  } else if (!calc) {
    var found = filterLinks();
    if (found.length) h += '<div class="rows">' + found.slice(0, 60).map(rowHTML).join("") + '</div>';
    else if (!asUrl) h += '<div class="empty"><strong>Nada encontrado</strong>Tente outra palavra ou outra coleção.</div>';
  }
  res.innerHTML = h;
  markSel();
}
function navItems() { return Array.prototype.slice.call(body.querySelectorAll("[data-nav]")); }
function markSel() {
  var items = navItems();
  if (sel >= items.length) sel = Math.max(0, items.length - 1);
  items.forEach(function (el, i) { el.classList.toggle("sel", i === sel && q.trim() !== ""); });
}
function linksKey(e) {
  var items = navItems();
  if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); markSel(); if (items[sel]) items[sel].scrollIntoView({ block: "nearest" }); }
  else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); markSel(); if (items[sel]) items[sel].scrollIntoView({ block: "nearest" }); }
  else if (e.key === "Enter") {
    e.preventDefault();
    var it = items[sel]; if (!it) return;
    if (it.dataset.calc) { api.copyText(it.dataset.calc).then(function () { toast("Resultado copiado"); }); return; }
    var main = it.querySelector(".main"); if (main) main.click();
  }
}
function saveLink(url) {
  return api.addLink(url).then(function (r) {
    if (r && r.ok) { toast(S.settings.hasKey && S.settings.autoAI !== false ? "Link salvo. A IA está organizando" : "Link salvo"); return true; }
    if (r && r.code === "dup") toast("Você já tinha salvo como “" + (r.title || "") + "”");
    else toast("Isso não parece um link");
    return false;
  });
}

/* ---------- mídia ---------- */
function appName(id) {
  var s = String(id || ""), l = s.toLowerCase();
  var known = [["spotify", "Spotify"], ["chrome", "Google Chrome"], ["msedge", "Microsoft Edge"], ["firefox", "Firefox"], ["308046b0af4a39cb", "Firefox"],
    ["opera", "Opera"], ["brave", "Brave"], ["vivaldi", "Vivaldi"], ["vlc", "VLC"], ["zunemusic", "Media Player"], ["zunevideo", "Filmes e TV"],
    ["deezer", "Deezer"], ["tidal", "TIDAL"], ["applemusic", "Apple Music"], ["itunes", "iTunes"], ["youtube", "YouTube Music"], ["foobar", "foobar2000"], ["musicbee", "MusicBee"], ["aimp", "AIMP"]];
  for (var i = 0; i < known.length; i++) if (l.indexOf(known[i][0]) >= 0) return known[i][1];
  s = s.split("!").pop().replace(/\.exe$/i, "");
  return s.length > 24 ? "" : s;
}
function mediaArt() { var st = MEDIA.state; return st && st.has && MEDIA.artKey === st.key ? MEDIA.art : ""; }
function mediaPos() {
  var st = MEDIA.state || {};
  var p = Number(st.pos) || 0, d = Number(st.dur) || 0;
  if (st.status === "Playing" && st.at) p += (Date.now() - st.at) / 1000;
  return d > 0 ? Math.min(p, d) : p;
}
function fmtTime(s) { s = Math.max(0, Math.floor(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ":" + pad(m) : m) + ":" + pad(ss); }
var mediaShownKey = null;
function updateMedia(full) {
  var v = $("#mview"); if (!v) return;
  var st = MEDIA.state || {};
  if (!st.has) {
    if (mediaShownKey !== "none") {
      mediaShownKey = "none";
      v.innerHTML = '<div class="empty" style="margin:auto"><strong>Nada tocando agora</strong>Funciona com Spotify, YouTube e outros sites no navegador, e com players que aparecem nos controles de mídia do Windows.</div>' +
        '<div class="mvol" style="justify-content:center">' + volButtons() + '</div>';
    }
    return;
  }
  var art = mediaArt(), sig = st.key + "|" + (art ? art.length : 0) + "|" + st.status + "|" + st.canNext + st.canPrev;
  if (full || mediaShownKey !== sig) {
    mediaShownKey = sig;
    var playing = st.status === "Playing";
    v.innerHTML = (art ? '<div class="mbg" style="background-image:url(' + art + ')"></div>' : '') +
      '<div class="media">' +
        '<div class="mart">' + (art ? '<img src="' + esc(art) + '" alt="">' : I.music) + '</div>' +
        '<div class="minfo">' +
          '<div class="mapp">' + esc(appName(st.app)) + '</div>' +
          '<div class="mtitle">' + esc(st.title || "Sem título") + '</div>' +
          '<div class="martist">' + esc([st.artist, st.album].filter(Boolean).join(" · ")) + '</div>' +
          '<div class="mprog"><span id="mpos">0:00</span><div class="mbar' + (st.canSeek ? " seek" : "") + '" id="mbar"><i id="mfill"></i></div><span id="mdur">' + (st.dur ? fmtTime(st.dur) : "") + '</span></div>' +
          '<div class="mctl">' +
            '<button class="mbtn" data-act="media" data-c="prev" title="Anterior" aria-label="Anterior"' + (st.canPrev === false ? " disabled" : "") + '>' + I.prev + '</button>' +
            '<button class="mbtn big" data-act="media" data-c="toggle" title="' + (playing ? "Pausar" : "Tocar") + '" aria-label="' + (playing ? "Pausar" : "Tocar") + '">' + (playing ? I.pause : I.play) + '</button>' +
            '<button class="mbtn" data-act="media" data-c="next" title="Próxima" aria-label="Próxima"' + (st.canNext === false ? " disabled" : "") + '>' + I.next + '</button>' +
          '</div>' +
          '<div class="mvol">' + volButtons() + '</div>' +
        '</div>' +
      '</div>';
  }
  var pos = mediaPos(), dur = Number(st.dur) || 0;
  var mp = $("#mpos"), mf = $("#mfill");
  if (mp) mp.textContent = fmtTime(pos);
  if (mf) mf.style.width = (dur > 0 ? Math.min(100, pos / dur * 100) : 0) + "%";
}
function volButtons() {
  return '<button class="ib" data-act="media" data-c="voldown" title="Diminuir volume" aria-label="Diminuir volume">' + I.volDown + '</button>' +
    '<button class="ib" data-act="media" data-c="mute" title="Silenciar" aria-label="Silenciar">' + I.mute + '</button>' +
    '<button class="ib" data-act="media" data-c="volup" title="Aumentar volume" aria-label="Aumentar volume">' + I.volUp + '</button>';
}
body.addEventListener("click", function (e) {
  var bar = e.target.closest("#mbar.seek"); if (!bar) return;
  var r = bar.getBoundingClientRect(), dur = Number(MEDIA.state.dur) || 0;
  if (!dur) return;
  var sec = Math.max(0, Math.min(dur, (e.clientX - r.left) / r.width * dur));
  api.mediaCmd("seek " + sec.toFixed(1));
  MEDIA.state.pos = sec; MEDIA.state.at = Date.now();
  updateMedia(false);
});

/* ---------- notas ---------- */
var noteSaveT = {}, focusNote = null, noteEds = {};
var NOTE_FMT = '<span class="fmt"><button type="button" data-f="bold" title="Negrito (Ctrl + B)" aria-label="Negrito"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h6.5a4 4 0 0 1 0 8H7zM7 12h7.5a4 4 0 0 1 0 8H7z"/></svg></button><button type="button" data-f="todo" title="Checklist (Ctrl + Shift + L)" aria-label="Checklist"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="7" rx="1.5"/><path d="m4.5 17.5 2 2 3.5-4M14 7.5h7M14 17.5h7"/></svg></button><button type="button" data-f="ul" title="Lista com bolinhas (Ctrl + Shift + 8)" aria-label="Lista com bolinhas"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="7" r="1.3" fill="currentColor"/><circle cx="5" cy="17" r="1.3" fill="currentColor"/><path d="M10 7h11M10 17h11"/></svg></button></span>';
function noteEditing() { var a = document.activeElement; return !!(a && a.classList && a.classList.contains("ntext")); }
function updateNotes() {
  var list = $("#nlist"); if (!list) return;
  if (list.contains(document.activeElement) && noteEditing()) return;
  var notes = S.notes || [];
  noteEds = {};
  if (!notes.length) { list.innerHTML = '<div class="empty"><strong>Nenhuma nota</strong>Clique em Nova nota ou aperte Ctrl + Alt + N em qualquer lugar.</div>'; return; }
  list.innerHTML = '<div class="notes">' + notes.map(function (nt) {
    var c = L.NOTE_COLORS[nt.color] || L.NOTE_COLORS.amarelo;
    return '<div class="sticky" data-nid="' + esc(nt.id) + '" style="--nb:' + c.bg + ';--ni:' + c.ink + '">' +
      '<div class="ntext" data-nid="' + esc(nt.id) + '"></div>' +
      '<div class="nbar">' + NOTE_FMT + '<span class="ndots">' + Object.keys(L.NOTE_COLORS).map(function (k) { return '<i data-act="note-color" data-c="' + k + '" style="--c:' + L.NOTE_COLORS[k].bg + '"' + (k === nt.color ? ' class="on"' : '') + '></i>'; }).join("") + '</span>' +
      '<span class="grow"></span><button class="ib" data-act="note-float" title="Abrir na área de trabalho">' + I.float + '</button><button class="ib del" data-act="note-del" title="Apagar nota">' + I.x + '</button></div></div>';
  }).join("") + '</div>';
  notes.forEach(function (nt) {
    var el = list.querySelector('.ntext[data-nid="' + nt.id + '"]'); if (!el) return;
    noteEds[nt.id] = window.NoteEdit.create(el, {
      text: nt.text, placeholder: "Escreva aqui…",
      onChange: function () { clearTimeout(noteSaveT[nt.id]); noteSaveT[nt.id] = setTimeout(function () { flushNote(nt.id); }, 450); }
    });
  });
  if (focusNote) { var ed = noteEds[focusNote]; focusNote = null; if (ed) ed.focus(true); }
}
function flushNote(id) {
  clearTimeout(noteSaveT[id]); delete noteSaveT[id];
  var ed = noteEds[id]; if (!ed) return;
  var v = ed.getText();
  var nt = (S.notes || []).find(function (x) { return x.id === id; });
  if (nt && nt.text !== v) api.noteUpdate({ id: id, text: v });
}
/* Botões de formatação: mousedown para não tirar o cursor do texto. */
body.addEventListener("mousedown", function (e) {
  var b = e.target.closest && e.target.closest(".sticky .fmt [data-f]"); if (!b) return;
  e.preventDefault();
  var id = attr(b, "[data-nid]", "data-nid"), ed = id && noteEds[id]; if (!ed) return;
  if (b.dataset.f === "bold") ed.bold(); else ed.toggleList(b.dataset.f);
});
body.addEventListener("focusout", function (e) {
  var el = e.target; if (!el.classList || !el.classList.contains("ntext")) return;
  flushNote(el.getAttribute("data-nid"));
  setTimeout(function () { if (tab === "notes" && !noteEditing()) updateNotes(); }, 50);
});

/* ---------- copiados ---------- */
function updateClips() {
  var list = $("#clist"), stat = $("#cstat"); if (!list) return;
  var on = S.settings.clipEnabled !== false;
  stat.innerHTML = on ? "" : '<button class="btn" data-act="clip-on">Ligar histórico</button>';
  var clips = S.clips.filter(function (c) { return c.pinned; }).concat(S.clips.filter(function (c) { return !c.pinned; }));
  if (!clips.length) {
    list.innerHTML = '<div class="empty"><strong>' + (on ? "Nada copiado ainda" : "Histórico desligado") + '</strong>' + (on ? "O que você copiar com Ctrl + C aparece aqui. Clique num item para copiar de novo." : "Ligue para guardar o que você copia.") + '</div>';
    return;
  }
  list.innerHTML = clips.map(function (c) {
    var saved = c.url ? L.findDuplicate(S, c.url) : null;
    var kind = c.url ? tileHTML(saved || { url: c.url, repo: L.parseRepo(c.url), title: "" }) : '<span class="kind">' + I.text + '</span>';
    return '<div class="clip" data-cid="' + esc(c.id) + '">' + kind +
      '<button class="main" data-act="clip-copy" title="Copiar de novo"><div class="txt' + (c.url ? " url" : "") + '">' + esc(c.text.length > 600 ? c.text.slice(0, 600) + "…" : c.text) + '</div><div class="when">' + ago(c.at) + (c.pinned ? " · fixado" : "") + '</div></button>' +
      '<div class="acts">' +
        (c.url ? (saved ? '<span class="saved">' + I.ok + 'Salvo</span>' : '<button class="btn" data-act="clip-save" data-url="' + esc(c.url) + '">Salvar link</button>') : '') +
        '<button class="ib pin" data-act="clip-pin" aria-pressed="' + !!c.pinned + '" title="' + (c.pinned ? "Desafixar" : "Fixar no topo") + '">' + I.pin + '</button>' +
        '<button class="ib del" data-act="clip-del" title="Apagar do histórico">' + I.x + '</button>' +
      '</div></div>';
  }).join("");
}

/* ---------- prateleira ---------- */
function updateShelf() {
  var list = $("#slist"); if (!list) return;
  if (!S.shelf.length) {
    list.innerHTML = '<div class="drop"><div><div class="big">' + I.upload + '</div><strong>Arraste arquivos para cá</strong>Eles ficam guardados aqui até você arrastar para outra pasta ou app.<br>Os arquivos não são copiados, só lembrados.</div></div>';
    return;
  }
  list.innerHTML = '<div class="shelf">' + S.shelf.map(function (f) {
    return '<div class="file' + (f.missing ? " missing" : "") + '" draggable="true" data-fid="' + esc(f.id) + '" title="' + esc(f.path) + '">' +
      (f.icon ? '<img src="' + esc(f.icon) + '" alt="">' : '<span class="ph"></span>') +
      '<span class="nm">' + esc(f.name) + '</span><span class="sz">' + (f.missing ? "não encontrado" : f.dir ? "pasta" : fmtSize(f.size)) + '</span>' +
      '<button class="ib x del" data-act="shelf-del" title="Tirar da prateleira">' + I.x + '</button></div>';
  }).join("") + '</div>';
}
body.addEventListener("dragstart", function (e) {
  var f = e.target.closest && e.target.closest("[data-fid]");
  if (!f) return;
  e.preventDefault();
  api.shelfDrag(f.dataset.fid);
});
body.addEventListener("dblclick", function (e) { var f = e.target.closest("[data-fid]"); if (f) api.shelfOpen(f.dataset.fid); });
body.addEventListener("contextmenu", function (e) { var f = e.target.closest("[data-fid]"); if (f) { e.preventDefault(); api.shelfReveal(f.dataset.fid); } });

/* ---------- tarefas ---------- */
function dueLabel(t) {
  if (!t.due) return { text: "", cls: "" };
  var d = new Date(t.due), now = new Date();
  var hm = pad(d.getHours()) + ":" + pad(d.getMinutes());
  var same = function (a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); };
  var tm = new Date(now); tm.setDate(tm.getDate() + 1);
  var txt = same(d, now) ? "hoje " + hm : same(d, tm) ? "amanhã " + hm : d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }) + " " + hm;
  var diff = d.getTime() - now.getTime();
  var cls = t.done ? "" : diff < 0 ? "late" : diff < 30 * 60000 ? "soon" : "";
  return { text: (cls === "late" ? "atrasada · " : "") + txt, cls: cls };
}
function taskHTML(t) {
  var dl = dueLabel(t);
  return '<div class="task' + (t.done ? " done" : "") + '" data-tid="' + esc(t.id) + '">' +
    '<input type="checkbox" class="check" data-act="task-toggle"' + (t.done ? " checked" : "") + ' aria-label="Concluir">' +
    '<span class="t">' + esc(t.text) + '</span>' + (dl.text ? '<span class="due ' + dl.cls + '">' + esc(dl.text) + '</span>' : '') +
    '<button class="ib del" data-act="task-del" title="Apagar tarefa">' + I.x + '</button></div>';
}
function updateTasks() {
  var list = $("#tlist"), prog = $("#tprog"); if (!list) return;
  var pending = S.tasks.filter(function (t) { return !t.done; }).sort(function (a, b) {
    if (a.due && b.due) return a.due.localeCompare(b.due);
    if (a.due) return -1; if (b.due) return 1;
    return String(b.createdAt).localeCompare(String(a.createdAt));
  });
  var done = S.tasks.filter(function (t) { return t.done; });
  var total = pending.length + done.length;
  prog.innerHTML = total ? '<div class="progress"><span>' + done.length + ' de ' + total + ' feitas</span><span class="track"><i style="width:' + Math.round(done.length / total * 100) + '%"></i></span></div>' : "";
  var h = "";
  if (!total) h = '<div class="empty"><strong>Nenhuma tarefa</strong>Escreva uma acima. Se escolher um horário, você recebe um lembrete do Windows.</div>';
  else {
    h += pending.length ? pending.map(taskHTML).join("") : '<div class="empty" style="padding:18px">Tudo feito por aqui.</div>';
    if (done.length) h += '<div class="h" style="margin-top:14px">Concluídas<span class="grow"></span><button class="btn ghost" data-act="task-clear">Limpar concluídas</button></div>' + done.map(taskHTML).join("");
  }
  list.innerHTML = h;
}

/* ---------- foco ---------- */
function pomoRemaining() { var p = S.pomo || {}; return p.running ? Math.max(0, p.endsAt - Date.now()) : (p.remaining || 0); }
function pomoTotal() { var p = S.pomo || {}; return (p.mode === "break" ? Number(S.settings.breakMin) || 5 : Number(S.settings.focusMin) || 25) * 60000; }
function updateFocus() {
  var p = S.pomo || {}, el = $("#ftime"); if (!el) return;
  var rem = pomoRemaining(), brk = p.mode === "break", total = pomoTotal();
  el.textContent = mmss(rem);
  $("#fring").classList.toggle("break", brk);
  var C = 2 * Math.PI * 104;
  $("#farc").setAttribute("stroke-dashoffset", (C * (1 - Math.min(1, Math.max(0, rem / total)))).toFixed(1));
  $("#flbl").textContent = p.running ? (brk ? "Pausa" : "Foco") : (rem < total ? "Pausado" : (brk ? "Pausa" : "Foco"));
  $("#mfocus").setAttribute("aria-pressed", String(!brk)); $("#mbreak").setAttribute("aria-pressed", String(brk));
  var main = $("#fmain");
  main.dataset.a = p.running ? "pause" : "start";
  main.textContent = p.running ? "Pausar" : (rem < total ? "Continuar" : "Iniciar");
  var cyc = p.cycles || 0, dots = "";
  for (var i = 0; i < 4; i++) dots += '<i class="' + (i < cyc % 4 || (cyc && cyc % 4 === 0) ? "on" : "") + '"></i>';
  $("#fdots").innerHTML = dots;
  $("#fcyc").textContent = cyc ? plural(cyc, "ciclo de foco concluído", "ciclos de foco concluídos") + (cyc % 4 === 0 ? ". Que tal uma pausa maior?" : "") : (brk ? "Hora de descansar a vista." : "Escolha uma tarefa e foque nela até o tempo acabar.");
}

/* ---------- pílula ---------- */
var MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
var WEEK = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
var WEEK_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
/* Próxima tarefa com horário nas próximas 24 horas (ou atrasada de hoje). */
function nextDueTask() {
  var now = Date.now(), best = null;
  (S.tasks || []).forEach(function (t) {
    if (t.done || !t.due) return;
    var ts = Date.parse(t.due);
    if (!isFinite(ts) || ts > now + 864e5 || ts < now - 6 * 3600e3) return;
    if (!best || ts < Date.parse(best.due)) best = t;
  });
  return best;
}
function miniRing(frac, brk) {
  var C = 2 * Math.PI * 7;
  return '<svg class="mring' + (brk ? " break" : "") + '" viewBox="0 0 18 18"><circle class="bg" cx="9" cy="9" r="7"/><circle class="fg" cx="9" cy="9" r="7" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + (C * (1 - frac)).toFixed(2) + '"/></svg>';
}
function renderPill() {
  var p = S.pomo || {}, left;
  var total = pomoTotal(), rem = pomoRemaining();
  var active = p.running || (p.remaining && p.remaining < total);
  var ms = MEDIA.state || {}, playingMedia = ms.has && ms.status === "Playing" && S.settings.media !== false;
  if (active) left = miniRing(rem / total, p.mode === "break") + (p.running ? "" : "Pausado ") + mmss(rem);
  else if (playingMedia) { var art = mediaArt(); left = (art ? '<img class="part" src="' + esc(art) + '" alt="">' : '<span class="pnote">' + I.music + '</span>') + '<span class="ptitle">' + esc(ms.title || appName(ms.app)) + '</span>'; }
  else if (lay().idle === "empty") left = "";
  else {
    var d = new Date(), sz = root.dataset.size;
    var dateTxt = sz === "p" ? d.getDate() + " " + MONTHS[d.getMonth()] : sz === "g" ? WEEK_LONG[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()] : WEEK[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()];
    left = '<span class="ptime">' + pad(d.getHours()) + ":" + pad(d.getMinutes()) + '</span><span class="pdate">' + dateTxt + '</span>';
  }
  var right = "", small = root.dataset.size === "p";
  if (pillMsg) right = '<span class="msg">' + (pillIcon || "") + esc(pillMsg) + '</span>';
  else if (playingMedia && !active) right = '<span class="eq"><i></i><i></i><i></i><i></i></span>';
  else if (lay().idle === "clock" || lay().idle === "empty") {
    if (S.sync && S.sync.on && S.sync.error) right += '<span class="stat warn" title="' + esc(S.sync.error) + '">' + I.cloudOff + '</span>';
  } else {
    var pend = pendingTasks(), nt = nextDueTask();
    if (nt && !small) {
      var dd = new Date(nt.due), soon = dd - Date.now() < 30 * 60000;
      right += '<span class="stat' + (soon ? " soon" : "") + '" title="' + esc(nt.text) + '">' + I.alarm + pad(dd.getHours()) + ":" + pad(dd.getMinutes()) +
        (root.dataset.size === "g" ? '<span class="ptask">' + esc(nt.text) + '</span>' : "") + '</span>';
    } else if (pend) right += '<span class="stat" title="Tarefas pendentes">' + I.check + pend + '</span>';
    if (!small && ms.has && ms.status !== "Playing" && S.settings.media !== false) right += '<span class="stat" title="' + esc(ms.title || "") + '">' + I.music + '</span>';
    if (!small && S.shelf.length) right += '<span class="stat" title="Arquivos na prateleira">' + I.tray + S.shelf.length + '</span>';
    if (!small && !nt && (S.notes || []).length) right += '<span class="stat" title="Notas">' + I.note + S.notes.length + '</span>';
    if (S.sync && S.sync.on && S.sync.error) right += '<span class="stat warn" title="' + esc(S.sync.error) + '">' + I.cloudOff + '</span>';
  }
  var html = '<span class="left">' + left + '</span><span class="right">' + right + '</span>';
  if (pill.innerHTML !== html) pill.innerHTML = html;
}
function flashPill(msg, icon, ms) {
  pillMsg = msg; pillIcon = icon || ""; renderPill();
  n.classList.remove("pulse"); void n.offsetWidth; n.classList.add("pulse");
  clearTimeout(pillMsgT);
  pillMsgT = setTimeout(function () { pillMsg = ""; pillIcon = ""; n.classList.remove("pulse"); renderPill(); }, ms || 8000);
}

/* ---------- toast ---------- */
var toastT = null;
function toast(msg) {
  var t = $("#toast");
  t.innerHTML = '<div class="toast">' + esc(msg) + '</div>';
  clearTimeout(toastT);
  toastT = setTimeout(function () { t.innerHTML = ""; }, 2200);
}

/* ---------- cliques ---------- */
function attr(el, sel, name) { var x = el.closest(sel); return x ? x.getAttribute(name) : null; }
document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-act]"); if (!b) return;
  var id = attr(b, "[data-id]", "data-id"), cid = attr(b, "[data-cid]", "data-cid"), tid = attr(b, "[data-tid]", "data-tid"), fid = attr(b, "[data-fid]", "data-fid");
  switch (b.dataset.act) {
    case "manager": api.openManager(); close(); break;
    case "menu": api.notchMenu(); break;
    case "cat": catFilter = b.dataset.cat; sel = 0; updateLinks(); break;
    case "open": api.openUrl(b.dataset.url); close(); break;
    case "fav": if (id) api.toggleFav(id); break;
    case "copy-url": api.copyText(b.dataset.url).then(function () { toast("Link copiado"); }); break;
    case "copy-calc": api.copyText(b.dataset.v).then(function () { toast("Resultado copiado"); }); break;
    case "edit": if (id) { api.openManager({ edit: id }); close(); } break;
    case "save-q": saveLink(b.dataset.url).then(function (ok) { if (ok) { q = ""; var i = $("#lq"); if (i) i.value = ""; updateLinks(); } }); break;
    case "clip-copy": if (cid) api.clipCopy(cid).then(function () { toast("Copiado"); }); break;
    case "clip-pin": if (cid) api.clipPin(cid); break;
    case "clip-del": if (cid) api.clipDelete(cid); break;
    case "clip-clear": api.clipClear(); break;
    case "clip-on": api.setSettings({ clipEnabled: true }); break;
    case "clip-save": saveLink(b.dataset.url); break;
    case "shelf-del": if (fid) api.shelfRemove(fid); break;
    case "shelf-clear": api.shelfClear(); break;
    case "task-toggle": if (tid) api.taskToggle(tid); break;
    case "task-del": if (tid) api.taskDelete(tid); break;
    case "task-clear": api.taskClearDone(); break;
    case "pomo": api.pomo(b.dataset.a); break;
    case "media": api.mediaCmd(b.dataset.c); if (b.dataset.c === "toggle" && MEDIA.state.has) { MEDIA.state.status = MEDIA.state.status === "Playing" ? "Paused" : "Playing"; updateMedia(true); renderPill(); } break;
    case "note-new": api.noteAdd({}).then(function (r) { if (r && r.id) { focusNote = r.id; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); updateNotes(); } }); break;
    case "note-color": (function () { var nid = attr(b, "[data-nid]", "data-nid"); if (nid) api.noteUpdate({ id: nid, color: b.dataset.c }); })(); break;
    case "note-float": (function () { var nid = attr(b, "[data-nid]", "data-nid"); if (nid) { api.noteFloat(nid); close(); } })(); break;
    case "note-del": (function () { var nid = attr(b, "[data-nid]", "data-nid"); if (nid) api.noteDelete(nid); })(); break;
  }
});

/* ---------- eventos do app ---------- */
function onState(s, first) {
  var prevW = S.layout ? S.layout.open.w : 0;
  S = s;
  applyLayout();
  if (first || (S.layout && S.layout.open.w !== prevW)) { renderHead(); renderView(); }
  else {
    head.querySelectorAll("[data-tab]").forEach(function (b) {
      var bd = b.querySelector(".badge"), want = badge(b.dataset.tab);
      if ((bd ? bd.outerHTML : "") !== want) { if (bd) bd.remove(); if (want) b.insertAdjacentHTML("beforeend", want); }
    });
    placeInd();
    update();
  }
  renderPill();
}
api.on("state", function (s) { onState(s, false); });
api.on("icons", function (m) { ICONS = m || {}; update(); });
api.on("media", function (m) {
  if (!m) return;
  if (m.state) MEDIA.state = m.state;
  if (typeof m.art === "string") { MEDIA.art = m.art; MEDIA.artKey = m.artKey || ""; }
  if (tab === "media" && isOpen) updateMedia(false);
  renderPill();
});
api.on("notch:open", function (p) { open(p && p.tab, p && p.focus); });
api.on("notch:blur", function () { if (isOpen && !dragDepth) close(); });
api.on("notch:compact", function (p) {
  if (S.layout) { S.layout.compact = !!(p && p.compact); if (p && p.mode) S.layout.mode = p.mode; }
  root.dataset.compact = p && p.compact ? "1" : "0";
  if (p && p.mode) root.dataset.mode = p.mode;
  if (!(p && p.compact)) { clearTimeout(openT); n.classList.remove("peek"); }
});
api.on("notch:closed", function () { isOpen = false; clearTimeout(closeT); n.classList.remove("open"); });
api.on("notch:preview", function () {
  isOpen = true;
  requestAnimationFrame(function () { n.classList.add("open"); placeInd(); });
  scheduleClose(1800);
});
api.on("notch:alert", function (p) {
  if (!p) return;
  if (p.kind === "task") flashPill(p.text, I.check, 12000);
  else if (p.kind === "pomo") flashPill(p.mode === "break" ? "Hora da pausa" : "Pausa encerrada", I.timer, 10000);
});
api.on("notch:clip-link", function () { clipLinkAt = Date.now(); if (!isOpen) flashPill("Link copiado", I.link, 7000); });

setInterval(function () {
  renderPill();
  if (tab === "focus" && isOpen) updateFocus();
  if (tab === "media" && isOpen) updateMedia(false);
  var fb = head.querySelector("[data-fbadge]");
  if (fb && S.pomo && S.pomo.running) fb.textContent = mmss(S.pomo.endsAt - Date.now());
}, 500);

Promise.all([api.getState(), api.getIcons ? api.getIcons() : {}, api.mediaGet ? api.mediaGet() : null]).then(function (r) {
  ICONS = r[1] || {};
  if (r[2]) { MEDIA.state = r[2].state || { has: false }; MEDIA.art = r[2].art || ""; MEDIA.artKey = r[2].artKey || ""; }
  onState(r[0], true);
});
})();
