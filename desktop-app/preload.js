const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopSync', {
  platform: 'desktop',
  getAppInfo: () => ipcRenderer.invoke('app:getInfo'),
  checkLatestRelease: () => ipcRenderer.invoke('update:checkLatest'),
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  saveCredentials: (cfg) => ipcRenderer.invoke('sync:saveCredentials', cfg),
  getCredentialMeta: () => ipcRenderer.invoke('sync:getCredentialMeta'),
  clearCredentials: () => ipcRenderer.invoke('sync:clearCredentials'),
  request: (req) => ipcRenderer.invoke('sync:request', req)
});
