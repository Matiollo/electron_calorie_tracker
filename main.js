const { app, BrowserWindow, ipcRenderer, ipcMain, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');


const dataPath = path.join(app.getPath('userData'), 'tracker-data.json');


function loadData() {
  try {
    if (fs.existsSync(dataPath)) {
      return JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
    }
  } catch (e) {
    console.error('Failed to load data:', e);
  }
  return { entries: {}, goals: { calories: 2000, water: 2000 }, theme: 'dark' };
}

function saveData(data) {
  try {
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to save data:', e);
  }
}


ipcMain.handle('load-data', () => loadData());
ipcMain.handle('save-data', (_, data) => { saveData(data); });
ipcMain.on('close-window', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) win.close();
});


function createWindow() {
  const win = new BrowserWindow({
    width: 720,
    height: 750,
    transparent: true,
    backgroundColor: 'rgba(0, 0, 0, 0)',
    frame: false,
    resizable: false,
    hasShadow: false,
    alwaysOnTop: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (app.isPackaged) {
    win.loadFile(path.join(__dirname, 'dist', 'index.html'));
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    const http = require('http');
    const devUrl = 'http://localhost:5173';

    function tryConnect(retries) {
      http.get(devUrl, () => {
        win.loadURL(devUrl);
        win.webContents.openDevTools({ mode: 'detach' });
      }).on('error', () => {
        if (retries > 0) {
          setTimeout(() => tryConnect(retries - 1), 500);
        } else {
          win.loadFile(path.join(__dirname, 'dist', 'index.html'));
        }
      });
    }

    tryConnect(20);
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});