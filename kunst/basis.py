# Gemeinsame Bausteine für alle Garten-Bilder (Blender 4.4, Cycles).
import bpy, math, random, sys, os
from math import sin, cos, pi, radians, sqrt
from mathutils import Vector, Matrix, Euler
PITCH = 35  # Blickwinkel: Kamera schaut 35 Grad nach unten, überall gleich
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bilder')

def neu(samples=96):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = t; break
        except Exception: pass
    p.get_devices()
    for d in p.devices: d.use = d.type != 'CPU'
    c = s.cycles; c.device = 'GPU'; c.samples = samples; c.use_denoising = True; c.max_bounces = 8; c.transparent_max_bounces = 12
    try: c.denoiser = 'OPTIX'
    except Exception: pass
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .76, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .72
    sun('sonne', (33, -8, -30), 3.4, (1, .9, .76), .06); sun('kante', (58, 0, 150), 1.1, (1, .8, .85), .3)
    return s
def sun(n, rot, e, col, ang):
    l = bpy.data.lights.new(n, 'SUN'); l.energy = e; l.color = col; l.angle = ang
    o = bpy.data.objects.new(n, l); o.rotation_euler = [radians(a) for a in rot]; bpy.context.collection.objects.link(o)

def kamera(breite, hoehe, ziel=(0, 0, 0), ppu=480, pitch=PITCH):
    """Orthografisch. ziel liegt in der Bildmitte; breite/hoehe in Einheiten."""
    s = bpy.context.scene; cam = bpy.data.cameras.new('k'); cam.type = 'ORTHO'; cam.ortho_scale = max(breite, hoehe); cam.clip_end = 500
    o = bpy.data.objects.new('k', cam); bpy.context.collection.objects.link(o); s.camera = o
    a = radians(pitch); d = Vector((0, -cos(a), sin(a))); o.location = Vector(ziel) + d * 100; o.rotation_euler = (pi / 2 - a, 0, 0)
    s.render.resolution_x = round(breite * ppu); s.render.resolution_y = round(hoehe * ppu); s.render.resolution_percentage = 100
def schattenboden(r=30):
    bpy.ops.mesh.primitive_plane_add(size=r); o = bpy.context.object; o.is_shadow_catcher = True; return o
def render(name):
    s = bpy.context.scene; s.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)

def _l(c): return lin(c) if isinstance(c, str) else c
def stoff(name, farbe=None, rau=.5, sss=0., glanz=0., durch=0., metall=0., stoffglanz=0., noise=None):
    """farbe None: Farbe kommt aus den Punktfarben."""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rau; b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.1, .04, .03); b.inputs['Subsurface Scale'].default_value = .4
    b.inputs['Coat Weight'].default_value = glanz; b.inputs['Coat Roughness'].default_value = .25; b.inputs['Metallic'].default_value = metall; b.inputs['Sheen Weight'].default_value = stoffglanz
    if farbe is None:
        a = n.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; src = a.outputs[0]; l.new(src, b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value = (*_l(farbe), 1); src = None
        if noise:
            t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = noise[1]; r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*_l(farbe), 1); r.color_ramp.elements[1].color = (*_l(noise[0]), 1); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
            tc = n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'], t.inputs['Vector']); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color']); src = r.outputs[0]
            bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .35; bu.inputs['Distance'].default_value = .03; l.new(t.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal'])
    if durch:
        t = n.new('ShaderNodeBsdfTranslucent'); mix = n.new('ShaderNodeMixShader'); mix.inputs[0].default_value = durch
        if src: l.new(src, t.inputs[0])
        else: t.inputs[0].default_value = (*_l(farbe), 1)
        l.new(b.outputs[0], mix.inputs[1]); l.new(t.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], n['Material Output'].inputs[0])
    return m
def lin(c):
    if isinstance(c, str): c = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c)
def misch(a, b, t):
    a = lin(a) if isinstance(a, str) else a; b = lin(b) if isinstance(b, str) else b; t = max(0, min(1, t)); return tuple(x + (y - x) * t for x, y in zip(a, b))
def objekt(name, verts, faces, mat, farben=None, glatt=True, M=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(M @ Vector(v)) for v in verts] if M else verts, [], faces); me.update()
    if farben:
        at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(farben): at.data[i].color = (*c, 1)
    if glatt: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def flaeche(f, col, mat, nu=14, nv=16, M=None, name='f'):
    """f(u in -1..1, v in 0..1) -> Punkt; col(u, v) -> Farbe."""
    V, C, F = [], [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu * 2 - 1, j / nv; V.append(f(u, v)); C.append(col(u, v))
    for j in range(nv):
        for i in range(nu): a = j * (nu + 1) + i; F.append((a, a + 1, a + nu + 2, a + nu + 1))
    return objekt(name, V, F, mat, C, True, M)
def rohr(pts, r0, r1, mat, name='rohr'):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1); sp.points[i].radius = r0 + (r1 - r0) * i / (len(pts) - 1)
    cu.materials.append(mat); o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); return o
def kugel(p, r, mat, sk=(1, 1, 1), rot=(0, 0, 0), seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=p, rotation=rot); o = bpy.context.object; o.scale = [r * k for k in sk]
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat); return o
def bez(p0, p1, p2, t): return Vector(p0) * (1 - t) ** 2 + Vector(p1) * 2 * t * (1 - t) + Vector(p2) * t * t
def achse(ort, richtung, dreh=0, gr=1):
    """Matrix: lokale Z-Achse zeigt in richtung."""
    q = Vector(richtung).normalized().to_track_quat('Z', 'Y'); return Matrix.Translation(ort) @ q.to_matrix().to_4x4() @ Matrix.Rotation(dreh, 4, 'Z') @ Matrix.Scale(gr, 4)
def blatt(M, L=1, B=.45, a='#2F6B35', b='#5D9A48', falte=.25, bieg=.35, zack=0, spitz=1., mat=None):
    """Blatt entlang +Y, Oberseite +Z."""
    mat = mat or stoff('blatt', None, .42, 0, .25, .22)
    def br(v): return B * (sin(pi * min(1, v) ** (.72)) ** .85) * (1 - .15 * v * spitz)
    def f(u, v):
        w = br(v) * (1 + zack * abs(sin(v * 26))); return (u * w, v * L, falte * abs(u) * w - bieg * v * v * L + .015 * sin(v * 24) * abs(u))
    def c(u, v):
        ader = max(0, 1 - abs(u) * 14) * .7 + max(0, 1 - abs(((v * 9 + abs(u) * 1.6) % 1) - .5) * 9) * .22 * (1 - abs(u)); return misch(misch(a, b, .25 + .5 * v + .2 * abs(u)), '#A9CF7E', ader)
    return flaeche(f, c, mat, 24, 40, M, 'blatt')
def zufall_m(m, s): return m
