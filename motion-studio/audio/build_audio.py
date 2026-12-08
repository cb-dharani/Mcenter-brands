"""Synthesize the score + SFX for "The Red Thread", measure the beat grid, master to -14 LUFS.

Stages:
  1. score  -> audio/score.wav   (music + drums on a nominal 120 BPM grid)
  2. measure -> beats.json / film/beats.js (librosa beat track, fitted to a linear grid)
  3. sfx    -> placed on the MEASURED grid
  4. mix + loudnorm (ffmpeg, two pass) -> audio/mix.wav
"""
import json, subprocess, re, os
import numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfilt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
BPM = 120.0
SPB = 60.0 / BPM
DUR = 46.0
N = int(SR * DUR)
rng = np.random.default_rng(1851)

def T(n): return np.arange(n) / SR
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def noise(n): return rng.standard_normal(n)

def add(buf, sig, t0, g=1.0, pan=0.0):
    i = int(round(t0 * SR))
    if i >= buf.shape[1] or i + len(sig) <= 0: return
    if i < 0: sig, i = sig[-i:], 0
    s = sig[: buf.shape[1] - i] * g
    buf[0, i:i + len(s)] += s * np.sqrt(0.5 * (1 - pan))
    buf[1, i:i + len(s)] += s * np.sqrt(0.5 * (1 + pan))

# ---------- instruments ----------
def thump(f_end=46, f_start=120, decay=0.20, dur=0.55):
    n = int(SR * dur); t = T(n)
    f = f_end + (f_start - f_end) * np.exp(-t / 0.028)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / decay)
    click = lp(noise(n), 2500) * np.exp(-t / 0.006) * 0.5
    chug = bp(noise(n), 80, 400) * np.exp(-t / 0.05) * 0.6   # exhaust "potato" grit
    return np.tanh(1.8 * (body + click + chug)) * 0.9

def clap():
    n = int(SR * 0.3); t = T(n)
    e = np.zeros(n)
    for k, d in enumerate([0, 0.011, 0.022]):
        i = int(d * SR); e[i:] += np.exp(-(t[: n - i]) / (0.012 if k < 2 else 0.11))
    return bp(noise(n), 900, 4200) * e * 0.55

def tick(f=3200, d=0.025):
    n = int(SR * 0.06); t = T(n)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / d) * 0.5 + hp(noise(n), 4000) * np.exp(-t / 0.003) * 0.4)

def hat():
    n = int(SR * 0.08); t = T(n)
    return hp(noise(n), 7000) * np.exp(-t / 0.018) * 0.35

def metal(f0=170, dur=1.8, boom=True):
    n = int(SR * dur); t = T(n); s = np.zeros(n)
    for r, a, d in [(1, 1, 0.9), (2.76, .7, .5), (5.40, .5, .3), (8.93, .35, .18), (13.3, .2, .1)]:
        s += a * np.sin(2 * np.pi * f0 * r * t + rng.uniform(0, 6)) * np.exp(-t / d)
    s += hp(noise(n), 2000) * np.exp(-t / 0.01) * 1.2
    if boom: s += thump(38, 90, 0.35, dur) * 1.2
    return np.tanh(s * 0.6)

def ks(f, dur=1.5, decay=0.996, bright=0.5, buzz=0.0):
    n = int(SR * dur); L = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, L); buf = lp(buf, 200 + bright * 8000)
    out = np.zeros(n)
    for i in range(n):
        v = buf[i % L]; out[i] = v
        buf[i % L] = decay * 0.5 * (v + buf[(i + 1) % L])
    if buzz: out = out + buzz * np.tanh(6 * out) * 0.3
    return out

def tabla(kind):
    n = int(SR * 0.6); t = T(n)
    if kind == 'na':
        s = np.sin(2 * np.pi * 620 * t) * np.exp(-t / 0.09) + np.sin(2 * np.pi * 1240 * t) * np.exp(-t / 0.04) * 0.4
        s += bp(noise(n), 2000, 6000) * np.exp(-t / 0.004) * 0.6
        return s * 0.45
    f = 75 + 60 * np.exp(-t / 0.08)                       # ge: pitch-bent bass drum
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.25)
    return s * 0.7

def saw(f, n):
    ph = (np.arange(n) * f / SR) % 1.0
    return 2 * ph - 1

