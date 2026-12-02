// Preload des Reglerpanels: nur Zustand lesen, Einstellungen setzen. Der Hauptprozess prueft jeden Wert.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ui', {
  get: () => ipcRenderer.invoke('ui-get'),
  set: (key, value) => ipcRenderer.send('ui-set', String(key), value),
  onState: cb => ipcRenderer.on('ui-state', (_e, s) => cb(s))
});
