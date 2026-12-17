import {
  Activity,
  Award,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Droplets,
  Flame,
  Info,
  Moon,
  Sun,
  Timer,
  Wind,
  ZoomIn,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { formatTimeSeconds, useZenStats } from '../hooks/useZenStats';
import { AboutModal } from './AboutModal';
import type { TabType } from './BottomNav';
import { PushUpModal } from './PushUpModal';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { ZoomModal } from './ZoomModal';

interface DashboardProps {
  onNavigate: (tab: TabType) => void;
  langDict: Record<string, string>;
  currentLang: string;
  onLanguageChange: (lang: string) => void;
  currentTheme: string;
  onThemeToggle: () => void;
  currentZoom: number;
  onZoomChange: (zoom: number) => void;
}

const LANGUAGES = [
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'zh', name: '简体中文', flag: '🇨🇳' },
];

const iconBtnClass =
  'flex size-[clamp(2rem,6vw,2.25rem)] min-h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-foreground/10 bg-foreground/5 p-[clamp(0.2rem,1vw,0.35rem)] text-foreground backdrop-blur-xl transition-all hover:bg-foreground/10 active:scale-92';

const streakBadgeClass =
  'h-6 shrink-0 border border-primary/30 bg-primary-container px-2.5 text-primary-container-foreground hover:bg-primary-container';

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  langDict,
  currentLang,
  onLanguageChange,
  currentTheme,
  onThemeToggle,
  currentZoom,
  onZoomChange,
}) => {
  const { stats } = useZenStats(langDict);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [isPushUpModalOpen, setIsPushUpModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);

  const activeLang = LANGUAGES.find((l) => l.code === currentLang) || LANGUAGES[0];

  const routineItems = [
    {
      tab: 'breathing' as TabType,
      icon: Wind,
      tone: 'bg-secondary-container text-secondary-container-foreground',
      label: 'Bubble Breathing',
      done: stats.isBreathingDoneToday,
      status: stats.isBreathingDoneToday
        ? langDict.breathingDone || 'Completado hoy'
        : langDict.breathingPending || 'Pendiente',
    },
    {
      tab: 'hydro' as TabType,
      icon: Droplets,
      tone: 'bg-primary-container text-primary-container-foreground',
      label: 'HydroCycle',
      done: stats.isHydroDoneToday,
      status: stats.isHydroDoneToday ? langDict.hydroDone || 'Completado hoy' : langDict.hydroPending || 'Pendiente',
    },
  ];

  const quickCards = [
    {
      icon: Wind,
      cardTone: 'border-secondary/35 bg-gradient-to-br from-secondary/20 to-secondary/5',
      iconTone: 'bg-secondary-container text-secondary-container-foreground',
      title: 'Bubble Breathing',
      desc: langDict.bubbleDesc || 'Ciclos de respiración profunda y apnea guiada.',
      action: langDict.startBreathingBtn || 'Abrir',
      actionTone: '',
      onOpen: () => onNavigate('breathing'),
    },
    {
      icon: Droplets,
      cardTone: 'border-primary/35 bg-gradient-to-br from-primary/20 to-primary/5',
      iconTone: 'bg-primary-container text-primary-container-foreground',
      title: 'HydroCycle',
      desc: langDict.hydroDesc || 'Duchas de contraste calor-frío y adaptación.',
      action: langDict.startHydroBtn || 'Abrir',
      actionTone: '',
      onOpen: () => onNavigate('hydro'),
    },
    {
      icon: Award,
      cardTone: 'border-tertiary/40 bg-gradient-to-br from-tertiary/15 to-tertiary/5',
      iconTone: 'bg-tertiary-container text-tertiary-container-foreground',
      title: langDict.challengeTitle || 'Reto de 20 Días',
      desc: langDict.challengeSubtitle || '4 semanas de adaptación progresiva al agua fría.',
      action: langDict.viewChallengeBtn || 'Ver Reto',
      actionTone: 'text-tertiary',
      onOpen: () => onNavigate('challenges'),
    },
    {
      icon: Flame,
      cardTone: 'border-tertiary/40 bg-gradient-to-br from-tertiary/15 to-tertiary/5',
      iconTone: 'bg-tertiary-container text-tertiary-container-foreground',
      title: langDict.pushUpTitle || 'Test de Flexiones',
      desc: langDict.pushUpDesc || 'Flexiones en apnea sin aire en los pulmones.',
      action: langDict.takeTestBtn || 'Hacer Test',
      actionTone: 'text-tertiary',
      onOpen: () => setIsPushUpModalOpen(true),
    },
  ];

  const metrics = [
    {
      icon: Activity,
      tone: 'bg-secondary-container text-secondary-container-foreground',
      value: stats.totalBreathingSessions,
      label: langDict.totalBreathingSessions || 'Sesiones respiración',
    },
    {
      icon: Timer,
      tone: 'bg-tertiary-container text-tertiary-container-foreground',
      value: formatTimeSeconds(stats.totalRetentionSeconds),
      label: langDict.totalRetentionTime || 'Total apnea',
    },
    {
      icon: Droplets,
      tone: 'bg-primary-container text-primary-container-foreground',
      value: stats.totalHydroSessions,
      label: langDict.totalHydroSessions || 'Sesiones de ducha',
    },
    {
      icon: Clock,
      tone: 'bg-secondary-container text-secondary-container-foreground',
      value: formatTimeSeconds(stats.totalColdSeconds),
      label: langDict.totalColdTime || 'Total en frío',
    },
  ];

  return (
    <div className="mx-auto flex h-full max-h-full min-h-0 w-full max-w-[480px] flex-1 flex-col overflow-x-hidden overflow-y-auto px-[clamp(0.45rem,2.5vw,1rem)] pt-3 pb-[clamp(1.5rem,4vh,2.5rem)] md:max-w-[1440px] md:px-[clamp(1.5rem,3vw,3rem)] md:py-6">
      <header className="mb-[1.15rem] flex w-full items-center justify-between gap-[clamp(0.25rem,1vw,0.5rem)] pt-[calc(0.6rem_+_env(safe-area-inset-top,0px))] pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)]">
        <div className="flex min-w-0 flex-1 items-center gap-[clamp(0.35rem,1.5vw,0.65rem)]">
          <div className="zen-hex-badge">
            <img src="/assets/zen-icon.svg" alt="Zen" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate bg-gradient-to-r from-secondary to-primary bg-clip-text text-[clamp(1.1rem,5vw,1.4rem)] leading-[1.1] font-bold tracking-[0.03em] text-transparent">
              {langDict.zenTitle || 'Zen'}
            </h1>
            <p className="mt-[0.15rem] truncate text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              {langDict.zenSubtitle || 'Hub de Bienestar y Vitalidad'}
            </p>
          </div>
        </div>

        <div className="relative z-50 flex shrink-0 items-center gap-[clamp(0.25rem,1vw,0.5rem)]">
          <button
            type="button"
            className={iconBtnClass}
            onClick={() => setIsZoomModalOpen(true)}
            title={langDict.zoomLabel || 'Escala / Zoom'}
          >
            <ZoomIn size={18} />
          </button>

          <button
            type="button"
            className={iconBtnClass}
            onClick={() => setIsAboutModalOpen(true)}
            title={langDict.aboutBtnTitle || 'Acerca de Zen'}
          >
            <Info size={18} />
          </button>

          <div className="relative flex shrink-0 items-center justify-center">
            <button
              type="button"
              className={iconBtnClass}
              onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
              title={langDict.langIndicator || 'Idioma'}
            >
              <span>{activeLang.flag}</span>
            </button>

            {isLangDropdownOpen && (
              <>
                {/* biome-ignore lint/a11y/noStaticElementInteractions: velo del desplegable — no es un control; el idioma se elige con los botones de la lista */}
                {/* biome-ignore lint/a11y/useKeyWithClickEvents: velo del desplegable — el cierre por teclado vive en el propio botón de idioma */}
                <div className="fixed inset-0 z-[999]" onClick={() => setIsLangDropdownOpen(false)} />
                <div className="absolute top-[calc(100%_+_8px)] right-0 z-[1000] min-w-[140px] max-w-[calc(100vw_-_32px)] overflow-hidden rounded-xl border border-border bg-popover/90 shadow-[0_12px_30px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
                  {LANGUAGES.map((lang) => (
                    <button
                      type="button"
                      key={lang.code}
                      className={`flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-[0.88rem] font-medium whitespace-nowrap transition-colors hover:bg-foreground/10 ${
                        currentLang === lang.code
                          ? 'bg-primary-container font-semibold text-primary-container-foreground'
                          : ''
                      }`}
                      onClick={() => {
                        onLanguageChange(lang.code);
                        setIsLangDropdownOpen(false);
                      }}
                    >
                      <span>{lang.flag}</span>
                      <span>{lang.name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            className={iconBtnClass}
            onClick={onThemeToggle}
            title={langDict.toggleThemeLabel || 'Cambiar tema'}
          >
            {currentTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      <div className="flex w-full flex-col md:grid md:grid-cols-[repeat(auto-fit,minmax(320px,1fr))] md:items-start md:gap-6">
        <div className="flex w-full flex-col">
          <div className="mb-[1.1rem] flex items-center justify-between gap-3 rounded-3xl border border-tertiary/30 bg-gradient-to-br from-tertiary/20 to-destructive/10 p-5 backdrop-blur-xl">
            <div className="flex min-w-0 items-center gap-3">
              <div className="shrink-0 animate-[flameBounce_2s_ease-in-out_infinite] text-[1.8rem] [will-change:transform]">
                🔥
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-[1.3rem] font-bold text-tertiary">
                  {stats.combinedStreak}{' '}
                  {stats.combinedStreak === 1 ? langDict.dayUnit || 'día' : langDict.daysUnit || 'días'}
                </h3>
                <p className="mt-[0.15rem] truncate text-[0.8rem] text-muted-foreground">
                  {langDict.combinedStreak || 'Racha Activa'}
                </p>
              </div>
            </div>
            <Badge className={streakBadgeClass}>
              {stats.habitsCompletedToday}/2 {langDict.habitsCompleted || 'completado'}
            </Badge>
          </div>

          <Card className="mb-[1.1rem] bg-card/80 backdrop-blur-xl [--card-spacing:--spacing(5)]">
            <CardContent>
              <h3 className="mb-3 flex items-center justify-between text-lg leading-[1.4] font-semibold tracking-[0.01em]">
                <span>{langDict.todayGoal || 'Rutina de Hoy'}</span>
                {stats.habitsCompletedToday === 2 && <Badge className={streakBadgeClass}>100%</Badge>}
              </h3>

              <div className="flex flex-col gap-2">
                {routineItems.map(({ tab, icon: Icon, tone, label, done, status }) => (
                  <button
                    type="button"
                    key={tab}
                    onClick={() => onNavigate(tab)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border border-foreground/10 bg-foreground/[0.04] px-3.5 py-3 text-left transition-all hover:-translate-y-px hover:border-foreground/15 hover:bg-foreground/[0.07] active:scale-[0.99]"
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-[0.7rem]">
                      <span className={`flex size-9 shrink-0 items-center justify-center rounded-[0.65rem] ${tone}`}>
                        <Icon size={20} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[0.9rem] font-semibold">{label}</span>
                        <span className="block text-[0.74rem] text-muted-foreground">{status}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      {done ? (
                        <CheckCircle2 size={22} className="text-primary" />
                      ) : (
                        <Circle size={22} className="text-muted-foreground" />
                      )}
                      <ChevronRight size={16} className="text-muted-foreground" />
                    </span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="mb-[1.15rem] grid grid-cols-2 gap-3">
            {quickCards.map(({ icon: Icon, cardTone, iconTone, title, desc, action, actionTone, onOpen }) => (
              <button
                type="button"
                key={title}
                onClick={onOpen}
                className={`flex min-h-[8.5rem] cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border p-3.5 text-left backdrop-blur-xl transition-transform active:scale-[0.98] ${cardTone}`}
              >
                <span className="mb-1.5 flex items-start justify-between">
                  <span
                    className={`flex size-[2.1rem] shrink-0 items-center justify-center rounded-[0.65rem] ${iconTone}`}
                  >
                    <Icon size={22} />
                  </span>
                  <ChevronRight size={18} className="text-muted-foreground" />
                </span>
                <span>
                  <span className="block text-[0.98rem] leading-[1.2] font-semibold">{title}</span>
                  <span className="mt-1 mb-2 line-clamp-3 block text-[0.74rem] leading-[1.35] text-muted-foreground">
                    {desc}
                  </span>
                </span>
                <span className={`mt-auto flex items-center gap-1 text-[0.78rem] font-semibold ${actionTone}`}>
                  <span>{action}</span>
                  <ChevronRight size={14} />
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex w-full flex-col">
          <div className="mb-[1.15rem] grid grid-cols-2 gap-3">
            {metrics.map(({ icon: Icon, tone, value, label }) => (
              <div
                key={label}
                className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-foreground/10 bg-card/70 px-3 py-3 backdrop-blur-xl"
              >
                <div className={`flex size-[2.3rem] shrink-0 items-center justify-center rounded-[0.65rem] ${tone}`}>
                  <Icon size={18} />
                </div>
                <div className="min-w-0 flex-1 overflow-hidden">
                  <h5 className="truncate text-[1.15rem] leading-[1.1] font-bold tabular-nums">{value}</h5>
                  <p className="mt-[0.2rem] line-clamp-2 text-[0.73rem] leading-[1.25] text-muted-foreground">
                    {label}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <Card className="bg-card/80 backdrop-blur-xl [--card-spacing:--spacing(5)]">
            <CardContent>
              <h3 className="mb-3 text-lg leading-[1.4] font-semibold tracking-[0.01em]">
                {langDict.recentActivityTitle || 'Actividad Reciente'}
              </h3>

              {stats.recentActivities.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-foreground/10 bg-foreground/[0.02] px-4 py-7 text-center">
                  <div className="flex size-10 items-center justify-center rounded-full bg-secondary-container/60 text-secondary opacity-80">
                    <Activity size={20} />
                  </div>
                  <p className="text-[0.82rem] text-muted-foreground opacity-85">
                    {langDict.noRecentActivity || 'No hay sesiones registradas todavía.'}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {stats.recentActivities.map((act) => (
                    <div
                      key={act.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-foreground/5 bg-foreground/[0.03] p-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div
                          className={`flex size-[2.3rem] shrink-0 items-center justify-center rounded-[0.65rem] ${
                            act.type === 'breathing'
                              ? 'bg-secondary-container text-secondary-container-foreground'
                              : 'bg-primary-container text-primary-container-foreground'
                          }`}
                        >
                          {act.type === 'breathing' ? <Wind size={16} /> : <Droplets size={16} />}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[0.88rem] font-medium">{act.title}</div>
                          <div className="mt-[0.1rem] text-[0.72rem] text-muted-foreground">
                            {new Date(act.date).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                          {act.sensations && act.sensations.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {act.sensations.map((s) => (
                                <span
                                  key={s}
                                  className={`rounded-lg border px-1.5 py-px text-[0.65rem] font-semibold ${
                                    act.type === 'breathing'
                                      ? 'border-secondary/25 bg-secondary/10 text-secondary'
                                      : 'border-primary/25 bg-primary/10 text-primary'
                                  }`}
                                >
                                  {langDict[`sensation_${s}`] || s}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-[0.82rem] font-semibold text-primary">{act.detail}</div>
                        <div className="text-[0.72rem] text-muted-foreground">{act.summary}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ZoomModal
        isOpen={isZoomModalOpen}
        currentZoom={currentZoom}
        onZoomChange={onZoomChange}
        onClose={() => setIsZoomModalOpen(false)}
        langDict={langDict}
      />

      <PushUpModal isOpen={isPushUpModalOpen} onClose={() => setIsPushUpModalOpen(false)} langDict={langDict} />

      <AboutModal isOpen={isAboutModalOpen} onClose={() => setIsAboutModalOpen(false)} langDict={langDict} />
    </div>
  );
};
