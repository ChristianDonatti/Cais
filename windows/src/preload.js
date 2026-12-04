"use strict";
const { contextBridge, ipcRenderer, webUtils } = require("electron");

const inv = (ch) => (arg) => ipcRenderer.invoke(ch, arg);

contextBridge.exposeInMainWorld("api", {
  getState: inv("state:get"),
  setLinks: inv("links:set"),
  setSettings: inv("settings:set"),
  setKey: inv("key:set"),
  aiClassify: inv("ai:classify"),
  openUrl: inv("open:url"),
  openManager: inv("open:manager"),
  openDataFolder: inv("open:dataFolder"),
  copyText: inv("copy:text"),
  addLink: inv("link:add"),
  pageInfo: inv("page:info"),
  noteAdd: inv("note:add"),
  noteUpdate: inv("note:update"),
  noteDelete: inv("note:delete"),
  noteFloat: inv("note:float"),
  noteTop: inv("note:top"),
  noteInfo: inv("note:info"),
  noteCloseWin: inv("note:closeWin"),
  toggleFav: inv("link:fav"),
  clipCopy: inv("clip:copy"),
  clipPin: inv("clip:pin"),
  clipDelete: inv("clip:delete"),
  clipClear: inv("clip:clear"),
  shelfAdd: inv("shelf:add"),
  shelfRemove: inv("shelf:remove"),
  shelfClear: inv("shelf:clear"),
  shelfOpen: inv("shelf:open"),
  shelfReveal: inv("shelf:reveal"),
  shelfDrag: (id) => ipcRenderer.send("shelf:drag", id),
  taskAdd: inv("task:add"),
  taskToggle: inv("task:toggle"),
  taskDelete: inv("task:delete"),
  taskClearDone: inv("task:clearDone"),
  pomo: inv("pomo"),
  notchExpand: inv("notch:expand"),
  mediaCmd: inv("media:cmd"),
  mediaGet: inv("media:get"),
  notchMenu: inv("notch:menu"),
  getDisplays: inv("displays:get"),
  getIcons: inv("icons:get"),
  syncDetect: inv("sync:detect"),
  syncUseDrive: inv("sync:useDrive"),
  syncChoose: inv("sync:choose"),
  syncOff: inv("sync:off"),
  syncNow: inv("sync:now"),
  ghLogin: inv("gh:login"),
  ghCancel: inv("gh:cancel"),
  ghRecreate: inv("gh:recreate"),
  ghPair: inv("gh:pair"),
  ghPairInfo: inv("gh:pairInfo"),
  checkUpdate: inv("update:check"),
  forceShowNotch: inv("notch:force-show"),
  installUpdate: inv("update:install"),
  pathForFile: (file) => { try { return webUtils.getPathForFile(file); } catch (e) { return ""; } },
  on: (channel, cb) => {
    const ok = ["state", "icons", "navigate", "notch:open", "notch:blur", "notch:alert", "notch:clip-link", "notch:preview", "notch:closed", "notch:compact", "notch:hover", "media"];
    if (ok.indexOf(channel) < 0) return () => {};
    const h = (e, payload) => cb(payload);
    ipcRenderer.on(channel, h);
    return () => ipcRenderer.removeListener(channel, h);
  }
});
