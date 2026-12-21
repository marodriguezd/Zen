import type { Meta, StoryObj } from '@storybook/react-vite';
import { BreathingFrame, esDict, makeBreathingSession, withDemoProfile } from '../../stories/support';
import { BreathingResultsScreen } from './BreathingResultsScreen';

const meta = {
  title: 'Pantallas/Respiración/Resultados',
  component: BreathingResultsScreen,
  args: {
    langDict: esDict,
    session: makeBreathingSession({ phase: 'finished' }),
  },
  render: (args) => {
    const session = makeBreathingSession({
      phase: 'finished',
      currentRound: 3,
      roundResults: [
        { round: 1, retentionTime: 95 },
        { round: 2, retentionTime: 110 },
        { round: 3, retentionTime: 132 },
      ],
      sessionDuration: 754,
      savedSessionId: 'demo-breathing-1',
    });
    return (
      <BreathingFrame session={session}>
        <BreathingResultsScreen {...args} session={session} />
      </BreathingFrame>
    );
  },
  decorators: [withDemoProfile],
} satisfies Meta<typeof BreathingResultsScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Sesión completada y guardada: 3 rondas con sus retenciones y el registro de sensaciones. */
export const SesionCompletada: Story = {};
