# Project: Cricbuzz live tab — update animation

Designer: product.design@cricbuzz.com. This folder holds the coded prototypes and documentation for how the
Cricbuzz live tab signals a new ball, a batter milestone and a wicket.

**Start here:** `docs/README.md` (status + one-paragraph summary). Exact values: `docs/SPEC.md`.
Full version history: `docs/HISTORY.md`. Links, folders, servers, deploy, Figma state: `docs/SETUP.md`.

## Locked (do not change without being asked)
- Ball update **5b · feed-size chip** — https://cricbuzz-live-tab.vercel.app/#chip-quiet (`live-tab/`). The main link stays as is.
- Milestone **stamp + confetti** — https://cricbuzz-live-tab-moments.vercel.app/#ms-stamp-confetti (`live-tab-moments/`).
- Wicket **red sweep + OUT (v2)** — https://cricbuzz-live-tab-moments.vercel.app/#w-out2.

## HANDOFF LINK (final, 14 Oct) — https://cricbuzz-live-tab-handoff.vercel.app (`live-tab-handoff/`)
- General · Boundaries · Milestones · Wicket · Long chase line. Do not change without being asked; iterate on the
  central link below, then port. Figma dev-handoff still shows the earlier locked set.

## Central iteration link (14 Oct) — https://cricbuzz-live-tab-updates.vercel.app (`live-tab-v2/`)
- **Locked there:** `#milestone` (no flip, gold/green wash + solid 50/100, stats step aside and snap back) ·
  `#wicket` (final) · **approved:** `#boundary` (sweep + 4/6 stamp behind the stats).
- New variants: `#boundary-aside` (4/6 alone, stats step aside) · `#long-chase` (red line wraps to 1½ lines, all ball types).
- All future iterations go on this link; archive into `live-tab-v2/archive/` before replacing anything.

## Brand link (16 Oct) — https://cricbuzz-live-tab-brand.vercel.app (`live-tab-brand/`)
- Sponsor-branded moments (priority of the new backlog: branding 4 / 6 / OUT → partnership & team celebrations → web).
- One system, many brands: a brand = a kit (colours, logos, line) in `sim.js` KITS; each idea = the locked boundary re-inked +
  one signature piece. 10 brand–idea variants + a mixed match (16 Oct). No tiers (designer: one behaviour per brand).
- Brand colours are the partners' own (given by the designer) — the only non-Rynora colours. Logos: `assets/all assets/`.

## Brand directions link (17 Oct) — https://cricbuzz-live-tab-brand-directions.vercel.app (`live-tab-brand-directions/`)
- The designer's FINAL six directions (templates for any brand): Ground · Logo + word · Marker flip · Logo beside · Sticker ·
  Boundary board — each with 4 / 6, 50 / 100 (celebration kept) and wicket (red kept). Iterate here; the brand link is shared
  widely and stays as it is.
- Open question (designer + sales): does the brand recolour the event's signal colours? Colour switch: Brand / Event.
- 31 Oct: Duracell is the FIRST tab and landing view, boundaries only for now (`#duracell-boundary`; its other filters hidden).
  Directions keep numbers 1–6 and all four filters.

## Duracell pitch link (31 Oct) — https://cricbuzz-live-tab-duracell.vercel.app (`live-tab-duracell/`)
- Client pitch: Duracell only, boundaries only, Ground direction (Eternal execution). Lines: 4 → "Power hitting, powered by
  Duracell", 6 → "That's the power of a big hit!" (locked by the designer). Light-mode line is Duracell black (copper is unreadable
  where the line meets the ground). Wordmark: `assets/all assets/duracell-wordmark.svg` (exact duracell.com vector),
  11 px high and white; the 4 / 6 is white (round 2); marker + sweep black / white in dark like Eternal
  (round 3 — copper clashed with the 50 gold). Round 4 (a try): wordmark copper #C8895D in light mode only — needs Duracell's sign-off.

## Figma (file `5QzhFJVR1V3qkZc7EtuI0J`, page "Live tab updates")
Done 14 Oct: 5b screens, `ball-marker` (incl. F/H), moment mocks (50/100/wicket), dev-handoff section. It documents the
**locked** behaviour — update it once the milestone/boundary iterations on the central link are locked.

## GitHub — https://github.com/cb-dharani/Mcenter-brands (PUBLIC, `main`, remote `origin`, 8 Dec)
- Whole project; Vercel is not Git-connected (CLI deploys per folder). Commit + push after changes. Never commit `.vercel/` / `.env*`.

## Rules for working here
- Colours: Rynora tokens only for product UI (load the `rynora-colors` skill). Match tint strengths by CIELAB ΔE.
- Ball markers must look exactly like the commentary feed's markers. Extras = one fully rounded orange tag.
- Only the score header animates; the score is never covered or out-competed.
- Never delete an iteration: snapshot it into `<build>/archive/<date>-<name>/` (+ `ARCHIVE.md`) and list it.
- Big new explorations go on a separate variant or link, not over a locked one.
- Bump `?v=N` on css/js links before `npx --yes vercel@latest deploy --prod --yes`; retry on Vercel's generic error; verify the live files.
- Verify visually and numerically before reporting (browser pane, `?snap=<ms>` for frozen frames).
- The old launch-video / tea-shop work in `motion-studio/` is retired.
