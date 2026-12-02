// Profil-System: Ein Profil ist eine JSON-Datei (profiles/<name>.json). Der Kern kennt keine Inhalte,
// er liest nur Seitenliste, Menuabschnitte, Module und Einstellungen aus dem Profil.
// Suchreihenfolge: Nutzerordner (neben config.json) vor eingebauten Profilen.
const fs = require('fs'), path = require('path');

const SECTIONS = ['tools', 'files', 'sites', 'view'];   // Menuabschnitte, die der Kern kennt (Standardreihenfolge)
// Aeltere Profile nutzten "navigation" und "windows": beide stecken jetzt in "tools"
const LEGACY_SECTIONS = { navigation: 'tools', windows: 'tools' };
// Feste Fenstergroessen (Breite, Hoehe), Beschriftung XS..XL nach Reihenfolge
const DEFAULT_SIZES = [[260, 190], [360, 250], [480, 320], [640, 420], [820, 540]];
const cleanSizes = a => {
  const ok = (Array.isArray(a) ? a : []).filter(s => Array.isArray(s) && s.length === 2 && Number.isInteger(s[0]) && Number.isInteger(s[1]) && s[0] >= 200 && s[1] >= 120 && s[0] <= 4000 && s[1] <= 4000).slice(0, 8);
  return ok.length ? ok : null;
};
const MODULES = ['files', 'notes', 'cleanView'];                       // optionale Module
const DEFAULT_ID = 'allgemein';
const ID_RE = /^[a-z0-9_-]{1,40}$/i;

const text = x => (typeof x === 'string' ? x : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([, v]) => typeof v === 'string')) : '');
const strList = (a, re) => (Array.isArray(a) ? a.filter(s => typeof s === 'string' && (!re || re.test(s))) : []);

// Seitenliste pruefen: nur Eintraege mit Namen und http(s)-Adresse bleiben
const cleanSites = a => (Array.isArray(a) ? a : [])
  .filter(s => s && text(s.name) && typeof s.url === 'string' && /^https?:\/\//i.test(s.url))
  .map(s => ({ name: text(s.name), url: s.url, ask: !!s.ask }));

// Fehlerhafte Eintraege verwerfen, damit ein kaputtes Profil nie die App zum Absturz bringt
function normalize(raw, id) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const sites = cleanSites(p.sites);
  const menu = [...new Set(strList(p.menu).map(s => LEGACY_SECTIONS[s] || s).filter(s => SECTIONS.includes(s)))];
  return {
    id,
    name: text(p.name) || id,
    description: text(p.description),
    privacy: !!p.privacy,
    startUrl: text(p.startUrl) || '',
    searchUrl: typeof p.searchUrl === 'string' && /^https?:\/\//i.test(p.searchUrl) ? p.searchUrl : '',
    sites,
    menu: menu.length ? menu : SECTIONS.slice(),
    modules: strList(p.modules).filter(m => MODULES.includes(m)),
    fileTypes: strList(p.fileTypes, /^[a-z0-9]{1,8}$/i).map(s => s.toLowerCase()),
    desktopHosts: strList(p.desktopHosts, /^[a-z0-9.-]+$/i),
    mobileUA: p.mobileUA !== false,
    sizes: cleanSizes(p.sizes) || DEFAULT_SIZES
  };
}

const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

// dirs: Suchordner in Prioritaetsreihenfolge (Nutzerordner zuerst). Unbekannt/kaputt -> Standardprofil.
function loadProfile(id, dirs) {
  const want = ID_RE.test(String(id || '')) ? String(id) : DEFAULT_ID;
  for (const wanted of [want, DEFAULT_ID]) {
    for (const d of dirs) {
      const raw = readJson(path.join(d, wanted + '.json'));
      if (raw) return { ...normalize(raw, wanted), fellBack: wanted !== want };
    }
  }
  return { ...normalize({}, DEFAULT_ID), fellBack: true };
}

function listProfiles(dirs) {
  const ids = new Set();
  for (const d of dirs) {
    try { fs.readdirSync(d).forEach(f => { const m = /^(.+)\.json$/.exec(f); if (m && ID_RE.test(m[1])) ids.add(m[1]); }); } catch {}
  }
  return [...ids].sort();
}

module.exports = { loadProfile, listProfiles, cleanSites, cleanSizes, strList, SECTIONS, MODULES, DEFAULT_ID };
