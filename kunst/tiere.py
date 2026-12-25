import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from basis import *
# Körper aus Metabällen, je Bild neu gestellt. Blickrichtung +X, Boden z=0.
def koerper(teile, res=.028):
    """teile: Liste (Punkt, Radius, Skalierung). Ergibt eine glatte Oberfläche."""
    mb = bpy.data.metaballs.new('mb'); mb.resolution = res; mb.render_resolution = res; mb.threshold = .35; o = bpy.data.objects.new('mb', mb); bpy.context.collection.objects.link(o)
    for p, r, sk in teile:
        e = mb.elements.new(type='ELLIPSOID'); e.co = p; e.radius = r * 1.62; e.size_x, e.size_y, e.size_z = sk; e.stiffness = 2
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); n = bpy.data.objects.new('koerper', me); bpy.context.collection.objects.link(n)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); m = n.modifiers.new('s', 'SMOOTH'); m.iterations = 4; m.factor = .5; return n
def kette(a, b, r0, r1, n=7, c=None):
    c = c or (Vector(a) + Vector(b)) / 2; return [(tuple(bez(a, c, b, i / n)), r0 + (r1 - r0) * i / n, (1, 1, 1)) for i in range(n + 1)]
KATZEN = {'rot': ('#F29A45', '#C9641A', '#FFF1DC', '#7FB04A'), 'grau': ('#9AA3B2', '#646D7E', '#F6F7FA', '#E8B23A'), 'schwarz': ('#2C2A33', '#17161C', '#FFFFFF', '#8FC457')}
def fellfarbe(o, art, kopf, dreh, laenge=.05, streifen=True):
    a, b, w, _ = KATZEN[art]; me = o.data; at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); K = Vector(kopf)
    for i, v in enumerate(me.vertices):
        p = v.co; q = p - K; s = 0
        if streifen and art != 'schwarz':
            s = max(0, sin(p.x * 21 + sin(p.z * 9) * .9)) ** 3 * min(1, max(0, (p.z - .32) * 4))
            if q.length < .38: s = max(0, cos((q.y * cos(dreh) - q.x * sin(dreh)) * 38)) ** 2 * min(1, max(0, (q.z - .08) * 14))
        c = misch(a, b, s * .8); weiss = 0
        if p.z < (.13 if K.z > .5 else .05) and (K.z > .9 and p.x > .02 and p.y > -.27 or K.z < .9): weiss = 1
        qv = q @ Vector((cos(dreh), sin(dreh), 0)); q = q - Vector((0, 0, max(0, qv) * .36))
        if q.length < .42 and qv > .05: weiss = max(weiss, min(1, max(0, (-.01 - q.z) * 14)) * min(1, (qv - .05) * 10), max(0, 1 - abs(q.x * -sin(dreh) + q.y * cos(dreh)) * 26) * min(1, max(0, (.12 - q.z) * 12)))
        if K.x - .30 < p.x < K.x + .10 and p.z < K.z - .16 and p.z > .2 and abs(p.y) < .15: weiss = max(weiss, min(1, (K.z - .16 - p.z) * 12) * max(0, 1 - abs(p.y) * 6.5) * min(1, (p.x - K.x + .30) * 9))
        at.data[i].color = (*misch(c, w, weiss), 1)
    m = stoff('fell_' + art, None, .8, .05, 0, 0, 0, .3); me.materials.clear(); me.materials.append(m); haare(o, laenge)
def haare(o, L, n=230000):
    import numpy as np
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.calc_loop_triangles()
    V = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); N = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
    C = np.empty(len(me.vertices) * 4, 'f'); me.color_attributes['Col'].data.foreach_get('color', C); C = C.reshape(-1, 4); T = np.empty(len(me.loop_triangles) * 3, 'i'); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3)
    r = np.random.default_rng(1); A = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1); t = T[r.choice(len(T), n, p=A / A.sum())]; w = r.dirichlet((1, 1, 1), n).astype('f')
    P = (V[t] * w[:, :, None]).sum(1); NN = (N[t] * w[:, :, None]).sum(1); CC = (C[t] * w[:, :, None]).sum(1); k = np.array([-.9, 0, -.45]) + r.normal(0, .28, (n, 3)); k -= NN * (k * NN).sum(1)[:, None]; l = L * r.uniform(.6, 1.1, n)[:, None] * (np.clip(P[:, 2:3] * 6, .45, 1))
    pts = np.stack([P - NN * .004, P + (NN * .42 + k * .35) * l * .5, P + (NN * .55 + k * .85) * l], 1).astype('f')
    h = bpy.data.hair_curves.new('fell'); h.add_curves([3] * n); h.attributes['position'].data.foreach_set('vector', pts.ravel())
    ra = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile(np.array([.0026, .0021, .0004], 'f'), n))
    CC[:, :3] *= r.uniform(.86, 1.14, n)[:, None]; ca = h.attributes.new('Col', 'FLOAT_COLOR', 'CURVE'); ca.data.foreach_set('color', np.clip(CC, 0, 1).astype('f').ravel())
    if 'haar' not in bpy.data.materials:
        hm = bpy.data.materials.new('haar'); hm.use_nodes = True; nn = hm.node_tree.nodes; at = nn.new('ShaderNodeAttribute'); at.attribute_name = 'Col'; b = nn['Principled BSDF']; b.inputs['Roughness'].default_value = .7; b.inputs['Specular IOR Level'].default_value = .25; hm.node_tree.links.new(at.outputs['Color'], b.inputs['Base Color'])
    h.materials.append(bpy.data.materials['haar']); bpy.context.collection.objects.link(bpy.data.objects.new('fell', h))
