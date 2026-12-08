/* Live-tab update prototype.
   Auto-plays a sequence of balls. Every ball changes everything a real CMS push changes
   (score, overs, CRR/RRR, chase line, partnership, win %, batter, bowler, over summary, commentary).
   Only the score header animates — the rest swaps instantly, exactly like today. */
(() => {
  if (/[?&](bare|static)\b/.test(location.search)) return;   // keeps the Figma pixel-diff view static

  const $ = id => document.getElementById(id);
  // Pausable clock (brand link, 16 Oct): every timer in the simulator runs on it, so Pause freezes the whole screen —
  // pending beats, hand-overs and exits wait with the animations instead of firing underneath them. It shadows
  // setTimeout / clearTimeout inside this file only.
  const clock = (() => {
    const set = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window), jobs = new Map();
    let paused = false, seq = 0;
    const arm = (id, j) => { j.start = performance.now(); j.h = set(() => { jobs.delete(id); j.fn(); }, j.left); };
    return {
      set(fn, ms = 0) { const id = ++seq, j = { fn, left: Math.max(0, +ms || 0) }; jobs.set(id, j); if (!paused) arm(id, j); return id; },
      clear(id) { const j = jobs.get(id); if (!j) return; clear(j.h); jobs.delete(id); },
      pause() { if (paused) return; paused = true; const now = performance.now();
        jobs.forEach(j => { clear(j.h); j.left = Math.max(0, j.left - (now - j.start)); }); },
      resume() { if (!paused) return; paused = false; jobs.forEach((j, id) => arm(id, j)); },
    };
  })();
  const setTimeout = clock.set, clearTimeout = clock.clear;
  const BALL_MS = 5000;

  // ── One central link: every kind of ball in one loop, so each variant shows the whole system.
  //    Plain balls and extras, 4s and 6s, a 50, a 100 and two wickets; something notable every 2nd ball.
  // Handoff link: the final behaviour only, one menu item per kind of ball. Each loop brings its event round every
  // second ball; "Long chase line" mixes everything under a chase line that runs to 1½ lines.
  const GENERAL = ['0', '1', '2', '3', 'Nb', 'Wd', '1', 'Nb3', '0', 'Wd4', '2', 'Nb4'];
  const BOUNDARIES = ['1', '4', '0', '6', '2', '4', '1', '6'];
  const MILESTONES = ['1', { o: '4', ms: 50 }, '0', { o: '6', ms: 100 }, '2', { o: '1', ms: 50 }, '1', { o: '4', ms: 100 }];
  const WICKETS = ['1', 'W', '0', 'W', '2', 'W'];
  const ALL_LOOP = ['1', '4', { o: '4', ms: 50 }, '0', '6', 'W', 'Nb3', { o: '6', ms: 100 }, '2', '4', 'W', 'Wd'];
  // Directions link (17 Oct): the six brand directions as tabs, each with every event that can carry a brand.
  const EV_ALL = ['1', '4', '0', '6', '1', { o: '4', ms: 50 }, '2', 'W', '1', { o: '6', ms: 100 }];
  const EV_BOUND = ['1', '4', '0', '6', '2', '4', '1', '6'];
  const EV_MILE = ['1', { o: '4', ms: 50 }, '0', { o: '6', ms: 100 }, '2', { o: '1', ms: 50 }, '1', { o: '4', ms: 100 }];
  const EV_WKT = ['1', 'W', '0', 'W', '2', 'W'];
  const DIRS = [
    // Duracell (31 Oct): a brand, not a direction — the Ground direction, first tab and the link's landing view;
    // boundaries only for now (designer), so its other filters are hidden
    { dir: 'duracell', fx: 'ground', pitch: true, name: 'Duracell', brand: 'duracell', bname: 'Ground · 4s and 6s',
      about: 'Duracell on the Ground direction', evs: ['boundary'] },
    { dir: 'ground',  name: 'Ground',         brand: 'eternal', bname: 'Eternal',  about: 'Brand ground, logo above the number' },
    { dir: 'word',    name: 'Logo + word',    brand: 'swiggy', bname: 'Swiggy',   about: 'Logo + a word beside the number — "Swiggy ka 6"' },
    { dir: 'flip',    name: 'Marker flip',    brand: 'indigo', bname: 'IndiGo',   about: 'Marker turns into the symbol, logo above the number' },
    { dir: 'beside',  name: 'Logo beside',    brand: 'angelone', bname: 'Angel One', about: 'Logo alone beside the number' },
    { dir: 'sticker', name: 'Sticker',        brand: 'amul', bname: 'Amul',     about: 'Logo plate slapped on beside the number' },
    { dir: 'board',   name: 'Boundary board', brand: 'mrf', bname: 'MRF',      about: 'Chase line row becomes a perimeter board' },
  ];
  const EVENTS = [
    { ev: 'all', name: 'All events', note: '4 · 6 · 50 · wicket · 100', seq: EV_ALL },
    { ev: 'boundary', name: 'Boundaries', note: '4s and 6s', seq: EV_BOUND },
    { ev: 'milestone', name: 'Milestones', note: '50s and 100s — celebration kept', seq: EV_MILE },
    { ev: 'wicket', name: 'Wicket', note: 'Wickets — red kept', seq: EV_WKT },
  ];
  const VARIANTS = [];
  const dirNo = d => DIRS.filter(x => !x.pitch).indexOf(d) + 1;   // directions keep their numbers 1–6 under the brand tab
  DIRS.forEach(d => EVENTS.filter(e => !d.evs || d.evs.includes(e.ev)).forEach(e => VARIANTS.push({
    ...d, ...e, id: `${d.dir}-${e.ev}`, g: d.pitch ? `${d.name} — ${d.bname}` : `${dirNo(d)} · ${d.name} — ${d.bname}`, dname: d.name,
    name: `${e.name}`, note: e.note,
  })));
  VARIANTS.push({ g: 'Reference (no brand)', id: 'unbranded-all', name: 'All events · unbranded', note: 'The handoff behaviour, for comparison', seq: EV_ALL });
  // old brand-link hashes still land on the matching direction
  const ALIAS = { 'duracell-all': 'duracell-boundary', 'duracell-milestone': 'duracell-boundary', 'duracell-wicket': 'duracell-boundary',
    'eternal-six': 'ground-boundary', 'swiggy-colour-sheet': 'word-boundary', 'indigo-ball-seal': 'flip-boundary',
    'angelone-tagline': 'beside-boundary', 'amul-sticker': 'sticker-boundary', 'mrf-boundary-board': 'board-boundary' };
  const SNAPSHOTS = [
    ['https://cricbuzz-live-tab-brand.vercel.app', 'Brand ideas link', 'The earlier link: all brand ideas on sixes, Eternal rounds 1–4'],
    ['https://cricbuzz-live-tab-duracell.vercel.app', 'Duracell pitch link', 'Duracell alone: 4s and 6s, fours, sixes + its rounds'],
    ['archive/2026-10-31-before-duracell/#ground-all', 'Before Duracell', 'This link with the six directions only'],
    ['archive/2026-10-31-duracell-tab-boundaries/#duracell-boundary', 'Duracell tab · boundaries only', 'Duracell as the last tab, 4s and 6s only'],
    ['archive/2026-10-31-duracell-tab-all-events/#duracell-all', 'Duracell tab · every filter', 'Duracell first, with 50 / 100 and wicket'],
  ];
  const MAIN = VARIANTS.map((v, i) => v.a ? -1 : i).filter(i => i >= 0);
  const msMarkerMode = 'flip';   // the locked behaviour keeps 4 → F; the milestone iteration has no flip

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
  // long-chase variant: a realistic extra clause that makes the red line run to ~1½ lines
  const LONG_NEED = '· Match reduced to 18 overs a side, DLS target revised to 189 ';
  function headerValues() {
    return {
      r: String(S.runs), w: String(S.wkts), ov: oversOf(S.balls),
      need: `India need ${S.target - S.runs} runs in ${S.left} balls ` + (current && current.longNeed ? LONG_NEED : ''),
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
    if (!ext) return n === 0 ? ['●', 'neutral dot'] : [String(n), runTone(n)];   // dot ball: ● (as in Figma), not 0
    // no-ball keeps the orange extras tag; a wide is neutral like 0 / 1 / 2 / 3 (same rounded tag shape)
    return [n ? `${ext}+${n}` : ext, ext === 'Wd' ? 'neutral pill' : 'extra pill'];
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
      const w = fxLayer(), main = win.main || tokenColor(msVar(ms)), silver = tokenColor('--ryn-stroke-strong'), glint = tokenColor('--ryn-base-white');
      const hdr = $('score-header'), H = hdr.offsetHeight, Wd = hdr.offsetWidth;
      // protected zone: score + overs + marker, padded — pieces neither start nor show inside it
      const sc = scoreCentre(), ov = $('overs');
      const zone = { x0: sc.left - 10, x1: sc.left + (ov.offsetLeft + ov.offsetWidth - $('score').offsetLeft) + 12 + 24 + 12, y0: sc.top - 8, y1: sc.top + $('score').offsetHeight + 8 };
      const zones = [zone, ...(win.clear || [])];   // v2: the milestone board is kept clear too
      const inZone = (x, y) => zones.some(z => x > z.x0 && x < z.x1 && y > z.y0 && y < z.y1);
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
        // directions link: with a brand, ~30 % of the pieces take the brand colour (milestone colour 45 %, silver 25 %)
        const r0 = rnd(), col = win.brandC ? (r0 < 0.45 ? main : r0 < 0.75 ? win.brandC : silver) : (r0 < 0.68 ? main : silver);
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
    stamp(ms, win, { text = ms, colorVar = msVar(ms), size, strength, inDur = 480, from = 1.12, inEase = 'cubic-bezier(.22,1,.36,1)' } = {}) {   // large, faint text behind the stats — in and out with the marker
      const w = fxLayer('fx-faint'), col = tokenColor(colorVar);
      if (strength) w.style.opacity = strength;
      const st = html(`<span class="fx-stamp" style="color:${col}${size ? `;font-size:${size}px;line-height:${size}px` : ''}">${text}</span>`); w.append(st);
      const IN = inDur, OUT = 420, total = win.outAt + OUT;
      // per-segment easing (in: ease-out like the marker's rise · hold · out: same curve as the marker's exit)
      st.animate([{ transform: `translateY(-50%) scale(${from})`, opacity: 0, easing: inEase },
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

  // ── wicket: exactly the milestone treatment, in red — red sweep, the W marker, and a faint OUT stamp that
  //    arrives and leaves with the marker. Nothing else.
  function wicketMoment(v, o, ver = 1) {
    if (o !== 'W') return onBeat(() => { headerInstant(v); ballChip(o, 'quiet'); });
    const REST = 2100, win = { outAt: 480 + REST };   // same length as the milestone moment
    // OUT at 60px ≈ 123px wide — between "50" (98) and "100" (148) at 92px.
    // Red is more saturated than gold: 6% strength matches the gold stamp's visibility (ΔE ≈ 6.4 vs white).
    // v2: 80px (≈150px wide, the scale of "100") so it clearly reads as a watermark, not as part of the stats; 7%; stronger sweep
    const OUT_STAMP = ver === 2 ? { text: 'OUT', colorVar: '--ryn-content-signal-red', size: 80, strength: 0.07 }
                                : { text: 'OUT', colorVar: '--ryn-content-signal-red', size: 60, strength: 0.06 };
    sheen(ver === 2 ? 'wkt2' : 'wkt', () => { headerInstant(v); moment5b(o, 0, '', REST); CELEB.stamp(0, win, OUT_STAMP); snapHook(); }, BALL_SWEEP);
  }

  // ── Boundary iteration: the locked milestone treatment for 4s and 6s — a sweep and a faint 4 / 6 stamp in the
  //    ball's colour. ΔE-matched (CIELAB vs white) to the locked milestone: sweep ≈ 8.9 → blue 12 %, purple 9 %
  //    (screen.css t-four / t-six). Stamp clearly visible but still a watermark: ΔE ≈ 20.7 → blue 28 %, purple 21 %.
  //    The stamp comes and goes with the marker.
  const BOUNDARY = {
    '4': { tone: 'four', colorVar: '--ryn-content-signal-blue', stamp: 0.28 },
    '6': { tone: 'six', colorVar: '--ryn-content-signal-purple', stamp: 0.21 },
  };
  // stats-aside variant (round 10): the milestone's colour recipe with the milestone's *balance*. In the milestone the
  // number stands out from its wash ~3× as much as the wash stands out from white (ΔE: gold 59 / 17 = 3.4, green 2.6).
  // Matched to ≈ 3.0: wash at milestone level — blue 23 %, purple 22 % — and the number solid for 4, 85 % for 6
  // (purple is the most saturated hue; solid it overpowered its wash, ratio 6.2).
  const BOUNDARY_WASH = { '4': 0.23, '6': 0.22 };
  // handoff: a step below the milestone's solid number, so 50 / 100 stay the special ones — 4 82 %, 6 75 %
  const BOUNDARY_NUM = { '4': 0.82, '6': 0.75 };
  // Round 17: the big word sits on the score's baseline (the bottom line of "33-1"), not floating mid-header.
  // Baselines measured with zero-size inline probes; layout offsets only, so the entrance scale doesn't skew it.
  function baselineOf(el) {
    const p = document.createElement('span'); p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    el.append(p); const r = p.getBoundingClientRect(); p.remove(); return r.top;
  }
  function onScoreBaseline(st) {
    // sub-pixel: probe rects, un-doing the entrance scale (transform-origin is the centre)
    const hdr = $('score-header'), hr = hdr.getBoundingClientRect(), z = hr.width / hdr.offsetWidth;
    const scoreBase = baselineOf($('score'));
    const p = document.createElement('span'); p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    st.append(p); const sr = st.getBoundingClientRect(), py = p.getBoundingClientRect().top; p.remove();
    const k = new DOMMatrix(getComputedStyle(st).transform).d || 1, cy = sr.top + sr.height / 2;
    const stampBase = cy + (py - cy) / k;
    st.style.top = `${parseFloat(getComputedStyle(st).top) + (scoreBase - stampBase) / z}px`;
  }
  const lastStamp = () => [...$('score-header').querySelectorAll('.fx-stamp')].pop();

  // Round 12 — two candidates.
  // A · stats aside: the milestone's choreography 1:1, minus the confetti — number + wash on the beat, marker rest 2100,
  //     all leave at beat + 2580 (+420). (Round 10 had the right arrival but a short hold; round 11 the right hold but a
  //     late arrival.)
  function boundaryMoment(v, o, aside = false) {
    const b = BOUNDARY[o];
    if (!aside) {
      const win = { outAt: 480 + 1200 };
      return sheen(b.tone, () => { headerInstant(v); ballChip(o, 'quiet'); CELEB.stamp(0, win, { text: o, colorVar: b.colorVar, strength: b.stamp }); }, BALL_SWEEP);
    }
    // Round 19: 4 / 6 at 64 px on the score line (as the locked milestone), and the sheen is back — quick and merging:
    // a 900 ms band (cubic-bezier(.4,0,.2,1), decelerating) timed to cross the score on the beat, coming to rest
    // right-aligned and fading (450 → 900 ms) into the wash while the 4 / 6 rises, so it lands rather than passes.
    const win = { outAt: MS_OUT_AT }, beat = headerBeatMs();
    setTimeout(() => statsAside(win), Math.max(0, beat - STATS_LEAD));
    setTimeout(() => swiftSheen(b.tone), Math.max(0, beat - swiftCross()));
    onBeat(() => {
      headerInstant(v); moment5b(o, 0, '', 2100);
      msWash(tokenColor(b.colorVar), BOUNDARY_WASH[o], win);
      CELEB.stamp(0, win, { text: o, colorVar: b.colorVar, size: MS_SIZE, strength: BOUNDARY_NUM[o], inDur: MS_IN, from: MS_FROM, inEase: MS_IN_EASE });
      onScoreBaseline(lastStamp());
    });
  }
  const SWIFT_DUR = 900, SWIFT_EASE = [0.4, 0, 0.2, 1];
  function swiftGeom() { const H = $('score-header').offsetWidth, W = H * BALL_SWEEP.width / 100; return { H, W, x1: H - W }; }
  function swiftCross() {   // ms from the sheen's start until its centre is over the score (x 60)
    const { W, x1 } = swiftGeom();
    return SWIFT_DUR * timeAt(Math.max(0, Math.min(1, (60 - W / 2 + W) / (x1 + W))), SWIFT_EASE);
  }
  function swiftSheen(tone) {
    const hdr = $('score-header'), { x1 } = swiftGeom();
    hdr.querySelectorAll('.sheen-wrap').forEach(w => w.remove());
    const wrap = html(`<div class="sheen-wrap t-${tone}"><div class="sheen-band" style="width:${BALL_SWEEP.width}%"></div></div>`);
    hdr.append(wrap);
    wrap.firstChild.animate([{ transform: 'translateX(-100%)' }, { transform: `translateX(${x1}px)` }],
      { duration: SWIFT_DUR, easing: `cubic-bezier(${SWIFT_EASE.join(',')})`, fill: 'forwards' });
    wrap.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: SWIFT_DUR, fill: 'forwards' })
      .finished.then(() => wrap.remove()).catch(() => {});
  }

  // Wicket · stats aside (round 14): exactly the boundary · stats aside behaviour, in red, with OUT (80 px, as locked).
  // Round 15: round 14 (wash 20 %, OUT 80 %) "bled" — red is the most saturated hue. Calmer than the milestone now:
  // wash 11 % (ΔE ≈ 11.7 vs gold 17.3), OUT 55 % (stands out from its wash ΔE ≈ 54 vs the 50's 59).
  const OUT_WASH = 0.11, OUT_NUM = 0.55;
  // Round 16: OUT 80 → 64 px (≈ 122 px wide, between "50" 98 and "100" 148 at 92 px) — intensity unchanged.
  const OUT_SIZE = 64;
  function wicketAside(v, o) {
    const red = '--ryn-content-signal-red', win = { outAt: MS_OUT_AT };
    setTimeout(() => statsAside(win), Math.max(0, headerBeatMs() - STATS_LEAD));
    onBeat(() => {
      headerInstant(v); moment5b(o, 0, '', 2100);
      msWash(tokenColor(red), OUT_WASH, win);
      CELEB.stamp(0, win, { text: 'OUT', colorVar: red, size: OUT_SIZE, strength: OUT_NUM, inDur: MS_IN, from: MS_FROM, inEase: MS_IN_EASE });
      onScoreBaseline(lastStamp());
    });
  }
  // B · sheen lands: the sweep doesn't exit — it travels in, decelerates and comes to rest on the right, handing over to
  //     the wash (same token) while the 4 / 6 rises on it. Sweep and wash are one continuous element.
  //     Path: band from fully off-left to right-aligned, 1600 ms, cubic-bezier(.5,0,.2,1). The score updates as the band's
  //     centre crosses the score (≈ 0.6 s, same beat as everywhere); the number + wash start when the centre reaches
  //     x 200 (≈ 0.87 s) and are fully in as it settles; the band fades out 1000 → 1700 ms into the wash.
  const LAND_DUR = 1600, LAND_EASE = [0.5, 0, 0.2, 1];
  function boundaryLand(v, o) {
    const b = BOUNDARY[o], hdr = $('score-header'), H = hdr.offsetWidth, W = H * BALL_SWEEP.width / 100, x1 = H - W;
    const tAtC = c => LAND_DUR * timeAt(Math.max(0, Math.min(1, (c - W / 2 + W) / (x1 + W))), LAND_EASE);
    const beat = tAtC(60), emerge = tAtC(200);
    setTimeout(() => statsAside({ outAt: MS_OUT_AT }), Math.max(0, beat - STATS_LEAD));
    hdr.querySelectorAll('.sheen-wrap').forEach(w => w.remove());
    const wrap = html(`<div class="sheen-wrap t-${b.tone}"><div class="sheen-band" style="width:${BALL_SWEEP.width}%"></div></div>`);
    hdr.append(wrap);
    wrap.firstChild.animate([{ transform: 'translateX(-100%)' }, { transform: `translateX(${x1}px)` }],
      { duration: LAND_DUR, easing: `cubic-bezier(${LAND_EASE.join(',')})`, fill: 'forwards' });
    wrap.animate([{ opacity: 1 }, { opacity: 1, offset: 1000 / 1700 }, { opacity: 0 }], { duration: 1700, fill: 'forwards' })
      .finished.then(() => wrap.remove()).catch(() => {});
    setTimeout(() => { headerInstant(v); moment5b(o, 0, '', 2100); }, beat);
    setTimeout(() => {
      const win = { outAt: MS_OUT_AT - (emerge - beat) };   // leaves at beat + 2580, like the milestone
      msWash(tokenColor(b.colorVar), BOUNDARY_WASH[o], win);
      CELEB.stamp(0, win, { text: o, colorVar: b.colorVar, strength: BOUNDARY_NUM[o], inDur: MS_IN, from: MS_FROM, inEase: MS_IN_EASE });
    }, emerge);
  }

  // ── Milestone iteration: sweep + confetti as locked; the marker keeps the ball's data (no flip); a wash in the
  //    milestone colour builds to the right edge with a strong 50 / 100 on it. CRR / RRR / TAR step aside on the beat
  //    and come straight back (no animation) once the wash and number have fully gone.
  const MS_OUT_AT = 480 + 2100;   // same window as the locked moment (marker rest 2100)
  const MS_SIZE = 64;
  const WASH = 0.24, NUM = 1;    // number fully solid in the milestone token; wash raised to match (ΔE ≈ 17 at the right edge)
  // CRR / RRR / TAR fade out in the 200 ms *before* the beat, so they are gone (and their values swap unseen) when the
  // number and wash arrive; they snap back the instant the number has fully gone.
  const STATS_LEAD = 320;   // a slower, softer hand-over (round 5)
  const MS_IN = 720, MS_IN_EASE = 'cubic-bezier(.33,1,.68,1)', MS_FROM = 1.06;
  function statsAside(win) {
    const ext = document.querySelector('.score-ext'), total = STATS_LEAD + win.outAt + 420;
    ext.getAnimations().forEach(a => a.cancel());
    ext.animate([{ opacity: 1, easing: 'cubic-bezier(.45,0,.55,1)' }, { opacity: 0, offset: STATS_LEAD / total }, { opacity: 0 }],
      { duration: total });   // ends at 0 → snaps back to 1 when it finishes
  }
  function msWash(col, strength, win) {   // right-side wash, same envelope as the number (in with it, out with it)
    const w = fxLayer(), total = win.outAt + 420;
    w.append(html(`<span class="fx-wash" style="--ms:${col};opacity:${strength}"></span>`));
    w.animate([{ opacity: 0, easing: MS_IN_EASE }, { opacity: 1, offset: MS_IN / total, easing: 'linear' },
               { opacity: 1, offset: win.outAt / total, easing: 'cubic-bezier(.55,0,.45,1)' }, { opacity: 0 }],
      { duration: total, fill: 'both' }).finished.then(() => w.remove()).catch(() => {});
  }
  function milestoneV2(v, o, ms) {
    const win = { outAt: MS_OUT_AT };
    setTimeout(() => statsAside(win), Math.max(0, headerBeatMs() - STATS_LEAD));
    sheen(ms >= 100 ? 'green' : 'gold', () => {
      headerInstant(v); moment5b(o, 0, '', 2100);   // the ball's own marker, no flip
      msWash(tokenColor(msVar(ms)), WASH, win);
      // Round 18: 92 → 64 px (the same height as OUT) and sat on the score's baseline, like OUT and 4 / 6
      CELEB.stamp(ms, win, { strength: NUM, size: MS_SIZE, inDur: MS_IN, from: MS_FROM, inEase: MS_IN_EASE });
      const st = lastStamp(); onScoreBaseline(st);
      // the number is solid now, so confetti keeps off it like it keeps off the score
      win.clear = [{ x0: st.offsetLeft - 6, x1: st.offsetLeft + st.offsetWidth + 6, y0: st.offsetTop - st.offsetHeight / 2 - 6, y1: st.offsetTop + st.offsetHeight / 2 + 6 }];
      CELEB.confetti(ms, win);
      snapHook();
    }, BALL_SWEEP);
  }

  // one dispatcher per menu item; each in-progress item changes only its own kind of ball
  function locked(v, o, ms) {
    if (ms) return milestoneMoment(v, o, ms, ['stamp', 'confetti']);
    if (o === 'W') return wicketMoment(v, o, 2);
    onBeat(() => { headerInstant(v); ballChip(o, 'quiet'); });
  }
  // the locked set: milestone, boundary and wicket as decided; everything else is the 5b ball update
  function current2(v, o, ms, aside = false) {
    if (ms) return milestoneV2(v, o, ms);
    if (o === 'W') return wicketMoment(v, o, 2);
    if (BOUNDARY[o]) return boundaryMoment(v, o, aside);
    onBeat(() => { headerInstant(v); ballChip(o, 'quiet'); });
  }
  // the final behaviour for every ball: milestone → 50 / 100 moment · W → wicket moment · 4 / 6 → boundary moment ·
  // anything else → the feed-size marker (5b)
  function finalBall(v, o, ms) {
    if (ms) return milestoneV2(v, o, ms);
    if (o === 'W') return wicketAside(v, o);
    if (BOUNDARY[o]) return boundaryMoment(v, o, true);
    onBeat(() => { headerInstant(v); ballChip(o, 'quiet'); });
  }

  /* ═════════ brand moments (brand link) ═════════
     One system, many brands (16 Oct). Every brand moment is the locked boundary moment re-inked in the sponsor's colour
     — sheet, wash, the big number, the marker, CRR / RRR / TAR aside — plus ONE signature piece that is that idea
     (a ground, a sheet, a brand ball, a seal, a line, a rolling name, a filled number, a watermark, an over tag).
     A brand is a kit: name, colours, logo files, a placeholder line. Brand colours are the partners' own (given by the
     designer), so they sit outside Rynora; everything else stays on Rynora tokens.
     Sweep / wash strengths are CIELAB ΔE-matched per colour to the locked purple six (sweep 9 % ≈ ΔE 8.9, wash 22 % ≈ 22.1).
     The big number is solid brand colour (ΔE-matched reds came out pink — off-brand); light brands flip it to their dark.
     Every brand moment holds 1 s longer than the locked boundary (out at beat + 3580, fully gone at beat + 4000). */
  const WHITE = '#FFFFFF';
  const KITS = {
    eternal:     { name: 'Eternal', c: '#0A0A0A', cD: WHITE, on: WHITE, onD: '#0A0A0A', sweep: 0.10,
                   logo: 'assets/eternal-logo.svg', line: 'Every six, delivered by Eternal' },
    cocacola:    { name: 'Coca-Cola', c: '#F40000', on: WHITE, sweep: 0.08, logo: 'assets/brands/cocacola.svg',
                   line: 'Sixes, served cold by Coca-Cola' },
    swiggy:      { name: 'Swiggy', c: '#FF5200', on: WHITE, sweep: 0.10, wash: 0.24, logo: 'assets/brands/swiggy.svg',
                   line: 'Every six, served by Swiggy', text: 'var(--ryn-content-primary)' },   // orange text is 3.3 : 1 — too low
    phonepe:     { name: 'PhonePe', c: '#361968', c2: '#C3A0EC', on: WHITE, numD: '#C3A0EC', sweep: 0.10, wash: 0.44,   // wash in the lavender
                   logo: 'assets/brands/phonepe.svg' },
    indigo:      { name: 'IndiGo', c: '#28348A', on: WHITE, numD: WHITE, sweep: 0.11, wash: 0.26, logo: 'assets/brands/indigo.svg',
                   line: 'Every six takes off' },   // the logo now sits above the 6, so the line no longer names it
    angelone:    { name: 'Angel One', c: '#20307F', on: WHITE, numD: WHITE, sweep: 0.11, wash: 0.26, raster: 'assets/brands/angelone.jpg',
                   line: 'Angel One ka super six' },
    rapido:      { name: 'Rapido', c: '#F9C935', on: '#010101', sweep: 0.11, wash: 0.28, num: '#010101', text: '#010101',
                   logo: 'assets/brands/rapido.svg', line: 'Sixes on the move, with Rapido' },
    asianpaints: { name: 'Asian Paints', c: '#FCB017', c2: '#ED2F24', on: WHITE, ball: '#ED2F24', sweep: 0.10, wash: 0.25,
                   img: 'assets/brands/asianpaints.svg', line: 'Every six, in full colour', text: '#ED2F24' },
    amul:        { name: 'Amul', c: '#E31B00', on: WHITE, sweep: 0.09, wash: 0.22, logo: 'assets/brands/amul.svg',
                   line: 'Six, with love from Amul' },
    // Duracell (pitch, 31 Oct — locked on https://cricbuzz-live-tab-duracell.vercel.app, round 5): black ground, white 4 / 6,
    // copper wordmark (light); marker + sweep black / white like Eternal (copper read like the 50's gold); line one per event,
    // Duracell black (copper drops to 1.1 : 1 where it meets the ground). Dark: deep-copper ground at 65 %, white wordmark,
    // light-copper line.
    duracell:    { name: 'Duracell', c: '#030303', cD: '#8A5021', on: WHITE, onD: WHITE, groundOD: 0.65,
                   ball: '#030303', ballD: WHITE, ballOn: WHITE, ballOnD: '#030303', sw: '#030303', swD: WHITE, sweep: 0.10,
                   text: '#030303', textD: '#C8895D', logoC: '#C8895D', logoCD: WHITE, logo: 'assets/brands/duracell.svg', logoH: 11,
                   lines: { four: 'Power hitting, powered by Duracell', six: 'That\'s the power of a big hit!' } },
    mrf:         { name: 'MRF', c: '#ED1C24', on: WHITE, sweep: 0.09, wash: 0.22, img: 'assets/brands/mrf.png',
                   line: 'This six is powered by MRF' },
  };
  // logo files, loaded once: SVG text (inlined so it can be recoloured / animated) or raster cut-outs
  const LOGO = {};
  Object.entries(KITS).forEach(([k, kit]) => {
    if (kit.logo) fetch(kit.logo).then(r => r.text()).then(t => { LOGO[k] = t; }).catch(() => {});
    if (kit.raster) cutOut(kit.raster).then(p => { LOGO[k] = p; }).catch(e => console.warn('brand logo cut-out failed', k, e));
  });
  // Angel One came as a JPEG on white: knock the white out (colour-to-alpha) and split the stacked logo into its symbol and
  // its wordmark (the two bands of rows separated by the empty gap), each cropped tight.
  async function cutOut(src) {
    const img = new Image();   // onload, not decode(): decode() can stall in a background tab
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = src; });
    const w = img.naturalWidth, h = img.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const a = Math.max(255 - p[i], 255 - p[i + 1], 255 - p[i + 2]) / 255;
      if (a < 0.08) { p[i + 3] = 0; continue; }
      for (let k = 0; k < 3; k++) p[i + k] = Math.max(0, Math.min(255, Math.round((p[i + k] - 255 * (1 - a)) / a)));
      p[i + 3] = Math.round(a * 255);
    }
    cx.putImageData(d, 0, 0);
    const rowOn = y => { for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 60) return true; return false; };
    const bands = []; let s = -1;
    for (let y = 0; y <= h; y++) { const on = y < h && rowOn(y); if (on && s < 0) s = y; if (!on && s >= 0) { bands.push([s, y]); s = -1; } }
    // merge bands closer than 12 px (the ® / descenders), keep the two biggest
    const merged = bands.reduce((m, b) => { const l = m[m.length - 1]; if (l && b[0] - l[1] < 12) l[1] = b[1]; else m.push([...b]); return m; }, []);
    const crop = ([y0, y1]) => {
      let x0 = w, x1 = 0;
      for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0;
      c.getContext('2d').drawImage(cv, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
      return { url: c.toDataURL(), ar: c.width / c.height };
    };
    const big = merged.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])).slice(0, 2).sort((a, b) => a[0] - b[0]);
    return { symbol: crop(big[0]), wordmark: crop(big[1]) };
  }
  // an inline SVG logo at a given height; optional viewBox crop (part of a lock-up) and recolour (single-colour logos)
  function svgLogo(key, h, { crop, recolor } = {}) {
    const el = html(`<span class="b-mark" style="height:${h}px"></span>`);
    let t = LOGO[key] || '';
    if (recolor) t = t.replace(/fill:\s*#[0-9a-fA-F]{3,8}/g, 'fill:currentColor').replace(/fill="(#[0-9a-fA-F]{3,8}|white)"/g, 'fill="currentColor"');   // Duracell's file says fill="white"
    el.innerHTML = t;
    const svg = el.querySelector('svg');
    if (svg) { svg.removeAttribute('width'); svg.removeAttribute('height'); if (crop) svg.setAttribute('viewBox', crop); }
    return el;
  }
  const imgLogo = (src, h, cls = '') => html(`<img class="b-mark ${cls}" src="${src}" alt="" style="height:${h}px">`);

  // the kit's colours ride on the header as CSS variables, so every layer (sheet, wash, marker, number, line) reads them
  // and a theme switch mid-moment is picked up live
  function applyKit(kit) {
    const s = $('score-header').style;
    const set = (n, l, d) => { s.setProperty(`--b-${n}-l`, l); s.setProperty(`--b-${n}-d`, d || l); };
    set('c', kit.c, kit.cD); set('on', kit.on, kit.onD); set('c2', kit.c2 || kit.c);
    set('ball', kit.ball || kit.c, kit.ballD || kit.cD); set('num', kit.num || kit.c, kit.numD || kit.cD);   // numD: dark-mode number for dark brands (navy / deep purple vanish on #0D0D0D)
    set('onnum', kit.onNum || kit.on, kit.onNumD || kit.onD); set('sw', kit.sw || kit.c, kit.swD || kit.cD);
    set('ballon', kit.ballOn || kit.on, kit.ballOnD || kit.onD); set('logo', kit.logoC || kit.on, kit.logoCD || kit.onD);   // Duracell's own roles; default to the old ones
    set('text', kit.text || kit.c, kit.textD || kit.cD || 'var(--ryn-content-primary)');
    s.setProperty('--b-sweep', kit.sweep || 0.1); s.setProperty('--b-ground-od', kit.groundOD || 1);
  }
  // in / hold / out envelope shared by every brand layer (same curves as the number)
  function brandEnvelope(el, win, from, to, delay = 0) {
    const total = win.outAt + 420;
    return el.animate([{ opacity: 0, transform: from, easing: MS_IN_EASE },
                       { opacity: 1, transform: to, offset: Math.min(1, (delay + MS_IN) / total), easing: 'linear' },
                       { opacity: 1, transform: to, offset: win.outAt / total, easing: 'cubic-bezier(.55,0,.45,1)' },
                       { opacity: 0, transform: to }], { duration: total, fill: 'both' });
  }
  // the red chase line steps aside exactly like CRR / RRR / TAR (fades in the 320 ms before the beat, snaps back after)
  function needAside(win) {
    const el = $('need'), total = STATS_LEAD + win.outAt + 420;
    el.getAnimations().forEach(a => a.cancel());
    el.animate([{ opacity: 1, easing: 'cubic-bezier(.45,0,.55,1)' }, { opacity: 0, offset: STATS_LEAD / total }, { opacity: 0 }], { duration: total });
  }
  // round 3: a sponsor expects to be seen a little longer — the brand moment holds 1 s more than the locked boundary
  const BRAND_OUT_AT = 480 + 3100;
  const brandWin = () => ({ outAt: BRAND_OUT_AT });
  const needRow = () => { const n = $('need'); return { top: n.offsetTop, h: n.offsetHeight }; };
  // a front layer for the brand's own pieces (line, logo), removed after the moment
  function brandLayer(win) { const f = fxLayer('fx-brand'); setTimeout(() => f.remove(), win.outAt + 520); return f; }
  // a line in the chase line's place (it steps aside); optional nodes before / after the words
  function brandLine(kit, win, { text = kit.line, before, after, reveal } = {}) {
    const f = brandLayer(win), r = needRow();
    const line = html(`<span class="b-line t14m"><span>${text}</span></span>`);
    if (before) line.prepend(before); if (after) line.append(after);
    line.style.top = r.top + 'px'; f.append(line);
    brandEnvelope(line, win, 'translateY(4px)', 'translateY(0)');
    if (reveal) line.animate([{ clipPath: 'inset(-4px 100% -4px 0)' }, { clipPath: 'inset(-4px 0 -4px 0)' }],
      { duration: 700, delay: 60, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'backwards' });
    return line;
  }
  // a logo on the chase line's row, right-aligned with the number below it
  function rowLogo(node, win, h) {
    const f = brandLayer(win), r = needRow();
    node.classList.add('b-rowlogo'); node.style.top = (r.top + (r.h - h) / 2) + 'px'; f.append(node);
    brandEnvelope(node, win, 'translateY(4px)', 'translateY(0)', 80);
    return node;
  }
  // the marker in the brand's colour (the ball's own label); returns the chip
  function brandChip() {
    const chip = $('ball-flash').querySelector('.bf-chip');
    if (chip) { chip.classList.remove('six', 'four', 'neutral'); chip.classList.add('b-ball'); }
    return chip;
  }
  /* ═════════ brand directions × events (directions link, 17 Oct) ═════════
     Six directions — the designer's final set, each one a template any brand from any category can take — and every event
     that can carry a brand: 4 / 6 (boundary), 50 / 100 (milestone: the celebration stays — sweep, wash, confetti) and the
     wicket (stays an emotional red moment: no sweep, red wash, OUT). The brand comes in through its own pieces: promo line in
     the chase line's place, logo, word, plate, board, ground.
     Colour switch (the open question): "Brand" — the brand recolours the event's signal (marker, sweep, wash, number) on
     boundaries and milestones; "Event" — the event keeps its meaning colours (blue 4, purple 6, gold 50, green 100) and the
     brand only colours its own pieces. Wickets keep red in both. */
  const EV = {
    four:    { key: 'four',    text: '4',   word: 'four',    tone: 'four',  sig: '--ryn-content-signal-blue',   wash: 0.23, num: 0.82 },
    six:     { key: 'six',     text: '6',   word: 'six',     tone: 'six',   sig: '--ryn-content-signal-purple', wash: 0.22, num: 0.75 },
    fifty:   { key: 'fifty',   text: '50',  word: 'fifty',   tone: 'gold',  sig: '--ryn-content-signal-yellow', wash: 0.24, num: 1, ms: 50 },
    hundred: { key: 'hundred', text: '100', word: 'hundred', tone: 'green', sig: '--ryn-content-signal-green',  wash: 0.24, num: 1, ms: 100 },
    wicket:  { key: 'wicket',  text: 'OUT', word: 'wicket',  tone: null,    sig: '--ryn-content-signal-red',    wash: 0.11, num: 0.55 },
  };
  const eventOf = (o, ms) => ms ? (ms >= 100 ? EV.hundred : EV.fifty) : o === 'W' ? EV.wicket : o === '4' ? EV.four : o === '6' ? EV.six : null;
  let colourMode = (() => {
    const q = (location.search.match(/[?&]colour=(brand|event)/) || [])[1]; if (q) return q;
    try { return localStorage.getItem('livetab-brand-colour') || 'brand'; } catch (e) { return 'brand'; }
  })();
  // promo line for the event: the brand's line with "six" swapped for the event's word; wickets get a neutral line
  function promo(kit, ev) {
    if (ev === EV.wicket) return kit.wline || `Wicket, presented by ${kit.name}`;
    if (kit.lines && kit.lines[ev.key]) return kit.lines[ev.key];
    return (kit.line || '').replace(/\bsix\b/i, m => m[0] === 'S' ? ev.word[0].toUpperCase() + ev.word.slice(1) : ev.word);
  }
  // confetti keeps off the number and every brand piece (logos must stay readable)
  function clearZones(st) {
    const z = [{ x0: st.offsetLeft - 6, x1: st.offsetLeft + st.offsetWidth + 6, y0: st.offsetTop - st.offsetHeight / 2 - 6, y1: st.offsetTop + st.offsetHeight / 2 + 6 }];
    $('score-header').querySelectorAll('.fx-brand > *').forEach(n =>
      z.push({ x0: n.offsetLeft - 4, x1: n.offsetLeft + n.offsetWidth + 4, y0: n.offsetTop - 4, y1: n.offsetTop + n.offsetHeight + 4 }));
    return z;
  }
  function brandEvent(v, o, ms, dir) {
    const ev = eventOf(o, ms);
    if (!ev) return onBeat(() => { headerInstant(v); ballChip(o, 'quiet'); });
    const key = dir.brand, kit = KITS[key], D = DIR_FX[dir.fx || dir.dir];
    const signal = colourMode === 'event' || ev === EV.wicket;
    const win = brandWin(), beat = headerBeatMs();
    applyKit(kit);
    setTimeout(() => { statsAside(win); needAside(win); }, Math.max(0, beat - STATS_LEAD));
    const land = () => {
      headerInstant(v); moment5b(o, 0, '', BRAND_OUT_AT - 480);   // the ball's own marker, held as long as the brand
      const chip = $('ball-flash').querySelector('.bf-chip');
      if (!signal) brandChip();
      if (D.ground) {   // the brand ground slides forward and lands (replaces the wash)
        const g = fxLayer('fx-brand-ground'); g.append(html('<span class="b-ground"></span>'));
        brandEnvelope(g.firstChild, win, 'translateX(-15%)', 'translateX(0)').finished.then(() => g.remove()).catch(() => {});
      } else msWash(signal ? tokenColor(ev.sig) : 'var(--b-c2)', signal ? ev.wash : (kit.wash || 0.22), win);
      // the number: 64 px on the score baseline — event colour (its locked strength) or solid brand colour; on a ground it
      // is solid (white in brand colours, the event colour otherwise)
      CELEB.stamp(0, win, { text: ev.text, colorVar: signal ? ev.sig : '--ryn-content-primary', size: MS_SIZE,
        strength: signal && !D.ground ? ev.num : 1, inDur: MS_IN, from: MS_FROM, inEase: MS_IN_EASE });
      const st = lastStamp(); if (!signal) st.classList.add(D.ground ? 'b-on' : 'b-num');
      onScoreBaseline(st);
      D.pieces({ key, kit, win, chip, st, ev, signal });
      if (ev.ms) {   // the celebration stays: confetti in the milestone colour + silver, with brand-colour pieces in brand mode
        win.clear = clearZones(st); win.main = tokenColor(ev.sig);
        if (!signal) win.brandC = getComputedStyle($('score-header')).getPropertyValue('--b-c').trim();
        CELEB.confetti(ev.ms, win);
      }
      snapHook();
    };
    if (ev === EV.wicket) return onBeat(land);                         // wicket: no sweep (as locked)
    if (ev.ms) return sheen(signal ? ev.tone : 'brand', land, BALL_SWEEP);  // milestone: the full sweep, lands on the beat
    setTimeout(() => swiftSheen(signal ? ev.tone : 'brand'), Math.max(0, beat - swiftCross()));   // boundary: quick sheen
    onBeat(land);
  }

  /* ── placement helpers ── */
  function numBox(st) {
    const hdr = $('score-header'), z = hdr.getBoundingClientRect().width / hdr.offsetWidth;
    const base = (baselineOf($('score')) - hdr.getBoundingClientRect().top) / z;
    return { left: st.offsetLeft, mid: base - 0.711 * MS_SIZE / 2, z };
  }
  // a piece beside the number, centred on its digits; shrinks to fit when the number is wide (100, OUT) so it never
  // reaches the marker's spot
  function besideNum(st, node, win, { gap = 10, from = 'translateX(-8px)', delay = 120 } = {}) {
    const f = brandLayer(win), nb = numBox(st), hdr = $('score-header');
    const box = html('<span class="b-beside"></span>'); box.append(node); f.append(box);
    const bfx = ($('ball-flash').getBoundingClientRect().left - hdr.getBoundingClientRect().left) / nb.z;
    const w = node.offsetWidth, h = node.offsetHeight, maxW = nb.left - gap - (bfx + 4 + 20 + 12);
    const k = Math.min(1, maxW / w);
    if (k < 1) { node.style.transform = `scale(${k.toFixed(3)})`; node.style.transformOrigin = '100% 0'; node.style.position = 'absolute'; node.style.right = '0'; }
    box.style.width = (w * k) + 'px'; box.style.height = (h * k) + 'px';
    box.style.left = (nb.left - gap - w * k) + 'px'; box.style.top = (nb.mid - h * k / 2) + 'px';
    return brandEnvelope(box, win, from, 'translateX(0)', delay);
  }
  // the marker turns over to the brand's symbol mid-rest, on the brand ball
  function flipToSymbol(chip, symbolNode) {
    if (!chip) return;
    chip.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 170, delay: 850, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' })
      .finished.then(() => {
        chip.textContent = ''; chip.classList.remove('six', 'four', 'neutral', 'wkt'); chip.classList.add('b-ball', 'b-seal');
        chip.append(symbolNode);
        chip.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
      }).catch(() => {});
  }

  /* ── the six directions: what each adds on top of the shared event moment ── */
  const DIR_FX = {
    // 1 · Ground — brand ground on the right (S-curve, white → brand), logo above the number, promo line
    ground: { ground: true, pieces({ key, kit, win, ev }) {
      brandLine(kit, win, { text: promo(kit, ev) });
      const lh = kit.logoH || 16;
      rowLogo(svgLogo(key, lh, { recolor: true }), win, lh).classList.add('b-logo-c');
    } },
    // 2 · Logo + word — the logo with a small word under it, beside the number: reads "Swiggy ka 6"
    word: { pieces({ key, kit, win, st, ev }) {
      brandLine(kit, win, { text: promo(kit, ev) });
      const lock = html('<span class="b-ka"></span>');
      lock.append(svgLogo(key, 24), html(`<span class="b-ka-word">${kit.word || 'ka'}</span>`));
      besideNum(st, lock, win, { gap: 12 });
    } },
    // 3 · Marker flip — the marker turns into the brand's symbol; logo above the number
    flip: { pieces({ key, kit, win, chip, ev }) {
      brandLine(kit, win, { text: promo(kit, ev) });
      rowLogo(svgLogo(key, 14, { recolor: true }), win, 14).classList.add('b-tint');
      flipToSymbol(chip, svgLogo(key, 14, { crop: '176 -1 50 48', recolor: true }));
    } },
    // 4 · Logo beside — the logo alone beside the number, centred on it
    beside: { pieces({ key, kit, win, st, ev }) {
      brandLine(kit, win, { text: promo(kit, ev), reveal: true });
      const L = LOGO[key]; if (!L) return;
      const lock = html('<span class="b-lockup"></span>');
      const sym = imgLogo(L.symbol.url, 28); sym.style.width = (28 * L.symbol.ar).toFixed(1) + 'px';
      const wm = imgLogo(L.wordmark.url, 17); wm.style.width = (17 * L.wordmark.ar).toFixed(1) + 'px';
      lock.append(sym, wm);
      besideNum(st, lock, win, { gap: 12, delay: 200 });
    } },
    // 5 · Sticker — the logo on a brand plate, slapped on beside the number with a tilt
    sticker: { pieces({ key, kit, win, st, ev }) {
      brandLine(kit, win, { text: promo(kit, ev) });
      const plate = html('<span class="b-sticker"></span>');
      plate.append(kit.img ? imgLogo(kit.img, 20) : svgLogo(key, 20, { recolor: true }));
      const f = brandLayer(win), nb = numBox(st); f.append(plate);
      plate.style.left = (nb.left - 14 - plate.offsetWidth) + 'px'; plate.style.top = (nb.mid - plate.offsetHeight / 2) + 'px';
      const total = win.outAt + 420, T = 'rotate(-6deg) scale(1)';
      plate.animate([{ opacity: 0, transform: 'rotate(-16deg) scale(1.7)', easing: 'cubic-bezier(.3,1.4,.6,1)' },
                     { opacity: 1, transform: T, offset: 460 / total, easing: 'linear' },
                     { opacity: 1, transform: T, offset: win.outAt / total, easing: 'cubic-bezier(.55,0,.45,1)' },
                     { opacity: 0, transform: T }], { duration: total, delay: 160, fill: 'both' });
    } },
    // 6 · Boundary board — the chase line's row becomes the brand's perimeter board, logo + promo running across
    board: { pieces({ key, kit, win, ev }) {
      const f = brandLayer(win), r = needRow();
      const unit = () => { const u = html(`<span class="b-board-unit"><span class="t12m">${promo(kit, ev)}</span></span>`);
        u.prepend(kit.img ? imgLogo(kit.img, 16) : svgLogo(key, 14, { recolor: true })); return u; };
      const board = html('<div class="b-board"><div class="b-board-run"></div></div>'), run = board.firstChild;
      for (let i = 0; i < 6; i++) run.append(unit());
      board.style.top = (r.top - 4) + 'px'; f.append(board);
      const total = win.outAt + 420;
      board.animate([{ transform: 'perspective(300px) rotateX(-90deg)', opacity: 0, easing: 'cubic-bezier(.22,1,.36,1)' },
                     { transform: 'perspective(300px) rotateX(0deg)', opacity: 1, offset: 420 / total, easing: 'linear' },
                     { transform: 'perspective(300px) rotateX(0deg)', opacity: 1, offset: win.outAt / total, easing: 'cubic-bezier(.55,0,.45,1)' },
                     { transform: 'perspective(300px) rotateX(90deg)', opacity: 0 }], { duration: total, fill: 'both' });
      const uw = run.firstChild.offsetWidth + 24;   // one unit per loop, at an LED-board pace of 36 px/s
      run.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-uw}px)` }], { duration: uw / 36 * 1000, iterations: Infinity });
    } },
  };
  function brandOverEnd() {}   // (round-1 over tag lives on the brand link only)

  const VARIANT_FX = Object.fromEntries(VARIANTS.map(v => [v.id, v.dir ? ((vv, o, ms) => brandEvent(vv, o, ms, v)) : finalBall]));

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
    S.lastStriker = si;   // who faced this ball (the milestone board names them)
    VARIANT_FX[current.id](headerValues(), outcome, msHit || 0);
    if (overDone) onBeat(brandOverEnd);   // brand link: the MRF over tag leaves with the over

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
    initState(); applyLayout();
    if (window.snapHugText) snapHugText();
  }
  // long-chase variant: the header grows by a line (as it would in the app) and the red line wraps
  function applyLayout() {
    $('screen').classList.toggle('long-need', !!current.longNeed);
    setText($('need'), headerValues().need);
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
  const item = (v, i, sub) => `<button class="sw-item" data-i="${i}"><span>${sub ? `<em>${v.g} · </em>` : ''}${v.name}</span><small>${v.note}</small></button>`;
  const mainGroups = [...new Set(MAIN.map(i => VARIANTS[i].g))];
  // theme switch: Light | Dark — opens on whatever the system uses; a pick is remembered
  const isDark = () => document.documentElement.classList.contains('dark');
  const sheet = html(`<div class="sw-sheet" id="sw-sheet" hidden>
    <div class="sw-toggle"><span>Theme</span>
      <span class="sw-seg">${['light', 'dark'].map(m => `<button data-theme="${m}" aria-pressed="${(m === 'dark') === isDark()}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</span></div>
    <div class="sw-toggle"><span>Colour of 4 / 6 / 50 / 100 (wickets stay red)</span>
      <span class="sw-seg">${COLOUR_BTNS()}</span></div>
    ${mainGroups.map(g => `<div class="sw-group">${g}</div>` + MAIN.filter(i => VARIANTS[i].g === g).map(i => item(VARIANTS[i], i)).join('')).join('')}
    ${SNAPSHOTS.length || VARIANTS.some(v => v.a) ? '<div class="sw-divider"></div><div class="sw-group">Earlier links</div>' : ''}
    ${VARIANTS.map((v, i) => v.a ? item(v, i, true) : '').join('')}
    ${SNAPSHOTS.map(([href, name, note]) => `<a class="sw-item" href="${href}"><span><em>Earlier build · </em>${name}</span><small>${note}</small></a>`).join('')}
  </div>`);
  document.body.append(sheet);
  // Directions link: the six directions as tabs (desktop), events + the colour switch under them; the menu sheet has the same
  function COLOUR_BTNS() { return ['brand', 'event'].map(m => `<button data-colour="${m}" aria-pressed="${m === colourMode}">${m === 'brand' ? 'Brand colours' : 'Event colours'}</button>`).join(''); }
  const bar = html(`<div class="dir-bar" role="navigation" aria-label="Brand directions">
    <div class="dir-row dir-tabs">${DIRS.map(d => `<button class="dir-tab${d.pitch ? ' dir-pitch' : ''}" data-dir="${d.dir}"><span>${d.pitch ? d.name : `${dirNo(d)} · ${d.name}`}</span><small>${d.bname}</small></button>${d.pitch ? '<span class="dir-sep" aria-hidden="true"></span>' : ''}`).join('')}</div>
    <div class="dir-row"><span class="sw-seg dir-ev">${EVENTS.map(e => `<button data-ev="${e.ev}">${e.name}</button>`).join('')}</span>
      <span class="sw-seg dir-col">${COLOUR_BTNS()}</span></div></div>`);
  (document.querySelector('.stage-wrap') || document.body.firstChild).before(bar);
  const pick = (dir, ev) => { let i = VARIANTS.findIndex(v => v.dir === dir && v.ev === ev);
    if (i < 0) i = VARIANTS.findIndex(v => v.dir === dir);   // a tab without that event lands on its first
    if (i < 0) return; idx = i; showVariant(); reset(); schedule(1200); };
  bar.addEventListener('click', e => {
    const t = e.target.closest('[data-dir]'); if (t) return pick(t.dataset.dir, current.ev || 'all');
    const ev = e.target.closest('[data-ev]'); if (ev) return pick(current.dir || DIRS[0].dir, ev.dataset.ev);
    const c = e.target.closest('[data-colour]'); if (c) setColour(c.dataset.colour);
  });
  function setColour(m) {
    colourMode = m; try { localStorage.setItem('livetab-brand-colour', m); } catch (e) {}
    document.querySelectorAll('[data-colour]').forEach(b => b.setAttribute('aria-pressed', b.dataset.colour === m));
    reset(); schedule(1200);
  }

  const hashId = (h => ALIAS[h] || h)(location.hash.slice(1));
  let idx = Math.max(0, VARIANTS.findIndex(v => v.id === hashId));
  if (!location.hash) idx = 0;
  let current = VARIANTS[idx];
  let playing = true, timer = null, progress = null;

  function syncBar() {
    document.querySelectorAll('.dir-bar [data-dir]').forEach(b => b.setAttribute('aria-pressed', b.dataset.dir === current.dir));
    document.querySelectorAll('.dir-bar [data-ev]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.ev === current.ev);
      b.hidden = !VARIANTS.some(v => v.dir === current.dir && v.ev === b.dataset.ev); });   // Duracell shows Boundaries only
  }
  function showVariant() {
    current = VARIANTS[idx];
    $('sw-name').textContent = current.name;
    $('sw-meta').textContent = current.note;
    document.querySelectorAll('.sw-item').forEach(b => b.setAttribute('aria-current', +b.dataset.i === idx));
    history.replaceState(null, '', '#' + current.id);
    syncBar();
    const bf = $('ball-flash'); if (bf) bf.textContent = '';
    document.querySelectorAll('#overs .bf-chip').forEach(c => c.remove());
    const box = $('ball-flash'); if (box) box.textContent = '';
  }
  function go(d) {
    const k = MAIN.indexOf(idx);
    idx = k < 0 ? MAIN[0] : MAIN[(k + d + MAIN.length) % MAIN.length];
    showVariant(); reset(); schedule(1200);
  }

  function schedule(ms) {
    clearTimeout(timer); timer = null;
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
  // Pause freezes everything on screen mid-motion (marker, sweep, wash, number, logo, score roll, confetti, the feed's
  // ease-in) and every pending step; Play carries on from the exact frame.
  let held = [];
  function setPlaying(p) {
    if (p === playing) return;
    playing = p;
    sw.classList.toggle('paused', !p);
    $('sw-play').setAttribute('aria-label', p ? 'Pause' : 'Play');
    if (!p) {
      held = document.getAnimations().filter(a => a.playState === 'running');
      held.forEach(a => a.pause()); clock.pause();
      return;
    }
    held.forEach(a => { try { a.play(); } catch (e) {} }); held = [];
    clock.resume();
    if (!timer) {   // paused before the next ball was scheduled (e.g. a variant switch while paused)
      const d = progress ? progress.effect.getComputedTiming().duration : BALL_MS;
      const left = d - (progress ? progress.currentTime || 0 : 0);
      schedule(left > 50 ? left : 600);
    }
  }

  const syncThemeButtons = () => sheet.querySelectorAll('[data-theme]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.theme === 'dark') === isDark()));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => setTimeout(syncThemeButtons));
  const openSheet = open => { sheet.hidden = !open; $('sw-menu').setAttribute('aria-expanded', open); };
  $('sw-menu').onclick = () => openSheet(sheet.hidden);
  sheet.addEventListener('click', e => {
    const it = e.target.closest('.sw-item');
    if (it && it.dataset.i !== undefined) { idx = +it.dataset.i; showVariant(); reset(); schedule(1200); openSheet(false); return; }
    if (it) return;   // earlier-build links navigate normally
    const cb = e.target.closest('[data-colour]'); if (cb) { setColour(cb.dataset.colour); return; }
    const th = e.target.closest('[data-theme]');
    if (th && window.setThemeMode) { window.setThemeMode(th.dataset.theme); syncThemeButtons(); }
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
    initState(); showVariant(); applyLayout(); schedule(1500);
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
})();
