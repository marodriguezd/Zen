# Auditoría de viabilidad F-Droid — Zen (`com.marodriguezd.zen`)

- **Fecha**: 11 de diciembre de 2026.
- **Alcance**: la APK Android de Zen 1.1.1 (árbol `main` en `d3b4b88`, el que
  incluye el Guantelete). La parte Tauri/escritorio no entra en F-Droid y
  queda fuera de esta auditoría.
- **Método**: inspección del árbol (manifiestos, Gradle, `package.json`,
  lockfile), `pnpm licenses list --prod`, metadatos ID3 de los assets de
  audio y grep de rastreadores sobre el código que se empaqueta.

## 1. Licencia del proyecto

- Zen es **MIT** (`LICENSE` en la raíz, `"license": "MIT"` en
  `package.json`). Licencia libre aceptada por F-Droid sin problema.
  *(Actualización posterior a esta auditoría: en diciembre de 2026 el
  proyecto se relicenció a **GPL-3.0-only**; la receta
  `fdroid/marodriguezd.zen.yml` ya declara `License: GPL-3.0`. Todas
  las licencias auditadas abajo son compatibles con GPL-3.0, así que
  el veredicto no cambia.)*
- Módulos vendored in-tree: **Bubble-Breathing** y **Hydrocicle**, ambos
  **Apache-2.0** con su `LICENSE` completo en el árbol (verificado y fijado
  por el test R35 sobre `THIRD-PARTY-NOTICES.md`). Sus únicas dependencias
  son React y lucide-react.

## 2. Dependencias que acaban en el APK

### 2.1 JavaScript/TypeScript empaquetadas en el bundle web

Salida de `pnpm licenses list --prod` (12 paquetes, todos libres):

| Paquete | Versión | Licencia |
|---|---|---|
| react / react-dom / scheduler | 19.3.1 / 19.3.1 / 0.28.0 | MIT |
| @capacitor/core | 9.1.1 | MIT |
| @capacitor/android | 9.1.1 | MIT |
| @capacitor/app | 9.0.2 | MIT |
| @capacitor/haptics | 9.0.0 | MIT |
| @capacitor-community/keep-awake | 8.0.1 | MIT |
| lucide-react | 1.89.0 | ISC |
| tslib | 2.9.1 | 0BSD |
| @tauri-apps/api | 2.13.0 | Apache-2.0 OR MIT |
| @tauri-apps/plugin-os | 2.4.0 | MIT OR Apache-2.0 |

El runtime del service worker (Workbox, vía `vite-plugin-pwa`) es MIT.
Nada propietario, nada sin licencia, ningún blob sin fuente: todo se
resuelve desde npm con el lockfile fijado.

### 2.2 Nativas Android (Gradle)

Declaradas en `android/variables.gradle`, `android/app/build.gradle` y el
`build.gradle` de `capacitor-android`:

| Dependencia | Versión | Licencia |
|---|---|---|
| androidx.appcompat:appcompat | 1.8.0 | Apache-2.0 |
| androidx.core:core | 1.19.1 | Apache-2.0 |
| androidx.activity:activity | 1.13.0 | Apache-2.0 |
| androidx.fragment:fragment | 1.9.1 | Apache-2.0 |
| androidx.coordinatorlayout:coordinatorlayout | 1.3.0 | Apache-2.0 |
| androidx.webkit:webkit | 1.17.1 | Apache-2.0 |
| androidx.core:core-splashscreen | 1.2.0 | Apache-2.0 |
| Framework Cordova (dentro de capacitor-android) | 15.1.0 | Apache-2.0 |
| Código nativo de los plugins Capacitor (§2.1) | — | MIT |

Solo en tiempo de build (no acaban en la APK): Android Gradle Plugin
9.4.1 y el JDK. El classpath del plugin `com.google.gms:google-services`
4.5.0 está en el `build.gradle` raíz (plantilla por defecto de Capacitor),
pero **solo se aplica si existe `google-services.json`, y ese fichero no
existe en el repo**: no hay Firebase ni ningún servicio de Google en la
app. Un revisor de fdroiddata podría pedir retirar ese classpath no usado;
es un arreglo menor, anotado como trabajo posterior opcional (§6).

### 2.3 Assets gráficos y tipografía

- **Fuente Outfit** (woff2 empaquetados): **SIL Open Font License 1.1**,
  con el texto completo en `src/assets/fonts/OFL.txt`. Libre. ✔
