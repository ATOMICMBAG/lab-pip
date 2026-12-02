const { app, BrowserWindow, WebContentsView, Menu, globalShortcut, ipcMain, screen, shell, dialog, session } = require('electron');
const fs = require('fs'), path = require('path');
const { pathToFileURL, fileURLToPath } = require('url');
const { loadProfile, listProfiles, cleanSites, cleanSizes, strList } = require('./profiles');
const { setLanguage, t, loc } = require('./i18n');

// ---- Pfade ----
// Arbeitsdatei (Laufzeit, wird von der App verwaltet): %APPDATA%\lab-pip\config.json
const CFG_FILE = path.join(app.getPath('userData'), 'config.json');
// Hub (vom Nutzer bearbeitbar): config.json neben der App bzw. neben der portablen .exe.
// Seine Einstellungen ueberschreiben bei jedem Start/Neuladen Profil und Arbeitsdatei.
const HUB_DIR = app.isPackaged
  ? (process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(process.execPath))
  : path.join(__dirname, '..');
const HUB_FILE = path.join(HUB_DIR, 'config.json');
const PROFILE_DIRS = [path.join(HUB_DIR, 'profiles'), path.join(__dirname, 'profiles')];   // Nutzerprofile zuerst

// Schluessel, die der Nutzer in config.json setzen kann (alles andere ignoriert die App dort)
const HUB_KEYS = ['profile', 'language', 'privacy', 'sites', 'sizes', 'searchUrl', 'startUrl', 'desktopHosts', 'hotkeyToggle', 'hotkeyClickThrough', 'hardwareAcceleration'];
// Schluessel, die die App selbst in der Arbeitsdatei merkt
const STATE_KEYS = ['windows', 'mobileUA', 'cleanView', 'alwaysOnTop', 'newTabMode'];
const DEFAULTS = {
  profile: 'allgemein', language: 'auto',
  hotkeyToggle: 'Control+Alt+L', hotkeyClickThrough: 'Control+Alt+K',
  hardwareAcceleration: true,
  alwaysOnTop: true, newTabMode: false, cleanView: true
};
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

// Rangfolge: Standardwerte < Profil < Arbeitsdatei (Schalter im Menue) ; Hub gewinnt bei seinen Schluesseln.
function loadCfg() {
  const hub = readJson(HUB_FILE) || {}, run = readJson(CFG_FILE) || {};
  const prof = loadProfile(hub.profile, PROFILE_DIRS);
  const c = { ...DEFAULTS, mobileUA: prof.mobileUA, ...Object.fromEntries(STATE_KEYS.filter(k => k in run).map(k => [k, run[k]])) };
  c.profile = prof;
  c.language = typeof hub.language === 'string' ? hub.language : DEFAULTS.language;
  c.privacy = 'privacy' in hub ? !!hub.privacy : prof.privacy;
  c.sites = Array.isArray(hub.sites) ? cleanSites(hub.sites) : prof.sites;
  c.sizes = cleanSizes(hub.sizes) || prof.sizes;
  c.searchUrl = typeof hub.searchUrl === 'string' && /^https?:\/\//i.test(hub.searchUrl) ? hub.searchUrl : (prof.searchUrl || 'https://duckduckgo.com/?q=');
  c.startUrl = hub.startUrl || prof.startUrl;
  c.desktopHosts = Array.isArray(hub.desktopHosts) ? strList(hub.desktopHosts, /^[a-z0-9.-]+$/i) : prof.desktopHosts;
  c.hotkeyToggle = typeof hub.hotkeyToggle === 'string' && hub.hotkeyToggle ? hub.hotkeyToggle : DEFAULTS.hotkeyToggle;
  c.hotkeyClickThrough = typeof hub.hotkeyClickThrough === 'string' && hub.hotkeyClickThrough ? hub.hotkeyClickThrough : DEFAULTS.hotkeyClickThrough;
  c.hardwareAcceleration = hub.hardwareAcceleration !== false;
  c.modules = prof.modules; c.menu = prof.menu; c.fileTypes = prof.fileTypes;
  return c;
}
let cfg = loadCfg();
// Erster Start: schlanke Hub-Datei anlegen, damit der Nutzer etwas zum Bearbeiten hat
if (!fs.existsSync(HUB_FILE)) {
  try {
    fs.writeFileSync(HUB_FILE, JSON.stringify({
      profile: cfg.profile.id, language: 'auto', hotkeyToggle: cfg.hotkeyToggle, hotkeyClickThrough: cfg.hotkeyClickThrough
    }, null, 2));
  } catch {}
}
if (!cfg.hardwareAcceleration) app.disableHardwareAcceleration();
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const isPrivate = () => !!cfg.privacy;
const hasModule = m => cfg.modules.includes(m);
// Privat-Modus: letzte Seite und Notizen werden nie auf die Platte geschrieben
const save = () => {
  try {
    const out = Object.fromEntries(STATE_KEYS.map(k => [k, cfg[k]]));
    if (isPrivate()) out.windows = (cfg.windows || []).map(w => ({ ...w, lastUrl: '', notes: '' }));
    fs.mkdirSync(path.dirname(CFG_FILE), { recursive: true });
    fs.writeFileSync(CFG_FILE, JSON.stringify(out, null, 2));
  } catch {}
};

