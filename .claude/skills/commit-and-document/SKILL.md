---
name: commit-and-document
model: haiku
description: Use when the user asks to "commit", "wrap up", "save progress", or "commit and update docs" — i.e. "I'm done with this batch, commit it cleanly and refresh any stale docs". Reviews the working tree, routes doc updates to the right home (a skill, the slim CLAUDE.md, or README.md), stages explicit paths (never git add -A), writes a thematic commit message in the project's style, and commits (never pushes). Skips when the user wants only a docs change, or a commit without docs review.
---

# commit-and-document

Wrap-up routine: refresh stale docs, then make a clean, targeted commit.

## Doc layout (route updates here)

- `CLAUDE.md` (root) — slim, always-on: stack, conventions, hard rules, directory map, skill
  index. Touch ONLY for always-on changes (a new convention, a new hard rule, a stack change).
- `.claude/skills/<name>/SKILL.md` — domain detail; most updates land here:
  - data layer (schema, RLS, migrations, functions, types) → `database`
  - build / deploy / env / `.htaccess` → `deploy`
  - styling, tokens, fonts, component appearance, `/library` → `theme`
  - cart, catalog/products, checkout/orders, prices, storefront commerce → `stores`
- `README.md` — for humans (setup, scripts, structure). Update for user-facing changes.

## Steps

1. Survey: `git status -s`, `git diff --stat`, `git log -5 --oneline` (match the commit style).
2. Group the diff into themes; refresh ONLY docs the batch made stale. A clean pass is valid —
   say "docs already match".
3. Stage EXPLICIT paths (never `git add -A`). Exclude `.env*`, `.claude/settings.local.json`,
   `dist/`, `node_modules/`, `supabase/.temp/`. Include the project docs the session changed.
4. Commit via a HEREDOC: a 1-line title in the project's style + short "why" bullets. Add the
   `Co-Authored-By: Claude ...` trailer when Claude wrote much of the diff.
5. Don't skip hooks. If a hook fails the commit didn't happen — fix it and make a NEW commit
   (never `--amend` after a hook failure).
6. NEVER push unless the user explicitly says "push".
