import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cast, lookdev, rig
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def box(name, loc, dim, col):
    bpy.ops.mesh.primitive_cube_add(location=loc); o = bpy.context.active_object; o.name = name; o.scale = (dim[0] / 2, dim[1] / 2, dim[2] / 2)
    m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs['Base Color'].default_value = (*col, 1); o.data.materials.append(m); return o
box("floor", (0, 0, -.01), (6, 6, .02), (.5, .5, .5)); box("bench", (-.85, 0, .23), (.4, 1.6, .46), (.35, .2, .1)); box("table", (0, 0, .745), (.66, 1.6, .03), (.85, .85, .82))
body, arm = cast.make_human("arjun", rig="game_engine")
objs = [o for o in bpy.data.objects if o.name.startswith("arjun")]
lookdev.skin(body, (.62, .42, .3), .85); lookdev.hair(objs)
lookdev.garment(next(o for o in objs if "casualsuit" in o.name), "plaid", (.8, .33, .24), (.14, .19, .38), bottom=(.5, .55, .7))
keys = cast.load_face_units(body, ["mouth-open", "mouth-corner-puller", "eyebrows-left-up", "eyebrows-right-up", "eyebrows-left-down", "eyebrows-right-down", "eye-left-closure", "eye-right-closure", "eye-left-opened-up", "eye-right-opened-up"])
A = rig.Actor("arjun", arm, body, seat=(-.85, 0), yaw=math.radians(90))
POSES = {
 "watch": ({"spine": (0, -.6, 0), "neck": (0, -.3, 0), "head": (-.05, -.35, 0), "hand_l": (.16, .3, .3), "hand_r": (-.12, .38, .32), "grip_l": "hold"}, {}),
 "point": ({"spine": (.3, .1, 0), "head": (0, .1, .05), "hand_r": (-.1, .55, .6), "elbow_r": (-.4, .1, .4), "grip_r": "point", "hand_l": (.15, .35, .32)}, {"mouth-open": .7, "eyebrows-left-down": .8, "eyebrows-right-down": .8}),
 "palms": ({"spine": (.1, 0, 0), "head": (0, 0, .12), "hand_l": (.35, .3, .45), "hand_r": (-.35, .3, .45), "elbow_l": (.5, -.1, .1), "elbow_r": (-.5, -.1, .1), "grip_l": "open", "grip_r": "open", "wrist_l": (0, 0, 1.2), "wrist_r": (0, 0, -1.2)}, {"mouth-open": .4, "eyebrows-left-up": 1, "eyebrows-right-up": 1}),
 "facepalm": ({"spine": (.35, 0, 0), "head": (.35, 0, 0), "hand_r": (-.02, .2, .82), "elbow_r": (-.35, .1, .3), "grip_r": "open", "hand_l": (.15, .35, .32)}, {"eye-left-closure": 1, "eye-right-closure": 1}),
 "umpire": ({"spine": (-.05, -.2, 0), "head": (-.1, -.2, 0), "hand_r": (-.12, .15, 1.15), "elbow_r": (-.4, .0, .7), "grip_r": "point", "hand_l": (.15, .35, .32)}, {"mouth-open": .5, "mouth-corner-puller": .6, "eyebrows-left-up": .6, "eyebrows-right-up": .6}),
 "laugh": ({"spine": (-.2, 0, 0), "head": (-.35, 0, .1), "hand_l": (.05, .22, .2), "grip_l": "relaxed", "hand_r": (-.1, .45, .32), "grip_r": "open"}, {"mouth-open": .6, "mouth-corner-puller": 1, "eye-left-closure": .8, "eye-right-closure": .8}),
}
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam)
cam.location = (.55, -1.2, 1.3); cam.rotation_euler = (Vector((-.7, .05, 1.0)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 38; sc.camera = cam
for nm, loc, rot, e, c in (("key", (1.5, -1.5, 2.6), (50, 0, 45), 400, (1, .92, .85)), ("fill", (-1.5, -2, 1.8), (70, 0, -40), 150, (.7, .8, 1)), ("rim", (-1, 1.5, 2.2), (-60, 0, 180), 250, (1, .85, .7))):
    L = bpy.data.objects.new(nm, bpy.data.lights.new(nm, 'AREA')); L.data.energy = e; L.data.size = 1.2; L.data.color = c
    L.location = loc; L.rotation_euler = tuple(math.radians(v) for v in rot); sc.collection.objects.link(L)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.05, .045, .04, 1)
sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, 40
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "poses"); os.makedirs(out, exist_ok=True)
for nm, (P, F) in POSES.items():
    for k in keys.values(): k.value = 0
    for k, v in F.items(): keys[k].value = v
    A.pose(P); bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(out, nm + ".png"); bpy.ops.render.render(write_still=True)
print("DONE")