// Entprelltes Speichern fuer Regler (viele Schritte beim Ziehen)
let saveTimer;
const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); };

const MOBILE_UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const BAR = 28, TABBAR = 24, MAXTABS = 10, MAXWINDOWS = 4;
let defaultUA, quitting = false;
const all = [];           // alle offenen Fenster (API-Objekte aus makeWindow)

// Mobile-Ansicht, ausser fuer Seiten in desktopHosts (YouTube-Mobile-Player friert im Mini-Fenster ein)
function uaFor(url) {
  let host = '';
  try { host = new URL(url).hostname; } catch {}
  const desktop = (cfg.desktopHosts || []).some(h => host === h || host.endsWith('.' + h));
  return cfg.mobileUA && !desktop ? MOBILE_UA : defaultUA;
}

// ---- Sicherheit: Sitzungen haerten (Privat-Modus nutzt eine reine Arbeitsspeicher-Sitzung) ----
const ALLOWED_PERMS = ['fullscreen', 'clipboard-sanitized-write'];
function hardenSession(ses) {
  ses.setPermissionRequestHandler((_wc, perm, cb) => cb(ALLOWED_PERMS.includes(perm)));
  ses.setPermissionCheckHandler((_wc, perm) => ALLOWED_PERMS.includes(perm));
  ses.on('will-download', e => e.preventDefault());    // nur Anzeigen: nichts wird auf die Platte geschrieben
}
// Name ohne "persist:" = nur im Arbeitsspeicher: keine Cookies, kein Cache, kein Verlauf auf der Platte
const viewSession = () => (isPrivate() ? session.fromPartition('lab-pip-private') : session.defaultSession);