def huelle(o):
    from mathutils.bvhtree import BVHTree
    bpy.context.view_layer.update(); return BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
def treffer(bvh, K, d):
    d = Vector(d).normalized(); h = bvh.ray_cast(Vector(K) + d * .6, -d); return h[0] if h[0] else Vector(K) + d * .2
def gesicht(o, K, art, dreh=0, zu=False, ohr=0):
    a, b, w, auge = KATZEN[art]; bvh = huelle(o); D = Matrix.Rotation(dreh, 4, 'Z'); R = Matrix.Translation(K) @ D; innen = stoff('ohr', '#F6B3BA', .6); fell = stoff('ohrf_' + art, misch(a, b, .25), .9, 0, 0, 0, 0, .5)
    S = lambda x, y, z: treffer(bvh, K, D @ Vector((x, y, z))); E = D @ Matrix.Rotation(-.34, 4, 'Y'); O = S; S = lambda x, y, z: treffer(bvh, K, E @ Vector((x, y, z))); vor = E @ Vector((1, 0, 0))
    for s in (1, -1):
        p = O(-.12, s * .72, 1); B = Matrix.Translation(p - (p - K).normalized() * .045) @ D @ Matrix.Rotation(-s * .32, 4, 'X') @ Matrix.Rotation(-.05 + ohr, 4, 'Y')
        for (mat, g, dx) in ((fell, 1, 0), (innen, .70, .030)):
            def f(u, v): an = u * pi; r = .128 * (1 - v ** 1.9) * g; return (cos(an) * r * .40 + dx * (1 - .5 * v), sin(an) * r, v * .215 * g + .01)
            flaeche(f, lambda u, v: (1, 1, 1), mat, 20, 12, B)
        d = E @ Vector((1, s * .56, .10)); p = treffer(bvh, K, d); dn = d.normalized(); q = dn.to_track_quat('X', 'Z')
        if zu:
            rohr([S(1, s * .80, .06) + dn * .034, S(1, s * .56, -.07) + dn * .034, S(1, s * .34, .05) + dn * .034], .010, .010, stoff('lid', '#33242E', .5))
        else:
            def linse(vers, r, mat, sk=(.42, 1, 1.12)): k = kugel(p + dn * vers, r, mat, sk); k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = q; return k
            linse(.000, .088, stoff('rand', '#2A1C24', .5)); linse(.008, .080, stoff('auge_' + art, auge, .1, 0, 1)); linse(.027, .057, stoff('pup', '#0E0A10', .06, 0, 1), (.36, .88, 1.12))
            g = stoff('licht', '#FFFFFF', .2); e = g.node_tree.nodes['Principled BSDF']; e.inputs['Emission Strength'].default_value = 1; e.inputs['Emission Color'].default_value = (1, 1, 1, 1)
            kugel(p + dn * .047 + Vector((-.012, -.012, .028)), .017, g, seg=16); kugel(p + dn * .047 + Vector((.012, -.008, -.022)), .008, g, seg=12)
        for k in range(3): c = S(1, s * .42, -.42 - .06 * k); aus = E @ Vector((.10, s * (.27 - .02 * k), .02 - .045 * k)); rohr([c, c + aus * .55 + Vector((0, 0, .015)), c + aus], .0032, .001, stoff('schnurr', '#FFFFFF', .4))
        m0 = S(1, 0, -.36) + vor * .030; rohr([m0, S(1, s * .07, -.50) + vor * .034, S(1, s * .22, -.47) + vor * .030], .0065, .0045, stoff('lid', '#33242E', .5))
    n0 = kugel(S(1, 0, -.25) + vor * .022, .036, stoff('nase', '#EC8295', .3, .1, .4), (.6, 1.15, .78)); n0.rotation_euler = (0, 0, dreh)
