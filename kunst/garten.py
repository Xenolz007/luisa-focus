import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from basis import *; import plan, numpy as np
G = np.random.default_rng(5)
def flocken(name, P, N, L, B, farben, mat, falt=.3):
    """Viele kleine Blätter als ein Netz. P Orte, N Richtungen."""
    n = len(P); N = N / np.linalg.norm(N, axis=1)[:, None]; r = G.normal(size=(n, 3)); t = np.cross(N, r); t /= np.linalg.norm(t, axis=1)[:, None]; b = np.cross(N, t); l = L * G.uniform(.7, 1.25, n)[:, None]; w = B * G.uniform(.8, 1.2, n)[:, None]
    q = np.stack([P, P + t * l * .5 + b * w - N * falt * w, P + t * l, P + t * l * .5 - b * w - N * falt * w, P + t * l * .5], 1).reshape(-1, 3); k = np.arange(n)[:, None] * 5
    F = np.concatenate([k + np.array([[0, 1, 4]]), k + np.array([[1, 2, 4]]), k + np.array([[2, 3, 4]]), k + np.array([[3, 0, 4]])]); F0 = np.array([lin(f) for f in farben]); c = F0[G.integers(0, len(F0), n)] * G.uniform(.8, 1.15, n)[:, None]
    me = bpy.data.meshes.new(name); me.vertices.add(len(q)); me.vertices.foreach_set('co', q.astype('f').ravel()); me.loops.add(len(F) * 3); me.loops.foreach_set('vertex_index', F.astype('i').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F) * 3, 3, dtype='i')); me.update(calc_edges=True)
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.repeat(np.clip(c, 0, 1), 5, 0), np.ones(n * 5)].astype('f').ravel()); me.materials.append(mat); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
LAUB = lambda: stoff('laub', None, .55, 0, .05, .35)
def baum(bluete=False, seed=1, H=3.4, dichte=1):
    rnd = random.Random(seed); ri = stoff('rinde', '#7A5640', .9, noise=('#4C3428', 12)); rohr([(0, 0, -.1), (.08, 0, H * .28), (-.05, .05, H * .52), (0, 0, H * .78)], .24, .10, ri); K = [(Vector((0, 0, H * .92)), 1.05)]
    for i in range(7):
        a = i * 2 * pi / 7 + rnd.uniform(-.2, .2); e = Vector((cos(a) * rnd.uniform(.85, 1.2), sin(a) * rnd.uniform(.8, 1.1), H * rnd.uniform(.62, .88))); rohr([(0, 0, H * .42), e * .5 + Vector((0, 0, H * .28)), e], .085, .03, ri); K.append((e, rnd.uniform(.62, .85)))
    P, N = [], []
    for c, r in K:
        n = int(11000 * r * r * dichte); d = G.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; q = r * (.72 + .30 * G.random(n))[:, None]; P.append(np.array(c) + d * q * [1, 1, .82]); N.append(d + G.normal(0, .45, (n, 3)))
    f = ('#FFC3D8', '#FF9FC2', '#FFE3EC', '#F67FAE', '#FFD3E2') if bluete else ('#4F9A45', '#6DB653', '#3B8240', '#8ACB60'); return flocken('krone', np.concatenate(P), np.concatenate(N), .095 if bluete else .135, .036 if bluete else .034, f, LAUB())
def gold(): 
    m = stoff('gold', '#F0B43C', .22, 0, .3, 0, 1.); return m
def lathe(prof, mat, seg=64, ort=(0, 0, 0), name='l'):
    V = [(r * cos(i * 2 * pi / seg), r * sin(i * 2 * pi / seg), z) for r, z in prof for i in range(seg)]; F = [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for j in range(len(prof) - 1) for i in range(seg)]; o = objekt(name, V, F, mat, None, True, Matrix.Translation(ort)); m = o.modifiers.new('b', 'EDGE_SPLIT'); m.split_angle = .7; return o
