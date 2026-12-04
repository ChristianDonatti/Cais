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
    const kernel32 = koffi.load("kernel32.dll");
    const RECT = koffi.struct("LU_RECT", { left: "int32", top: "int32", right: "int32", bottom: "int32" });
    const MONITORINFO = koffi.struct("LU_MONITORINFO", { cbSize: "uint32", rcMonitor: RECT, rcWork: RECT, dwFlags: "uint32" });
    const APPBARDATA = koffi.struct("LU_APPBARDATA", { cbSize: "uint32", hWnd: "uintptr_t", uCallbackMessage: "uint32", uEdge: "uint32", rc: RECT, lParam: "intptr_t" });
    api = {
      koffi,
      RECT, MONITORINFO, APPBARDATA,
      GetForegroundWindow: user32.func("void *GetForegroundWindow()"),
      GetWindowRect: user32.func("bool GetWindowRect(void *hWnd, _Out_ LU_RECT *lpRect)"),
      MonitorFromWindow: user32.func("void *MonitorFromWindow(void *hwnd, uint32 dwFlags)"),
      MonitorFromHandle: user32.func("void *MonitorFromWindow(uintptr_t hwnd, uint32 dwFlags)"),
      GetMonitorInfoW: user32.func("bool GetMonitorInfoW(void *hMonitor, _Inout_ LU_MONITORINFO *lpmi)"),
      IsZoomed: user32.func("bool IsZoomed(void *hWnd)"),
      IsWindowVisible: user32.func("bool IsWindowVisible(void *hWnd)"),
      GetClassNameW: user32.func("int GetClassNameW(void *hWnd, _Out_ uint8_t *lpClassName, int nMaxCount)"),
      SHQueryUserNotificationState: shell32.func("int32 SHQueryUserNotificationState(_Out_ int32 *pquns)"),
      keybd_event: user32.func("void keybd_event(uint8 bVk, uint8 bScan, uint32 dwFlags, uintptr_t dwExtraInfo)"),
      GetWindowThreadProcessId: user32.func("uint32 GetWindowThreadProcessId(void *hWnd, _Out_ uint32 *lpdwProcessId)"),
      OpenProcess: kernel32.func("void *OpenProcess(uint32 dwDesiredAccess, bool bInheritHandle, uint32 dwProcessId)"),
      QueryFullProcessImageNameW: kernel32.func("bool QueryFullProcessImageNameW(void *hProcess, uint32 dwFlags, _Out_ uint8_t *lpExeName, _Inout_ uint32 *lpdwSize)"),
      CloseHandle: kernel32.func("bool CloseHandle(void *hObject)"),
      SHAppBarMessage: shell32.func("uintptr_t SHAppBarMessage(uint32 dwMessage, _Inout_ LU_APPBARDATA *pData)"),
      GetMonitorInfoByHandle: user32.func("bool GetMonitorInfoW(void *hMonitor, _Inout_ LU_MONITORINFO *lpmi)")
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

/* Diz se o app em primeiro plano está em tela cheia NA TELA DO NOTCH.
   Devolve { full, why, exe, hwnd }, ou null quando o foco está numa janela do próprio app. */
function check(ownHandles, notchHandle, ignoreHwnd) {
  const a = load();
  const no = { full: false, why: "", exe: "", hwnd: "" };
  if (!a) return no;
  try {
    const fg = a.GetForegroundWindow();
    const fgAddr = addr(fg);
    if (fgAddr === "0") return no;
    if (ownHandles.indexOf(fgAddr) >= 0) return null;
    if (!a.IsWindowVisible(fg)) return no;
    if (DESKTOP_CLASSES.indexOf(className(fg)) >= 0) return no;
    if (ignoreHwnd && fgAddr === ignoreHwnd) return Object.assign({}, no, { hwnd: fgAddr });

    // Só importa a tela onde o notch está: tela cheia no outro monitor não esconde o notch.
    const monFg = a.MonitorFromWindow(fg, 2);
    if (notchHandle) {
      const monNotch = a.MonitorFromHandle(BigInt(notchHandle), 2);
      if (addr(monFg) !== addr(monNotch)) return Object.assign({}, no, { hwnd: fgAddr });
    }
    const exe = exeOf(fg);
    // Estado que o próprio Windows informa: 3 = jogo em tela cheia (Direct3D), 4 = modo apresentação.
    const q = [0];
    if (a.SHQueryUserNotificationState(q) === 0 && (q[0] === 3 || q[0] === 4)) {
      return { full: true, why: q[0] === 4 ? "presentation" : "d3d", exe, hwnd: fgAddr };
    }
    const r = {};
    if (!a.GetWindowRect(fg, r)) return Object.assign({}, no, { hwnd: fgAddr, exe });
    const mi = { cbSize: a.koffi.sizeof(a.MONITORINFO), rcMonitor: {}, rcWork: {}, dwFlags: 0 };
    if (!a.GetMonitorInfoW(monFg, mi)) return Object.assign({}, no, { hwnd: fgAddr, exe });
    const m = mi.rcMonitor;
    const covers = r.left <= m.left && r.top <= m.top && r.right >= m.right && r.bottom >= m.bottom;
    // Janela maximizada normal não conta (com a barra de tarefas oculta ela também cobre a tela).
    const full = covers && !a.IsZoomed(fg);
    return { full, why: full ? "covers" : "", exe, hwnd: fgAddr };
  } catch (e) {
    return no;
  }
}

/* Nome do programa (sem .exe) dono de uma janela, em minúsculas. */
const exeCache = new Map();
function exeOf(hwnd) {
  const a = api;
  try {
    const pid = [0];
    a.GetWindowThreadProcessId(hwnd, pid);
    if (!pid[0]) return "";
    if (exeCache.has(pid[0])) return exeCache.get(pid[0]);
    const h = a.OpenProcess(0x1000, false, pid[0]); // PROCESS_QUERY_LIMITED_INFORMATION
    if (!h || addr(h) === "0") return "";
    const buf = Buffer.alloc(2048), size = [1000];
    let name = "";
    if (a.QueryFullProcessImageNameW(h, 0, buf, size)) {
      name = buf.toString("utf16le", 0, size[0] * 2).split(/[\\/]/).pop().replace(/\.exe$/i, "").toLowerCase();
    }
    a.CloseHandle(h);
    if (exeCache.size > 200) exeCache.clear();
    exeCache.set(pid[0], name);
    return name;
  } catch (e) { return ""; }
}

/* O que está em primeiro plano na tela do notch.
   Devolve null quando o foco está numa janela do próprio app (aí não muda nada). */
function foreground(ownHandles, notchHandle) {
  const a = load();
  if (!a) return { sameMonitor: false, maximized: false, exe: "" };
  try {
    const fg = a.GetForegroundWindow();
    const fgAddr = addr(fg);
    if (fgAddr === "0") return { sameMonitor: false, maximized: false, exe: "" };
    if (ownHandles.indexOf(fgAddr) >= 0) return null;
    const cls = className(fg);
    if (DESKTOP_CLASSES.indexOf(cls) >= 0 || !a.IsWindowVisible(fg)) return { sameMonitor: false, maximized: false, exe: "" };
    const monFg = a.MonitorFromWindow(fg, 2);
    let same = true;
    if (notchHandle) same = addr(monFg) === addr(a.MonitorFromHandle(BigInt(notchHandle), 2));
    let maximized = !!a.IsZoomed(fg);
    if (!maximized) {
      // Janelas "encaixadas" que ocupam a área toda também contam.
      const r = {}, mi = { cbSize: a.koffi.sizeof(a.MONITORINFO), rcMonitor: {}, rcWork: {}, dwFlags: 0 };
      if (a.GetWindowRect(fg, r) && a.GetMonitorInfoW(monFg, mi)) {
        const w = mi.rcWork;
        maximized = r.left <= w.left + 8 && r.top <= w.top + 8 && r.right >= w.right - 8 && r.bottom >= w.bottom - 8;
      }
    }
    return { sameMonitor: same, maximized, exe: exeOf(fg) };
  } catch (e) {
    return { sameMonitor: false, maximized: false, exe: "" };
  }
}

/* ---------- faixa reservada (AppBar) ----------
   Registra o notch como uma "barra de aplicativo" do Windows, igual à barra de tarefas:
   o Windows tira essa faixa da área útil e as janelas maximizadas não ficam mais atrás dele. */
const ABM_NEW = 0, ABM_REMOVE = 1, ABM_QUERYPOS = 2, ABM_SETPOS = 3;
const EDGES = { left: 0, top: 1, right: 2, bottom: 3 };
const APPBAR_MSG = 0x8000 + 0x51; // WM_APP + 0x51
let appbar = null; // { hwnd, edge, thickness }

function appbarData(hwnd, edge, rc) {
  return { cbSize: api.koffi.sizeof(api.APPBARDATA), hWnd: BigInt(hwnd), uCallbackMessage: APPBAR_MSG, uEdge: EDGES[edge], rc: rc || { left: 0, top: 0, right: 0, bottom: 0 }, lParam: 0 };
}
/* Reserva `thickness` pixels físicos na borda `edge` do monitor da janela. Devolve o retângulo reservado (pixels físicos) ou null. */
function appbarSet(hwnd, edge, thickness) {
  const a = load();
  if (!a || !hwnd || hwnd === "0" || !(edge in EDGES)) return null;
  try {
    if (appbar && appbar.hwnd !== hwnd) appbarRemove();
    if (!appbar) {
      a.SHAppBarMessage(ABM_NEW, appbarData(hwnd, edge));
      appbar = { hwnd, edge, thickness };
    }
    appbar.edge = edge; appbar.thickness = thickness;
    const mon = a.MonitorFromHandle(BigInt(hwnd), 2);
    const mi = { cbSize: a.koffi.sizeof(a.MONITORINFO), rcMonitor: {}, rcWork: {}, dwFlags: 0 };
    if (!a.GetMonitorInfoByHandle(mon, mi)) return null;
    const m = mi.rcMonitor;
    const d = appbarData(hwnd, edge, { left: m.left, top: m.top, right: m.right, bottom: m.bottom });
    if (edge === "top") d.rc.bottom = m.top + thickness;
    if (edge === "bottom") d.rc.top = m.bottom - thickness;
    if (edge === "left") d.rc.right = m.left + thickness;
    if (edge === "right") d.rc.left = m.right - thickness;
    a.SHAppBarMessage(ABM_QUERYPOS, d);
    // O Windows pode ter empurrado a faixa (por exemplo, para fora da barra de tarefas): refaz a espessura.
    if (edge === "top") d.rc.bottom = d.rc.top + thickness;
    if (edge === "bottom") d.rc.top = d.rc.bottom - thickness;
    if (edge === "left") d.rc.right = d.rc.left + thickness;
    if (edge === "right") d.rc.left = d.rc.right - thickness;
    a.SHAppBarMessage(ABM_SETPOS, d);
    return { x: d.rc.left, y: d.rc.top, width: d.rc.right - d.rc.left, height: d.rc.bottom - d.rc.top };
  } catch (e) {
    return null;
  }
}
function appbarRemove() {
  const a = load();
  if (!a || !appbar) { appbar = null; return; }
  try { a.SHAppBarMessage(ABM_REMOVE, appbarData(appbar.hwnd, appbar.edge)); } catch (e) {}
  appbar = null;
}

/* Aperta uma tecla virtual (tecla de mídia ou volume). */
function pressKey(vk) {
  const a = load();
  if (!a) return false;
  try { a.keybd_event(vk, 0, 0, 0); a.keybd_event(vk, 0, 2, 0); return true; } catch (e) { return false; }
}

module.exports = { available: () => !!load(), check, foreground, bufAddr, pressKey, appbarSet, appbarRemove, appbarActive: () => !!appbar, APPBAR_MSG };