def katze(art='rot', pose='geh', t=0):
    ph = t * 2 * pi
    if pose in ('geh',):
        hub = .012 * sin(ph * 2); K = Vector((.60, -.02, .80 + hub * .7)); T = [((x, .012 * sin(ph + x * 3), .47 + hub + dz), r, (1.15, .92, 1)) for x, r, dz in ((-.36, .185, .01), (-.2, .19, 0), (-.02, .18, -.012), (.16, .185, 0), (.32, .175, .025))]
        T += kette((.36, 0, .52 + hub), (.55, 0, .68 + hub), .14, .13, 4)
        for (x, y, off, hinten) in ((.32, -.10, 0, 0), (.32, .10, .5, 0), (-.38, -.105, .75, 1), (-.38, .105, .25, 1)):
            c = (t + off) % 1; dx = .20 * cos(c * 2 * pi); z = max(0, -sin(c * 2 * pi)) * .11; fuss = Vector((x + dx, y, .055 + z)); h = Vector((x, y * .95, .42 + hub)); knie = (h + fuss) / 2 + Vector(((-.09 if hinten else .045) + (.05 * z / .11), 0, .02)); T += kette(h, fuss, .115 if hinten else .098, .056, 8, knie); T.append(((fuss.x + .035, y, fuss.z - .008), .058, (1.3, 1, .75)))
        T += kette((-.50, 0, .54 + hub), (-.84 + .03 * sin(ph), .07 * sin(ph), 1.02), .062, .05, 12, Vector((-.92, .03 * sin(ph), .52))); dreh = -.55 + .05 * sin(ph); zu = False
    elif pose == 'sitz':
        K = Vector((.19, -.05, .96)); T = [((-.16, 0, .22), .25, (1.1, 1.05, .95)), ((-.10, 0, .36), .21, (1, .95, 1.1)), ((.0, 0, .50), .175, (1, .95, 1.2)), ((.07, 0, .62), .16, (1, .95, 1.1)), ((.12, 0, .74), .135, (1, 1, 1))]
        for y in (-.085, .085): T += kette((.12, y, .5), (.20, y * 1.05, .06), .09, .056, 8); T.append(((.245, y * 1.05, .045), .058, (1.3, 1, .75))); T += [((-.05, y * 2.1, .15), .15, (1.3, .7, 1)), ((.10, y * 2.3, .045), .058, (1.6, 1, .75))]
        T += kette((-.34, 0, .09), (.12, -.36, .055 + .03 * max(0, sin(ph))), .062, .05, 14, Vector((-.55, -.42, .05))); dreh = -.95 + .10 * sin(ph); zu = t > .8
    else:  # schlaf
        K = Vector((.26, -.24, .24)); at = .012 * sin(ph); T = [((.34 * cos(a) * .82 - .02, .27 * sin(a), .17 + at), .18 + at * .5, (1, 1, .92)) for a in [i * 2 * pi / 11 for i in range(11)]] + [((0, 0, .17), .2, (1, 1, .9))]
        T += [(( .40 * cos(a), -.05 + .40 * sin(a), .06), .062 - .001 * i, (1, 1, 1)) for i, a in enumerate([pi * .75 + j * .19 for j in range(12)])]; dreh = -1.05; zu = True
    R = Matrix.Rotation(dreh, 4, 'Z'); T.append((tuple(K), .245, (1, 1.12, .96))); T += [(tuple(K + R @ Vector((.165, s * .05, -.08))), .10, (1, 1, .8)) for s in (1, -1)]
    o = koerper(T); fellfarbe(o, art, K, dreh, .042); gesicht(o, K, art, dreh, zu)
