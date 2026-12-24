import { contextBridge, ipcRenderer } from 'electron';
import type { EnvManagerApi, UpdateStatus } from '../shared/types';

const api: EnvManagerApi = {
  getUpdateStatus: () => ipcRenderer.invoke('updater:getStatus'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  onUpdateStatus: (listener) => {
    const handler = (_event: Electron.IpcRendererEvent, status: UpdateStatus) => listener(status);
    ipcRenderer.on('updater:status', handler);
    return () => ipcRenderer.removeListener('updater:status', handler);
  },
  validatePath: (path) => ipcRenderer.invoke('projects:validatePath', path),
  listProjects: () => ipcRenderer.invoke('projects:list'),
  createProject: (input) => ipcRenderer.invoke('projects:create', input),
  deleteProject: (id) => ipcRenderer.invoke('projects:delete', id),
  listEnvFiles: (projectId) => ipcRenderer.invoke('env:list', projectId),
  readEnvFile: (projectId, fileName) => ipcRenderer.invoke('env:read', projectId, fileName),
  updateEnvVariable: (input) => ipcRenderer.invoke('env:update', input),
  addEnvVariable: (input) => ipcRenderer.invoke('env:add', input),
  deleteEnvVariable: (input) => ipcRenderer.invoke('env:delete', input),
  readEnvRaw: (projectId, fileName) => ipcRenderer.invoke('env:readRaw', projectId, fileName),
  writeEnvRaw: (input) => ipcRenderer.invoke('env:writeRaw', input),
};

contextBridge.exposeInMainWorld('envManager', api);
