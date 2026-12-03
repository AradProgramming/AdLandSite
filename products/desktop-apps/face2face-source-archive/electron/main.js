'use strict';

const { app, BrowserWindow, Menu, shell, session, dialog } = require('electron');
const path = require('node:path');
const http = require('node:http');

const PORT = Number(process.env.FACE2FACE_PORT || 4173);
const HOST = process.env.FACE2FACE_HOST || '0.0.0.0';
let mainWindow;
let serverModule;
let shouldQuit = false;

function serverScriptPath() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'app.asar.unpacked', 'server.js')
    : path.join(__dirname, '..', 'server.js');
}

function startHostServer() {
  const script = serverScriptPath();
  try {
    process.env.HOST = HOST;
    process.env.PORT = String(PORT);
    process.env.FACE2FACE_DESKTOP = '1';
    // Run the tiny built-in HTTP/WebSocket host in the main process. This avoids
    // requiring a system Node.js installation on computers using the packaged EXE.
    serverModule = require(script);
  } catch (error) {
    console.error('Face2Face host could not start:', error);
    dialog.showErrorBox('Face2Face could not start', `The local meeting host could not start.\n\n${error.message}\n\nCheck whether port ${PORT} is already in use.`);
  }
}

function waitForServer(timeoutMs = 12000) {
  const startedAt = Date.now();
  return new Promise((resolve) => {
    const probe = () => {
      const request = http.get(`http://127.0.0.1:${PORT}/api/health`, (response) => {
        let body = ''; response.setEncoding('utf8');
        response.on('data', (chunk) => { body += chunk; });
        response.on('end', () => {
          try { const health = JSON.parse(body); if (response.statusCode === 200 && health.app === 'Face2Face' && health.ok) return resolve(true); }
          catch { /* An unrelated local service may own the port. */ }
          retry();
        });
      });
      request.setTimeout(800, () => request.destroy());
      request.on('error', retry);
    };
    const retry = () => {
      if (Date.now() - startedAt > timeoutMs) return resolve(false);
      setTimeout(probe, 180);
    };
    probe();
  });
}

async function createWindow() {
  const ready = await waitForServer();
  if (!ready) {
    await dialog.showMessageBox({
      type: 'error', title: 'Face2Face host unavailable',
      message: 'Face2Face could not connect to its local host.',
      detail: `The server at http://127.0.0.1:${PORT} did not respond. Another app may already be using port ${PORT}.`,
      buttons: ['Close']
    });
    app.quit(); return;
  }

  mainWindow = new BrowserWindow({
    width: 1540, height: 960, minWidth: 1040, minHeight: 700,
    show: false, backgroundColor: '#090a14', title: 'Face2Face',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: true
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const local = url.startsWith(`http://127.0.0.1:${PORT}/`) || url.startsWith(`http://localhost:${PORT}/`);
    let allowedRemote = false;
    try {
      const parsed = new URL(url);
      const host = parsed.hostname;
      const privateLan = /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host);
      allowedRemote = parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1' || privateLan));
    } catch { allowedRemote = false; }
    if (!local && !allowedRemote) event.preventDefault();
  });
  await mainWindow.loadURL(`http://127.0.0.1:${PORT}/`);
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  app.setAppUserModelId('studio.adland.face2face');
  // The page still asks through the UI before starting media; Electron only permits
  // media permissions for this app's own loopback origin.
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const safeOrigin = details?.requestingUrl?.startsWith(`http://127.0.0.1:${PORT}/`) || details?.requestingUrl?.startsWith(`http://localhost:${PORT}/`) || details?.requestingUrl?.startsWith('https://');
    callback(Boolean(safeOrigin && ['media', 'display-capture', 'notifications'].includes(permission)));
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Face2Face', submenu: [
      { label: 'About Face2Face', click: () => dialog.showMessageBox({ title: 'Face2Face', message: 'Face2Face', detail: 'Face2Face by AdLand Studio: real-time meetings, sharing and collaboration for Windows.' }) },
      { type: 'separator' }, { role: 'quit', label: 'Quit Face2Face' }
    ] },
    { label: 'View', submenu: [ { role: 'reload' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' } ] },
    { label: 'Help', submenu: [ { label: 'Open AdLand website', click: () => shell.openExternal('https://aradprogramming.github.io/AdLandSite/') } ] }
  ]));
  startHostServer();
  await createWindow();
  app.on('activate', async () => { if (BrowserWindow.getAllWindows().length === 0) await createWindow(); });
}).catch((error) => {
  console.error(error);
  dialog.showErrorBox('Face2Face startup error', error.message || String(error));
  app.quit();
});

app.on('before-quit', () => {
  shouldQuit = true;
  if (serverModule) {
    try { serverModule.io.close(() => serverModule.server.close()); } catch {}
    serverModule = null;
  }
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
