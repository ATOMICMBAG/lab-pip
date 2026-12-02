# lab-pip – a small browser window on top of your measurement software

[Deutsche Version → README.de.md](README.de.md)

lab-pip is a tiny, borderless window that stays **always on top** (picture-in-picture). Move it into a corner and look something up in your wiki or read a PDF manual without leaving your main program (for example a full-screen measurement application).

- No thick frame, no address bar: just the page. Everything works through the **right-click menu**.
- Web pages, local files (PDF, images, HTML, text), a notepad, tabs, up to 4 windows.
- **View only:** files are never modified, downloads are blocked.
- No telemetry. The app only contacts pages **you** open.
- It does not steal focus from your main program when it appears.

<p align="center"><img src="docs/1_minplot.png" alt="Three lab-pip windows with different sizes and pages, right-click menu open" width="600"></p>
<p align="center"><img src="docs/2_maxplot.png" alt="Three small lab-pip windows (Smith chart, spectrum, circuit diagram) on top of a full-screen network analyzer user interface" width="600"></p>

_Three windows with different sizes and pages, with the right-click menu open._

---

## 1. Use the ready-made version (recommended)

1. Download `lab-pip-<version>-portable.exe` from the **Releases** page on GitHub.
2. Put it in its own folder (e.g. `C:\Tools\lab-pip`) and double-click it. No installation needed.
3. On first start the app creates a `config.json` next to the `.exe`. This is your control center (see section 5).

> **Windows warning "Windows protected your PC" (SmartScreen):**
> The `.exe` is **not code-signed**, because a code-signing certificate costs money. Windows therefore warns about every new, unknown file. Click **More info → Run anyway**. If you do not trust the program, read the source code and build it yourself (section 6).

## 2. Requirements

- Windows 10 or 11
- The target software must run in **windowed** or **borderless fullscreen** mode. Nothing can be placed above _exclusive fullscreen_; this is a Windows limitation, not an app limitation.

## 3. Usage

### Moving and resizing

- **Move:** drag the dark bar at the top.
- **Resize:** drag an edge or corner, or pick a fixed size (XS to XL) in the ⚙ controls panel. Fixed sizes switch in one step and keep the window on screen.
- **Controls panel:** the **⚙** button in the bar (or menu → _VIEW → ⚙ Controls..._) opens a small panel, see below.
- **Minimize:** the **–** button at the right end of the bar. Bring the window back with the taskbar or the show/hide hotkey.
- **Menu:** right-click anywhere in the window.

### The menu

| Section   | What it does                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------ |
| **TOOLS** | Enter address/search, notepad, back, reload, and the submenu _Tabs and windows_ (new/close tab, new/close window). |
| **FILES** | _Open file..._ shows a PDF, image, HTML or text file.                                                              |
| **Sites** | Submenu with the site list of your profile (e.g. Wikipedia). Entries ending in "..." ask for a search term.        |
| **VIEW**  | _⚙ Controls..._ (opens the controls panel) and settings.                                                           |

### Local files

- Menu → **Open file...** or **drag and drop** a file into the window.
- PDFs are shown with the built-in Chromium PDF viewer (scrolling, zoom, search).
- Allowed file types come from the profile (default: `pdf, html, htm, png, jpg, jpeg, gif, webp, svg, bmp, txt, log, json`). Anything else is rejected with a message.
- There is **no write access**, and downloads are blocked.

### Entering an address or search

Menu → _Enter address / search..._ → type → **Enter** (**Esc** cancels).
A phrase like `measurement uncertainty` is searched, something like `wikipedia.org` is opened directly, and a path like `C:\Docs\manual.pdf` is shown as a file.

### Tabs (up to 10 per window)

The tab row only appears from the second tab on. Close with the **×**, a middle click, or the menu.

### Notepad

Menu → _Notepad_ opens a tab with a text field. It saves automatically (each window has its own). In private mode it is **not** saved.

### Controls panel (⚙)

A small panel floats over the page, top right. Close it with **✕** or **Esc**.

- **Opacity** (30–100 %) and **zoom** (50–200 %) per window, as sliders with immediate effect.
- **Window size:** fixed steps XS to XL (see `sizes` in the profile), four **corner** buttons and a **minimize** button.
- **Always on top** (all windows), **click-through**, **reading mode** (hides ads and cookie banners; simple filter, not an ad blocker) and **mobile view** (narrow, compact; YouTube/Twitch automatically use the desktop view). Switches whose module is off in the profile are hidden.
- **Click-through:** mouse clicks pass through the window to the program below, so the panel cannot be clicked either. Switch back with the hotkey (default **Ctrl+Alt+K**); it is shown next to the switch.

<p align="center"><img src="docs/3_menu.png" alt="PiP Controls panel" width="300"></p>

### Hotkeys (global, changeable in `config.json`)

| Hotkey         | Effect                               |
| -------------- | ------------------------------------ |
| **Ctrl+Alt+L** | show / hide all windows              |
| **Ctrl+Alt+K** | toggle click-through for all windows |

