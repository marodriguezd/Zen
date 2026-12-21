import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { esDict, withDemoProfile, withPendingSafetyProfile } from '../stories/support';
import PushUpModal from './PushUpModal';
import { Button } from './ui/button';

function PushUpModalDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex flex-1 items-center justify-center">
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        {esDict.pushUpTestTitle || 'Test de flexiones en apnea'}
      </Button>
      <PushUpModal isOpen={open} onClose={() => setOpen(false)} langDict={esDict} />
    </div>
  );
}

const meta = {
  title: 'Pantallas/Modales/Test de flexiones',
  component: PushUpModalDemo,
} satisfies Meta<typeof PushUpModalDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Primera vez: el aviso de seguridad del test está pendiente de aceptar. */
export const AvisoPendiente: Story = {
  decorators: [withPendingSafetyProfile],
};

/** Aviso aceptado: el test listo para empezar la retención. */
export const Listo: Story = {
  decorators: [withDemoProfile],
};