def kasten(p, g, mat, rot=(0, 0, 0), rund=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = g; bpy.ops.object.transform_apply(scale=True, location=False, rotation=False); m = o.modifiers.new('b', 'BEVEL'); m.width = rund; m.segments = 3; o.data.materials.append(mat); return o
def stein(): return stoff('stein', '#E9DFD2', .75, noise=('#CFC2B4', 7))
def weiss_holz(): return stoff('wholz', '#FBF6EE', .55, 0, .15)
def brunnen():
    s = stein(); w = stoff('wasser', '#7FD0E8', .04, 0, 1); lathe([(1.55, 0), (1.62, .08), (1.5, .16), (1.5, .42), (1.62, .5), (1.62, .58), (1.38, .58), (1.36, .3)], s); lathe([(0, .46), (1.4, .46)], w); lathe([(.32, .3), (.2, .55), (.14, .9), (.2, 1.1), (.75, 1.24), (.82, 1.32), (.74, 1.33), (.2, 1.22)], s); lathe([(0, 1.29), (.76, 1.29)], w); lathe([(.12, 1.2), (.08, 1.5), (.14, 1.62), (.42, 1.72), (.45, 1.78), (.1, 1.72), (.0, 1.86)], s)
    st = stoff('strahl', '#E9FAFF', .1, .2, 0, .5)
    for k, (r0, z0, r1, z1, n) in enumerate(((.42, 1.76, .62, 1.3, 14), (.8, 1.32, 1.12, .47, 22))):
        for i in range(n): a = i * 2 * pi / n; c = Vector((cos(a), sin(a), 0)); rohr([c * r0 + Vector((0, 0, z0)), c * (r0 + (r1 - r0) * .75) + Vector((0, 0, z0 - .03)), c * r1 + Vector((0, 0, z1))], .018, .013, st); kugel(c * r1 + Vector((0, 0, z1)), .04, st, (1, 1, .35), seg=10)
def laterne():
    m = stoff('eisen', '#3F4A4C', .4, 0, .4); lathe([(.17, 0), (.15, .08), (.06, .14), (.045, .3), (.04, 1.5), (.08, 1.55), (.13, 1.6)], m); g = stoff('glas', '#FFE6A8', .2); b = g.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .72, .3, 1); b.inputs['Emission Strength'].default_value = 1.1; lathe([(.11, 1.6), (.155, 1.92), (.0, 1.92)], g, 6)
    for i in range(6): a = i * pi / 3; rohr([(.115 * cos(a), .115 * sin(a), 1.6), (.165 * cos(a), .165 * sin(a), 1.93)], .011, .011, m)
    lathe([(.21, 1.92), (.12, 2.04), (.03, 2.1), (.03, 2.16), (0, 2.18)], m, 6)
def bank():
    h = stoff('holz', '#B9794A', .6, noise=('#99603A', 9)); m = stoff('eisen', '#3F4A4C', .4, 0, .4)
    for i in range(4): kasten((0, -.24 + i * .14, .45), (1.75, .11, .045), h)
    for i in range(3): kasten((0, .30 + i * .03, .62 + i * .15), (1.75, .04, .11), h, (-.2, 0, 0))
    for s in (-.72, .72): rohr([(s, -.28, 0), (s, -.28, .42), (s, .25, .42), (s, .38, .98)], .032, .03, m); rohr([(s, .22, .42), (s, .32, 0)], .032, .03, m); rohr([(s, -.28, .42), (s, -.30, .68), (s, .0, .70), (s, .30, .68)], .026, .024, m)
def taubenhaus():
    w = weiss_holz(); d = stoff('dach', '#C2596A', .6, noise=('#A74358', 14)); lathe([(.2, 0), (.17, .1), (.1, .2), (.1, 1.9)], w, 24); lathe([(.12, 1.85), (.62, 2.0), (.62, 2.06), (.5, 2.06)], w, 6); lathe([(.5, 2.06), (.5, 3.0)], w, 6); lathe([(.74, 2.96), (.42, 3.32), (.0, 3.75)], d, 6); kugel((0, 0, 3.78), .075, gold()); l = stoff('loch', '#4A3338', .9)
    for e in range(2):
        z = 2.3 + e * .43
        for i in range(6):
            a = i * pi / 3 + pi / 6; n = Vector((cos(a), sin(a), 0)); p = n * .437 + Vector((0, 0, z)); o = kugel(p, .1, l, (.12, 1, 1.25)); o.rotation_euler = (0, 0, a); q = n * .53 + Vector((0, 0, z - .15)); kasten(q, (.2, .3, .03), d, (0, 0, a))
