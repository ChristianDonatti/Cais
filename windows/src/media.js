"use strict";
/* Controle de mídia: um processo do PowerShell conversa com o controle de mídia do Windows
   (Spotify, navegador, players) e manda o que está tocando. Os comandos vão pela entrada dele. */
const { spawn } = require("child_process");
const path = require("path");
const FS = require("./fullscreen.js");

let proc = null, stopped = true, restarts = 0, unsupported = false, onUpdate = () => {};
let state = { has: false }, art = { key: "", data: "" };

function scriptPath() {
  return path.join(__dirname, "media.ps1").replace("app.asar" + path.sep, "app.asar.unpacked" + path.sep);
}
function psExe() {
  return path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
}
function launch() {
  if (stopped || proc) return;
  try {
    proc = spawn(psExe(), ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", scriptPath()], { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] });
  } catch (e) { proc = null; unsupported = true; return; }
  let buf = "";
  proc.stdout.setEncoding("utf8");
  proc.stdout.on("data", d => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).replace(/^\uFEFF/, "").trim();
      buf = buf.slice(i + 1);
      if (line) handle(line);
    }
  });
  proc.stdin.on("error", () => {});
  proc.on("error", () => {});
  proc.on("exit", code => {
    proc = null;
    if (stopped) return;
    state = { has: false };
    onUpdate(payload(false));
    if (code === 2 || code === 3) { unsupported = true; return; }
    restarts++;
    setTimeout(launch, Math.min(60000, 3000 * restarts));
  });
}
function handle(line) {
  let m;
  try { m = JSON.parse(line); } catch (e) { return; }
  if (m.t === "art") { art = { key: m.key || "", data: m.data || "" }; onUpdate(payload(true)); }
  else if (m.t === "state") { m.at = Date.now(); state = m; restarts = 0; onUpdate(payload(false)); }
  else if (m.t === "error") unsupported = true;
}
function payload(withArt) {
  const p = { state, artKey: art.key };
  if (withArt) p.art = art.data;
  return p;
}
function start(cb) {
  if (process.platform !== "win32") return false;
  onUpdate = cb || onUpdate;
  stopped = false;
  launch();
  return true;
}
function stop() {
  stopped = true;
  if (proc) { try { proc.stdin.end(); proc.kill(); } catch (e) {} proc = null; }
  state = { has: false };
}
// Teclas de mídia do teclado: usadas para o volume e como plano B se o controle do Windows não responder.
const VK = { toggle: 0xB3, next: 0xB0, prev: 0xB1, volup: 0xAF, voldown: 0xAE, mute: 0xAD };
function command(cmd) {
  const c = String(cmd || "").trim();
  const name = c.split(" ")[0];
  if (["volup", "voldown", "mute"].indexOf(name) >= 0) return FS.pressKey(VK[name]);
  if (proc && proc.stdin.writable && !unsupported) { proc.stdin.write(c + "\n"); return true; }
  if (VK[name]) return FS.pressKey(VK[name]);
  return false;
}
function current() { return { state, artKey: art.key, art: art.data, unsupported }; }

module.exports = { start, stop, command, current };
