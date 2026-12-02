# lab-pip – ein kleines Browserfenster über deiner Messsoftware

[English version → README.md](README.md)

lab-pip ist ein winziges, randloses Fenster, das **immer im Vordergrund** liegt (Bild-im-Bild). Du schiebst es in eine Ecke und schlägst nebenbei etwas im Wiki nach oder liest eine PDF-Anleitung, ohne dein Hauptprogramm (z. B. eine Vollbild-Messsoftware) zu verlassen.

- Kein dicker Rand, keine Adressleiste: nur die Seite. Bedienung per **Rechtsklick-Menü**.
- Webseiten, lokale Dateien (PDF, Bilder, HTML, Text), Notizblock, Tabs, bis zu 4 Fenster.
- **Nur Anzeigen:** Dateien werden nie verändert, Downloads sind gesperrt.
- Keine Telemetrie. Die App greift nur auf Seiten zu, die **du** öffnest.
- Nimmt dem Hauptprogramm nicht den Fokus, wenn sie erscheint.

<p align="center"><img src="docs/1_minplot.png" alt="Drei lab-pip-Fenster mit unterschiedlicher Größe und Seite, Rechtsklick-Menü geöffnet" width="600"></p>
<p align="center"><img src="docs/2_maxplot.png" alt="Drei kleine lab-pip-Fenster (Smith-Diagramm, Spektrum, Schaltbild) über der Vollbild-Oberfläche eines Netzwerkanalysators" width="600"></p>

_Drei Fenster mit unterschiedlicher Größe und Seite, das Rechtsklick-Menü ist geöffnet._

---

## 1. Fertige Version benutzen (empfohlen)

1. Unter **Releases** auf GitHub die Datei `lab-pip-<Version>-portable.exe` herunterladen.
2. In einen eigenen Ordner legen (z. B. `C:\Tools\lab-pip`) und per Doppelklick starten. Eine Installation ist nicht nötig.
3. Beim ersten Start legt die App neben der `.exe` eine Datei `config.json` an. Das ist deine Steuerzentrale (siehe Abschnitt 5).

> **Windows-Warnung „Der Computer wurde durch Windows geschützt" (SmartScreen):**
> Die `.exe` ist **nicht digital signiert**, weil ein Code-Signatur-Zertifikat Geld kostet. Windows warnt deshalb bei jeder neuen, unbekannten Datei. Klicke auf **Weitere Informationen → Trotzdem ausführen**. Wer dem Programm nicht traut, kann den Quellcode lesen und selbst bauen (Abschnitt 6).

## 2. Voraussetzungen

- Windows 10 oder 11
- Die Zielsoftware muss im **Fenstermodus** oder **Vollbild-Fenster (Borderless)** laufen. Über _exklusivem Vollbild_ kann technisch kein anderes Fenster liegen. Das ist eine Einschränkung von Windows, nicht der App.

## 3. Bedienung

### Fenster bewegen und ändern

- **Verschieben:** an der dunklen Leiste oben ziehen.
- **Größe ändern:** an einem Rand oder einer Ecke ziehen, oder eine feste Größe (XS bis XL) im ⚙-Reglerpanel wählen. Feste Größen wirken in einem Schritt und halten das Fenster im Bildschirm.
- **Reglerpanel:** der Knopf **⚙** in der Leiste (oder Menü → _ANSICHT → ⚙ Regler…_) öffnet ein kleines Bedienfeld, siehe unten.
- **Minimieren:** der Knopf **–** am rechten Ende der Leiste. Zurückholen über die Taskleiste oder das Ein-/Ausblenden-Kürzel.
- **Menü:** Rechtsklick irgendwo im Fenster.

### Das Menü

| Bereich       | Was es macht                                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **WERKZEUGE** | Adresse oder Suche eingeben, Notizblock, Zurück, Neu laden und das Untermenü _Tabs und Fenster_ (Tab/Fenster neu oder schließen). |
| **DATEIEN**   | _Datei öffnen…_ zeigt eine PDF-, Bild-, HTML- oder Textdatei an.                                                                  |
| **Seiten**    | Untermenü mit der Seitenliste deines Profils (z. B. Wikipedia). Einträge mit „…“ fragen nach einem Suchbegriff.                   |
| **ANSICHT**   | _⚙ Regler…_ (öffnet das Reglerpanel) und Einstellungen.                                                                           |

