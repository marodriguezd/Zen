// Electron main process configured with sandboxed browser window and restricted IPC.
const { app, BrowserWindow, ipcMain, powerSaveBlocker, Menu, shell, session } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

// Content-Security-Policy for the packaged app (audit finding 22). Mirrors
// the <meta> policy in index.html (which also covers web/Capacitor) and adds
// frame-ancestors, a directive meta tags cannot express. 'unsafe-inline' is
// confined to style-src because React renders per-component style
// attributes; script-src stays strict — the bundle is external files only.
const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

// The one bundled document the packaged app may ever display/navigate to.
const BUNDLED_INDEX_URL = pathToFileURL(path.join(__dirname, '../dist/index.html')).href;

// Send the CSP as a response header for the app's own bundled content.
// (For file:// documents Chromium may not surface response headers; the
// identical <meta> policy in index.html is the enforcing layer there, and
// this header covers any own-content response that does carry headers.)
function installContentSecurityPolicy() {
  session.defaultSession.webRequest.onHeadersReceived({ urls: ['file:///*'] }, (details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [CSP_POLICY],
      },
    });
  });
}

let mainWindow = null;
let keepAwakeBlockerId = null;

// Canonical and legacy IPC channel names for keep-awake.
const CHANNEL_KEEP_AWAKE_CANONICAL = 'zen:set-keep-awake';
const CHANNEL_KEEP_AWAKE_ALIASES = ['set-keep-awake', 'power:keep-awake'];

function stopKeepAwakeBlocker() {
  if (keepAwakeBlockerId !== null) {
    try {
      if (powerSaveBlocker.isStarted(keepAwakeBlockerId)) {
        powerSaveBlocker.stop(keepAwakeBlockerId);
      }
    } catch {
      // Safe no-op if blocker is already stopped.
    }
    keepAwakeBlockerId = null;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 768,
    minHeight: 520,
    backgroundColor: '#0a0e13',
    title: 'Zen',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
    },
  });

  Menu.setApplicationMenu(null);

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  const isDev = !app.isPackaged && (devUrl || process.env.NODE_ENV === 'development');
  if (isDev && devUrl) {
    mainWindow.loadURL(devUrl);
  } else if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  lockDownWindow(mainWindow, isDev);

  mainWindow.on('closed', () => {
    mainWindow = null;
    stopKeepAwakeBlocker();
  });
}

// Restrict navigation, popups, and permissions to bundled application.
function lockDownWindow(win, isDev) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedNavigationTarget(url)) {
      event.preventDefault();
    }
  });

  win.webContents.session.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  win.webContents.on('before-input-event', (event, input) => {
    if (!isDev && (input.key === 'F12' || ((input.control || input.meta) && input.shift && input.key.toLowerCase() === 'i'))) {
      event.preventDefault();
    }
  });
}

// Allow the local development server and the bundled index document only.
// Any other file:// target (audit finding 22) is refused: the packaged app
// has exactly one document, and arbitrary local files must never load in a
// window that holds the app's preload bridge.
function isAllowedNavigationTarget(url) {
  if (url === BUNDLED_INDEX_URL) return true;
  if (/^https?:\/\/localhost(:\d+)?\//.test(url)) return true;
  if (/^https?:\/\/127\.0\.0\.1(:\d+)?\//.test(url)) return true;
  return false;
}

// Validate boolean payload and toggle display sleep blocker.
async function handleSetKeepAwake(_event, enable) {
  if (typeof enable !== 'boolean') {
    throw new TypeError('zen:set-keep-awake expects a boolean payload');
  }
  try {
    if (enable) {
      if (keepAwakeBlockerId === null || !powerSaveBlocker.isStarted(keepAwakeBlockerId)) {
        stopKeepAwakeBlocker();
        keepAwakeBlockerId = powerSaveBlocker.start('prevent-display-sleep');
      }
      return true;
    }
    stopKeepAwakeBlocker();
    return false;
  } catch (err) {
    console.error('Failed to toggle powerSaveBlocker:', err);
    return false;
  }
}

// Register canonical channel and compatibility aliases.
ipcMain.handle(CHANNEL_KEEP_AWAKE_CANONICAL, handleSetKeepAwake);
for (const alias of CHANNEL_KEEP_AWAKE_ALIASES) {
  ipcMain.handle(alias, handleSetKeepAwake);
}

app.whenReady().then(() => {
  // App-wide permission request denial.
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  installContentSecurityPolicy();

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  stopKeepAwakeBlocker();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

module.exports = {
  CHANNEL_KEEP_AWAKE_CANONICAL,
  CHANNEL_KEEP_AWAKE_ALIASES,
  CSP_POLICY,
  BUNDLED_INDEX_URL,
  isAllowedNavigationTarget,
};
