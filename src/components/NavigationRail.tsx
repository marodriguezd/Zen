import { Award, Droplets, Home, type LucideIcon, Moon, Sun, TrendingUp, Wind, ZoomIn } from 'lucide-react';
import type React from 'react';
import { fleetNavTheme, type TabType } from './BottomNav';
import { FleetNavBar } from './nav/FleetNavBar';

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

// Desktop rail shell + adapter over the fleet module (finura visual phase
// 2, P4 — Miguel, 23 Dec 2026). The navigation itself — items, selection,
// the traveling pill — is the module's rail variant (FleetNavBar), driven
// with the same --fleetnav-* theme tokens as the mobile bar (fleetNavTheme
// from the BottomNav adapter). What stays here is Zen's desktop chrome.
//
// Neon parity, re-audit 2 N5: the shell is the preview's floating glass
// rail (screen 20) — a detached squircle surface inset from the window
// edges (the preview's 92px column, 14px/10px wrap) wearing seat #1 of
// the house glass — since K1 with that seat's full dock finish (see
// the last paragraph) — not the flat edge-to-edge bar it was.
// Inside it, the composition is the preview's: the hex mark alone at
// the top (38px; the wordmark lives in the hub header, so the identity
// is not duplicated), the items under it, and the theme action alone
// at the bottom — the header drops its own theme button on desktop,
// so the toggle exists exactly once per viewport. The label geometry
// the preview prescribes (9.5px) is applied from hub.css, scoped to
// this shell; the module file is not touched.
//
// Dock finish (K1 — D8 pilot, Miguel's decision, 30 Dec 2026): this
// shell also wears the preview's surface gradient and specular rim,
// applied from src/styles/tailwind.css over the --zen-dock-* tokens
// and scoped to .zen-rail-shell — the desktop half of the Zen-only
// finish whose mobile half hangs off the BottomNav adapter (see the
// ruleset there). The module file is, again, not touched.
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
      className="z-[1000] hidden h-full w-[92px] min-w-[92px] shrink-0 flex-col pt-[calc(0.875rem+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] pr-[10px] pb-[calc(0.875rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] pl-[calc(10px+var(--safe-area-inset-left,env(safe-area-inset-left,0px)))] md:flex"
      aria-label="Desktop Navigation Rail"
      data-testid="navigation-rail"
    >
      <div className="zen-rail-shell flex w-full flex-1 flex-col items-center gap-2.5 rounded-[22px] corner-squircle border border-[var(--zen-fleetnav-border)] px-1 py-3.5 shadow-[var(--zen-glass-shadow)]">
        <div
          className="zen-hex-badge cursor-pointer transition-transform duration-200 select-none hover:scale-[1.06]"
          style={{ width: '38px', height: '38px' }}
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

        <div className="flex w-full flex-1 flex-col items-center justify-start" style={fleetNavTheme}>
          <FleetNavBar
            variant="rail"
            items={TABS.map(({ id, icon, labelKey, fallback }) => ({
              id,
              icon,
              label: langDict[labelKey] || fallback,
            }))}
            activeId={activeTab}
            onSelect={(id) => onSelectTab(id as TabType)}
            ariaLabel="Navegación principal"
          />
        </div>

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
      </div>
    </aside>
  );
};

export default NavigationRail;
