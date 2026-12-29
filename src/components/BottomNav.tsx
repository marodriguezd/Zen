import { Award, Droplets, Home, type LucideIcon, TrendingUp, Wind } from 'lucide-react';
import type { CSSProperties, ReactElement } from 'react';
import { FleetNavBar } from './nav/FleetNavBar';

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

// Thin adapter over the fleet's shared navigation module (FleetNavBar —
// the geometry and the standard live there, not here). This file only
// knows Zen: its five tabs, its dictionary and its theme tokens, which it
// hands to the module through the module's own --fleetnav-* variables so
// both Zen themes keep painting the navigation with the semantic tokens
// (in the dark theme --primary-container IS the house deep affirmative
// pair #224434 / #C4EEB2 since the Neon pass). The theme object is
// exported for the rail adapter
// (NavigationRail.tsx), which drives the module's rail variant with the
// same tokens. The bar overlays the views; the shell reserves the
// clearance for it in App.tsx (bottom padding on the view frame). No FAB:
// Miguel decided this app does not need one (17 Dec 2026).
export const fleetNavTheme = {
  '--fleetnav-surface': 'color-mix(in srgb, var(--surface-container-high) 80%, transparent)',
  '--fleetnav-border': 'var(--border)',
  '--fleetnav-selected-bg': 'var(--primary-container)',
  '--fleetnav-selected-fg': 'var(--primary-container-foreground)',
  '--fleetnav-fg': 'var(--muted-foreground)',
} as CSSProperties;

export function BottomNav({ activeTab, onSelectTab, langDict }: BottomNavProps): ReactElement {
  return (
    <div style={fleetNavTheme}>
      <FleetNavBar
        items={TABS.map(({ id, icon, labelKey, fallback }) => ({
          id,
          icon,
          label: langDict[labelKey] || fallback,
        }))}
        activeId={activeTab}
        onSelect={(id) => onSelectTab(id as TabType)}
        ariaLabel="Navegación móvil principal"
        hideFromMd
      />
    </div>
  );
}
