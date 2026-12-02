(function () {
"use strict";
var api = window.api, L = window.LU;
var id = new URLSearchParams(location.search).get("id");
var t = document.getElementById("t"), colors = document.getElementById("colors"), top = document.getElementById("b-top");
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
function flush() {
  clearTimeout(saveT);
  if (t.value !== lastSent) { lastSent = t.value; api.noteUpdate({ id: id, text: t.value }); }
}
t.addEventListener("input", function () { clearTimeout(saveT); saveT = setTimeout(flush, 450); });
t.addEventListener("blur", flush);
window.addEventListener("beforeunload", flush);
document.addEventListener("keydown", function (e) {
  if (e.ctrlKey && (e.key === "n" || e.key === "N")) { e.preventDefault(); api.noteAdd({ color: color, float: true }); }
  if (e.key === "Escape") colors.classList.remove("on");
});
function onState(s, first) {
  var n = (s.notes || []).find(function (x) { return x.id === id; });
  if (!n) return;
  applyColor(n.color);
  var typing = document.activeElement === t && t.value !== lastSent;
  if (first || (!typing && t.value !== n.text)) { t.value = n.text; lastSent = n.text; }
}
api.on("state", function (s) { onState(s, false); });
api.getState().then(function (s) {
  onState(s, true);
  if (!t.value) t.focus();
  api.noteInfo(id).then(function (r) { top.setAttribute("aria-pressed", String(!!(r && r.top))); });
});
})();
