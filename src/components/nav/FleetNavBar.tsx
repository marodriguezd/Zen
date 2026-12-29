import type { ComponentType } from 'react';

// FleetNavBar — the fleet's shared navigation for the shadcn/web apps
// (pilot: Zen; second adopter: youtube-summarizer, same Verdigrís
// identity). ONE self-contained file: copy it as-is into another repo and
// the only things that change are the items (destinations/icons) passed by
// props and the theme variables. It depends on React alone — the icons
// arrive by props, typed as a generic component so the module does not
// even couple to lucide-react (any icon set with size/className works;
// LucideIcon components satisfy the type directly).
//
// Two forms, one module (finura visual phase 2, P4 — Miguel, 23 Dec 2026):
// the floating bottom `bar` for mobile and the vertical `rail` for
// desktop, so an app never hand-rolls the second form beside the module.
// Both forms share the selection model: ONE traveling pill behind the
// active item, animated with a spring curve (transform only), instead of
// each button painting its own background. The pill is the house's
// sanctioned capsule exception: a single traveling indicator, never a
// button shape — the buttons themselves are squircle.
//
// Theming contract — the component styles itself with its own CSS
// variables, each with the house Verdigrís value as fallback, so a bare
// adopter renders Verdigrís with zero setup:
//   --fleetnav-surface      frosted bar background (glass, with alpha)
//   --fleetnav-border       bar border color
//   --fleetnav-selected-bg  traveling pill background (fallback #295017)
//   --fleetnav-selected-fg  selected item content    (fallback #C0F0A5)
//   --fleetnav-fg           unselected icon+label tone (no fill)
//   --fleetnav-ring         focus ring color; when unset, the host theme's
//                           own --ring token is used (WCAG decision of
//                           20 Dec 2026: the ring is the theme's, never the
//                           selection color), with the Verdigrís green as
//                           last-resort fallback.
// An adopter re-skins the bar by setting the variables on any ancestor —
// never by editing this file. The frost (backdrop-blur) and the shadow are
// fixed parts of the standard (bar form; the rail's surface belongs to the
// shell the adopter wraps around it).
//
// Geometry (Mountain standard, measured reference ≈383×64 dp): a wide
// frosted rectangle floating detached from every edge — moderate corner
// radius (1.5rem, always less than half the bar height; NEVER an oval) —
// with equal segments; the traveling pill fills the active segment: a
// squircle block (radius 1.25rem ≈ 37% of the block height, never
// semicircular) carrying its icon and label inside. The pill's corner
// curve is a true squircle, applied twice over: the house
// `corner-squircle` utility class on the element and the inline
// `cornerShape: 'squircle'` style (maintainer correction, 29 Dec 2026:
// the selector must read as a squircle, never as a square block).
// Engines without corner-shape support drop both declarations and
// keep the same 1.25rem round corners, so the module renders identically
// in shape metrics everywhere and gains the curve where supported. The
// rail form stacks the same segments vertically (4rem-tall blocks, radius
// 1rem) and the pill travels along Y.
//
// Visibility of the bar is a per-app parameter, never a variant of this
// file: `hideFromMd` hides the bar from the md breakpoint up for apps that
// show the rail there instead (Zen); apps where the bar is the only
// navigation (youtube-summarizer) leave it off and the bar never hides.
// Default: never hide.

export interface FleetNavIconProps {
  size?: number | string;
  className?: string;
}

export type FleetNavIcon = ComponentType<FleetNavIconProps>;

export interface FleetNavItem {
  id: string;
  label: string;
  icon: FleetNavIcon;
}

export interface FleetNavBarProps {
  items: FleetNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  ariaLabel?: string;
  /** Hide the bar from the md breakpoint up (apps with desktop navigation). Default: never hide. */
  hideFromMd?: boolean;
  /** `bar` (default): floating bottom bar. `rail`: vertical desktop rail (surface/shell are the adopter's). */
  variant?: 'bar' | 'rail';
}