// ---- Eingaben und lokale Dateien (nur lesen) ----
const FILTER_GROUPS = [
  ['PDF', ['pdf']], ['HTML', ['html', 'htm']],
  ['Images', ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp']], ['Text', ['txt', 'log', 'json']]
];
const fileOk = p => {
  try {
    return hasModule('files') && path.isAbsolute(p) && cfg.fileTypes.includes(path.extname(p).slice(1).toLowerCase()) && fs.statSync(p).isFile();
  } catch { return false; }
};
const fileFromUrl = u => { try { return fileURLToPath(u); } catch { return null; } };
// Nur http(s) und erlaubte lokale Dateien werden geladen; alles andere (javascript:, data:, ...) wird verworfen
function checkUrl(u) {
  if (typeof u !== 'string') return null;
  if (/^https?:\/\//i.test(u)) return u;
  if (/^file:/i.test(u)) { const p = fileFromUrl(u); return p && fileOk(p) ? u : null; }
  return null;
}
// Eingabefeld: Adresse, Suchbegriff, lokaler Pfad. base = Adresse, an die der Suchbegriff angehaengt wird
function resolveInput(text, base) {
  const v = String(text || '').trim().slice(0, 2000);
  if (!v) return null;
  if (typeof base === 'string' && /^https?:\/\//i.test(base)) return base + encodeURIComponent(v);
  if (/^[a-z]:[\\/]/i.test(v)) return pathToFileURL(v).href;
  if (/^(https?|file):\/\//i.test(v)) return v;
  return /\s/.test(v) || !v.includes('.') ? cfg.searchUrl + encodeURIComponent(v) : 'https://' + v;
}
const startUrl = () => loc(cfg.startUrl) || (cfg.sites[0] && cfg.sites[0].url) || 'about:blank';

// Werbung/Cookie-Banner ausblenden (Lesemodus fuer das kleine Fenster)
const CLEAN_CSS = `
ins.adsbygoogle, [id^="div-gpt-ad"], [id^="google_ads"], [data-google-query-id], [data-ad-slot],
iframe[src*="doubleclick.net"], iframe[src*="googlesyndication"], iframe[id^="google_ads"],
#onetrust-banner-sdk, #onetrust-consent-sdk, .fc-consent-root, #CybotCookiebotDialog,
[id^="sp_message_container"], .qc-cmp2-container, #qc-cmp2-container { display: none !important; }
html, body { min-width: 0 !important; }
::-webkit-scrollbar { width: 6px; height: 6px }
::-webkit-scrollbar-thumb { background: #666; border-radius: 3px }
`;

const defaultState = () => {
  const wa = screen.getPrimaryDisplay().workArea, w = 360, h = 250;
  return { bounds: { x: wa.x + 20, y: wa.y + wa.height - h - 20, width: w, height: h }, lastUrl: '', opacity: 0.9, zoom: 1, clickThrough: false, notes: '' };
};
// Gespeicherte Position nur nutzen, wenn sie noch auf einem vorhandenen Bildschirm liegt
const onScreen = b => !!b && screen.getAllDisplays().some(d => {
  const a = d.workArea;
  return b.x + b.width / 2 >= a.x && b.x + b.width / 2 <= a.x + a.width && b.y + 20 >= a.y && b.y + 20 <= a.y + a.height;
});

// ---- Ein Fenster (mit eigenen Tabs, Position, Seite, Transparenz, Zoom) ----
function makeWindow(st) {
  let view, tabs = [];     // tabs: { view, title, notes }
  let panel = null, panelOpen = false;   // Reglerpanel: eigenes WebContentsView ueber dem Seiteninhalt
  const win = new BrowserWindow({
    ...st.bounds, title: 'lab-pip', frame: false, thickFrame: true, resizable: true, minWidth: 200, minHeight: 120,
    show: false, backgroundColor: '#1b1b1f',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  const ask = s => { win.webContents.focus(); win.webContents.send('ask', s); };
  const tabBarH = () => (tabs.length > 1 ? TABBAR : 0);   // Tableiste nur ab 2 Tabs
  const sendUi = () => win.webContents.send('ui', { placeholder: t('askPlaceholder'), minimize: t('minimize'), panel: t('panelTip'), title: 'lab-pip' + (isPrivate() ? '  ·  ' + t('private') : ''), priv: isPrivate() });

  function layout() {
    const [w, h] = win.getContentSize(), top = BAR + tabBarH();
    for (const tb of tabs) tb.view.setBounds({ x: 0, y: top, width: w, height: Math.max(0, h - top) });
    layoutPanel();
  }
  // Panel: oben rechts unter Leiste und Tableiste, hoechstens 250 x 310 px (bei kleinem Fenster scrollbar)
  function layoutPanel() {
    if (!panel) return;
    const [w, h] = win.getContentSize(), top = BAR + tabBarH(), pw = Math.max(0, Math.min(250, w - 8)), ph = Math.max(0, Math.min(310, h - top - 8));
    panel.setBounds({ x: Math.max(0, w - pw - 4), y: top + 4, width: pw, height: ph });
  }
  // Erneutes addChildView holt ein Kind nach oben: nach jedem neuen Tab muss das Panel wieder oben liegen
  const raisePanel = () => { if (panel) win.contentView.addChildView(panel); };
  function sendTabs() {
    win.webContents.send('tabs', { titles: tabs.map(x => x.title || t('tabNew')), active: tabs.findIndex(x => x.view === view) });
    layout();
  }
  function applyView() {
    if (view) view.webContents.setUserAgent(uaFor(view.webContents.getURL() || st.lastUrl));
    for (const x of tabs) x.view.webContents.setZoomFactor(st.zoom);
    win.setOpacity(st.opacity);
    win.setAlwaysOnTop(cfg.alwaysOnTop, 'screen-saver');
    win.setIgnoreMouseEvents(!!st.clickThrough, { forward: true });
  }
  function selectTab(tab) {
    for (const x of tabs) x.view.setVisible(x === tab);
    view = tab.view; applyView(); sendTabs();
  }
  function closeTab(i) {
    if (tabs.length < 2 || !tabs[i]) return;
    const [x] = tabs.splice(i, 1), wasActive = x.view === view;
    win.contentView.removeChildView(x.view); x.view.webContents.close();
    if (wasActive) selectTab(tabs[Math.min(i, tabs.length - 1)]); else sendTabs();
  }
  const activeTab = () => tabs.find(x => x.view === view);
  function go(url) {
    url = checkUrl(url);
    if (!url) return;
    // Der Notizblock-Tab wird nie ueberschrieben: Seite stattdessen in neuem Tab oeffnen
    if (activeTab() && activeTab().notes && tabs.length < MAXTABS) { createTab(url); return; }
    if (/^https?:/i.test(url) && !isPrivate()) { st.lastUrl = url; save(); }
    view.webContents.loadURL(url, { userAgent: uaFor(url) });
  }
  function openNotes() {
    const ex = tabs.find(x => x.notes);
    if (ex) return selectTab(ex);
    if (tabs.length < MAXTABS) createTab(null, true);
  }
  function createTab(url, notes = false) {
    if (tabs.length >= MAXTABS) { if (url) go(url); return; }
    if (url && !checkUrl(url)) return;     // unzulaessige Adresse: gar keinen leeren Tab anlegen
    const prefs = { contextIsolation: true, nodeIntegration: false, sandbox: true, session: viewSession() };
    prefs.preload = path.join(__dirname, notes ? 'notes-preload.js' : 'drop-preload.js');
    const v = new WebContentsView({ webPreferences: prefs });
    const tab = { view: v, title: notes ? t('notes') : '', notes }, wc = v.webContents;
    tabs.push(tab); win.contentView.addChildView(v); raisePanel();
    if (notes) wc.loadFile(path.join(__dirname, 'notes.html'));
    wc.on('dom-ready', () => { if (cfg.cleanView && hasModule('cleanView') && !tab.notes && /^https?:/.test(wc.getURL())) wc.insertCSS(CLEAN_CSS).catch(() => {}); });
    const reua = (_e, u) => wc.setUserAgent(uaFor(u));
    // Drag-and-drop einer Datei auf die Seite (und Links in lokalen HTML-Dateien) loest eine file:-Navigation aus:
    // abfangen, pruefen und ueber openFile anzeigen
    wc.on('will-navigate', (e, u) => {
      if (/^file:/i.test(u)) { e.preventDefault(); const p = fileFromUrl(u); if (p) openFile(p); return; }
      reua(e, u);
    });
    wc.on('will-redirect', (e, u) => { if (/^file:/i.test(u)) e.preventDefault(); else reua(e, u); });
    wc.setWindowOpenHandler(({ url: u }) => {
      if (/^https?:/i.test(u)) createTab(u);
      else if (/^file:/i.test(u) && /^file:/i.test(wc.getURL())) { const p = fileFromUrl(u); if (p) openFile(p); }   // nur aus lokalen Seiten
      return { action: 'deny' };
    });
    wc.on('context-menu', () => buildMenu().popup({ window: win }));
    wc.on('did-finish-load', () => wc.setZoomFactor(st.zoom));
    wc.on('page-title-updated', (_e, title) => { tab.title = title; sendTabs(); });
    selectTab(tab);
    if (url && (url = checkUrl(url))) wc.loadURL(url, { userAgent: uaFor(url) });
    return tab;
  }
  const open = url => (cfg.newTabMode ? createTab(url) : go(url));   // neuer Tab (Option) oder aktiver Tab

  // Lokale Datei anzeigen (nur lesen). Prueft Modul, Dateityp und Existenz.
  function openFile(p) {
    if (!fileOk(p)) { dialog.showMessageBox(win, { type: 'warning', message: t('fileNotAllowed', String(p)), buttons: ['OK'], title: 'lab-pip' }); return false; }
    open(pathToFileURL(p).href);
    return true;
  }
  async function pickFile() {
    const have = new Set(cfg.fileTypes);
    const filters = [{ name: t('fileAll'), extensions: cfg.fileTypes }];
    for (const [name, exts] of FILTER_GROUPS) { const e = exts.filter(x => have.has(x)); if (e.length) filters.push({ name, extensions: e }); }
    const r = await dialog.showOpenDialog(win, { title: t('fileDialogTitle'), properties: ['openFile'], filters });
    if (!r.canceled && r.filePaths[0]) openFile(r.filePaths[0]);
  }

  function corner(n) {
    const wa = screen.getDisplayMatching(win.getBounds()).workArea, b = win.getBounds();
    win.setPosition(n % 2 ? wa.x + wa.width - b.width : wa.x, n < 2 ? wa.y : wa.y + wa.height - b.height);
  }

  // Feste Groessenstufen in einem Schritt setzen (kein Springen durch Zwischenschritte); Fenster bleibt im Bildschirm
  const SIZE_NAMES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '7', '8'];
  function setSize(w, h) {
    const b = win.getBounds(), wa = screen.getDisplayMatching(b).workArea;
    w = Math.min(w, wa.width); h = Math.min(h, wa.height);
    win.setBounds({ x: Math.min(Math.max(b.x, wa.x), wa.x + wa.width - w), y: Math.min(Math.max(b.y, wa.y), wa.y + wa.height - h), width: w, height: h });
    st.bounds = win.getBounds(); save();
  }

  // ---- Reglerpanel ----
  const pushState = () => { if (panel && panelOpen) { try { panel.webContents.send('ui-state', uiState()); } catch {} } };
  function uiState() {
    const b = win.getBounds();
    return {
      opacity: st.opacity, zoom: st.zoom, clickThrough: !!st.clickThrough, alwaysOnTop: !!cfg.alwaysOnTop, mobileUA: !!cfg.mobileUA,
      cleanView: hasModule('cleanView') ? !!cfg.cleanView : null,          // null = Modul im Profil aus, Schalter ausblenden
      sizes: cfg.sizes.map(([w, h], n) => ({ label: SIZE_NAMES[n], w, h, active: b.width === w && b.height === h })),
      strings: {
        title: t('panelTip'), close: t('panelClose'), opacity: t('opacity'), zoom: t('zoom'), size: t('windowSize'), corner: t('corner'),
        corners: t('corners'), minimize: t('minimize'), onTop: t('alwaysOnTop'), click: t('clickThrough', cfg.hotkeyClickThrough),
        clean: t('cleanView'), mobile: t('mobileView')
      }
    };
  }
  function createPanel() {
    panel = new WebContentsView({ webPreferences: { preload: path.join(__dirname, 'panel-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
    panel.setBackgroundColor('#00000000');
    const pw = panel.webContents;
    pw.setWindowOpenHandler(() => ({ action: 'deny' }));
    pw.on('will-navigate', e => e.preventDefault());
    pw.loadFile(path.join(__dirname, 'panel.html'));
    win.contentView.addChildView(panel); layoutPanel();
  }
  function togglePanel(force) {
    const open = force === undefined ? !panelOpen : !!force;
    if (open && !panel) createPanel();
    panelOpen = open;
    if (!panel) return;
    panel.setVisible(open);
    if (open) { raisePanel(); layoutPanel(); pushState(); panel.webContents.focus(); } else if (view) view.webContents.focus();
  }
  // Einstellungen aus dem Panel: jeder Wert wird hier geprueft; Speichern entprellt (Regler senden viele Schritte)
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(v * 100) / 100));
  function ui(key, val) {
    switch (key) {
      case 'opacity': if (typeof val === 'number' && isFinite(val)) { st.opacity = clamp(val, 0.3, 1); applyView(); } break;
      case 'zoom': if (typeof val === 'number' && isFinite(val)) { st.zoom = clamp(val, 0.5, 2); applyView(); } break;
      case 'alwaysOnTop': cfg.alwaysOnTop = !!val; all.forEach(w => w.applyView()); break;
      case 'clickThrough': st.clickThrough = !!val; applyView(); break;
      case 'cleanView': if (hasModule('cleanView')) { cfg.cleanView = !!val; if (!activeTab().notes) view.webContents.reload(); } break;
      case 'mobileUA': cfg.mobileUA = !!val; all.forEach(w => w.applyView()); view.webContents.reload(); break;
      case 'size': if (Number.isInteger(val) && cfg.sizes[val]) setSize(...cfg.sizes[val]); break;
      case 'corner': if (Number.isInteger(val) && val >= 0 && val <= 3) { corner(val); st.bounds = win.getBounds(); } break;
      case 'minimize': win.minimize(); return;
      case 'close': togglePanel(false); return;
      default: return;
    }
    saveSoon(); pushState();
  }

  // ---- Menue: Abschnitte kommen aus dem Profil (cfg.menu), Inhalte aus Seitenliste und Modulen ----
  function buildMenu() {
    const wc = view.webContents, hdr = label => ({ label, enabled: false }), sep = { type: 'separator' };
    const sections = {
      // WERKZEUGE: das Haeufigste oben, Tabs und Fenster im Untermenue
      tools: () => [
        hdr(t('tools')),
        { label: '    ' + t('address'), click: () => ask({ name: 'Adresse', url: '' }) },
        ...(hasModule('notes') ? [{ label: '    ' + t('notes'), click: openNotes }] : []),
        { label: '    ' + t('back'), enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() },
        { label: '    ' + t('reload'), click: () => wc.reload() },
        { label: '    ' + t('tabsAndWindows'), submenu: [
          { label: t('newTab', tabs.length, MAXTABS), enabled: tabs.length < MAXTABS, click: () => { createTab(startUrl()); ask({ name: 'Adresse', url: '' }); } },
          { label: t('closeTab'), enabled: tabs.length > 1, click: () => closeTab(tabs.findIndex(x => x.view === view)) },
          { label: t('openInNewTab'), type: 'checkbox', checked: !!cfg.newTabMode, click: m => { cfg.newTabMode = m.checked; save(); } },
          { type: 'separator' },
          { label: t('newWindow', all.length, MAXWINDOWS), enabled: all.length < MAXWINDOWS, click: () => newWindow(st) },
          { label: t('closeWindow'), enabled: all.length > 1, click: () => win.close() }
        ] },
        sep],
      files: () => (hasModule('files') ? [hdr(t('files')), { label: '    ' + t('openFile'), click: pickFile }, hdr('    ' + t('dropHint')), sep] : []),
      // Seitenliste als Untermenue: waechst mit der Zahl der Links, ohne das Menue zu verlaengern
      sites: () => (cfg.sites.length ? [{ label: t('sites'), submenu: cfg.sites.map(s => ({ label: loc(s.name), click: () => (s.ask ? ask({ name: loc(s.name), url: s.url }) : open(s.url)) })) }, sep] : []),
      // ANSICHT: Darstellung steckt im Reglerpanel (Transparenz, Zoom, Groesse, Ecke, Schalter)
      view: () => [
        hdr(t('view')),
        { label: '    ' + t('panel'), click: () => togglePanel(true) },
        { label: '    ' + t('settings'), submenu: [
          { label: t('openConfig'), click: () => shell.openPath(HUB_FILE) },
          { label: t('openProfiles'), click: () => { const d = PROFILE_DIRS[0]; try { fs.mkdirSync(d, { recursive: true }); } catch {} shell.openPath(d); } },
          { label: t('reloadConfig'), click: reloadConfig }
        ] },
        sep]
    };
    return Menu.buildFromTemplate([
      hdr(t('menuTitle', loc(cfg.profile.name)) + (isPrivate() ? '  [' + t('private') + ']' : '')),
      sep,
      ...cfg.menu.flatMap(id => (sections[id] ? sections[id]() : [])),
      { label: '    ' + t('hideAll', cfg.hotkeyToggle), click: () => all.forEach(w => w.win.hide()) },
      { label: '    ' + t('quit'), click: () => app.quit() }
    ]);
  }

  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.on('did-finish-load', () => { sendUi(); sendTabs(); });
  win.webContents.on('context-menu', () => buildMenu().popup({ window: win }));
  // Die Host-Seite selbst navigiert nie weg (z.B. Datei auf die Ziehleiste fallen lassen)
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.on('resize', layout);
  const keepBounds = () => { st.bounds = win.getBounds(); save(); };
  win.on('moved', keepBounds); win.on('resized', () => { keepBounds(); pushState(); });
  // Kein Fokusklau: Fenster wird angezeigt, ohne das Zielprogramm zu deaktivieren
  win.once('ready-to-show', () => { layout(); applyView(); win.showInactive(); });
  win.on('closed', () => {
    const i = all.findIndex(w => w.win === win);
    if (i >= 0) all.splice(i, 1);
    // bewusst geschlossenes Fenster (nicht beim Beenden) aus der Arbeitsdatei entfernen
    if (!quitting && cfg.windows.length > 1) { cfg.windows = cfg.windows.filter(s => s !== st); save(); }
    if (!all.length) app.quit();
  });

  createTab();
  go(isPrivate() || !st.lastUrl ? startUrl() : st.lastUrl);
  const api = { win, st, owns: w => tabs.some(x => x.view.webContents === w) || (!!panel && panel.webContents === w), uiState, ui, togglePanel, applyView, go, open, openFile, ask, sendTabs, sendUi, selectTab: i => tabs[i] && selectTab(tabs[i]), closeTab };
  all.push(api);
  return api;
}

function newWindow(from) {
  if (all.length >= MAXWINDOWS) return;
  const b = (from || cfg.windows[0]).bounds;
  const wa = screen.getDisplayMatching(b).workArea;
  // Versetzt neben das Quellfenster setzen, innerhalb des Bildschirms
  const x = Math.min(Math.max(b.x + 40, wa.x), wa.x + wa.width - b.width);
  const y = Math.min(Math.max(b.y - 40, wa.y), wa.y + wa.height - b.height);
  const st = { ...(from || cfg.windows[0]), notes: '', bounds: { ...b, x, y } };
  cfg.windows.push(st); save();
  makeWindow(st);
}
const byWC = e => all.find(w => w.win.webContents === e.sender);

// Hotkeys wirken auf alle Fenster. Ungueltige Kuerzel duerfen die App nicht abstuerzen lassen.
function registerHotkeys() {
  globalShortcut.unregisterAll();
  const reg = (acc, fn) => { try { globalShortcut.register(acc, fn); } catch {} };
  reg(cfg.hotkeyToggle, () => {
    const anyVisible = all.some(w => w.win.isVisible());
    // Minimierte Fenster muessen wiederhergestellt werden (das kann das Fenster aktivieren; Absicht des Nutzers per Hotkey)
    all.forEach(w => { if (anyVisible) w.win.hide(); else { if (w.win.isMinimized()) w.win.restore(); w.win.showInactive(); } });
  });
  reg(cfg.hotkeyClickThrough, () => {
    const v = !all.every(w => w.st.clickThrough);
    all.forEach(w => { w.st.clickThrough = v; w.applyView(); }); save();
  });
}
// Hub -> Arbeitsdatei neu einlesen. Hinweis: Wechsel von "privacy"/"profile" wirkt voll erst nach Neustart.
function reloadConfig() {
  save();
  const w = cfg.windows; cfg = loadCfg(); cfg.windows = w;
  setLanguage(cfg.language, app.getLocale());
  registerHotkeys();
  all.forEach(x => { x.applyView(); x.sendUi(); x.sendTabs(); });
  save();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();    // laeuft schon: das laufende Programm oeffnet ueber 'second-instance' ein neues Fenster
} else {
  app.on('second-instance', () => newWindow(all[all.length - 1] && all[all.length - 1].st));
  app.whenReady().then(() => {
    setLanguage(cfg.language, app.getLocale());
    defaultUA = app.userAgentFallback.replace(/ Electron\/\S+/, '');
    hardenSession(session.defaultSession);
    hardenSession(session.fromPartition('lab-pip-private'));

    // Cookies dauerhaft (alle Fenster/Tabs teilen die Session): Session-Cookies in persistente umwandeln,
    // regelmaessig sichern. Im Privat-Modus entfaellt das komplett (Sitzung nur im Arbeitsspeicher).
    if (!isPrivate()) {
      const ses = session.defaultSession;
      ses.cookies.on('changed', (_e, c, _cause, removed) => {
        if (removed || !c.session) return;
        const host = c.domain.replace(/^\./, '');
        ses.cookies.set({
          url: (c.secure ? 'https://' : 'http://') + host + c.path, name: c.name, value: c.value,
          ...(c.domain.startsWith('.') ? { domain: c.domain } : {}), path: c.path,
          secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite,
          expirationDate: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 180
        }).catch(() => {});
      });
      setInterval(() => ses.cookies.flushStore().catch(() => {}), 20000);
    }

    ipcMain.on('go', (e, text, base) => { const w = byWC(e), u = resolveInput(text, base); if (w && u) w.open(u); });
    const owner = e => all.find(w => w.owns(e.sender));
    // Datei per Drag-and-drop auf Leisten oder Seite (Pfad kommt aus webUtils im Preload, Pruefung hier)
    ipcMain.on('drop-file', (e, p) => { const w = byWC(e) || owner(e); if (w && typeof p === 'string' && p.length < 4096) w.openFile(p); });
    ipcMain.handle('notes-get', e => {
      const w = owner(e);
      return { text: w ? (w.st.notes || '') : '', placeholder: t(isPrivate() ? 'notesPlaceholderPrivate' : 'notesPlaceholder') };
    });
    ipcMain.on('notes-set', (e, txt) => { const w = owner(e); if (w) { w.st.notes = String(txt).slice(0, 20000); save(); } });
    ipcMain.handle('ui-get', e => { const w = owner(e); return w ? w.uiState() : null; });
    ipcMain.on('ui-set', (e, key, val) => { const w = owner(e); if (w && typeof key === 'string') w.ui(key, val); });
    ipcMain.on('panel-toggle', e => { const w = byWC(e); if (w) w.togglePanel(); });
    ipcMain.on('win-minimize', e => { const w = byWC(e); if (w) w.win.minimize(); });
    ipcMain.on('tab-select', (e, i) => { const w = byWC(e); if (w) w.selectTab(i); });
    ipcMain.on('tab-close', (e, i) => { const w = byWC(e); if (w) w.closeTab(i); });

    registerHotkeys();

    if (!Array.isArray(cfg.windows) || !cfg.windows.length) cfg.windows = [defaultState()];
    cfg.windows = cfg.windows.slice(0, MAXWINDOWS).map(w => ({ ...defaultState(), ...w, bounds: onScreen(w.bounds) ? w.bounds : defaultState().bounds }));
    cfg.windows.forEach(makeWindow);
  });
  let flushed = false;
  app.on('before-quit', e => {
    quitting = true;
    clearTimeout(saveTimer); save();     // ausstehende Reglerwerte sichern
    if (flushed || isPrivate()) return;
    e.preventDefault(); flushed = true;
    const done = () => app.quit();
    Promise.race([session.defaultSession.cookies.flushStore(), new Promise(r => setTimeout(r, 2000))]).then(done, done);
  });
}
