# Zen - Centro di respirazione consapevole e adattamento al freddo

<div align="center">
  <img src="public/assets/icon.svg" alt="Logo di Zen" width="128" height="128">
  <h3>Suite open source multipiattaforma di vitalità e respirazione per Android, Windows, macOS e Linux</h3>

  [![Build & Release Android APK](https://github.com/marodriguezd/Zen/actions/workflows/android.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/android.yml)
  [![Build & Release Desktop](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml)
  [![Ultima versione](https://img.shields.io/github/v/release/marodriguezd/Zen?color=4ca1af&label=Release)](https://github.com/marodriguezd/Zen/releases/latest)
  [![Capacitor](https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
  [![Tauri](https://img.shields.io/badge/Tauri-Desktop-24C8D8?logo=tauri&logoColor=white)](https://tauri.app/)
  [![Licenza: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

  [Panoramica](#panoramica) • [Download](#download-multipiattaforma-v122) • [Funzionalità](#funzionalità-principali) • [Architettura](#architettura-e-stack-tecnologico) • [Avviso legale](#avviso-legale-e-disclaimer-sui-marchi) • [Licenza](#licenza)

  [English](README.md) · [Español](README_ES.md) · [Deutsch](README_DE.md) · [Français](README_FR.md) · **Italiano** · [中文](README_ZH.md)

  [Politica di sicurezza](SECURITY.md) • [Registro delle modifiche](CHANGELOG.md)
</div>

---

## Panoramica

**Zen v1.2.3** è un'applicazione indipendente di vitalità e benessere, 100% libera e open source, disponibile in modo nativo su **Android**, **Windows**, **macOS** e **Linux**. Ispirata al Metodo Wim Hof, alla geometria sacra e all'accordatura acustica armonica a 432 Hz, Zen offre uno spazio privato offline-first e senza telemetria che combina:

1. 🌬️ **[Bubble Breathing](https://github.com/marodriguezd/Bubble-Breathing)**: Respirazione profonda ritmica con esagoni a increspatura concentrici multistrato, cronometro aperto di apnea in ritenzione, tracciamento dei record personali e respiri di recupero.
2. 🧊 **[HydroCycle](https://github.com/marodriguezd/Hydrocicle)**: Terapia di contrasto (intervalli caldo/freddo), tracciamento delle docce fredde e registrazione della temperatura dell'acqua (°C / °F).
3. ❄️ **Sfida di 20 giorni di doccia fredda**: Protocollo progressivo di adattamento al freddo di 4 settimane (15 s, 30 s, 45 s, 60 s) con rintocchi di campana tibetana a 432 Hz e tracciamento delle serie nel calendario.
4. 💪 **Test di flessioni in apnea**: Misura la resistenza muscolare e l'efficienza dell'ossigeno durante la ritenzione a polmoni vuoti, con timer basati sui delta di performance.now().
5. 📊 **Cruscotto di vitalità e progresso**: Mappa di calore del calendario di 28 giorni con riepilogo mensile della costanza, 10 distintivi esagonali collezionabili con barre di progresso in tempo reale e backup/ripristino JSON offline.

---

## Download multipiattaforma (v1.2.3)

I binari nativi precompilati per le principali piattaforme vengono compilati e pubblicati automaticamente tramite GitHub Actions:

| Piattaforma | Formato del pacchetto | Link di download diretto |
| :--- | :--- | :--- |
| **Android** | APK (Capacitor 9) | 👉 **[Download Zen-1.2.3.apk](https://github.com/marodriguezd/Zen/releases/download/v1.2.3/Zen-1.2.3.apk)** |
| **macOS** | DMG (Apple Silicon & Intel) | 👉 **[Download Zen-1.2.3.dmg](https://github.com/marodriguezd/Zen/releases/download/v1.2.3/Zen-1.2.3.dmg)** |
| **Windows** | MSI Installer | 👉 **[Download Zen-1.2.3.msi](https://github.com/marodriguezd/Zen/releases/download/v1.2.3/Zen-1.2.3.msi)** |
| **Linux** | Universal AppImage | 👉 **[Download Zen-1.2.3.AppImage](https://github.com/marodriguezd/Zen/releases/download/v1.2.3/Zen-1.2.3.AppImage)** |

> **Verifica**: Per ogni artefatto sono forniti i checksum. Verifica i download Android con `sha256sum -c SHA256SUMS-android.txt` e i binari desktop con `sha256sum -c SHA256SUMS-desktop.txt`.

## Schermate

**Desktop**

![Home](docs/assets/screenshot-desktop-home.png)

![Respirazione](docs/assets/screenshot-desktop-breathing.png)

![Freddo / HydroCycle](docs/assets/screenshot-desktop-cold.png)

![Sfide](docs/assets/screenshot-desktop-challenges.png)

![Progressi](docs/assets/screenshot-desktop-progress.png)

**Android**

![Respirazione su Android](docs/assets/screenshot-mobile-breathing.png)

![Freddo su Android](docs/assets/screenshot-mobile-cold.png)

![Sfide su Android](docs/assets/screenshot-mobile-challenges.png)


---

## Funzionalità principali

- **Multipiattaforma e reattiva**:
  - Il layout si adatta dagli schermi touch mobili (margini di sicurezza, navigazione inferiore a 5 schede, aptica) ai monitor desktop ultrawide (Navigation Rail, cruscotto a più colonne, fattore di scala dell'interfaccia regolabile).
- **Geometria sacra e paesaggi sonori a 432 Hz**:
  - Visualizzatore esagonale arrotondato a curvatura continua con animazioni a increspatura multianello e indicatori di fase in tempo reale (`Inhale • Hold • Exhale`).
  - Sintetizzatore Web Audio nativo che genera campane tibetane e rintocchi di meditazione a 432 Hz senza richieste di rete esterne né file audio.
- **Supporto multilingue (6 lingue)**:
  - Inglese 🇬🇧, spagnolo 🇪🇸, francese 🇫🇷, tedesco 🇩🇪, italiano 🇮🇹 e cinese semplificato 🇨🇳.
- **Privacy e 100% offline-first**:
  - Nessun account cloud, zero telemetria, nessuna analitica di terze parti e tipografia locale inclusa (Outfit). Esportazione/importazione JSON completa per la totale sovranità sui propri dati.
- **Integrazione con l'hardware nativo**:
  - Blocco automatico dello schermo attivo (plugin `KeepAwake` su Android / crate `keepawake` tramite il comando `set_keep_awake` su desktop) che impedisce l'oscuramento dello schermo durante le ritenzioni e le docce.
  - Gestione del pulsante indietro fisico con modali di conferma di uscita sicure per proteggere i timer attivi.

---

## Architettura della suite a 5 schede

| Scheda | Funzione | Punti salienti |
| :--- | :--- | :--- |
| **Home** | Panoramica e routine | Serie giornaliera combinata, azioni di avvio rapido, lista della routine e metriche aggregate. |
| **Respirazione** | Bubble Breathing | Iperventilazione ritmica, cronometro di ritenzione a polmoni vuoti e respiro di recupero di 15 s. |
| **Docce** | HydroCycle ed esposizione | Cicli a intervalli caldo/freddo, modalità libera di doccia fredda e segnali acustici a 432 Hz. |
| **Sfide** | Sfida di 20 giorni e flessioni | Calendario di adattamento al freddo di 4 settimane e contatore di flessioni in apnea. |
| **Progressi** | Cruscotto di vitalità | Mappa di calore di 28 giorni, 10 distintivi esagonali e backup/ripristino JSON. |

---

## Avviso legale e disclaimer sui marchi

- Progetto indipendente: Zen è un progetto open source indipendente e **non è affiliato, associato, autorizzato, approvato né ufficialmente collegato in alcun modo** a Wim Hof, Innerfire B.V. o a qualsiasi loro filiale o società affiliata.
- Uso equo nominativo: Qualsiasi riferimento a "Wim Hof Method", "Wim Hof" o terminologia correlata è utilizzato esclusivamente per scopi descrittivi, informativi e storici di uso equo nominativo, per descrivere tecniche tradizionali di respirazione ed esposizione al freddo.
- Avviso su salute e sicurezza: La respirazione profonda con ritenzione e l'esposizione estrema al freddo provocano effetti fisiologici potenti. Non praticare mai la ritenzione del respiro o l'iperventilazione in acqua, alla guida, in piedi o mentre si utilizzano macchinari. Non praticare mai l'immersione in acqua fredda da soli in acque libere; esci dal freddo e respira normalmente se avverti vertigini, intorpidimento o malessere. Consulta un medico prima di praticare se hai condizioni cardiovascolari, epilessia o sei in gravidanza. Queste tecniche non costituiscono un trattamento medico.

---

## Architettura e stack tecnologico

- Struttura: un unico progetto PNPM. I moduli di respirazione e freddo — in origine i progetti separati `Bubble-Breathing` e `Hydrocicle` — sono stati ricostruiti nativi in `src/components/` per la 1.2.0: Zen è l'unico repository vivo e i repository autonomi dei moduli restano come legacy.
- Un unico livello React/Vite condiviso: `src/` resta indipendente dalla piattaforma. Tutte le differenze native vivono nel piccolo adattatore esplicito `src/platform/` (`runtime`, `storage`, `keepAwake`, `haptics`, `lifecycle`). `src/services/nativeService.ts` è una sottile facciata retrocompatibile sopra di esso, senza logica di business duplicata.
- Capacitor 9 Android: Wrapper nativo che genera il progetto Android Gradle standard in `android/` (`com.marodriguezd.zen`).
- Tauri desktop (macOS / Windows / Linux): Una sottile shell Rust (`src-tauri/`) intorno allo stesso bundle web, senza Chromium integrato: la webview del sistema operativo renderizza l'app. Impostazioni sicure per impostazione predefinita: CSP rigorosa in `tauri.conf.json` (la stessa politica usata dall'header Electron), un insieme minimo di capacità (solo `core:default` + `os:default`), esattamente un comando bridge consentito (`set_keep_awake`, booleano rigorosamente tipizzato, adattato in `src/platform/tauri.ts` allo stesso contratto `setKeepAwake`), navigazione bloccata all'app inclusa (gli `https://` esterni si aprono nel browser del sistema operativo, tutto il resto viene negato), build di release compilate senza devtools, e il crate `keepawake` per inibire la sospensione dello schermo (l'equivalente di `powerSaveBlocker`). Impacchettato con il bundler Tauri come DMG / MSI / AppImage (+ deb) con icone native `.icns` / `.ico` / PNG.
- CI/CD automatizzata: [`android.yml`](.github/workflows/android.yml) compila l'APK di release su `ubuntu-latest`; [`desktop.yml`](.github/workflows/desktop.yml) compila il DMG su `macos-latest`, l'MSI su `windows-latest` e l'AppImage su `ubuntu-latest`. Nessuna compilazione incrociata.

### Matrice di compatibilità delle piattaforme

| Capacità | Android (Capacitor 9) | macOS (Tauri) | Windows (Tauri) | Linux (Tauri) | Fallback web |
|---|---|---|---|---|---|
| App ID | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | n/a |
| Schermo sempre attivo | KeepAwake plugin | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | Screen Wake Lock API |
| Aptica | `@capacitor/haptics` | no-op sicuro | no-op sicuro | no-op sicuro | `navigator.vibrate` |
| Pulsante indietro | `App.backButton` → exit/modal | in-app React state | in-app React state | in-app React state | browser history |
| Archiviazione | `localStorage` (WebView) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (+ memory fallback) |
| Audio | Web Audio | Web Audio | Web Audio | Web Audio | Web Audio |
| Aree sicure | `viewport-fit=cover` + `env()` | window chrome native | window chrome native | window chrome native | `env()` |
| Offline | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline |
| Artefatto | `Zen-<version>.apk` | `Zen-<version>.dmg` | `Zen-<version>.msi` | `Zen-<version>.AppImage` | `dist/` |

### Comandi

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

### Flusso di rilascio (tag `v*`)

1. Il tag deve corrispondere alla versione: `node scripts/release-meta.mjs --tag=v1.2.3` fa fallire la CI in caso contrario (`package.json` è l'unica fonte di verità).
2. Ogni job esegue la porta completa: `build` → test funzionali (90) → test di piattaforma (28) → test di rilascio (51) → `validate`.
3. `android.yml` (ubuntu): sincronizza Capacitor, assembla l'APK e scrive `Zen.apk` + `Zen-<version>.apk` + `SHA256SUMS-android.txt` + `manifest-android.json`. Solo le esecuzioni con tag `v*` pubblicano su GitHub Releases (i tag `v*` richiedono il segreto `ANDROID_KEYSTORE_BASE64`); le build dei branch caricano l'APK come artefatto del workflow CI per i test e non toccano mai una Release.
4. `desktop.yml`: tre job nativi impacchettano DMG / MSI / AppImage, ciascuno con il proprio artefatto di workflow `SHA256SUMS.txt` + `manifest.json`. Sui tag, `release-desktop` viene eseguito quando i job Windows e Linux hanno successo: `build-mac` reca `continue-on-error`, quindi un job macOS che fallisce o che non ottiene mai un runner non blocca la pubblicazione. Il job assembla un payload con lista di consentiti (`*.msi`, `*.AppImage`, `manifest-*.json`, `SHA256SUMS-desktop.txt`); `*.dmg` e `manifest-mac.json` si uniscono solo quando l'artefatto macOS contiene entrambi i file, e le note di rilascio vengono generate con `--without=mac` quando ciò non avviene. Entrambi i workflow condividono la stessa strategia sicura rispetto alle race (riutilizzare o creare, con caricamento con sovrascrittura come ripiego, senza mai eliminare), e i nomi di checksum e manifesti con ambito di piattaforma impediscono che le pubblicazioni concorrenti si sovrascrivano a vicenda.
5. Verifica i download per piattaforma: `sha256sum -c SHA256SUMS-android.txt` (APK) e `sha256sum -c SHA256SUMS-desktop.txt` (desktop). Ogni voce del manifesto registra versione, commit, piattaforma, nome del file, SHA-256, stato della firma e timestamp della build.

### Firma: non firmato per impostazione predefinita, opt-in

Tutti gli artefatti vengono compilati ed eseguiti **non firmati** quando non sono configurati segreti, e la CI lo segnala esplicitamente per job. Per distribuire build firmate, configura i segreti documentati in [`docs/SIGNING.md`](docs/SIGNING.md):

| Piattaforma | Segreti | Effetto in assenza |
|---|---|---|
| macOS | `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD` (+ `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` per la notarizzazione) | DMG non firmato |
| Windows | `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD` | MSI non firmato (SmartScreen avvisa, come previsto) |
| Android | `ANDROID_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` (obbligatorio per i tag `v*`) | APK con keystore di sviluppo effimero nelle build dei branch (mai rilasciato) |
| Linux | nessuno | L'AppImage viene distribuita non firmata per progettazione; verificala con i checksum |

### Branding: fonte unica di riferimento

`public/assets/icon.png` (512×512) è l'unica opera grafica autorevole. `pnpm run icons` genera in modo deterministico `build/icon.icns` (macOS), `build/icon.ico` (Windows, 7 dimensioni) e l'insieme PNG `build/icons/` (Linux). Le icone adattive del launcher Android vivono in `android/app/src/main/res/mipmap-*/`.

### Garanzia offline

Outfit (variable wght 100–900, latin + latin-ext) è inclusa in `src/assets/fonts/` e viene emessa in `dist/assets/` con URL relativi, in modo che ogni destinazione venga renderizzata in modo identico senza rete. Non restano fogli di stile remoti. Lo stack di sistema in `--zen-font-family` è il ripiego deterministico.

### Limitazioni

- Gli artefatti di release sono **non firmati** a meno che non vengano configurati i segreti di [`docs/SIGNING.md`](docs/SIGNING.md).
- Il repository non contiene **credenziali di firma di produzione** (imposto dai test `R17`/`R18`). Un keystore di sviluppo storico è stato rimosso dal controllo di versione senza riscrivere la cronologia (vedi [`docs/SIGNING.md`](docs/SIGNING.md)); non usarlo mai in produzione.
- L'MSI di Windows richiede gli strumenti WiX sul runner (gestito automaticamente in CI; le build locali di Windows necessitano di WiX installato).
- I DMG macOS non firmati richiedono clic destro → Apri al primo avvio (Gatekeeper).

---

## Sviluppo locale

### Prerequisiti
- [Node.js](https://nodejs.org/) (v24)
- [pnpm](https://pnpm.io/) (v11)

### Clona ed esegui
```bash
git clone https://github.com/marodriguezd/Zen.git
cd Zen
pnpm install
pnpm test
pnpm dev
```

L'ultimo comando serve l'app su http://localhost:5173.

---

## Licenza

Questo progetto è software libero e open source, disponibile sotto la [GNU General Public License v3.0 only](LICENSE) (GPL-3.0-only). I moduli di respirazione e freddo sono basati sui progetti Apache-2.0 Bubble-Breathing e Hydrocicle (vedi `THIRD-PARTY-NOTICES.md`).
