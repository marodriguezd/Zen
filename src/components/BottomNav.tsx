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
//
// Dock glass (Neon parity pass, P9): the surface token is the preview's
// --d-glass-nav / --l-glass-nav averaged into a single translucent,
// Verdigrís-tinted colour, so the module's fixed backdrop-blur reads
// through it (before, an 80 % neutral fill sat almost opaque on top of
// the blur). MODULE LIMIT, recorded for the re-audit: the module paints
// --fleetnav-surface through backgroundColor, so the preview's two-stop
// gradient, its specular rim gradient and the pill's inner top glow
// cannot be expressed through the variables — only the tint, the alpha
// and a uniform border colour cross.
//
// D8 EXCEPTION (K1, Miguel's express decision, 30 Dec 2026): those
// three now ARE implemented, but from Zen's own layer, outside the
// module — the module file is not edited. The wrapper below carries
// the .zen-dock-finish scope and the finish rules live in
// src/styles/tailwind.css over the --zen-dock-* tokens (tokens.css).
// It is a PILOT: if the finish works well in Zen, it gets
// reimplemented for the rest of the fleet later; the shared module
// stays untouched in the meantime.
export const fleetNavTheme = {
  '--fleetnav-surface': 'var(--zen-fleetnav-surface)',
  '--fleetnav-border': 'var(--zen-fleetnav-border)',
  '--fleetnav-selected-bg': 'var(--primary-container)',
  '--fleetnav-selected-fg': 'var(--primary-container-foreground)',
  '--fleetnav-fg': 'var(--muted-foreground)',
} as CSSProperties;

export function BottomNav({ activeTab, onSelectTab, langDict }: BottomNavProps): ReactElement {
  return (
    <div className="zen-dock-finish" style={fleetNavTheme}>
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
