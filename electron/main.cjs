const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { fileURLToPath } = require('node:url');

const appHtmlPath = path.resolve(__dirname, '../dist/index.html');
const repositoryPath = '/malekabdelfattah16-cmd/enhance-now';

function isAllowedExternalUrl(value) {
  try {
    const url = new URL(value);
    return (
      !url.username &&
      !url.password &&
      (url.origin === 'https://enhance-now.vercel.app' ||
        (url.origin === 'https://github.com' &&
          (url.pathname === repositoryPath || url.pathname.startsWith(`${repositoryPath}/`))))
    );
  } catch {
    return false;
  }
}

function isAllowedLocalNavigation(value) {
  try {
    const url = new URL(value);
    if (url.origin === 'http://localhost:3000') return true;
    return url.protocol === 'file:' && path.resolve(fileURLToPath(url)) === appHtmlPath;
  } catch {
    return false;
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    title: 'Enhance Now',
    backgroundColor: '#020617',
    icon: path.join(__dirname, '../public/pwa-512x512.png'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  // Open safe HTTPS update/web links in default system browser instead of a child Electron window
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) {
      void shell.openExternal(url).catch((err) => {
        console.warn('Could not open external link:', err);
      });
    }
    return { action: 'deny' };
  });

  // Prevent accidental file drops or external links from navigating away from the app
  win.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedLocalNavigation(url)) {
      event.preventDefault();
    }
  });

  // In production, load the built index.html from dist
  const isDev = process.env.NODE_ENV === 'development';
  if (isDev) {
    win.loadURL('http://localhost:3000');
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  // Optional native auto-updater when packaged with electron-updater & public releases
  if (app.isPackaged) {
    try {
      const { autoUpdater } = require('electron-updater');
      autoUpdater.autoDownload = true;
      autoUpdater.autoInstallOnAppQuit = true;
      autoUpdater.checkForUpdatesAndNotify().catch((err) => {
        console.warn('Electron update check failed:', err);
      });
    } catch (err) {
      console.warn('Electron auto-updater is unavailable:', err);
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
