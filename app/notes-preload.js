const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('notes', {
  get: () => ipcRenderer.invoke('notes-get'),
  set: t => ipcRenderer.send('notes-set', t)
});
