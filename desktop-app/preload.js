const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopSync', {
  platform: 'desktop',
  getAppInfo: () => ipcRenderer.invoke('app:getInfo'),
  checkLatestRelease: () => ipcRenderer.invoke('update:checkLatest'),
  downloadUpdate: (info) => ipcRenderer.invoke('update:download', info),
  applyUpdate: () => ipcRenderer.invoke('update:apply'),
  onUpdateProgress: (cb) => {
    if (typeof cb !== 'function') return () => {};
    const listener = (_event, payload) => cb(payload);
    ipcRenderer.on('update:download-progress', listener);
    return () => ipcRenderer.removeListener('update:download-progress', listener);
  },
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  saveCredentials: (cfg) => ipcRenderer.invoke('sync:saveCredentials', cfg),
  getCredentialMeta: () => ipcRenderer.invoke('sync:getCredentialMeta'),
  clearCredentials: () => ipcRenderer.invoke('sync:clearCredentials'),
  request: (req) => ipcRenderer.invoke('sync:request', req)
});
