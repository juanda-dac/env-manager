import { app, BrowserWindow, ipcMain } from 'electron';
import { autoUpdater, DebUpdater } from 'electron-updater';
import type { Result, UpdateStatus } from '../shared/types';

const CHECK_INTERVAL_MS = 4 * 60 * 60 * 1000;

let status: UpdateStatus = { state: 'idle' };

function setStatus(next: UpdateStatus): void {
  status = next;
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send('updater:status', status);
  }
}

function check(): void {
  if (status.state !== 'idle') return;
  autoUpdater.checkForUpdates().catch((err: unknown) => {
    console.warn('[updater] No se pudo comprobar si hay actualizaciones:', err);
  });
}

/**
 * Busca versiones nuevas en GitHub Releases al iniciar y cada 4 horas, las
 * descarga en segundo plano e informa a la interfaz. Solo se activa en la
 * app empaquetada.
 */
export function initUpdater(): void {
  ipcMain.handle('updater:getStatus', (): UpdateStatus => status);
  ipcMain.handle('updater:install', (): Result<void> => {
    if (status.state !== 'downloaded') return { ok: false, error: 'No hay ninguna actualización descargada' };
    setImmediate(() => autoUpdater.quitAndInstall());
    return { ok: true, data: undefined };
  });

  if (!app.isPackaged) return;

  autoUpdater.autoDownload = true;
  // En .deb instalar pide la contraseña de administrador: solo al pulsar "Reiniciar", no al cerrar.
  autoUpdater.autoInstallOnAppQuit = !(autoUpdater instanceof DebUpdater);

  autoUpdater.on('update-not-available', () => setStatus({ state: 'idle' }));
  autoUpdater.on('update-available', (info) => setStatus({ state: 'downloading', version: info.version, percent: 0 }));
  autoUpdater.on('download-progress', (progress) =>
    setStatus({ state: 'downloading', version: status.state === 'downloading' ? status.version : undefined, percent: Math.round(progress.percent) }),
  );
  autoUpdater.on('update-downloaded', (info) => setStatus({ state: 'downloaded', version: info.version }));
  autoUpdater.on('error', (err) => {
    console.warn('[updater]', err);
    setStatus({ state: 'idle' });
  });

  check();
  setInterval(check, CHECK_INTERVAL_MS);
}
