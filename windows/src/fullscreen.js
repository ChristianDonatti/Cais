"use strict";
/* Detecta se o app em primeiro plano está em tela cheia (jogo, vídeo, apresentação),
   consultando o Windows. Em outros sistemas, ou se algo falhar, simplesmente não faz nada. */

let api = null;

function load() {
  if (api !== null) return api;
  api = false;
  if (process.platform !== "win32") return api;
  try {
    const koffi = require("koffi");
    const user32 = koffi.load("user32.dll");
    const shell32 = koffi.load("shell32.dll");
    const RECT = koffi.struct("LU_RECT", { left: "int32", top: "int32", right: "int32", bottom: "int32" });
    const MONITORINFO = koffi.struct("LU_MONITORINFO", { cbSize: "uint32", rcMonitor: RECT, rcWork: RECT, dwFlags: "uint32" });
    api = {
      koffi,
      RECT, MONITORINFO,
      GetForegroundWindow: user32.func("void *GetForegroundWindow()"),
      GetWindowRect: user32.func("bool GetWindowRect(void *hWnd, _Out_ LU_RECT *lpRect)"),
      MonitorFromWindow: user32.func("void *MonitorFromWindow(void *hwnd, uint32 dwFlags)"),
      MonitorFromHandle: user32.func("void *MonitorFromWindow(uintptr_t hwnd, uint32 dwFlags)"),
      GetMonitorInfoW: user32.func("bool GetMonitorInfoW(void *hMonitor, _Inout_ LU_MONITORINFO *lpmi)"),
      IsZoomed: user32.func("bool IsZoomed(void *hWnd)"),
      IsWindowVisible: user32.func("bool IsWindowVisible(void *hWnd)"),
      GetClassNameW: user32.func("int GetClassNameW(void *hWnd, _Out_ uint8_t *lpClassName, int nMaxCount)"),
      SHQueryUserNotificationState: shell32.func("int32 SHQueryUserNotificationState(_Out_ int32 *pquns)"),
      keybd_event: user32.func("void keybd_event(uint8 bVk, uint8 bScan, uint32 dwFlags, uintptr_t dwExtraInfo)")
    };
  } catch (e) {
    api = false;
  }
  return api;
}

function addr(p) {
  try { return p ? String(api.koffi.address(p)) : "0"; } catch (e) { return "0"; }
}
function bufAddr(buf) {
  try { return buf.length >= 8 ? String(buf.readBigUInt64LE(0)) : String(buf.readUInt32LE(0)); } catch (e) { return "0"; }
}
function className(h) {
  try {
    const buf = Buffer.alloc(512);
    const n = api.GetClassNameW(h, buf, 255);
    return buf.toString("utf16le", 0, Math.max(0, n) * 2);
  } catch (e) { return ""; }
}

const DESKTOP_CLASSES = ["Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd"];

/* Devolve true/false, ou null quando não dá para saber (ex.: o foco está numa janela do próprio app). */
function check(ownHandles, notchHandle) {
  const a = load();
  if (!a) return false;
  try {
    // Estado que o próprio Windows informa: 3 = jogo em tela cheia (Direct3D), 4 = modo apresentação.
    const q = [0];
    if (a.SHQueryUserNotificationState(q) === 0 && (q[0] === 3 || q[0] === 4)) return true;

    const fg = a.GetForegroundWindow();
    const fgAddr = addr(fg);
    if (fgAddr === "0") return false;
    if (ownHandles.indexOf(fgAddr) >= 0) return null;
    if (!a.IsWindowVisible(fg)) return false;
    if (DESKTOP_CLASSES.indexOf(className(fg)) >= 0) return false;

    // Só importa a tela onde o notch está.
    const monFg = a.MonitorFromWindow(fg, 2);
    if (notchHandle) {
      const monNotch = a.MonitorFromHandle(BigInt(notchHandle), 2);
      if (addr(monFg) !== addr(monNotch)) return false;
    }
    const r = {};
    if (!a.GetWindowRect(fg, r)) return false;
    const mi = { cbSize: a.koffi.sizeof(a.MONITORINFO), rcMonitor: {}, rcWork: {}, dwFlags: 0 };
    if (!a.GetMonitorInfoW(monFg, mi)) return false;
    const m = mi.rcMonitor;
    const covers = r.left <= m.left && r.top <= m.top && r.right >= m.right && r.bottom >= m.bottom;
    // Janela maximizada normal não conta (com a barra de tarefas oculta ela também cobre a tela).
    return covers && !a.IsZoomed(fg);
  } catch (e) {
    return false;
  }
}

/* Aperta uma tecla virtual (tecla de mídia ou volume). */
function pressKey(vk) {
  const a = load();
  if (!a) return false;
  try { a.keybd_event(vk, 0, 0, 0); a.keybd_event(vk, 0, 2, 0); return true; } catch (e) { return false; }
}

module.exports = { available: () => !!load(), check, bufAddr, pressKey };
