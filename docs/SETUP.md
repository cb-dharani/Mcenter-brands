# Live tab — setup, links, tooling and Figma handoff

## Links
| What | URL | Notes |
|---|---|---|
| Main prototype | https://cricbuzz-live-tab.vercel.app | 10 variants; **5b = `#chip-quiet` is final**. Do not change unless asked. |
| Main archive | https://cricbuzz-live-tab.vercel.app/archive/ | 6 snapshots of earlier rounds |
| Moments prototype | https://cricbuzz-live-tab-moments.vercel.app | Milestone + wicket moments, built on 5b |
| **Handoff link (final)** | https://cricbuzz-live-tab-handoff.vercel.app | `live-tab-handoff/`, Vercel `cricbuzz-live-tab-handoff`. `#general` · `#boundaries` · `#milestones` · `#wicket` · `#long-chase`. No Figma-compare toolbar, no archives. |
| **Central link (v2 iterations)** | https://cricbuzz-live-tab-updates.vercel.app | Every ball type in one loop; `#locked` · `#milestone` · `#boundary` · `#wicket` (14 Oct, round 2) |
| **Brand directions link** | https://cricbuzz-live-tab-brand-directions.vercel.app | `live-tab-brand-directions/`, Vercel `cricbuzz-live-tab-brand-directions`. Six directions as tabs × All · Boundaries · Milestones · Wicket (`#ground-all`, `#word-milestone`, `#flip-wicket` …) + Duracell as the first tab and landing view, boundaries only (`#duracell-boundary`, 31 Oct), colour switch (`?colour=event`). Archive `archive/2026-10-31-before-duracell/`. |
| **Duracell pitch link** | https://cricbuzz-live-tab-duracell.vercel.app | `live-tab-duracell/`, Vercel `cricbuzz-live-tab-duracell`. Duracell only, boundaries only, Ground direction: `#boundaries` (4s and 6s) · `#four` · `#six`. Wordmark `assets/duracell-wordmark.svg` (from duracell.com), 11 px high. Archive `archive/2026-10-31-duracell-round1/`. |
| **Brand link** | https://cricbuzz-live-tab-brand.vercel.app | `live-tab-brand/`, Vercel `cricbuzz-live-tab-brand`. Brand ideas on sixes: `#eternal-six` · `#cocacola-ground` · `#swiggy-colour-sheet` · `#phonepe-brand-ball` · `#indigo-ball-seal` · `#angelone-tagline` · `#rapido-rolling-name` · `#asianpaints-filled-6` · `#amul-sticker` (template A) · `#mrf-boundary-board` (template B) · `#mixed-match` · `#six` (unbranded). Logos in `assets/brands/`. Archives `archive/2026-10-16-eternal-round1…4/`. |
| Locked milestone | https://cricbuzz-live-tab-moments.vercel.app/#ms-stamp-confetti | |
| Locked wicket | https://cricbuzz-live-tab-moments.vercel.app/#w-out2 | |
| Moments archive | `…/archive/2026-10-13-moments-v1/`, `…-v2-line-faces/`, `…-v3-character-faces/` | also linked from the moments menu |

Vercel: account **cb-dharani**, projects `cricbuzz-live-tab` and `cricbuzz-live-tab-moments`, public.

