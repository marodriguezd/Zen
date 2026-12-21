import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { esDict } from '../stories/support';
import { ExitConfirmModal } from './ExitConfirmModal';
import { Button } from './ui/button';

function ExitConfirmModalDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex flex-1 items-center justify-center">
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        {esDict.confirmExitTitle || '¿Salir de la sesión?'}
      </Button>
      <ExitConfirmModal
        isOpen={open}
        onConfirm={() => setOpen(false)}
        onCancel={() => setOpen(false)}
        langDict={esDict}
      />
    </div>
  );
}

const meta = {
  title: 'Pantallas/Modales/Confirmar salida',
  component: ExitConfirmModalDemo,
} satisfies Meta<typeof ExitConfirmModalDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** La confirmación de salida que protege las sesiones en curso. */
export const Abierto: Story = {};
