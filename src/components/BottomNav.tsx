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

// Floating capsule (1.2.2 design line, Mountain grammar): the bar detaches
// from every edge — side margins, a gap over the bottom safe area — and the
// selected destination sits in a dark-green Verdigrís pill (#295017). The
// capsule overlays the views; the shell reserves the clearance for it in
// App.tsx (bottom padding on the view frame). No FAB: Miguel decided this
// app does not need one (17 Dec 2026).
export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, langDict }) => (
  <nav
    className="fixed right-[calc(0.75rem+env(safe-area-inset-right,0px))] bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] left-[calc(0.75rem+env(safe-area-inset-left,0px))] z-[1000] mx-auto flex max-w-[480px] items-center justify-around gap-1 rounded-full border border-border bg-surface-container-high/80 p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.18)] backdrop-blur-xl md:hidden dark:shadow-[0_12px_36px_rgba(0,0,0,0.5)]"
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
            'flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-[0.15rem] rounded-full px-1 py-[0.4rem] transition-all duration-200 outline-none focus-visible:outline-2 focus-visible:outline-ring active:scale-92 motion-reduce:transition-none',
            active ? 'bg-primary-container text-primary-container-foreground' : 'text-muted-foreground',
          )}
          onClick={() => onSelectTab(id)}
          aria-label={label}
          aria-current={active ? 'page' : undefined}
        >
          <Icon size={22} className="h-[clamp(18px,4.5vmin,22px)] w-[clamp(18px,4.5vmin,22px)] shrink-0" />
          <span className="max-w-[95%] overflow-hidden text-[0.72rem] font-medium text-ellipsis whitespace-nowrap">
            {label}
          </span>
        </button>
      );
    })}
  </nav>
);
