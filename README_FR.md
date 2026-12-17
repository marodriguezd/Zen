# Zen - Centre de respiration consciente et d'adaptation au froid

<div align="center">
  <img src="public/assets/icon.svg" alt="Logo Zen" width="128" height="128">
  <h3>Suite open source multiplateforme de vitalité et de respiration pour Android, Windows, macOS et Linux</h3>

  [![Build & Release Android APK](https://github.com/marodriguezd/Zen/actions/workflows/android.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/android.yml)
  [![Build & Release Desktop](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml)
  [![Dernière version](https://img.shields.io/github/v/release/marodriguezd/Zen?color=4ca1af&label=Release)](https://github.com/marodriguezd/Zen/releases/latest)
  [![Capacitor](https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
  [![Tauri](https://img.shields.io/badge/Tauri-Desktop-24C8D8?logo=tauri&logoColor=white)](https://tauri.app/)
  [![Licence : GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

  [Présentation](#présentation) • [Téléchargements](#téléchargements-multiplateformes-v115) • [Fonctionnalités](#fonctionnalités-principales) • [Architecture](#architecture-et-pile-technologique) • [Avis légal](#avis-légal-et-clause-relative-aux-marques) • [Licence](#licence)

  [English](README.md) · [Español](README_ES.md) · [Deutsch](README_DE.md) · **Français** · [Italiano](README_IT.md) · [中文](README_ZH.md)

  [Politique de sécurité](SECURITY.md) • [Journal des modifications](CHANGELOG.md)
</div>

---

## Présentation

**Zen v1.1.5** est une application indépendante de vitalité et de bien-être, 100 % libre et open source, disponible nativement sur **Android**, **Windows**, **macOS** et **Linux**. Inspiré par la méthode Wim Hof, la géométrie sacrée et l'accordage acoustique harmonique à 432 Hz, Zen offre un espace privé offline-first et sans télémétrie qui combine :

1. 🌬️ **[Bubble Breathing](https://github.com/marodriguezd/Bubble-Breathing)** : Respiration profonde rythmée avec des hexagones d'ondulation concentriques multicouches, chronomètre ouvert d'apnée en rétention, suivi des records personnels et respirations de récupération.
2. 🧊 **[HydroCycle](https://github.com/marodriguezd/Hydrocicle)** : Thérapie de contraste (intervalles chaud/froid), suivi des douches froides et enregistrement de la température de l'eau (°C / °F).
3. ❄️ **Défi de 20 jours de douche froide** : Protocole progressif d'adaptation au froid sur 4 semaines (15 s, 30 s, 45 s, 60 s) avec des tintements de bol tibétain à 432 Hz et suivi des séries dans le calendrier.
4. 💪 **Test de pompes en apnée** : Mesure l'endurance musculaire et l'efficacité de l'oxygène pendant la rétention à poumons vides, avec des minuteurs basés sur les deltas de performance.now().
5. 📊 **Tableau de bord vitalité et progrès** : Carte de chaleur calendaire sur 28 jours avec vue mensuelle de la régularité, 10 badges hexagonaux à collectionner avec barres de progression en direct, et sauvegarde/restauration JSON hors ligne.

---

## Téléchargements multiplateformes (v1.1.5)

Les binaires natifs précompilés pour les principales plateformes sont générés et publiés automatiquement via GitHub Actions :

| Plateforme | Format du paquet | Lien de téléchargement direct |
| :--- | :--- | :--- |
| **Android** | APK (Capacitor 9) | 👉 **[Download Zen-1.1.5.apk](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.apk)** |
| **macOS** | DMG (Apple Silicon & Intel) | 👉 **[Download Zen-1.1.5.dmg](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.dmg)** |
| **Windows** | MSI Installer | 👉 **[Download Zen-1.1.5.msi](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.msi)** |
| **Linux** | Universal AppImage | 👉 **[Download Zen-1.1.5.AppImage](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.AppImage)** |

> **Vérification** : Des sommes de contrôle sont fournies pour chaque artefact. Vérifiez les téléchargements Android avec `sha256sum -c SHA256SUMS-android.txt` et les binaires de bureau avec `sha256sum -c SHA256SUMS-desktop.txt`.

## Captures d'écran

**Bureau**

![Accueil](docs/assets/screenshot-desktop-home.png)

![Respiration](docs/assets/screenshot-desktop-breathing.png)

![Froid / HydroCycle](docs/assets/screenshot-desktop-cold.png)

![Défis](docs/assets/screenshot-desktop-challenges.png)

![Progrès](docs/assets/screenshot-desktop-progress.png)

**Android**

![Respiration sur Android](docs/assets/screenshot-mobile-breathing.png)

![Froid sur Android](docs/assets/screenshot-mobile-cold.png)

![Défis sur Android](docs/assets/screenshot-mobile-challenges.png)


---

## Fonctionnalités principales

- **Multiplateforme et adaptative** :
  - La mise en page s'adapte des écrans tactiles mobiles (zones sûres, navigation inférieure à 5 onglets, haptique) aux moniteurs de bureau ultrawide (Navigation Rail, tableau de bord multicolonne, facteur d'échelle de l'interface ajustable).
- **Géométrie sacrée et paysages sonores à 432 Hz** :
  - Visualiseur hexagonal arrondi à courbure continue avec animations d'ondulation à plusieurs anneaux et indicateurs de phase en direct (`Inhale • Hold • Exhale`).
  - Synthétiseur Web Audio natif générant des bols chantants tibétains et des carillons de méditation à 432 Hz sans requêtes réseau externes ni fichiers audio.
- **Prise en charge multilingue (6 langues)** :
  - Anglais 🇬🇧, espagnol 🇪🇸, français 🇫🇷, allemand 🇩🇪, italien 🇮🇹 et chinois simplifié 🇨🇳.
- **Confidentialité et 100 % offline-first** :
  - Aucun compte cloud, zéro télémétrie, aucune analytique tierce et typographie locale intégrée (Outfit). Export/import JSON complet pour une souveraineté totale sur vos données.
- **Intégration matérielle native** :
  - Maintien automatique de l'écran allumé (plugin `KeepAwake` sur Android / crate `keepawake` via la commande `set_keep_awake` sur bureau) qui empêche l'assombrissement de l'écran pendant les rétentions et les douches.
  - Gestion du bouton retour matériel avec des modales de confirmation de sortie sûres pour protéger les minuteurs actifs.

---

## Architecture de la suite à 5 onglets

| Onglet | Fonction | Points forts |
| :--- | :--- | :--- |
| **Accueil** | Présentation et routines | Série quotidienne combinée, actions de démarrage rapide, liste de la routine et métriques agrégées. |
| **Respiration** | Bubble Breathing | Hyperventilation rythmée, chronomètre de rétention à poumons vides et respiration de récupération de 15 s. |
| **Douches** | HydroCycle et exposition | Cycles d'intervalles chaud/froid, mode libre de douche froide et signaux acoustiques à 432 Hz. |
| **Défis** | Défi de 20 jours et pompes | Calendrier d'adaptation au froid sur 4 semaines et compteur de pompes en apnée. |
| **Progrès** | Tableau de bord vitalité | Carte de chaleur sur 28 jours, 10 badges hexagonaux et sauvegarde/restauration JSON. |

---

## Avis légal et clause relative aux marques

- Projet indépendant : Zen est un projet open source indépendant et n'est **ni affilié, ni associé, ni autorisé, ni soutenu, ni officiellement lié de quelque manière que ce soit** à Wim Hof, Innerfire B.V. ou à aucune de leurs filiales ou sociétés affiliées.
- Usage équitable nominatif : Toute référence à « Wim Hof Method », « Wim Hof » ou à une terminologie apparentée est utilisée uniquement à des fins descriptives, informatives et historiques d'usage équitable nominatif, pour décrire des techniques traditionnelles de respiration et d'exposition au froid.
- Avis de santé et de sécurité : La respiration profonde avec rétention et l'exposition extrême au froid provoquent des effets physiologiques puissants. Ne pratiquez jamais la rétention du souffle ni l'hyperventilation dans l'eau, en conduisant, debout ou en utilisant des machines. Ne pratiquez jamais l'immersion en eau froide seul en eau libre ; sortez du froid et respirez normalement si vous ressentez des vertiges, un engourdissement ou un malaise. Consultez un médecin avant de pratiquer si vous avez des affections cardiovasculaires, de l'épilepsie ou si vous êtes enceinte. Ces techniques ne constituent pas un traitement médical.

---

## Architecture et pile technologique

- Structure : un seul projet PNPM. Les modules de respiration et de froid — à l'origine les projets séparés `Bubble-Breathing` et `Hydrocicle` — ont été reconstruits en natif dans `src/components/` pour la 1.2.0 : Zen est le seul dépôt vivant et les dépôts autonomes des modules restent en legacy.
- Une seule couche React/Vite partagée : `src/` reste indépendant de la plateforme. Toutes les différences natives vivent dans le petit adaptateur explicite `src/platform/` (`runtime`, `storage`, `keepAwake`, `haptics`, `lifecycle`). `src/services/nativeService.ts` est une fine façade rétrocompatible par-dessus, sans logique métier dupliquée.
- Capacitor 9 Android : Enveloppe native qui génère le projet Android Gradle standard dans `android/` (`com.marodriguezd.zen`).
- Tauri bureau (macOS / Windows / Linux) : Une fine coque Rust (`src-tauri/`) autour du même bundle web, sans Chromium intégré : la vue web du système d'exploitation affiche l'application. Réglages sûrs par défaut : CSP stricte dans `tauri.conf.json` (la même politique que celle utilisée par l'en-tête Electron), un ensemble minimal de capacités (`core:default` + `os:default` uniquement), exactement une commande pont autorisée (`set_keep_awake`, booléen strictement typé, adaptée dans `src/platform/tauri.ts` au même contrat `setKeepAwake`), navigation verrouillée à l'application intégrée (les `https://` externes s'ouvrent dans le navigateur du système d'exploitation, tout le reste est refusé), builds de release compilées sans devtools, et le crate `keepawake` pour inhiber la mise en veille de l'écran (l'équivalent de `powerSaveBlocker`). Empaqueté avec le bundler Tauri en DMG / MSI / AppImage (+ deb) avec des icônes natives `.icns` / `.ico` / PNG.
- CI/CD automatisée : [`android.yml`](.github/workflows/android.yml) construit l'APK de release sur `ubuntu-latest` ; [`desktop.yml`](.github/workflows/desktop.yml) construit le DMG sur `macos-latest`, le MSI sur `windows-latest` et l'AppImage sur `ubuntu-latest`. Aucune compilation croisée.

### Matrice de compatibilité des plateformes

| Capacité | Android (Capacitor 9) | macOS (Tauri) | Windows (Tauri) | Linux (Tauri) | Alternative web |
|---|---|---|---|---|---|
| App ID | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | n/a |
| Maintien de l'écran allumé | KeepAwake plugin | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | Screen Wake Lock API |
| Haptique | `@capacitor/haptics` | no-op sûr | no-op sûr | no-op sûr | `navigator.vibrate` |
| Bouton retour | `App.backButton` → exit/modal | in-app React state | in-app React state | in-app React state | browser history |
| Stockage | `localStorage` (WebView) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (+ memory fallback) |
| Audio | Web Audio | Web Audio | Web Audio | Web Audio | Web Audio |
| Zones sûres | `viewport-fit=cover` + `env()` | window chrome native | window chrome native | window chrome native | `env()` |
| Hors ligne | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline |
| Artefact | `Zen-<version>.apk` | `Zen-<version>.dmg` | `Zen-<version>.msi` | `Zen-<version>.AppImage` | `dist/` |

### Commandes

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

### Flux de publication (tags `v*`)

1. Le tag doit correspondre à la version : `node scripts/release-meta.mjs --tag=v1.1.5` fait échouer la CI dans le cas contraire (`package.json` est la seule source de vérité).
2. Chaque job exécute la porte complète : `build` → tests fonctionnels (90) → tests de plateforme (28) → tests de release (51) → `validate`.
3. `android.yml` (ubuntu) : synchronise Capacitor, assemble l'APK et écrit `Zen.apk` + `Zen-<version>.apk` + `SHA256SUMS-android.txt` + `manifest-android.json`. Seules les exécutions avec tags `v*` publient sur GitHub Releases (les tags `v*` requièrent le secret `ANDROID_KEYSTORE_BASE64`) ; les builds de branche téléversent l'APK comme artefact du workflow CI pour les tests et ne touchent jamais une Release.
4. `desktop.yml` : trois jobs natifs empaquettent DMG / MSI / AppImage, chacun avec son propre artefact de workflow `SHA256SUMS.txt` + `manifest.json`. Sur les tags, `release-desktop` s'exécute lorsque les jobs Windows et Linux réussissent : `build-mac` porte `continue-on-error`, donc un job macOS qui échoue ou qui n'obtient jamais de runner ne bloque pas la publication. Le job assemble une charge utile à liste d'autorisation (`*.msi`, `*.AppImage`, `manifest-*.json`, `SHA256SUMS-desktop.txt`) ; le `*.dmg` et `manifest-mac.json` ne s'y joignent que lorsque l'artefact macOS contient les deux fichiers, et les notes de release sont générées avec `--without=mac` dans le cas contraire. Les deux workflows partagent la même stratégie sûre face aux courses (réutiliser ou créer, avec téléversement avec écrasement en repli, sans jamais supprimer), et les noms de sommes de contrôle et de manifestes à portée de plateforme empêchent les publications concurrentes de s'écraser mutuellement.
5. Vérifiez les téléchargements par plateforme : `sha256sum -c SHA256SUMS-android.txt` (APK) et `sha256sum -c SHA256SUMS-desktop.txt` (bureau). Chaque entrée du manifeste consigne la version, le commit, la plateforme, le nom de fichier, le SHA-256, l'état de signature et l'horodatage de build.

### Signature : non signé par défaut, sur option

Tous les artefacts se construisent et s'exécutent **non signés** lorsqu'aucun secret n'est configuré, et la CI le signale explicitement par job. Pour livrer des builds signées, configurez les secrets documentés dans [`docs/SIGNING.md`](docs/SIGNING.md) :

| Plateforme | Secrets | Effet en cas d'absence |
|---|---|---|
| macOS | `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD` (+ `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` pour la notarisation) | DMG non signé |
| Windows | `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD` | MSI non signé (SmartScreen avertit, comme attendu) |
| Android | `ANDROID_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` (obligatoire pour les tags `v*`) | APK avec keystore de développement éphémère sur les builds de branche (jamais publié) |
| Linux | aucun | L'AppImage est livrée non signée par conception ; vérifiez-la avec les sommes de contrôle |

### Source de référence de la marque

`public/assets/icon.png` (512×512) est la seule œuvre graphique qui fait foi. `pnpm run icons` génère de manière déterministe `build/icon.icns` (macOS), `build/icon.ico` (Windows, 7 tailles) et l'ensemble PNG `build/icons/` (Linux). Les icônes adaptatives du lanceur Android vivent dans `android/app/src/main/res/mipmap-*/`.

### Garantie hors ligne

Outfit (variable wght 100–900, latin + latin-ext) est intégrée dans `src/assets/fonts/` et émise dans `dist/assets/` avec des URL relatives, de sorte que chaque cible s'affiche de manière identique sans réseau. Il ne reste aucune feuille de style distante. La pile système dans `--zen-font-family` est le repli déterministe.

### Limites

- Les artefacts de release sont **non signés** sauf si les secrets de [`docs/SIGNING.md`](docs/SIGNING.md) sont configurés.
- Le dépôt ne contient **aucun identifiant de signature de production** (imposé par les tests `R17`/`R18`). Un keystore de développement historique a été retiré du contrôle de version sans réécriture de l'historique (voir [`docs/SIGNING.md`](docs/SIGNING.md)) ; ne l'utilisez jamais en production.
- Le MSI Windows requiert l'outillage WiX sur le runner (géré automatiquement en CI ; les builds Windows locaux nécessitent WiX installé).
- Les DMG macOS non signés nécessitent un clic droit → Ouvrir au premier lancement (Gatekeeper).

---

## Développement local

### Prérequis
- [Node.js](https://nodejs.org/) (v24)
- [pnpm](https://pnpm.io/) (v11)

### Cloner et lancer
```bash
git clone https://github.com/marodriguezd/Zen.git
cd Zen
pnpm install
pnpm test
pnpm dev
```

La dernière commande sert l'application sur http://localhost:5173.

---

## Licence

Ce projet est un logiciel libre et open source, disponible sous la [GNU General Public License v3.0 only](LICENSE) (GPL-3.0-only). Les modules de respiration et de froid sont basés sur les projets Apache-2.0 Bubble-Breathing et Hydrocicle (voir `THIRD-PARTY-NOTICES.md`).