TAUBEN = {'weiss': ('#F3F1F0', '#D3D9E8', '#FFFFFF', '#DDE2EE'), 'grau': ('#A9B4C6', '#8390A8', '#5B6B8C', '#59647A')}
def taube(art='weiss', pose='flug', t=0):
    a, b, hals, spitze = TAUBEN[art]; ph = t * 2 * pi; fl = pose == 'flug'; neig = Matrix.Rotation(-.12 if fl else -.42, 4, 'Y'); hub = .0
    pick = pose == 'pick'
    if pick: neig = Matrix.Rotation(.18, 4, 'Y')
    Z = Matrix.Translation((0, 0, .62 if fl else .33)) @ neig; P = lambda x, y, z: tuple(Z @ Vector((x, y, z)))
    K = Z @ Vector((.36, 0, .16) if fl else (.27, 0, .30)); 
    if pick: K = Vector((.42, 0, .15))
    T = [(P(-.16, 0, .0), .12, (1.4, 1, .85)), (P(0, 0, 0), .165, (1.4, 1, 1)), (P(.13, 0, .01), .16, (1.1, 1, 1.05))] + kette(P(.17, 0, .05), K, .13, .092, 6) + [(tuple(K), .098, (1.08, 1, 1))]
    o = koerper(T, .02); me = o.data; at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices):
        c = misch(a, b, .5 + .5 * sin(v.co.x * 9)); d = (v.co - K).length
        if art == 'grau': c = misch(c, misch('#3F9C86', '#9560B0', .5 + .5 * sin(v.co.x * 22 + v.co.y * 18)), min(1, max(0, 1 - abs(d - .17) * 9)) * .7); c = misch(c, '#66738F', min(1, max(0, 1.5 - d * 11)))
        at.data[i].color = (*c, 1)
    me.materials.clear(); me.materials.append(stoff('feder_' + art, None, .6, .08, 0, 0, 0, .5))
    fm = stoff('schwinge', None, .55, .05, 0, .3, 0, .3)
    def feder(M, L, B, f1, f2): flaeche(lambda u, v: (u * B * sin(pi * (.12 + .87 * v)) ** .42, v * L, -.05 * v * v * L - .1 * abs(u) * B), lambda u, v: misch(misch(f1, f2, v ** 2), '#FFFFFF', max(0, 1 - abs(u) * 12) * .35), fm, 6, 10, M)
    if fl:
        sch = sin(ph); fal = cos(ph)
        for s in (1, -1):
            wur = Z @ Matrix.Translation((.05, s * .10, .09)); arm = wur @ Matrix.Rotation(s * (.10 + .85 * sch), 4, 'X'); hand = arm @ Matrix.Translation((0, s * .34, 0)) @ Matrix.Rotation(s * (.55 * sch - .45 * fal), 4, 'X')
            for lage, (LL, c1, c2) in enumerate(((1, a, spitze), (.62, a, b))):
                for i in range(8): feder(arm @ Matrix.Translation((.02 - .012 * i * 0, s * (.03 + i * .045), .012 * lage)) @ Matrix.Rotation(pi if s > 0 else pi, 4, 'Z') @ Matrix.Rotation(pi / 2 - pi, 4, 'Z') @ Matrix.Rotation(-s * (.05 + i * .03), 4, 'Z'), .30 * LL, .040, c1, c2)
                for i in range(9): q = i / 8; feder(hand @ Matrix.Translation((.03 - .05 * q, s * (q * .10), .012 * lage)) @ Matrix.Rotation(pi / 2, 4, 'Z') @ Matrix.Rotation(-s * (.15 + q * 1.15), 4, 'Z'), (.31 + .13 * q) * LL, .036, c1, c2)
            wm = stoff('schulter_' + art, a, .6, 0, 0, 0, 0, .4); g = lambda M, *q: M @ Vector(q); rohr([g(arm, .03, -s * .03, 0), g(arm, .06, s * .16, .01), g(arm, .035, s * .33, .005), g(hand, .035, s * .06, 0), g(hand, .0, s * .15, 0)], .050, .012, wm)
    else:
        for s in (1, -1):
            def fl_(u, v):
                x = .19 - .66 * v; hh = .155 * sin(pi * min(1, .10 + .62 * v + .10)) ** .7 * (1 - v ** 3.2) + .012; z = .035 - .05 * v + u * hh; y = .152 * (1 - .52 * v ** 1.6) * sqrt(max(.05, 1 - (u * .62) ** 2)) + .022 * sin(pi * min(1, v * 1.02)); return (x, s * y, z)
            def fc_(u, v):
                q = v * 7 + abs(u) * .55; k = q % 1; c = misch(a, b, .15 + .5 * k); c = misch(c, '#FFFFFF', max(0, 1 - k * 9) * .5)
                if art == 'grau' and (abs(v - .52 - .06 * u) < .035 or abs(v - .70 - .06 * u) < .035): c = lin('#3E4760')
                return misch(c, spitze, max(0, v - .80) * 4)
            flaeche(fl_, fc_, stoff('feder_' + art), 24, 60, Z)
            f = stoff('bein', '#E0707C', .5); x = .02 + s * .015; rohr([(x, s * .06, .20), (x + .01, s * .06, .03)], .014, .012, f)
            for w in (-.5, 0, .5, pi): rohr([(x + .01, s * .06, .016), (x + .01 + .075 * cos(w), s * .06 + .075 * sin(w), .010)], .011, .005, f)
    for i in range(9): q = (i - 4) / 4; feder(Z @ Matrix.Translation((-.24, q * .035, .0 + .004 * (4 - abs(i - 4)))) @ Matrix.Rotation(pi / 2 + q * (.55 if fl else .16), 4, 'Z'), .31, .044, a, spitze)
    KD = Matrix.Rotation(-.30, 4, 'Z') @ Matrix.Rotation(.9 if pick else .05, 4, 'Y'); bvh = huelle(o); q = lambda *p: K + KD @ Vector(p)
    for s in (1, -1):
        d = (KD @ Vector((.55, s * 1, .28))).normalized(); p = treffer(bvh, K, d); kugel(p - d * .008, .029, stoff('ring', '#F2A07C', .5), seg=20); kugel(p + d * .001, .024, stoff('tauge', '#1C0F0E', .08, 0, 1), seg=20); kugel(p + d * .018 + Vector((-.004, -.006, .010)), .007, stoff('licht2', '#FFFFFF', .2), seg=10)
    rohr([q(.070, 0, -.004), q(.135, 0, -.014), q(.180, 0, -.036)], .026, .006, stoff('schnabel', '#F0A08C', .4)); kugel(q(.105, 0, .012), .021, stoff('wachs', '#FFFFFF', .5), (1.1, 1, .7), seg=16)
