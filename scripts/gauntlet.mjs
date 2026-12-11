#!/usr/bin/env node
/**
 * EL GAUNTLET — la única puerta de verificación de Zen.
 *
 * Un solo comando, idéntico en local y en CI (.github/workflows/ci.yml
 * ejecuta exactamente `pnpm run gauntlet`):
 *
 *   pnpm run gauntlet
 *
 * Etapas, en orden y fail-fast (la primera que falla detiene el resto):
 *   1. Formato   — Biome en modo check (sin --write: no toca nada).
 *   2. Lint      — Biome con los avisos como errores.
 *   3. Tipos     — `tsc -b` y el chequeo estricto (`typecheck:strict`).
 *   4. Suites    — los tres runners propios (funcional, plataforma, release).
 *   5. Validate  — scripts/validate-build.mjs (empaquetado y configuración).
 *   6. Rust      — `cargo fmt --check` y `cargo clippy -- -D warnings`
 *                  en src-tauri/. Si cargo no está en el PATH la etapa
 *                  falla con un mensaje claro (en CI lo instala el
 *                  toolchain de Rust del workflow).
 *
 * Los módulos vendored (Bubble-Breathing/, Hydrocicle/), android/,
 * src-tauri/, dist/ y node_modules/ quedan fuera de formato y lint por
 * la configuración de biome.jsonc, no por este script.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NODE = process.execPath;
const BIOME = path.join(ROOT, 'node_modules', '@biomejs', 'biome', 'bin', 'biome');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const PNPM = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const TAURI_DIR = path.join(ROOT, 'src-tauri');

function runStep(step) {
  console.log(`  $ ${step.display}`);
  const result = spawnSync(step.command, step.args, {
    cwd: step.cwd ?? ROOT,
    stdio: 'inherit',
  });
  if (result.error) {
    console.log(`  ✖ no se pudo ejecutar: ${result.error.message}`);
    return false;
  }
  return result.status === 0;
}

function cargoAvailable() {
  const probe = spawnSync('cargo', ['--version'], { stdio: 'pipe' });
  return !probe.error && probe.status === 0;
}

const STAGES = [
  {
    name: 'Formato (Biome, check)',
    steps: [{ display: 'biome format .', command: NODE, args: [BIOME, 'format', '.'] }],
  },
  {
    name: 'Lint (Biome, avisos = errores)',
    steps: [
      { display: 'biome lint --error-on-warnings .', command: NODE, args: [BIOME, 'lint', '--error-on-warnings', '.'] },
    ],
  },
  {
    name: 'Tipos (tsc -b + typecheck:strict)',
    steps: [
      { display: 'tsc -b', command: NODE, args: [TSC, '-b'] },
      { display: 'pnpm run typecheck:strict', command: PNPM, args: ['run', 'typecheck:strict'] },
    ],
  },
  {
    name: 'Suites (funcional + plataforma + release)',
    steps: [
      { display: 'node tests/runner.js', command: NODE, args: ['tests/runner.js'] },
      { display: 'node tests/runner-platform.js', command: NODE, args: ['tests/runner-platform.js'] },
      { display: 'node tests/runner-release.js', command: NODE, args: ['tests/runner-release.js'] },
    ],
  },
  {
    name: 'Validate (empaquetado)',
    steps: [{ display: 'node scripts/validate-build.mjs', command: NODE, args: ['scripts/validate-build.mjs'] }],
  },
  {
    name: 'Rust (cargo fmt --check + clippy -D warnings)',
    precheck: () =>
      cargoAvailable()
        ? null
        : 'cargo no está en el PATH: instala el toolchain de Rust (rustup) o deja que CI lo instale; la etapa Rust no se puede saltar.',
    steps: [
      { display: 'cargo fmt --check', command: 'cargo', args: ['fmt', '--check'], cwd: TAURI_DIR },
      {
        display: 'cargo clippy -- -D warnings',
        command: 'cargo',
        args: ['clippy', '--', '-D', 'warnings'],
        cwd: TAURI_DIR,
      },
    ],
  },
];

const RULE = '═'.repeat(72);
const THIN = '─'.repeat(72);
const results = [];
const gauntletStart = performance.now();

console.log(`\n${RULE}`);
console.log('  EL GAUNTLET — Zen (el mismo comando en local y en CI)');
console.log(RULE);

let failedStage = null;
for (const [index, stage] of STAGES.entries()) {
  console.log(`\n${THIN}`);
  console.log(`  Etapa ${index + 1}/${STAGES.length} — ${stage.name}`);
  console.log(THIN);
  const stageStart = performance.now();
  let ok = true;
  if (stage.precheck) {
    const problem = stage.precheck();
    if (problem) {
      console.log(`  ✖ ${problem}`);
      ok = false;
    }
  }
  if (ok) {
    for (const step of stage.steps) {
      if (!runStep(step)) {
        ok = false;
        break;
      }
    }
  }
  const seconds = (performance.now() - stageStart) / 1000;
  results.push({ name: stage.name, ok, seconds });
  console.log(`  ${ok ? '✔' : '✖'} Etapa ${index + 1} ${ok ? 'superada' : 'FALLIDA'} en ${seconds.toFixed(1)}s`);
  if (!ok) {
    failedStage = stage.name;
    break;
  }
}

const totalSeconds = (performance.now() - gauntletStart) / 1000;
console.log(`\n${RULE}`);
console.log('  RESUMEN DEL GAUNTLET');
console.log(RULE);
for (const [index, r] of results.entries()) {
  console.log(`  ${r.ok ? '✔' : '✖'} ${index + 1}. ${r.name} — ${r.seconds.toFixed(1)}s`);
}
if (failedStage) {
  console.log(
    `\n  ✖ GAUNTLET FALLIDO en la etapa «${failedStage}» (${totalSeconds.toFixed(1)}s). Fail-fast: el resto no se ejecutó.`,
  );
  process.exit(1);
}
console.log(`\n  ✔ GAUNTLET SUPERADO — ${STAGES.length}/${STAGES.length} etapas en ${totalSeconds.toFixed(1)}s`);
