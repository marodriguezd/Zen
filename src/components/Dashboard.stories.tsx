import type { Meta, StoryObj } from '@storybook/react-vite';
import { esDict, withDemoProfile, withEmptyProfile } from '../stories/support';
import { Dashboard } from './Dashboard';

const meta = {
  title: 'Pantallas/Hub',
  component: Dashboard,
  args: {
    onNavigate: () => {},
    langDict: esDict,
    currentLang: 'es',
    onLanguageChange: () => {},
    currentTheme: 'dark',
    onThemeToggle: () => {},
    currentZoom: 100,
    onZoomChange: () => {},
  },
} satisfies Meta<typeof Dashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Primer arranque: sin sesiones, sin racha, el reto intacto. */
export const Vacio: Story = {
  decorators: [withEmptyProfile],
};

/** Uso diario: racha de 3 días, sesiones recientes e insignias en curso (perfil demo). */
export const ConDatos: Story = {
  decorators: [withDemoProfile],
};
