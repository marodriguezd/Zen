import { Award, Droplets, Home, type LucideIcon, Moon, Sun, TrendingUp, Wind, ZoomIn } from 'lucide-react';
import type React from 'react';
import { cn } from '@/lib/utils';
import type { TabType } from './BottomNav';

export interface NavigationRailProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  langDict: Record<string, string>;
  currentTheme?: string;
  onThemeToggle?: () => void;
  onZoomClick?: () => void;
}

const TABS: { id: TabType; icon: LucideIcon; labelKey: string; fallback: string }[] = [
  { id: 'hub', icon: Home, labelKey: 'tabHub', fallback: 'Inicio' },
  { id: 'breathing', icon: Wind, labelKey: 'tabBreathing', fallback: 'Respiración' },
  { id: 'hydro', icon: Droplets, labelKey: 'tabHydro', fallback: 'Frío' },
  { id: 'challenges', icon: Award, labelKey: 'tabChallenges', fallback: 'Desafíos' },
  { id: 'progress', icon: TrendingUp, labelKey: 'tabProgress', fallback: 'Progreso' },
];

const actionBtnClass =
  'flex size-10 cursor-pointer items-center justify-center rounded-xl corner-squircle border border-foreground/10 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95';

export const NavigationRail: React.FC<NavigationRailProps> = ({
  activeTab,
  onSelectTab,
  langDict,
  currentTheme = 'dark',
  onThemeToggle,
  onZoomClick,
}) => {
  return (
    <aside
      className="z-[1000] hidden h-full w-20 min-w-20 shrink-0 flex-col items-center justify-between border-r border-border bg-surface-container-high/80 shadow-[4px_0_20px_rgba(0,0,0,0.06)] backdrop-blur-xl pt-[calc(0.85rem+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] pr-2 pb-[calc(0.85rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] pl-[calc(0.5rem+var(--safe-area-inset-left,env(safe-area-inset-left,0px)))] md:flex dark:shadow-[4px_0_24px_rgba(0,0,0,0.35)]"
      aria-label="Desktop Navigation Rail"
      data-testid="navigation-rail"
      role="navigation"
    >
      <div className="mb-5 flex w-full flex-col items-center">
        <div
          className="zen-hex-badge cursor-pointer transition-transform duration-200 select-none hover:scale-[1.06]"
          style={{ width: '44px', height: '44px' }}
          onClick={() => onSelectTab('hub')}
          title="Zen Hub"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              onSelectTab('hub');
            }
          }}
        >
          <img src="/assets/zen-icon.svg" alt="Zen" />
        </div>
      </div>

      <nav
        className="flex w-full flex-1 flex-col items-center justify-center gap-[0.85rem]"
        aria-label="Navegación principal"
      >
        {TABS.map(({ id, icon: Icon, labelKey, fallback }) => {
          const active = activeTab === id;
          const label = langDict[labelKey] || fallback;
          return (
            <button
              key={id}
              type="button"
              className={cn(
                'flex min-h-12 w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl corner-squircle px-1 py-[0.45rem] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.92]',
                active
                  ? 'bg-primary-container text-primary-container-foreground'
                  : 'text-muted-foreground hover:bg-foreground/10 hover:text-foreground',
              )}
              onClick={() => onSelectTab(id)}
              aria-label={label}
              title={label}
              aria-current={active ? 'page' : undefined}
              data-tab={id}
            >
              <span className="flex h-8 w-14 items-center justify-center rounded-full transition-colors">
                <Icon size={22} />
              </span>
              <span
                className={cn(
                  'max-w-full truncate text-center text-[0.68rem] leading-tight font-medium',
                  active && 'font-semibold',
                )}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto flex w-full flex-col items-center gap-[0.6rem]">
        {onZoomClick && (
          <button
            type="button"
            className={actionBtnClass}
            onClick={onZoomClick}
            aria-label={langDict.zoomLabel || 'Escala / Zoom'}
            title={langDict.zoomLabel || 'Escala / Zoom'}
          >
            <ZoomIn size={18} />
          </button>
        )}

        {onThemeToggle && (
          <button
            type="button"
            className={actionBtnClass}
            onClick={onThemeToggle}
            aria-label="Cambiar tema"
            title="Cambiar tema"
          >
            {currentTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        )}
      </div>
    </aside>
  );
};

export default NavigationRail;
