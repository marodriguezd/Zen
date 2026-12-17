import { cn } from 'cn';
import { Award, Droplets, Home, type LucideIcon, TrendingUp, Wind } from 'lucide-react';
import type React from 'react';

export type TabType = 'hub' | 'breathing' | 'hydro' | 'challenges' | 'progress';

interface BottomNavProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  langDict: Record<string, string>;
}

const TABS: { id: TabType; icon: LucideIcon; labelKey: string; fallback: string }[] = [
  { id: 'hub', icon: Home, labelKey: 'tabHub', fallback: 'Inicio' },
  { id: 'breathing', icon: Wind, labelKey: 'tabBreathing', fallback: 'Respiración' },
  { id: 'hydro', icon: Droplets, labelKey: 'tabHydro', fallback: 'Frío' },
  { id: 'challenges', icon: Award, labelKey: 'tabChallenges', fallback: 'Desafíos' },
  { id: 'progress', icon: TrendingUp, labelKey: 'tabProgress', fallback: 'Progreso' },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, langDict }) => (
  <nav
    className="relative z-[1000] mx-auto flex h-[var(--bottom-nav-height)] min-h-[var(--bottom-nav-height)] w-full max-w-[480px] shrink-0 items-center justify-around border-t border-border bg-surface-container-high/80 pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-xl md:hidden dark:shadow-[0_-4px_25px_rgba(0,0,0,0.45)]"
    aria-label="Navegación móvil principal"
  >
    {TABS.map(({ id, icon: Icon, labelKey, fallback }) => {
      const active = activeTab === id;
      const label = langDict[labelKey] || fallback;
      return (
        <button
          key={id}
          type="button"
          className={cn(
            'flex h-full min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-[0.15rem] px-0 py-[0.35rem] transition-all duration-200 outline-none focus-visible:outline-2 focus-visible:outline-ring active:scale-92 motion-reduce:transition-none',
            active ? 'text-foreground' : 'text-muted-foreground',
          )}
          onClick={() => onSelectTab(id)}
          aria-label={label}
          aria-current={active ? 'page' : undefined}
        >
          <span
            className={cn(
              'flex items-center justify-center rounded-full px-5 py-1 transition-all duration-200 motion-reduce:transition-none',
              active && 'bg-secondary-container text-secondary-container-foreground',
            )}
          >
            <Icon size={22} className="h-[clamp(18px,4.5vmin,22px)] w-[clamp(18px,4.5vmin,22px)] shrink-0" />
          </span>
          <span className="max-w-[95%] overflow-hidden text-[0.72rem] font-medium text-ellipsis whitespace-nowrap">
            {label}
          </span>
        </button>
      );
    })}
  </nav>
);
