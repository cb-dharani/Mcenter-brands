"""room.py — the café, built from code with physically based materials.

Coordinates: metres, Z up, the camera looks down +Y toward the TV on the back wall.
"""
import bpy, math, bmesh
from mathutils import Vector
from lookdev import lin

RW, RD, RH = 1.12, 3.05, 2.95          # half-width, back-wall Y, height
ROOM_Y0 = -1.2
TBL = dict(x=.34, z=.76, y0=.25, y1=2.35)
BENCH = dict(x0=.6, x1=.98, z=.46, y0=.2, y1=2.45)
TV = dict(w=1.44, h=.81, z=1.78, y=RD - .06)


# ---------------------------------------------------------------- materials
def mat(name, color=(.8, .8, .8), rough=.5, metal=0.0, **kw):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs['Base Color'].default_value = (*lin(color), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in kw.items():
        if k in b.inputs: b.inputs[k].default_value = v
    return m


def _bsdf(m): return m.node_tree.nodes["Principled BSDF"]


def mat_checker(name, a, b, scale, rough=.3):
    m = mat(name, a, rough); N, L = m.node_tree.nodes, m.node_tree.links
    tc = N.new('ShaderNodeTexCoord'); ck = N.new('ShaderNodeTexChecker'); ck.inputs['Scale'].default_value = 1
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / scale, 1 / scale, 1)
    L.new(tc.outputs['Object'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], ck.inputs['Vector'])
    ck.inputs['Color1'].default_value = (*lin(a), 1); ck.inputs['Color2'].default_value = (*lin(b), 1)
    # grime: low-frequency noise darkening + roughness variation
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; nz.inputs['Detail'].default_value = 8; L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = .25
    L.new(ck.outputs['Color'], mx.inputs[6]); L.new(nz.outputs['Color'], mx.inputs[7]); L.new(mx.outputs[2], _bsdf(m).inputs['Base Color'])
    rr = N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = rough * .6; rr.inputs['To Max'].default_value = rough * 1.6
    L.new(nz.outputs['Fac'], rr.inputs['Value']); L.new(rr.outputs['Result'], _bsdf(m).inputs['Roughness'])
    return m


def mat_tiles(name, color, mortar, size, rough=.18):
    m = mat(name, color, rough); N, L = m.node_tree.nodes, m.node_tree.links
    tc = N.new('ShaderNodeTexCoord'); br = N.new('ShaderNodeTexBrick')
    br.offset = 0; br.inputs['Scale'].default_value = 1 / size; br.inputs['Mortar Size'].default_value = .006; br.inputs['Brick Width'].default_value = 1; br.inputs['Row Height'].default_value = 1
    br.inputs['Color1'].default_value = (*lin(color), 1); br.inputs['Color2'].default_value = (*lin(tuple(c * .92 for c in color)), 1); br.inputs['Mortar'].default_value = (*lin(mortar), 1)
    L.new(tc.outputs['Object'], br.inputs['Vector']); L.new(br.outputs['Color'], _bsdf(m).inputs['Base Color'])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .3; L.new(br.outputs['Fac'], bump.inputs['Height']); L.new(bump.outputs['Normal'], _bsdf(m).inputs['Normal'])
    return m


