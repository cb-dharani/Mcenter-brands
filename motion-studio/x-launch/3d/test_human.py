import bpy, sys, os, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cast

ENGINE = os.environ.get("ENGINE", "BLENDER_EEVEE")
bpy.ops.wm.read_factory_settings(use_empty=True)
t0 = time.time()
body, arm = cast.make_human("arjun")
print("BUILD", round(time.time() - t0, 1), "s", body.name, arm and arm.name, [o.name for o in bpy.data.objects])
if arm:
    print("BONES", len(arm.pose.bones), [b.name for b in arm.pose.bones][:60])

# camera + light
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); bpy.context.scene.collection.objects.link(cam)
cam.location = (0.0, -1.6, 1.55); cam.rotation_euler = (math.radians(88), 0, 0); cam.data.lens = 50
bpy.context.scene.camera = cam
key = bpy.data.objects.new("key", bpy.data.lights.new("key", 'AREA')); key.data.energy = 300; key.data.size = 1.5
key.location = (1.2, -1.2, 2.4); key.rotation_euler = (math.radians(50), 0, math.radians(40)); bpy.context.scene.collection.objects.link(key)
fill = bpy.data.objects.new("fill", bpy.data.lights.new("fill", 'AREA')); fill.data.energy = 120; fill.data.size = 2; fill.data.color = (.6, .7, 1)
fill.location = (-1.5, -1, 1.6); fill.rotation_euler = (math.radians(70), 0, math.radians(-50)); bpy.context.scene.collection.objects.link(fill)
w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.08, .07, .06, 1)
sc = bpy.context.scene
sc.render.engine = ENGINE
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.resolution_percentage = 50
if ENGINE == "CYCLES":
    prefs = bpy.context.preferences.addons["cycles"].preferences; prefs.compute_device_type = "METAL"; prefs.get_devices()
    for d in prefs.devices: d.use = True
    sc.cycles.device = "GPU"; sc.cycles.samples = 64; sc.cycles.use_denoising = True
sc.render.filepath = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_" + ENGINE + ".png")
t1 = time.time(); bpy.ops.render.render(write_still=True); print("RENDER", ENGINE, round(time.time() - t1, 1), "s")
