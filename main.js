const { app, BrowserWindow, Menu, ipcMain, Notification, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".json": "application/json",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml"
};

let mainWindow = null;
let port = 0;
let staticServer = null;
const smoke = process.env.JARVIS_SMOKE === "1";

function startStaticServer() {
  const root = __dirname;
  const server = http.createServer((req, res) => {
    let rel;
    try {
      rel = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    } catch (e) {
      res.writeHead(400);
      res.end("Bad request");
      return;
    }
    if (rel === "/") rel = "/index.html";
    const filePath = path.join(root, rel);
    if (!filePath.startsWith(root + path.sep)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-store"
      });
      res.end(data);
    });
  });
  staticServer = server;
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 920,
    minHeight: 620,
    title: "JARVIS — Personal Assistant",
    backgroundColor: "#05080d",
    icon: path.join(__dirname, "icons", "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow = win;
  win.loadURL(`http://127.0.0.1:${port}/`);
  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });
  return win;
}

function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: "JARVIS",
      submenu: [
        { label: "Show", accelerator: "CmdOrCtrl+H", click: () => mainWindow && mainWindow.show() },
        { type: "separator" },
        { label: "Quit", accelerator: "CmdOrCtrl+Q", click: () => app.quit() }
      ]
    },
    {
      label: "View",
      submenu: [
        { label: "Reload", accelerator: "CmdOrCtrl+R", click: () => mainWindow && mainWindow.reload() },
        { label: "Toggle Full Screen", accelerator: "F11", click: () => mainWindow && mainWindow.setFullScreen(!mainWindow.isFullScreen()) },
        { type: "separator" },
        { label: "GitHub Repository", click: () => shell.openExternal("https://github.com/mn03012005-oss/jarvis-assistant") }
      ]
    },
    {
      label: "Help",
      submenu: [
        {
          label: "About",
          click: () => {
            new Notification({
              title: "JARVIS",
              body: "Personal Assistant v1.0.0 — local, private, offline-ready."
            }).show();
          }
        }
      ]
    }
  ]));
}

ipcMain.handle("jarvis:notify", (_event, title, body) => {
  try {
    new Notification({ title: String(title || "JARVIS"), body: String(body || "") }).show();
  } catch (e) {
    // notifications are optional; the in-app chat still shows the reminder
  }
  return true;
});

app.setName("JARVIS");

const gotLock = smoke ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

app.on("before-quit", () => {
  if (staticServer) {
    try { staticServer.close(); } catch (_) {}
    staticServer = null;
  }
});

app.whenReady().then(async () => {
  if (!gotLock) return;
  port = await startStaticServer();
  createWindow();
  buildMenu();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else if (mainWindow) mainWindow.show();
  });

  if (smoke) {
    mainWindow.webContents.once("did-finish-load", async () => {
      const out = process.env.JARVIS_SMOKE_OUT || path.join(app.getPath("temp"), "jarvis-smoke.json");
      const result = { ok: false };
      try {
        result.title = await mainWindow.webContents.executeJavaScript("document.title");
        result.h1 = await mainWindow.webContents.executeJavaScript("document.querySelector('h1')?.textContent");
        result.url = mainWindow.webContents.getURL();
        result.manifestStatus = await mainWindow.webContents.executeJavaScript("fetch('/manifest.webmanifest').then(r => r.status).catch(() => 0)");
        result.iconStatus = await mainWindow.webContents.executeJavaScript("fetch('/icons/icon-192.png').then(r => r.status).catch(() => 0)");
        result.swSupported = await mainWindow.webContents.executeJavaScript("'serviceWorker' in navigator");
        result.jarvisApi = await mainWindow.webContents.executeJavaScript("!!(window.jarvis && window.jarvis.notify)");
        result.ok = result.manifestStatus === 200 && result.iconStatus === 200 && result.jarvisApi;
      } catch (e) {
        result.error = String(e);
      }
      try {
        fs.writeFileSync(out, JSON.stringify(result, null, 2));
      } catch (e) {
        try {
          fs.writeFileSync(out + ".error", String(e));
        } catch (_) {}
      }
      app.quit();
    });
    setTimeout(() => app.quit(), 15000).unref();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
