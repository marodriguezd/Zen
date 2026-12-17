# Zen - Centro de respiración consciente y adaptación al frío

<div align="center">
  <img src="public/assets/icon.svg" alt="Logotipo de Zen" width="128" height="128">
  <h3>Suite abierta multiplataforma de vitalidad y respiración para Android, Windows, macOS y Linux</h3>

  [![Build & Release Android APK](https://github.com/marodriguezd/Zen/actions/workflows/android.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/android.yml)
  [![Build & Release Desktop](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml)
  [![Última versión](https://img.shields.io/github/v/release/marodriguezd/Zen?color=4ca1af&label=Release)](https://github.com/marodriguezd/Zen/releases/latest)
  [![Capacitor](https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
  [![Tauri](https://img.shields.io/badge/Tauri-Desktop-24C8D8?logo=tauri&logoColor=white)](https://tauri.app/)
  [![Licencia: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

  [Resumen](#resumen) • [Descargas](#descargas-multiplataforma-v115) • [Características](#características-principales) • [Arquitectura](#arquitectura-y-pila-tecnológica) • [Aviso legal](#aviso-legal-y-descargo-de-marcas) • [Licencia](#licencia)

  [English](README.md) · **Español** · [Deutsch](README_DE.md) · [Français](README_FR.md) · [Italiano](README_IT.md) · [中文](README_ZH.md)

  [Política de seguridad](SECURITY.md) • [Registro de cambios](CHANGELOG.md)
</div>

---

## Resumen

**Zen v1.1.5** es una aplicación independiente de vitalidad y bienestar, 100 % libre y de código abierto, disponible de forma nativa en **Android**, **Windows**, **macOS** y **Linux**. Inspirada en el Método Wim Hof, la geometría sagrada y la afinación acústica armónica a 432 Hz, Zen ofrece un espacio privado offline-first y sin telemetría que combina:

1. 🌬️ **[Bubble Breathing](https://github.com/marodriguezd/Bubble-Breathing)**: Respiración profunda rítmica con hexágonos de ondas concéntricas de varias capas, cronómetro abierto de apnea en retención, registro de marcas personales y respiraciones de recuperación.
2. 🧊 **[HydroCycle](https://github.com/marodriguezd/Hydrocicle)**: Terapia de contraste (intervalos de calor y frío), registro de duchas frías y registro de la temperatura del agua (°C / °F).
3. ❄️ **Reto de 20 días de ducha fría**: Protocolo progresivo de adaptación al frío de 4 semanas (15 s, 30 s, 45 s, 60 s) con campanas de cuenco tibetano a 432 Hz y seguimiento de rachas en el calendario.
4. 💪 **Test de flexiones en apnea**: Mide la resistencia muscular y la eficiencia de oxígeno durante la retención con el pulmón vacío, con temporizadores basados en deltas de performance.now().
5. 📊 **Panel de vitalidad y progreso**: Mapa de calor de calendario de 28 días con resumen mensual de constancia, 10 insignias hexagonales coleccionables con barras de progreso en vivo y copia de seguridad/restauración JSON sin conexión.

---

## Descargas multiplataforma (v1.1.5)

Los binarios nativos precompilados para las principales plataformas se compilan y publican automáticamente mediante GitHub Actions:

| Plataforma | Formato del paquete | Enlace de descarga directa |
| :--- | :--- | :--- |
| **Android** | APK (Capacitor 9) | 👉 **[Download Zen-1.1.5.apk](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.apk)** |
| **macOS** | DMG (Apple Silicon & Intel) | 👉 **[Download Zen-1.1.5.dmg](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.dmg)** |
| **Windows** | MSI Installer | 👉 **[Download Zen-1.1.5.msi](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.msi)** |
| **Linux** | Universal AppImage | 👉 **[Download Zen-1.1.5.AppImage](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.AppImage)** |

> **Verificación**: Se proporcionan sumas de comprobación para cada artefacto. Verifica las descargas de Android con `sha256sum -c SHA256SUMS-android.txt` y los binarios de escritorio con `sha256sum -c SHA256SUMS-desktop.txt`.

## Capturas de pantalla

**Escritorio**

![Inicio](docs/assets/screenshot-desktop-home.png)

![Respiración](docs/assets/screenshot-desktop-breathing.png)

![Frío / HydroCycle](docs/assets/screenshot-desktop-cold.png)

![Retos](docs/assets/screenshot-desktop-challenges.png)

![Progreso](docs/assets/screenshot-desktop-progress.png)

**Android**

![Respiración en Android](docs/assets/screenshot-mobile-breathing.png)

![Frío en Android](docs/assets/screenshot-mobile-cold.png)

![Retos en Android](docs/assets/screenshot-mobile-challenges.png)


---

## Características principales

- **Multiplataforma y adaptable**:
  - El diseño se adapta desde pantallas táctiles móviles (márgenes seguros, navegación inferior de 5 pestañas, háptica) hasta monitores de escritorio ultrapanorámicos (Navigation Rail, panel de varias columnas, factor de escala de la interfaz ajustable).
- **Geometría sagrada y paisajes sonoros a 432 Hz**:
  - Visualizador hexagonal redondeado de curvatura continua con animaciones de ondas de varios anillos e indicadores de fase en vivo (`Inhale • Hold • Exhale`).
  - Sintetizador Web Audio nativo que genera cuencos tibetanos y campanas de meditación a 432 Hz sin peticiones de red externas ni archivos de audio.
- **Soporte multilingüe (6 idiomas)**:
  - Inglés 🇬🇧, español 🇪🇸, francés 🇫🇷, alemán 🇩🇪, italiano 🇮🇹 y chino simplificado 🇨🇳.
- **Privacidad y 100 % offline-first**:
  - Sin cuentas en la nube, cero telemetría, sin analíticas de terceros y tipografía local incluida (Outfit). Exportación/importación JSON completa para una soberanía total sobre tus datos.
- **Integración con el hardware nativo**:
  - Bloqueo de activación de pantalla automático (plugin `KeepAwake` en Android / crate `keepawake` mediante el comando `set_keep_awake` en escritorio) que evita que la pantalla se atenúe durante las retenciones y las duchas.
  - Gestión del botón atrás físico con modales de confirmación de salida seguros para proteger los temporizadores activos.

---

## Arquitectura de la suite de 5 pestañas

| Pestaña | Función | Aspectos destacados |
| :--- | :--- | :--- |
| **Inicio** | Resumen y rutinas | Racha diaria combinada, acciones de inicio rápido, lista de la rutina y métricas agregadas. |
| **Respiración** | Bubble Breathing | Hiperventilación rítmica, cronómetro de retención con el pulmón vacío y respiración de recuperación de 15 s. |
| **Frío** | HydroCycle y exposición | Ciclos de intervalos calor/frío, modo libre de ducha fría y señales acústicas a 432 Hz. |
| **Desafíos** | Reto de 20 días y flexiones | Calendario de adaptación al frío de 4 semanas y contador de flexiones en apnea. |
| **Progreso** | Panel de vitalidad | Mapa de calor de 28 días, 10 insignias hexagonales y copia de seguridad/restauración JSON. |

---

## Aviso legal y descargo de marcas

- Proyecto independiente: Zen es un proyecto de código abierto independiente y **no está afiliado, asociado, autorizado, respaldado ni conectado oficialmente de ningún modo** con Wim Hof, Innerfire B.V. ni ninguna de sus filiales o empresas asociadas.
- Uso justo nominativo: Cualquier referencia a «Wim Hof Method», «Wim Hof» o terminología relacionada se utiliza únicamente con fines descriptivos, informativos e históricos de uso justo nominativo, para describir técnicas tradicionales de respiración y exposición al frío.
- Aviso de salud y seguridad: La respiración profunda con retención y la exposición extrema al frío provocan efectos fisiológicos intensos. Nunca practiques retención de la respiración ni hiperventilación en el agua, conduciendo, de pie o manejando maquinaria. Nunca practiques inmersión en frío en solitario en aguas abiertas; sal del frío y respira con normalidad si sientes mareo, entumecimiento o malestar. Consulta a un médico antes de practicar si tienes afecciones cardiovasculares, epilepsia o estás embarazada. Estas técnicas no son un tratamiento médico.

---

## Arquitectura y pila tecnológica

- Estructura: un único proyecto PNPM. Los módulos de respiración y frío —originalmente los proyectos separados `Bubble-Breathing` e `Hydrocicle`— se reconstruyeron nativos en `src/components/` para la 1.2.0: Zen es el único repositorio vivo y los repositorios independientes de los módulos quedan como legacy.
- Una única capa React/Vite compartida: `src/` se mantiene agnóstica de la plataforma. Todas las diferencias nativas viven en el pequeño adaptador explícito `src/platform/` (`runtime`, `storage`, `keepAwake`, `haptics`, `lifecycle`). `src/services/nativeService.ts` es una fina fachada retrocompatible sobre él, sin lógica de negocio duplicada.
- Capacitor 9 en Android: Envoltorio nativo que genera el proyecto Android Gradle estándar en `android/` (`com.marodriguezd.zen`).
- Tauri en escritorio (macOS / Windows / Linux): Una fina carcasa Rust (`src-tauri/`) alrededor del mismo paquete web, sin Chromium integrado: la vista web del sistema operativo renderiza la app. Valores seguros por defecto: CSP estricta en `tauri.conf.json` (la misma política que usaba la cabecera de Electron), un conjunto mínimo de capacidades (`core:default` + `os:default` únicamente), exactamente un comando puente en la lista permitida (`set_keep_awake`, booleano estrictamente tipado, adaptado en `src/platform/tauri.ts` al mismo contrato `setKeepAwake`), navegación bloqueada a la app incluida (los `https://` externos se abren en el navegador del sistema operativo y todo lo demás se deniega), builds de release compiladas sin devtools, y el crate `keepawake` para inhibir la suspensión de la pantalla (el equivalente a `powerSaveBlocker`). Empaquetado con el bundler de Tauri como DMG / MSI / AppImage (+ deb) con iconos nativos `.icns` / `.ico` / PNG.
- CI/CD automatizado: [`android.yml`](.github/workflows/android.yml) compila el APK de release en `ubuntu-latest`; [`desktop.yml`](.github/workflows/desktop.yml) compila el DMG en `macos-latest`, el MSI en `windows-latest` y la AppImage en `ubuntu-latest`. Sin compilación cruzada.

### Matriz de compatibilidad de plataformas

| Capacidad | Android (Capacitor 9) | macOS (Tauri) | Windows (Tauri) | Linux (Tauri) | Alternativa web |
|---|---|---|---|---|---|
| App ID | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | n/a |
| Mantener la pantalla encendida | KeepAwake plugin | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | Screen Wake Lock API |
| Háptica | `@capacitor/haptics` | no-op seguro | no-op seguro | no-op seguro | `navigator.vibrate` |
| Botón atrás | `App.backButton` → exit/modal | in-app React state | in-app React state | in-app React state | browser history |
| Almacenamiento | `localStorage` (WebView) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (+ memory fallback) |
| Audio | Web Audio | Web Audio | Web Audio | Web Audio | Web Audio |
| Áreas seguras | `viewport-fit=cover` + `env()` | window chrome native | window chrome native | window chrome native | `env()` |
| Sin conexión | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline |
| Artefacto | `Zen-<version>.apk` | `Zen-<version>.dmg` | `Zen-<version>.msi` | `Zen-<version>.AppImage` | `dist/` |

### Comandos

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

### Flujo de publicación (etiquetas `v*`)

1. La etiqueta debe coincidir con la versión: `node scripts/release-meta.mjs --tag=v1.1.5` hace fallar la CI en caso contrario (`package.json` es la única fuente de verdad).
2. Cada job ejecuta la puerta completa: `build` → tests funcionales (90) → tests de plataforma (28) → tests de release (51) → `validate`.
3. `android.yml` (ubuntu): sincroniza Capacitor, ensambla el APK y escribe `Zen.apk` + `Zen-<version>.apk` + `SHA256SUMS-android.txt` + `manifest-android.json`. Solo las ejecuciones con etiquetas `v*` publican en GitHub Releases (las etiquetas `v*` requieren el secreto `ANDROID_KEYSTORE_BASE64`); las builds de rama suben el APK como artefacto del workflow de CI para pruebas y nunca tocan una Release.
4. `desktop.yml`: tres jobs nativos empaquetan DMG / MSI / AppImage, cada uno con su propio artefacto de workflow `SHA256SUMS.txt` + `manifest.json`. En las etiquetas, `release-desktop` se ejecuta cuando los jobs de Windows y Linux tienen éxito: `build-mac` lleva `continue-on-error`, así que un job de macOS que falla o que nunca consigue un runner no bloquea la publicación. El job ensambla una carga útil con lista permitida (`*.msi`, `*.AppImage`, `manifest-*.json`, `SHA256SUMS-desktop.txt`); el `*.dmg` y `manifest-mac.json` se unen solo cuando el artefacto de macOS contiene ambos ficheros, y las notas de la release se generan con `--without=mac` cuando no es así. Ambos workflows comparten una misma estrategia segura ante carreras (reutilizar o crear, con subida con sobrescritura como respaldo, sin borrar nunca), y los nombres de sumas de comprobación y manifiestos con ámbito de plataforma evitan que las publicaciones concurrentes se sobrescriban entre sí.
5. Verifica las descargas por plataforma: `sha256sum -c SHA256SUMS-android.txt` (APK) y `sha256sum -c SHA256SUMS-desktop.txt` (escritorio). Cada entrada del manifiesto registra versión, commit, plataforma, nombre de fichero, SHA-256, estado de firma y marca de tiempo de la build.

### Firma: sin firmar por defecto, opcional

Todos los artefactos se compilan y ejecutan **sin firmar** cuando no hay secretos configurados, y la CI lo informa explícitamente por job. Para distribuir builds firmadas, configura los secretos documentados en [`docs/SIGNING.md`](docs/SIGNING.md):

| Plataforma | Secretos | Efecto si faltan |
|---|---|---|
| macOS | `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD` (+ `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` para la notarización) | DMG sin firmar |
| Windows | `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD` | MSI sin firmar (SmartScreen avisa, es lo esperado) |
| Android | `ANDROID_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` (obligatorio para etiquetas `v*`) | APK con keystore de desarrollo efímero en builds de rama (nunca se publica) |
| Linux | ninguno | La AppImage se distribuye sin firmar por diseño; verifícala con las sumas de comprobación |

### Fuente de verdad de la marca

`public/assets/icon.png` (512×512) es la única obra gráfica autoritativa. `pnpm run icons` genera de forma determinista `build/icon.icns` (macOS), `build/icon.ico` (Windows, 7 tamaños) y el conjunto PNG `build/icons/` (Linux). Los iconos adaptativos de Android viven en `android/app/src/main/res/mipmap-*/`.

### Garantía sin conexión

Outfit (variable wght 100–900, latin + latin-ext) está incluida en `src/assets/fonts/` y se emite en `dist/assets/` con URL relativas, de modo que cada destino se renderiza de forma idéntica sin red. No quedan hojas de estilo remotas. La pila del sistema en `--zen-font-family` es la alternativa determinista.

### Limitaciones

- Los artefactos de release van **sin firmar** a menos que se configuren los secretos de [`docs/SIGNING.md`](docs/SIGNING.md).
- El repositorio no contiene **credenciales de firma de producción** (lo hacen cumplir los tests `R17`/`R18`). Un keystore de desarrollo histórico se eliminó del control de versiones sin reescribir el historial (ver [`docs/SIGNING.md`](docs/SIGNING.md)); nunca lo uses en producción.
- El MSI de Windows requiere las herramientas WiX en el runner (gestionado automáticamente en CI; las builds locales de Windows necesitan WiX instalado).
- Los DMG de macOS sin firmar necesitan clic derecho → Abrir en el primer arranque (Gatekeeper).

---

## Desarrollo local

### Requisitos previos
- [Node.js](https://nodejs.org/) (v24)
- [pnpm](https://pnpm.io/) (v11)

### Clonar y ejecutar
```bash
git clone https://github.com/marodriguezd/Zen.git
cd Zen
pnpm install
pnpm test
pnpm dev
```

El último comando sirve la app en http://localhost:5173.

---

## Licencia

Este proyecto es software libre y de código abierto, disponible bajo la [GNU General Public License v3.0 only](LICENSE) (GPL-3.0-only). Los módulos de respiración y frío están basados en los proyectos Apache-2.0 Bubble-Breathing e Hydrocicle (ver `THIRD-PARTY-NOTICES.md`).