def pad(notes, dur, cutoff=1400, att=0.6):
    n = int(SR * dur); t = T(n); s = np.zeros(n)
    for m in notes:
        for det in (-0.08, 0.0, 0.08):
            s += saw(hz(m + det), n)
    s = lp(s, cutoff, 2) / (3 * len(notes))
    env = np.minimum(1, t / att) * np.minimum(1, (dur - t) / 0.4).clip(0, 1)
    return s * env

def bass(m, dur):
    n = int(SR * dur); t = T(n)
    s = np.sin(2 * np.pi * hz(m) * t) + 0.3 * lp(saw(hz(m), n), 500)
    return s * np.exp(-t / 0.35) * np.minimum(1, t / 0.005) * 0.5

def sweep_tone(f0, f1, dur, harm=(1, .3, .12)):
    n = int(SR * dur); t = T(n)
    f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return sum(a * np.sin((k + 1) * ph) for k, a in enumerate(harm))

def whoosh(dur=1.6, flutter=17):
    n = int(SR * dur); t = T(n)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    s = lp(noise(n), 900) * env * (0.7 + 0.3 * np.sin(2 * np.pi * flutter * t))
    return s * 0.9

def riser(dur):
    n = int(SR * dur); t = T(n); x = t / dur
    s = hp(noise(n), 1500) * x ** 2 * 0.5 + sweep_tone(180, 1400, dur, (0.25, 0.08)) * x ** 1.5
    return s

def clunk():
    n = int(SR * 0.4); t = T(n)
    return (thump(55, 160, 0.06, 0.4) * 0.8 + bp(noise(n), 1500, 5000) * np.exp(-t / 0.004) * 0.9)

def beep(f=700, dur=0.08):
    n = int(SR * dur); t = T(n)
    e = np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.004)
    return np.sin(2 * np.pi * f * t) * e * 0.3

