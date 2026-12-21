import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  BreathingFrame,
  esDict,
  makeBreathingSession,
  withDemoProfile,
  withPendingSafetyProfile,
} from '../../stories/support';
import { BreathingConfigScreen } from './BreathingConfigScreen';

const session = makeBreathingSession({ phase: 'idle' });

const meta = {
  title: 'Pantallas/Respiración/Configuración',
  component: BreathingConfigScreen,
  args: {
    langDict: esDict,
    onStart: () => {},
    onShowStats: () => {},
  },
  decorators: [
    (Story) => (
      <BreathingFrame session={session}>
        <Story />
      </BreathingFrame>
    ),
  ],
} satisfies Meta<typeof BreathingConfigScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Primera vez: el aviso de seguridad está pendiente de aceptar y bloquea el inicio. */
export const AvisoPendiente: Story = {
  decorators: [withPendingSafetyProfile],
};

/** Uso habitual: aviso aceptado, configuración lista para empezar. */
export const AvisoAceptado: Story = {
  decorators: [withDemoProfile],
};
