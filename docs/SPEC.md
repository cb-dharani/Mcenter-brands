# Live tab — update animation · locked specification

Every value below is taken from the shipped code. Colours are Rynora semantic tokens (light values in brackets).
Units: px at 1× on a 393 × 852 frame; times in ms from the **beat** unless stated.

There are **three locked pieces**. They stack: every ball gets the *ball update* (§2); a batter milestone additionally
gets the *milestone moment* (§3); a wicket additionally gets the *wicket moment* (§4).

| Piece | Where it lives | Variant id |
|---|---|---|
| Ball update — "5b · Feed-size chip" | https://cricbuzz-live-tab.vercel.app/#chip-quiet | `chip-quiet` |
| Milestone moment — "Stamp + confetti" | https://cricbuzz-live-tab-moments.vercel.app/#ms-stamp-confetti | `ms-stamp-confetti` |
| Wicket moment — "Red sweep + OUT" (v2) | https://cricbuzz-live-tab-moments.vercel.app/#w-out2 | `w-out2` |

---

## 1. Principles agreed with the designer

1. **The score header is the only animated area.** The rest of the live tab updates instantly, as today — animating more is "visual clutter".
2. **The score stays the hero.** Nothing may compete with it or cover it (the confetti avoids it entirely).
3. **Ball markers look exactly like the commentary feed's markers** — same circle, colours, type. Never invent a second representation of the same data.
4. **Gold/yellow means celebration.** Extras use orange; gold is reserved for fifties.
5. **Subtle but communicative**: "they shouldn't notice the colour, but they should know what has happened."
6. **Equal opacity ≠ equal visibility.** Tint strengths are matched by CIELAB ΔE against white (red is far more saturated than gold, so it runs at a lower opacity for the same visibility).
7. Light mode only for now (dark tokens exist in code but are not in scope).

---

## 2. Ball update (every ball) — `chip-quiet` (5b)

### 2.1 Sequence
| t | What happens |
|---|---|
| 0 (ball) | New commentary row starts easing in (§2.5). |
| beat ≈ 620–650 ms | Score, overs, chase line, CRR, RRR swap **instantly**; the ball marker starts its entrance. |
| beat + 480 | Marker fully in. |
| beat + 1680 | Marker starts leaving. |
| beat + 2100 | Marker gone. |

**The beat** = the moment the sweep's centre would reach the score: `1700 × timeAt((60 + 0.5·W) / (393 + W), ease)` with `W = 0.6 × 393` and ease `cubic-bezier(.45,.05,.55,.95)` → ≈ 0.62–0.65 s. Every variant uses this same rhythm (commentary first, header ~0.6 s later) — the designer liked it in the glimmer variant and asked for it everywhere.

Everything else on the screen (partnership, win %, batter/bowler rows, over summary) swaps instantly at the ball.

### 2.2 Marker placement
- Anchor: a zero-width element after the overs text inside the score row (flex gap 8) → marker starts **12 px** after the overs' right edge.
- Vertically centred on the 28 px score line (top = 4 px inside the row).
- Nothing moves when it appears (zero-width anchor).