def bogen():
    w = weiss_holz(); from blumen import rosenkopf, rosenblaetter
    for y in (-.22, .22): rohr([(-1.15, y, 0), (-1.15, y, 1.6), (-1.1, y, 2.75), (0, y, 3.25), (1.1, y, 2.75), (1.15, y, 1.6), (1.15, y, 0)], .045, .045, w)
    def pt(t): return Vector((-1.15 * cos(pi * max(0, min(1, (t - .3) / .4))) , 0, min(1, t / .3) * 1.75 if t < .3 else (min(1, (1 - t) / .3) * 1.75 if t > .7 else 1.75 + 1.2 * sin(pi * (t - .3) / .4))))
    for i in range(13): p = pt(i / 12); kasten(p, (.04, .44, .04), w)
    rnd = random.Random(2)
    for i in range(62): p = pt(rnd.random()) + Vector((rnd.uniform(-.16, .16), rnd.uniform(-.3, .3), rnd.uniform(-.1, .16))); rosenblaetter(p, (rnd.uniform(-1, 1), rnd.uniform(-1, .3), rnd.uniform(-.3, .8)), rnd, rnd.uniform(.26, .36))
    for i in range(24): p = pt((i + .5) / 24) + Vector((rnd.uniform(-.14, .14), rnd.uniform(-.34, -.12), rnd.uniform(-.05, .2))); rosenkopf(achse(p, (p.x * .3, -1, .6), rnd.uniform(0, 6), rnd.uniform(.26, .36)), rnd)
def pavillon():
    w = weiss_holz(); d = stoff('dach', '#C2596A', .6, noise=('#A74358', 14)); lathe([(2.0, 0), (2.0, .16), (0, .16)], stein(), 8); lathe([(1.85, .16), (1.85, .28), (0, .28)], w, 8)
    for i in range(8):
        a = i * pi / 4 + pi / 8 * 0; p = Vector((1.68 * cos(a), 1.68 * sin(a), 0)); rohr([p + Vector((0, 0, .28)), p + Vector((0, 0, 2.6))], .07, .06, w); b = a + pi / 4; q = Vector((1.68 * cos(b), 1.68 * sin(b), 0)); rohr([p + Vector((0, 0, 2.5)), (p + q) / 2 + Vector((0, 0, 2.72)), q + Vector((0, 0, 2.5))], .04, .04, w)
        if i not in (5, 6):
            rohr([p + Vector((0, 0, .95)), q + Vector((0, 0, .95))], .04, .04, w)
            for k in range(1, 6): r = p.lerp(q, k / 6); rohr([r + Vector((0, 0, .3)), r + Vector((0, 0, .95))], .022, .022, w)
    lathe([(1.98, 2.55), (2.02, 2.63), (1.5, 3.0), (.85, 3.4), (.32, 3.62), (.3, 3.86), (.0, 4.15)], d, 8); kugel((0, 0, 4.2), .11, gold())
def korb():
    f = stoff('korb', '#C98F55', .8, noise=('#8F5E32', 26)); lathe([(.50, 0), (.60, .12), (.64, .26), (.60, .30), (.54, .24), (.48, .10), (0, .09)], f)
    for z, r in ((.06, .56), (.13, .61), (.20, .64), (.27, .64)): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.035, location=(0, 0, z)); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(f)
    kugel((0, 0, .17), .5, stoff('kissen', '#E88FA4', .9, 0, 0, 0, 0, .6), (1, 1, .28))