- **Icono de la app**: obra propia del proyecto, generado con
  `scripts/generate-icons.py` desde `public/assets/icon.svg` /
  `public/assets/icon.png` (512×512). ✔ (Nota sin relevancia para F-Droid:
  `src/assets/zen-icon.png` es en realidad un JPEG con EXIF; el icono real
  del lanzador sale de `public/assets/`.)
- **Paisajes sonoros**: problema — ver §5.

## 3. Rastreadores, SDKs propietarios y permisos

- Grep de `firebase|google-analytics|gtag|mixpanel|amplitude|crashlytics|
  sentry|admob` sobre `src/`, `index.html`, `capacitor.config.ts` y
  `android/app/src`: **cero resultados**. Sin analytics, sin anuncios, sin
  SDKs cerrados.
- No existe `google-services.json` en el repo (verificado).
- **Manifiesto final de la app** (`android/app/src/main/AndroidManifest.xml`):
  solo dos permisos, **sin INTERNET**:
  - `android.permission.WAKE_LOCK` (plugin keep-awake, para sesiones).
  - `android.permission.VIBRATE` (plugin haptics).
  - `android:allowBackup="false"`: los datos no salen ni por Auto Backup.
  - Ningún plugin empaquetado declara INTERNET en su manifiesto, así que
    el manifiesto fusionado tampoco lo tendrá (fijado por los tests
    P20/P21 de la suite de plataforma).
- La app no hace red en tiempo de ejecución por construcción: no hay URL
  remota alguna en el código.

## 4. Build reproducible desde fuente

Pipeline actual (`.github/workflows/android.yml`), replicable por la
receta de F-Droid:

1. `pnpm install --frozen-lockfile`
2. `pnpm run build` (`tsc -b && vite build`)
3. `pnpm exec cap sync android`
4. Guardián: `test -f android/app/src/main/assets/public/index.html`
   (un APK sin el bundle web dentro es un build fallido).
5. `./gradlew assembleRelease` en `android/`.

Requisitos de la receta, todos software libre:

- **Node 24**: el CLI de Capacitor 9 no arranca por debajo (incidente
  documentado de la v1.1.0, cuya APK salió vacía por fijar Node 22).
- **pnpm**: la versión no está fijada vía campo `packageManager` en
  `package.json` (la CI usa `pnpm/action-setup@v4`); la receta debe fijar
  una versión concreta.
- **JDK 21** y **Android SDK 37** (AGP 9.4.1; `compileSdk` 37 según
  `android/variables.gradle`). Gradle va con wrapper en el repo.
- Sin pasos manuales ni binarios no libres en el pipeline: los scripts en
  Python del repo (iconos) no intervienen en la build de Android.

Matices que la receta debe resolver:

- **`versionCode`**: `android/app/build.gradle` lo toma de la variable de
  entorno `BUILD_NUMBER` (en CI, el número de corrida) con respaldo a `1`.
  La receta debe exportar `BUILD_NUMBER` con el `versionCode` que declare,
  o la APK saldrá con `versionCode 1`. El borrador de receta usa `11100`
  para la 1.1.1 y lo fija vía `BUILD_NUMBER`.
- **Firma**: el `signingConfig` de release lee keystore y contraseñas de
  variables de entorno, con respaldo a un keystore de desarrollo local
  que **no** está en el repo. Para F-Droid, la build puede generar un
  keystore desechable y exportar las variables (la receta lo anota), y
  F-Droid firma la APK resultante con **su propia clave**. Consecuencia:
  la APK de F-Droid y la de GitHub tendrán **firmas distintas** y Android
  no permitirá actualizar una sobre la otra; cambiar de canal exige
  desinstalar y reinstalar, migrando los datos con el backup JSON que la
  propia app exporta/importa. (La vía alternativa —build reproducible
  firmado con la clave del autor— exigiría que la APK de GitHub fuera
  bit a bit reproducible, algo que hoy no se garantiza ni se verifica.)
- R8/`minifyEnabled` está activo en release: determinista a igual
  toolchain, sin efecto sobre la viabilidad.
- **No verificado aquí**: la corrida real del buildserver de F-Droid
  (`fdroid lint` / `fdroid build`) no se ha ejecutado; la receta es un
  borrador razonado, no una receta probada en su infraestructura.

## 5. El bloqueo de audio — **RESUELTO** (rama `fix/soundscapes-libres`)

