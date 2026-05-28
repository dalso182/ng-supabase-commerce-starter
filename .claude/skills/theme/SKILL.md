---
name: theme
description: Use when applying brand styling or a design handoff — translating a brand-guidelines doc / Figma into this starter's design tokens, editing the SCSS token files, theming the admin Material surface, loading web fonts, or working on the /library component gallery. Reach for it whenever you touch color, typography, spacing, elevation, radius, or component appearance.
---

# theme

How styling works here and how to apply a brand at handoff.

## The token contract (single source of truth)

Runtime CSS custom properties live in `src/app/styles/_design-tokens.scss` (one `:root`).
Components reference them via `var(--token)` and never hard-code values, so applying a brand is
mostly **replacing the token values here**. Groups: color (surfaces / text / border / accent /
semantic states), typography (families / scale / weights / line-heights), shape (radius,
border), spacing scale, elevation (`--shadow-*`), z-index (`--z-*`), motion (`--transition-*`),
focus.

- `_base.scss` — neutral global element defaults, all driven by tokens.
- `_tokens.scss` — build-time SCSS only (breakpoints + mixins, **emits no CSS**); use it in a
  component as `@use 'tokens' as t;`.
- `_material.scss` — Angular Material theme, **scoped to `.admin-shell, .cdk-overlay-container`**.
- `styles.scss` wires them in order: `design-tokens` → `base` → `material`.

## Applying a brand-guidelines handoff (the workflow)

1. **Color** — set the surface/text/border tokens, `--color-accent` (+ contrast), and the
   semantic states from the palette.
2. **Typography** — if the brand uses web fonts, add the `<link>` / `@font-face` in
   `src/index.html` (re-introducing web fonts IS allowed when a brand needs them) and point
   `--font-body` / `--font-heading` at them; set the type scale + weights.
3. **Shape / depth / spacing** — set radius, `--shadow-*`, and the spacing scale to match.
4. **Verify** — open **`/library`** (the component gallery) and check every component, swatch,
   type sample, and elevation in one view.
5. **Admin** — theme the back-office in `_material.scss`: swap the `mat.theme` palette +
   typography. Keep it scoped to `.admin-shell, .cdk-overlay-container`.

## Hard rule

The public site is **custom + Angular CDK only** — never put Angular Material (its theme or
`mat-*`) on public components. Material stays admin-only and scoped (mirrors `CLAUDE.md`).

## Where components live

`shared/ui/*` (button, form-field, alert, card, spinner, file-upload) are the reusable
primitives — style each via its own encapsulated SCSS using tokens. The gallery at
`features/public/library/` renders them all and is the canvas for verifying a brand.
