import type { Meta, StoryObj } from '@storybook/react-vite';
import { esDict, HydroFrame, makeHydroSession, withDemoProfile, withEmptyProfile } from '../../stories/support';
import { HydroStatsScreen } from './HydroStatsScreen';

const session = makeHydroSession({ phase: 'stats' });

const meta = {
  title: 'Pantallas/Frío/Estadísticas',
  component: HydroStatsScreen,
  args: {
    langDict: esDict,
    session,
  },
  decorators: [
    (Story) => (
      <HydroFrame>
        <Story />
      </HydroFrame>
    ),
  ],
} satisfies Meta<typeof HydroStatsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sin exposiciones al frío registradas todavía. */
export const Vacio: Story = {
  decorators: [withEmptyProfile],
};

/** Tres exposiciones recientes con tiempos y temperatura (perfil demo). */
export const ConDatos: Story = {
  decorators: [withDemoProfile],
};
