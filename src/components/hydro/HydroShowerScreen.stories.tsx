import type { Meta, StoryObj } from '@storybook/react-vite';
import { esDict, HydroFrame, makeHydroSession } from '../../stories/support';
import { HydroShowerScreen } from './HydroShowerScreen';

const meta = {
  title: 'Pantallas/Frío/Ducha',
  component: HydroShowerScreen,
  args: {
    langDict: esDict,
    onExitRequest: () => {},
    session: makeHydroSession({ phase: 'hot' }),
  },
  render: (args, { parameters }) => {
    const cold = parameters.phase === 'cold';
    const session = makeHydroSession({
      phase: cold ? 'cold' : 'hot',
      currentRound: 1,
      timeLeft: cold ? 42 : 95,
      isPlaying: true,
    });
    return (
      <HydroFrame>
        <HydroShowerScreen {...args} session={session} />
      </HydroFrame>
    );
  },
} satisfies Meta<typeof HydroShowerScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Fase caliente de la ducha de contraste: quedan 01:35. */
export const FaseCaliente: Story = {};

/** Fase fría: quedan 00:42 de exposición al frío. */
export const FaseFria: Story = {
  parameters: { phase: 'cold' },
};
