const { app, BrowserWindow, Menu, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

let mainWin = null;

function send(channel, payload) {
  if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send(channel, payload);
}

function setupAutoUpdate() {
  // electron-updater only works in the packaged Windows build.
  if (!app.isPackaged) return;
  let autoUpdater;
  try {
    autoUpdater = require("electron-updater").autoUpdater;
  } catch {
    return;
  }
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;

  autoUpdater.on("checking-for-update", () => send("update-status", { state: "checking" }));
  autoUpdater.on("update-available", (info) =>
    send("update-status", { state: "available", version: info && info.version }));
  autoUpdater.on("update-not-available", () =>
    send("update-status", { state: "up-to-date", version: app.getVersion() }));
  autoUpdater.on("download-progress", (p) =>
    send("update-status", { state: "downloading", percent: Math.round(p.percent || 0) }));
  autoUpdater.on("update-downloaded", (info) =>
    send("update-status", { state: "downloaded", version: info && info.version }));
  autoUpdater.on("error", (err) =>
    send("update-status", { state: "error", message: String((err && err.message) || err) }));

  // Remember where the downloaded installer lives so we can launch it
  // directly as a fallback if quitAndInstall does nothing.
  let downloadedFile = null;
  autoUpdater.on("update-downloaded", (info) => {
    try { downloadedFile = (info && info.downloadedFile) || null; } catch { /* ignore */ }
  });

  ipcMain.handle("update:get-version", () => app.getVersion());
  ipcMain.handle("update:check", async () => {
    try { await autoUpdater.checkForUpdates(); }
    catch (e) { send("update-status", { state: "error", message: String((e && e.message) || e) }); }
  });
  ipcMain.handle("update:download", async () => {
    try { await autoUpdater.downloadUpdate(); }
    catch (e) { send("update-status", { state: "error", message: String((e && e.message) || e) }); }
  });
  ipcMain.handle("update:install", () => {
    // electron-updater's quitAndInstall expects electron-builder's own
    // NSIS installer. Ours is a custom makensis Setup, so launching it
    // directly (step 2) is the reliable path — the Setup's finish page
    // then relaunches Hisably.exe automatically.
    try {
      const cacheDir = path.join(app.getPath("userData"), "..", "hisably-updater");
      const candidates = [];
      if (downloadedFile) candidates.push(downloadedFile);
      try {
        for (const name of fs.readdirSync(cacheDir)) {
          if (/setup.*\.exe$/i.test(name)) candidates.push(path.join(cacheDir, name));
        }
      } catch { /* ignore */ }
      const exe = candidates.find(p => p && fs.existsSync(p));
      if (exe) {
        // Close the app first so the Setup can replace files, then open
        // the installer. The Setup relaunches the app when it finishes.
        app.quit();
        setTimeout(() => {
          const child = spawn(exe, [], { detached: true, stdio: "ignore" });
          child.unref();
        }, 800);
        return;
      }
    } catch { /* fall through to standard path */ }
    try { autoUpdater.quitAndInstall(false, true); } catch { /* ignore */ }
  });

  // Quiet check shortly after launch (only informs; never auto-downloads).
  setTimeout(() => { autoUpdater.checkForUpdates().catch(() => {}); }, 5000);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 360,
    minHeight: 600,
    title: "Hisably — আমার সম্পূর্ণ টাকার হিসাব",
    icon: path.join(__dirname, "icon.png"),
    autoHideMenuBar: true,
    backgroundColor: "#eef2ec",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  mainWin = win;
  win.loadFile(path.join(__dirname, "app", "index.html"));
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  setupAutoUpdate();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