def mat_plaster(name, color):
    m = mat(name, color, .85); N, L = m.node_tree.nodes, m.node_tree.links
    tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40; nz.inputs['Detail'].default_value = 12
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .08; L.new(nz.outputs['Fac'], bump.inputs['Height']); L.new(bump.outputs['Normal'], _bsdf(m).inputs['Normal'])
    big = N.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value = 1.5; L.new(tc.outputs['Object'], big.inputs['Vector'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = .12
    mx.inputs[6].default_value = (*lin(color), 1); L.new(big.outputs['Color'], mx.inputs[7]); L.new(mx.outputs[2], _bsdf(m).inputs['Base Color'])
    return m


def mat_marble(name):
    m = mat(name, (.9, .89, .86), .12, **{'Coat Weight': .4}); N, L = m.node_tree.nodes, m.node_tree.links
    tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 2.2; w.inputs['Distortion'].default_value = 14; w.inputs['Detail'].default_value = 10
    L.new(tc.outputs['Object'], w.inputs['Vector'])
    ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = .0; ramp.color_ramp.elements[0].color = (*lin((.62, .62, .64)), 1)
    ramp.color_ramp.elements[1].position = .22; ramp.color_ramp.elements[1].color = (*lin((.91, .9, .87)), 1)
    L.new(w.outputs['Fac'], ramp.inputs['Fac']); L.new(ramp.outputs['Color'], _bsdf(m).inputs['Base Color'])
    return m


def mat_wood(name, color=(.42, .24, .12), rough=.45):
    m = mat(name, color, rough); N, L = m.node_tree.nodes, m.node_tree.links
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 12)
    w = N.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.inputs['Scale'].default_value = 4; w.inputs['Distortion'].default_value = 8; w.inputs['Detail'].default_value = 6
    L.new(tc.outputs['Object'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], w.inputs['Vector'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(w.outputs['Fac'], mx.inputs['Factor'])
    mx.inputs[6].default_value = (*lin(color), 1); mx.inputs[7].default_value = (*lin(tuple(c * .62 for c in color)), 1)
    L.new(mx.outputs[2], _bsdf(m).inputs['Base Color'])
    return m


def mat_emit(name, color, strength):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    for n in list(N): N.remove(n)
    e = N.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (*lin(color), 1); e.inputs['Strength'].default_value = strength
    o = N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0], o.inputs[0]); return m


def _refract(m):
    for attr, v in (("use_raytrace_refraction", True), ("surface_render_method", 'DITHERED'), ("use_screen_refraction", True)):
        if hasattr(m, attr):
            try: setattr(m, attr, v)
            except Exception: pass
    return m


def mat_glass(name, tint=(.95, .97, .96), rough=.02):
    return _refract(mat(name, tint, rough, **{'Transmission Weight': 1.0, 'IOR': 1.45}))


def mat_tea(name):
    return mat(name, (.62, .36, .16), .1, **{'Subsurface Weight': .6, 'Subsurface Radius': Vector((.08, .04, .02)), 'Coat Weight': .6})


# ---------------------------------------------------------------- geometry helpers
def box(name, center, size, material, bevel=.0):
    bpy.ops.mesh.primitive_cube_add(location=center); o = bpy.context.active_object; o.name = name
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2); bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new("bevel", 'BEVEL'); mod.width = bevel; mod.segments = 3
    o.data.materials.append(material); return o


def plane(name, verts, material):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], [list(range(len(verts)))]); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(material)
    return o


