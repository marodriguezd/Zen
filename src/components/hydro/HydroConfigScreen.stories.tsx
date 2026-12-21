import type { Meta, StoryObj } from '@storybook/react-vite';
import { esDict, HydroFrame, withDemoProfile, withPendingSafetyProfile } from '../../stories/support';
import { HydroConfigScreen } from './HydroConfigScreen';

const meta = {
  title: 'Pantallas/Frío/Configuración',
  component: HydroConfigScreen,
  args: {
    langDict: esDict,
    onStart: () => {},
    onShowStats: () => {},
  },
  decorators: [
    (Story) => (
      <HydroFrame>
        <Story />
      </HydroFrame>
    ),
  ],
} satisfies Meta<typeof HydroConfigScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Primera vez: el aviso de seguridad está pendiente de aceptar y bloquea el inicio. */
export const AvisoPendiente: Story = {
  decorators: [withPendingSafetyProfile],
};

/** Uso habitual: aviso aceptado, preset estándar listo para empezar. */
export const AvisoAceptado: Story = {
  decorators: [withDemoProfile],
};
