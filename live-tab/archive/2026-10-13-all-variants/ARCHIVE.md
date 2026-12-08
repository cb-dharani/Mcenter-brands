# Archive — 2026-10-13 · all variants (round 3)

Snapshot of the live-tab prototype before narrowing to two variants.
Open: https://cricbuzz-live-tab.vercel.app/archive/2026-10-13-all-variants/  (or locally /archive/2026-10-13-all-variants/)

Variants in the switcher (URL hash):
- #current — instant swap (baseline)
- #roll — score-only odometer roll
- #sheen — brand-green header sweep
- #sheen-roll — brand sweep + score roll
- #sheen-color — ball-coloured sweep + roll; batter 50/100 turns it gold
- #sheen-glint — ball-coloured sweep + roll; batter 50/100 adds a gold glint on the score
- #ns-push / #ns-ticker / #ns-label — North Star ball-result chip next to the overs

Match loop: 18 balls from the Figma state (28-1, 3.5 ov); KL Rahul reaches 50 with a six on ball 16.
To restore as the main build: copy these files back over live-tab/ (keep live-tab/archive/).
