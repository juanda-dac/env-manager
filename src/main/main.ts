import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { closeDb } from './db';
import { registerIpcHandlers } from './ipc';
import { initUpdater } from './updater';

const createWindow = (): void => {
  const win = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 720,
    minHeight: 480,
    title: 'Env Manager',
    backgroundColor: '#121212',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, '../../web/renderer/index.html'));
};

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();
  initUpdater();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => closeDb());