def vogelform(M, mat, dick=.045):
    """Eigener Entwurf: aufsteigender Singvogel mit offenen Schwingen, als Relief in der xy-Ebene."""
    g_ = M.to_scale().x
    def feder(x, y, ang, L, B, z, bieg=0.):
        def f(u, v):
            w = B * (.42 + .58 * min(1, v / .55) ** .8) * (1 if v < .72 else sqrt(max(.0004, 1 - ((v - .72) / .28) ** 2))); rille = .012 * max(0, 1 - abs(u) * 9) * min(1, v * 4) * min(1, (1 - v) * 6)
            return (u * w + bieg * v * v * L, v * L, .040 * (1 - u * u) * min(1, (1.02 - v) * 5) ** .5 + .02 * v - rille)
        flaeche(f, lambda u, v: (1, 1, 1), mat, 28, 30, M @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(ang - pi / 2, 4, 'Z'))
    for s in (1, -1):
        A, B_, C_ = Vector((.10, .12, 0)), Vector((.36, .16, 0)), Vector((.50, .56, 0)); w = lambda a: a if s > 0 else pi - a
        for lage, (k, n) in enumerate(((1, 8), (.64, 7), (.36, 6))):
            for i in range(n): q = i / (n - 1); p = bez(A, B_, C_, .62 + .38 * q); feder(s * p.x, p.y, w(radians(-8 + 88 * q)), (.60 + .20 * sin(pi * (q * .8 + .2))) * k, .082 - .010 * q, .02 + .050 * lage + .008 * i, -s * .10)
            for i in range(6): q = i / 5; p = bez(A, B_, C_, .06 + .52 * q); feder(s * p.x, p.y, w(radians(-56 + 44 * q)), (.42 + .17 * q) * k, .076, .0 + .050 * lage + .008 * i, -s * .06)
        rohr([M @ Vector((s * p.x, p.y, .15)) for p in [bez(A, B_, C_, t / 6) for t in range(7)]], .07 * g_, .035 * g_, mat)
    for i in range(7): q = (i - 3) / 3; feder(.02 * q, -.26, radians(-90 + 27 * q), .60 - .07 * abs(q), .058, .02 + .008 * (3 - abs(i - 3)), q * .10)
    V = [(.0, -.36, .05, .09), (.0, -.18, .10, .155), (.0, .02, .13, .20), (.0, .18, .14, .185), (.01, .30, .15, .150), (.02, .40, .16, .148), (.03, .49, .16, .140), (.035, .56, .16, .095), (.035, .592, .16, .045), (.035, .602, .16, .002)]   # Rumpf aus Ringen
    pts, fs = [], []; n = 40; k = 40
    for j in range(k + 1):
        t = j / k * (len(V) - 1); i = min(int(t), len(V) - 2); f = t - i; f = f; P0, P1, P2, P3 = V[max(0, i - 1)], V[i], V[i + 1], V[min(len(V) - 1, i + 2)]; c = [.5 * (2 * b + (c_ - a) * f + (2 * a - 5 * b + 4 * c_ - d) * f * f + (3 * b - a - 3 * c_ + d) * f ** 3) for a, b, c_, d in zip(P0, P1, P2, P3)]
        for m in range(n): an = m * 2 * pi / n; r = c[3]; pts.append((c[0] + r * cos(an), c[1], c[2] + .72 * r * sin(an)))
    for j in range(k):
        for m in range(n): fs.append((j * n + m, j * n + (m + 1) % n, (j + 1) * n + (m + 1) % n, (j + 1) * n + m))
    objekt('rumpf', pts, fs, mat, None, True, M)
    for r in range(6):
        for m in range(-2 + r % 2, 3): 
            x = m * .058 - (.029 if r % 2 else 0) * 1; 
            if abs(x) < .13: feder(x, .16 - r * .075, radians(-90), .115, .042, .255 - .012 * r - 1.6 * x * x)
    rohr([M @ Vector((.13, .465, .17)), M @ Vector((.20, .468, .16)), M @ Vector((.275, .448, .15))], .040 * g_, .005 * g_, mat); kugel(M @ Vector((.092, .488, .252)), .024 * g_, stoff('auge_rot', '#7A1022', .1, 0, 1))
def symbol():
    from blumen import rosenkopf
    g = gold(); w = bpy.context.scene.world.node_tree; bg = w.nodes['Background']; bg.inputs[1].default_value = 1.; tc = w.nodes.new('ShaderNodeTexCoord'); sk = w.nodes.new('ShaderNodeSeparateXYZ'); r = w.nodes.new('ShaderNodeValToRGB'); w.links.new(tc.outputs['Generated'], sk.inputs[0]); ma = w.nodes.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = .5; ma.inputs[2].default_value = .5; w.links.new(sk.outputs[1], ma.inputs[0]); w.links.new(ma.outputs[0], r.inputs[0])
    e = r.color_ramp.elements; e[0].color = (.10, .05, .02, 1); e[1].color = (1, .97, .88, 1); e.new(.45).color = (.42, .22, .07, 1); e.new(.62).color = (1.0, .78, .42, 1); w.links.new(r.outputs[0], bg.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, -.16)); m = stoff('grund', '#17493C', .6); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .05; bpy.context.object.data.materials.append(m); n = m.node_tree.nodes; t = n.new('ShaderNodeTexCoord'); l = n.new('ShaderNodeVectorMath'); l.operation = 'LENGTH'; ra = n.new('ShaderNodeValToRGB'); m.node_tree.links.new(t.outputs['Object'], l.inputs[0]); m.node_tree.links.new(l.outputs['Value'], ra.inputs[0]); ra.color_ramp.elements[0].color = (*lin('#2E9474'), 1); ra.color_ramp.elements[1].color = (*lin('#0E3B31'), 1); ra.color_ramp.elements[1].position = .95; m.node_tree.links.new(ra.outputs[0], n['Principled BSDF'].inputs['Base Color'])
    for R, r_ in ((1.0, .050), (.905, .014)): bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r_, major_segments=160, minor_segments=24, location=(0, 0, 0)); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(g)
    vogelform(Matrix.Translation((0, .10, .04)) @ Matrix.Scale(.80, 4), g); rnd = random.Random(4)
    for s in (1, -1):
        for k, (a, L) in enumerate(((.10, .40), (.50, .34), (-.28, .30))): blatt(Matrix.Translation((s * .10, -.86, .10 - .02 * k)) @ Matrix.Rotation(-s * (pi / 2 - a), 4, 'Z'), L, L * .30, '#2E7A3C', '#6DB857', .25, .12, .05)
    rosenkopf(Matrix.Translation((0, -.86, .06)) @ Matrix.Rotation(.18, 4, 'X') @ Matrix.Scale(.42, 4), rnd, '#3A0008', '#A80016', '#D01028')
