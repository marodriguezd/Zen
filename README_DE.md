# Zen - Zentrum für bewusste Atmung und Kälteanpassung

<div align="center">
  <img src="public/assets/icon.svg" alt="Zen-Logo" width="128" height="128">
  <h3>Open-Source-Multiplattform-Suite für Vitalität und Atmung für Android, Windows, macOS & Linux</h3>

  [![Build & Release Android APK](https://github.com/marodriguezd/Zen/actions/workflows/android.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/android.yml)
  [![Build & Release Desktop](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml)
  [![Neueste Version](https://img.shields.io/github/v/release/marodriguezd/Zen?color=4ca1af&label=Release)](https://github.com/marodriguezd/Zen/releases/latest)
  [![Capacitor](https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
  [![Tauri](https://img.shields.io/badge/Tauri-Desktop-24C8D8?logo=tauri&logoColor=white)](https://tauri.app/)
  [![Lizenz: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

  [Überblick](#überblick) • [Downloads](#multiplattform-downloads-v122) • [Funktionen](#hauptfunktionen) • [Architektur](#architektur--tech-stack) • [Rechtlicher Hinweis](#rechtlicher-hinweis--marken-disclaimer) • [Lizenz](#lizenz)

  [English](README.md) · [Español](README_ES.md) · **Deutsch** · [Français](README_FR.md) · [Italiano](README_IT.md) · [中文](README_ZH.md)

  [Sicherheitsrichtlinie](SECURITY.md) • [Changelog](CHANGELOG.md)
</div>

---

## Überblick

**Zen v1.2.2** ist eine unabhängige, zu 100 % freie und quelloffene Anwendung für Vitalität und Wohlbefinden, nativ verfügbar für **Android**, **Windows**, **macOS** und **Linux**. Inspiriert von der Wim-Hof-Methode, heiliger Geometrie und harmonischer akustischer Stimmung auf 432 Hz bietet Zen einen privaten, offline-first Bereich ohne Telemetrie, der Folgendes kombiniert:

1. 🌬️ **[Bubble Breathing](https://github.com/marodriguezd/Bubble-Breathing)**: Rhythmische tiefe Atmung mit mehrschichtigen konzentrischen Wellen-Sechsecken, offener Stoppuhr für die Retention bei leerer Lunge, Bestleistungs-Erfassung und Erholungsatmung.
2. 🧊 **[HydroCycle](https://github.com/marodriguezd/Hydrocicle)**: Kontrasttherapie (Warm-/Kalt-Intervalle), Erfassung kalter Duschen und Protokollierung der Wassertemperatur (°C / °F).
3. ❄️ **20-Tage-Kaltduschen-Challenge**: 4-wöchiges progressives Protokoll zur Kälteanpassung (15 s, 30 s, 45 s, 60 s) mit Klangschalen-Klängen auf 432 Hz und Streak-Verfolgung im Kalender.
4. 💪 **Liegestütz-Test in Apnoe**: Misst Muskelausdauer und Sauerstoffeffizienz während der Retention bei leerer Lunge, mit Timern auf Basis von performance.now()-Deltas.
5. 📊 **Vitalitäts- & Fortschritts-Dashboard**: 28-Tage-Kalender-Heatmap mit monatlicher Übersicht zur Regelmäßigkeit, 10 sammelbare sechseckige Abzeichen mit Live-Fortschrittsbalken und Offline-JSON-Backup/-Wiederherstellung.

---

## Multiplattform-Downloads (v1.2.2)

Vorkompilierte native Binaries für alle wichtigen Plattformen werden automatisch per GitHub Actions gebaut und veröffentlicht:

| Plattform | Paketformat | Direkter Download-Link |
| :--- | :--- | :--- |
| **Android** | APK (Capacitor 9) | 👉 **[Download Zen-1.2.2.apk](https://github.com/marodriguezd/Zen/releases/download/v1.2.2/Zen-1.2.2.apk)** |
| **macOS** | DMG (Apple Silicon & Intel) | 👉 **[Download Zen-1.2.2.dmg](https://github.com/marodriguezd/Zen/releases/download/v1.2.2/Zen-1.2.2.dmg)** |
| **Windows** | MSI Installer | 👉 **[Download Zen-1.2.2.msi](https://github.com/marodriguezd/Zen/releases/download/v1.2.2/Zen-1.2.2.msi)** |
| **Linux** | Universal AppImage | 👉 **[Download Zen-1.2.2.AppImage](https://github.com/marodriguezd/Zen/releases/download/v1.2.2/Zen-1.2.2.AppImage)** |

> **Verifizierung**: Für jedes Artefakt werden Prüfsummen bereitgestellt. Android-Downloads mit `sha256sum -c SHA256SUMS-android.txt` und Desktop-Binaries mit `sha256sum -c SHA256SUMS-desktop.txt` verifizieren.

## Screenshots

**Desktop**

![Start](docs/assets/screenshot-desktop-home.png)

![Atmung](docs/assets/screenshot-desktop-breathing.png)

![Kälte / HydroCycle](docs/assets/screenshot-desktop-cold.png)

![Herausforderungen](docs/assets/screenshot-desktop-challenges.png)

![Fortschritt](docs/assets/screenshot-desktop-progress.png)

**Android**

![Atmung auf Android](docs/assets/screenshot-mobile-breathing.png)

![Kälte auf Android](docs/assets/screenshot-mobile-cold.png)

![Herausforderungen auf Android](docs/assets/screenshot-mobile-challenges.png)


---

## Hauptfunktionen

- **Multiplattform & responsiv**:
  - Das Layout passt sich von mobilen Touchscreens (Safe-Area-Abstände, untere Navigation mit 5 Tabs, Haptik) bis zu ultrabreiten Desktop-Monitoren an (Navigation Rail, mehrspaltiges Dashboard, skalierbarer UI-Faktor).
- **Heilige Geometrie & 432-Hz-Klanglandschaften**:
  - Abgerundeter Sechseck-Visualizer mit kontinuierlicher Krümmung, Wellenanimationen mit mehreren Ringen und Live-Phasenindikatoren (`Inhale • Hold • Exhale`).
  - Nativer Web-Audio-Synthesizer, der tibetische Klangschalen und Meditationsglocken auf 432 Hz erzeugt, ohne externe Netzwerkanfragen oder Audio-Assets.
- **Mehrsprachige Unterstützung (6 Sprachen)**:
  - Englisch 🇬🇧, Spanisch 🇪🇸, Französisch 🇫🇷, Deutsch 🇩🇪, Italienisch 🇮🇹 und vereinfachtes Chinesisch 🇨🇳.
- **Privatsphäre & 100 % offline-first**:
  - Keine Cloud-Konten, null Telemetrie, keine Drittanbieter-Analytik und lokal gebündelte Typografie (Outfit). Vollständiger JSON-Export/-Import für vollständige Datenhoheit der Nutzer.
- **Native Hardware-Integration**:
  - Automatische Bildschirm-Wachhaltung (Plugin `KeepAwake` auf Android / Crate `keepawake` über den Befehl `set_keep_awake` auf dem Desktop) verhindert das Abdunkeln des Bildschirms während Retentionen und Duschen.
  - Hardware-Zurück-Tastenführung mit sicheren Exit-Bestätigungsdialogen zum Schutz aktiver Timer.

---

## Architektur der Suite mit 5 Tabs

| Tab | Funktion | Highlights |
| :--- | :--- | :--- |
| **Home** | Überblick & Routinen | Kombinierte Tages-Streak, Schnellstart-Aktionen, Routinen-Checkliste und aggregierte Metriken. |
| **Atmung** | Bubble Breathing | Rhythmische Hyperventilation, Stoppuhr für die Retention bei leerer Lunge und 15-s-Erholungsatmung. |
| **Duschen** | HydroCycle & Exposition | Warm-/Kalt-Intervallzyklen, freier Kaltdusch-Modus und akustische Signale auf 432 Hz. |
| **Herausforderungen** | 20-Tage-Challenge & Liegestütze | 4-wöchiger Kalender zur Kälteanpassung und Liegestütz-Zähler in Apnoe. |
| **Fortschritt** | Vitalitäts-Dashboard | 28-Tage-Heatmap, 10 sechseckige Abzeichen und JSON-Backup/-Wiederherstellung. |

---

## Rechtlicher Hinweis & Marken-Disclaimer

- Unabhängiges Projekt: Zen ist ein unabhängiges Open-Source-Projekt und ist **in keiner Weise mit Wim Hof, Innerfire B.V. oder deren Tochter- oder verbundenen Unternehmen assoziiert, verbunden, autorisiert, unterstützt oder offiziell verknüpft**.
- Nominative faire Verwendung: Jegliche Bezugnahme auf „Wim Hof Method", „Wim Hof" oder verwandte Begriffe erfolgt ausschließlich zu beschreibenden, informativen und historischen Zwecken im Rahmen der nominativen fairen Verwendung, um traditionelle Atem- und Kälteexpositions-Techniken zu beschreiben.
- Gesundheits- & Sicherheitshinweis: Tiefe Atmung mit Retention und extreme Kälteexposition haben starke physiologische Wirkungen. Praktiziere Atemretention oder Hyperventilation niemals im Wasser, beim Fahren, im Stehen oder beim Bedienen von Maschinen. Praktiziere Kälteimmersion niemals allein in offenen Gewässern; verlasse die Kälte und atme normal weiter, wenn dir schwindelig oder taub wird oder du dich unwohl fühlst. Konsultiere vor der Praxis einen Arzt, wenn du Herz-Kreislauf-Erkrankungen oder Epilepsie hast oder schwanger bist. Diese Techniken sind keine medizinische Behandlung.

---

## Architektur & Tech-Stack

- Struktur: ein einziges PNPM-Projekt. Die Module für Atmung und Kälte — ursprünglich die separaten Projekte `Bubble-Breathing` und `Hydrocicle` — wurden für 1.2.0 nativ in `src/components/` neu aufgebaut: Zen ist das einzige lebende Repository, und die eigenständigen Modul-Repositories bleiben als Legacy bestehen.
- Eine gemeinsame React/Vite-Schicht: `src/` bleibt plattformunabhängig. Alle nativen Unterschiede leben im kleinen expliziten Adapter `src/platform/` (`runtime`, `storage`, `keepAwake`, `haptics`, `lifecycle`). `src/services/nativeService.ts` ist eine dünne, rückwärtskompatible Fassade darüber, ohne duplizierte Geschäftslogik.
- Capacitor 9 Android: Nativer Wrapper, der das Standard-Android-Gradle-Projekt in `android/` erzeugt (`com.marodriguezd.zen`).
- Tauri Desktop (macOS / Windows / Linux): Eine dünne Rust-Shell (`src-tauri/`) um dasselbe Web-Bundle, ohne gebündeltes Chromium: die Webview des Betriebssystems rendert die App. Sichere Defaults: strenge CSP in `tauri.conf.json` (dieselbe Policy wie der frühere Electron-Header), ein minimales Capability-Set (nur `core:default` + `os:default`), genau ein erlaubter Bridge-Befehl (`set_keep_awake`, strikt typisierter Boolean, in `src/platform/tauri.ts` auf denselben `setKeepAwake`-Vertrag adaptiert), Navigation auf die gebündelte App beschränkt (externe `https://` öffnen sich im Browser des Betriebssystems, alles andere wird verweigert), Release-Builds ohne Devtools kompiliert, und die `keepawake`-Crate zur Unterdrückung des Display-Schlafs (das Äquivalent zu `powerSaveBlocker`). Gepackt mit dem Tauri-Bundler als DMG / MSI / AppImage (+ deb) mit nativen `.icns` / `.ico` / PNG-Icons.
- Automatisiertes CI/CD: [`android.yml`](.github/workflows/android.yml) baut das Release-APK auf `ubuntu-latest`; [`desktop.yml`](.github/workflows/desktop.yml) baut DMG auf `macos-latest`, MSI auf `windows-latest` und AppImage auf `ubuntu-latest`. Keine Cross-Kompilierung.

### Plattform-Kompatibilitätsmatrix

| Funktion | Android (Capacitor 9) | macOS (Tauri) | Windows (Tauri) | Linux (Tauri) | Web-Fallback |
|---|---|---|---|---|---|
| App ID | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | n/a |
| Bildschirm wach halten | KeepAwake plugin | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | Screen Wake Lock API |
| Haptik | `@capacitor/haptics` | sicherer No-op | sicherer No-op | sicherer No-op | `navigator.vibrate` |
| Zurück-Navigation | `App.backButton` → exit/modal | in-app React state | in-app React state | in-app React state | browser history |
| Speicher | `localStorage` (WebView) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (+ memory fallback) |
| Audio | Web Audio | Web Audio | Web Audio | Web Audio | Web Audio |
| Safe Areas | `viewport-fit=cover` + `env()` | window chrome native | window chrome native | window chrome native | `env()` |
| Offline | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline |
| Artefakt | `Zen-<version>.apk` | `Zen-<version>.dmg` | `Zen-<version>.msi` | `Zen-<version>.AppImage` | `dist/` |

### Befehle

```bash
pnpm dev              # web development (Vite)
pnpm build            # TypeScript + Vite production build → dist/
pnpm test             # functional suite (90 tests)
pnpm run test:platform # platform suite (28 tests: abstraction, Tauri, packaging, matrix)
pnpm run test:release # release suite (51 tests: metadata, security, icons, checksums, CI)
pnpm run gauntlet      # the full gate: format, lint, types, all three suites, validate, Rust (identical in CI)
pnpm run validate     # fail-fast packaging validator (targets, security, configs)
pnpm run icons        # regenerate native icons from public/assets/icon.png
pnpm run release:meta # print deterministic artifact names for package.json version
pnpm run checksums    # SHA-256 manifest for ./release (usage: pnpm run checksums -- <dir>)
pnpm run tauri:dev    # desktop development (Vite + Tauri shell)
pnpm run tauri:build  # desktop packaging for the current OS (Tauri bundler)
pnpm run dist:mac     # → DMG bundle (run on macOS; CI renames to Zen-<version>.dmg)
pnpm run dist:win     # → MSI bundle (run on Windows; CI renames to Zen-<version>.msi)
pnpm run dist:linux   # → AppImage + deb bundles (run on Linux)
pnpm run android:sync # build web + cap sync android
pnpm run android:build # assemble release APK via Gradle
```

### Release-Ablauf (`v*`-Tags)

1. Das Tag muss zur Version passen: `node scripts/release-meta.mjs --tag=v1.2.2` lässt die CI sonst fehlschlagen (`package.json` ist die einzige Quelle der Wahrheit).
2. Jeder Job führt die volle Gate aus: `build` → Funktionstests (90) → Plattformtests (28) → Release-Tests (51) → `validate`.
3. `android.yml` (ubuntu): synchronisiert Capacitor, assembliert das APK und schreibt `Zen.apk` + `Zen-<version>.apk` + `SHA256SUMS-android.txt` + `manifest-android.json`. Nur Läufe mit `v*`-Tags veröffentlichen auf GitHub Releases (`v*`-Tags erfordern das Secret `ANDROID_KEYSTORE_BASE64`); Branch-Builds laden das APK als CI-Workflow-Artefakt zum Testen hoch und berühren nie ein Release.
4. `desktop.yml`: Drei native Jobs packen DMG / MSI / AppImage, jeder mit seinem eigenen Workflow-Artefakt `SHA256SUMS.txt` + `manifest.json`. Bei Tags läuft `release-desktop`, wenn die Windows- und Linux-Jobs erfolgreich sind: `build-mac` trägt `continue-on-error`, sodass ein macOS-Job, der fehlschlägt oder nie einen Runner bekommt, die Veröffentlichung nicht blockiert. Der Job assembliert eine erlaubnislistenbasierte Payload (`*.msi`, `*.AppImage`, `manifest-*.json`, `SHA256SUMS-desktop.txt`); `*.dmg` und `manifest-mac.json` kommen nur hinzu, wenn das macOS-Artefakt beide Dateien enthält, und die Release-Notes werden in diesem Fall ohne macOS mit `--without=mac` erzeugt. Beide Workflows teilen dieselbe rennsichere Strategie (wiederverwenden oder erstellen, mit Clobber-Upload als Fallback, niemals löschen), und plattformspezifische Prüfsummen- und Manifestnamen verhindern, dass sich gleichzeitige Veröffentlichungen gegenseitig überschreiben.
5. Downloads pro Plattform verifizieren: `sha256sum -c SHA256SUMS-android.txt` (APK) und `sha256sum -c SHA256SUMS-desktop.txt` (Desktop). Jeder Manifest-Eintrag verzeichnet Version, Commit, Plattform, Dateiname, SHA-256, Signaturstatus und Build-Zeitstempel.

### Signierung: standardmäßig unsigniert, opt-in

Alle Artefakte bauen und laufen **unsigniert**, wenn keine Secrets konfiguriert sind, und die CI meldet dies explizit pro Job. Um signierte Builds auszuliefern, konfiguriere die in [`docs/SIGNING.md`](docs/SIGNING.md) dokumentierten Secrets:

| Plattform | Secrets | Effekt bei Fehlen |
|---|---|---|
| macOS | `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD` (+ `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` für die Notarisierung) | unsignierte DMG |
| Windows | `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD` | unsignierte MSI (SmartScreen warnt, wie zu erwarten) |
| Android | `ANDROID_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` (obligatorisch für `v*`-Tags) | APK mit flüchtigem Dev-Keystore bei Branch-Builds (wird nie veröffentlicht) |
| Linux | keine | AppImage wird konstruktionsbedingt unsigniert ausgeliefert; per Prüfsummen verifizieren |

### Branding: maßgebliche Quelle

`public/assets/icon.png` (512×512) ist das einzige autoritative Artwork. `pnpm run icons` erzeugt deterministisch `build/icon.icns` (macOS), `build/icon.ico` (Windows, 7 Größen) und das PNG-Set `build/icons/` (Linux). Die adaptiven Android-Launcher-Icons leben in `android/app/src/main/res/mipmap-*/`.

### Offline-Garantie

Outfit (variable wght 100–900, latin + latin-ext) ist in `src/assets/fonts/` gebündelt und wird mit relativen URLs nach `dist/assets/` emittiert, sodass jedes Ziel ohne Netzwerk identisch rendert. Es verbleiben keine entfernten Stylesheets. Der System-Stack in `--zen-font-family` ist der deterministische Fallback.

### Einschränkungen

- Release-Artefakte sind **unsigniert**, sofern die Secrets aus [`docs/SIGNING.md`](docs/SIGNING.md) nicht konfiguriert sind.
- Das Repository enthält **keine Produktions-Signaturschlüssel** (durchgesetzt von den Tests `R17`/`R18`). Ein historischer Dev-Keystore wurde ohne Umschreiben der Historie aus der Versionskontrolle entfernt (siehe [`docs/SIGNING.md`](docs/SIGNING.md)); verwende ihn niemals für die Produktion.
- Die Windows-MSI erfordert WiX-Tooling auf dem Runner (in CI automatisch erledigt; lokale Windows-Builds brauchen ein installiertes WiX).
- Unsignierte macOS-DMGs brauchen beim ersten Start Rechtsklick → Öffnen (Gatekeeper).

---

## Lokale Entwicklung

### Voraussetzungen
- [Node.js](https://nodejs.org/) (v24)
- [pnpm](https://pnpm.io/) (v11)

### Klonen & Starten
```bash
git clone https://github.com/marodriguezd/Zen.git
cd Zen
pnpm install
pnpm test
pnpm dev
```

Der letzte Befehl stellt die App unter http://localhost:5173 bereit.

---

## Lizenz

Dieses Projekt ist freie und quelloffene Software, verfügbar unter der [GNU General Public License v3.0 only](LICENSE) (GPL-3.0-only). Die Module für Atmung und Kälte basieren auf den Apache-2.0-Projekten Bubble-Breathing und Hydrocicle (siehe `THIRD-PARTY-NOTICES.md`).
