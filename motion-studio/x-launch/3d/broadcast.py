"""broadcast.py — the match on the TV, rendered as its own little 3D scene.

blender -b -P broadcast.py -- <out_dir> <t0> <t1> <fps>   renders frames (time in film seconds)
Timeline (film time): ball released 0.0, hits the stumps at WICKET=0.42, the stumps cartwheel,
the batsman turns to look, the WICKET banner wipes in at 0.85.
"""
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Euler
import cast, lookdev, rig
from room import mat, mat_emit, box, cyl, plane, text
from lookdev import lin

WICKET = .42
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "..", "JetBrainsMono.ttf")


def clamp(x, a=0., b=1.): return max(a, min(b, x))
def eout(k): k = clamp(k); return 1 - (1 - k) ** 3


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    font = bpy.data.fonts.load(FONT)
    # outfield with mowing stripes
    grass = mat("grass", (.25, .5, .2), .85); N, L = grass.node_tree.nodes, grass.node_tree.links
    tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave'); w.wave_profile = 'SAW'; w.inputs['Scale'].default_value = .12; w.bands_direction = 'Y'
    L.new(tc.outputs['Object'], w.inputs['Vector'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(w.outputs['Fac'], mx.inputs['Factor'])
    mx.inputs[6].default_value = (*lin((.22, .46, .17)), 1); mx.inputs[7].default_value = (*lin((.3, .58, .23)), 1)
    L.new(mx.outputs[2], grass.node_tree.nodes["Principled BSDF"].inputs['Base Color'])
    plane("ground", [(-60, -30, 0), (60, -30, 0), (60, 90, 0), (-60, 90, 0)], grass)
    pitch = mat("pitch", (.78, .66, .45), .9)
    box("pitch", (0, 10, .005), (3.05, 22, .01), pitch)
    white = mat("crease", (.95, .95, .92), .6)
    for y in (0, 1.22, 18.9, 20.12): box(f"crease{y}", (0, y, .012), (3.0 if y in (1.22, 18.9) else 2.64, .05, .004), white)
    for x in (-1.32, 1.32):
        for y0 in (0, 18.9): box(f"ret{x}{y0}", (x, y0 + .61, .012), (.05, 2.44, .004), white)
    # crowd stands + boundary boards in the distance
    stand = mat("stand", (.15, .17, .25), .9)
    box("stand", (0, 70, 8), (140, 6, 16), stand)
    crowd = []
    R = random.Random(3)
    cols = [(.85, .3, .2), (.95, .75, .2), (.2, .35, .8), (.9, .9, .85), (.15, .55, .35)]
    for i in range(380):
        o = box(f"fan{i}", (R.uniform(-45, 45), 66.5, R.uniform(1, 14)), (.5, .5, .6), mat(f"fanc{i % 5}", cols[i % 5], .8)); crowd.append(o)
    boards = mat_emit("boards", (.15, .4, .9), 2.5)
    box("boards", (0, 55, .45), (100, .2, .9), boards)
    # stumps at the batsman's end (y = 20.12) and the bails
    wood = mat("stumpwood", (.93, .88, .74), .5)
    stumps = [cyl(f"stump{i}", ((i - 1) * .11, 20.12, .36), .018, .72, wood, verts=16) for i in range(3)]
    bails = [box(f"bail{i}", ((i - .5) * .11, 20.12, .73), (.11, .02, .02), wood, .006) for i in range(2)]
    ball = cyl("ball", (0, 0, 1.8), .036, .072, mat("ballmat", (.85, .12, .1), .3), verts=24)
    bpy.context.view_layer.objects.active = ball; ball.modifiers.new("ss", 'SUBSURF').levels = 2
    # the batsman: India blue, pads, helmet, bat
    body, arm = cast.make_human("arjun", rig="game_engine")
    objs = [o for o in bpy.data.objects if o.name.startswith("arjun")]
    lookdev.skin(body, (.6, .4, .28), .85); lookdev.hair(objs)
    cl = next(o for o in objs if "casualsuit" in o.name)
    lookdev.garment(cl, "plain", (.1, .32, .78), None, bottom=(.25, .35, .9))
    A = rig.Actor("bat", arm, body, seat=(.22, 19.5), yaw=math.radians(0), pelvis_h=.92, seat_z=0)
    # helmet + pads + bat parented to bones
    helm = mat("helmet", (.08, .2, .55), .25, **{'Coat Weight': .8})
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.13, segments=32, ring_count=16); hm = bpy.context.active_object; hm.name = "helmet"; hm.data.materials.append(helm); hm.scale = (1, 1.1, 1.05)
    grille = mat("grille", (.75, .75, .78), .2, 1.0)
    gr = box("grille", (0, -.13, -.07), (.17, .02, .1), grille)
    pad = mat("pad", (.95, .95, .93), .6)
    batm = mat("bat", (.86, .74, .5), .5)
    bat = box("bat", (0, 0, 0), (.1, .04, .85), batm, .01)
    def bone_parent(o, bone, offset=(0, 0, 0)):
        b = arm.data.bones[bone]; o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bone
        o.location = offset
    bone_parent(hm, "head", (0, -.02, .02)); hm.rotation_euler = (math.radians(90), 0, 0)
    bone_parent(gr, "head", (0, .03, .12)); gr.rotation_euler = (math.radians(90), 0, 0)
    for sd in ("l", "r"):
        p = box(f"pad{sd}", (0, 0, 0), (.15, .1, .5), pad, .03); bone_parent(p, "calf_" + sd, (0, -.25, -.04)); p.rotation_euler = (math.radians(90), 0, 0)
    bone_parent(bat, "hand_r", (0, .03, -.38)); bat.rotation_euler = (math.radians(0), 0, 0)
    # broadcast camera: behind the bowler, long lens
    cam = bpy.data.objects.new("bcam", bpy.data.cameras.new("bcam")); sc.collection.objects.link(cam)
    cam.location = (0, -18, 5.2); cam.data.lens = 300
    cam.rotation_euler = (Vector((0, 20.0, 1.0)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
    # graphics in camera space: score bug + WICKET bar
    gfx = bpy.data.objects.new("gfx", None); sc.collection.objects.link(gfx); gfx.parent = cam
    def card(name, x, y, w, h, color, strength=1.0):
        m = mat_emit(name + ".m", color, strength)
        o = plane(name, [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], m)
        o.parent = cam; o.location = (x, y, -1); return o
    # at 300 mm on a 36 mm sensor, the frame at z = -1 is 0.12 wide, 0.0675 tall
    bug = card("bug", -.042, .026, .032, .007, (.04, .05, .1), 1)
    ovr = card("ovr", -.0205, .026, .011, .007, (1, .78, .1), 1.4)
    def label(name, s, x, y, size, color):
        t = text(name, s, (0, 0, 0), size, mat_emit(name + ".m", color, 1.6), rot=(0, 0, 0), font=font); t.parent = cam; t.location = (x, y, -.999); return t
    score = label("score", "IND 156/3", -.0565, .0242, .0042, (1, 1, 1))
    label("overs", "17.2", -.0252, .0242, .0042, (.05, .05, .08))
    bar = card("wicketbar", -.03, -.024, .06, .011, (.85, .12, .1), 1.4)
    wk = label("wicket", "WICKET!", -.058, -.0262, .0068, (1, 1, 1))
    # world + light: floodlit night match
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (*lin((.05, .07, .14)), 1); wd.node_tree.nodes["Background"].inputs[1].default_value = 1
    sun = bpy.data.objects.new("flood", bpy.data.lights.new("flood", 'SUN')); sun.data.energy = 4.5; sun.data.angle = math.radians(8)
    sun.rotation_euler = (math.radians(50), math.radians(-15), math.radians(-20)); sc.collection.objects.link(sun)
    sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x, sc.render.resolution_y = 1280, 720; sc.render.resolution_percentage = 100
    sc.view_settings.look = 'AgX - Medium High Contrast'
    return dict(A=A, stumps=stumps, bails=bails, ball=ball, bar=bar, wk=wk, score=score, cam=cam)


def at(S, t):
    """Pose the broadcast for film time t."""
    A = S["A"]
    look = eout((t - .55) / .35); slump = eout((t - .9) / .6)
    A.pose({"spine": (.35 - slump * .15, -.1 - look * .9, 0), "neck": (0, -look * .5, 0), "head": (-.1 + slump * .15, -look * .7, 0),
            "hand_r": (-.08, .32, .28 - slump * .1), "hand_l": (.02, .3, .3 - slump * .1), "grip_r": "fist", "grip_l": "fist",
            "elbow_r": (-.3, -.1, .3), "elbow_l": (.3, -.1, .3),
            "foot_l": (.16, .1, -.88), "foot_r": (-.16, .05, -.88)})
    k = clamp((t - WICKET) / .6)
    for i, s in enumerate(S["stumps"]):
        e = eout(k); spin = [(-.9, .3), (.25, -.15), (1.0, .2)][i]
        s.location = ((i - 1) * .11 + (i - 1) * .55 * e, 20.12 + .9 * e, .36 + .5 * math.sin(min(1, k * 1.3) * math.pi) * (1.3 if i == 1 else .8) - .3 * k * k)
        s.rotation_euler = (spin[0] * e * 1.6, spin[1] * e, 0) if i != 1 else (-1.4 * e, .2 * e, 0)
    for i, b in enumerate(S["bails"]):
        e = eout(k); b.location = ((i - .5) * .11 + (i - .5) * 2.0 * e, 20.12 + 1.6 * e, .73 + 1.4 * math.sin(min(1, k * 1.2) * math.pi) - .6 * k * k)
        b.rotation_euler = (5 * e * (i * 2 - 1), 3 * e, 2 * e)
    if t < WICKET:
        u = clamp(t / WICKET)
        y = -1 + 21.1 * u; z = (2.1 - 1.9 * u) + (math.sin(u / .72 * math.pi) * .6 if u < .72 else math.sin((u - .72) / .28 * math.pi) * .3)
        S["ball"].location = (math.sin(u * 3) * .05, y, max(.04, z)); S["ball"].hide_render = False
    else:
        S["ball"].hide_render = True
    wb = eout((t - .85) / .3)
    S["bar"].scale = (max(.001, wb), 1, 1); S["bar"].location.x = -.06 + .03 * wb
    S["wk"].hide_render = wb < .6
    S["score"].data.body = "IND 156/4" if t > .9 else "IND 156/3"
    S["cam"].data.lens = 300 * (1 + .05 * clamp((t - WICKET) / 1.2))


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = argv[0] if argv else os.path.join(HERE, "broadcast")
    t0, t1, fps = (float(argv[1]), float(argv[2]), float(argv[3])) if len(argv) > 3 else (1.2, 1.2, 1)
    os.makedirs(out, exist_ok=True)
    S = build()
    n = max(1, int(round((t1 - t0) * fps)) + 1)
    for i in range(n):
        t = t0 + i / fps
        at(S, t); bpy.context.view_layer.update()
        bpy.context.scene.render.filepath = os.path.join(out, f"b_{int(round(t * 1000)):05d}.png")
        bpy.ops.render.render(write_still=True)
    print("BROADCAST", n, "frames")
