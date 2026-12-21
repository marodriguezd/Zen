import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';
import type * as React from 'react';

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/80',
        outline:
          'border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
        ghost:
          'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50',
        destructive:
          'bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        // Partial-radius sizes carry the house squircle curve
        // (corner-squircle, see styles/tailwind.css); the pill sizes
        // below are rounded-full and exempt — the pill is its shape.
        // Radius step (21 Dec 2026, maintainer: the squircle must read
        // at a glance): the base radius stepped lg -> xl; short sizes
        // clamp at half their height by geometry, so they land on the
        // full-corner squircle cap without changing any box.
        default: 'h-8 gap-1.5 px-2.5 corner-squircle has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs corner-squircle in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-lg),12px)] px-2.5 text-[0.8rem] corner-squircle in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-9 gap-1.5 px-2.5 corner-squircle has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        icon: 'size-8 corner-squircle',
        'icon-xs':
          "size-6 rounded-[min(var(--radius-md),10px)] corner-squircle in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-7 rounded-[min(var(--radius-lg),12px)] corner-squircle in-data-[slot=button-group]:rounded-lg',
        'icon-lg': 'size-9 corner-squircle',
        // House sizes (regularization, 21 Dec 2026): the size/typography
        // archetypes the app's call sites used to pass through className
        // since the 1.2.0 rebuild, measured one by one so each size
        // reproduces its archetype's computed styles exactly. The pill
        // radius is part of these sizes: shape and size are one identity
        // in Zen's action buttons.
        pill: 'h-8 gap-1.5 rounded-full px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        'pill-bold':
          'h-8 gap-1.5 rounded-full px-2.5 font-bold has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        'pill-semibold':
          'h-8 gap-1.5 rounded-full px-2.5 font-semibold has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        'pill-wide': 'h-8 gap-1.5 rounded-full px-5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        'lg-bold':
          'h-9 gap-1.5 px-2.5 font-bold corner-squircle has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        'lg-pill-bold':
          'h-9 gap-1.5 rounded-full px-2.5 font-bold has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        cta: 'h-12 gap-1.5 rounded-full px-2.5 text-base has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        'cta-semibold':
          'h-12 gap-1.5 rounded-full px-2.5 font-semibold text-base has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        tile: 'h-auto gap-1.5 px-2 py-[0.65rem] text-[0.8rem] corner-squircle has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        compact: 'h-auto gap-1.5 px-3 py-1.5 text-[0.78rem] corner-squircle',
        'compact-wide': 'h-auto gap-1.5 px-3.5 py-1.5 text-[0.78rem] corner-squircle',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
