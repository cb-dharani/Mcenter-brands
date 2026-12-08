/* Live-tab update prototype.
   Auto-plays a sequence of balls. Every ball changes everything a real CMS push changes
   (score, overs, CRR/RRR, chase line, partnership, win %, batter, bowler, over summary, commentary).
   Only the score header animates — the rest swaps instantly, exactly like today. */
(() => {
  if (/[?&](bare|static)\b/.test(location.search)) return;   // keeps the Figma pixel-diff view static

  const $ = id => document.getElementById(id);
  const BALL_MS = 5000;

  // Two variants under test. Each has its own test loop so the thing being judged comes round quickly.
  // (The full earlier set lives in archive/2026-10-13-all-variants/.)
  // Two milestone treatments under test. Same loop for both: a batter milestone every third ball
  // (50 on a four, 100 on a six, 150 on a single), with boundaries, a wicket and grey balls in between.
  // (Earlier sets live in archive/.)
  const MS_LOOP = ['1', { o: '4', ms: 50 }, '6', 'W', { o: '6', ms: 100 }, '4', '0', { o: '1', ms: 150 }, '6'];
  // chip variants: every ball type, including extras that carry runs (Wd+4, Nb+3, Nb+4)
  const CHIP_LOOP = ['4', '0', 'Nb3', '1', 'W', 'Wd4', '6', '2', 'Nb4', 'Wd', '0', '6'];
  // Moments: everything sits on top of 5b (feed-size marker with the score). Each variant loops its moment
  // every second ball. Milestones alternate 50 (gold) and 100 (green); the striker is primed just before.
  const MS_EVERY2 = ['1', { o: '4', ms: 50 }, '0', { o: '6', ms: 100 }, '2', { o: '1', ms: 50 }, '4', { o: '4', ms: 100 }];
  const W_EVERY2 = ['1', 'W', '4', 'W', '0', 'W'];
  const VARIANTS = [
    { g: 'Milestone celebration', id: 'ms-stamp-confetti', name: 'Stamp + confetti', note: 'Sweep + faint 50 / 100 + a confetti blast all over the header, score kept clear', seq: MS_EVERY2 },
    { g: 'Milestone marker', id: 'mm-flip', name: 'B · 4 then F', note: 'Run marker appears, then flips to F / H in the same spot', seq: MS_EVERY2 },
    { g: 'Milestone marker', id: 'mm-only', name: 'C · F only', note: 'The milestone marker replaces the run marker', seq: MS_EVERY2 },
    { g: 'Milestone celebration', id: 'ms-wave', name: 'Stadium wave', note: 'Gold / green sweep + a row of bars rises and falls like a crowd wave', seq: MS_EVERY2 },
    { g: 'Milestone celebration', id: 'ms-ripple', name: 'Applause ripple', note: 'Sweep + soft rings spread out from the score', seq: MS_EVERY2 },
    { g: 'Milestone celebration', id: 'ms-tape', name: 'Ticker tape', note: 'Sweep + a few paper strips drift down', seq: MS_EVERY2 },
    { g: 'Milestone celebration', id: 'ms-flood', name: 'Floodlight flare', note: 'Sweep + two soft beams cross the header', seq: MS_EVERY2 },
    { g: 'Milestone celebration', id: 'ms-stamp', name: 'Milestone stamp', note: 'Sweep + a large faint 50 / 100 behind the score', seq: MS_EVERY2 },
    { g: 'Milestone celebration', id: 'ms-ripple-stamp', name: 'Ripple + stamp', note: 'The quieter pair: rings + faint 50 / 100', seq: MS_EVERY2 },
    { g: 'Wicket', id: 'w-stamp', name: 'Stamp only', note: 'Just the W marker and a faint sad face behind the stats — nothing else', seq: W_EVERY2 },
    { g: 'Wicket', id: 'w-sad', name: 'Sad + sweep', note: 'Red sweep, and the face settles a touch lower', seq: W_EVERY2 },
    { g: 'Wicket', id: 'w-teary', name: 'Teary', note: 'Glossy eyes; a tear wells up and slips down', seq: W_EVERY2 },
    { g: 'Wicket', id: 'w-worried', name: 'Worried', note: 'Wobbly mouth and a little worry scribble', seq: W_EVERY2 },
    { g: 'Wicket', id: 'w-droop', name: 'Droop', note: 'Starts neutral, then the brows lift and the mouth turns down', seq: W_EVERY2 },
  ];
  let msMarkerMode = 'flip';   // celebration variants: 'flip' (B) or 'only' (C) — toggled in the menu

  /* ───────── match state ───────── */
  let S;
  function initState() {
    S = {
      runs: 28, wkts: 1, balls: 23, target: 189, left: 95,
      bat: [{ name: 'KL Rahul', r: 17, b: 14, f: 1, s: 1 }, { name: 'Virat Kohli', r: 11, b: 8, f: 2, s: 0 }],
      striker: 0,
      bowlers: { 'Dale Steyn': { b: 11, m: 1, r: 8, w: 1 }, 'Kagiso Rabada': { b: 12, m: 0, r: 14, w: 0 } },
      bowler: 'Dale Steyn', nextBowler: 'Kagiso Rabada',
      pship: { r: 28, b: 22 }, rsa: 60,
      over: { n: 4, tokens: ['1', '4', '2', '0', '6', 'Wd'], runs: 14, legal: 5 },
      group: $('feed'), groupSep: document.querySelector('#stream .over-separator'),
      incoming: ['Shreyas Iyer', 'Hardik Pandya', 'Rishabh Pant'],
      seq: 0,
    };
  }

  const fmt = (x, d = 2) => String(Number(x.toFixed(d)));
  const oversOf = b => b % 6 ? `${Math.floor(b / 6)}.${b % 6}` : `${b / 6}`;
  const sr = p => p.b ? fmt(p.r / p.b * 100, 1) : '0';

  const LINES = {
    '0': (b, s) => `${b} to ${s}, no run, full and straight, defended back down the pitch.`,
    '1': (b, s) => `${b} to ${s}, 1 run, worked off the pads to deep square leg.`,
    '2': (b, s) => `${b} to ${s}, 2 runs, driven into the gap at extra cover and they come back for the second.`,
    '4': (b, s) => `${b} to ${s}, FOUR, short and wide, slashed over point and it races away to the fence.`,
    '6': (b, s) => `${b} to ${s}, SIX, length ball and ${s} launches it high over long-on!`,
    'W': (b, s) => `${b} to ${s}, out! Edged and taken at second slip. ${s} has to walk back.`,
    'Wd': (b, s) => `${b} to ${s}, wide, drifting down the leg side.`,
  };
  function lineFor(o, b, s) {
    if (LINES[o]) return LINES[o](b, s);
    const { ext, n } = parse(o);
    if (ext === 'Wd') return `${b} to ${s}, ${n + 1} wides, way down leg and it beats the keeper too, runs away to the fence.`;
    if (n === 4) return `${b} to ${s}, no-ball, and FOUR! Free hit coming up; ${s} cuts it hard through point.`;
    if (n === 6) return `${b} to ${s}, no-ball, and SIX! Free hit coming up.`;
    return `${b} to ${s}, no-ball, ${n ? `and ${n} run${n > 1 ? 's' : ''} off it` : 'overstepped'}. Free hit coming up.`;
  }

  /* ───────── DOM helpers ───────── */
  let snapQueued = false;
  const queueSnap = () => {
    if (snapQueued) return; snapQueued = true;
    requestAnimationFrame(() => { snapQueued = false; if (window.snapHugText) snapHugText(); });
  };
  const clearSnap = el => { el.style.width = ''; el.style.flex = ''; delete el.dataset.snapped; };
  function setText(el, t) {
    if (!el || el.textContent === t) return;
    clearSnap(el); el.textContent = t; queueSnap();
  }
  const html = str => { const t = document.createElement('template'); t.innerHTML = str.trim(); return t.content.firstElementChild; };
  function fillIcons(root) {
    root.querySelectorAll('svg[data-icon]').forEach(el => {
      const i = window.ICONS && ICONS[el.dataset.icon]; if (!i) return;
      el.setAttribute('viewBox', i.vb); el.innerHTML = i.body;
    });
  }

  /* Odometer roll. align 'right' for counts (98→102), 'left' for overs (3.6→4, 4→4.1). */
  function roll(el, to, { dur = 380, stagger = 45, align = 'right', dir = 'up', easing = 'cubic-bezier(.2,.8,.2,1)' } = {}) {
    const from = el.textContent;
    if (from === to) return;
    clearSnap(el);
    const n = Math.max(from.length, to.length);
    const pad = (x) => align === 'right' ? x.padStart(n, ' ') : x.padEnd(n, ' ');
    const a = pad(from), b = pad(to);
    const lh = parseFloat(getComputedStyle(el).lineHeight);
    el.textContent = '';
    const cols = [];
    for (let i = 0; i < n; i++) {
      if (a[i] === b[i]) { if (a[i] !== ' ') el.append(a[i]); continue; }
      const slot = document.createElement('span'); slot.className = 'roll-slot'; slot.style.height = lh + 'px';
      const col = document.createElement('span'); col.className = 'roll-col';
      const o = document.createElement('span'); o.textContent = a[i] === ' ' ? '​' : a[i];
      const nw = document.createElement('span'); nw.textContent = b[i] === ' ' ? '​' : b[i];
      if (dir === 'down') col.append(nw, o); else col.append(o, nw);
      slot.append(col); el.append(slot); cols.push(col);
    }
    // rightmost digit moves first, like a counter
    let last = 0;
    cols.slice().reverse().forEach((col, k) => {
      const delay = k * stagger; last = Math.max(last, delay);
      const kf = dir === 'down' ? [{ transform: `translateY(-${lh}px)` }, { transform: 'translateY(0)' }] : [{ transform: 'translateY(0)' }, { transform: `translateY(-${lh}px)` }];
      col.animate(kf, { duration: dur, delay, easing, fill: 'forwards' });
    });
    clearTimeout(el._rollT);
    el._rollT = setTimeout(() => { el.textContent = to; queueSnap(); }, dur + last + 30);
  }

  /* ───────── header (the only animated area) ───────── */
  function headerValues() {
    return {
      r: String(S.runs), w: String(S.wkts), ov: oversOf(S.balls),
      need: `India need ${S.target - S.runs} runs in ${S.left} balls `,
      crr: fmt(S.runs / (S.balls / 6)), rrr: fmt((S.target - S.runs) / (S.left / 6)),
    };
  }
  function headerSecondary(v) { setText($('need'), v.need); setText($('crr'), v.crr); setText($('rrr'), v.rrr); }
  function headerInstant(v) {
    for (const [id, t] of [['score-r', v.r], ['score-w', v.w], ['overs-n', v.ov]]) { const el = $(id); clearTimeout(el._rollT); setText(el, t); }
    headerSecondary(v);
  }
  // only the team score rolls; overs and the rest swap at the same moment
  function scoreRoll(v, opt) {
    roll($('score-r'), v.r, opt); roll($('score-w'), v.w, opt);
    const ov = $('overs-n'); clearTimeout(ov._rollT); setText(ov, v.ov);
    headerSecondary(v);
  }
  // the score rolls when it changes; on a dot ball (score unchanged) the over number rolls instead
  function scoreOrOversRoll(v, opt) {
    const scoreSame = $('score-r').textContent === v.r && $('score-w').textContent === v.w;
    if (!scoreSame) return scoreRoll(v, opt);
    roll($('overs-n'), v.ov, { ...opt, align: 'left' });
    headerSecondary(v);
  }

  /* Ball chip: the ball's result blooms out of its own centre in the free space after the overs,
     rests, then settles back into the same point — no travel, so it reads as its own event,
     not as part of the score line. Colours follow the feed's ball markers. */
  const runTone = n => n === 4 ? 'four' : n === 6 ? 'six' : 'neutral';
  // One marker per ball. Circle = runs / wicket (as in the feed). Extras get a rounded tag that carries
  // the whole call in one piece: 'Wd', 'Nb', 'Wd+4', 'Nb+3'.
  function chipFor(o) {
    if (o === 'W') return ['W', 'wkt'];
    const { ext, n } = parse(o);
    if (!ext) return [String(n), runTone(n)];
    return [n ? `${ext}+${n}` : ext, 'extra pill'];
  }
  function ballChip(outcome, motion = 'bloom') {
    const box = $('ball-flash'); box.textContent = '';
    document.querySelectorAll('#overs .bf-chip').forEach(c => c.remove());
    const [t, c] = chipFor(outcome);
    const chip = html(`<span class="bf-chip ${c}">${t}</span>`);
    if (motion === 'rise') {
      // rises from below into place, rests, continues up and out — one continuous upward path.
      // The window's soft top/bottom fade (mask) lets it appear and leave without a hard edge.
      const win = html('<span class="bf-window"></span>'); win.append(chip); box.append(win);
      win.style.width = Math.max(24, chip.offsetWidth) + 'px';   // a tag is wider than a circle
      chip.animate([{ transform: 'translateY(18px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
      chip.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-18px)', opacity: 0 }],
        { duration: 520, delay: 2100, easing: 'cubic-bezier(.55,0,.45,1)', fill: 'forwards' })
        .finished.then(() => win.remove()).catch(() => {});
      return;
    }
    if (motion === 'quiet' || motion === 'square') {
      if (motion === 'square') chip.classList.add('sq');
      // 5b: the feed's exact marker (20px · 10px bold), arriving with the score, with a short soft rise
      chip.classList.add('feed');
      box.append(chip);
      chip.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
      chip.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-8px)', opacity: 0 }],
        { duration: 420, delay: 480 + 1200, easing: 'cubic-bezier(.55,0,.45,1)', fill: 'forwards' })
        .finished.then(() => chip.remove()).catch(() => {});
      return;
    }
    box.append(chip);
    const out = { transform: 'scale(0.6)', opacity: 0, filter: 'blur(2px)' };
    const rest = { transform: 'scale(1)', opacity: 1, filter: 'blur(0)' };
    chip.animate([out, rest], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    chip.animate([rest, { ...out, transform: 'scale(0.75)' }],
      { duration: 420, delay: 2100, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' })
      .finished.then(() => chip.remove()).catch(() => {});
  }

  // tone = brand | neutral | four | six | wkt | gold   ·   onCross runs when the band's centre crosses the score
  // Wide band with a soft bell-shaped falloff (mask in screen.css), eased in and out, so it washes across
  // the header instead of sliding through as a hard-centred stripe.
  const SWEEP_EASE = [0.45, 0.05, 0.55, 0.95];
  function bezierX(t, [x1, , x2]) { const u = 1 - t; return 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t; }
  function bezierY(t, [, y1, , y2]) { const u = 1 - t; return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t; }
  // time fraction at which the eased progress reaches p
  function timeAt(p, e) { let best = 0, d = 1; for (let i = 0; i <= 200; i++) { const t = i / 200, dd = Math.abs(bezierY(t, e) - p); if (dd < d) { d = dd; best = bezierX(t, e); } } return best; }

  // Soft wash, same character as the first brand-green sheen: an even fade in and out (mask in screen.css),
  // eased across the header. Strength per colour is matched to how faint that green looked (screen.css).
  // HEAD = where the strongest point sits inside the band (fraction of its width).
  const HEAD = 0.5;
  function sheen(tone, onCross, { dur = 1700, width = 60, glimmer = false } = {}) {
    const hdr = $('score-header');
    hdr.querySelectorAll('.sheen-wrap').forEach(w => w.remove());
    const wrap = document.createElement('div'); wrap.className = 'sheen-wrap t-' + tone;
    const band = document.createElement('div'); band.className = 'sheen-band';
    band.style.width = width + '%';
    wrap.append(band); hdr.append(wrap);
    const H = hdr.offsetWidth, W = H * width / 100, travel = H + W;
    const ease = `cubic-bezier(${SWEEP_EASE.join(',')})`;
    const path = [{ transform: 'translateX(-100%)' }, { transform: `translateX(${H / W * 100}%)` }];
    // progress at which the head is over a given x
    const timeForX = x => dur * timeAt(Math.max(0, Math.min(1, (x + W - HEAD * W) / travel)), SWEEP_EASE);
    const anims = [band.animate(path, { duration: dur, easing: ease })];

    if (glimmer) {
      // a soft bright streak riding on the head…
      const rider = document.createElement('div'); rider.className = 'glim-rider'; rider.style.width = width + '%';
      const streak = document.createElement('div'); streak.className = 'glim-streak'; streak.style.left = `calc(${HEAD * 100}% - 22px)`;
      rider.append(streak); wrap.append(rider);
      anims.push(rider.animate(path, { duration: dur, easing: ease }));
      streak.animate([{ opacity: 0 }, { opacity: 0.22, offset: 0.25 }, { opacity: 0.12, offset: 0.5 }, { opacity: 0.22, offset: 0.75 }, { opacity: 0 }],
        { duration: dur, easing: 'ease-in-out' });
      // …and small twinkles that light up as the head passes them
      SPARKLES.forEach(([x, y, size]) => {
        const sp = html(`<svg class="glim-sparkle" width="${size}" height="${size}" viewBox="0 0 24 24" style="left:${x - size / 2}px;top:${y - size / 2}px"><path d="M12 0C12.8 6.5 17.5 11.2 24 12C17.5 12.8 12.8 17.5 12 24C11.2 17.5 6.5 12.8 0 12C6.5 11.2 11.2 6.5 12 0Z"/></svg>`);
        wrap.append(sp);
        sp.animate([{ opacity: 0, transform: 'scale(0) rotate(0deg)' }, { opacity: 1, transform: 'scale(1) rotate(45deg)', offset: 0.45 }, { opacity: 0, transform: 'scale(0.2) rotate(90deg)' }],
          { duration: 760, delay: Math.max(0, timeForX(x) - 200), easing: 'cubic-bezier(.3,0,.3,1)', fill: 'both' });
      });
    }
    anims[0].onfinish = () => wrap.remove();
    setTimeout(onCross, timeForX(60));   // score sits at ~x 60: it rolls as the head reaches it
  }
  // twinkle spots in the header [x, y, size] — spread around the score and stats, avoiding a regular grid
  const SPARKLES = [[22, 30, 12], [60, 96, 10], [104, 58, 15], [150, 86, 11], [182, 16, 10], [214, 44, 13], [252, 74, 12], [292, 18, 10], [320, 94, 14], [364, 46, 11]];
  const BALL_SWEEP = { dur: 1700, width: 60 };
  // sweep colour by ball (gold is kept for a gold-milestone treatment; see archive)
  const toneOf = (o, milestone) => milestone ? 'gold' : ({ '4': 'four', '6': 'six', 'W': 'wkt' }[o] || 'neutral');

  /* Text shine: one soft silver highlight sweeps left→right through the glyphs of the score and the overs,
     as a single continuous pass across both. Layout px (offsetLeft) so it stays aligned when the screen is
     scaled to fit a phone. */
  function textShine({ dur = 1000, band = 64 } = {}) {
    const score = $('score'), overs = $('overs');
    const x0 = score.offsetLeft, end = overs.offsetLeft + overs.offsetWidth - x0 + band;
    [score, overs].forEach(el => {
      el.querySelectorAll('.shine').forEach(s => s.remove());
      const left = el.offsetLeft - x0;
      const s = document.createElement('span'); s.className = 'shine'; s.setAttribute('aria-hidden', 'true');
      s.textContent = el.textContent; s.style.backgroundSize = band + 'px 100%';
      el.append(s);
      s.animate([{ backgroundPosition: `${-band - left}px 0` }, { backgroundPosition: `${end - left}px 0` }],
        { duration: dur, easing: 'cubic-bezier(.45,.05,.55,.95)' }).onfinish = () => s.remove();
    });
  }

  // ── Idea 2: the score itself carries the ball colour for a moment, then settles back to its normal colour
  const TINT = { four: '--ryn-content-signal-blue', six: '--ryn-content-signal-purple', wkt: '--ryn-content-signal-red', extra: '--ryn-tag-content-orange' };
  function scoreTint(outcome) {
    const [, kind] = chipFor(outcome);
    const varName = TINT[kind.split(' ')[0]];
    if (!varName) return;                                   // dots / singles: plain update, no tint
    const css = getComputedStyle(document.documentElement);
    const tint = css.getPropertyValue(varName).trim(), base = css.getPropertyValue('--ryn-content-primary').trim();
    const el = $('score');
    el.getAnimations().forEach(a => a.cancel());
    el.animate([{ color: tint }, { color: tint, offset: 0.6 }, { color: base }],
      { duration: 1800, easing: 'cubic-bezier(.4,0,.2,1)' });
  }

  // ── Idea 3: the marker rests beside the overs, then slides into the over number; the over ticks as it lands.
  //    Extras aren't legal balls, so their marker fades out in place and the over stays as it was.
  function chipDock(outcome, v) {
    const box = $('ball-flash'); box.textContent = '';
    const [t, c] = chipFor(outcome);
    const chip = html(`<span class="bf-chip ${c} feed">${t}</span>`);
    box.append(chip);
    chip.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    const REST = 1200, legal = !parse(outcome).ext;
    if (!legal) {
      chip.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0.8)', opacity: 0 }],
        { duration: 420, delay: REST, easing: 'cubic-bezier(.55,0,.45,1)', fill: 'forwards' }).finished.then(() => chip.remove()).catch(() => {});
      return;
    }
    // distance from the marker's centre to the over number's centre (layout px — survives phone scaling)
    const ov = $('overs'), on = $('overs-n');
    const target = ov.offsetLeft + on.offsetLeft + on.offsetWidth / 2;
    const from = box.offsetLeft + chip.offsetLeft + chip.offsetWidth / 2;
    const dx = target - from;
    const DOCK = 420;
    chip.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px,0) scale(0.45)`, opacity: 0 }],
      { duration: DOCK, delay: REST, easing: 'cubic-bezier(.55,0,.35,1)', fill: 'forwards' }).finished.then(() => chip.remove()).catch(() => {});
    setTimeout(() => roll($('overs-n'), v.ov, { dur: 360, stagger: 40, align: 'left' }), REST + DOCK * 0.7);
  }

  const ROLL = { dur: 420, stagger: 50 };
  // Shared rhythm for every variant: the commentary row starts easing in at once, and the header responds
  // ~0.6s later — the moment the glimmer variant's wash reaches the score. Same order everywhere.
  function headerBeatMs() {
    const H = $('score-header').offsetWidth, W = H * BALL_SWEEP.width / 100;
    return BALL_SWEEP.dur * timeAt(Math.max(0, Math.min(1, (60 + W - HEAD * W) / (H + W))), SWEEP_EASE);
  }
  const onBeat = fn => setTimeout(fn, headerBeatMs());
  /* ═════════ moments ═════════ */
  const tokenColor = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const msVar = ms => ms >= 100 ? '--ryn-content-signal-green' : '--ryn-content-signal-yellow';
  // a layer behind the header text (same stacking as the sweep)
  function fxLayer(cls = '') {
    const hdr = $('score-header'); const w = html(`<div class="fx-wrap ${cls}"></div>`); hdr.append(w); return w;
  }
  const done = (anim, el) => anim.finished.then(() => el.remove()).catch(() => {});
  // centre of the score, in header coordinates (layout px — survives phone scaling)
  function scoreCentre() {
    const sc = $('score'), hdr = $('score-header'); let x = 0, y = 0, n = sc;
    while (n && n !== hdr) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x + sc.offsetWidth / 2, y: y + sc.offsetHeight / 2, left: x, top: y, w: sc.offsetWidth };
  }

  // milestone marker: [label, class]
  const msChip = ms => ms >= 100 ? ['H', 'hundred'] : ['F', 'fifty'];
  function markerEl([t, c]) { return html(`<span class="bf-chip ${c} feed">${t}</span>`); }
  // 5b marker motion, with an optional flip to a second face mid-rest
  function moment5b(outcome, ms, mode, restOverride) {
    const box = $('ball-flash'); box.textContent = '';
    const first = (ms && mode === 'only') ? msChip(ms) : chipFor(outcome);
    const chip = markerEl(first); box.append(chip);
    chip.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
    let rest = restOverride || 1200;
    if (ms && mode === 'flip') {
      // B: after a beat, the run marker turns over to show F / H in the same spot
      const [t, c] = msChip(ms); rest = 2100;
      chip.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 170, delay: 850, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' })
        .finished.then(() => {
          chip.textContent = t; chip.className = `bf-chip ${c} feed`;
          chip.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
        }).catch(() => {});
    }
    const out = chip.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-8px)', opacity: 0 }],
      { duration: 420, delay: 480 + rest, easing: 'cubic-bezier(.55,0,.45,1)', fill: 'forwards' });
    done(out, chip);
  }

  // ── milestone celebrations (colour = 50 gold / 100 green)
  const CELEB = {
    wave(ms) {   // crowd wave: slim bars rise and fall left → right along the bottom of the header
      const w = fxLayer(), col = tokenColor(msVar(ms)), n = 18;
      for (let i = 0; i < n; i++) {
        const b = html(`<span class="fx-bar" style="left:${12 + i * (369 / (n - 1)) - 1.5}px;background:${col}"></span>`); w.append(b);
        b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)', offset: 0.42 }, { transform: 'scaleY(0)' }],
          { duration: 820, delay: i * 42, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'both' });
      }
      setTimeout(() => w.remove(), 820 + n * 42 + 50);
    },
    ripple(ms) {  // rings spread from the score
      const w = fxLayer(), col = tokenColor(msVar(ms)), c = scoreCentre();
      [0, 230, 460].forEach(d => {
        const r = html(`<span class="fx-ring" style="left:${c.x - 14}px;top:${c.y - 14}px;border-color:${col}"></span>`); w.append(r);
        r.animate([{ transform: 'scale(1)', opacity: 0.55 }, { transform: 'scale(9)', opacity: 0 }],
          { duration: 1150, delay: d, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' });
      });
      setTimeout(() => w.remove(), 1700);
    },
    tape(ms) {    // a few paper strips drift down and fade
      const w = fxLayer(), col = tokenColor(msVar(ms));
      const xs = [28, 74, 118, 152, 196, 232, 268, 306, 338, 372];
      xs.forEach((x, i) => {
        const t = html(`<span class="fx-tape" style="left:${x}px;background:${col};opacity:${i % 3 ? 0.85 : 0.5}"></span>`); w.append(t);
        const sway = (i % 2 ? 1 : -1) * (8 + (i * 7) % 9), spin = (i % 2 ? 1 : -1) * (160 + (i * 37) % 140);
        t.animate([{ transform: 'translate(0,-14px) rotate(0deg)', opacity: 0 },
                   { transform: `translate(${sway / 2}px,30px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.25 },
                   { transform: `translate(${sway}px,118px) rotate(${spin}deg)`, opacity: 0 }],
          { duration: 1700 + (i * 113) % 500, delay: (i * 71) % 380, easing: 'cubic-bezier(.3,.1,.5,1)', fill: 'both' });
      });
      setTimeout(() => w.remove(), 2700);
    },
    flood(ms) {   // two soft beams cross the header
      const w = fxLayer('fx-beams'), col = tokenColor(msVar(ms));
      [[-120, 440, 0, -18], [440, -120, 160, 18]].forEach(([from, to, d, sk]) => {
        const b = html(`<span class="fx-beam" style="--beam:${col}"></span>`); w.append(b);
        b.animate([{ transform: `translateX(${from}px) skewX(${sk}deg)`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7 },
                   { transform: `translateX(${to}px) skewX(${sk}deg)`, opacity: 0 }],
          { duration: 1300, delay: d, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'both' });
      });
      setTimeout(() => w.remove(), 1600);
    },
    confetti(ms, win) {  // confetti blast, seen from inside it: pieces pop into view all over the header, each flung its own way,
                         // then turn face-on and drift down. No visible source; the score area stays clear.
      const w = fxLayer(), main = tokenColor(msVar(ms)), silver = tokenColor('--ryn-stroke-strong'), glint = tokenColor('--ryn-base-white');
      const hdr = $('score-header'), H = hdr.offsetHeight, Wd = hdr.offsetWidth;
      // protected zone: score + overs + marker, padded — pieces neither start nor show inside it
      const sc = scoreCentre(), ov = $('overs');
      const zone = { x0: sc.left - 10, x1: sc.left + (ov.offsetLeft + ov.offsetWidth - $('score').offsetLeft) + 12 + 24 + 12, y0: sc.top - 8, y1: sc.top + $('score').offsetHeight + 8 };
      const inZone = (x, y) => x > zone.x0 && x < zone.x1 && y > zone.y0 && y < zone.y1;
      let seed = (Date.now() % 100000) + 13; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const start = 200, D = Math.min(2300, win.outAt - start - 60);
      const G = 560, DRAG_UP = 1.6, DRAG_DOWN = 9, STEP = 1 / 60;
      // jittered grid over the whole header (plus a strip just above it), skipping the protected zone
      const COLS = 7, ROWS = 4, spots = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const x = (c + 0.15 + rnd() * 0.7) * (Wd / COLS), y = -10 + (r + 0.15 + rnd() * 0.7) * ((H + 4) / ROWS);
        if (!inZone(x, y)) spots.push([x, y]);
      }
      spots.forEach(([ox, oy], i) => {
        // mostly upward, some sideways or down — like pieces caught mid-blast
        const ang = rnd() < 0.72 ? (-160 + rnd() * 140) * Math.PI / 180 : (rnd() < 0.5 ? -10 + rnd() * 40 : 150 + rnd() * 40) * Math.PI / 180;
        const speed = 70 + rnd() * 200;
        let vx = Math.cos(ang) * speed, vy = Math.sin(ang) * speed;
        const pw = 3 + Math.round(rnd() * 3), ph = 7 + Math.round(rnd() * 5);
        const col = rnd() < 0.68 ? main : silver;
        const delay = rnd() * 320, dur = D - delay;
        const spinRate = (rnd() < 0.5 ? -1 : 1) * (200 + rnd() * 460);
        const swayAmp = 5 + rnd() * 10, swayHz = 0.8 + rnd() * 0.9, phase = rnd() * Math.PI * 2;
        let x = 0, y = 0, t = 0; const kfs = [];
        const frames = Math.round(dur / 1000 / STEP), every = Math.max(1, Math.floor(frames / 16));
        for (let f = 0; f <= frames; f++) {
          if (f % every === 0 || f === frames) {
            const sway = vy > 0 ? Math.sin(t * swayHz * 2 * Math.PI + phase) * swayAmp * Math.min(1, vy / 60) : 0;
            const p = f / frames, px = ox + x + sway, py = oy + y;
            let op = p > 0.8 ? Math.max(0, (1 - p) / 0.2) : 1;
            if (inZone(px, py)) op = 0;                                   // never over the score
            const sc0 = p < 0.06 ? 0.2 + 0.8 * (p / 0.06) : 1;            // pops into view
            kfs.push({ offset: p, transform: `translate(${(x + sway).toFixed(1)}px,${y.toFixed(1)}px) rotate(${(spinRate * t).toFixed(0)}deg) scale(${sc0.toFixed(2)})`, opacity: p === 0 ? 0 : +op.toFixed(2) });
          }
          const K = vy < 0 ? DRAG_UP : DRAG_DOWN;
          vx -= vx * K * STEP; vy += (G - vy * K) * STEP;
          x += vx * STEP; y += vy * STEP; t += STEP;
        }
        const piece = html(`<span class="fx-paper" style="left:${ox.toFixed(1)}px;top:${oy.toFixed(1)}px;width:${pw}px;height:${ph}px"><span style="background-image:linear-gradient(115deg, ${col} 0%, ${col} 34%, ${glint} 50%, ${col} 66%, ${col} 100%)"></span></span>`);
        w.append(piece);
        piece.animate(kfs, { duration: dur, delay: start + delay, easing: 'linear', fill: 'both' });
        piece.firstChild.animate([
          { transform: 'scaleY(1)', backgroundPosition: '100% 0', opacity: 1 },
          { transform: 'scaleY(0.2)', backgroundPosition: '50% 0', opacity: 0.8, offset: 0.5 },
          { transform: 'scaleY(1)', backgroundPosition: '0% 0', opacity: 1 }],
          { duration: 300 + rnd() * 280, iterations: Infinity, delay: rnd() * 250, easing: 'ease-in-out' });
      });
      setTimeout(() => w.remove(), win.outAt + 500);
    },
    stamp(ms, win) {   // the milestone number, large and faint, behind the score — in and out with the marker
      const w = fxLayer('fx-faint'), col = tokenColor(msVar(ms));
      const st = html(`<span class="fx-stamp" style="color:${col}">${ms}</span>`); w.append(st);
      const IN = 480, OUT = 420, total = win.outAt + OUT;
      // per-segment easing (in: ease-out like the marker's rise · hold · out: same curve as the marker's exit)
      st.animate([{ transform: 'translateY(-50%) scale(1.12)', opacity: 0, easing: 'cubic-bezier(.22,1,.36,1)' },
                  { transform: 'translateY(-50%) scale(1)', opacity: 1, offset: IN / total, easing: 'linear' },
                  { transform: 'translateY(-50%) scale(1)', opacity: 1, offset: win.outAt / total, easing: 'cubic-bezier(.55,0,.45,1)' },
                  { transform: 'translateY(-50%) scale(1)', opacity: 0 }],
        { duration: total, easing: 'linear', fill: 'both' });
      setTimeout(() => w.remove(), total + 50);
    },
  };
  // debug: ?snap=800 freezes everything 800ms after the first milestone lands (for frame-exact screenshots)
  const SNAP = +((location.search.match(/[?&]snap=(\d+)/) || [])[1] || 0);
  function snapHook() { if (!SNAP || snapHook.done) return; snapHook.done = true;
    setTimeout(() => { document.getAnimations().forEach(a => a.pause()); clearTimeout(timer); playing = false;
      Element.prototype.remove = function () {};   // debug only: keep the frozen frame intact
    }, SNAP); }
  // milestone ball: gold / green sweep; on the beat the score + marker update and the celebration plays
  function milestoneMoment(v, o, ms, fx) {
    if (!ms) return onBeat(() => { headerInstant(v); ballChip(o, 'quiet'); });
    // the marker leaves at 480 (in) + rest; rest is longer when it flips 4 → F
    const win = { outAt: 480 + (msMarkerMode === 'flip' ? 2100 : 1200) };
    sheen(ms >= 100 ? 'green' : 'gold', () => { headerInstant(v); moment5b(o, ms, msMarkerMode); fx.forEach(f => CELEB[f](ms, win)); snapHook(); }, BALL_SWEEP);
  }

  // ── wicket: the milestone's sad mirror. A character face in the stamp's spot — no head outline, layered features
  //    (glossy eyes with white highlights, slanted brows, hatched blush, tiny mouth), one colour: content/signal/red.
  //    Very faint; it arrives just after the W marker and is gone just before it.
  const K = {
    // eyes, layered: thin outer ring · pupil sitting low (downcast) · two white highlights
    eyes: `<g class="k-eyes">
      <circle class="k-ink" cx="34" cy="42" r="10.5" stroke-width="1.5" fill="none"/><circle class="k-ink" cx="86" cy="42" r="10.5" stroke-width="1.5" fill="none"/>
      <ellipse cx="34" cy="44" rx="7" ry="7.6"/><ellipse cx="86" cy="44" rx="7" ry="7.6"/>
      <circle class="k-hl" cx="31.2" cy="40.6" r="2.7"/><circle class="k-hl" cx="36.8" cy="47.4" r="1.15"/>
      <circle class="k-hl" cx="83.2" cy="40.6" r="2.7"/><circle class="k-hl" cx="88.8" cy="47.4" r="1.15"/></g>`,
    // wet eyes: a lower-lid shine that reads as welling up
    wet: `<g class="k-wet"><path class="k-hl" d="M28.5 48.5 Q34 52 39.5 48.5 Q34 50.4 28.5 48.5Z"/><path class="k-hl" d="M80.5 48.5 Q86 52 91.5 48.5 Q86 50.4 80.5 48.5Z"/></g>`,
    // brows: short, curved, thin — inner ends lifted (sad) or level (neutral)
    browsSad: `<g class="k-brows-sad k-ink" fill="none" stroke-width="2.1"><path d="M25 27.5 Q31 22.5 39.5 21.5"/><path d="M95 27.5 Q89 22.5 80.5 21.5"/></g>`,
    browsFlat: `<g class="k-brows-flat k-ink" fill="none" stroke-width="2"><path d="M26 25 Q32 22.5 40 24"/><path d="M94 25 Q88 22.5 80 24"/></g>`,
    // blush: fine hatching ////
    blush: `<g class="k-blush k-ink" fill="none" stroke-width="1.25"><path d="M20 62 L22.6 57.6"/><path d="M24 62 L26.6 57.6"/><path d="M28 62 L30.6 57.6"/><path d="M32 62 L34.6 57.6"/>
      <path d="M85.4 62 L88 57.6"/><path d="M89.4 62 L92 57.6"/><path d="M93.4 62 L96 57.6"/><path d="M97.4 62 L100 57.6"/></g>`,
    mouthSad: `<path class="k-mouth-sad k-ink" fill="none" d="M54.5 68.5 Q60 64 65.5 68.5" stroke-width="2.1"/>`,
    mouthFlat: `<path class="k-mouth-flat k-ink" fill="none" d="M55.5 67 Q60 66.4 64.5 67" stroke-width="2.1"/>`,
    mouthWobble: `<path class="k-mouth-wob k-ink" fill="none" d="M52 67 q2 -2.4 4 0 t4 0 t4 0 t4 0" stroke-width="1.9"/>`,
    tear: `<g class="k-tear"><path d="M30 52 C30 52 26.6 56.8 26.6 59.2 a3.4 3.4 0 0 0 6.8 0 C33.4 56.8 30 52 30 52 Z"/><circle class="k-hl" cx="28.7" cy="58.9" r="1"/></g>`,
    scribble: `<path class="k-scribble k-ink" fill="none" stroke-width="1.3" d="M103 16 c2 -5 9 -4 8 1 c-1 5 -8 4 -7 -1 c1 -6 11 -6 11 1 c0 6 -9 8 -12 3"/>`,
  };
  function kFace(parts) {
    return `<svg class="k-face" width="116" height="78" viewBox="0 0 120 80">${parts.map(p => K[p]).join('')}</svg>`;
  }
  // arrives 150ms after the marker, is gone ~350ms before it
  function kEnvelope(el, win) {
    const IN0 = 150, IN = 650, OUT = 420, outStart = win.outAt - 380, total = outStart + OUT;
    el.animate([
      { opacity: 0, transform: 'translateY(-50%) scale(1.04)', offset: 0, easing: 'linear' },
      { opacity: 0, transform: 'translateY(-50%) scale(1.04)', offset: IN0 / total, easing: 'cubic-bezier(.22,1,.36,1)' },
      { opacity: 1, transform: 'translateY(-50%) scale(1)', offset: (IN0 + IN) / total, easing: 'linear' },
      { opacity: 1, transform: 'translateY(-50%) scale(1)', offset: outStart / total, easing: 'cubic-bezier(.55,0,.45,1)' },
      { opacity: 0, transform: 'translateY(-50%) scale(1)' }], { duration: total, easing: 'linear', fill: 'both' });
    return total;
  }
  function kLayer(parts, win) {
    const w = fxLayer('fx-sad');
    const holder = html(`<span class="fx-face">${kFace(parts)}</span>`); w.append(holder);
    const total = kEnvelope(holder, win);
    setTimeout(() => w.remove(), total + 80);
    return holder.querySelector('svg');
  }
  const SAD = {
    stamp(win) { kLayer(['blush', 'browsSad', 'eyes', 'mouthSad'], win); },
    sad(win) {
      const svg = kLayer(['blush', 'browsSad', 'eyes', 'mouthSad'], win);
      svg.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(4px)' }], { duration: win.outAt, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    },
    teary(win) {
      const svg = kLayer(['blush', 'browsSad', 'eyes', 'wet', 'mouthSad', 'tear'], win);
      svg.querySelector('.k-wet').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 600, easing: 'ease-out', fill: 'both' });
      svg.querySelector('.k-tear').animate([
        { opacity: 0, transform: 'translateY(-6px) scale(0.4)' }, { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.3 },
        { opacity: 1, transform: 'translateY(6px) scale(1)', offset: 0.75 }, { opacity: 0, transform: 'translateY(11px) scale(0.9)' }],
        { duration: 1300, delay: 850, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
    },
    worried(win) {
      const svg = kLayer(['blush', 'browsSad', 'eyes', 'mouthWobble', 'scribble'], win);
      const sc = svg.querySelector('.k-scribble'), L = sc.getTotalLength();
      sc.style.strokeDasharray = L;
      sc.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 700, delay: 700, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
      svg.querySelector('.k-mouth-wob').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-1px)' }, { transform: 'translateX(1px)' }, { transform: 'translateX(0)' }],
        { duration: 600, delay: 900, iterations: 2, easing: 'ease-in-out' });
    },
    droop(win) {
      const svg = kLayer(['blush', 'browsFlat', 'browsSad', 'eyes', 'mouthFlat', 'mouthSad'], win);
      const T = { duration: 650, delay: 750, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' };
      svg.querySelector('.k-brows-flat').animate([{ opacity: 1 }, { opacity: 0 }], T);
      svg.querySelector('.k-brows-sad').animate([{ opacity: 0, transform: 'translateY(2px)' }, { opacity: 1, transform: 'translateY(0)' }], T);
      svg.querySelector('.k-mouth-flat').animate([{ opacity: 1 }, { opacity: 0 }], T);
      svg.querySelector('.k-mouth-sad').animate([{ opacity: 0 }, { opacity: 1 }], T);
      svg.querySelector('.k-eyes').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(2px)' }], T);
    },
  };
  function wicketMoment(v, o, kind) {
    if (o !== 'W') return onBeat(() => { headerInstant(v); ballChip(o, 'quiet'); });
    const REST = 2100, win = { outAt: 480 + REST };   // same length as the milestone moment
    const play = () => { headerInstant(v); moment5b(o, 0, '', REST); SAD[kind](win); snapHook(); };
    if (kind === 'stamp') onBeat(play);               // stamp only: no sweep, nothing else
    else sheen('wkt', play, BALL_SWEEP);
  }

  const VARIANT_FX = {
    'mm-flip': (v, o, ms) => onBeat(() => { headerInstant(v); ms ? moment5b(o, ms, 'flip') : ballChip(o, 'quiet'); }),
    'mm-only': (v, o, ms) => onBeat(() => { headerInstant(v); ms ? moment5b(o, ms, 'only') : ballChip(o, 'quiet'); }),
    'ms-wave': (v, o, ms) => milestoneMoment(v, o, ms, ['wave']),
    'ms-ripple': (v, o, ms) => milestoneMoment(v, o, ms, ['ripple']),
    'ms-tape': (v, o, ms) => milestoneMoment(v, o, ms, ['tape']),
    'ms-flood': (v, o, ms) => milestoneMoment(v, o, ms, ['flood']),
    'ms-stamp': (v, o, ms) => milestoneMoment(v, o, ms, ['stamp']),
    'ms-ripple-stamp': (v, o, ms) => milestoneMoment(v, o, ms, ['ripple', 'stamp']),
    'ms-stamp-confetti': (v, o, ms) => milestoneMoment(v, o, ms, ['stamp', 'confetti']),
    'w-stamp': (v, o) => wicketMoment(v, o, 'stamp'),
    'w-sad': (v, o) => wicketMoment(v, o, 'sad'),
    'w-teary': (v, o) => wicketMoment(v, o, 'teary'),
    'w-worried': (v, o) => wicketMoment(v, o, 'worried'),
    'w-droop': (v, o) => wicketMoment(v, o, 'droop'),
  };

  /* ───────── the rest of the screen: instant, like today ───────── */
  function renderBat(i, full) {
    const row = $('bat-' + i), p = S.bat[i];
    row.querySelector('.player-name').textContent = p.name + (S.striker === i ? ' *' : '');
    if (!full) return;
    const v = row.querySelectorAll('.v');
    [p.r, p.b, p.f, p.s, sr(p)].forEach((x, k) => setText(v[k], String(x)));
  }
  function renderBowler() {
    const row = $('bowl'), bw = S.bowlers[S.bowler];
    row.querySelector('.player-name').textContent = S.bowler;
    const v = row.querySelectorAll('.v');
    [oversOf(bw.b), bw.m, bw.r, bw.w, bw.b ? fmt(bw.r / (bw.b / 6)) : '0'].forEach((x, k) => setText(v[k], String(x)));
  }
  function renderKeyStats() {
    setText($('pship'), `${S.pship.r}(${S.pship.b})`);
    setText($('win-a'), `${S.rsa}%`); setText($('win-b'), `${100 - S.rsa}%`);
    const a = Math.round(58 * S.rsa / 100);
    $('bar-a').style.width = a + 'px'; $('bar-b').style.width = (58 - a) + 'px';
  }

  function ballRowHTML(no, text, outcome, ms) {
    const evs = [];
    const ev = { '4': ['ev-4', '4'], '6': ['ev-6', '6'], 'W': ['ev-w', 'W'], 'Nb4': ['ev-4', '4'], 'Nb6': ['ev-6', '6'] }[outcome];
    if (ev) evs.push(ev);
    if (ms) evs.push(ms === 50 ? ['ev-f', 'F'] : ['ev-h', 'H']);
    return `<div class="ball">
      <div class="ball-meta"><div class="num t14m c-pri">${no}</div>${evs.length ? `<div class="ball-events">${evs.map(e => `<div class="ball-event ${e[0]} t10b">${e[1]}</div>`).join('')}</div>` : ''}</div>
      <div class="ball-info t14">${text}</div></div>`;
  }
  function tokenHTML(t) {
    const run = x => x === '4' ? '<span class="r4">4</span>' : x === '6' ? '<span class="r6">6</span>' : x;
    if (t === 'W') return '<span class="rW">W</span>';
    const { ext, n } = parse(t);
    return ext ? (n ? `${ext}+${run(String(n))}` : ext) : run(t);
  }
  function sepHTML(o) {
    return `<div class="over-separator">
      <div class="over-score-row">
        <div class="over-score"><span class="t12m c-pri">Over ${o.n}</span><div class="vsep"></div><span class="t12m c-pri">${o.score}</span></div>
        <div class="over-timeline"><span class="balls t12m">${o.tokens.map(tokenHTML).join(' ')}</span><span class="t12 c-ter">(${o.runs} runs)</span></div>
      </div>
      <div class="dash dash-3"></div>
      <div class="over-players">
        <div class="col bat">${o.bats.map(b => `<div class="op-row t12"><span class="n">${b[0]}</span><span>${b[1]}</span></div>`).join('')}</div>
        <div class="vsep"></div>
        <div class="col bowl"><div class="op-row t12"><span class="n">${o.bowler[0]}</span><span>${o.bowler[1]}</span></div></div>
      </div>
      <div class="dash dash-3"></div>
      <div class="over-footer t12">
        <a><span>Over summary</span><svg class="ico" width="10" height="10" data-icon="chevron-down"></svg></a>
        <a><span>View all overs</span><svg class="ico" width="10" height="10" data-icon="chevron-right"></svg></a>
      </div></div>`;
  }

  // Reader at the top: new blocks ease open and fade in. Reader scrolled away: insert instantly and keep their place.
  let readerAtTop = true;
  function insertKeepingScroll(fn) {
    const sc = $('scroller'), st = sc.scrollTop, h0 = sc.scrollHeight;
    readerAtTop = st <= 0;
    fn();
    if (!readerAtTop) sc.scrollTop = st + (sc.scrollHeight - h0);
  }
  // el: freshly inserted block. trailingGap: flex gap that appears after it (closed via negative margin while it grows).
  function easeIn(el, trailingGap = 0) {
    if (!readerAtTop) return Promise.resolve();
    const h = el.getBoundingClientRect().height, cs = getComputedStyle(el);
    el.style.overflow = 'hidden';
    const grow = el.animate(
      [{ height: '0px', paddingTop: '0px', paddingBottom: '0px', marginBottom: -trailingGap + 'px' },
       { height: h + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginBottom: '0px' }],
      { duration: 460, easing: 'cubic-bezier(.25,.8,.25,1)' });
    const kids = [...el.children];
    kids.forEach(k => k.animate(
      [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 360, delay: 140, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    return grow.finished.then(() => { el.style.overflow = ''; }).catch(() => {});
  }
  // wrap row (+ dash) so both open together, then unwrap so the DOM matches the static build
  function enterRow(group, nodes) {
    const isFirst = !group.children.length;
    const wrap = html('<div class="entering"></div>');
    nodes.forEach(n => wrap.append(n));
    group.prepend(wrap);
    easeIn(wrap, isFirst ? 0 : 12).then(() => wrap.replaceWith(...wrap.childNodes));
  }

  /* ───────── one ball ───────── */
  // outcome → parts. Extras: 'Wd' / 'Wd4' (wide + 4 byes = 5 wides), 'Nb' / 'Nb3' (no-ball + 3 off the bat).
  function parse(o) {
    const ext = o.startsWith('Wd') ? 'Wd' : o.startsWith('Nb') ? 'Nb' : null;
    const n = ext ? (+o.slice(2) || 0) : (o === 'W' ? 0 : +o);
    return { ext, n, legal: !ext, bat: ext === 'Wd' ? 0 : n, runs: (ext ? 1 : 0) + n };
  }
  function bowl(outcome) {
    const P = parse(outcome), legal = P.legal, runs = P.runs;
    const si = S.striker, striker = S.bat[si], bw = S.bowlers[S.bowler];
    const no = `${Math.floor(S.balls / 6)}.${S.balls % 6 + 1}`;
    let line = lineFor(outcome, S.bowler.split(' ').pop(), striker.name.split(' ').pop());
    const bat0 = striker.r;

    S.runs += runs; bw.r += runs; S.pship.r += runs; S.over.runs += runs; S.over.tokens.push(outcome);
    if (legal) { S.balls++; S.left--; bw.b++; S.pship.b++; S.over.legal++; }
    if (legal || P.ext === 'Nb') striker.b++;   // a no-ball is still faced
    if (outcome !== 'W') { striker.r += P.bat; if (P.bat === 4) striker.f++; if (P.bat === 6) striker.s++; }
    let replaced = false;
    if (outcome === 'W') {
      S.wkts++; bw.w++;
      S.bat[si] = { name: S.incoming.shift() || 'New batter', r: 0, b: 0, f: 0, s: 0 };
      S.pship = { r: 0, b: 0 }; replaced = true;
    }
    if ((P.ext ? P.n : runs) % 2 === 1) S.striker = 1 - S.striker;   // batters crossed an odd number of times
    S.rsa = Math.min(95, Math.max(5, S.rsa + ({ '4': -2, '6': -3, 'W': 6, '0': 1, 'Wd': -1 }[outcome] || 0)));
    const overDone = legal && S.over.legal === 6;
    // milestones are batter-only: 50, 100, 150, 200
    const msHit = outcome !== 'W' ? [50, 100, 150, 200].find(m => bat0 < m && striker.r >= m) : undefined;
    const batMs = !!msHit;
    if (batMs) line += ` That's ${msHit === 50 ? 'a fifty' : msHit === 100 ? 'a hundred' : msHit} for ${striker.name}!`;

    // 1) header — the one animated area
    VARIANT_FX[current.id](headerValues(), outcome, msHit || 0);

    // 2) everything else — instant
    renderKeyStats();
    renderBat(si, true); renderBat(1 - si, false);
    if (replaced) renderBat(si, true);
    renderBowler();

    insertKeepingScroll(() => {
      let newGroup = false;
      if (!S.group) { S.group = html('<div class="bbb"></div>'); $('stream').prepend(S.group); S.groupSep = null; newGroup = true; }
      const row = html(ballRowHTML(no, line, outcome, msHit));
      if (newGroup) { S.group.append(row); easeIn(S.group); }
      else enterRow(S.group, [row, html('<div class="dash dash-2"></div>')]);

      if (overDone) {
        const o = {
          n: S.over.n, score: `${S.runs}-${S.wkts}`, tokens: S.over.tokens, runs: S.over.runs,
          bats: S.bat.map(p => [p.name, `${p.r} (${p.b})`]),
          bowler: [S.bowler, `${bw.w}-${bw.r} (${oversOf(bw.b)})`],
        };
        const sep = html(sepHTML(o)); fillIcons(sep);
        if (S.groupSep) S.groupSep.replaceWith(sep); else { S.group.before(sep); easeIn(sep); }
        // new over: strike changes ends, bowlers swap
        S.striker = 1 - S.striker;
        [S.bowler, S.nextBowler] = [S.nextBowler, S.bowler];
        S.over = { n: S.over.n + 1, tokens: [], runs: 0, legal: 0 };
        S.group = null; S.groupSep = null;
      }
    });
    if (overDone) { renderBat(0, false); renderBat(1, false); renderBowler(); }
    queueSnap();
  }

  /* ───────── reset ───────── */
  let pristine;
  function reset() {
    const scr = $('screen');
    scr.innerHTML = pristine;
    fillIcons(scr);
    initState();
    if (window.snapHugText) snapHugText();
  }

  /* ───────── switcher + autoplay ───────── */
  const sw = html(`<div class="switcher" id="switcher" role="group" aria-label="Animation variants">
    <button class="sw-btn" id="sw-prev" aria-label="Previous variant"><svg class="ico flip" width="16" height="16" data-icon="chevron-right"></svg></button>
    <button class="sw-label" id="sw-label" aria-label="Next variant"><span class="sw-name" id="sw-name"></span><span class="sw-meta" id="sw-meta"></span></button>
    <button class="sw-btn" id="sw-next" aria-label="Next variant"><svg class="ico" width="16" height="16" data-icon="chevron-right"></svg></button>
    <button class="sw-btn" id="sw-play" aria-label="Pause"><span class="sw-pause"></span><svg class="ico sw-playicon" width="14" height="14" data-icon="play"></svg></button>
    <button class="sw-btn" id="sw-menu" aria-label="All variants" aria-expanded="false"><span class="sw-burger"></span></button>
    <span class="sw-progress" id="sw-progress"></span>
  </div>`);
  fillIcons(sw);
  document.body.append(sw);
  const groups = [...new Set(VARIANTS.map(v => v.g))];
  const sheet = html(`<div class="sw-sheet" id="sw-sheet" hidden>
    <div class="sw-toggle"><span>Milestone marker in celebrations</span>
      <span class="sw-seg"><button data-mm="flip" aria-pressed="true">B · 4 → F</button><button data-mm="only" aria-pressed="false">C · F only</button></span></div>
    ${groups.map(g => `<div class="sw-group">${g}</div>` + VARIANTS.map((v, i) => v.g === g ? `<button class="sw-item" data-i="${i}"><span>${v.name}</span><small>${v.note}</small></button>` : '').join('')).join('')}
  </div>`);
  document.body.append(sheet);

  let idx = Math.max(0, VARIANTS.findIndex(v => v.id === location.hash.slice(1)));
  if (!location.hash) idx = 0;
  let current = VARIANTS[idx];
  let playing = true, timer = null, progress = null;

  function showVariant() {
    current = VARIANTS[idx];
    $('sw-name').textContent = current.name;
    $('sw-meta').textContent = `${current.g} · ${idx + 1}/${VARIANTS.length}`;
    document.querySelectorAll('.sw-item').forEach(b => b.setAttribute('aria-current', +b.dataset.i === idx));
    history.replaceState(null, '', '#' + current.id);
    const bf = $('ball-flash'); if (bf) bf.textContent = '';
    document.querySelectorAll('#overs .bf-chip').forEach(c => c.remove());
    const box = $('ball-flash'); if (box) box.textContent = '';
  }
  function go(d) { idx = (idx + d + VARIANTS.length) % VARIANTS.length; showVariant(); reset(); schedule(1200); }

  function schedule(ms) {
    clearTimeout(timer);
    if (progress) progress.cancel();
    progress = $('sw-progress').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, easing: 'linear', fill: 'forwards' });
    if (!playing) { progress.pause(); return; }
    timer = setTimeout(tick, ms);
  }
  function tick() {
    const seq = current.seq;
    if (S.seq >= seq.length) { reset(); schedule(1500); return; }
    const item = seq[S.seq++];
    if (typeof item === 'object') {
      // test-only: put the striker just short of the milestone so this ball crosses it
      const p = S.bat[S.striker], runs = +item.o;
      p.r = item.ms - runs + Math.min(runs - 1, 1 + (item.ms / 50) % 2);
      p.b = Math.max(p.b, Math.round(p.r * 0.62));
      bowl(item.o);
    } else bowl(item);
    schedule(BALL_MS);
  }
  function setPlaying(p) {
    playing = p;
    sw.classList.toggle('paused', !p);
    $('sw-play').setAttribute('aria-label', p ? 'Pause' : 'Play');
    if (p) { schedule(BALL_MS * (1 - (progress ? (progress.currentTime || 0) / BALL_MS : 0)) || 600); }
    else { clearTimeout(timer); if (progress) progress.pause(); }
  }

  const openSheet = open => { sheet.hidden = !open; $('sw-menu').setAttribute('aria-expanded', open); };
  $('sw-menu').onclick = () => openSheet(sheet.hidden);
  sheet.addEventListener('click', e => {
    const it = e.target.closest('.sw-item');
    if (it) { idx = +it.dataset.i; showVariant(); reset(); schedule(1200); openSheet(false); return; }
    const mm = e.target.closest('[data-mm]');
    if (mm) { msMarkerMode = mm.dataset.mm; sheet.querySelectorAll('[data-mm]').forEach(b => b.setAttribute('aria-pressed', b === mm)); }
  });
  $('sw-prev').onclick = () => go(-1);
  $('sw-next').onclick = () => go(1);
  $('sw-label').onclick = () => go(1);
  $('sw-play').onclick = () => setPlaying(!playing);
  addEventListener('keydown', e => {
    if (e.target.closest('input,select')) return;
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === ' ') { e.preventDefault(); setPlaying(!playing); }
  });

  const start = () => {
    pristine = $('screen').innerHTML;
    initState(); showVariant(); schedule(1500);
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
})();
