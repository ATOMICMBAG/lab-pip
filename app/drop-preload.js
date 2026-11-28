// Preload fuer Web-Tabs: nimmt Dateien an, die der Nutzer ins Fenster zieht. Es wird NICHTS an die Seite
// freigegeben (kein contextBridge); nur echte Nutzer-Drops (isTrusted) senden den Dateipfad an den Hauptprozess,
// der Dateityp und Existenz prueft und die Datei nur anzeigt.
const { ipcRenderer, webUtils } = require('electron');
const hasFiles = e => !!e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
window.addEventListener('dragover', e => { if (e.isTrusted && hasFiles(e)) e.preventDefault(); }, true);
window.addEventListener('drop', e => {
  if (!e.isTrusted || !hasFiles(e)) return;
  e.preventDefault(); e.stopPropagation();
  for (const f of [...e.dataTransfer.files].slice(0, 3)) {
    const p = webUtils.getPathForFile(f);
    if (p) ipcRenderer.send('drop-file', p);
  }
}, true);
