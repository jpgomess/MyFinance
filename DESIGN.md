# Design

<!-- impeccable:design-schema 1 -->

## Visual Theme & Atmosphere

A calm, trustworthy finance interface: cool slate surfaces, a single teal accent that
carries primary actions and positive money movement, and rose for destructive/negative
values. Restrained color strategy — neutrals tinted cool, one committed accent — so the
data, not the chrome, leads. Light and dark both supported. Rounded but not pillowy
(0.5rem radius), subtle shadows, generous whitespace.

## Color Palette & Roles

| Token | Light | Dark | Role |
|---|---|---|---|
| `--background` | oklch(0.985 0.004 210) | oklch(0.14 0.015 230) | Page background |
| `--foreground` | oklch(0.17 0.02 230) | oklch(0.96 0.005 210) | Primary text |
| `--card` | oklch(1 0 0) | oklch(0.18 0.015 230) | Card surface |
| `--primary` | oklch(0.42 0.13 205) | oklch(0.62 0.13 205) | Primary actions, active nav, brand |
| `--muted-foreground` | oklch(0.48 0.02 230) | oklch(0.68 0.01 210) | Secondary text |
| `--destructive` | oklch(0.58 0.22 25) | oklch(0.7 0.19 25) | Errors, expenses, negative |
| `--border` | oklch(0.9 0.01 210) | oklch(1 0 0 / 10%) | Borders |
| `--ring` | oklch(0.42 0.13 205) | oklch(0.62 0.13 205) | Focus ring |

Money semantics: emerald-600 for income/positive, rose/red for expenses/negative,
teal-700 for result/primary series, violet for accumulated balance.

## Typography Rules

- Sans: Geist (workhorse UI face) via `--font-geist-sans`.
- Mono: Geist Mono via `--font-geist-mono` (numbers/tabular where needed).
- Headings: font-semibold, tracking-tight; page titles text-2xl/3xl.
- Body: text-sm/base, muted-foreground for secondary.

## Component Stylings

- Cards: white/neutral surface, ring-1 border, shadow-sm, rounded-xl, 4 spacing.
- Buttons: primary filled teal; outline/ghost for secondary. Rounded-lg.
- Inputs/selects: border-input, rounded-lg, focus ring teal.
- Nav: active item uses `bg-primary/10 text-primary`; inactive muted with hover.
- Empty states: dashed border card, centered, rounded-2xl.

## Layout Principles

- Max content width 6xl, px-4/6, py-6/8.
- KPI grid: 2 cols mobile, 5 cols desktop.
- Cards stack with space-y-6.

## Depth & Elevation

- Subtle shadows (shadow-sm) on cards and brand mark.
- Backdrop blur on sticky header.
- No glassmorphism beyond header.

## Do's and Don'ts

- Do use teal for primary actions only; don't scatter accent color.
- Do keep money values tabular and explicit.
- Don't use purple-blue gradients or generic icon tiles.
- Don't change money storage (cents) or domain logic.

## Responsive Behavior

- Mobile: stacked KPIs, horizontal scroll nav, full-width forms.
- Desktop: multi-column grids, inline filters.

## Agent Prompt Guide

When editing UI, preserve tokens and components above. Prefer shadcn/ui primitives
styled via tokens. Run `npm run typecheck && npm run build` after changes.
