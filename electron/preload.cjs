const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("hisablyDesktop", {
  isDesktop: true,
  getVersion: () => ipcRenderer.invoke("update:get-version"),
  checkForUpdate: () => ipcRenderer.invoke("update:check"),
  downloadUpdate: () => ipcRenderer.invoke("update:download"),
  installUpdate: () => ipcRenderer.invoke("update:install"),
  onUpdateStatus: (cb) => {
    const listener = (_e, payload) => cb(payload);
    ipcRenderer.on("update-status", listener);
    return () => ipcRenderer.removeListener("update-status", listener);
  },
});