// The spring: an overshooting cubic-bezier stands in for a physics spring
// (no animation dependency in the module); transform-only, per the house
// animation rules, and stilled by motion-reduce at the class level.
const PILL_SPRING = 'transform 480ms cubic-bezier(0.34, 1.45, 0.64, 1)';

export function FleetNavBar({
  items,
  activeId,
  onSelect,
  ariaLabel = 'Main navigation',
  hideFromMd = false,
  variant = 'bar',
}: FleetNavBarProps) {
  const found = items.findIndex((item) => item.id === activeId);
  const activeIndex = Math.max(found, 0);
  const rail = variant === 'rail';

  const pill = (
    <div
      aria-hidden="true"
      className="corner-squircle pointer-events-none absolute motion-reduce:transition-none"
      style={{
        cornerShape: 'squircle',
        backgroundColor: 'var(--fleetnav-selected-bg, #295017)',
        transition: PILL_SPRING,
        willChange: 'transform',
        ...(rail
          ? {
              top: 0,
              left: 0,
              width: '100%',
              height: `calc((100% - ${(items.length - 1) * 0.85}rem) / ${items.length})`,
              borderRadius: '1rem',
              transform: `translateY(calc(${activeIndex} * (100% + 0.85rem)))`,
            }
          : {
              top: '0.25rem',
              left: '0.25rem',
              height: 'calc(100% - 0.5rem)',
              width: `calc((100% - 0.5rem - ${(items.length - 1) * 0.25}rem) / ${items.length})`,
              borderRadius: '1.25rem',
              transform: `translateX(calc(${activeIndex} * (100% + 0.25rem)))`,
            }),
      }}
    />
  );

  const buttons = items.map(({ id, icon: Icon, label }) => {
    const active = activeId === id;
    return (
      <button
        key={id}
        type="button"
        className={
          rail
            ? 'relative z-10 flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl px-1 py-[0.45rem] transition-colors duration-200 outline-none focus-visible:outline-2 focus-visible:[outline-color:var(--fleetnav-ring,var(--ring,_#295017))] active:scale-[0.92] motion-reduce:transition-none'
            : 'relative z-10 flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-[0.15rem] rounded-[1.25rem] px-1 py-[0.4rem] transition-colors duration-200 outline-none focus-visible:outline-2 focus-visible:[outline-color:var(--fleetnav-ring,var(--ring,_#295017))] active:scale-92 motion-reduce:transition-none'
        }
        style={{
          color: active ? 'var(--fleetnav-selected-fg, #C0F0A5)' : 'var(--fleetnav-fg, #C4C5D6)',
        }}
        onClick={() => onSelect(id)}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
      >
        <Icon
          size={22}
          className={rail ? 'shrink-0' : 'h-[clamp(18px,4.5vmin,22px)] w-[clamp(18px,4.5vmin,22px)] shrink-0'}
        />
        <span
          className={
            rail
              ? `max-w-full truncate text-center text-[0.68rem] leading-tight font-medium${active ? ' font-semibold' : ''}`
              : 'max-w-[95%] truncate text-[0.72rem] font-medium'
          }
        >
          {label}
        </span>
      </button>
    );
  });

  if (rail) {
    return (
      <nav className="relative flex flex-col items-center gap-[0.85rem]" aria-label={ariaLabel}>
        {pill}
        {buttons}
      </nav>
    );
  }

  return (
    <nav
      className={`fixed right-[calc(0.75rem+var(--safe-area-inset-right,env(safe-area-inset-right,0px)))] bottom-[calc(0.75rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] left-[calc(0.75rem+var(--safe-area-inset-left,env(safe-area-inset-left,0px)))] z-[1000] mx-auto flex max-w-[480px] items-center gap-1 rounded-[1.5rem] border p-1 shadow-[0_12px_36px_rgba(0,0,0,0.5)] backdrop-blur-xl${hideFromMd ? ' md:hidden' : ''}`}
      style={{
        backgroundColor: 'var(--fleetnav-surface, rgb(36 40 43 / 0.8))',
        borderColor: 'var(--fleetnav-border, #33343D)',
      }}
      aria-label={ariaLabel}
    >
      {pill}
      {buttons}
    </nav>
  );
}