### Lokale Dateien

- Menü → **Datei öffnen…** oder eine Datei **per Drag-and-drop** ins Fenster ziehen.
- PDFs werden mit dem eingebauten Chromium-PDF-Betrachter angezeigt (Blättern, Zoom, Suche).
- Erlaubt sind die Dateitypen aus dem Profil (Standard: `pdf, html, htm, png, jpg, jpeg, gif, webp, svg, bmp, txt, log, json`). Alles andere wird mit einer Meldung abgelehnt.
- Es gibt **keine Schreibzugriffe**, und Downloads sind gesperrt.

### Adresse oder Suche eingeben

Menü → _Adresse / Suche eingeben…_ → tippen → **Enter** (**Esc** bricht ab).
Ein Wort wie `Messunsicherheit` wird gesucht, etwas wie `wikipedia.org` direkt geöffnet, ein Pfad wie `C:\Doku\anleitung.pdf` als Datei angezeigt.

### Tabs (bis zu 10 pro Fenster)

Die Tabzeile erscheint erst ab dem zweiten Tab. Schließen: auf das **×** klicken, per Mittelklick oder über das Menü.

### Notizblock

Menü → _Notizblock_ öffnet einen Tab mit Textfeld. Er speichert automatisch (jedes Fenster hat seinen eigenen Block). Im Privat-Modus wird er **nicht** gespeichert.

### Reglerpanel (⚙)

Ein kleines Bedienfeld schwebt über der Seite, oben rechts. Schließen mit **✕** oder **Esc**.

- **Transparenz** (30–100 %) und **Zoom** (50–200 %) pro Fenster, als Schieberegler mit sofortiger Wirkung.
- **Fenstergröße:** feste Stufen XS bis XL (siehe `sizes` im Profil), vier **Eck**-Knöpfe und ein **Minimieren**-Knopf.
- **Immer im Vordergrund** (alle Fenster), **Durchklicken**, **Lesemodus** (blendet Werbung und Cookie-Banner aus; einfacher Filter, kein Werbeblocker) und **Mobile Ansicht** (schmal, übersichtlich; für YouTube/Twitch wird automatisch die Desktop-Ansicht genutzt). Schalter, deren Modul im Profil aus ist, werden ausgeblendet.
- **Durchklicken:** Mausklicks gehen durch das Fenster ins Programm darunter, das Panel ist dann auch nicht mehr klickbar. Zurückschalten mit dem Kürzel (Standard **Strg+Alt+K**); es steht neben dem Schalter.

<p align="center"><img src="docs/3_menu.png" alt="PiP Controls panel" width="300"></p>

### Tastenkürzel (global, in `config.json` änderbar)

| Kürzel         | Wirkung                                  |
| -------------- | ---------------------------------------- |
| **Strg+Alt+L** | alle Fenster aus- und einblenden         |
| **Strg+Alt+K** | Durchklicken für alle Fenster umschalten |

## 4. Profile

Ein **Profil** ist eine kleine JSON-Datei, die festlegt: Seitenliste, Menüabschnitte, Module, erlaubte Dateitypen und ob der Privat-Modus gilt. Der Kern der App bleibt gleich. Eingebaut sind:

| Profil                 | Zweck                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `allgemein` (Standard) | Wikipedia, maazi.de, Google, lokale Dateien, Notizblock                                                                              |
| `privat`               | wie `allgemein`, aber **ohne gespeicherte Cookies, Anmeldungen, Verlauf, letzte Seite und Notizen** (für gemeinsam genutzte Rechner) |

**Profil wählen:** in `config.json` `"profile": "privat"` setzen, App neu starten.

**Eigenes Profil:** Menü → _ANSICHT → Einstellungen → Profile-Ordner öffnen_, dort `meinprofil.json` anlegen (Vorlage: `app/profiles/allgemein.json`), dann `"profile": "meinprofil"` in `config.json` eintragen.

