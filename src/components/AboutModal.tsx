import { Flame, Heart, ShieldAlert, ShieldCheck, Snowflake, Trophy, Wind } from 'lucide-react';
import type React from 'react';
import { APP_VERSION } from '../version';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  langDict: Record<string, string>;
}

const PILLARS = [
  {
    Icon: Wind,
    color: 'text-secondary',
    titleKey: 'aboutPillar1Title',
    titleFallback: 'Bubble Breathing',
    descKey: 'aboutPillar1Desc',
    descFallback: 'Respiración profunda rítmica, apnea de retención y recuperación con geometría sagrada hexagonal.',
  },
  {
    Icon: Snowflake,
    color: 'text-primary',
    titleKey: 'aboutPillar2Title',
    titleFallback: 'HydroCycle',
    descKey: 'aboutPillar2Desc',
    descFallback: 'Terapia de contraste y adaptación al frío con avisos de audio 432Hz y respuesta háptica táctil.',
  },
  {
    Icon: Flame,
    color: 'text-tertiary',
    titleKey: 'aboutPillar3Title',
    titleFallback: 'Reto de 20 Días',
    descKey: 'aboutPillar3Desc',
    descFallback: '4 semanas de adaptación progresiva a duchas frías de 15s a 60s con registro diario.',
  },
  {
    Icon: Trophy,
    color: 'text-primary',
    titleKey: 'aboutPillar4Title',
    titleFallback: 'Progreso & Flexiones',
    descKey: 'aboutPillar4Desc',
    descFallback: 'Test de flexiones en apnea, mapa de calor de 28 días y 10 insignias hexagonales coleccionables.',
  },
];

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose, langDict }) => (
  <Dialog
    open={isOpen}
    onOpenChange={(open) => {
      if (!open) onClose();
    }}
  >
    <DialogContent
      showCloseButton={false}
      className="flex max-h-[85vh] flex-col rounded-3xl glass-overlay p-6 sm:max-w-[440px]"
    >
      <div className="flex items-center gap-3.5">
        <div className="zen-hex-badge" style={{ width: '46px', height: '46px' }}>
          <img src="/assets/zen-icon.svg" alt="Zen" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <DialogTitle className="font-heading text-xl font-bold">{langDict.zenTitle || 'Zen'}</DialogTitle>
            <Badge
              variant="secondary"
              className="rounded-[0.5rem] corner-squircle border-[var(--zen-hub-streak-border)] bg-[var(--zen-hub-streak-bg)] font-mono text-[0.625rem] font-bold text-[var(--zen-hub-streak-fg)]"
            >
              v{APP_VERSION}
            </Badge>
          </div>
          <DialogDescription className="mt-0.5 text-[0.82rem]">
            {langDict.zenSubtitle || 'Hub de Bienestar y Vitalidad'}
          </DialogDescription>
        </div>
      </div>

      <div className="flex flex-col gap-4 overflow-y-auto pr-1 text-[0.86rem] leading-normal">
        <div className="rounded-xl border border-border bg-muted/50 p-3.5">
          <p>
            {langDict.aboutDesc ||
              'Zen es una plataforma libre y open source diseñada para la maestría de la respiración consciente y la exposición progresiva al agua fría inspirada en el Método Wim Hof. Todo funciona 100% offline en tu dispositivo con privacidad total.'}
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          {PILLARS.map(({ Icon, color, titleKey, titleFallback, descKey, descFallback }) => (
            <div key={titleKey} className="flex items-start gap-2.5">
              <Icon size={18} className={`mt-0.5 shrink-0 ${color}`} />
              <div>
                <strong>{langDict[titleKey] || titleFallback}:</strong>{' '}
                <span className="text-muted-foreground">{langDict[descKey] || descFallback}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2.5 rounded-[0.7rem] corner-squircle border border-[color-mix(in_srgb,var(--zen-mint)_34%,transparent)] bg-[var(--zen-phase-rec-bg)] p-3 text-[0.8rem] text-[var(--zen-phase-rec-fg)]">
          <ShieldCheck size={20} className="shrink-0 text-[var(--zen-mint)]" />
          <span>
            {langDict.aboutOfflineLabel || '100% Offline-first. Sin telemetría, sin cuentas requeridas y sin anuncios.'}
          </span>
        </div>

        <div className="rounded-[0.7rem] corner-squircle border safety-amber p-3.5">
          <div className="mb-1.5 flex items-center gap-2">
            <ShieldAlert size={17} className="shrink-0" />
            <strong className="text-[0.84rem]">{langDict.safetyWarningTitle || 'Aviso de salud y seguridad'}</strong>
          </div>
          <p className="text-[0.78rem] leading-normal">
            {langDict.safetyWarningFull ||
              'Las técnicas de hiperventilación, apnea y exposición al agua fría generan efectos fisiológicos intensos. Nunca practiques retención de aire dentro del agua, conduciendo, de pie o manejando maquinaria. Consulta a un médico antes de comenzar si padeces afecciones cardiovasculares, epilepsia o estás en período de embarazo. Estas técnicas no constituyen tratamiento médico.'}
          </p>
        </div>

        <div className="mt-1 text-center text-[0.74rem] text-muted-foreground">
          <p className="mb-1.5">{langDict.aboutLicenseLabel || 'Licencia GPL-3.0 • Código Abierto'}</p>
          <p className="mb-1.5 flex items-center justify-center gap-1">
            {langDict.aboutCreatedWith || 'Creado con'}{' '}
            <Heart size={13} className="fill-destructive text-destructive" />{' '}
            {langDict.aboutForCommunity || 'para la comunidad de biohacking y respiración consciente.'}
          </p>
          <p className="text-[0.68rem] leading-snug opacity-75">
            {langDict.aboutIndependentLabel ||
              'Proyecto independiente sin afiliación con Innerfire B.V. ni Wim Hof. Práctica bajo tu propia responsabilidad.'}
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="button"
          size="lg"
          className="w-full bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
          onClick={onClose}
        >
          {langDict.zoomClose || 'Listo'}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
);
