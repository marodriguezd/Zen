import type { Meta, StoryObj } from '@storybook/react-vite';
import { BreathingFrame, esDict, makeBreathingSession } from '../../stories/support';
import { BreathingExerciseScreen } from './BreathingExerciseScreen';

const meta = {
  title: 'Pantallas/Respiración/Ejercicio',
  component: BreathingExerciseScreen,
  args: {
    langDict: esDict,
    session: makeBreathingSession({ phase: 'breathing' }),
  },
  render: (args, { parameters }) => {
    const session = makeBreathingSession({
      phase: 'breathing',
      currentRound: 2,
      currentBreath: 12,
      breathSubPhase: 'inhale',
      isPlaying: true,
      isPaused: parameters.paused === true,
    });
    return (
      <BreathingFrame session={session}>
        <BreathingExerciseScreen {...args} session={session} />
      </BreathingFrame>
    );
  },
} satisfies Meta<typeof BreathingExerciseScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Ronda 2, respiración 12 de 30, en plena inhalación. */
export const EnCurso: Story = {};

/** La misma sesión pausada: el control muestra reanudar. */
export const EnPausa: Story = {
  parameters: { paused: true },
};
