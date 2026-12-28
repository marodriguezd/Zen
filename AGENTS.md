# Zen — Manual mínimo

Zen es un hub Wim Hof offline-first: respiración/retención, frío y contraste, reto de frío de 20 días, test de flexiones con apnea y panel de vitalidad. Sin cuentas, sin telemetría, sin red en tiempo de ejecución. Stack fijado en `package.json`: React 19.3, TypeScript 7.0, Vite 8.4, Capacitor 9.2 (Android, `com.marodriguezd.zen`), Tauri v2 (escritorio) y demo PWA en GitHub Pages. La interfaz es Tailwind CSS 4 + shadcn/Radix sobre los tokens Verdigrís de la casa. Los módulos de respiración y frío son nativos, en `src/components/breathing/` y `src/components/hydro/`, basados en los proyectos Apache-2.0 Bubble-Breathing e Hydrocicle (sus árboles vendored se retiraron en la 1.2.0; la atribución vive en `THIRD-PARTY-NOTICES.md`).

## EL GAUNTLET

Un solo comando, el mismo en local y en CI:

```bash
pnpm run gauntlet
```

Etapas, en orden y fail-fast (`scripts/gauntlet.mjs`): **1** formato (Biome en modo check) · **2** lint (Biome, avisos = errores) · **3** tipos (`tsc -b` + `pnpm run typecheck:strict`) · **4** las tres suites · **5** `pnpm run validate` · **6** Rust en `src-tauri/` (`cargo fmt --check` + `cargo clippy -- -D warnings`; sin cargo en el PATH, la etapa falla con mensaje claro).

Suites vigentes: funcional **114** · plataforma **29** · release **52**.

CI (`.github/workflows/ci.yml`) ejecuta exactamente `pnpm run gauntlet` en cada PR y cada push a `main`, con permisos `contents: read`, Node 26 e instalación `pnpm install --frozen-lockfile`. Nada está hecho hasta que el guantelete pasa entero. Al extender las suites: la funcional se registra a mano en `TEST_TIERS` (`tests/runner.js`, nombres `^T[1-6]\.`); plataforma y release se auto-descubren en sus carpetas (nombres `^P\d+\.` / `^R\d+\.`).

## Reglas mecanizadas (se citan por su mecanismo)

- **Formato y lint: Biome 2** (`biome.jsonc`). ESLint no es viable aquí: TypeScript 7 eliminó la API JS que typescript-eslint necesita (spike verificado al adoptar el guantelete). Fuera de Biome: `android/`, `src-tauri/`, `dist/`, `node_modules/`, `skills/` (vendado de terceros, fijado por pin) y el lockfile. Toda desactivación de regla lleva su justificación en la propia config; las supresiones locales (`biome-ignore`) también justifican.
- **Versión única**: la de `package.json`. La replican `src-tauri/tauri.conf.json` (**R3**), `src-tauri/Cargo.toml` (**R47**), el encabezado de `ABOUT.md` (**R46**) y el `versionName` de Android (**R33**); los enlaces del README apuntan al tag fijo (**R31**) y los nombres de artefacto salen de `scripts/release-meta.mjs` (**R4**, **R45**).
- **Releases solo desde tags `v*`** y a prueba de fallos: **R32**, **R34**, **R30**, **R24/R28**. Toda release nace **pre-release**, nunca Latest (política global: pasa a Latest con la flota de tests y el CI en verde y las pruebas de dispositivo diseñadas superadas — la de escritorio la ejecuta Astel en Linux desde el 16 dic; la móvil la hace Miguel en su A059): **R51**. Los dos publicadores comparten la misma release sin borrársela: **R29**, **R36**, **R37**, **R23**; manifiesto y checksums deterministas: **R20–R22**, **R13/R14**; notas generadas, nunca a mano: **R44**. Permisos mínimos: **R38**, **R43**. La firma de producción sale solo de secretos: **R41**, **R15**, **R25–R27**. Un APK sin el bundle web dentro es un build fallido: paso guardián en `android.yml` tras `cap sync`. Las Actions van fijadas a los majors que los tests esperan (`upload-artifact@v7`: **R32**, **R42**); subir una Action exige actualizar su pin en el mismo cambio.
- **Node 26 en todos los workflows**: el CLI de Capacitor 9 no arranca por debajo de 24 (así salió vacía la APK de la v1.1.0). Lo fijan los propios workflows y el fallo duro del CLI; no lo bajes.
- **Plataforma**: una sola capa React; las diferencias viven tras `src/platform/` con detección centralizada en `runtime.ts` (**P1–P7**, **P15–P19**). Persistencia solo vía `src/platform/storage.ts` → `src/services/zenStore.ts`; la importación de backups es validada y atómica (**P2**, tiers **T5** y **T6**). CSP estricta en web y en el shell (**P22**, **P23**). Shell Tauri cerrado: una ventana, navegación bloqueada, un único comando puente validado (**P8–P10**, **R5–R8**, **P24**). Android offline por construcción: sin permiso `INTERNET` y `allowBackup=false` (**P20**, **P21**). Sin credenciales en el repo: **R17**, **R18**, **R40**, **R19**.
- **Código de la app**: los temporizadores calculan por marcas monotónicas (`performance.now()`), nunca contando ticks (**T1.R2.5**, **T2.R2.2**, **T6.5**). Las animaciones solo mutan `transform`, `opacity` y `will-change` (**T1.R2.1–R2.4**, **T2.R2.1**). Los tokens de `src/styles/` son la única fuente de estilo y las fuentes van empaquetadas (**T1.R1**, **T2.R1**, **R12**, **T2.R2.5**). TypeScript estricto global (`strict: true` en `tsconfig.json`, todo el proyecto; el antiguo régimen incremental de frontera quedó sustituido el 20 dic 2026 por decisión del mantenedor) en la etapa 3 del guantelete; que la cadena CI → guantelete → estricto no se descuelgue lo fija **R48**.
- **El set `ui/` es el que la app usa**: `src/components/ui/` contiene solo los componentes shadcn que alguna pantalla importa (badge, button, card, dialog, progress, separator, slider, toggle, toggle-group). Los retirados por no usarlos nadie (select, switch, tabs, radio-group, tooltip, scroll-area; poda del 23 dic 2026) se re-vendorizan desde el registry de shadcn cuando una pantalla los necesite — no se dejan componentes sin uso en el set. `toggle.tsx` se queda aunque ninguna pantalla lo importe directamente: `toggle-group.tsx` importa su `toggleVariants`.
- **Este manual dice la verdad o salta un test**: los conteos de suites de arriba los verifica **R49** contra los runners; si una suite crece, el manual se actualiza en el mismo cambio.