# ---------- 1. score ----------
def score():
    mus = np.zeros((2, N))
    B = lambda b: b * SPB
    D, F, A, Bb, C, E, G = 50, 53, 57, 46, 48, 52, 55   # D minor world, Sa = D
    prog = [[D, F, A], [Bb, D, F], [F, A, C + 12], [C, E, G]]
    roots = [D - 12, Bb - 12, F - 12, C - 12]

    # intro pad + clock-tick needle (0-16)
    add(mus, pad([D, A], B(16), 900, 2.0), 0, 0.5)
    for b in range(0, 12): add(mus, tick(3200 if b % 2 == 0 else 2600), B(b), 0.6, -0.3 if b % 2 else 0.3)
    for b in np.arange(12, 16, 0.5): add(mus, tick(3600, 0.015), B(b), 0.5)
    for k, m in enumerate([D + 12, F + 12, A + 12, D + 24]):        # spokes being laced
        add(mus, ks(hz(m), 1.2, 0.995, 0.8), B(12 + k), 0.6, -0.4 + 0.27 * k)

    def groove(b0, b1, gain=1.0, ghost=True, claps=True, hats=True):
        for b in range(b0, b1):
            add(mus, thump(), B(b), 1.0 * gain)
            if ghost: add(mus, thump(42, 95, 0.12), B(b + 0.75), 0.45 * gain)
            if claps and b % 2 == 1: add(mus, clap(), B(b), 0.8 * gain)
            if hats:
                for h in (0.5,): add(mus, hat(), B(b + h), 0.8 * gain, 0.4)

    def chords(b0, b1, gain=0.55, cutoff=1600, bassline=True):
        for b in range(b0, b1, 8):
            i = (b // 8) % 4
            add(mus, pad(prog[i], B(min(8, b1 - b)) + 0.2, cutoff, 0.15), B(b), gain)
            if bassline:
                for e in np.arange(0, min(8, b1 - b), 0.5):
                    add(mus, bass(roots[i] + (12 if e % 2 == 1.5 else 0), 0.3), B(b + e), 0.55)

    # 16-32 : first motorcycle + Bullet
    groove(16, 32); chords(16, 32)
    # 32-40 : war, half-time, morse "R E"
    for b in range(32, 40, 2): add(mus, thump(40, 80, 0.4, 0.8), B(b), 0.9)
    add(mus, pad([D - 12, A - 12, D], B(8), 600, 1.0), B(32), 0.6)
    morse = [(0, 1), (1, 3), (2, 1), (4, 1)]                     # .-.  .
    for rep in (34, 37):
        for k, (o, ln) in enumerate([(0, .12), (.25, .36), (.75, .12), (1.25, .12)]):
            add(mus, beep(720, ln), B(rep) + o * SPB * 2, 0.8, 0.5)
    # 40-54 : India — tanpura + tabla, thump continues
    for b in range(40, 54, 2):
        for k, m in enumerate([A - 12, D, D, D - 12]):
            add(mus, ks(hz(m), 2.2, 0.9985, 0.35, buzz=1.0), B(b) + k * SPB * 0.5, 0.35, -0.5 + 0.33 * k)
    pattern = ['ge', 'na', 'na', 'ge', 'na', 'ge', 'na', 'na']
    for b in range(40, 54):
        for k in range(2):
            add(mus, tabla(pattern[(2 * b + k) % 8]), B(b + 0.5 * k), 0.6, 0.2)
        add(mus, thump(), B(b), 0.55)
    add(mus, pad([D, A, D + 12], B(14), 1000, 1.5), B(40), 0.35)
    # 54-68 : build back, full groove
    groove(54, 68); chords(54, 68, 0.6, 2200)
    # 68-76 : twins — two thumps per beat, L/R cylinders
    for b in range(68, 76):
        add(mus, thump(), B(b), 1.0, -0.45)
        add(mus, thump(48, 125), B(b + 0.5), 0.85, 0.45)
        if b % 2 == 1: add(mus, clap(), B(b), 0.9)
        add(mus, hat(), B(b + 0.25), 0.6, 0.5); add(mus, hat(), B(b + 0.75), 0.6, -0.5)
    chords(68, 76, 0.65, 2800)
    # 76-82 : engine off — only air and the pad
    add(mus, pad([D + 12, A + 12, E + 12], B(6), 2400, 1.0), B(76), 0.35)
    # 82 : the last thump + full chord, ring out
    add(mus, pad([D - 12, D, F, A, E + 12], DUR - B(82), 2000, 0.05), B(82), 0.8)
    add(mus, bass(D - 24, 3.0), B(82), 1.2)
    return mus

# ---------- 2. measure ----------
def measure(mus):
    mono = mus.mean(0)
    y = librosa.resample(mono, orig_sr=SR, target_sr=22050)
    hop = 128
    env = librosa.onset.onset_strength(y=y, sr=22050, hop_length=hop)
    tempo, _ = librosa.beat.beat_track(onset_envelope=env, sr=22050, hop_length=hop, start_bpm=BPM)
    # search the (period, offset) grid that lands on the most onset energy; tracker tempo seeds the search
    seed = 60.0 / float(np.atleast_1d(tempo)[0])
    fr = lambda t: np.clip((t * 22050 / hop).astype(int), 0, len(env) - 1)
    best = (-1, None, None)
    for per in np.unique(np.concatenate([np.linspace(0.485, 0.515, 301), [seed]])):
        for off in np.linspace(0, per, 200, endpoint=False):
            s = env[fr(off + per * np.arange(int(44 / per)))].sum()
            if s > best[0]: best = (s, per, off)
    _, per, first = best
    grid = [round(first + per * i, 4) for i in range(0, int(DUR / per) + 1)]
    # residual: distance from each strong onset peak to the nearest grid line
    peaks = librosa.onset.onset_detect(onset_envelope=env, sr=22050, hop_length=hop, units='time')
    g = np.array(grid); d = np.array([np.abs(g - p).min() for p in peaks])
    on_grid = d[d < per / 4]
    info = dict(bpm=round(60 / per, 3), period=round(per, 5), offset=round(first, 4),
                tracker_bpm=round(60 / seed, 2), onsets=len(peaks),
                mean_residual_ms=round(float(on_grid.mean()) * 1000, 2), beats=grid)
    json.dump(info, open(os.path.join(ROOT, 'beats.json'), 'w'), indent=1)
    open(os.path.join(ROOT, 'film', 'beats.js'), 'w').write('window.BEATS=' + json.dumps(info) + ';\n')
    print(f"measured {info['bpm']} BPM, offset {info['offset']}s, residual {info['mean_residual_ms']}ms over {len(peaks)} onsets (tracker said {info['tracker_bpm']})")
    return np.array(grid)

# ---------- 3. sfx on the measured grid ----------
def sfx(grid):
    fx = np.zeros((2, N))
    B = lambda b: float(grid[int(b)] + (b - int(b)) * (grid[1] - grid[0]))
    add(fx, hp(noise(int(SR * 0.35)), 3000) * np.exp(-T(int(SR * 0.35)) / 0.05) * np.linspace(0, 1, int(SR * .35)) ** 3, B(0) + 0.05, 0.6, -0.6)   # thread whip
    add(fx, metal(170), B(6), 0.9)                       # 1893 rifle contract
    add(fx, metal(240, 1.2), B(9), 0.8)                  # ROYAL stamp
    add(fx, riser(B(16) - B(12)), B(12), 0.7)
    add(fx, metal(90, 2.2), B(16), 0.7)                  # drop: the engine fires
    for b in (24, 28): add(fx, hp(noise(int(SR * .5)), 600) * np.exp(-T(int(SR * .5)) / .12) * .6, B(b), 0.8, 0.3)   # bullet streak
    add(fx, whoosh(2.0), B(32) - 0.2, 0.9)               # parachute
    add(fx, metal(130, 1.0, False), B(36), 0.35)         # crate lands
    add(fx, sweep_tone(120, 60, 1.5, (0.3, 0.1)) * np.exp(-T(int(SR * 1.5)) / 0.8), B(40), 0.5)   # ship horn
    hum = sweep_tone(100, 100, B(54) - B(46), (0.12, 0.06, 0.04))
    for k, b in enumerate(range(48, 54)):                # factory lights going out, hum shrinking
        add(fx, clunk(), B(b), 0.8, -0.4)
    hum_env = np.ones(len(hum))
    for k, b in enumerate(range(48, 54)):
        i = int((B(b) - B(46)) * SR); hum_env[i:] *= 0.55
    add(fx, hum * hum_env, B(46), 0.6, -0.4)
    for k in range(40):                                  # odometer whirl, accelerating
        tt = B(54) + (B(58) - B(54)) * (k / 40) ** 0.7
        add(fx, tick(2400 + 20 * k, 0.008), tt, 0.35)
    add(fx, metal(150, 1.4, True), B(54), 0.6)             # 1994: the hand-over
    for b in (60, 62, 65, 68): add(fx, metal(200 + 30 * (b - 60), 0.8, True), B(b), 0.45)
    whine = sweep_tone(140, 1500, B(81.5) - B(76)) * np.linspace(0.2, 1, int(SR * (B(81.5) - B(76))))
    add(fx, whine, B(76), 0.18)
    chirp = sweep_tone(600, 1800, 0.25, (1, .2)) * np.exp(-T(int(SR * .25)) / .1)
    add(fx, chirp, B(76), 0.45)                           # power on: the cut to electric
    rev = hp(noise(int(SR * (B(82) - B(80)))), 800) * np.linspace(0, 1, int(SR * (B(82) - B(80)))) ** 4
    add(fx, rev, B(80), 0.6)
    add(fx, thump(40, 130, 0.5, 1.5), B(82), 1.4)         # the last thump
    add(fx, thump(40, 110, 0.3, 1.0), B(82.75), 0.7)
    add(fx, metal(110, 3.0), B(82), 0.45)
    return fx

def loudnorm(src, dst, target=-14.0):
    filt = f"loudnorm=I={target}:TP=-1.0:LRA=11"
    p = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', filt + ':print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True)
    m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', p.stderr).group(0))
    filt2 = (f"{filt}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
             f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-af', filt2, '-ar', str(SR), dst], check=True)
    p = subprocess.run(['ffmpeg', '-hide_banner', '-i', dst, '-af', filt + ':print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True)
    out = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', p.stderr).group(0))
    print(f"loudness {out['input_i']} LUFS, true peak {out['input_tp']} dBTP")

if __name__ == '__main__':
    A = os.path.join(ROOT, 'audio')
    mus = score(); sf.write(os.path.join(A, 'score.wav'), (mus / max(1e-9, np.abs(mus).max()) * 0.9).T, SR)
    grid = measure(mus)
    fx = sfx(grid); sf.write(os.path.join(A, 'sfx.wav'), (fx / max(1e-9, np.abs(fx).max()) * 0.9).T, SR)
    mix = np.tanh(1.1 * (mus / np.abs(mus).max() + 0.8 * fx / np.abs(fx).max()))
    end = int(SR * 45.0); fade = int(SR * 0.6)
    mix[:, end - fade:end] *= np.linspace(1, 0, fade); mix[:, end:] = 0
    sf.write(os.path.join(A, 'premaster.wav'), (mix[:, :end] * 0.8).T, SR)
    loudnorm(os.path.join(A, 'premaster.wav'), os.path.join(A, 'mix.wav'))
