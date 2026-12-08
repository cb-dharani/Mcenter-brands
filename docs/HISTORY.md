# Live tab — update animation · version history

Chronological record of every round: what was built, what the designer said, and what was decided.
Nothing was deleted — every retired set is archived and still playable (links below).

**Links**
- Main prototype: https://cricbuzz-live-tab.vercel.app (folder `live-tab/`)
- Main archive index: https://cricbuzz-live-tab.vercel.app/archive/
- Moments prototype: https://cricbuzz-live-tab-moments.vercel.app (folder `live-tab-moments/`)

---

## Phase 0 — pivot (12 Oct 2026)
- An earlier direction (an Instagram/X launch video for Cricbuzz's X integration — tea-shop animation in `motion-studio/x-launch/`) was **dropped** by the designer. Do not resume it unless asked.
- New goal: an animation inside the Cricbuzz **live tab** that tells users the screen has updated when a new ball is posted from the CMS (today everything swaps at once, with no cue).

## Phase 1 — pixel-perfect live tab (12 Oct)
- Source: Figma `rynora` file, node `7436:13342` ("live", 393 × 852).
- Built in HTML/CSS (`live-tab/`), served on localhost, mean pixel error < 1 / 255 vs the Figma export at 2×.
- Fixes the designer asked for: Virat Kohli batter row aligned (it was 9 px off in Figma); light mode only.
- Hosting: Vercel (account cb-dharani), viewable on iOS/Android; iOS uses San Francisco, Android Roboto; on phones the mock status bar is replaced by the real one; Add to Home Screen opens full-screen.
- Android fix: screen height re-measured continuously (Chrome's toolbar/edge-to-edge reported a short height → green gap).

## Phase 2 — signalling a ball update (13 Oct)

### Round 1 — first ideas
Brainstorm: score roll, commentary slide-in, sync line, header sheen, changed-value tint, tweens, haptics.
Designer: focal point is **only the score**; animating other areas is clutter. Picked **score roll** and **header sheen**, plus a North Star: the ball result appears and disappears in the empty space after `28-1 (3.5)`.
Built: Current (instant), Score roll, Header sheen (brand green), North Star Push / Ticker / Label. Auto-playing 18-ball simulator + floating switcher.

### Round 2
- Roll **only the team score** (overs rolling next to it was too much).
- Liked the sheen → combine **sheen + roll**; colour the sweep by ball (4 blue, 6 purple, W red, others grey; 50/100 gold).
- Commentary must ease in smoothly (added for all variants).
- North Star parked.

### Round 3
- Ball-colour sweeps too faint → raised to ~20 %.
- Milestones are batter-only (50/100/150/200). Two milestone treatments: gold replaces the ball colour vs ball colour + gold glint through the score digits.
- **Archived:** `archive/2026-10-13-all-variants/` (9 variants).

### Round 4
- Narrowed to two variants with dedicated loops; sweep reshaped (full-width, bell falloff, 1.3 s) — the old one was "hard-centred, moves like a train".
- **Archived:** `archive/2026-10-13-two-variants-digit-glint/`.

### Round 5
- Sweep too quick/intense. Reference: a slide-to-pay button whose colour trail builds smoothly to the leading edge → comet-shaped sweep, 2.2 s, peak 16 %.
- Digit glint rejected ("nearly invisible"). New pair: **gold sweep** vs **ball colour + glimmer** (streak + twinkles).

### Round 6
- Glimmer preferred; tuned to 1.7 s, peak 20 %, 10 twinkles.

### Round 7
- Gold archived (`archive/2026-10-13-gold-vs-glimmer-comet/`).
- Designer: the **first brand-green sheen** had the right feel; later rounds became "a blue stripe". Sweep reverted to a symmetric 60 %-wide wash, 1.7 s, with per-colour strength matched by ΔE to that green (blue 12 %, purple 9 %, red 8.5 %, gold 12.5 %, grey 22 %).

### Round 8
- Added **Score roll only**, **Score roll · overs on dot ball**, **Ball chip** (ball result in the free space).
- Shared rhythm adopted everywhere: commentary eases in first, header responds ~0.6 s later.

### Rounds 9–10
- Chip coming from the overs side "feels like reading the whole score" → appears in place (bloom).
- Variant 4 split into chip-only versions: **bloom** and **rise** (slides up in, rests, slides up out).
- **Archived:** `archive/2026-10-13-four-variants/`.

### Round 11 — variant 5 chosen
- 5a = chip rise as is. 5b problem: the chip competed with the score.
- Constraint: **the marker must look exactly like the feed's marker.** Grey 0/1/2 markers are an intentional new addition (the feed will get them too).
- Built 5b-1 (feed-size 20 px, after the score) and 5b-2 (badge on the over number). Extras with runs initially shown as two markers side by side.

### Round 12
- 5b-2 deleted; 5b-1 now appears **with** the score (no delay).
- Two markers for one ball confused users; gold for extras read as celebratory.
- **Archived:** `archive/2026-10-13-chip-options/`.

### Rounds 13–14 — marker decisions
- Grey marker ring stays **0.5 px** (1 px tried and reverted).
- Extras = **one fully rounded tag** (`Wd`, `Nb`, `Wd+4`, `Nb+3`), filled `tag/content/orange`.
- Square-marker iteration added for comparison (every marker a 4 px-corner rectangle).
- **5b FINAL** (`chip-quiet`). The main link is not to be changed unless asked.

### Round 15 — freshness
- Silver background wash on every ball tried (stroke/strong 30 %, plain fade; a centre streak was rejected) → then moved to a silver **text shine** through the score/overs glyphs.
- Concern: the rising chip resembles a competitor's; ideas for something fresher.
- **Archived:** `archive/2026-10-13-5b-silver-sheen/`.

### Round 16
- Built **Score takes the ball colour** (no marker; score tinted, fades back by 1.8 s) and **Marker joins the over count** (marker slides into the over number, the over ticks; extras fade in place).

Main link today (unchanged since): Sheen + roll · glimmer, Score roll only, Score roll · overs on dot ball, Ball chip · bloom, 5a rise, **5b feed-size chip (final)**, 5b + text shine, Score takes the ball colour, Marker joins the over count, 5b square markers.

## Phase 3 — moments: milestones and wickets (13 Oct, separate link)
Kept on a separate project (`live-tab-moments/`) so the main link stays light. Everything sits on top of 5b.

### Moments v1
- Milestone marker: **B · 4 then F** (run marker flips to F/H) and **C · F only**.
- Celebrations (gold/green sweep + one effect): stadium wave, applause ripple, ticker tape, floodlight flare, milestone stamp, ripple + stamp.
- Wickets: sinking red wash, wicket digit drops, lights dim, bails fall, slow fade-in, sink + drop.
- Earlier twinkles read as "AI sparkle" → avoid four-point stars.

### Milestone iterations → LOCKED
1. Designer liked the **stamp**, not the ripple → **Stamp + confetti** (stadium confetti paper references; gold + silver; "subtle, not bombarding").
2. Shinier paper (white glint band), slightly faster fall, stamp synced with the marker, confetti inside that window.
3. "95 % there": fall ~1.7–2.2 s, 24 pieces.
4. "Falling from the top isn't right — it should be a blast": two corner cannons with physics (rise light-drag, fall heavy-drag).
5. "Still planned, and must not disturb the score": pops in all over the header, random directions, no visible source, protected zone around the score. **Locked.**

### Wicket iterations → LOCKED
1. Moments v1 wicket set retired: "missing the emotional connector". **Archived:** `live-tab-moments/archive/2026-10-13-moments-v1/`.
2. Direction: sad mirror of the milestone — red sweep + W + a faint sad expression in the stamp's spot, red only, no emoji. Built line-drawn faces (sad, droop, tear, sigh, OUT-face). Rejected: "blunt pen line, no character". **Archived:** `moments-v2-line-faces/`.
3. Character faces after kawaii expression references (no head outline, glossy eyes, hatched blush), very faint, never first in / last out; "stamp only" version added. **Archived:** `moments-v3-character-faces/`.
4. Final direction: **no faces or drama — exactly the milestone treatment in red with an `OUT` text stamp.**
5. `OUT` too big at 92 px → 60 px; red was ~50 % louder than gold at equal opacity → 6 %.
6. At 60 px `OUT` tangled with the stats → **v2: 80 px, 7 %, red sweep 11 %. Locked.** v1 kept in the menu's Archives.

### Moments menu (final structure)
Filter on top (4 → F / F only, applies to everything) · Milestone celebration: Stamp + confetti (locked) · Wicket: Red sweep + OUT (locked) · divider · Archives (every other variant + links to moments v1/v2/v3).

## Figma handoff (13 Oct, started right after 5b was finalised; in progress)
See `SETUP.md` → Figma. Built: the screen, two 5b marker states (after a four, after Nb+3) and the `ball-marker` component set.
14 Oct: F/H marker variants, the three moment mocks (50, 100, wicket), the 8 px gap fix and a six-card dev-handoff section were added.

## Central link — v2 iterations (14 Oct)
New link https://cricbuzz-live-tab-updates.vercel.app (`live-tab-v2/`): one loop with every kind of ball
(`1, 4, [4 → 50], 0, 6, W, Nb3, [6 → 100], 2, 4, W, 6`). The two older links stay as they are.
Designer's three updates, tried on the v2 set (the locked behaviour is replayed unchanged as "Locked behaviour"):
1. **No 4 → F flip** — the header marker keeps the ball's data (4 / 6 / 1); rest 2100 so it leaves with the milestone.
2. **Prominent milestone on the right** — CRR / RRR / TAR fade out on the beat (200 ms) and back after the milestone leaves (360 ms). Iterations: **A** stronger stamp (same 92 px stamp at 25 %, ΔE ≈ 18 vs 6.4 locked) · **B** solid 50 / 100, 36 px, milestone token · **C** solid number 28 px + "KL Rahul · 31 balls". Sweep + confetti kept; confetti also keeps off the B / C board.
3. **4s and 6s get a subtle sweep** in their colour — blue 7.4 %, purple 5.6 % (ΔE ≈ 5.5; milestone gold ≈ 8.9). Menu toggle: *Sweep* or *Sweep + stamp* (faint 4 / 6 stamp, blue 5.4 %, purple 4 %, ΔE ≈ 4).
Wickets unchanged (OUT v2) in every variant.

### Round 2 (14 Oct) — menu cut to four items
Designer: stamp still too subtle and should sit on a gold wash; stats overlapping the stamp's fade "looks ugly" — bring them
back instantly once it has gone; 4/6 sweep invisible — make it as visible as the milestone sweep; menu should show only what's active.
- **Milestone** (`#milestone`): no flip · wash in the milestone token building from 30 % of the width to the right edge
  (16.5 %, ΔE ≈ 12) · 92 px stamp at 50 % (ΔE ≈ 37) · CRR / RRR / TAR fade out on the beat (200 ms) and snap back the
  instant the stamp reaches 0 (beat + 3000) · sweep + confetti kept.
- **Boundary** (`#boundary`): 4 / 6 sweep at milestone strength — blue 12 %, purple 9 % (the ΔE-matched tones); no stamp.
- **Locked behaviour** (`#locked`) and **Wicket · final** (`#wicket`) unchanged. Focused loops: moment every 2nd ball.
- The 4/6 "Sweep / Sweep + stamp" toggle was removed. First v2 set archived: `live-tab-v2/archive/2026-10-14-v2-first/`.

### Round 3 (14 Oct) — "98 % there"
- **Milestone**: number fully solid (milestone token at 100 %); wash raised to 24 % (ΔE ≈ 17 at the right edge) so it
  sits right with the solid number; confetti now keeps off the number as it does the score. Stats still snap back the
  instant the number has gone.
- **Boundary**: designer meant the *locked milestone treatment* for 4s / 6s → sweep (blue 12 %, purple 9 %) **plus** a faint
  4 / 6 stamp (92 px, blue 8.6 %, purple 6.4 % — ΔE ≈ 6.4, same as the locked gold stamp), in and out with the marker (rest 1200).
- Round 2 archived: `live-tab-v2/archive/2026-10-14-v2-round2/`.

### Round 4 (14 Oct)
- **Milestone start "hiccup" — cause and fix.** On the beat three things clashed: CRR / RRR / TAR swapped to new values
  and *then* started fading; the solid number scaled in on top of them while they were still visible; and the fade's
  easing was set on the whole 3 s animation instead of the 200 ms fade, so it dragged on for ~0.3 s. Now the stats fade
  out in the 200 ms **before** the beat (`STATS_LEAD`, own easing `cubic-bezier(.55,0,.45,1)`), are fully gone when the
  score, marker, wash and number arrive together, and swap values unseen. Verified frame by frame: no overlap.
- **Boundary stamp** stronger: blue 14 %, purple 10.5 % (ΔE ≈ 10.5; was 6.4).
- **8 px white band under the nav bar removed** on the central link (header 120–228, feed content from 221), matching Figma.
  The older links still have it. Round 3 archived: `live-tab-v2/archive/2026-10-14-v2-round3/`.

### Round 5 (14 Oct)
- **Milestone entrance slowed** ("smooth, but too fast"): stats fade over 320 ms before the beat (`cubic-bezier(.45,0,.55,1)`);
  number + wash enter over **720 ms** with a gentler `cubic-bezier(.33,1,.68,1)` and scale 1.06 → 1 (was 480 ms,
  `(.22,1,.36,1)`, 1.12). The number is at 50 % at 150 ms (was ~70 % by 100 ms) and settles at ~650 ms. Exit unchanged.
- **Boundary stamp** "a bit stronger" (designer's choice): blue 28 %, purple 21 % (ΔE ≈ 20.7, about 2× round 4).
  Round 4 archived: `live-tab-v2/archive/2026-10-14-v2-round4/`.

### Round 6 (14 Oct) — MILESTONE LOCKED, boundary approved
- **Locked: Milestone** (`#milestone`) as in round 5. **Approved: Boundary** (`#boundary`) — sweep + 4 / 6 stamp (28 % / 21 %)
  behind the stats. Snapshot of the lock: `live-tab-v2/archive/2026-10-14-v2-round5/`.
- New variant **Boundary · stats aside** (`#boundary-aside`): CRR / RRR / TAR step aside exactly like the milestone
  (320 ms fade before the beat, snap back the instant the stamp has gone, beat + 2100) so the 4 / 6 shows alone, a little
  stronger: blue 36 %, purple 26 % (ΔE ≈ 26.5).
- New variant **Long chase line** (`#long-chase`): every ball type mixed (ALL_LOOP) with the locked/approved set; the red
  line gets "· Match reduced to 18 overs a side, DLS target revised to 189" → wraps to ~1½ lines (2nd line 192 / 377 px).
  The header grows by one line (108 → 128) and the feed moves down with it. Found: the solid stamp touched the first red
  line → in this layout every stamp drops 8 px (`.long-need .fx-stamp`), digits now clear the text.
- Menu: Locked (Milestone · Boundary · Wicket) · New variants (Boundary · stats aside · Long chase line) · Earlier links
  (old locked set with the 4 → F flip, rounds 2–5, older links).

### Round 7 (14 Oct)
- **Boundary · stats aside**: 4 / 6 "prominent but not intense" → 1.5× stronger: stamp blue 55 %, purple 39 % (ΔE ≈ 39.7,
  was 26.5); the sweep raised by the same 1.5× for this variant only — blue 18 %, purple 13.4 % (`t-four-x` / `t-six-x`).
  The approved boundary is unchanged. Round 6 archived: `live-tab-v2/archive/2026-10-14-v2-round6/`.

### Round 8 (14 Oct)
- **Boundary · stats aside**: still "faint, washed out" → the ΔE metric dropped for this one (designer: "forget the metric").
  4 / 6 at a clean mid-level colour, about halfway to the solid milestone: blue 80 %, purple 72 % (purple a touch lower,
  being the more saturated hue). Sweep for this variant raised ~1.4× again: blue 25 %, purple 19 %.
  Round 7 archived: `live-tab-v2/archive/2026-10-14-v2-round7/`.

### Round 9 (14 Oct)
- **Boundary · stats aside** re-built on the **milestone recipe**, one notch quieter ("the sweep and the number weren't
  going together"): approved sweep (blue 12 %, purple 9 % — already milestone-equivalent) + a wash building to the right
  at ~80 % of the milestone's (blue 18.6 %, purple 13.9 %, ΔE ≈ 13.8 vs 17.3) + a **solid** 4 / 6 with the milestone's
  720 ms soft entrance. Stats step aside / snap back as for the milestone. Window: rest 1200 (shorter than a milestone).
  Round 8 archived: `live-tab-v2/archive/2026-10-14-v2-round8/`.

### Round 10 (14 Oct)
- **Boundary · stats aside** — "number too bright, background too subtle". Measured the locked milestone's balance: the
  number stands out from its wash ~3× as much as the wash stands out from white (ΔE gold 59 / 17 = 3.4, green 2.6).
  Round 9 was off (blue 3.9, purple 6.2). Matched to ≈ 3.0: wash at milestone level — blue 23 %, purple 22 % — number
  solid for 4, **85 % for 6** (the most saturated hue). Round 9 archived: `live-tab-v2/archive/2026-10-14-v2-round9/`.
- Testing note: with the browser pane hidden, Web Animations don't advance, so a previous moment's wash can linger in
  frozen test frames; in real playback it's removed 2.1 s after its ball.

### Round 11 (14 Oct)
- **Boundary · stats aside — order.** Designer: in the milestone the sheen seems to come first and the 50 stays on the
  right; in the boundary the 4 / 6 came first and the sheen travelled alongside. Cause: both numbers started on the beat,
  but the boundary's left at beat + 1680, only ~0.6 s after the sweep exits (beat + 1080) — the sweep filled most of its
  life. The milestone's stays ~1.5 s after the sweep.
  Fix: the 4 / 6 + wash now emerge as the sweep's peak reaches them (x ≈ 300 → ~0.39 s after the beat, measured 1023 ms
  after the ball) and stay until beat + 2580 (+420 out), like the milestone; marker rest 2100 to keep them company; stats
  hidden until the number has gone (measured: number gone and stats back at 3.64 s). Milestone untouched.
  Round 10 archived: `live-tab-v2/archive/2026-10-14-v2-round10/`.

### Round 12 (14 Oct) — why the boundary didn't read like the milestone
Colours ruled out (measured: sweep ΔE 8.9 for gold / blue / purple, sweep : wash ≈ 0.5, equal chroma). The difference is
choreography: the milestone's number arrives on the beat AND holds ~1.5 s after the sweep has left, and its confetti
fills the whole header from beat + 0.2 s, bridging the sweep's path and the number. Round 10 had the arrival but not the
hold; round 11 the hold but a late arrival; neither has the bridge. Two candidates, side by side:
- **Boundary · stats aside** (`#boundary-aside`): milestone choreography 1:1 minus the confetti — number + wash on the
  beat, marker rest 2100, all out at beat + 2580 (+420).
- **Boundary · sheen lands** (`#boundary-land`): one gesture replaces the bridge — the band travels in from off-left and
  comes to rest right-aligned (1600 ms, cubic-bezier(.5,0,.2,1)), then fades (1000 → 1700 ms) into the wash; score + marker
  update as its centre crosses the score (0.59 s); 4 / 6 + wash start as its centre reaches x 200 (0.87 s) and are fully
  in as it settles; out at beat + 2580. Measured live: sheen 0, stats fade 0.28 s, score 0.59 s, number + wash 0.87 s.
  Round 11 archived: `live-tab-v2/archive/2026-10-14-v2-round11/`.

### Round 13 (14 Oct)
- Designer preferred **Boundary · stats aside** but the moving sweep still felt separate → **removed the sweep** from it.
  Now on the beat (0.63 s, measured) the score + marker update and the blue / purple wash (23 % / 22 %) + solid 4 / 6
  (100 % / 85 %) appear with the 720 ms soft entrance while CRR / RRR / TAR step aside; out at beat + 2580 (+420), stats
  snap back. "Sheen lands" moved to Earlier. Round 12 archived: `live-tab-v2/archive/2026-10-14-v2-round12/`.

### Round 14 (14 Oct)
- **Boundary · stats aside (no sweep) approved** — "perfect". Snapshot: `live-tab-v2/archive/2026-10-14-v2-round13/`.
- New **Wicket · stats aside** (`#wicket-aside`): the same behaviour, in red — no sweep; on the beat (0.63 s, measured)
  W marker + red wash + solid OUT (80 px, as locked) appear with the 720 ms soft entrance while CRR / RRR / TAR step aside;
  out at beat + 2580 (+420), stats snap back. Colours balanced to the same ratio as the 6 (number vs wash ≈ 3.1, red being
  the most saturated hue): wash 20 %, OUT 80 %.

### Round 15 (14 Oct)
- **Wicket · stats aside** "too intense, red bleeding off the screen" → calmer than the milestone: red wash 11 % (was 20 %),
  OUT 55 % (was 80 %). Round 14 archived: `live-tab-v2/archive/2026-10-14-v2-round14/`.

### Round 16 (14 Oct)
- **Wicket · stats aside**: intensity approved; OUT felt too big for a three-letter word → **80 → 64 px** (measured 120 px
  wide, right edge at 373 — between "50" 98 and "100" 148 at 92 px). Colours unchanged (wash 11 %, OUT 55 %).
  Round 15 archived: `live-tab-v2/archive/2026-10-14-v2-round15/`.

### Round 17 (14 Oct)
- OUT size approved (64 px). It "hung in the middle" → the big word now sits on the **score's baseline** (bottom line of
  "29-2" / "33-1") in both stats-aside variants: OUT and 4 / 6. Measured: score baseline 210, OUT 210, 4 209.5 (screen px).
  Done by measuring both baselines with zero-size inline probes and moving the stamp's `top`. The locked milestone
  (50 / 100, vertically centred) is unchanged. Round 16 archived: `live-tab-v2/archive/2026-10-14-v2-round16/`.

### Round 18 (14 Oct)
- **Wicket · stats aside: final** (kept as is — OUT 64 px, wash 11 %, OUT 55 %, on the score baseline).
- **Milestone**: 50 / 100 "too big" → **92 → 64 px** (the same height as OUT; "50" now 69 px wide) and **on the score's
  baseline** like OUT and 4 / 6 (measured: score 210, 50 210). Confetti still keeps off it (0 pieces over the number).
  Colours unchanged for now (wash 24 %, number 100 %) — designer to say if colour iterations are needed.
  Round 17 archived: `live-tab-v2/archive/2026-10-14-v2-round17/`.

### Round 19 (14 Oct) — MILESTONE LOCKED
- **Milestone locked** at round 18 (50 / 100 at 64 px on the score baseline). Snapshot:
  `live-tab-v2/archive/2026-10-14-v2-round18-milestone-locked/`.
- **Boundary · stats aside**: 4 / 6 → 64 px on the score baseline (like the milestone); the **sheen is back, quick and
  merging** ("our differentiator"): a 900 ms band, cubic-bezier(.4,0,.2,1), timed to cross the score on the beat
  (measured: starts 0.33 s, crosses ≈ 0.63 s = beat), decelerates to rest right-aligned and fades (450 → 900 ms of its
  run) into the wash while the 4 / 6 rises — at beat + 0.17 s the number is 54 % in with the band at x ≈ 200, by beat + 0.6 s
  the band is gone and the wash + number are full.
- Baseline alignment made sub-pixel (probe rects, entrance scale undone) — 4 / 50 / OUT all at 209.99 vs score 210.

## Handoff link (14 Oct) — https://cricbuzz-live-tab-handoff.vercel.app
Boundary (round 19) approved. A clean link for the tech team (`live-tab-handoff/`), the final behaviour only, one
dispatcher for every ball (`finalBall`): milestone → 50 / 100 moment · W → wicket moment · 4 / 6 → boundary moment ·
anything else → the 5b marker. Menu (plain names): **General** (0, 1, 2, 3, Wd, Nb, extras with runs) · **Boundaries** ·
**Milestones** · **Wicket** · **Long chase line** (every event, chase line on 1½ lines). No Figma-compare toolbar, no
archives. Verified live: each event fires its own treatment, no errors.
Final behaviour:
- Every ball: commentary row eases in; ~0.62 s later the header updates and the feed-size marker rises in after the overs.
- 4 / 6: quick sheen (900 ms, crosses the score on the beat, settles into the wash) · CRR / RRR / TAR step aside ·
  blue 23 % / purple 22 % wash to the right · solid 4 (100 %) / 6 (85 %) at 64 px on the score baseline · out at beat + 2580.
- 50 / 100: gold / green sweep · stats aside · wash 24 % · solid 50 / 100 at 64 px on the score baseline · confetti.
- Wicket: no sweep · stats aside · red wash 11 % · OUT 55 % at 64 px on the score baseline.
Not yet updated: the Figma dev-handoff section still documents the earlier locked set.
- Handoff tweak (14 Oct): 4 / 6 number a step below the milestone's solid number — **4 82 %, 6 75 %** (was 100 / 85; 6 briefly 70 %);
  wash unchanged. **Dark mode on**: the page follows the system theme live (`prefers-color-scheme`, Rynora `.dark`
  tokens; `?theme=light|dark` still forces one); viewer switcher uses surface/container + stroke/default in dark.
  Tint strengths are the light-mode values — not yet tuned for dark.
- Handoff tweak (14 Oct): **wides are neutral** — Wd / Wd+n use the 0-1-2-3 marker colours (content/signal/grey fill,
  stroke/emphasized ring, content/primary text) in the same rounded tag shape; **no-balls keep the orange tag**.
  (Figma `ball-marker` Wd / Wd+runs variants still orange — update with the Figma pass.)
- Handoff tweak (14 Oct): grey markers' 0.5 px ring → **stroke/default** (matches Figma; was stroke/emphasized in code).
  **Theme toggle** in the variant menu: Light · Dark — opens on whatever the system uses (and follows it live) until a pick, which is remembered
  per device (`localStorage` "livetab-theme"); `?theme=` still forces one.

## Brand link (16 Oct) — https://cricbuzz-live-tab-brand.vercel.app
New backlog (designer, 16 Oct), taken one at a time: **1 branding for 4 / 6 / OUT** (priority) · 2 celebrations for
partnership and team milestones · 3 the same animation work for web.
Brand link = `live-tab-brand/` (copied from `live-tab-handoff/`), Vercel project `cricbuzz-live-tab-brand`, local port 4314.
Partner for testing: **Eternal** — logo `assets/icon/Eternal_idBI1dd383_1.svg` (copied as `live-tab-brand/assets/eternal-logo.svg`
with fills → currentColor), brand colour **#0A0A0A** (given by the designer; = the logo's fill).
- **Idea 1 · `#eternal-six`** (the designer's idea): the locked boundary six re-inked in Eternal black — marker rises as a
  black ball with a white 6 · the sheet (900 ms swift sheen) in black at 10 % · black wash 25 % · the 6 at 64 px on the
  score baseline as a black gradient (100 % → 55 % top to bottom) with one white glint (700 ms, from beat + 504 ms) ·
  CRR / RRR / TAR step aside as usual · on top of the 6 a lock-up "Six delivered by" (t10, content/tertiary) + Eternal
  logo (12 px tall), right-aligned with the 6, 6 px above its cap top, in 140 ms after the 6 and out with it.
  Strengths ΔE-matched to the locked purple six (sheet 9 % → 10 %, wash 22 % → 25 %, number 75 % → 82 % ≈ gradient average).
  Dark mode: brand ink flips to base/white (marker white with a black 6, white wash / 6 / logo).
- `#six` = the locked boundary six, unbranded, for comparison. Loop: 1, 6, 0, 6, 2, 6.
- Debug: the preview pane, when hidden, never starts WAAPI animations — seek them by hand (pause + currentTime) for stills.
- **Round 2 · `#eternal-six`** (16 Oct; round 1 archived at `archive/2026-10-16-eternal-round1/`, listed in the menu):
  the brand colour moves from the 6 to the ground. **Ground**: solid brand black on the right, fading progressively to the
  left (milestone-wash shape at full strength): clear left of 30 % of the width (x 118), solid from 80 % (x 314). It is
  1.5 × the header (25 % overhang each side) and slides forward −15 % → 0 (≈ 86 px) with the 6's entrance (720 ms,
  MS_IN_EASE), so its right edge stays covered throughout; out with the 6 at beat + 2580. **The 6**: solid white
  (base/white) on it, 64 px on the score baseline. **Logo**: Eternal, white, 16 px tall (73 px wide), right 20, on the
  chase line's row (vertically centred on it), in 80 ms after the line. **Chase line** steps aside like CRR / RRR / TAR
  (320 ms before the beat, snaps back after) and **"Every six, delivered by Eternal"** (t14m, brand ink) takes its place.
  Marker unchanged (black ball, white 6); the 10 % black sheet still passes first. Dark mode: inverted (white ground,
  black 6 + logo, white line).
- **Round 3 · `#eternal-six`** (16 Oct; round 2 archived at `archive/2026-10-16-eternal-round2/`). Designer: "it's almost
  there" — (1) the black didn't feel progressive (clear zone + ramp + solid plateau read as separate parts), (2) a sponsor
  expects it to stay longer.
  - **Ground = one even fade from the left edge to the right edge**, no clear zone and no plateau: 20 mask stops computed so
    CIELAB L* = 100 − 97.3 · f^2.1 (f = 0 … 1 across the header) — full brand black only at the right edge. Measured on the
    rendered frame (every 5 %): 99 · 99 · 99 · 98 · 96 · 95 · 92 · 89 · 86 · 81 · 77 · 72 · 67 · 61 · 55 · 47 · 40 · 31 · 23 · 14 · 4
    (target within ≈ 1 L*). Score sits on L* ≥ 98, marker ≈ 91, logo 47 → 13, the 6 31 → 13.
  - **Held 1 s longer**: `BRAND_OUT_AT` = 480 + 3100 → everything (marker, ground, 6, logo, Eternal line) leaves at
    beat + 3580, fully gone at beat + 4000; chase line + CRR / RRR / TAR snap back then (was + 2580 / + 3000). Fits the 5 s loop.
- **Pause freezes the screen** (brand link, 16 Oct): Pause used to stop only the ball loop while the moment kept playing.
  Now every simulator timer runs on a pausable clock (`clock` in `sim.js`, shadowing setTimeout / clearTimeout) and Pause
  also pauses every running animation, so the header holds the exact frame (e.g. the end state) until Play, which carries
  on from that frame. Space bar still toggles. Brand link only — the handoff and central links are unchanged.
- **Round 4 · `#eternal-six`** (16 Oct; round 3 archived at `archive/2026-10-16-eternal-round3/`). Designer: the fade was
  still white-dominated with the black only at the very end; spread the darkness left, roughly 60 % of the way, with an
  intense black from about the Squads tab onward.
  - Ground = S-curve in lightness: L* = 100 − 97.3 · smoothstep((f − 0.22) / 0.64) — white until 22 % of the width, brand
    black from 86 %, zero slope at both ends (no edges). Measured on the rendered frame (every 5 %):
    99 · 100 · 100 · 100 · 100 · 99 · 96 · 90 · 82 · 71 · 59 · 50 · 38 · 28 · 20 · 11 · 6 · 4 · 4 · 3 · 3 (target within 2).
  - Reads: score 100, marker ≈ 94, end of the Eternal line ≈ 63 (black text ≈ 6.7 : 1), under Squads (≈ 58–78 %) 38 → 6,
    logo 9 → 3, the 6 on full black. Timing, logo, line and pause unchanged.

### Brand ideas — one system, many brands (16 Oct)
Designer: no three-tier model (every brand would need three behaviours to build and to learn) — one decently delightful
behaviour per brand. Visualise every idea before accepting / rejecting. Brands + colours given by the designer (logos in
`assets/all assets/`, copied to `live-tab-brand/assets/brands/`, SVG preferred): Swiggy #FF5200 · Angel One #20307F ·
Rapido #F9C935 · Asian Paints #FCB017 + #ED2F24 · MRF #ED1C24 · Amul #E31B00 · Coca-Cola #F40000 · IndiGo #28348A ·
PhonePe #361968 + #C3A0EC. Decisions (asked): placeholder lines; raster logos used as-is (Angel One JPEG, MRF 138 px PNG);
pairing below, all on sixes. Eternal round 4 archived first (`archive/2026-10-16-eternal-round4/`); same behaviour stays as
"Eternal – Black ground".
- **System** (`sim.js` → KITS / IDEAS / BRAND_FX): a brand is a kit (colours, logo files, line); the kit's colours ride on the
  header as `--b-*-l / -d` CSS variables. Every brand moment = the locked boundary re-inked (sheet, wash, number, marker,
  stats aside, held to beat + 3580) + one signature piece. Sweep / wash ΔE-matched per colour to the purple six
  (e.g. Swiggy 10 / 24 %, IndiGo 11 / 26 %, Rapido 11 / 28 %, MRF 9 / 22 %); the number is **solid** brand colour (ΔE-matched
  reds read pink); Rapido's 6 / marker text in its black (yellow is 1.6 : 1 on white); dark mode: IndiGo / Angel One number
  white, PhonePe lavender, Eternal inverts; recoloured single-colour wordmarks go white in dark.
- Logo handling: SVG `<style>` classes flattened to inline fills (shared `.st0` would cross-colour inlined logos); crops of
  lock-ups by viewBox (PhonePe symbol / wordmark, IndiGo wordmark / symbol); Angel One JPEG → colour-to-alpha + split into
  symbol and wordmark at runtime (canvas).
- Variants (menu "Brand ideas · on sixes"): `#eternal-six` Eternal – Black ground · `#cocacola-ground` Coca-Cola – Ground
  (white script 20 px) · `#swiggy-colour-sheet` (orange sheet + wash 24 %, full-colour logo 18 px, line in content/primary) ·
  `#phonepe-brand-ball` (marker = the PhonePe circle; wordmark 12 px slides in beside it; chase line untouched) ·
  `#indigo-ball-seal` (6 marker flips at 850 ms to the plane symbol, 14 px white; line "Every six takes off with" + wordmark) ·
  `#angelone-tagline` (symbol · words · wordmark wipe in left → right over 700 ms) · `#rapido-rolling-name` (pill 24 px, letters
  roll up into it rightmost first, 500 ms, 50 ms stagger; black 6 on yellow wash) · `#asianpaints-filled-6` (6 lands as a red
  outline, paint rises bottom-up yellow → red over 900 ms; logo 16 px) · `#amul-watermark` (blackletter wordmark 64 px at
  16 % behind the solid red 6, slides in 14 px) · `#mrf-over-tag` (badge 20 px beside the score after the marker's spot,
  ×2 / ×3 per six, leaves when the over ends) · `#mixed-match` (PhonePe 4s, Coca-Cola 6s, Asian Paints 50 / 100, wickets
  unbranded) · `#six` unbranded reference.
- Fixed in passing: round 2's ground clean-up call had been swallowed by a comment (layers piled up invisibly).

### Brand ideas · round 2 (16 Oct) — designer's notes applied in place (round 1 archived: `archive/2026-10-16-brand-ideas-round1/`)
- **Swiggy – Swiggy ka 6**: logo (24 px) with "ka" (16 px medium, content/primary) centred under it, the pair centred on the
  6's digits, 12 px left of it — reads "Swiggy ka 6". Logo above the 6 removed.
- **PhonePe – Ball → symbol**: the 6 marker turns over at 850 ms to the PhonePe circle alone (no wordmark); the full logo
  (16 px) sits above the 6 on the chase line's row; the chase line itself stays.
- **IndiGo – Ball → seal**: + the full logo (14 px, navy; white in dark) above the 6; the line is now "Every six takes off"
  (the logo names the brand).
- **Angel One**: line "Angel One ka super six" (wipe); symbol (28 px) + wordmark (17 px) side by side beside the 6, centred on it.
- **Asian Paints**: the outlined 6 showed seams — Roboto's 6 is built from overlapping contours and text-stroke traces them.
  No outline now: the empty 6 is a 30 % brand-yellow tint and the paint rises through it.
- **Amul watermark and MRF over tag discarded** (a brand won't accept a faded logo with the 6 over it; MRF tag disliked).
  Replaced by two **templates** — ideas any brand from any category can take as-is:
  - **Template A · Sticker** (`#amul-sticker`): the one-colour logo in white on a plate in the brand colour (6 × 10 padding,
    8 px radius, 2 px base/white edge), tilted −6°, slapped on beside the 6 (scale 1.7 → 1, −16° → −6°, overshoot, 460 ms).
  - **Template B · Boundary board** (`#mrf-boundary-board`): the chase line's row becomes a full-width 28 px strip in the
    brand colour — the perimeter LED boards a six flies over — flipping in (rotateX −90° → 0, 420 ms) with logo + line
    running right → left at 36 px/s; flips out at the end.
- Designer on Rapido: "very generic" — left unchanged.

## Brand directions link (17 Oct) — https://cricbuzz-live-tab-brand-directions.vercel.app
`live-tab-brand-directions/` (copied from `live-tab-brand/`), Vercel project `cricbuzz-live-tab-brand-directions`, local 4315.
The brand link stays as it was (shared widely — designer asked not to replace it).
Designer's **final six directions** (templates — any brand, any category): 1 Ground (Eternal: brand ground, logo above the
number, promo line, marker colour) · 2 Logo + word (Swiggy: logo + "ka" beside the number) · 3 Marker flip (IndiGo: marker
turns into the symbol, logo above) · 4 Logo beside (Angel One: logo alone beside the number) · 5 Sticker (Amul: logo plate
slapped on with motion) · 6 Boundary board (MRF: to be refined if a client picks it). PhonePe, Rapido, Asian Paints, Coca-Cola,
mixed match dropped from this link (still on the brand link).
- **Tabs**: a bar above the phone (desktop) — the six directions, then events (All · Boundaries · Milestones · Wicket) and
  the colour switch; the menu sheet has the same (6 groups × 4 items + an unbranded reference). Old brand-link hashes map
  to the matching direction. Loops: all = 1, 4, 0, 6, 1, 50, 2, W, 1, 100.
- **Every event** (`brandEvent` in sim.js): stats + chase line step aside, promo line in its place ("six" swapped for the
  event's word; wickets: "Wicket, presented by <brand>"), the direction's pieces, all held to beat + 3580.
  - 4 / 6: quick sheen (900 ms) · wash · number · marker.
  - 50 / 100: the celebration stays — full sweep (1700 ms) landing on the beat, wash, solid number, confetti (milestone
    colour 45 % · brand colour 30 % · silver 25 % in brand colours), kept clear of the number and every brand piece.
  - Wicket: stays the emotional red moment in both modes — no sweep, red wash 11 %, OUT red 55 % (solid on a ground), red W
    marker (the flip direction still turns it into the brand seal); the brand only adds its own pieces.
  - Pieces beside the number shrink to fit wide numbers (100, OUT) so they never reach the marker's spot (Angel One → 88 %).
- **Colour switch** (the designer's open question — e.g. MRF red on everything vs red = OUT): "Brand colours" (default —
  marker, sweep, wash, number in the brand colour on 4 / 6 / 50 / 100) vs "Event colours" (blue 4, purple 6, gold 50,
  green 100 kept at their locked strengths; brand colour only on its own pieces). `?colour=event` forces it; the pick is
  remembered per device (`localStorage` "livetab-brand-colour").

### Dot ball marker (22 Oct)
- A 0 run now shows **●** instead of "0" in the header marker, on all six links (handoff, central, brand, brand directions,
  ball-update, moments). Taken from the Figma `ball-marker` Type=0 (designer's update): the visible dot is a **4.31 px
  circle, centred (+0.18 px)**, in the label colour (content/primary) on the grey marker. Drawn in CSS (`.bf-chip.dot::before`),
  not typed — the web Roboto has no ● glyph, so a typed one fell back to a different font per device. Verified: 4.30 px,
  light and dark. Figma `ball-marker · dark` Type=0 updated to ● to match.
- **Dot resized (22 Oct):** ● at 4.31 px looked too big on phones; the plain bullet • too small. Measured at the marker's
  10 px bold: ● 4.3 px (Roboto) / 8.1 px (iOS SF), • 2.3 / 2.6 px, · 1.6 / 1.7 px → middle ground **3.4 px**, drawn,
  **exactly centred** (offset 0.00 / 0.00 measured; the old +0.18 px nudge removed). All six links; Figma `ball-marker`
  light + dark Type=0 now draw a 3.4 px ellipse (centre 10, 10) in the label colour, the typed ● layer kept hidden.

## Duracell pitch link (31 Oct) — https://cricbuzz-live-tab-duracell.vercel.app
`live-tab-duracell/` (copied from `live-tab-brand-directions/`), Vercel project `cricbuzz-live-tab-duracell`, local 4316.
A business pitch from Duracell: **boundaries only (4s and 6s)**, executed like Eternal (direction 1 · Ground). Standalone link
— it's shown to the client, so no other brands on it; no Brand / Event colour switch (brand colours only).
- **Gate first, then build** (designer): assets and tagline locked before anything was built.
- **Logo**: the designer's `assets/all assets/duracell.png` (white wordmark, 820×121) is the same artwork as the inline SVG in
  the duracell.com header (rendered at 820×121: 0 of 99,220 px differ). Saved as `assets/all assets/duracell-wordmark.svg`
  (1.3 KB, 2 paths, white fill) and used inline above the number at 16 px high (109 px wide).
- **Colours** (designer's): `#030303` ground · `#C8895D` number on the ground (7.1 : 1) · `#8A5021` marker ball (white label
  6.5 : 1) and sweep (14 %) · wordmark white (≥ 13 : 1 where it sits). Dark mode: the ground turns `#8A5021`, number + logo
  white (6.5 : 1 / 8.2 : 1), line `#C8895D` (≥ 3.6 : 1 at its last word, 6.7 : 1 on the plain header).
- **Line** in the chase line's place, one per event: 4 → "Power hitting, powered by Duracell" · 6 → "That's the power of a
  big hit!". Five rounds of taglines: site lines, Hinglish and wordplay ("Runs that never run out") were rejected as static,
  generic or confusing; the designer picked these two for their tone and how easily they read.
- **Line colour**: the four's line is 34 characters, so "Duracell" lands where the ground is already 33–61 % in — deep copper
  there is 1.1 : 1. The light-mode line is Duracell black instead (≥ 3.5 : 1 at the last word, 20 : 1 on white), as Eternal's
  black line was. Copper stays on the marker, sweep and number.
- Tabs: `#boundaries` (1, 4, 0, 6, 2, 4, 1, 6) · `#four` · `#six`. Everything else is the Ground direction unchanged (S-curve
  ground, held to beat + 3580, stats + chase line step aside). Verified frozen frames light + dark, 4 and 6; live files checked.
- **Round 2 (31 Oct)** — designer: "the Duracell logo is too big"; "the 6 can be white like in Eternal". Wordmark 16 → **11 px**
  high (109 → 75 px wide, Eternal's 72 px footprint), still right-aligned with the number (right 20 px). The 4 / 6 is now
  **white** on the ground in both themes (light: on black, 20 : 1; dark: on deep copper, 6.5 : 1). Copper now lives in the
  marker ball, the sweep and (dark mode) the ground + line. Designer asked whether the wordmark could be the gold
  (`#C8895D`): kept white — duracell.com shows the wordmark only in white and uses the copper only as an accent (link
  hovers, play icon, filter button); recolouring a logo needs Duracell's sign-off. Round 1 archived at
  `archive/2026-10-31-duracell-round1/` (listed under "Earlier links" in the menu).
- **Round 3 (31 Oct)** — designer: the copper marker conflicts with the 50's gold — confusing. Measured (CIEDE2000):
  copper `#8A5021` is ΔE 10.9 from the 50 gold and 8.9 from the orange extras tag (light copper ΔE 13.3 from the dark-mode
  gold). Duracell's only other colour is its black, so the **marker ball and the sweep are now Duracell black in light mode
  and white in dark mode, as Eternal's**: marker `#030303` with a white label (20.6 : 1 on the header) / white with a black
  label (19.4 : 1 on the dark header), ≥ ΔE 28 from every signal colour; sweep black / white at 10 % (Eternal's strength).
  Copper now stays on the dark-mode ground and line only. Round 2 archived at `archive/2026-10-31-duracell-round2/`.
- **Round 4 (31 Oct, a try)** — designer: the wordmark in the copper / gold accent, light mode only, everything else the
  same. Wordmark `#C8895D` on the black ground (7.1 : 1 on full black, ≥ 5.1 : 1 at its left end where the ground is 82 % in);
  dark mode keeps it white on the copper ground. The site file's `fill="white"` is now recoloured too (`svgLogo`). Not from
  Duracell's own usage (their site shows the wordmark in white only) — needs their sign-off if it stays. Round 3 archived at
  `archive/2026-10-31-duracell-round3/`.
- **Round 5 (31 Oct)** — designer: round 4 looks good; in dark mode the copper ground felt too intense. The dark-mode ground
  layer now sits at **65 %** (`groundOD`; on the `.fx-brand-ground` wrapper, so the slide-in envelope is untouched): its full
  end is `#5E391A` on the `#0D0D0D` header, ΔE76 55.6 → 37.6 (about a third calmer); white number on it 10.1 : 1 (was 6.5).
  Light mode unchanged. Round 4 archived at `archive/2026-10-31-duracell-round4/`.
- **On the directions link (31 Oct)** — designer: "add the Duracell segment to our main link at the top as a new brand".
  https://cricbuzz-live-tab-brand-directions.vercel.app now has a seventh tab, **Duracell** (unnumbered, after a thin divider —
  a brand on the Ground direction, not a new direction): `#duracell-boundary`, boundaries only (the other event buttons are
  dimmed on it; switching to it from a milestone / wicket tab lands on boundaries). Same values as the Duracell link round 5
  (kit `duracell` in sim.js; wordmark `assets/brands/duracell.svg`). The kit's new roles (`ballD`, `ballOn`, `sw`, `onNum`,
  `logoC`, `textD`, `groundOD`, `logoH`, `lines`) default to the old ones, so the six directions are unchanged — Eternal's
  frozen frame measured identical to the archived build. Archive: `archive/2026-10-31-before-duracell/`; the menu lists it and
  the Duracell link under "Earlier links". The Duracell link stays as the standalone pitch (with Fours / Sixes tabs).
- **Duracell on top (31 Oct)** — designer: "Duracell should be on top and adaptable with the filters within it too". Duracell
  is now the **first tab** (the divider after it; directions keep their numbers 1–6) and the link's landing view
  (`#duracell-all`), with **every filter**: All events · Boundaries · Milestones · Wicket (`#duracell-<event>`). 4 / 6 keep the
  locked lines; 50 / 100 get **placeholders** in the four's pattern — "Fifty, powered by Duracell" / "Hundred, powered by
  Duracell" (to lock with the designer); wickets use the shared "Wicket, presented by Duracell". Milestones keep the
  celebration (sweep, white 50 / 100 on the ground, confetti with black pieces in light / copper in dark); wickets stay red
  (OUT + W marker) with the ground and wordmark. The standalone Duracell link stays boundaries only. Previous state archived at
  `archive/2026-10-31-duracell-tab-boundaries/` (listed under "Earlier links").
- **Duracell: boundaries only again (31 Oct)** — designer: "remove all events and milestones — only boundaries for now".
  Duracell stays the first tab and landing view, now `#duracell-boundary` only: its other filters are hidden (not dimmed)
  while it is selected; the six directions keep all four filters. Old `#duracell-all` / `-milestone` / `-wicket` links land
  on boundaries. The 50 / 100 placeholder lines were dropped (kept in the archive). Previous state archived at
  `archive/2026-10-31-duracell-tab-all-events/` (listed under "Earlier links").
