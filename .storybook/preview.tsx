import type { Preview } from '@storybook/react-vite';
import '../src/styles/tailwind.css';
import '../src/styles/fonts.css';
import '../src/styles/hub.css';
import '../src/styles/responsive.css';
import { initAllTranslations } from '../src/translations';

// Arranque equivalente al de la app (App.tsx): diccionarios fusionados,
// tema oscuro por defecto y documento en español. Los CSS globales se
// importan en el mismo orden que en App.tsx para que el render del
// catálogo sea el render real.
initAllTranslations();
document.documentElement.setAttribute('data-theme', 'dark');
document.documentElement.lang = 'es';

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [
    // Marco de la app: el mismo fondo ambiental y la misma caja a
    // viewport completo que el shell (`h-dvh`, fondo --zen-bg-ambient);
    // cada pantalla se monta dentro como en su vista real.
    (Story) => (
      <div className="fixed inset-0 flex flex-col overflow-hidden [background:var(--zen-bg-ambient)]">
        <Story />
      </div>
    ),
  ],
};

export default preview;
