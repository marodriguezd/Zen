import type { Meta, StoryObj } from '@storybook/react-vite';
import { esDict, HydroFrame, makeHydroSession, withDemoProfile } from '../../stories/support';
import { HydroResultsScreen } from './HydroResultsScreen';

const meta = {
  title: 'Pantallas/Frío/Resultados',
  component: HydroResultsScreen,
  args: {
    langDict: esDict,
    session: makeHydroSession({ phase: 'finished' }),
  },
  render: (args) => {
    const session = makeHydroSession({
      phase: 'finished',
      currentRound: 1,
      roundResults: [{ round: 1, hotDuration: 120, coldDuration: 60 }],
      savedSessionId: 'demo-cold-2',
    });
    return (
      <HydroFrame>
        <HydroResultsScreen {...args} session={session} />
      </HydroFrame>
    );
  },
  decorators: [withDemoProfile],
} satisfies Meta<typeof HydroResultsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Ducha de contraste completada y guardada: 2:00 caliente + 1:00 fría. */
export const SesionCompletada: Story = {};
