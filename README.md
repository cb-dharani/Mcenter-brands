# Cricbuzz live tab — update animation

Coded prototypes and documentation for how the Cricbuzz live tab signals a new ball, a batter milestone (50 / 100), a
wicket, and sponsor-branded moments. Designer: Cricbuzz product design. Everything runs in the browser: plain HTML,
CSS and JavaScript, no build step.

## Where to look first
- **Final behaviour (for the tech team):** https://cricbuzz-live-tab-handoff.vercel.app
- **Latest brand integrations:** https://cricbuzz-live-tab-brand-directions.vercel.app (Duracell first, then the six
  brand directions)

All the links below are public and open on a phone or a desktop browser. Each one auto-plays a match: a ball every
5 seconds. Use the bar at the bottom of the phone to switch variants or pause; the ☰ menu lists everything on that link.

## Live links
| Link | What it is | Status |
|---|---|---|
| [Handoff](https://cricbuzz-live-tab-handoff.vercel.app) | The final behaviour, one tab per kind of ball: `#general` · `#boundaries` · `#milestones` · `#wicket` · `#long-chase` | ✅ Final (14 Oct) |
| [Brand directions](https://cricbuzz-live-tab-brand-directions.vercel.app) | Sponsor-branded moments. Duracell (boundaries only), then six directions any brand can use: Ground (Eternal) · Logo + word (Swiggy) · Marker flip (IndiGo) · Logo beside (Angel One) · Sticker (Amul) · Boundary board (MRF), each on all events, plus a Brand / Event colour switch | 🧪 Current brand work |
| [Duracell pitch](https://cricbuzz-live-tab-duracell.vercel.app) | Standalone client pitch: Duracell on fours and sixes (`#boundaries` · `#four` · `#six`), with its earlier rounds in the menu | 🧪 Pitch mock (31 Oct) |
| [Brand ideas](https://cricbuzz-live-tab-brand.vercel.app) | The first brand exploration: ten brands on sixes (e.g. `#eternal-six`) and a mixed match. Kept as it was, since it was shared widely | 📦 Earlier link |
| [Central iteration](https://cricbuzz-live-tab-updates.vercel.app) | Every iteration round before the handoff, with archives | 📦 Working history |
| [Ball update](https://cricbuzz-live-tab.vercel.app/#chip-quiet) | The ball-update marker (5b · feed-size chip) and the variants it was chosen from | 🔒 Locked |
| [Moments](https://cricbuzz-live-tab-moments.vercel.app/#ms-stamp-confetti) | The first milestone (`#ms-stamp-confetti`) and wicket (`#w-out2`) moments | 🔒 Locked, superseded by the handoff |

Useful URL options: `#<variant>` opens a variant; `?snap=<ms>` freezes the screen that long after the first moment
lands (for exact screenshots); `?colour=event` (brand directions) shows event colours instead of brand colours.

## Run it locally
Each build is a folder with its own small no-cache server (Python 3, no installs needed). From the repository root:

```bash
python3 live-tab-brand-directions/.devserver.py 4315 live-tab-brand-directions
```

Then open http://localhost:4315. Use the folder name and a free port for any other build. Opening `index.html` directly
from disk does not fully work: brand logos load with `fetch`, which browsers block for local files.

| Folder | Link | Local port |
|---|---|---|
| `live-tab/` | Ball update | 4310 |
| `live-tab-moments/` | Moments | 4311 |
| `live-tab-v2/` | Central iteration | 4312 |
| `live-tab-handoff/` | Handoff | 4313 |
| `live-tab-brand/` | Brand ideas | 4314 |
| `live-tab-brand-directions/` | Brand directions | 4315 |
| `live-tab-duracell/` | Duracell pitch | 4316 |

Inside each folder: `index.html` (the phone screen + viewer), `screen.css` (screen and animation styles), `sim.js`
(match simulator, variants, every animation), `icons.js`, `assets/`, and, where there were earlier rounds, `archive/`
(each round still playable, with an `ARCHIVE.md`).

## Documentation
- [`docs/README.md`](docs/README.md) — status and the design in one paragraph
- [`docs/SPEC.md`](docs/SPEC.md) — exact values: timings, easings, sizes, colour tokens
- [`docs/HISTORY.md`](docs/HISTORY.md) — every round, what was decided and why
- [`docs/SETUP.md`](docs/SETUP.md) — links, folders, deploy, verification, Figma handoff state

Colours come from Cricbuzz's Rynora token system; the only exceptions are sponsor brand colours, which are the partners' own.

## Other folders
- `assets/` — Cricbuzz logo and the partner brand logos (the designer's source files)
- `figma-handoff/` — comparison images and data used for the Figma handoff
- `motion-studio/` — an earlier, retired launch-video exploration (kept for reference)

## Notes
- **Deploys:** each link is deployed from its folder with the Vercel CLI by the project owner; Vercel is not connected to
  this repository, so pushing here does not change any live link.
- **Not in the repository:** Vercel project links and tokens, installed dependencies, motion-studio's rendered videos and
  a 268 MB third-party 3D asset pack.
- **Confidential:** this repository includes partner logos and a client pitch (Duracell). Keep it internal.
