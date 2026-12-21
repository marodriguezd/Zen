import type { Meta, StoryObj } from '@storybook/react-vite';
import { BreathingFrame, esDict, makeBreathingSession } from '../../stories/support';
import { BreathingRetentionScreen } from './BreathingRetentionScreen';

const meta = {
  title: 'Pantallas/Respiración/Retención',
  component: BreathingRetentionScreen,
  args: {
    langDict: esDict,
    session: makeBreathingSession({ phase: 'retention' }),
  },
  render: (args, { parameters }) => {
    const session = makeBreathingSession({
      phase: 'retention',
      currentRound: 2,
      retentionTime: 75,
      isPlaying: true,
      isNewPb: parameters.newPb === true,
    });
    return (
      <BreathingFrame session={session}>
        <BreathingRetentionScreen {...args} session={session} />
      </BreathingFrame>
    );
  },
} satisfies Meta<typeof BreathingRetentionScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Apnea en curso: 1:15 de retención en la ronda 2. */
export const EnCurso: Story = {};

/** La retención acaba de superar la mejor marca personal. */
export const RecordPersonal: Story = {
  parameters: { newPb: true },
};
