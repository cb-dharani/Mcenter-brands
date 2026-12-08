"""performance.py — who does what, when. Poses are in each actor's seat frame:
(their left, forward, up-from-bench) metres; spine/neck/head as (pitch fwd+, turn left+, tilt) radians.
"""
import math
from mathutils import Vector

WICKET, TURN = .42, 1.75


def clamp(x, a=0., b=1.): return max(a, min(b, x))
def eio(k): k = clamp(k); return 4 * k ** 3 if k < .5 else 1 - (-2 * k + 2) ** 3 / 2
def eback(k, s=1.5): k = clamp(k) - 1; return 1 + (s + 1) * k ** 3 + s * k * k
def noise(x):
    i = math.floor(x); f = x - i; u = f * f * (3 - 2 * f)
    h = lambda n: (math.sin(n * 127.1 + 311.7) * 43758.5453) % 1
    return (h(i) * (1 - u) + h(i + 1) * u) * 2 - 1


def blend(a, b, k):
    if isinstance(a, (int, float)) and isinstance(b, (int, float)): return a + (b - a) * k
    if isinstance(a, (tuple, list)) and isinstance(b, (tuple, list)): return tuple(blend(x, y, k) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict): return {key: blend(a.get(key, b.get(key)), b.get(key, a.get(key)), k) for key in set(a) | set(b)}
    return a if k < .5 else b


def over(base, o):
    r = dict(base); r.update(o or {}); return r


def perform(base, keys, t):
    K = [(tt, over(base, o), e) for tt, o, e in keys]
    if t <= K[0][0]: return K[0][1]
    for i in range(len(K) - 1):
        t0, A, _ = K[i]; t1, B, e = K[i + 1]
        if t <= t1:
            u = (t - t0) / (t1 - t0)
            return blend(A, B, eback(u) if e == 'back' else eio(u))
    return K[-1][1]


# ---------- the vocabulary (seat frame) ----------
TABLE_L = (.14, .5, .31); TABLE_R = (-.14, .52, .31)
BASE = {"spine": (.08, 0, 0), "neck": (0, 0, 0), "head": (0, 0, 0), "hand_l": TABLE_L, "hand_r": TABLE_R,
        "elbow_l": (.45, -.1, .2), "elbow_r": (-.45, -.1, .2), "grip_l": "relaxed", "grip_r": "relaxed",
        "foot_l": (.12, .42, -.38), "foot_r": (-.12, .45, -.38), "wrist_l": (0, 0, 0), "wrist_r": (0, 0, 0),
        "face": {}}


def watch(side):
    """side +1: the TV is to their left (left bench); -1: to their right."""
    return over(BASE, {"spine": (.04, side * .55, 0), "neck": (0, side * .2, 0), "head": (-.08, side * .3, 0),
                       "hand_l": (.12, .42, .34), "grip_l": "hold", "face": {}})


def shock(p):
    return over(p, {"head": (p["head"][0] - .14, p["head"][1], 0), "spine": (p["spine"][0] - .08, p["spine"][1], 0),
                    "face": {"mouth-open": .45, "eyebrows-left-up": 1, "eyebrows-right-up": 1, "eye-left-opened-up": .8, "eye-right-opened-up": .8}})


