# Claude Code skills

Project skills: focused reference docs Claude Code loads **on demand** when a task matches,
instead of carrying everything in context every turn.

`CLAUDE.md` (repo root) is injected into **every** turn, so it's kept lean — stack,
conventions, hard rules, a directory map, and an index pointing here. Domain/detail lives in
the skills below and loads only when relevant.

Rule of thumb: **CLAUDE.md = always true. A skill = true only sometimes.**

## Skills

| Skill      | Covers                                                                                   | Reach for it when…                                          |
| ---------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `database` | Supabase/Postgres: migrations, RLS + `is_admin()`, type regen, Edge Functions, local CLI | You touch anything below the UI — schema, policy, RPC, fn   |
| `deploy`   | Static build + SFTP deploy to shared hosting, env tiers, `.htaccess` SPA fallback        | You ship the app or wrangle environments                    |
| `theme`    | Design tokens, applying a brand handoff, fonts, the admin Material theme, the /library gallery | You touch color, type, spacing, or component appearance     |
| `stores`   | E-commerce: cart, catalog/products, `place_order` RPC + checkout, product images, money, admin CRUD | You build storefront commerce — products, cart, prices, orders |

### Workflow skills

| Skill                 | Does                                                                              | Triggers on                            |
| --------------------- | --------------------------------------------------------------------------------- | -------------------------------------- |
| `commit-and-document` | Refresh stale docs (route each change to its home), stage explicit paths, commit (never push) | "commit", "wrap up", "save progress"   |

## How skills work

Claude Code reads each skill's frontmatter `name` + `description` and auto-invokes the matching
one. The `description` is the trigger — make it specific. Keep a `SKILL.md` body under ~500
lines; split overflow into a `references/` subfolder and point to it.

## Adding a skill

One directory per skill (folder name = skill name); the doc must be `SKILL.md` with `name` +
`description` frontmatter. Put "when to use" in `description`, "what it covers / how it works"
in the body. After editing, start a fresh Claude Code session so changes register.
