import type { Meta, StoryObj } from '@storybook/react-vite';
import { BreathingFrame, esDict, makeBreathingSession, withDemoProfile, withEmptyProfile } from '../../stories/support';
import { BreathingStatsScreen } from './BreathingStatsScreen';

const session = makeBreathingSession({ phase: 'stats' });

const meta = {
  title: 'Pantallas/Respiración/Estadísticas',
  component: BreathingStatsScreen,
  args: {
    langDict: esDict,
    session,
  },
  decorators: [
    (Story) => (
      <BreathingFrame session={session}>
        <Story />
      </BreathingFrame>
    ),
  ],
} satisfies Meta<typeof BreathingStatsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sin sesiones registradas todavía. */
export const Vacio: Story = {
  decorators: [withEmptyProfile],
};

/** Tres sesiones recientes con su desglose de retenciones (perfil demo). */
export const ConDatos: Story = {
  decorators: [withDemoProfile],
};
