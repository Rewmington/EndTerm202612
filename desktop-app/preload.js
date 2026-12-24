const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopSync', {
  platform: 'desktop',
  saveCredentials: (cfg) => ipcRenderer.invoke('sync:saveCredentials', cfg),
  getCredentialMeta: () => ipcRenderer.invoke('sync:getCredentialMeta'),
  clearCredentials: () => ipcRenderer.invoke('sync:clearCredentials'),
  request: (req) => ipcRenderer.invoke('sync:request', req)
});
