const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('api', {
  go: (text, base) => ipcRenderer.send('go', String(text), typeof base === 'string' ? base : ''),
  onAsk: cb => ipcRenderer.on('ask', (_e, s) => cb(s)),
  onTabs: cb => ipcRenderer.on('tabs', (_e, t) => cb(t)),
  onUi: cb => ipcRenderer.on('ui', (_e, u) => cb(u)),
  panel: () => ipcRenderer.send('panel-toggle'),
  minimize: () => ipcRenderer.send('win-minimize'),
  tabSelect: i => ipcRenderer.send('tab-select', i),
  tabClose: i => ipcRenderer.send('tab-close', i)
});
// Drag-and-drop auf die Leisten: nur der Dateipfad geht an den Hauptprozess, der Typ und Existenz pruefen
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => {
  e.preventDefault();
  for (const f of [...e.dataTransfer.files].slice(0, 3)) {
    const p = webUtils.getPathForFile(f);
    if (p) ipcRenderer.send('drop-file', p);
  }
});
