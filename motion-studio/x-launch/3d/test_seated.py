import bpy, sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cast, lookdev, rig
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def box(name, loc, dim, col):
    bpy.ops.mesh.primitive_cube_add(location=loc); o = bpy.context.active_object; o.name = name; o.scale = (dim[0] / 2, dim[1] / 2, dim[2] / 2)
    m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs['Base Color'].default_value = (*col, 1); o.data.materials.append(m); return o

box("floor", (0, 0, -.01), (6, 6, .02), (.5, .5, .5))
box("bench", (-.85, 0, .23), (.4, 1.6, .46), (.35, .2, .1))
box("table", (0, 0, .745), (.66, 1.6, .03), (.85, .85, .82))

body, arm = cast.make_human("arjun", rig="game_engine")
objs = [o for o in bpy.data.objects if o.name.startswith("arjun")]
lookdev.skin(body, (.36, .2, .12), .82)
lookdev.hair(objs)
cl = next(o for o in objs if "casualsuit" in o.name)
lookdev.garment(cl, "plaid", (.78, .3, .22), (.12, .16, .32), bottom=(.55, .6, .75))
A = rig.Actor("arjun", arm, body, seat=(-.85, 0), yaw=math.radians(90))   # facing +X (toward the table)
A.pose({
    "spine": (.25, .5, 0), "neck": (0, .15, 0), "head": (-.05, .25, .05),
    "hand_r": (-.15, .42, .32), "elbow_r": (-.4, .1, .1), "grip_r": "point",
    "hand_l": (.18, .35, .2), "elbow_l": (.4, .0, .1), "grip_l": "relaxed",
})
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam)
from mathutils import Vector
cam.location = (.35, -1.0, 1.3); cam.rotation_euler = (Vector((-.7, .1, 1.05)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 45; sc.camera = cam
for nm, loc, rot, e, c in (("key", (1.5, -1.5, 2.6), (50, 0, 45), 400, (1, .92, .85)), ("fill", (-1.5, -2, 1.8), (70, 0, -40), 150, (.7, .8, 1)), ("rim", (-1, 1.5, 2.2), (-60, 0, 180), 250, (1, .85, .7))):
    L = bpy.data.objects.new(nm, bpy.data.lights.new(nm, 'AREA')); L.data.energy = e; L.data.size = 1.2; L.data.color = c
    L.location = loc; L.rotation_euler = tuple(math.radians(v) for v in rot); sc.collection.objects.link(L)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.05, .045, .04, 1)
sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, 50
sc.render.filepath = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_seated.png")
t = time.time(); bpy.ops.render.render(write_still=True); print("RENDER", round(time.time() - t, 1))