**GitHub (8 Dec): https://github.com/cb-dharani/Mcenter-brands** — **public** (the designer's choice), branch `main`, the whole
project folder; git remote `origin`. An earlier private copy, https://github.com/cb-dharani/cricbuzz-live-tab, is remote
`cricbuzz-live-tab` and is no longer pushed to. Creating a repo in the `cricbuzz` org needs an org admin (members can't).
Vercel projects are NOT connected to it (each build deploys from its own folder with the CLI, as before); commit + push after
each deploy. Left out by the root `.gitignore`: `.vercel/` + `.env*` (CLI links / OIDC tokens), `node_modules/`, `.venv/`,
`motion-studio/out/` (rendered videos) and `motion-studio/x-launch/3d/packs/` (268 MB third-party pack, over GitHub's limit).

## Folders (`/Users/dharanitharan.r/Projects/work/feature launch/`)
| Path | Contents |
|---|---|
| `live-tab/` | Main prototype: `index.html` (viewer + screen), `screen.css` (screen + animation styles, Rynora tokens), `sim.js` (match simulator, variants, switcher), `icons.js` (Figma-exported icons), `assets/` (thumbnails, Figma reference export), `archive/` (snapshots + `index.html`), `.devserver.py` (no-cache local server) |
| `live-tab-moments/` | Same structure; milestone/wicket moments, grouped menu, `archive/` |
| `live-tab-v2/` | Central iteration link: every round + `archive/` |
| `live-tab-handoff/` | Handoff link: the final behaviour only (copied from `live-tab-v2/` at round 19) |
| `live-tab-brand-directions/` | Brand directions link: the six final directions × every event (17 Oct) |
| `live-tab-duracell/` | Duracell pitch link: boundaries in the Ground direction (copied from `live-tab-brand-directions/`, 31 Oct) |
| `live-tab-brand/` | Brand link: sponsor-branded moments (copied from `live-tab-handoff/`, 16 Oct) |
| `docs/` | This documentation |
| `figma-handoff/` | Comparison images (library version diff, wicket faces) |
| `assets/icon/cricbuzz-logo.svg` | Cricbuzz logo |
| `motion-studio/` | Retired launch-video work (do not resume unless asked) |

## Run locally
`.claude/launch.json` has two configs (start them from the Claude desktop browser pane):
- `live-tab` → http://localhost:4310 (`python3 live-tab/.devserver.py 4310 live-tab`)
- `live-tab-moments` → http://localhost:4311
- `live-tab-v2` → http://localhost:4312 (Vercel project `cricbuzz-live-tab-updates`)
- `live-tab-handoff` → http://localhost:4313 (Vercel project `cricbuzz-live-tab-handoff`)
- `live-tab-brand` → http://localhost:4314 (Vercel project `cricbuzz-live-tab-brand`)
- `live-tab-brand-directions` → http://localhost:4315 (Vercel project `cricbuzz-live-tab-brand-directions`)
- `live-tab-duracell` → http://localhost:4316 (Vercel project `cricbuzz-live-tab-duracell`)
Servers bind 0.0.0.0, so phones on the same Wi-Fi can open `http://<Mac LAN IP>:4310`.

## Deploy
From the project folder: `npx --yes vercel@latest deploy --prod --yes`.
- Bump the `?v=N` query on the css/js links in `index.html` before deploying (cache busting).
- Vercel occasionally returns a generic `"status": "error"`; simply retry.
- Verify with `curl` that the live `index.html` carries the new `?v=` and the new code is served.

## URL parameters / hash
| Param | Effect |
|---|---|
| `#<variant-id>` | open a variant (e.g. `#chip-quiet`, `#ms-stamp-confetti`, `#w-out2`) |
| `?bare` | screen only, simulator off (used for Figma pixel-diffs) |
| `?static` | simulator off |
| `?full` | un-clip the screen to render the whole feed |
| `?theme=dark` | force dark tokens (not in scope) |
| `?font=sf` / `?font=roboto` | force iOS / Android font |
| `?snap=<ms>` (moments) | freeze everything `<ms>` after the first milestone/wicket — for frame-exact screenshots |

## Simulator
- Starts from the Figma state: IND 28-1 (3.5), target 189, KL Rahul 17(14) on strike, Virat Kohli 11(8), Dale Steyn 1.5-1-8-1, next bowler Kagiso Rabada.
- A ball every **5 s**; first ball 1.5 s after load; the loop resets to the Figma state at the end.
- Main 5b loop: `4, 0, Nb3, 1, W, Wd4, 6, 2, Nb4, Wd, 0, 6`.
- Moments milestone loop (moment every 2nd ball, striker primed just before): `1, [4 → 50], 0, [6 → 100], 2, [1 → 50], 4, [4 → 100]`.
- Moments wicket loop: `1, W, 4, W, 0, W`.

## Verification methods used
- Figma ↔ code pixel diff: headless Chrome (`--headless=new --screenshot`, wrapped in `perl -e 'alarm N'` because it never exits) at 2× vs a 2× Figma export → mean abs diff and per-band report.
- Motion checks: sample `getComputedStyle` / animation `currentTime` in the browser pane; pause all animations and seek to compare elements frame-exactly.
- Headless Chrome's virtual time does **not** advance Web Animations → use the browser pane (with `?snap=`) for animation stills; a paused pane may need a forced repaint (`window.scrollBy(0,1)`).
- Colour strength: CIELAB ΔE of tint vs white (Python), used to match hues.

## Figma
### Source
- Rynora library file `g9krVcnbSc2bs6hUb3xXt5`, node `7436:13342` ("live").

### Handoff file — page "Live tab updates" (`5702:43477`), rebuilt 14 Oct to the FINAL behaviour (handoff link)
File `5QzhFJVR1V3qkZc7EtuI0J`. The earlier documentation section was deleted at the designer's request (to be redone).
Four sections:
- **Live tab · light** (`5725:3185`) — 8 screens, settled state (≈ beat + 1.3 s):
  base (28-1, 3.5) · no-ball (Nb+3) · wide (Wd, neutral) · four (3.6) · six (3.6) · milestone 50 (4.1) · milestone 100 (4.3) ·
  wicket (4.1). Moment screens: CRR / RRR / TAR hidden; `moment-fx` frame behind the header text with a `wash` (token fill
  at 23 / 22 / 24 / 24 / 11 %, alpha-only mask fading 30 % → 100 % of the width) and the number (Roboto Bold 64 / 64, −2,
  token at 82 / 75 / 100 / 100 / 55 %, right edge 20 px in, baseline on the score's: box y 36.1 in the header); marker =
  the ball's own (4 / 6 / W, no F / H). Milestones keep the confetti (pieces over the number removed) and a reference
  sweep layer. Wide / six screens are base + one ball (values from the simulator's rules).
- **Live tab · dark** (`5725:3977`) — a clone with explicit variable mode **dark** on the section (theme, the second
  "theme" collection, team-colors); header markers swapped to the dark set.
- **Ball marker · light** (`5702:45092`) — `ball-marker · light` (`5702:45091`), 13 variants; **Wd / Wd+runs now neutral**
  (same fill / ring / label tokens as Type=0). **Ball marker · dark** (`5725:3157`) — `ball-marker · dark` (`5725:3158`),
  same variants, section in dark mode.
- **Moment colours · light** and **Moment colours · dark** (separate sections, below the markers; dark = explicit dark
  mode) — one card per moment (4, 6, 50, 100, OUT): the final state with numbered pins (1 number, 2 wash) and a legend:
  token, opacity and that mode's hex for each, plus the sweep that passes before the state and, for milestones, the confetti.
- **Confetti · light** / **Confetti · dark** (separate sections, below the colour sections): 1 · asset — component set
  `confetti-piece · light` / `· dark` (Colour = gold / green / silver; 4 × 10 base, radius 0.5, 115° glint gradient bound to
  tokens; exportable as SVG) with a × 10 preview and spec; 2 · motion — a kept-clear diagram + one real burst of the handoff
  link frozen at beat + 0.3 / 0.7 / 1.3 / 2.2 s, built from component instances (data: `figma-handoff/confetti-burst.json`);
  3 · the motion rules table + link to `CELEB.confetti` in the handoff `sim.js`. Lottie not made (on request only).
- **Motion specs · simple** (`5803:4347`, for presenting): the rhythm (5 steps, 3 lanes: commentary · stats · the moment,
  key times 0 / 0.3 / 0.6 / 1.3 / 3.2 / 3.6 s + a sentence to say), one card per event (General · Boundary · Milestone ·
  Wicket: settled mini-header, what it adds, total), and the six numbers to remember.
- **Motion specs · developer detail** (`5728:8858`, right of the simple one; motion is mode-independent, drawn in light): intro + shared rules (t = 0,
  beat ≈ 620 ms, CRR / RRR / TAR aside, marker, wash + number, long chase line), then one block each for Boundary, Milestone
  and Wicket — a timeline (0–3.8 s, beat marked, every layer as a bar) and a table: layer · starts · duration · what moves ·
  easing. Values read from the handoff link's `sim.js`.
- Grey markers' 0.5 px ring: `stroke/default` in both Figma and the handoff code (decided 14 Oct).

### Known differences / caveats
- The published Rynora library has moved on since the source frame was made (header 100 px vs 108, 14/18 type, 13 px uppercase tabs, visible tab underline, bold highlights in commentary, **ligatures off**). The designer chose to **match the prototype**, so the frames carry typography overrides.
- Ligatures cannot be switched on through the plugin API → the 3.4 commentary wraps to 4 lines; toggle Type details → Ligatures manually to match.
- Section **Dev handoff · live tab updates** (`5721:2592`, below the moments section): six cards for the tech team — 1 Start here (prototype links, rules, how pieces stack, open points), 2 Colours (tokens + tint strengths), 3 Ball update, 4 Sweep, 5 Milestone moment, 6 Wicket moment. Timelines use beat = 620 ms. All text/fills bound to Rynora tokens. Built from a helper library stored in figma-console `clientStorage` key `handoffLib`. Source of truth for values remains `docs/SPEC.md` — update both together.

## Tools
- Figma MCP (official) for screenshots/metadata; `get_design_context` timed out on the live frame.
- figma-console MCP (Desktop Bridge plugin) for reading/writing Figma via `figma_execute`. Large results auto-save to a file; decode with Python instead of reading them.
- Claude desktop browser pane for previews; headless Chrome for pixel diffs.
