"""scene.py — the chai shop, the cast, the light, the camera.

blender -b -P scene.py -- still <t> <out.png>        a styleframe at film time t
blender -b -P scene.py -- save <file.blend>          build and save for animation
"""
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector
import cast, lookdev, rig, room
from lookdev import lin

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "..", "JetBrainsMono.ttf")
FACE = ["mouth-open", "mouth-corner-puller", "eyebrows-left-up", "eyebrows-right-up", "eyebrows-left-down", "eyebrows-right-down",
        "eye-left-closure", "eye-right-closure", "eye-left-opened-up", "eye-right-opened-up", "mouth-pursing"]

# who sits where: (x of pelvis, y along the bench), yaw faces the table
SEATS = {
    "kabir": (-.8, .9, math.radians(90)),     # near left, foreground
    "arjun": (-.8, 1.62, math.radians(90)),    # mid left — the one who can't believe it
    "zoya":  (-.8, 2.26, math.radians(90)),    # far left — filming
    "rohan": (.8, .95, math.radians(-90)),      # near right, foreground
    "meera": (.8, 1.68, math.radians(-90)),     # mid right — "what are you saying"
}
LOOK = {   # skin tone (sRGB), clothes: (fabric, c1, c2, bottom tint)
    "arjun": ((.6, .4, .28), ("plaid", (.8, .33, .24), (.14, .19, .38), (.5, .55, .7))),
    "meera": ((.58, .38, .27), ("dots", (.1, .5, .47), (.95, .82, .4), (.45, .5, .65))),
    "kabir": ((.66, .46, .33), ("plain", (.9, .66, .18), None, (.3, .32, .38))),
    "rohan": ((.5, .33, .23), ("plain", (.42, .46, .26), None, (.4, .45, .6))),
    "zoya":  ((.62, .43, .31), ("plain", (.75, .3, .2), None, (.2, .2, .22))),
    "chaiwala": ((.5, .33, .22), ("plain", (.94, .93, .9), None, (.3, .28, .25))),
}


def dress(name):
    body, arm = cast.make_human(name, rig="game_engine")
    objs = [o for o in bpy.data.objects if o.name.startswith(name)]
    tone, (kind, c1, c2, bottom) = LOOK[name]
    lookdev.skin(body, tone, .85); lookdev.hair(objs)
    cl = next((o for o in objs if "suit" in o.name), None)
    if cl: lookdev.garment(cl, kind, c1, c2, bottom=bottom)
    keys = cast.load_face_units(body, FACE)
    return body, arm, objs, keys


def lights():
    sc = bpy.context.scene
    def area(name, loc, target, energy, size, color, shape='RECTANGLE', sy=None):
        L = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA')); L.data.energy = energy; L.data.color = lin(color)
        L.data.shape = shape; L.data.size = size; L.data.size_y = sy or size
        L.location = loc; L.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(L); return L
    for sd in (-1, 1):                                   # the four wall tubes
        for y in (.35, 2.0):
            area(f"tubeL{sd}{y}", (sd * (room.RW - .1), y, 2.48), (0, y, 1.0), 42, 1.2, (.92, .96, 1), sy=.06)
    area("tvglow", (0, room.RD - .25, room.TV['z']), (0, 0, 1.0), 45, 1.4, (.6, .85, 1), sy=.8)
    area("counterbulb", (.75, 2.62, 2.2), (.75, 2.62, 0), 70, .25, (1, .7, .4))
    area("windowspill", (-room.RW + .1, 1.0, 1.9), (0, 1, .8), 45, 1.6, (.55, .65, 1), sy=1.3)
    area("bounce", (0, -.9, 2.6), (0, 1.2, .6), 14, 1.6, (1, .85, .7))
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (*lin((.03, .035, .05)), 1)


def tv_feed(path):
    m = bpy.data.materials["tvscreen"]; N, L = m.node_tree.nodes, m.node_tree.links
    for n in list(N): N.remove(n)
    tex = N.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(path)
    if os.path.isdir(os.path.dirname(path)) and path.endswith("00000.png"):
        tex.image.source = 'SEQUENCE'
    em = N.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1.15; L.new(tex.outputs['Color'], em.inputs['Color'])
    out = N.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0], out.inputs[0])
    return tex


def camera():
    sc = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36
    cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.8
    return cam


def aim(cam, loc, target, lens):
    cam.location = loc; cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = lens


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    font = bpy.data.fonts.load(FONT)
    M = room.build(font); room.props(M)
    actors, keys = {}, {}
    for name, (x, y, yaw) in SEATS.items():
        body, arm, objs, k = dress(name)
        actors[name] = rig.Actor(name, arm, body, seat=(x, y), yaw=yaw); keys[name] = k
        if name == "rohan":
            eyes = next(o for o in objs if "high-poly" in o.name); lookdev.glasses(arm, eyes, "rohan.glasses")
    body, arm, objs, k = dress("chaiwala")
    actors["chaiwala"] = rig.Actor("chaiwala", arm, body, seat=(.78, 2.92), yaw=math.radians(0), pelvis_h=.95, seat_z=0); keys["chaiwala"] = k
    steel = bpy.data.materials["steel"]
    k = room.cyl("kettle", (0, 0, 0), .075, .16, steel, verts=40, r2=.06); sp = room.cyl("spout", (.09, 0, .02), .012, .12, steel, rot=(0, math.radians(55), 0)); sp.parent = k
    lid = room.cyl("klid", (0, 0, .09), .05, .02, steel); lid.parent = k
    k.parent = arm; k.parent_type = 'BONE'; k.parent_bone = "hand_r"; k.location = (0, .05, .1); k.rotation_euler = (math.radians(90), 0, 0)
    lights()
    cam = camera()
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, 100
    ee = sc.eevee
    for attr, val in (("use_raytracing", True), ("use_shadows", True), ("taa_render_samples", 64), ("use_gtao", True)):
        if hasattr(ee, attr): setattr(ee, attr, val)
    if os.environ.get("ENGINE") == "CYCLES":
        sc.render.engine = "CYCLES"
        prefs = bpy.context.preferences.addons["cycles"].preferences; prefs.compute_device_type = "METAL"; prefs.get_devices()
        for d in prefs.devices: d.use = True
        sc.cycles.device = "GPU"; sc.cycles.samples = int(os.environ.get("SAMPLES", 96)); sc.cycles.use_denoising = True
        sc.cycles.max_bounces = 6; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
        sc.render.resolution_percentage = int(os.environ.get("PCT", 100))
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = -.1
    return dict(actors=actors, keys=keys, cam=cam)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:]
    S = build()
    import performance
    if argv[0] == "still":
        t = float(argv[1])
        tv_feed(os.path.join(HERE, "broadcast_test", "b_01500.png"))
        performance.apply(S, t)
        bpy.context.scene.render.filepath = argv[2]
        bpy.ops.render.render(write_still=True)
        print("STILL", t)
    elif argv[0] == "save":
        bpy.ops.wm.save_as_mainfile(filepath=argv[1])
