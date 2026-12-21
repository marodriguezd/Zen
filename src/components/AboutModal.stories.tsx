import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { esDict } from '../stories/support';
import { AboutModal } from './AboutModal';
import { Button } from './ui/button';

function AboutModalDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex flex-1 items-center justify-center">
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        {esDict.aboutButtonLabel || 'Acerca de'}
      </Button>
      <AboutModal isOpen={open} onClose={() => setOpen(false)} langDict={esDict} />
    </div>
  );
}

const meta = {
  title: 'Pantallas/Modales/Acerca de',
  component: AboutModalDemo,
} satisfies Meta<typeof AboutModalDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** El panel «Acerca de · Licencias» abierto sobre el fondo de la app. */
export const Abierto: Story = {};