def vogelstatue():
    lathe([(.85, 0), (.85, .14), (.62, .2), (.5, .3), (.46, 1.0), (.6, 1.1), (.66, 1.2), (0, 1.2)], stein()); g = gold(); bpy.ops.mesh.primitive_torus_add(major_radius=.95, minor_radius=.05, major_segments=96, location=(0, 0, 2.2), rotation=(pi / 2, 0, 0)); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(g); vogelform(Matrix.Translation((0, -.05, 2.2)) @ Matrix.Rotation(pi / 2, 4, 'X') @ Matrix.Scale(.84, 4), g); 
BAU = {'brunnen': (brunnen, 5.2, 3.8, 1.35), 'laterne': (laterne, 2.0, 2.6, .5), 'bank': (bank, 2.8, 2.0, .6), 'taubenhaus': (taubenhaus, 3.6, 4.4, .75), 'bogen': (bogen, 4.4, 4.2, .75), 'pavillon': (pavillon, 6.6, 6.0, 1.7), 'korb': (korb, 2.0, 1.5, .6), 'baum': (lambda: baum(False, 3), 6, 5.6, 1.1), 'kirschbaum': (lambda: baum(True, 5), 6, 5.6, 1.1), 'vogel': (vogelstatue, 3.6, 4.4, .9)}
def karte(ppu, smp):
    neu(smp); s = bpy.context.scene; W, T = plan.W, plan.T
    # Boden als Bildpunkte-Farben: Rasen, Wege, Beete
    D = np.load(os.path.join(OUT, 'boden.npz')); xs, ys, art, beet, teich, weg, n1, n2 = (D[k] for k in ('xs', 'ys', 'art', 'beet', 'teich', 'weg', 'n1', 'n2')); ny, nx = art.shape; schr = xs[1] - xs[0]; tx, ty, tr = plan.TEICH
    X, Y = np.meshgrid(xs, ys); Z = beet * .55 + (art == 2) * n1 * .02 - teich * .45 - weg * .22 + (art == 0) * n1 * .008
    C = np.empty((ny, nx, 3)); g1, g2 = np.array(lin('#5FA443')), np.array(lin('#8CC858')); q = np.clip(.5 + .28 * n2 + .08 * n1, 0, 1)[..., None]; C[:] = g1 * (1 - q) + g2 * q; C[art == 1] = np.array(lin('#CDB38C')) * (1 + .07 * n1[art == 1][:, None]); C[art == 2] = np.array(lin('#6E472F')) * (1 + .18 * n1[art == 2][:, None]); C[art == 3] = lin('#3E7F78')
    V = np.stack([X, Y, Z], -1).reshape(-1, 3); a = (np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None]).ravel(); F = np.stack([a, a + 1, a + nx + 1, a + nx], 1); me = bpy.data.meshes.new('boden'); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype('f').ravel()); me.loops.add(len(F) * 4); me.loops.foreach_set('vertex_index', F.astype('i').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, len(F) * 4, 4, dtype='i')); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', [True] * len(F))
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[np.clip(C.reshape(-1, 3), 0, 1), np.ones(len(V))].astype('f').ravel()); m = stoff('boden', None, .95); me.materials.append(m); bpy.context.collection.objects.link(bpy.data.objects.new('boden', me))
    def feld(x, y): i = np.clip(((x - xs[0]) / schr).round().astype(int), 0, nx - 1); j = np.clip(((y - ys[0]) / (ys[1] - ys[0])).round().astype(int), 0, ny - 1); return j, i
    # Gras als Haarkurven
    n = 2600000; x = G.uniform(xs[0], xs[-1], n); y = G.uniform(ys[0], ys[-1], n); j, i = feld(x, y); ok = art[j, i] == 0; x, y, j, i = x[ok], y[ok], j[ok], i[ok]; n = len(x); h = G.uniform(.07, .17, n) * (1 + .25 * np.clip(n2[j, i], -1, 1)); d = G.uniform(0, 6.28, n); l = G.uniform(.1, .7, n) * h; z = Z[j, i]
    P = np.stack([np.c_[x, y, z - .01], np.c_[x + np.cos(d) * l * .35, y + np.sin(d) * l * .35, z + h * .6], np.c_[x + np.cos(d) * l, y + np.sin(d) * l, z + h]], 1).astype('f'); hc = bpy.data.hair_curves.new('gras'); hc.add_curves([3] * n); hc.attributes['position'].data.foreach_set('vector', P.ravel()); ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile(np.array([.009, .008, .002], 'f'), n))
    q = np.clip(.5 + .28 * n2[j, i] + G.normal(0, .2, n), 0, 1)[:, None]; c = np.array(lin('#5CA83F')) * (1 - q) + np.array(lin('#A8DB68')) * q; ca = hc.attributes.new('Col', 'FLOAT_COLOR', 'CURVE'); ca.data.foreach_set('color', np.c_[c, np.ones(n)].astype('f').ravel()); gm = bpy.data.materials.new('gras'); gm.use_nodes = True; nn = gm.node_tree.nodes; an = nn.new('ShaderNodeAttribute'); an.attribute_name = 'Col'; b = nn['Principled BSDF']; b.inputs['Roughness'].default_value = .6; b.inputs['Specular IOR Level'].default_value = .2; gm.node_tree.links.new(an.outputs['Color'], b.inputs['Base Color']); hc.materials.append(gm); bpy.context.collection.objects.link(bpy.data.objects.new('gras', hc))
    def streu(k, wo): x = G.uniform(xs[0], xs[-1], k); y = G.uniform(ys[0], ys[-1], k); j, i = feld(x, y); o = art[j, i] == wo; return np.c_[x[o], y[o], Z[j, i][o]]
    # Wiesenblümchen
    for f in ('#FFFFFF', '#FFD9E6', '#FFE27A', '#D9C6FF'):
        p = streu(2600, 0); p = p[n2[feld(p[:, 0], p[:, 1])] > .2]; bl = [(p + [.035 * cos(k * 1.257), .035 * sin(k * 1.257), .15]) for k in range(5)]; q = np.concatenate(bl); o = flocken('bl', q, np.tile([[0, -.2, 1.]], (len(q), 1)), .055, .026, (f,), stoff('wbl', None, .6, 0, 0, .3)); 
    def viele(vorlage, orte, gr, dreh=None, off=0):
        for k, p in enumerate(orte): o = bpy.data.objects.new('i', vorlage.data); bpy.context.collection.objects.link(o); o.location = (p[0], p[1], p[2] + off); g = G.uniform(*gr); o.scale = (g * G.uniform(.8, 1.25), g * G.uniform(.8, 1.25), g * G.uniform(.55, .9)); o.rotation_euler = (0, 0, G.uniform(0, 6.28) if dreh is None else dreh[k])
    def fels(f, sd): 
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1, location=(0, 0, -60)); o = bpy.context.object; r = random.Random(sd)
        for v in o.data.vertices: v.co *= 1 + .10 * sin(v.co.x * 4 + sd) * cos(v.co.y * 3 + sd * 2) + .06 * sin(v.co.z * 6 + sd)
        bpy.ops.object.shade_smooth(); o.data.materials.append(stoff('fels%d' % sd, f, .8, noise=('#BDB0A4', 5))); return o
    F_ = [fels(f, k) for k, f in enumerate(('#E8DED2', '#D8CDC4', '#F2EAE0', '#E3D3CB'))]
    # Steinkanten um Beete und Teich
    kanten = []
    def zug(pts): 
        for a, b in zip(pts, pts[1:]): kanten.append(b)
    def linie(f, L): 
        n = max(2, int(L / .30)); return [f(k / n) for k in range(n + 1)]
    for _, form, w in plan.BEETE:
        if form == 'ring':
            cx, cy, r0, r1, a0, a1 = w; bo = lambda r, u, v: linie(lambda t: (cx + r * cos(u + (v - u) * t), cy + r * sin(u + (v - u) * t), .05), r * abs(v - u)); zug(bo(r1, a0, a1)); zug(bo(r0, a0, a1))
            for a in (a0, a1): zug(linie(lambda t: (cx + (r0 + (r1 - r0) * t) * cos(a), cy + (r0 + (r1 - r0) * t) * sin(a), .05), r1 - r0))
        else:
            cx, cy, b, h = w; e = [(cx - b / 2, cy - h / 2), (cx + b / 2, cy - h / 2), (cx + b / 2, cy + h / 2), (cx - b / 2, cy + h / 2), (cx - b / 2, cy - h / 2)]
            for p, q in zip(e, e[1:]): zug(linie(lambda t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, .05), math.hypot(q[0] - p[0], q[1] - p[1])))
    for k in range(4): viele(F_[k], kanten[k::4], (.13, .18))
    zug_t = [(tx + (tr + .2) * cos(a), ty + (tr + .2) * sin(a), .02) for a in np.arange(0, 6.28, .11)]
    for k in range(4): viele(F_[k], zug_t[k::4], (.24, .36))
    # Wegplatten
    pl = streu(60000, 1); keep = []; zell = {}
    for p in pl:
        k = (int(p[0] / .42), int(p[1] / .42))
        if any((p[0] - o[0]) ** 2 + (p[1] - o[1]) ** 2 < .155 for a in (-1, 0, 1) for b in (-1, 0, 1) for o in zell.get((k[0] + a, k[1] + b), ())): continue
        zell.setdefault(k, []).append(p); keep.append(p)
    P_ = [fels(f, 10 + k) for k, f in enumerate(('#E2CFB2', '#D8BFA6', '#EADBC3', '#D3B8A8'))]
    for k in range(4):
        for p in keep[k::4]: o = bpy.data.objects.new('p', P_[k].data); bpy.context.collection.objects.link(o); o.location = (p[0], p[1], p[2] + .0); o.scale = (G.uniform(.19, .235), G.uniform(.17, .22), .045); o.rotation_euler = (0, 0, G.uniform(0, 6.28))
    # Teich
    w = stoff('teichwasser', '#4FB3BF', .03, 0, 1, noise=('#6CCBD0', .8)); w.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = .25; bpy.ops.mesh.primitive_circle_add(vertices=96, radius=tr + .2, fill_type='NGON', location=(tx, ty, -.10)); bpy.context.object.data.materials.append(w); sm = stoff('seeblatt', '#4E9A4A', .4, 0, .4, noise=('#78BC5C', 6)); from blumen import orchbluete
    for k in range(17):
        a = k * 2.4; r = tr * (.30 + .60 * ((k * 7) % 17) / 17); x, y = tx + r * cos(a), ty + r * sin(a); R = G.uniform(.22, .42); bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=R, depth=.03, location=(x, y, -.075)); bpy.context.object.data.materials.append(sm)
        if k % 3 == 0:
            for lage in range(3):
                for i in range(9): blatt(Matrix.Translation((x, y, -.04)) @ Matrix.Rotation(i * 2 * pi / 9 + lage * .3, 4, 'Z') @ Matrix.Rotation(.35 + lage * .42, 4, 'X'), .30 - lage * .04, .07, '#FF9CC4', '#FFE9F2', .5, -.1, 0, 0, stoff('seerose', None, .4, .1, 0, .3))
            kugel((x, y, .03), .06, stoff('gelbmitte', '#FFC21F', .8))
    def busch(x, y, r, f, z=0, n=2600):
        d = G.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; d[:, 2] = np.abs(d[:, 2]) * 1.0 - .1; flocken('busch', d * r * G.uniform(.86, 1.03, n)[:, None] * [1, 1, .9] + [x, y, z], d + G.normal(0, .4, (n, 3)), .15, .05, ('#3F8A3D', '#58A548', '#74BB55'), LAUB()); kugel((x, y, z), r * .86, stoff('kern', '#24522A', 1), (1, 1, .9))
        if not f: return
        for k in range(26):
            a = k * 2.4; h = 1 - (k + .5) / 26 * .95; q = math.sqrt(1 - h * h); c = np.array([x + r * q * cos(a), y + r * q * sin(a), z + r * .9 * h]); m = 190; e = G.normal(size=(m, 3)); e /= np.linalg.norm(e, axis=1)[:, None]; flocken('dolde', c + e * r * .20, e + G.normal(0, .2, (m, 3)), .072, .034, f, stoff('dolde', None, .55, 0, 0, .3), -.1)
    HF = [('#F7A8C8', '#FFC9DD', '#EE86B4'), ('#9FB4F5', '#C3D0FF', '#8398EA'), ('#D9A9F0', '#EFD0FF', '#C28AE4'), ('#FFFFFF', '#FFF0F6', '#FBE3EA')]
    for k, (x, y) in enumerate(plan.BUESCHE): busch(x, y, G.uniform(.72, 1.0), HF[k % 4])
    for a in (-1, 1):
        for b in (-1, 1): busch(a * (W / 2 - 1.1), b * (T / 2 - 1.3), 1.15, None, .75, 6000)
    # Hecke und Bäume am Rand
    hp, hn = [], []
    n = 30000; u = G.uniform(-1.05, 1.05, n); f = G.integers(0, 3, n); v = G.uniform(-1, 1, n); w_ = G.uniform(0, 1, n); p = np.where((f == 0)[:, None], np.c_[u, v * .5, np.full(n, 1.25)], np.where((f == 1)[:, None], np.c_[u, np.full(n, -.5), w_ * 1.25], np.c_[u, np.full(n, .5), w_ * 1.25])); nn_ = np.where((f == 0)[:, None], [[0, 0, 1.]], np.where((f == 1)[:, None], [[0, -1., 0]], [[0, 1., 0]])); hecke = flocken('hecke', p + G.normal(0, .045, (n, 3)), nn_ + G.normal(0, .5, (n, 3)), .13, .045, ('#3F8A3D', '#58A548', '#2F7336', '#74BB55'), LAUB()); hecke.location = (0, 0, -60); kern = kasten((0, 0, -60), (2.1, .9, 1.15), stoff('kern', '#24522A', 1))
    hx, hy = W / 2 - 1.1, T / 2 - 1.3; orte = [(x, hy, 0) for x in np.arange(-hx, hx + .1, 2)] + [(x, -hy, 0) for x in np.arange(-hx, hx + .1, 2)] + [(s * hx, y, pi / 2) for s in (-1, 1) for y in np.arange(-hy, hy + .1, 2)]
    for x, y, r in orte:
        for vor, dz in ((hecke, 0), (kern, .58)): o = bpy.data.objects.new('h', vor.data); bpy.context.collection.objects.link(o); o.location = (x, y, dz); o.rotation_euler = (0, 0, r)
    kr = []
    for k in range(4):
        vorh = set(bpy.data.objects); baum(k % 2 == 1, 20 + k, 3.6 + .4 * k, .6); kr.append([o for o in bpy.data.objects if o not in vorh])
    ro = [(x, hy + 2.0 + (k % 2) * 1.4) for k, x in enumerate(np.arange(-25, 25.1, 2.2))] + [(s * (hx + 1.6), y) for s in (-1, 1) for y in np.arange(-hy + 2, hy, 2.7)]
    for k, (x, y) in enumerate(ro):
        for v0 in kr[(k * 3 + k // 4) % 4]: o = bpy.data.objects.new('b', v0.data); bpy.context.collection.objects.link(o); g = G.uniform(.85, 1.15); o.matrix_world = Matrix.Translation((x + G.uniform(-.4, .4), y + G.uniform(-.3, .3), 0)) @ Matrix.Rotation(k * 1.7, 4, 'Z') @ Matrix.Scale(g, 4)
    for g in kr:
        for o in g: o.location.z -= 80
    s.render.film_transparent = False; s.render.image_settings.color_mode = 'RGB'; kamera(W, T * sin(radians(PITCH)) + plan.OBEN, (0, plan.OBEN / 2 / sin(radians(PITCH)), 0), ppu); render('karte' if ppu > 60 else 'karte_probe')
if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:]; ppu = int(arg[0]); smp = int(arg[1])
    if arg[2] == 'karte': karte(ppu, smp)
    elif arg[2] == 'symbol':
        neu(smp); symbol(); kamera(2.5, 2.5, (0, -.02, 0), ppu, 90); render('symbol')
    else:
        for n in (arg[2:] if arg[2] != 'alle' else BAU):
            f, b, h, fu = BAU[n]; neu(smp); schattenboden(); f(); kamera(b + 3, h, (0, 0, (h / 2 - fu) / cos(radians(PITCH))), ppu); render('bau_' + n)
