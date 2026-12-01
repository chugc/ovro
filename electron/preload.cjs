const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ovroDesktop', {
  isDesktop: true,
  platform: process.platform,
  readAsset: (url) => ipcRenderer.invoke('ovro:read-asset', url),
  saveText: (text, title) => ipcRenderer.invoke('ovro:save-text', text, title),
  onAction: (callback) => {
    const listener = (_event, action) => callback(action);
    ipcRenderer.on('ovro-action', listener);
    return () => ipcRenderer.removeListener('ovro-action', listener);
  },
});
