import type { Meta, StoryObj } from '@storybook/react-vite';
import { esDict, withDemoProfile, withEmptyProfile } from '../stories/support';
import ProgressScreen from './ProgressScreen';

const meta = {
  title: 'Pantallas/Progreso',
  component: ProgressScreen,
  args: {
    langDict: esDict,
    currentLang: 'es',
  },
} satisfies Meta<typeof ProgressScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sin historial: estadísticas a cero e insignias bloqueadas. */
export const Vacio: Story = {
  args: { combinedStreak: 0 },
  decorators: [withEmptyProfile],
};

/** Con historial: racha de 3 días, sesiones registradas y 4 insignias desbloqueadas (perfil demo). */
export const ConDatos: Story = {
  args: { combinedStreak: 3 },
  decorators: [withDemoProfile],
};