def schmetterling(farbe=('#7C5CD6', '#F3A6E0')):
    mat = stoff('fluegel', None, .4, 0, .1, .35)
    for L, B, rot in ((.42, .19, .75), (.32, .17, 2.05)):
        def f(u, v): return (u * B * sin(pi * (.06 + .86 * v) ** .8) ** .6, v * L, .02 * sin(u * 3))
        def c(u, v): return misch(misch(misch('#FFF3C9', farbe[1], v * 2), farbe[0], max(0, v * 1.7 - .6)), '#1D1430', max(0, 1 - abs(((u * 3) % 1) - .5) * 10) * .7 if v < .85 else .95)
        flaeche(f, c, mat, 30, 24, Matrix.Rotation(-rot, 4, 'Z'))
FUSS = .42
def bild(name, fn, b, h, ppu, smp, boden=True, fuss=FUSS):
    neu(smp); 
    if boden: schattenboden()
    fn(); a = radians(PITCH); kamera(b + (1.2 if boden else 0), h, (0, 0, (h / 2 - fuss) / cos(a)), ppu); render(name)
if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:]; ppu = int(arg[0]); smp = int(arg[1]); wahl = arg[2]
    if wahl == 'probe':
        bild('k1', lambda: katze('rot', 'geh', .1), 2.5, 2.1, ppu, smp); bild('k2', lambda: katze('grau', 'sitz', 0), 1.9, 2.1, ppu, smp); bild('k3', lambda: katze('schwarz', 'schlaf', 0), 1.9, 1.5, ppu, smp)
        bild('t1', lambda: taube('weiss', 'flug', .2), 2.2, 2.3, ppu, smp, False); bild('t2', lambda: taube('grau', 'steh', 0), 1.3, 1.2, ppu, smp)
    else:
        art, teil = wahl.split('_')
        if art == 'katze': art = teil
        if art in KATZEN:
            for i in range(12): bild(f'katze_{art}_geh{i:02d}', lambda: katze(art, 'geh', i / 12), 2.5, 2.1, ppu, smp)
            for i in range(6): bild(f'katze_{art}_sitz{i:02d}', lambda: katze(art, 'sitz', i / 6), 1.9, 2.1, ppu, smp)
            for i in range(2): bild(f'katze_{art}_schlaf{i:02d}', lambda: katze(art, 'schlaf', .25 + i / 2), 1.9, 1.5, ppu, smp)
        elif art == 'falter':
            for k, f in enumerate((('#7C5CD6', '#F3A6E0'), ('#F08A24', '#FFD65C'), ('#3E8FD8', '#A9E3F5'))): neu(smp); schmetterling(f); kamera(1, 1, (0, .05, 0), ppu, 90); render(f'falter{k}')
        elif art == 'taube':
            for i in range(10): bild(f'taube_{teil}_flug{i:02d}', lambda: taube(teil, 'flug', i / 10), 2.2, 2.3, ppu, smp, False)
            for p in ('steh', 'pick'): bild(f'taube_{teil}_{p}00', lambda: taube(teil, p), 1.3, 1.2, ppu, smp)
