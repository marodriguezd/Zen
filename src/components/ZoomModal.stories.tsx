import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { esDict } from '../stories/support';
import { Button } from './ui/button';
import { ZoomModal } from './ZoomModal';

function ZoomModalDemo() {
  const [open, setOpen] = useState(true);
  const [zoom, setZoom] = useState(125);
  return (
    <div className="flex flex-1 items-center justify-center">
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        {esDict.zoomLabel || 'Escala / Zoom'} · {zoom}%
      </Button>
      <ZoomModal
        isOpen={open}
        currentZoom={zoom}
        onZoomChange={setZoom}
        onClose={() => setOpen(false)}
        langDict={esDict}
      />
    </div>
  );
}

const meta = {
  title: 'Pantallas/Modales/Zoom',
  component: ZoomModalDemo,
} satisfies Meta<typeof ZoomModalDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** El ajuste de escala abierto al 125 %, con sus presets. */
export const Abierto: Story = {};
