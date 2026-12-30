import {
  Activity,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Droplets,
  Flame,
  Info,
  type LucideIcon,
  Moon,
  Sun,
  Timer,
  Wind,
  ZoomIn,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { useZenStats } from '../hooks/useZenStats';
import { AboutModal } from './AboutModal';
import type { TabType } from './BottomNav';
import { type BreathingConfig, loadBreathingConfig } from './breathing/config';
import { HexagonEmblem } from './HexagonEmblem';
import { PushUpModal } from './PushUpModal';
import { TimeFigure } from './TimeFigure';
import { Card, CardContent } from './ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group';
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
  'flex size-[clamp(2rem,6vw,2.25rem)] min-h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl corner-squircle border border-foreground/10 glass-subtle p-[clamp(0.2rem,1vw,0.35rem)] text-foreground transition-all hover:bg-foreground/10 active:scale-92';

type HubFilter = 'today' | 'cold' | 'challenges' | 'tests';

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
  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [isPushUpModalOpen, setIsPushUpModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [hubFilter, setHubFilter] = useState<HubFilter>('today');
  const [breathingConfig, setBreathingConfig] = useState<BreathingConfig>(loadBreathingConfig);

  // The hero subtitle summarizes the live breathing config; refresh it on
  // the same sync events the stats hook listens to, so returning from the
  // breathing tab never shows a stale summary.
  useEffect(() => {
    const reload = () => setBreathingConfig(loadBreathingConfig());
    window.addEventListener('storage', reload);
    window.addEventListener('zen-sync', reload);
    window.addEventListener('zen-store-update', reload);
    window.addEventListener('subapp-sync', reload);
    return () => {
      window.removeEventListener('storage', reload);
      window.removeEventListener('zen-sync', reload);
      window.removeEventListener('zen-store-update', reload);
      window.removeEventListener('subapp-sync', reload);
    };
  }, []);

  const activeLang = LANGUAGES.find((l) => l.code === currentLang) || LANGUAGES[0];
  // Dates print in the app's active language, never the system locale
  // (the same pattern ProgressScreen follows; audit A9).
  const activeLocale = currentLang || 'es';

  const heroRetention =
    breathingConfig.targetRetentionSec > 0
      ? `${breathingConfig.targetRetentionSec}s`
      : langDict.phaseRetention || 'Apnea';

  // The hero emblem's ring is the daily goal the header chip already
  // counts (habitsCompletedToday of 2: breathing + cold), expressed as
  // a percent — the same datum, no second source (Neon parity pass,
  // P9; the mapping the pass board fixed for the hub hex-slot).
  const heroGoalPercent = Math.min(100, Math.max(0, Math.round((stats.habitsCompletedToday / 2) * 100)));

  const chips: { id: HubFilter; label: string }[] = [
    { id: 'today', label: langDict.chipToday || 'Hoy' },
    { id: 'cold', label: langDict.tabHydro || 'Frío' },
    { id: 'challenges', label: langDict.tabChallenges || 'Desafíos' },
    { id: 'tests', label: langDict.chipTests || 'Tests' },
  ];

  const quickCards: {
    icon: LucideIcon;
    cardTone: string;
    cardStyle?: React.CSSProperties;
    iconTone: string;
    iconStyle?: React.CSSProperties;
    title: string;
    desc: string;
    action: string;
    actionTone: string;
    onOpen: () => void;
    filters: HubFilter[];
  }[] = [
    {
      icon: Droplets,
      // Cold tonal seat (Neon preview): HydroCycle is the second daily
      // ritual and dresses in the cold phase palette, not the primary.
      // The card seat itself rides a per-theme token: the opaque
      // monolith #1A1B23 in the dark theme (the preview's own
      // «Monolito Opaco» note, re-audit D10), pure white in Mineral
      // (audit A3); the cold survives in the icon box and the border.
      cardTone: '',
      cardStyle: {
        borderColor: 'color-mix(in srgb, var(--zen-phase-cold-line) 45%, transparent)',
        background: 'var(--zen-hub-hydro-card-bg)',
      },
      iconTone: '',
      iconStyle: { background: 'var(--zen-phase-cold-bg)', color: 'var(--zen-phase-cold-fg)' },
      title: 'HydroCycle',
      desc: stats.isHydroDoneToday ? langDict.hydroDone || 'Completado hoy' : langDict.hydroPending || 'Pendiente',
      action: langDict.startHydroBtn || 'Abrir',
      actionTone: '',
      onOpen: () => onNavigate('hydro'),
      filters: ['today', 'cold'] as HubFilter[],
    },
    {
      icon: Award,
      cardTone: '',
      cardStyle: { background: 'var(--zen-hub-warm-card-bg)', borderColor: 'var(--zen-hub-warm-card-border)' },
      iconTone: 'bg-tertiary-container text-tertiary-container-foreground',
      title: langDict.challengeTitle || 'Reto de 20 Días',
      desc: langDict.challengeSubtitle || '4 semanas de adaptación progresiva al agua fría.',
      action: langDict.viewChallengeBtn || 'Ver Reto',
      actionTone: 'text-tertiary',
      onOpen: () => onNavigate('challenges'),
      filters: ['today', 'cold', 'challenges'] as HubFilter[],
    },
    {
      icon: Flame,
      cardTone: '',
      cardStyle: { background: 'var(--zen-hub-warm-card-bg)', borderColor: 'var(--zen-hub-warm-card-border)' },
      iconTone: 'bg-tertiary-container text-tertiary-container-foreground',
      title: langDict.pushUpTitle || 'Test de Flexiones',
      desc: langDict.pushUpDesc || 'Flexiones en apnea sin aire en los pulmones.',
      action: langDict.takeTestBtn || 'Hacer Test',
      actionTone: 'text-tertiary',
      onOpen: () => setIsPushUpModalOpen(true),
      filters: ['today', 'challenges', 'tests'] as HubFilter[],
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
      value: <TimeFigure seconds={stats.totalRetentionSeconds} />,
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
      value: <TimeFigure seconds={stats.totalColdSeconds} />,
      label: langDict.totalColdTime || 'Total en frío',
    },
  ];

  return (
    <div className="mx-auto flex h-full max-h-full min-h-0 w-full max-w-xl flex-1 flex-col overflow-x-hidden overflow-y-auto px-2.5 pt-3 pb-[clamp(1.5rem,4vh,2.5rem)] md:max-w-[1440px] md:px-[clamp(1.5rem,3vw,3rem)] md:py-6">
      {/* Hub header (Neon parity, re-audit 2 N2 + N5): seat #3 of the
          house glass — the header pins at the top of the hub scroller
          wearing glass-header, and bleeds to the scroller's edges
          exactly as the preview's sticky wrap bleeds to the phone
          frame, so the frosted bar spans the full width while its
          content keeps the column's measure. The sticky top is ONLY
          the safe-area inset: the scroller's own padding already
          supplies the base inset, and a sticky offset adds on top of
          it (measured on the built app: padding 24px + top 24px
          rested the bar at 48px), so base + inset compose exactly
          once and the bar pins where it rests. Composition per the
          preview frames: on mobile the subtitle keeps its own
          full-width row (escoba D4); on desktop it rides inline
          beside the wordmark (preview 20). The identity is not
          duplicated: the hex mark shows only below md (the rail
          carries it on desktop), and the theme button shows only
          below md (the rail's footer carries it on desktop) — one
          mark and one toggle per viewport. */}
      <header className="glass-header sticky top-[var(--safe-area-inset-top,env(safe-area-inset-top,0px))] z-40 -mx-2.5 mb-[1.15rem] flex w-full flex-col rounded-[1rem] corner-squircle border border-foreground/10 px-3 py-2.5 md:-mx-[clamp(1.5rem,3vw,3rem)] md:rounded-[1.125rem] md:px-4">
        {/* Scroll bleed (preview 01/01·L): the preview's sticky wrap
            carries a gradient fringe — amber → verdigris → glacier —
            peeking behind the pinned header; the .hub-scroll-bleed
            layer in hub.css carries the mock's exact gradient and
            measure, seated behind this bar's content. Decorative
            only. The desktop radius steps up to the preview 20
            header's data-glass 18 (mobile keeps its 16). */}
        <div aria-hidden="true" className="hub-scroll-bleed" />
        <div className="flex w-full flex-wrap items-center gap-x-[clamp(0.35rem,1.5vw,0.65rem)] gap-y-[0.3rem]">
          <div className="order-1 flex min-w-0 items-center gap-[clamp(0.35rem,1.5vw,0.65rem)]">
            <div className="md:hidden">
              <div className="zen-hex-badge">
                <img src="/assets/zen-icon.svg" alt="Zen" />
              </div>
            </div>
            <h1 className="truncate font-heading text-[clamp(1.1rem,5vw,1.4rem)] leading-[1.1] font-bold tracking-[0.03em] text-foreground md:text-[1.5rem]">
              {langDict.zenTitle || 'Zen'}
            </h1>
          </div>

          {/* El subtítulo: en móvil va en su propia fila a todo ancho
              (escoba D4, veredicto de Miguel 25 dic 2026): compartiendo
              fila con la píldora de racha y los cuatro botones se
              elipsaba («HUB DE BIENESTA…»); a fila completa cabe entero
              en los seis idiomas. En escritorio la preview 20 lo dibuja
              en línea junto al wordmark, y ahí sí cabe: order/w-full lo
              colocan en cada viewport sin duplicar el elemento. */}
          <p className="order-3 w-full text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase md:order-2 md:w-auto">
            {langDict.zenSubtitle || 'Hub de Bienestar y Vitalidad'}
          </p>

          <div className="relative z-50 order-2 ml-auto flex shrink-0 items-center gap-[clamp(0.25rem,1vw,0.5rem)] md:order-3">
            {/* Streak pill (preview screen 01): a squircle on the
                verdigris seat the --zen-hub-streak-* tokens carry per
                theme — deep #1D2C26 with the fraction in mint in the
                dark theme, soft #D7ECDF in Mineral — not the grey
                glass capsule it wore before (re-audit D10). */}
            <div className="flex shrink-0 items-center gap-1.5 rounded-[0.7rem] corner-squircle border border-[var(--zen-hub-streak-border)] bg-[var(--zen-hub-streak-bg)] py-1.5 pr-3 pl-2.5 text-[var(--zen-hub-streak-fg)]">
              <span className="animate-[flameBounce_2s_ease-in-out_infinite] text-[1rem] [will-change:transform]">
                🔥
              </span>
              <span className="text-[0.85rem] font-bold whitespace-nowrap">
                {stats.combinedStreak}{' '}
                {stats.combinedStreak === 1 ? langDict.dayUnit || 'día' : langDict.daysUnit || 'días'}
              </span>
              <span className="hidden text-[0.72rem] font-medium whitespace-nowrap min-[420px]:inline">
                <span className="font-bold text-[var(--zen-hub-streak-accent)]">{stats.habitsCompletedToday}/2</span>{' '}
                {langDict.habitsCompleted || 'completado'}
              </span>
            </div>

            <button
              type="button"
              className={iconBtnClass}
              onClick={() => setIsZoomModalOpen(true)}
              title={langDict.zoomLabel || 'Escala / Zoom'}
              aria-label={langDict.zoomLabel || 'Escala / Zoom'}
            >
              <ZoomIn size={18} />
            </button>

            <button
              type="button"
              className={iconBtnClass}
              onClick={() => setIsAboutModalOpen(true)}
              title={langDict.aboutBtnTitle || 'Acerca de Zen'}
              aria-label={langDict.aboutBtnTitle || 'Acerca de Zen'}
            >
              <Info size={18} />
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className={iconBtnClass} title={langDict.langIndicator || 'Idioma'}>
                  <span>{activeLang.flag}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="min-w-[140px] max-w-[calc(100vw_-_32px)] rounded-xl bg-popover/90 shadow-xl backdrop-blur-2xl"
              >
                {LANGUAGES.map((lang) => (
                  <DropdownMenuItem
                    key={lang.code}
                    className={`cursor-pointer gap-2.5 px-3.5 py-2.5 text-[0.88rem] font-medium whitespace-nowrap transition-colors hover:bg-foreground/10 focus:bg-foreground/10 ${
                      currentLang === lang.code
                        ? 'bg-primary-container font-semibold text-primary-container-foreground focus:bg-primary-container focus:text-primary-container-foreground'
                        : ''
                    }`}
                    onSelect={() => onLanguageChange(lang.code)}
                  >
                    <span>{lang.flag}</span>
                    <span>{lang.name}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              className={`${iconBtnClass} md:hidden`}
              onClick={onThemeToggle}
              title={langDict.toggleThemeLabel || 'Cambiar tema'}
            >
              {currentTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Hero (Neon parity pass, P9): seat #4 of the house glass. The
          ambient halo bleeds behind the card (hero-halo layer, inset
          as the preview frames draw it) and the card itself wears
          glass-hero — the Verdigrís gradient wash with the specular
          top hairline — instead of the flat glass-elevated fill. The
          hexagon is the static HexagonEmblem of the preview's
          hex-slot (92px on the phone frame, 126px on the desktop
          frame): today's configured breaths as the figure, «resp.»
          as the sub, and the daily-goal percent as the ring. The
          live breathing visual stays in the session screens, where
          it belongs. In Mineral the glass-hero token seats the
          surface on pure white and the hairline steps out. */}
      {/* Desktop composition (preview screen 20, re-audit 2 N5): a
          two-column table — hero, filter chips and the quick grid in
          the left column (1.48fr), Recent Activity in the right
          column (1fr) stretched to the table's full height. On mobile
          the same children stack in the same order. When a filter
          hides Recent Activity, the left column spans both. */}
      <div className="flex w-full flex-col md:grid md:grid-cols-[1.48fr_1fr] md:gap-[18px]">
        <div className={`flex min-w-0 flex-col ${hubFilter === 'today' ? '' : 'md:col-span-2'}`}>
          <div className="relative mb-[1.1rem] w-full">
            <div
              aria-hidden="true"
              className="hero-halo pointer-events-none absolute inset-x-[18px] inset-y-2 rounded-[20px]"
            />
            <section className="relative flex w-full items-center gap-[clamp(0.75rem,3vw,1.5rem)] rounded-[2rem] border border-foreground/10 glass-hero p-[clamp(1rem,4vw,1.75rem)] shadow-[inset_0_1px_0_var(--zen-glass-hero-hairline)]">
              <div className="shrink-0">
                <div className="md:hidden">
                  <HexagonEmblem
                    size={92}
                    phase="breath"
                    progress={heroGoalPercent}
                    value={String(breathingConfig.breaths)}
                    sub={langDict.hexSubBreaths || 'resp.'}
                  />
                </div>
                <div className="hidden md:block">
                  <HexagonEmblem
                    size={126}
                    phase="breath"
                    progress={heroGoalPercent}
                    value={String(breathingConfig.breaths)}
                    sub={langDict.hexSubBreaths || 'resp.'}
                  />
                </div>
              </div>
              <div className="flex min-w-0 flex-1 flex-col items-start">
                <p className="text-[0.72rem] font-bold tracking-[0.18em] text-[var(--zen-amber)] uppercase">
                  {langDict.todayBreathingLabel || 'Respiración de hoy'}
                </p>
                <h2 className="mt-1.5 font-heading text-[clamp(1.5rem,6.5vw,2.1rem)] leading-[1.08] font-bold">
                  Bubble Breathing
                </h2>
                <p className="mt-2 text-[0.85rem] text-muted-foreground">
                  {breathingConfig.breaths} {langDict.breathsUnit || 'respiraciones'} · {heroRetention}
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-[0.78rem] font-medium">
                  {stats.isBreathingDoneToday ? (
                    <>
                      <CheckCircle2 size={15} className="shrink-0 text-primary" />
                      <span>{langDict.breathingDone || 'Respiración completada hoy'}</span>
                    </>
                  ) : (
                    <>
                      <Circle size={15} className="shrink-0 text-muted-foreground" />
                      <span className="text-muted-foreground">{langDict.breathingPending || 'Sesión pendiente'}</span>
                    </>
                  )}
                </p>
                {/* The protagonist and the active filter chip wear the deep
                    Verdigrís pair from the canonical tokens, not
                    primary-container: that container is the deep pair in the
                    dark theme but the soft pastel seat in Mineral, where the
                    preview keeps both of these deep (audit A3). */}
                <button
                  type="button"
                  onClick={() => onNavigate('breathing')}
                  className="mt-4 flex h-12 cursor-pointer items-center gap-2 rounded-[1.15rem] corner-squircle bg-[var(--zen-verdigris-deep)] px-6 text-base font-bold text-[var(--zen-verdigris-on)] shadow-[0_8px_24px_rgba(34,68,52,0.45)] transition-all hover:bg-[var(--zen-verdigris-hover)] active:scale-[0.97]"
                >
                  <span>{langDict.heroStartBtn || 'Empezar'}</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </section>
          </div>

          <ToggleGroup
            type="single"
            spacing={2}
            value={hubFilter}
            onValueChange={(v) => {
              if (v) setHubFilter(v as HubFilter);
            }}
            aria-label={langDict.quickStartTitle || 'Acceso Rápido'}
            className="mb-[1.1rem] flex flex-wrap items-center gap-2"
          >
            {chips.map(({ id, label }) => (
              <ToggleGroupItem
                key={id}
                value={id}
                className="h-auto cursor-pointer rounded-[0.8rem] corner-squircle border px-3 py-2 text-sm font-semibold transition-all active:scale-[0.97] data-[state=off]:border-foreground/15 data-[state=off]:bg-foreground/[0.03] data-[state=off]:text-muted-foreground data-[state=off]:hover:bg-foreground/[0.07] data-[state=off]:hover:text-foreground data-[state=on]:border-[var(--zen-hub-chip-on-bg)] data-[state=on]:bg-[var(--zen-hub-chip-on-bg)] data-[state=on]:text-[var(--zen-hub-chip-on-fg)] data-[state=on]:hover:bg-[var(--zen-hub-chip-on-bg)]"
              >
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <div className="grid w-full grid-cols-2 items-stretch gap-3">
            {quickCards
              .filter((card) => card.filters.includes(hubFilter))
              .map(
                ({ icon: Icon, cardTone, cardStyle, iconTone, iconStyle, title, desc, action, actionTone, onOpen }) => (
                  <button
                    type="button"
                    key={title}
                    onClick={onOpen}
                    style={cardStyle}
                    className={`flex min-h-[8.5rem] cursor-pointer flex-col justify-between overflow-hidden rounded-4xl corner-squircle border p-3.5 text-left backdrop-blur-xl transition-transform active:scale-[0.98] ${cardTone}`}
                  >
                    <span className="mb-1.5 flex items-start justify-between">
                      <span
                        style={iconStyle}
                        className={`flex size-[2.1rem] shrink-0 items-center justify-center rounded-[0.65rem] ${iconTone}`}
                      >
                        <Icon size={22} />
                      </span>
                      <ChevronRight size={18} className="text-muted-foreground" />
                    </span>
                    <span>
                      <span className="block font-heading text-[0.98rem] leading-[1.2] font-semibold">{title}</span>
                      <span className="mt-1 mb-2 line-clamp-3 block text-[0.74rem] leading-[1.35] text-muted-foreground">
                        {desc}
                      </span>
                    </span>
                    <span className={`mt-auto flex items-center gap-1 text-[0.78rem] font-semibold ${actionTone}`}>
                      <span>{action}</span>
                      <ChevronRight size={14} />
                    </span>
                  </button>
                ),
              )}

            {hubFilter === 'today' && (
              <div className="flex flex-col justify-between gap-1 rounded-3xl border border-foreground/10 glass-elevated p-3.5">
                {metrics.map(({ icon: Icon, tone, value, label }) => (
                  <div key={label} className="flex min-w-0 items-center gap-2.5 py-1">
                    <div
                      className={`flex size-[2.1rem] shrink-0 items-center justify-center rounded-[0.65rem] ${tone}`}
                    >
                      <Icon size={18} />
                    </div>
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <h5 className="truncate font-heading text-[1.05rem] leading-[1.1] font-bold tabular-nums">
                        {value}
                      </h5>
                      <p className="truncate text-[0.7rem] leading-[1.25] text-muted-foreground">{label}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {hubFilter === 'today' && (
          <Card className="mt-[1.15rem] w-full glass-elevated [--card-spacing:--spacing(5)] md:mt-0 md:h-full">
            <CardContent>
              <h3 className="mb-3 font-heading text-lg leading-[1.4] font-semibold tracking-[0.01em]">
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
                            {new Date(act.date).toLocaleDateString(activeLocale, {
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
        )}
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
