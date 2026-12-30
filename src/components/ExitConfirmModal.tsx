import type React from 'react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';

interface ExitConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  langDict: Record<string, string>;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({ isOpen, onConfirm, onCancel, langDict }) => (
  <Dialog
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) onCancel();
    }}
  >
    <DialogContent showCloseButton={false} className="rounded-3xl glass-overlay p-6 text-center">
      <DialogTitle className="font-heading text-xl font-semibold">
        {langDict.confirmExitTitle || '¿Salir de la sesión?'}
      </DialogTitle>
      <DialogDescription>
        {langDict.confirmExitMsg || 'Tienes un ejercicio en curso. Si sales ahora, se cancelará el progreso actual.'}
      </DialogDescription>
      <div className="flex gap-3">
        <Button
          type="button"
          size="lg"
          className="flex-1 bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
          onClick={onCancel}
        >
          {langDict.cancelBtn || 'Continuar'}
        </Button>
        <Button
          type="button"
          size="lg"
          className="flex-1 hover:brightness-110"
          style={{
            backgroundColor: 'var(--zen-error-bg)',
            color: 'var(--zen-error-fg)',
            borderColor: 'color-mix(in srgb, var(--zen-error) 34%, transparent)',
          }}
          onClick={onConfirm}
        >
          {langDict.confirmExitBtn || 'Salir al Hub'}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
);