HANDS_HEAD = {"hand_l": (.1, .02, .86), "hand_r": (-.1, .02, .86), "elbow_l": (.45, .1, .7), "elbow_r": (-.45, .1, .7), "grip_l": "open", "grip_r": "open"}
POINT_R = {"hand_r": (-.06, .62, .5), "elbow_r": (-.4, .1, .35), "grip_r": "point"}
SPREAD = {"hand_l": (.36, .3, .48), "hand_r": (-.36, .3, .48), "elbow_l": (.55, -.1, .2), "elbow_r": (-.55, -.1, .2), "grip_l": "open", "grip_r": "open", "wrist_l": (0, 0, 1.0), "wrist_r": (0, 0, -1.0)}
PALMS = {"hand_l": (.3, .34, .44), "hand_r": (-.3, .34, .44), "elbow_l": (.5, -.05, .15), "elbow_r": (-.5, -.05, .15), "grip_l": "open", "grip_r": "open", "wrist_l": (0, 0, 1.2), "wrist_r": (0, 0, -1.2)}
WAG = {"hand_r": (-.08, .42, .62), "elbow_r": (-.4, .05, .3), "grip_r": "point"}
CHEST = {"hand_r": (.03, .14, .52), "elbow_r": (-.35, .05, .2), "grip_r": "open"}
CROSS = {"hand_l": (-.12, .2, .42), "hand_r": (.12, .18, .4), "elbow_l": (.35, .05, .2), "elbow_r": (-.35, .05, .2), "grip_l": "fist", "grip_r": "fist"}
FACEPALM = {"hand_r": (.0, .32, .82), "elbow_r": (-.35, .2, .4), "grip_r": "open"}
UMPIRE = {"hand_r": (-.12, .15, 1.12), "elbow_r": (-.4, .0, .7), "grip_r": "point"}
BELLY = {"hand_l": (.02, .2, .22), "elbow_l": (.35, 0, .1), "grip_l": "relaxed"}
SLAP = {"hand_r": (-.12, .5, .33), "elbow_r": (-.45, -.1, .3), "grip_r": "open", "wrist_r": (0, 0, -.2)}
PHONE = {"hand_r": (-.1, .3, .66), "elbow_r": (-.35, -.05, .35), "grip_r": "hold"}
MOUTH = {"hand_l": (.02, .18, .7), "elbow_l": (.35, .0, .35), "grip_l": "relaxed"}
TV_POINT = {"hand_r": (.05, .55, .85), "elbow_r": (-.3, .2, .5), "grip_r": "point"}
BANG = {"hand_r": (-.12, .48, .36), "elbow_r": (-.45, -.1, .3), "grip_r": "fist"}

TALK = lambda t, seed, amt=1.0: amt * clamp(.15 + .6 * abs(noise(t * 7.5 + seed)) + .2 * abs(noise(t * 19 + seed * 3)))
SHOUT = {"eyebrows-left-down": .8, "eyebrows-right-down": .8}
SURPRISE = {"eyebrows-left-up": 1, "eyebrows-right-up": 1, "eye-left-opened-up": .6, "eye-right-opened-up": .6}
LAUGH = {"mouth-corner-puller": 1, "mouth-open": .55, "eye-left-closure": .75, "eye-right-closure": .75, "eyebrows-left-up": .4, "eyebrows-right-up": .4}