## Storybook — previews con renders reales (pasada @PREVIEW)

Estándar de flota (21 dic 2026): los prototipos visuales son renders reales del código, nunca imágenes generadas; en web eso es Storybook. El catálogo cubre el **100 % de las pantallas** para poder verlas todas sin compilar la app: se lanza con `pnpm run storybook` (dev, puerto 6006) o se construye estático con `pnpm run build-storybook` (salida `storybook-static/`, fuera de Git). Las stories viven colocadas junto a cada pantalla (`src/**/*.stories.tsx`), con el diccionario real en español, el tema oscuro de la app y — donde la pantalla lee datos — un perfil demo sembrado en el almacén real (`src/stories/support.tsx`). La cobertura es mecanismo, no disciplina: el test **R52** deriva la lista de pantallas escaneando `src/components/` (raíz, `breathing/`, `hydro/`, más el hub `Dashboard` y los modales `*Modal.tsx`) y rompe si alguna carece de su `.stories.tsx` — toda pantalla nueva nace con su story en el mismo cambio. Storybook es herramienta de desarrollo: sus dependencias son devDependencies (MIT, verificadas en OSV al adoptarlas) y las stories no son alcanzables desde `main.tsx`, así que el bundle de la app no las contiene.

## El set de skills del proyecto

El set bajo `skills/` es parte de este proyecto, no un extra externo (procedencia y pins en `skills/PROVENANCE.md`). Se aplica como práctica continua:

- **UI y estilos**: `shadcn` y `tailwindcss` — esta última contrastada con el sistema de la casa, Verdigrís: donde discrepen, manda el sistema de la casa — y `react` para el núcleo de React.
- **Build web**: `vite`.
- **Cáscaras**: `tauri` y `capacitor-expert`.
- **Core TypeScript**: `typescript-advanced-types`.
- **Accesibilidad**: `wcag-audit-patterns`.

Zen es el piloto shadcn de la casa y el dueño del módulo canónico FleetNavBar: lo que el set diga de shadcn se contrasta además contra ese módulo antes de tocarlo.

El set se actualiza re-vendando desde la fuente y actualizando el pin en `skills/PROVENANCE.md`; nunca se edita una skill vendada in situ. Las adaptaciones propias van en este AGENTS.md o en una skill propia del proyecto, bajo un nombre distinto.

## «Solo disciplina» (sin mecanismo, y no pasa nada por decirlo)

1. La redacción exacta de los avisos de salud localizados (`safetyWarningShort` / `safetyWarningFull` en `src/translations.ts`, 6 idiomas): se revisa como texto médico. La cobertura funcional de los flujos que los muestran sí es test (**T4.S6**, **T4.S11**).
2. Preservar los comentarios y las justificaciones arquitectónicas al editar código.
3. El estado local y de agente vive en `.agents/` / `.opencode/` (ambos en `.gitignore`; solo que `.opencode/` no se versiona lo fija **R40**).
