import type { StorybookConfig } from '@storybook/react-vite';

// Storybook — infraestructura de previews de la casa (pasada @PREVIEW,
// 21 dic 2026): los prototipos visuales son renders reales del código de
// la app, servidos por el mismo pipeline Vite/Tailwind que la compila.
// Las stories viven colocadas junto a cada pantalla (`src/**/*.stories.tsx`)
// y la cobertura del 100 % de pantallas la fija el test R52 de la suite
// release.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: [],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  core: {
    disableTelemetry: true,
  },
  viteFinal: async (viteConfig) => {
    // El VitePWA de la app no debe registrar service worker ni precache
    // sobre el catálogo: se retira solo del build de Storybook (la config
    // de la app queda intacta).
    const plugins = (viteConfig.plugins ?? []).flat(Number.POSITIVE_INFINITY) as Array<
      { name?: string } | false | null
    >;
    viteConfig.plugins = plugins.filter((plugin) => {
      if (!plugin || typeof plugin !== 'object') return true;
      return !(plugin.name ?? '').toLowerCase().includes('pwa');
    });
    return viteConfig;
  },
};

export default config;
