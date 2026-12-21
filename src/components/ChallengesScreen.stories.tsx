import type { Meta, StoryObj } from '@storybook/react-vite';
import { esDict, withDemoProfile, withEmptyProfile } from '../stories/support';
import ChallengesScreen from './ChallengesScreen';

const meta = {
  title: 'Pantallas/Desafíos',
  component: ChallengesScreen,
  args: {
    langDict: esDict,
  },
} satisfies Meta<typeof ChallengesScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** El reto de 20 días sin empezar: ningún día completado. */
export const SinEmpezar: Story = {
  decorators: [withEmptyProfile],
};

/** Reto en curso: los 6 primeros días completados (perfil demo). */
export const EnCurso: Story = {
  decorators: [withDemoProfile],
};
