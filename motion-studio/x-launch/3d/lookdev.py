"""lookdev.py — make MPFB defaults read as a 25–30-year-old Indian cast in a chai shop.

skin(): South Asian tone through the enhanced skin group's colour mix-in.
hair(): near-black hair and brows with a soft sheen.
garment(): split a clothes mesh into top / bottom by skeleton weights; the top gets our own fabric
           (plain, plaid, block-print dots), keeping the original fold AO; the logo-printed diffuse is gone.
glasses(): modelled spectacles, bone-parented to the head.
"""
import bpy, bmesh, math
from mathutils import Vector

def lin(c):
    """sRGB 0..1 → linear, so colours read as designed."""
    return tuple(((v + .055) / 1.055) ** 2.4 if v > .04045 else v / 12.92 for v in c)


TOP_GROUPS = ("spine_01", "spine_02", "spine_03", "clavicle", "upperarm", "lowerarm", "hand", "neck", "head", "thumb")


def _nodes(mat):
    return mat.node_tree.nodes, mat.node_tree.links


def skin(body, tone, strength=.55, rough=.42):
    for m in body.data.materials:
        if not m: continue
        for n in m.node_tree.nodes:
            if n.bl_idname == 'ShaderNodeGroup' and 'colorMixIn' in n.inputs:
                n.inputs['colorMixIn'].default_value = (*lin(tone), 1)
                n.inputs['colorMixInStrength'].default_value = strength
                if 'Roughness' in n.inputs: n.inputs['Roughness'].default_value = rough
                if 'SSS strength' in n.inputs: n.inputs['SSS strength'].default_value = .35


def _tint_principled(obj, color, rough=.45, sheen=0.0):
    for m in obj.data.materials:
        if not m: continue
        N, L = _nodes(m)
        bsdf = next((n for n in N if n.bl_idname == 'ShaderNodeBsdfPrincipled'), None)
        tex = next((n for n in N if n.bl_idname == 'ShaderNodeTexImage' and 'diffuse' in n.name), None)
        if not bsdf or not tex: continue
        mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
        mul.inputs[7].default_value = (*lin(color), 1)
        L.new(tex.outputs['Color'], mul.inputs[6])
        L.new(mul.outputs[2], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = rough
        if 'Coat Weight' in bsdf.inputs and sheen: bsdf.inputs['Coat Weight'].default_value = sheen


def hair(human_objs, color=(.045, .035, .03)):
    for o in human_objs:
        n = o.name.lower()
        if any(k in n for k in ("short", "long", "ponytail", "bob", "braid", "afro")):
            _tint_principled(o, (color[0] * 2.2, color[1] * 2.2, color[2] * 2.2), rough=.62, sheen=0)
        if "eyebrow" in n or "eyelash" in n:
            _tint_principled(o, (.25, .2, .18), rough=.6)


def _fabric(N, L, kind, c1, c2=None):
    """Return an output socket with the fabric colour, built from UVs."""
    uv = N.new('ShaderNodeTexCoord')
    if kind == 'plain':
        rgb = N.new('ShaderNodeRGB'); rgb.outputs[0].default_value = (*lin(c1), 1)
        noise = N.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 900; L.new(uv.outputs['UV'], noise.inputs['Vector'])
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'OVERLAY'; mix.inputs['Factor'].default_value = .12
        L.new(rgb.outputs[0], mix.inputs[6]); L.new(noise.outputs['Fac'], mix.inputs[7])
        return mix.outputs[2]
    if kind == 'plaid':                    # two-colour check: overlapping bands in U and V
        sep = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs['UV'], sep.inputs[0])
        bands = []
        for axis in ('X', 'Y'):
            m = N.new('ShaderNodeMath'); m.operation = 'MULTIPLY'; m.inputs[1].default_value = 260.0; L.new(sep.outputs[axis], m.inputs[0])
            s = N.new('ShaderNodeMath'); s.operation = 'SINE'; L.new(m.outputs[0], s.inputs[0])
            g = N.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .35; L.new(s.outputs[0], g.inputs[0])
            bands.append(g)
        add = N.new('ShaderNodeMath'); add.operation = 'ADD'; L.new(bands[0].outputs[0], add.inputs[0]); L.new(bands[1].outputs[0], add.inputs[1])
        k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = .5; L.new(add.outputs[0], k.inputs[0])
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; L.new(k.outputs[0], mix.inputs['Factor'])
        mix.inputs[6].default_value = (*lin(c1), 1); mix.inputs[7].default_value = (*lin(c2), 1)
        return mix.outputs[2]
    if kind == 'dots':                     # block-print dots on a base colour
        vor = N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 70; vor.feature = 'F1'; L.new(uv.outputs['UV'], vor.inputs['Vector'])
        g = N.new('ShaderNodeMath'); g.operation = 'LESS_THAN'; g.inputs[1].default_value = .18; L.new(vor.outputs['Distance'], g.inputs[0])
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; L.new(g.outputs[0], mix.inputs['Factor'])
        mix.inputs[6].default_value = (*lin(c1), 1); mix.inputs[7].default_value = (*lin(c2), 1)
        return mix.outputs[2]