def cyl(name, loc, r, depth, material, rot=(0, 0, 0), verts=32, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.active_object; o.name = name; o.data.materials.append(material); return o


def text(name, body, loc, size, material, rot=(math.radians(90), 0, 0), font=None, align='LEFT'):
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = body; cu.size = size; cu.align_x = align
    if font: cu.font = font
    o = bpy.data.objects.new(name, cu); o.location = loc; o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(material); return o


# ---------------------------------------------------------------- the room
def build(font=None):
    M = dict(
        floor=mat_checker("floor", (.86, .84, .8), (.06, .06, .065), .3, .28),
        wall=mat_plaster("wall", (.86, .8, .68)),
        tile=mat_tiles("tile", (.18, .48, .45), (.75, .73, .68), .15),
        ceiling=mat("ceiling", (.84, .82, .77), .9),
        marble=mat_marble("marble"),
        wood=mat_wood("wood"),
        darkwood=mat_wood("darkwood", (.24, .13, .07), .4),
        steel=mat("steel", (.72, .72, .74), .22, 1.0),
        iron=mat("iron", (.05, .05, .055), .45, .6),
        black=mat("plastic_black", (.02, .02, .022), .3),
        chalk=mat("chalkboard", (.05, .07, .06), .8),
        chalkink=mat("chalk", (.88, .88, .84), .9),
        mirror=mat("mirror", (.92, .92, .92), .02, 1.0),
        glass=mat_glass("glass"),
        tea=mat_tea("tea"),
        paper=mat("paper", (.9, .88, .83), .8),
    )
    # shell
    plane("floor", [(-RW, ROOM_Y0, 0), (RW, ROOM_Y0, 0), (RW, RD, 0), (-RW, RD, 0)], M["floor"])
    plane("ceiling", [(-RW, ROOM_Y0, RH), (-RW, RD, RH), (RW, RD, RH), (RW, ROOM_Y0, RH)], M["ceiling"])
    plane("backwall", [(-RW, RD, 0), (RW, RD, 0), (RW, RD, RH), (-RW, RD, RH)], M["wall"])
    for sd in (-1, 1):
        x = sd * RW
        v = [(x, ROOM_Y0, 0), (x, RD, 0), (x, RD, RH), (x, ROOM_Y0, RH)]
        plane(f"wall{sd}", v if sd > 0 else v[::-1], M["wall"])
        box(f"wainscot{sd}", (x - sd * .006, (ROOM_Y0 + RD) / 2, .55), (.012, RD - ROOM_Y0, 1.1), M["tile"])
        box(f"rail{sd}", (x - sd * .02, (ROOM_Y0 + RD) / 2, 1.11), (.04, RD - ROOM_Y0, .035), M["darkwood"], .005)
    box("wainscotB", (0, RD - .006, .55), (2 * RW, .012, 1.1), M["tile"]); box("railB", (0, RD - .02, 1.11), (2 * RW, .04, .035), M["darkwood"], .005)
    # left wall: windows onto the dusk street
    dusk = bpy.data.materials.new("dusk"); dusk.use_nodes = True; N, L = dusk.node_tree.nodes, dusk.node_tree.links
    for n in list(N): N.remove(n)
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = .0; ramp.color_ramp.elements[0].color = (*lin((.95, .55, .35)), 1)
    ramp.color_ramp.elements[1].position = 1; ramp.color_ramp.elements[1].color = (*lin((.08, .12, .32)), 1)
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 1.1; mr.inputs['From Max'].default_value = 2.7
    L.new(sep.outputs['Z'], mr.inputs['Value']); L.new(mr.outputs['Result'], ramp.inputs['Fac'])
    em = N.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 2.2; L.new(ramp.outputs['Color'], em.inputs['Color'])
    out = N.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0], out.inputs[0])
    plane("sky", [(-RW - .9, -1, 0), (-RW - .9, RD, 0), (-RW - .9, RD, 3.2), (-RW - .9, -1, 3.2)], dusk)
    bld = mat("buildings", (.05, .06, .1), .9); lit = mat_emit("litwin", (1, .78, .45), 6)
    import random; R = random.Random(7)
    for i in range(9):
        y0 = -1 + i * .48; h = 1.7 + R.random() * .9
        box(f"bld{i}", (-RW - .7, y0 + .22, h / 2), (.1, .46, h), bld)
        for k in range(3):
            if R.random() < .55: box(f"bw{i}{k}", (-RW - .64, y0 + .1 + R.random() * .25, 1.3 + R.random() * (h - 1.5)), (.01, .07, .09), lit)
    for i, (y0, y1) in enumerate(((-.7, .55), (.85, 2.1))):
        for z0, z1 in ((1.2, 2.55),):
            for dy, dz, sy, sz in ((y0, z1, y1 - y0, .06), (y0, z0, y1 - y0, .06), (y0, z0, .06, z1 - z0), (y1 - .06, z0, .06, z1 - z0), ((y0 + y1) / 2 - .02, z0, .04, z1 - z0)):
                box(f"wf{i}{dy}{dz}{sy}", (-RW + .02, dy + sy / 2, dz + sz / 2), (.06, sy, sz), M["darkwood"], .004)
            # cut the wall: a glass pane in front of the opening (the wall plane is behind; we punch it with a boolean)
            hole = box(f"hole{i}", (-RW, (y0 + y1) / 2, (z0 + z1) / 2), (.3, y1 - y0 - .02, z1 - z0 - .02), M["glass"])
            for w in (bpy.data.objects["wall-1"], bpy.data.objects["wainscot-1"]):
                b = w.modifiers.new(f"cut{i}", 'BOOLEAN'); b.object = hole; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
            hole.hide_render = True; hole.hide_viewport = True
            plane(f"pane{i}", [(-RW + .005, y0, z0), (-RW + .005, y1, z0), (-RW + .005, y1, z1), (-RW + .005, y0, z1)], M["glass"])
    # right wall: a café mirror and a chalk menu
    box("mirrorframe", (RW - .02, .55, 1.85), (.03, 1.5, 1.0), M["darkwood"], .01)
    box("mirror", (RW - .036, .55, 1.85), (.004, 1.4, .9), M["mirror"])
    box("menu", (RW - .02, 1.95, 1.9), (.03, .9, .85), M["chalk"], .01)
    box("menuframe", (RW - .012, 1.95, 1.9), (.02, .96, .91), M["darkwood"])
    for i, (a, b) in enumerate((("CHAI", "15"), ("BUN MASKA", "30"), ("OSMANIA", "10"), ("SAMOSA", "20"), ("COFFEE", "25"))):
        t1 = text(f"menu{i}", a, (RW - .045, 2.32, 2.13 - i * .13), .085, M["chalkink"], rot=(math.radians(90), 0, math.radians(-90)), font=font)
        t2 = text(f"menup{i}", b, (RW - .045, 1.58, 2.13 - i * .13), .085, M["chalkink"], rot=(math.radians(90), 0, math.radians(-90)), font=font, align='RIGHT')
    text("menuh", "MENU", (RW - .045, 1.95, 2.24), .11, M["chalkink"], rot=(math.radians(90), 0, math.radians(-90)), font=font, align='CENTER')
    # table: marble top on cast-iron legs
    box("tabletop", (0, (TBL['y0'] + TBL['y1']) / 2, TBL['z'] - .015), (TBL['x'] * 2, TBL['y1'] - TBL['y0'], .03), M["marble"], .008)
    box("apron", (0, (TBL['y0'] + TBL['y1']) / 2, TBL['z'] - .06), (TBL['x'] * 2 - .06, TBL['y1'] - TBL['y0'] - .06, .06), M["darkwood"])
    for y in (TBL['y0'] + .15, (TBL['y0'] + TBL['y1']) / 2, TBL['y1'] - .15):
        cyl(f"tleg{y}", (0, y, (TBL['z'] - .09) / 2), .035, TBL['z'] - .09, M["iron"])
        box(f"tfoot{y}", (0, y, .015), (.5, .07, .03), M["iron"], .01)
    # benches against the walls
    for sd in (-1, 1):
        cx = sd * (BENCH['x0'] + BENCH['x1']) / 2
        box(f"bench{sd}", (cx, (BENCH['y0'] + BENCH['y1']) / 2, BENCH['z'] - .025), (BENCH['x1'] - BENCH['x0'], BENCH['y1'] - BENCH['y0'], .05), M["wood"], .008)
        box(f"benchapron{sd}", (sd * (BENCH['x0'] + .02), (BENCH['y0'] + BENCH['y1']) / 2, BENCH['z'] - .1), (.03, BENCH['y1'] - BENCH['y0'], .12), M["wood"], .004)
        for y in (BENCH['y0'] + .06, (BENCH['y0'] + BENCH['y1']) / 2, BENCH['y1'] - .06):
            box(f"bleg{sd}{y}", (sd * (BENCH['x0'] + .05), y, (BENCH['z'] - .05) / 2), (.05, .05, BENCH['z'] - .05), M["darkwood"])
    # the TV, with a screen material that takes an image (sequence)
    box("tvbody", (0, TV['y'] + .02, TV['z']), (TV['w'] + .04, .05, TV['h'] + .04), M["black"], .006)
    screen = bpy.data.materials.new("tvscreen"); screen.use_nodes = True
    plane("tvscreen", [(-TV['w'] / 2, TV['y'] - .006, TV['z'] - TV['h'] / 2), (TV['w'] / 2, TV['y'] - .006, TV['z'] - TV['h'] / 2), (TV['w'] / 2, TV['y'] - .006, TV['z'] + TV['h'] / 2), (-TV['w'] / 2, TV['y'] - .006, TV['z'] + TV['h'] / 2)], screen)
    tvs = bpy.data.objects["tvscreen"]; me = tvs.data; uvl = me.uv_layers.new();
    for i, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uvl.data[i].uv = uv
    box("tvmount", (0, TV['y'] + .06, TV['z']), (.3, .04, .2), M["iron"])
    # wall clock, framed photo
    cyl("clock", (-.95, RD - .03, 2.1), .17, .04, M["paper"], rot=(math.radians(90), 0, 0), verts=48)
    cyl("clockrim", (-.95, RD - .025, 2.1), .185, .03, M["darkwood"], rot=(math.radians(90), 0, 0), verts=48)
    for ang, ln, w in ((math.radians(-70), .1, .012), (math.radians(40), .14, .008)):
        h = box(f"hand{ang}", (-.95 + math.sin(ang) * ln / 2, RD - .055, 2.1 + math.cos(ang) * ln / 2), (w, .004, ln), M["black"]); h.rotation_euler = (0, ang, 0)
    box("photo", (.95, RD - .03, 2.15), (.38, .03, .3), M["darkwood"], .005)
    # tube lights on the side walls + the ceiling fan
    tube = mat_emit("tube", (1, .97, .9), 30)
    for sd in (-1, 1):
        for y in (.35, 2.0):
            box(f"tubefix{sd}{y}", (sd * (RW - .03), y, 2.5), (.04, 1.22, .05), M["paper"], .01)
            cyl(f"tube{sd}{y}", (sd * (RW - .07), y, 2.5), .014, 1.18, tube, rot=(math.radians(90), 0, 0), verts=16)
    fan = bpy.data.objects.new("fan", None); bpy.context.scene.collection.objects.link(fan); fan.location = (0, 2.0, RH - .38)
    cyl("fanrod", (0, 2.0, RH - .19), .012, .38, M["darkwood"])
    hub = cyl("fanhub", (0, 2.0, RH - .4), .09, .07, M["darkwood"]); hub.parent = fan; hub.location = (0, 0, -.02)
    for i in range(3):
        a = i * math.tau / 3
        bl = box(f"blade{i}", (math.cos(a) * .34, math.sin(a) * .34, -.03), (.5, .1, .008), M["darkwood"], .003)
        bl.rotation_euler = (math.radians(8), 0, a); bl.parent = fan
    # bunting across the room
    flag_cols = [(.85, .25, .18), (.95, .7, .15), (.12, .55, .45), (.18, .3, .7)]
    for row, (y, sag) in enumerate(((.85, .22), (1.95, .2))):
        string = bpy.data.curves.new(f"bunting{row}", 'CURVE'); string.dimensions = '3D'; sp = string.splines.new('POLY'); sp.points.add(20)
        pts = []
        for i in range(21):
            x = -RW + i * 2 * RW / 20; z = RH - .12 - math.sin(i / 20 * math.pi) * sag; sp.points[i].co = (x, y, z, 1); pts.append((x, z))
        string.bevel_depth = .002; so = bpy.data.objects.new(f"bunting{row}", string); bpy.context.scene.collection.objects.link(so); so.data.materials.append(M["paper"])
        for i in range(0, 20, 2):
            (xa, za), (xb, zb) = pts[i], pts[i + 1]
            mx, mz = (xa + xb) / 2, (za + zb) / 2
            plane(f"flag{row}{i}", [(xa + .01, y, za - .004), (xb - .01, y, zb - .004), (mx, y + .01, mz - .17)], mat(f"flag{(i // 2 + row) % 4}", flag_cols[(i // 2 + row) % 4], .7, **{'Sheen Weight': .3}))
    # the chaiwala's counter (back right): wood front, steel top, glass jars of rusk, stove and kettle
    cy0, cy1, cx0 = 2.5, 2.78, .38
    box("counter", ((cx0 + RW) / 2, (cy0 + cy1) / 2, .5), (RW - cx0, cy1 - cy0, 1.0), M["wood"], .01)
    box("countertop", ((cx0 + RW) / 2, (cy0 + cy1) / 2, 1.01), (RW - cx0 + .04, cy1 - cy0 + .04, .025), M["steel"], .004)
    rusk = mat("rusk", (.78, .52, .25), .7)
    for i in range(3):
        x = cx0 + .12 + i * .17
        cyl(f"jar{i}", (x, cy0 + .09, 1.13), .065, .22, M["glass"], verts=32)
        cyl(f"jarlid{i}", (x, cy0 + .09, 1.25), .06, .025, mat(f"lid{i}", [(.85, .25, .18), (.12, .55, .45), (.95, .7, .15)][i], .4))
        for k in range(5): box(f"rk{i}{k}", (x + (k % 2 - .5) * .04, cy0 + .09 + (k % 3 - 1) * .02, 1.05 + k * .028), (.08, .03, .02), rusk, .005)
    cyl("stove", (1.0, cy0 + .16, 1.06), .1, .07, M["iron"])
    cyl("patila", (1.0, cy0 + .16, 1.17), .11, .16, M["steel"], verts=40)
    return M


def props(M):
    """Things on the table: steel tray of cutting chai, bun maska, samosas, a newspaper, phones."""
    def chai(name, x, y, z=TBL['z']):
        g = cyl(name, (x, y, z + .045), .028, .09, M["glass"], verts=24, r2=.034)
        cyl(name + ".tea", (x, y, z + .033), .026, .062, M["tea"], verts=24, r2=.03)
        return g
    box("tray", (.02, .78, TBL['z'] + .006), (.26, .2, .012), M["steel"], .004)
    for i, (dx, dy) in enumerate(((-.06, -.05), (.06, -.05), (-.06, .05), (.06, .05))): chai(f"trayglass{i}", .02 + dx, .78 + dy, TBL['z'] + .012)
    for i, (x, y) in enumerate(((-.21, .95), (.21, 1.0), (-.2, 1.65), (.21, 1.72), (-.19, 2.22))): chai(f"glass{i}", x, y)
    plate = mat("plate", (.93, .93, .9), .2, **{'Coat Weight': .5})
    bun = mat("bun", (.82, .55, .28), .6); butter = mat("butter", (.98, .9, .6), .3)
    for i, (x, y) in enumerate(((-.1, 1.25), (.1, 1.95))):
        cyl(f"plate{i}", (x, y, TBL['z'] + .006), .1, .012, plate, verts=40)
        b = cyl(f"bun{i}", (x, y, TBL['z'] + .03), .06, .035, bun, verts=24); b.scale = (1, .8, 1)
        bpy.ops.object.modifier_add(type='SUBSURF')
    samosa = mat("samosa", (.85, .6, .25), .55)
    cyl("splate", (.13, 1.32, TBL['z'] + .006), .1, .012, plate, verts=40)
    for i in range(3):
        s = cyl(f"samosa{i}", (.13 + (i - 1) * .045, 1.32 + (i % 2) * .03, TBL['z'] + .03), .045, .04, samosa, verts=3, r2=.01)
        s.rotation_euler = (math.radians(90), 0, i * .9)
    box("newspaper", (-.12, .42, TBL['z'] + .003), (.28, .36, .004), M["paper"]).rotation_euler = (0, 0, .25)
    box("phone1", (.2, .45, TBL['z'] + .005), (.075, .155, .009), M["black"], .006).rotation_euler = (0, 0, -.3)
