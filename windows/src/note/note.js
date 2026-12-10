(function () {
"use strict";
var api = window.api, L = window.LU;
var id = new URLSearchParams(location.search).get("id");
var tEl = document.getElementById("t"), colors = document.getElementById("colors"), top = document.getElementById("b-top");
var color = "amarelo", saveT = null, lastSent = null;

function applyColor(c) {
  color = L.NOTE_COLORS[c] ? c : "amarelo";
  var v = L.NOTE_COLORS[color];
  document.documentElement.style.setProperty("--bg", v.bg);
  document.documentElement.style.setProperty("--ink", v.ink);
}
colors.innerHTML = Object.keys(L.NOTE_COLORS).map(function (k) { return '<i data-c="' + k + '" style="--c:' + L.NOTE_COLORS[k].bg + '" title="' + k + '"></i>'; }).join("");
colors.addEventListener("click", function (e) {
  var c = e.target.getAttribute("data-c"); if (!c) return;
  applyColor(c); colors.classList.remove("on");
  api.noteUpdate({ id: id, color: c });
});
document.getElementById("b-color").addEventListener("click", function () { colors.classList.toggle("on"); });
document.getElementById("b-new").addEventListener("click", function () { api.noteAdd({ color: color, float: true }); });
document.getElementById("b-close").addEventListener("click", function () { flush(); api.noteCloseWin(id); });
top.addEventListener("click", function () {
  var on = top.getAttribute("aria-pressed") !== "true";
  api.noteTop({ id: id, on: on }).then(function (r) { if (r && r.ok) top.setAttribute("aria-pressed", String(on)); });
});
var ed = window.NoteEdit.create(tEl, {
  placeholder: "Escreva aqui…",
  onChange: function () { clearTimeout(saveT); saveT = setTimeout(flush, 450); }
});
function flush() {
  clearTimeout(saveT);
  var v = ed.getText();
  if (v !== lastSent) { lastSent = v; api.noteUpdate({ id: id, text: v }); }
}
tEl.addEventListener("blur", flush);
document.getElementById("fmt").addEventListener("mousedown", function (e) {
  var b = e.target.closest("[data-f]"); if (!b) return;
  e.preventDefault(); // não tira o cursor do texto
  if (b.dataset.f === "bold") ed.bold(); else ed.toggleList(b.dataset.f);
});
// Clicar no espaço vazio abaixo do texto põe o cursor no fim.
document.getElementById("wrap").addEventListener("mousedown", function (e) {
  if (e.target.id === "wrap") { e.preventDefault(); ed.focus(true); }
});
window.addEventListener("beforeunload", flush);
document.addEventListener("keydown", function (e) {
  if (e.ctrlKey && (e.key === "n" || e.key === "N")) { e.preventDefault(); api.noteAdd({ color: color, float: true }); }
  if (e.key === "Escape") colors.classList.remove("on");
});
function onState(s, first) {
  var n = (s.notes || []).find(function (x) { return x.id === id; });
  if (!n) return;
  applyColor(n.color);
  var focused = document.activeElement === tEl;
  var cur = ed.getText();
  if (first || (!focused && cur !== n.text) || (focused && cur === lastSent && n.text !== cur)) { ed.setText(n.text); lastSent = n.text; }
}
api.on("state", function (s) { onState(s, false); });
api.getState().then(function (s) {
  onState(s, true);
  if (!ed.getText()) ed.focus(true);
  api.noteInfo(id).then(function (r) { top.setAttribute("aria-pressed", String(!!(r && r.top))); });
});
})();