def garment(obj, kind, c1, c2=None, bottom=None):
    """Re-dress the top half of a clothes mesh; optionally recolour the bottom (multiply)."""
    me = obj.data
    names = {g.index: g.name for g in obj.vertex_groups}
    vtop = [0.0] * len(me.vertices)
    for v in me.vertices:
        t = b = 0.0
        for ge in v.groups:
            nm = names.get(ge.group, "")
            if nm.startswith(TOP_GROUPS): t += ge.weight
            else: b += ge.weight
        vtop[v.index] = 1.0 if t >= b else 0.0
    attr = me.attributes.get("is_top") or me.attributes.new("is_top", 'FLOAT', 'FACE')
    for p in me.polygons:
        attr.data[p.index].value = 1.0 if sum(vtop[i] for i in p.vertices) / len(p.vertices) > .5 else 0.0
    for m in me.materials:
        N, L = _nodes(m)
        bsdf = next(n for n in N if n.bl_idname == 'ShaderNodeBsdfPrincipled')
        tex = next(n for n in N if n.bl_idname == 'ShaderNodeTexImage' and 'diffuse' in n.name)
        ao = next((n for n in N if n.bl_idname == 'ShaderNodeTexImage' and 'ao' in n.name), None)
        fab = _fabric(N, L, kind, c1, c2)
        if ao:                              # keep the folds
            sh = N.new('ShaderNodeMix'); sh.data_type = 'RGBA'; sh.blend_type = 'MULTIPLY'; sh.inputs['Factor'].default_value = .6
            L.new(fab, sh.inputs[6]); L.new(ao.outputs['Color'], sh.inputs[7]); fab = sh.outputs[2]
        lower = tex.outputs['Color']
        if bottom:
            bm = N.new('ShaderNodeMix'); bm.data_type = 'RGBA'; bm.blend_type = 'MULTIPLY'; bm.inputs['Factor'].default_value = 1
            L.new(tex.outputs['Color'], bm.inputs[6]); bm.inputs[7].default_value = (*lin(bottom), 1); lower = bm.outputs[2]
        at = N.new('ShaderNodeAttribute'); at.attribute_name = "is_top"; at.attribute_type = 'GEOMETRY'
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        L.new(at.outputs['Fac'], mix.inputs['Factor']); L.new(lower, mix.inputs[6]); L.new(fab, mix.inputs[7])
        L.new(mix.outputs[2], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = .82
        if 'Sheen Weight' in bsdf.inputs: bsdf.inputs['Sheen Weight'].default_value = .25


def glasses(arm, eyes_obj, name="glasses"):
    """Thin dark rims around each eye, a bridge and temples; parented to the head bone."""
    bpy.context.view_layer.update()
    me = eyes_obj.data; mw = eyes_obj.matrix_world.copy()
    pts = [v.co.copy() for v in me.vertices]          # local, rest pose: facing -Y
    L = [p for p in pts if p.x > 0]; R = [p for p in pts if p.x <= 0]
    cl = sum(L, Vector()) / len(L); cr = sum(R, Vector()) / len(R)
    front = min(p.y for p in pts) - .012
    mat = bpy.data.materials.new(name + ".mat"); mat.use_nodes = True
    b = mat.node_tree.nodes["Principled BSDF"]; b.inputs['Base Color'].default_value = (.02, .018, .016, 1); b.inputs['Roughness'].default_value = .25
    objs = []
    for c in (cl, cr):
        bpy.ops.mesh.primitive_torus_add(major_radius=.024, minor_radius=.0022, major_segments=40, minor_segments=8,
                                         location=(c.x, front, c.z), rotation=(math.radians(90), 0, 0))
        o = bpy.context.active_object; o.scale = (1.1, 1, .8); objs.append(o)
    mid = (cl + cr) / 2
    bpy.ops.mesh.primitive_cylinder_add(radius=.0018, depth=abs(cl.x - cr.x) - .05, location=(mid.x, front, mid.z + .006), rotation=(0, math.radians(90), 0)); objs.append(bpy.context.active_object)
    for c, sd in ((cl, 1), (cr, -1)):
        bpy.ops.mesh.primitive_cylinder_add(radius=.0016, depth=.1, location=(c.x + sd * .03, front + .05, c.z + .004), rotation=(math.radians(90), 0, 0)); objs.append(bpy.context.active_object)
    for o in objs: o.data.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    g = bpy.context.active_object; g.name = name
    g.matrix_world = mw @ g.matrix_world
    mw = g.matrix_world.copy()
    g.parent = arm; g.parent_type = 'BONE'; g.parent_bone = "head"
    g.matrix_world = mw
    return g