## 4. Profiles

A **profile** is a small JSON file defining: site list, menu sections, modules, allowed file types and whether private mode applies. The core of the app stays the same. Built in:

| Profile               | Purpose                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------- |
| `allgemein` (default) | Wikipedia, maazi.de, Google, local files, notepad                                                       |
| `privat`              | like `allgemein`, but **no stored cookies, logins, history, last page or notes** (for shared computers) |

**Choose a profile:** set `"profile": "privat"` in `config.json` and restart.

**Your own profile:** Menu → _VIEW → Settings → Open profiles folder_, create `myprofile.json` there (template: `app/profiles/allgemein.json`), then set `"profile": "myprofile"` in `config.json`.

```json
{
  "name": { "de": "Mein Labor", "en": "My lab" },
  "privacy": false,
  "startUrl": "https://wiki.example.org/",
  "searchUrl": "https://duckduckgo.com/?q=",
  "sites": [
    { "name": "Lab wiki", "url": "https://wiki.example.org/" },
    {
      "name": "Wiki search...",
      "url": "https://wiki.example.org/index.php?search=",
      "ask": true
    }
  ],
  "menu": ["tools", "files", "sites", "view"],
  "modules": ["files", "notes", "cleanView"],
  "fileTypes": ["pdf", "png", "jpg", "txt"],
  "sizes": [
    [260, 190],
    [360, 250],
    [480, 320],
    [640, 420],
    [820, 540],
    [1100, 700]
  ]
}
```

- `menu`: order of the menu sections (`tools`, `files`, `sites`, `view`). `sizes`: fixed window sizes as `[width, height]`, labelled XS, S, M, ... in this order (up to 8, width ≥ 200, height ≥ 120); handy for large measurement screens. Old profiles with `navigation`/`windows` still work (both map to `tools`). `modules`: `files` (open file / drag and drop), `notes` (notepad), `cleanView` (reading mode). Whatever is missing is switched off.
- `"privacy": true` turns on private mode.
- Texts can be plain (`"Name"`) or bilingual (`{ "de": "...", "en": "..." }`).
- Invalid entries are ignored; a broken profile falls back to `allgemein`.

## 5. The config file `config.json`

It lives next to the app (or next to the `.exe`) and overrides the profile on every start. All keys are optional (template: `config.example.json`):

```json
{
  "profile": "allgemein",
  "language": "auto",
  "privacy": false,
  "sites": [{ "name": "My wiki", "url": "https://wiki.example.org/" }],
  "sizes": [
    [300, 200],
    [500, 340],
    [800, 520]
  ],
  "searchUrl": "https://duckduckgo.com/?q=",
  "startUrl": "https://wiki.example.org/",
  "desktopHosts": ["youtube.com"],
  "hotkeyToggle": "Control+Alt+L",
  "hotkeyClickThrough": "Control+Alt+K",
  "hardwareAcceleration": true
}
```

- `language`: `auto` (system language), `de` or `en`.
- Careful: commas and quotes must be correct, otherwise the file is ignored.
- Apply: restart the app or Menu → _Settings → Reload configuration_. Changing `profile`/`privacy` takes full effect only after a restart.
- Window positions, zoom etc. are remembered by the app in `%APPDATA%\lab-pip\config.json`. You never need to touch that file.

## 6. Build it yourself (developers)

Requires [Node.js](https://nodejs.org) (LTS).

```powershell
cd app
npm install
npm start          # development start (or double-click start.bat)
npm run dist       # builds app\dist\lab-pip-<version>-portable.exe
```

If `app\node_modules\electron\dist\electron.exe` is missing after `npm install` (newer npm versions block the Electron postinstall script):

```powershell
node node_modules\electron\install.js
```

## 7. Security and privacy

- Web pages run isolated (`contextIsolation`, no `nodeIntegration`, sandbox). Loaded pages cannot run scripts with system access.
- Camera, microphone, location and notifications are blocked for pages. Downloads are blocked.
- In normal mode logins (cookies) stay on **your** PC in `%APPDATA%\lab-pip`. In private mode everything lives in memory only.
- No telemetry, no update checks, no network access except to the pages you open.

## 8. Troubleshooting

| Problem                                 | Solution                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| Window is not visible above the program | Set the program to _windowed_ or _borderless fullscreen_, not exclusive fullscreen.        |
| Window is gone                          | Press the show/hide hotkey (default **Ctrl+Alt+L**).                                       |
| Clicks no longer reach the app          | Click-through is on: press **Ctrl+Alt+K**.                                                 |
| Video shows only a still image          | Set `"hardwareAcceleration": false` in `config.json` and restart, or set opacity to 100 %. |
| A new setting has no effect             | Check `config.json` for typos, then _Reload configuration_.                                |
| A hotkey does not work                  | Another program already uses it: choose a different one in `config.json`.                  |

## 9. License

[MIT](LICENSE). Use at your own risk.
