import type { Meta, StoryObj } from '@storybook/react-vite';
import { BreathingFrame, esDict, makeBreathingSession } from '../../stories/support';
import { BreathingRecoveryScreen } from './BreathingRecoveryScreen';

const meta = {
  title: 'Pantallas/Respiración/Recuperación',
  component: BreathingRecoveryScreen,
  args: {
    langDict: esDict,
    session: makeBreathingSession({ phase: 'recovery' }),
  },
  render: (args) => {
    const session = makeBreathingSession({
      phase: 'recovery',
      currentRound: 2,
      recoverySubPhase: 'holding',
      recoveryDisplay: 12,
      recoveryProgress: 0.35,
      isPlaying: true,
    });
    return (
      <BreathingFrame session={session}>
        <BreathingRecoveryScreen {...args} session={session} />
      </BreathingFrame>
    );
  },
} satisfies Meta<typeof BreathingRecoveryScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Respiración de recuperación en la fase de retención corta (12 s restantes). */
export const EnCurso: Story = {};