def poses(t):
    P = {}
    # Arjun — left bench, mid: hands to head, then jabs at Meera, spreads, points at the TV, bangs the table
    w = watch(1)
    P["arjun"] = perform(w, [
        (0, {}, None), (WICKET + .1, {}, None),
        (WICKET + .4, over(shock(w), HANDS_HEAD), 'back'), (TURN, over(shock(w), HANDS_HEAD), None),
        (TURN + .35, over(BASE, {**POINT_R, "spine": (.3, .05, 0), "head": (-.02, .05, .05), "face": SHOUT}), 'back'),
        (2.8, over(BASE, {**POINT_R, "hand_r": (-.06, .66, .52), "spine": (.32, .05, 0), "face": SHOUT}), None),
        (3.1, over(BASE, {**SPREAD, "spine": (.15, 0, -.08), "head": (-.08, 0, -.1), "face": SURPRISE}), 'back'),
        (3.6, over(BASE, {**SPREAD, "spine": (.12, 0, .06), "head": (-.06, 0, .08), "face": SURPRISE}), None),
        (3.9, over(BASE, {**TV_POINT, "spine": (.1, .5, 0), "neck": (0, .2, 0), "head": (-.12, .35, 0), "face": SHOUT}), 'back'),
        (4.4, over(BASE, {**TV_POINT, "spine": (.1, .45, 0), "neck": (0, .05, 0), "head": (-.05, -.1, 0), "face": SHOUT}), None),
        (4.65, over(BASE, {**BANG, "spine": (.35, 0, 0), "head": (.02, 0, 0), "face": SHOUT}), 'back'),
        (6.5, over(BASE, {**BANG, "spine": (.33, 0, 0), "face": SHOUT}), None)], t)
    if t > TURN: P["arjun"]["face"] = {**P["arjun"].get("face", {}), "mouth-open": TALK(t, 3, 1.0)}
    if t > 4.65: P["arjun"]["hand_r"] = tuple(a + b for a, b in zip(P["arjun"]["hand_r"], (0, 0, .08 * max(0, math.sin((t - 4.65) * 9)) ** 4)))
    # Meera — right bench, mid: hand to mouth, then palms up, finger wag, hand on chest, laughing with arms crossed
    w = watch(-1)
    P["meera"] = perform(w, [
        (0, {}, None), (WICKET + .14, {}, None),
        (WICKET + .45, over(shock(w), {"hand_r": (-.02, .2, .7), "elbow_r": (-.35, 0, .35), "grip_r": "relaxed"}), 'back'),
        (TURN + .12, over(shock(w), {"hand_r": (-.02, .2, .7), "elbow_r": (-.35, 0, .35)}), None),
        (TURN + .45, over(BASE, {**PALMS, "spine": (.14, 0, 0), "head": (0, 0, .14), "face": SURPRISE}), 'back'),
        (2.85, over(BASE, {**PALMS, "spine": (.12, 0, 0), "head": (0, 0, -.08), "face": SURPRISE}), None),
        (3.1, over(BASE, {**WAG, "spine": (.2, 0, 0), "head": (0, 0, .05), "face": SHOUT}), 'back'),
        (3.75, over(BASE, {**WAG, "spine": (.2, 0, 0), "face": SHOUT}), None),
        (4.0, over(BASE, {**CHEST, "spine": (.02, 0, .1), "head": (-.08, 0, .18), "face": {**SURPRISE, "mouth-pursing": .6}}), 'back'),
        (4.55, over(BASE, {**CHEST, "spine": (0, 0, .08), "head": (-.06, 0, .14), "face": SURPRISE}), None),
        (4.8, over(BASE, {**CROSS, "spine": (-.05, 0, 0), "head": (-.15, 0, -.05), "face": LAUGH}), 'back'),
        (6.5, over(BASE, {**CROSS, "spine": (-.05, 0, 0), "head": (-.12, 0, 0), "face": LAUGH}), None)], t)
    if TURN + .3 < t < 4.7: P["meera"]["face"] = {**P["meera"].get("face", {}), "mouth-open": TALK(t, 11)}
    if 3.1 < t < 3.8: P["meera"]["hand_r"] = (P["meera"]["hand_r"][0] + math.sin(t * 22) * .04, *P["meera"]["hand_r"][1:])
    # Kabir — left bench, near: head back laughing, slapping the table, then the umpire's finger
    w = watch(1)
    P["kabir"] = perform(w, [
        (0, {}, None), (WICKET + .16, {}, None),
        (WICKET + .45, over(shock(w), {}), 'back'), (TURN + .2, over(shock(w), {}), None),
        (TURN + .5, over(BASE, {**BELLY, **SLAP, "spine": (-.15, -.1, 0), "head": (-.35, -.2, .1), "face": LAUGH}), 'back'),
        (4.2, over(BASE, {**BELLY, **SLAP, "spine": (-.12, -.1, 0), "head": (-.3, -.2, .1), "face": LAUGH}), None),
        (4.5, over(BASE, {**UMPIRE, "spine": (-.05, .3, 0), "head": (-.1, .35, 0), "face": {**SHOUT, "mouth-open": .5, "mouth-corner-puller": .6}}), 'back'),
        (6.5, over(BASE, {**UMPIRE, "spine": (-.05, .3, 0), "head": (-.1, .35, 0), "face": {**SHOUT, "mouth-open": .45, "mouth-corner-puller": .6}}), None)], t)
    if TURN + .5 < t < 4.3:
        slap = max(0, math.sin((t - TURN) * 7.2)) ** 3
        P["kabir"]["hand_r"] = tuple(a + b for a, b in zip(P["kabir"]["hand_r"], (0, 0, .09 - .1 * slap)))
        P["kabir"]["head"] = (P["kabir"]["head"][0] + math.sin(t * 14) * .06, *P["kabir"]["head"][1:])
        P["kabir"]["face"] = {**P["kabir"]["face"], "mouth-open": .45 + .3 * abs(math.sin(t * 14))}
    # Rohan — right bench, near: arms crossed shaking his head, explains, then facepalms
    w = watch(-1)
    P["rohan"] = perform(w, [
        (0, {}, None), (WICKET + .2, {}, None),
        (WICKET + .5, over(w, {"head": (-.04, -.3, 0), "face": {"eyebrows-left-down": .4, "eyebrows-right-down": .4}}), None),
        (TURN + .3, over(w, {"head": (-.04, -.3, 0)}), None),
        (TURN + .75, over(BASE, {**CROSS, "spine": (-.05, -.15, 0), "head": (.02, -.2, 0), "face": {"mouth-corner-puller": .35, "eye-left-closure": .3, "eye-right-closure": .3}}), None),
        (3.3, over(BASE, {**CROSS, "spine": (-.05, -.15, 0), "head": (.02, -.2, 0)}), None),
        (3.6, over(BASE, {"hand_r": (-.15, .46, .5), "elbow_r": (-.45, 0, .25), "grip_r": "open", "wrist_r": (0, 0, -.8), "spine": (.15, -.25, 0), "head": (0, -.3, 0), "face": {"eyebrows-left-up": .4, "eyebrows-right-up": .4}}), 'back'),
        (4.4, over(BASE, {"hand_r": (-.15, .46, .52), "elbow_r": (-.45, 0, .25), "grip_r": "open", "wrist_r": (0, 0, -.8), "spine": (.15, -.25, 0), "head": (0, -.3, 0)}), None),
        (4.7, over(BASE, {**FACEPALM, "spine": (.3, -.1, 0), "head": (.35, -.1, 0), "face": {"eye-left-closure": 1, "eye-right-closure": 1}}), 'back'),
        (6.5, over(BASE, {**FACEPALM, "spine": (.3, -.1, 0), "head": (.38, -.1, 0), "face": {"eye-left-closure": 1, "eye-right-closure": 1}}), None)], t)
    if TURN + .75 < t < 3.4: P["rohan"]["head"] = (P["rohan"]["head"][0], P["rohan"]["head"][1] + math.sin((t - TURN) * 9) * .22, 0)
    if 3.6 < t < 4.5: P["rohan"]["face"] = {**P["rohan"].get("face", {}), "mouth-open": TALK(t, 21, .8)}
    # Zoya — left bench, far: hand to mouth, then films, laughing, swinging the phone toward Arjun
    w = watch(1)
    P["zoya"] = perform(w, [
        (0, {}, None), (WICKET + .18, {}, None),
        (WICKET + .45, over(shock(w), MOUTH), 'back'), (TURN + .35, over(shock(w), MOUTH), None),
        (TURN + .8, over(BASE, {**MOUTH, **PHONE, "spine": (.06, -.55, 0), "neck": (0, -.2, 0), "head": (.08, -.25, -.05), "face": LAUGH}), 'back'),
        (3.7, over(BASE, {**MOUTH, **PHONE, "spine": (.06, -.55, 0), "neck": (0, -.2, 0), "head": (.08, -.25, -.05), "face": LAUGH}), None),
        (4.1, over(BASE, {**PHONE, "hand_r": (-.15, .36, .7), "spine": (.12, -.8, 0), "neck": (0, -.3, 0), "head": (.06, -.3, 0), "face": {**LAUGH, "mouth-open": .7}}), None),
        (6.5, over(BASE, {**PHONE, "hand_r": (-.15, .36, .7), "spine": (.12, -.8, 0), "neck": (0, -.3, 0), "head": (.06, -.3, 0), "face": {**LAUGH, "mouth-open": .7}}), None)], t)
    # the chaiwala — standing behind the counter: watches, then jabs his kettle at the table, shrugs
    cw = over(BASE, {"spine": (0, -.6, 0), "head": (-.15, -.3, 0), "hand_r": (-.2, .25, .2 + .5), "hand_l": (.22, .25, .5), "elbow_l": (.45, -.1, .5), "elbow_r": (-.45, -.1, .5), "grip_r": "hold",
                     "foot_l": (.12, .05, -.88), "foot_r": (-.12, .05, -.88)})
    jab = over(cw, {"spine": (.2, .35, 0), "head": (0, .3, .05), "hand_r": (-.1, .55, 1.2), "elbow_r": (-.4, .1, 1.0), "hand_l": (.3, .35, .95), "elbow_l": (.5, 0, .8), "grip_l": "open", "face": SHOUT})
    shrug = over(cw, {"spine": (.05, .3, 0), "head": (-.05, .25, -.15), "hand_r": (-.38, .3, 1.0), "hand_l": (.38, .3, 1.0), "elbow_r": (-.6, 0, .8), "elbow_l": (.6, 0, .8), "grip_l": "open", "face": SURPRISE})
    P["chaiwala"] = perform(cw, [(0, {}, None), (WICKET + .2, {}, None), (WICKET + .5, shock(cw), 'back'), (2.2, shock(cw), None), (2.55, jab, 'back'), (3.6, jab, None), (3.9, shrug, 'back'), (4.6, shrug, None), (4.9, jab, 'back'), (6.5, jab, None)], t)
    if t > 2.55: P["chaiwala"]["face"] = {**P["chaiwala"].get("face", {}), "mouth-open": TALK(t, 41)}
    # life: breathing, blinks, micro head drift
    for i, (n, p) in enumerate(P.items()):
        p["spine"] = (p["spine"][0] + math.sin(t * 1.9 + i) * .015, p["spine"][1], p["spine"][2])
        p["head"] = (p["head"][0], p["head"][1] + noise(t * .8 + i * 7) * .04, p["head"][2])
        per = 2.6 + (i * .37) % 1.6; ph = (t + i * .9) % per
        if ph < .12 and "eye-left-closure" not in p.get("face", {}):
            b = math.sin(ph / .12 * math.pi); p["face"] = {**p.get("face", {}), "eye-left-closure": b, "eye-right-closure": b}
    return P