```json
{
  "name": { "de": "Mein Labor", "en": "My lab" },
  "privacy": false,
  "startUrl": "https://wiki.example.org/",
  "searchUrl": "https://duckduckgo.com/?q=",
  "sites": [
    { "name": "Labor-Wiki", "url": "https://wiki.example.org/" },
    {
      "name": "Wiki-Suche...",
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

- `menu`: Reihenfolge der Menüabschnitte (`tools`, `files`, `sites`, `view`). `sizes`: feste Fenstergrößen als `[Breite, Höhe]`, in dieser Reihenfolge XS, S, M, … benannt (bis zu 8, Breite ≥ 200, Höhe ≥ 120); praktisch für große Messbildschirme. Ältere Profile mit `navigation`/`windows` funktionieren weiter (beide werden zu `tools`). `modules`: `files` (Datei öffnen/Drag-and-drop), `notes` (Notizblock), `cleanView` (Lesemodus). Was fehlt, ist abgeschaltet.
- `"privacy": true` schaltet den Privat-Modus ein.
- Texte können einfach (`"Name"`) oder zweisprachig (`{ "de": "…", "en": "…" }`) sein.
- Fehlerhafte Einträge werden ignoriert; ein kaputtes Profil fällt auf `allgemein` zurück.

## 5. Die Konfigdatei `config.json`

Liegt neben der App (bzw. neben der `.exe`). Sie überschreibt bei jedem Start das Profil. Alle Schlüssel sind optional (Vorlage: `config.example.json`):

```json
{
  "profile": "allgemein",
  "language": "auto",
  "privacy": false,
  "sites": [{ "name": "Mein Wiki", "url": "https://wiki.example.org/" }],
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

- `language`: `auto` (Systemsprache), `de` oder `en`.
- Aufpassen: Kommas und Anführungszeichen müssen stimmen, sonst wird die Datei ignoriert.
- Übernehmen: App neu starten oder Menü → _Einstellungen → Konfiguration neu laden_. Ein Wechsel von `profile`/`privacy` wirkt voll erst nach einem Neustart.
- Fensterpositionen, Zoom usw. merkt sich die App selbst in `%APPDATA%\lab-pip\config.json`. Diese Datei musst du nie anfassen.

## 6. Selbst bauen (Entwickler)

Voraussetzung: [Node.js](https://nodejs.org) (LTS).

```powershell
cd app
npm install
npm start          # Entwicklungsstart (oder Doppelklick auf start.bat)
npm run dist       # baut app\dist\lab-pip-<Version>-portable.exe
```

Falls nach `npm install` die Datei `app\node_modules\electron\dist\electron.exe` fehlt (neuere npm-Versionen blockieren das Electron-Postinstall):

```powershell
node node_modules\electron\install.js
```

## 7. Sicherheit und Datenschutz

- Webseiten laufen isoliert (`contextIsolation`, kein `nodeIntegration`, Sandbox). Geladene Seiten können keine Skripte mit Systemzugriff ausführen.
- Kamera, Mikrofon, Standort und Benachrichtigungen sind für Seiten gesperrt. Downloads sind gesperrt.
- Im normalen Modus bleiben Anmeldungen (Cookies) auf **deinem** PC in `%APPDATA%\lab-pip`. Im Privat-Modus liegt alles nur im Arbeitsspeicher.
- Keine Telemetrie, keine Update-Abfragen, keine Zugriffe außer auf die von dir geöffneten Seiten.

## 8. Problemlösung

| Problem                                      | Lösung                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Fenster ist nicht über dem Programm zu sehen | Programm auf _Fenster_ oder _Vollbild-Fenster_ stellen, nicht exklusives Vollbild.                           |
| Fenster ist weg                              | Kürzel zum Einblenden drücken (Standard **Strg+Alt+L**).                                                     |
| Klicks gehen nicht mehr an die App           | Durchklicken ist an: **Strg+Alt+K** drücken.                                                                 |
| Video zeigt nur ein Standbild                | In `config.json` `"hardwareAcceleration": false` setzen und neu starten, oder Transparenz auf 100 % stellen. |
| Neue Einstellung wirkt nicht                 | `config.json` auf Tippfehler prüfen, dann _Konfiguration neu laden_.                                         |
| Kürzel funktioniert nicht                    | Ein anderes Programm belegt es schon: in `config.json` ein anderes wählen.                                   |

## 9. Lizenz

[MIT](LICENSE). Nutzung auf eigene Verantwortung.
