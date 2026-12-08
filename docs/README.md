# Cricbuzz live tab — update animation

How the live tab tells users "a new ball just landed" — designed and prototyped in code, now moving to Figma.

## Status (13 Oct 2026)
| Piece | Status | Link |
|---|---|---|
| Pixel-perfect live tab (Figma → code) | ✅ done | https://cricbuzz-live-tab.vercel.app/?static |
| **Ball update — 5b feed-size marker** | 🔒 locked | https://cricbuzz-live-tab.vercel.app/#chip-quiet |
| **Milestone moment — stamp + confetti** | 🔒 locked | https://cricbuzz-live-tab-moments.vercel.app/#ms-stamp-confetti |
| **Wicket moment — red sweep + OUT (v2)** | 🔒 locked | https://cricbuzz-live-tab-moments.vercel.app/#w-out2 |
| Figma: screen + marker component set (incl. F / H) | ✅ built | Figma file `5QzhFJVR1V3qkZc7EtuI0J`, page "Live tab updates" |
| Figma: moment mocks — 50, 100, wicket | ✅ built (14 Oct) | same page, section "Live tab · moments" |
| **HANDOFF LINK** — final behaviour: General · Boundaries · Milestones · Wicket · Long chase line | ✅ for the tech team (14 Oct) | https://cricbuzz-live-tab-handoff.vercel.app |
| Central iteration link (every round, archives) | 🧪 working link | https://cricbuzz-live-tab-updates.vercel.app |
| **Brand link** — sponsor-branded moments (Eternal six, idea 1) | 🧪 exploring (16 Oct) | https://cricbuzz-live-tab-brand.vercel.app |
| **Duracell pitch** — boundaries (4 / 6) in the Ground direction | 🧪 pitch mock (31 Oct) | https://cricbuzz-live-tab-duracell.vercel.app |
| Figma: dev handoff (links, colours, ball update, sweep, milestone, wicket) | ✅ built (14 Oct) | same page, section "Dev handoff · live tab updates" |

## The design in one paragraph
On every ball the new commentary row eases in, and ~0.6 s later the score header updates instantly while a small
marker — identical to the commentary feed's ball marker (grey 0/1/2, blue 4, purple 6, red W, orange rounded tag for
extras like `Nb+3`) — rises in 12 px after the overs, rests 1.2 s and leaves. When a batter reaches 50 or 100, a gold
or green sweep crosses the header, the marker turns from `4` into `F`/`H` (or shows `F` only — a global filter), a large
faint "50"/"100" stamp sits behind the stats, and gold-and-silver confetti bursts across the header while never touching
the score. A wicket mirrors that in red: red sweep, `W` marker and a faint `OUT` stamp — no confetti.

## Documents
- [SPEC.md](SPEC.md) — exact locked values: timings, easings, sizes, colours, tokens, physics.
- [HISTORY.md](HISTORY.md) — every round and version, what the designer said, what was decided, archive links.
- [SETUP.md](SETUP.md) — links, folders, local servers, deploy, URL params, verification methods, Figma handoff state.

## Working agreements with the designer
- Work step by step; lock each part before the next.
- Never delete iterations — archive them (still playable) and keep the main view uncluttered.
- Keep the final main link unchanged unless asked; explore on separate variants or links.
- Colours only from the Rynora token system (illustration excepted); match tint strength by ΔE, not opacity.
- Verify every change (measure + frozen frames) before reporting; deploy and confirm the live files.