def camera(t):
    """Opens tight on the TV, crash-zooms back down the room, then creeps in as the argument builds."""
    k = eio((t - .45) / .85); push = eio((t - 1.5) / 4.5)
    tight_lens, wide_lens = 150, 19
    lens = math.exp(math.log(tight_lens) + (math.log(wide_lens) - math.log(tight_lens)) * (1 - (1 - k) ** 2.2)) * (1 + .1 * push)
    loc = (noise(t * .5 + 3) * .015 * k, .12 + .25 * push, 1.0 - .02 * push + noise(t * .4 + 8) * .008 * k)
    target_tv = (0, 3.0, 1.78); target_wide = (0, 3.0, 1.42)
    tgt = tuple(a + (b - a) * k for a, b in zip(target_tv, target_wide))
    return loc, tgt, lens


def apply(S, t):
    from scene import aim
    for name, p in poses(t).items():
        a = S["actors"][name]; a.pose(p)
        keys = S["keys"][name]
        for k in keys.values(): k.value = 0
        for k, v in p.get("face", {}).items():
            if k in keys: keys[k].value = clamp(v)
    loc, tgt, lens = camera(t)
    aim(S["cam"], loc, tgt, lens)
    S["cam"].data.dof.focus_distance = max(.5, (Vector(tgt) - Vector(loc)).length * (.62 if t > 1.2 else 1))