Los tres paisajes sonoros empaquetados (`public/assets/`, con copias
idénticas en `Bubble-Breathing/public/assets/` y
`Hydrocicle/public/assets/`; la que entra en la APK es la del hub) tenían
este estado al auditar:

| Fichero | Evidencia | Estado |
|---|---|---|
| `ocean.mp3` | ID3: título «08Ocean», artista «Andrew Skeoch & Sarah Koschak», álbum «Listening Earth website samples», comentario **«© Listening Earth 2007. All rights reserved»** | **No libre: muestra comercial con todos los derechos reservados** |
| `rain.mp3` | ID3 sin atribución (solo etiqueta de codificador FFmpeg) | Procedencia no documentada en el repo |
| `whitenoise.mp3` | ID3 sin atribución (título «White noise») | Procedencia no documentada en el repo |

`ocean.mp3` es seleccionable por el usuario (paisaje «ocean» en la
pantalla de configuración de Bubble-Breathing). F-Droid exige que **todo**
lo que va en la APK sea software/contenido libre: una grabación «all
rights reserved» lo incumplía, y de hecho también comprometía la
redistribución de la APK de GitHub.

**Resolución** (decisión de Miguel: sustituir por CC0 verificable y
documentar/sustituir el resto; procedencia completa en
`THIRD-PARTY-NOTICES.md`):

- `ocean.mp3` → «Ocean-waves-binaural» de L.Finck (Freesound #636552),
  **CC0 1.0**, bucle continuo y normalización con FFmpeg.
- `rain.mp3` → «Gentle Rain from Window» de YostPeter (Freesound
  #523405), **CC0 1.0**, mismo procesado.
- `whitenoise.mp3` → generado por el proyecto con FFmpeg (`anoisesrc`),
  sin material de terceros.

Los tres ficheros nuevos no llevan metadatos de terceros (solo la
etiqueta del codificador) y conservan nombres y rutas, así que ni el
código ni los tests que los referencian cambian.

## 6. Veredicto: **VIABLE CON CAMBIOS**

La parte técnica y de licencias de código está limpia (MIT/Apache-2.0/
ISC/0BSD/OFL, cero rastreadores, sin permiso INTERNET, build desde fuente
con herramientas libres). El único bloqueante duro era el contenido de
audio, ya resuelto (§5); quedan decisiones y fijados propios de la
submisión:

**Cambios requeridos antes de someter a fdroiddata:**

1. ~~**(Bloqueante)** Sustituir o eliminar `ocean.mp3`~~ — **HECHO** en
   la rama `fix/soundscapes-libres`: los tres paisajes son ahora CC0
   verificables o generados por el proyecto (ver §5).
2. **(Receta)** Fijar `BUILD_NUMBER` = `versionCode` declarado y la
   versión de pnpm en la receta (borrador ya preparado en
   `fdroid/marodriguezd.zen.yml`).
3. **(Decisión)** Asumir la firma de F-Droid: sin actualización cruzada
   con el canal GitHub; migración entre canales vía backup JSON de la app.

**Trabajo posterior opcional:**

4. Retirar el classpath no usado del plugin google-services del
   `build.gradle` raíz si un revisor de fdroiddata lo pide.
5. Capturas reales del hub: el repo solo trae una captura real del módulo
   standalone Bubble-Breathing (`docs/assets/demo-screenshot.png`), que se
   ha copiado a los metadatos fastlane como provisional; faltan capturas
   del hub Zen propiamente dicho.
6. Someter la receta: MR contra el repo `fdroiddata` con `fdroid lint` y
   una build del buildserver en verde. **La submisión no forma parte de
   esta rama.**

**Hecho en esta rama** (además de esta auditoría): metadatos fastlane en
las 7 locales de la app con el icono real, borrador de receta en
`fdroid/marodriguezd.zen.yml`, y `THIRD-PARTY-NOTICES.md` puesto al día
(encabezado v1.1.1, fuera la referencia obsoleta a Electron, versión de
lucide-react del hub corregida y sección factual de paisajes sonoros).

*(Actualización posterior a esta auditoría: en diciembre de 2026 el
conjunto de idiomas de la app pasó a ser cerrado —ES, EN, DE, FR, IT y
ZH simplificado— y el portugués se eliminó de la app y de los metadatos
fastlane, incluida la carpeta `pt-PT` creada por esta rama.)*
