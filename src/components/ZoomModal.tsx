import { Minus, Plus, RotateCcw, ZoomIn } from 'lucide-react';
import type React from 'react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { Slider } from './ui/slider';

interface ZoomModalProps {
  isOpen: boolean;
  currentZoom: number;
  onZoomChange: (zoom: number) => void;
  onClose: () => void;
  langDict: Record<string, string>;
}

const PRESETS = [100, 125, 150, 175, 200];

export const ZoomModal: React.FC<ZoomModalProps> = ({ isOpen, currentZoom, onZoomChange, onClose, langDict }) => {
  const handleDecrement = () => {
    const next = Math.max(80, currentZoom - 10);
    onZoomChange(next);
  };

  const handleIncrement = () => {
    const next = Math.min(220, currentZoom + 10);
    onZoomChange(next);
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent showCloseButton={false} className="rounded-3xl glass-overlay p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl corner-squircle bg-primary-container text-primary-container-foreground">
            <ZoomIn size={22} />
          </div>
          <div>
            <DialogTitle className="font-heading text-xl font-semibold">
              {langDict.zoomLabel || 'Escala / Zoom'}
            </DialogTitle>
            <DialogDescription className="mt-1 text-[0.8rem]">
              {langDict.zoomDesc || 'Ajusta el tamaño visual de la aplicación.'}
            </DialogDescription>
          </div>
        </div>

        <div className="rounded-2xl corner-squircle border border-border bg-muted/50 px-4 py-3 text-center">
          <span className="font-heading text-4xl font-bold tracking-tight text-primary">{currentZoom}%</span>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="shrink-0"
            onClick={handleDecrement}
            disabled={currentZoom <= 80}
            aria-label="Disminuir zoom"
          >
            <Minus size={20} />
          </Button>

          <Slider
            value={[currentZoom]}
            onValueChange={([next]) => onZoomChange(next)}
            min={80}
            max={220}
            step={5}
            className="slider-deep flex-1"
          />

          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="shrink-0"
            onClick={handleIncrement}
            disabled={currentZoom >= 220}
            aria-label="Aumentar zoom"
          >
            <Plus size={20} />
          </Button>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {PRESETS.map((preset) => {
            const isActive = currentZoom === preset;
            return (
              <Button
                type="button"
                key={preset}
                size="sm"
                variant={isActive ? 'default' : 'outline'}
                className={
                  isActive
                    ? 'bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]'
                    : preset === 150
                      ? 'border-tertiary/50 bg-tertiary/10'
                      : undefined
                }
                onClick={() => onZoomChange(preset)}
              >
                {preset}%
                {preset === 150 && (
                  <span className={isActive ? 'text-[var(--zen-verdigris-on)]' : 'text-tertiary'}>★</span>
                )}
              </Button>
            );
          })}
        </div>

        <div className="mt-1 flex gap-3">
          <Button type="button" variant="outline" size="lg" className="flex-1" onClick={() => onZoomChange(100)}>
            <RotateCcw size={16} />
            <span>{langDict.zoomReset || '100%'}</span>
          </Button>
          <Button
            type="button"
            size="lg"
            className="flex-1 bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
            onClick={onClose}
          >
            {langDict.zoomClose || 'Listo'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