### 2.3 Marker visual (identical to the feed marker)
| Ball | Shape | Fill | Text |
|---|---|---|---|
| 0, 1, 2, 3 | circle 20 × 20 | `content/signal/grey` (#F6F7F8) + inset ring 0.5 px `stroke/emphasized` (#D7DDE5) | `content/primary` (#18191B) |
| 4 | circle 20 × 20 | `content/signal/blue` (#0579BC) | `base/white` |
| 6 | circle 20 × 20 | `content/signal/purple` (#A643D6) | `base/white` |
| W | circle 20 × 20 | `content/signal/red` (#E90B37) | `base/white` |
| Wd, Nb, Wd+n, Nb+n | **fully rounded tag**, height 20, padding 0 6, hugs text (Wd 27, Nb 25, Wd+4 38, Nb+3 36 wide) | `tag/content/orange` (#B04E05) | `base/white` |

- Type: Roboto Bold 10 / 12, centred. Circle radius 12 (≥ half → full circle; 10 in Figma).
- Shape language: **circle = what the bat or the wicket did · rounded tag = an extra.**
- One ball = one marker. An extra that carries runs is one tag (`Nb+3`), never two markers.
- Note: `tag/content/orange` is documented for text inside tags; using it as a fill was an explicit designer decision (option "B").

### 2.4 Marker motion
| Phase | Keyframes | Duration | Easing |
|---|---|---|---|
| In | translateY 8 → 0, opacity 0 → 1 | 480 | `cubic-bezier(.22,1,.36,1)` |
| Rest | — | 1200 | — |
| Out | translateY 0 → −8, opacity 1 → 0 | 420 | `cubic-bezier(.55,0,.45,1)` |

No delay after the score (an earlier +0.3 s delay was removed — "confusing").

### 2.5 Commentary entry (all variants)
- New ball row (with its dashed divider) is inserted at the top of the current over group.
- Height grows 0 → full, padding 0 → full, trailing flex gap closed via margin −12 → 0: **460 ms**, `cubic-bezier(.25,.8,.25,1)`.
- Content: opacity 0 → 1, translateY −6 → 0, **360 ms**, delay 140, `cubic-bezier(.2,.8,.2,1)`.
- A new over starts a new group; when an over completes, its over-summary block is inserted above it with the same ease-in.
- If the reader has scrolled into the feed, rows insert instantly and the scroll position is preserved (no jump).
- Feed ball markers: 4 blue, 6 purple, W red; a milestone ball stacks two markers (`4` + `F` / `H`) as the feed already does.

### 2.6 Scoring rules used by the simulator
- Legal ball: +1 ball for team, batter and bowler; odd runs swap strike; end of over swaps strike and bowler.
- `Wd` = +1, `Wd+n` = n+1 wides: not a legal ball, batter not credited, strike changes if n is odd.
- `Nb` = +1, `Nb+n` = 1 + n off the bat: not a legal ball, but the batter faced it and is credited n (4s/6s counted); strike changes if n is odd.
- `W`: batter replaced by the next in (Shreyas Iyer, Hardik Pandya, Rishabh Pant), partnership resets.
- Milestones are **batter only** (50, 100, 150, 200), never team totals.

---

## 3. Milestone moment (batter reaches 50 / 100 / …) — `ms-stamp-confetti`

Replaces the ball update's header behaviour on that ball. Commentary still eases in at 0.

### 3.1 Colours
| Milestone | Token | Use |
|---|---|---|
| 50 | `content/signal/yellow` (#A5660F) — Rynora "Fifty runs" | sweep, stamp, F marker, confetti |
| 100 | `content/signal/green` (#009170) — Rynora "Hundred runs" | sweep, stamp, H marker, confetti |
| silver | `stroke/strong` (#B7C3D1) | 32 % of confetti pieces |
| glint | `base/white` | highlight band on each confetti piece |

(Open point: on a 100 the confetti is green + silver; the designer may prefer gold + silver for every milestone.)

### 3.2 Sweep
- Starts at the ball (t = 0); the beat (≈ 0.62 s) is when its centre reaches the score.
- Band 60 % of header width, solid tint with a symmetric linear fade mask (transparent → 100 % at 50 % → transparent), behind the text.
- Travels from fully off-left to fully off-right in **1700 ms**, `cubic-bezier(.45,.05,.55,.95)`.
- Strength: gold 12.5 %, green 10 % (ΔE-matched to the original brand-green sweep the designer liked, ≈ 8.9).

### 3.3 Marker — global filter "4 → F" / "F only"
The moments link has a filter at the top of its menu; it applies to every milestone.

| Mode | Behaviour | Marker leaves (`outAt`) |
|---|---|---|
| **4 → F** | The run marker (e.g. `4`) enters as in §2.4; at **850 ms** it turns over: scaleX 1 → 0 in 170 ms `cubic-bezier(.5,0,.75,0)`, content swaps to `F` / `H`, scaleX 0 → 1 in 220 ms `cubic-bezier(.22,1,.36,1)`. Rest 2100. | 480 + 2100 = **2580** (gone 3000) |
| **F only** | `F` / `H` marker replaces the run marker. Rest 1200. | 480 + 1200 = **1680** (gone 2100) |

`F` = `content/signal/yellow`, `H` = `content/signal/green`, white text, 20 px circle.

### 3.4 Stamp ("50" / "100")
- Text: the milestone value. Roboto Bold **92 / 92**, letter-spacing −2 px. Widths: "50" ≈ 98 px, "100" ≈ 148 px.
- Position: right 20 px, vertically centred in the score header, **behind** all text.
- Colour: milestone token; layer opacity **9 %**.
- Envelope (exactly in sync with the marker):
  - 0 → 480: scale 1.12 → 1, opacity 0 → 1, `cubic-bezier(.22,1,.36,1)`
  - hold until `outAt`
  - `outAt` → `outAt` + 420: opacity → 0, `cubic-bezier(.55,0,.45,1)`
  - Verified: at every sampled time the stamp and the marker have identical opacity.

### 3.5 Confetti (blast)
A blast seen from inside it — no visible source, random every time, never over the score.

| Parameter | Value |
|---|---|
| Start | beat + 200 ms; per-piece extra delay 0–320 ms |
| Spawn points | 7 × 4 jittered grid over the whole header (each point random within 15–85 % of its cell; y from −10 to header height), skipping the protected zone → ≈ 22–26 pieces |
| Protected zone | score + overs + marker, padded: x from score.left − 10 to (overs right + 48); y from score.top − 8 to score.bottom + 8. No spawns inside; any piece crossing it is fully transparent while inside. |
| Piece | rectangle 3–6 × 7–12 px, radius 0.5 |
| Colour | 68 % milestone token, 32 % silver; face = `linear-gradient(115deg, c 0–34 %, white 50 %, c 66–100 %)` |
| Launch | 72 % in an upward fan (−160° … −20°), 28 % sideways/downward (−10° … 30° or 150° … 190°); speed 70–270 px/s |
| Physics | gravity 560 px/s²; air drag 1.6 /s while rising, 9 /s while falling (≈ 62 px/s face-on drift); simulated at 60 fps, baked into ~16 keyframes |
| Sway (falling) | 5–15 px at 0.8–1.7 Hz, scaled up as fall speed builds |
| Spin | ±200–660 °/s |
| Entry / exit | pops in: scale 0.2 → 1 over the first 6 %; fades over the last 20 % |
| Duration | `min(2300, outAt − 260) − delay` → everything is over before the stamp/marker leave |
| Flutter (inner face, looping) | scaleY 1 → 0.2 → 1, glint position 100 % → 0 %, opacity 1 → 0.8 → 1; 300–580 ms per cycle |
| Randomness | new seed on every milestone |
| Layer | behind the text; clipped to the header |

### 3.6 Feed
The milestone ball's commentary row ends with "That's a fifty for KL Rahul!" (or hundred / 150) and stacks the run marker + `F`/`H`.

---

## 4. Wicket moment — `w-out2` (locked v2)

The milestone treatment, in red, with a text stamp. No confetti, no faces.

| Element | Spec |
|---|---|
| Sweep | Same shape/duration/ease as §3.2; `content/signal/red` at **11 %** |
| Marker | `W` (red circle, §2.3), entrance §2.4, **rest 2100** (same length as the milestone) → `outAt` = 2580 |
| Stamp | Text **`OUT`**, Roboto Bold **80 / 80**, letter-spacing −2 px, ≈ 152 px wide; `content/signal/red`; layer opacity **7 %**; right 20 px, vertically centred, behind text; same envelope as §3.4 (in and out with the marker) |
| Why 80 px | At 60 px `OUT` matched the CRR/RRR/TAR scale and tangled with them; 80 px reads as a watermark like "100". |
| Why 7 % | Red at 9 % was ≈ 50 % louder than the gold stamp (ΔE 9.6 vs 6.4); 6 % matched gold but read faint; 7 % is the clarity compromise. |

v1 (archived in the menu): OUT 60 px, 6 %, red sweep 8.5 %.

---

## 5. Token reference (light)
| Token | Hex | Used for |
|---|---|---|
| `surface/navigation` | #00B48A | status/nav bar |
| `surface/background-variant` | #FFFFFF | live tab background, header |
| `content/primary` | #18191B | score, grey-marker text |
| `content/secondary` / `tertiary` / `quaternary` | #414548 / #6B727B / #87909B | body, labels, chevrons |
| `content/hyperlink` | #0579BC | names, links, "4" in over strip |
| `content/signal/red` | #E90B37 | chase line, W, wicket sweep + stamp |
| `content/signal/blue` | #0579BC | 4 marker |
| `content/signal/purple` | #A643D6 | 6 marker |
| `content/signal/yellow` | #A5660F | 50: F marker, sweep, stamp, confetti |
| `content/signal/green` | #009170 | 100: H marker, sweep, stamp, confetti |
| `content/signal/grey` | #F6F7F8 | 0/1/2/3 marker fill |
| `tag/content/orange` | #B04E05 | extras tag fill |
| `stroke/default` / `emphasized` / `strong` | #E7EAEF / #D7DDE5 / #B7C3D1 | hairlines; grey-marker ring; silver confetti |
| `scrim/positive` | rgba(0,180,138,.10) | the original brand-green sweep (reference strength) |
| `base/white` | #FFFFFF | marker text, confetti glint |
| Team colours (not Rynora) | green/g2 #088C67, blue/b2 #0090FF | win-probability bar (from the Figma file) |
