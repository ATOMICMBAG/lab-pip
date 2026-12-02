// Texte fuer Menue und Oberflaeche (Deutsch / Englisch). Sprache: "auto" (Systemsprache), "de" oder "en".
const STR = {
  de: {
    menuTitle: 'lab-pip  ·  {0}',
    private: 'privat',
    tools: 'WERKZEUGE',
    tabsAndWindows: 'Tabs und Fenster',
    minimize: 'Minimieren',
    sites: 'Seiten',
    files: 'DATEIEN',
    openFile: 'Datei öffnen...',
    dropHint: 'Tipp: Dateien (PDF, Bilder, HTML, Text) per Drag-and-drop ins Fenster ziehen',
    fileDialogTitle: 'Datei zum Anzeigen wählen (nur lesen)',
    fileAll: 'Alle unterstützten Dateien',
    fileNotAllowed: 'Dateityp nicht erlaubt oder Datei nicht lesbar:\n{0}',
    navigation: 'NAVIGATION',
    address: 'Adresse / Suche eingeben...',
    newTab: 'Neuer Tab ({0}/{1})',
    notes: 'Notizblock',
    closeTab: 'Tab schließen',
    openInNewTab: 'Seiten im neuen Tab öffnen',
    back: 'Zurück',
    reload: 'Neu laden',
    windowSection: 'FENSTER',
    newWindow: 'Neues Fenster ({0}/{1})',
    closeWindow: 'Dieses Fenster schließen',
    view: 'ANSICHT',
    panel: '⚙ Regler...',
    panelTip: 'Regler',
    panelClose: 'Schließen (Esc)',
    alwaysOnTop: 'Immer im Vordergrund (alle Fenster)',
    mobileView: 'Mobile Ansicht (schmal, übersichtlich)',
    cleanView: 'Lesemodus (Werbung/Cookie-Banner ausblenden)',
    clickThrough: 'Durchklicken ({0} schaltet alle um)',
    opacity: 'Transparenz (dieses Fenster)',
    zoom: 'Zoom (dieses Fenster)',
    windowSize: 'Fenstergröße',
    corner: 'In Ecke setzen',
    corners: ['Oben links', 'Oben rechts', 'Unten links', 'Unten rechts'],
    settings: 'Einstellungen',
    openConfig: 'Konfigdatei öffnen (Seiten, Profil, Kürzel)',
    openProfiles: 'Profile-Ordner öffnen',
    reloadConfig: 'Konfiguration neu laden',
    hideAll: 'Alle ausblenden ({0})',
    quit: 'Beenden',
    askPlaceholder: 'Enter = öffnen, Esc = abbrechen',
    tabNew: 'Neu',
    notesPlaceholder: 'Notizen für dieses Fenster (werden automatisch gespeichert)...',
    notesPlaceholderPrivate: 'Notizen für dieses Fenster (Privat-Modus: werden NICHT gespeichert)...'
  },
  en: {
    menuTitle: 'lab-pip  ·  {0}',
    private: 'private',
    tools: 'TOOLS',
    tabsAndWindows: 'Tabs and windows',
    minimize: 'Minimize',
    sites: 'Sites',
    files: 'FILES',
    openFile: 'Open file...',
    dropHint: 'Tip: drag and drop files (PDF, images, HTML, text) into the window',
    fileDialogTitle: 'Choose a file to view (read only)',
    fileAll: 'All supported files',
    fileNotAllowed: 'File type not allowed or file not readable:\n{0}',
    navigation: 'NAVIGATION',
    address: 'Enter address / search...',
    newTab: 'New tab ({0}/{1})',
    notes: 'Notepad',
    closeTab: 'Close tab',
    openInNewTab: 'Open sites in a new tab',
    back: 'Back',
    reload: 'Reload',
    windowSection: 'WINDOW',
    newWindow: 'New window ({0}/{1})',
    closeWindow: 'Close this window',
    view: 'VIEW',
    panel: '⚙ Controls...',
    panelTip: 'Controls',
    panelClose: 'Close (Esc)',
    alwaysOnTop: 'Always on top (all windows)',
    mobileView: 'Mobile view (narrow, compact)',
    cleanView: 'Reading mode (hide ads / cookie banners)',
    clickThrough: 'Click-through ({0} toggles all)',
    opacity: 'Opacity (this window)',
    zoom: 'Zoom (this window)',
    windowSize: 'Window size',
    corner: 'Move to corner',
    corners: ['Top left', 'Top right', 'Bottom left', 'Bottom right'],
    settings: 'Settings',
    openConfig: 'Open config file (sites, profile, hotkeys)',
    openProfiles: 'Open profiles folder',
    reloadConfig: 'Reload configuration',
    hideAll: 'Hide all ({0})',
    quit: 'Quit',
    askPlaceholder: 'Enter = open, Esc = cancel',
    tabNew: 'New',
    notesPlaceholder: 'Notes for this window (saved automatically)...',
    notesPlaceholderPrivate: 'Notes for this window (private mode: NOT saved)...'
  }
};

let lang = 'en';
function setLanguage(setting, systemLocale) {
  const s = String(setting || 'auto').toLowerCase();
  lang = s === 'de' || s === 'en' ? s : (String(systemLocale || '').toLowerCase().startsWith('de') ? 'de' : 'en');
  return lang;
}
const getLanguage = () => lang;
// t('newTab', 2, 10) -> Text mit {0}, {1} ersetzt; Listen (z.B. corners) werden unveraendert geliefert
function t(key, ...args) {
  const v = (STR[lang] && STR[lang][key]) ?? STR.en[key] ?? key;
  return typeof v === 'string' ? v.replace(/\{(\d+)\}/g, (_m, i) => (args[i] !== undefined ? args[i] : '')) : v;
}
// Text aus Profil/Konfig: entweder ein String oder { de: "...", en: "..." }
function loc(x) {
  if (x && typeof x === 'object') return x[lang] || x.en || x.de || Object.values(x)[0] || '';
  return x == null ? '' : String(x);
}
module.exports = { setLanguage, getLanguage, t, loc };
