# Garfield, Luisas Kater: orange, sehr rund, immer hungrig. Vorbild ist ein Foto des echten Katers (bernsteinfarbene Augen, rosa Nase, dunkelorange Streifen, helles Kinn).
# Ein bewegliches Modell: Jede Haltung ist ein Satz Zahlen, Übergänge sind echte Zwischenbilder.
# Aufruf: blender -b -P garfield.py -- ppu proben probe|alle|<Teil>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tiere import *
ORANGE, STREIF, CREME = '#F39A3E', '#C9641C', '#FFEBD0'
weich = lambda x: (lambda x: x * x * (3 - 2 * x))(max(0, min(1, x)))
def kopfdreh(yaw, pitch, roll=0): return (Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(-pitch, 4, 'Y') @ Matrix.Rotation(roll, 4, 'X')).to_quaternion()
def kopfblick(vor, hoch):
    x = Vector(vor).normalized(); z = Vector(hoch); z = (z - x * z.dot(x)).normalized(); y = z.cross(x); return Matrix((x, y, z)).transposed().to_quaternion()
N = (1, 1, 1)
# leib: Becken, Rücken, Mitte, Brust, Schulter, Bauch, Schenkel links/rechts als (Punkt, Radius, Streckung). bein: (Hüfte, Pfote, r0, r1), vorn links/rechts, hinten links/rechts.
H = {
 'steh': dict(leib=[((-.42, 0, .55), .30, (1.08, 1.14, 1)), ((-.21, 0, .545), .355, (1.1, 1.16, 1)), ((.02, 0, .535), .39, (1.1, 1.16, 1)), ((.24, 0, .54), .325, (1.05, 1.12, 1)), ((.38, 0, .61), .245, N), ((-.05, 0, .365), .345, (1.6, 1.24, .80)), ((-.40, -.17, .42), .165, N), ((-.40, .17, .42), .165, N)],
   K=(.64, -.04, .92), kopf=kopfdreh(-.60, .28), bein=[((.33, -.17, .36), (.36, -.18, .07), .125, .084), ((.33, .17, .36), (.36, .18, .07), .125, .084), ((-.38, -.18, .36), (-.36, -.20, .07), .135, .086), ((-.38, .18, .36), (-.36, .20, .07), .135, .086)],
   schwanz=((-.62, 0, .58), (-1.06, .0, .62), (-.95, .06, 1.16)), bauch=((-.03, 0, .50), (.10, 0, -1)), achse=(1, 0, .1)),
 'sitz': dict(leib=[((-.16, 0, .27), .42, (1.05, 1.16, .9)), ((-.09, 0, .36), .405, (1.02, 1.15, .95)), ((-.02, 0, .46), .355, (1.02, 1.12, 1)), ((.04, 0, .62), .285, (1, 1.1, 1)), ((.07, 0, .78), .21, (1, 1.08, 1)), ((.13, 0, .30), .345, (1, 1.2, .92)), ((.10, -.32, .15), .17, (1.25, .85, .95)), ((.10, .32, .15), .17, (1.25, .85, .95))],
   K=(.14, -.06, 1.07), kopf=kopfdreh(-.95, .28), bein=[((.20, -.13, .52), (.42, -.13, .075), .10, .080), ((.20, .13, .52), (.42, .13, .075), .10, .080), ((.16, -.32, .13), (.35, -.35, .075), .12, .088), ((.16, .32, .13), (.35, .35, .075), .12, .088)],
   schwanz=((-.50, 0, .14), (-.90, -.66, .11), (-.16, -.74, .13)), bauch=((.0, 0, .42), (1, -.10, -.12)), achse=(.35, 0, 1)),
 'lieg': dict(leib=[((-.36, 0, .27), .33, (1.08, 1.2, .85)), ((-.16, 0, .29), .375, (1.1, 1.22, .82)), ((.06, 0, .28), .37, (1.1, 1.22, .82)), ((.26, 0, .27), .30, (1, 1.18, .88)), ((.37, -.02, .33), .235, N), ((-.04, 0, .15), .33, (1.6, 1.38, .5)), ((-.30, -.30, .17), .175, (1.3, .8, .9)), ((-.30, .30, .17), .175, (1.3, .8, .9))],
   K=(.52, -.10, .56), kopf=kopfdreh(-.78, .22), bein=[((.36, -.20, .13), (.66, -.27, .07), .10, .080), ((.36, .14, .13), (.72, .06, .07), .10, .080), ((-.26, -.34, .12), (-.02, -.44, .07), .11, .084), ((-.26, .34, .12), (-.02, .44, .07), .11, .084)],
   schwanz=((-.60, 0, .15), (-.98, -.62, .11), (-.32, -.72, .12)), bauch=((0, 0, .22), (.35, 0, -1)), achse=(1, 0, .05)),
 'rolle': dict(leib=[((-.32, .04, .25), .345, (1.05, 1.1, .9)), ((-.15, .20, .28), .36, (1.05, 1.05, .9)), ((.10, .22, .28), .355, (1.05, 1.05, .9)), ((.30, .10, .25), .295, (1, 1, .92)), ((.35, -.07, .23), .22, N), ((-.02, .0, .17), .34, (1.3, 1.1, .65)), ((-.30, -.20, .17), .185, (1.2, .9, .95)), ((-.36, .26, .16), .14, N)],
   K=(.22, -.31, .30), kopf=kopfdreh(-1.75, .05, -.22), bein=[((.32, -.20, .12), (.02, -.50, .07), .09, .078), ((.34, -.16, .12), (.17, -.56, .06), .09, .076), ((-.28, -.28, .12), (-.10, -.46, .07), .11, .082), ((-.30, .2, .12), (-.32, .22, .10), .11, .08)],
   schwanz=((-.58, -.04, .13), (-.66, -.68, .10), (.02, -.68, .12)), bauch=((0, 0, .2), (.2, -.6, -1)), achse=(1, 0, .05)),
 'ruecken': dict(leib=[((-.42, 0, .27), .33, (1.05, 1.15, .92)), ((-.20, 0, .32), .37, (1.1, 1.18, .95)), ((.04, 0, .32), .37, (1.1, 1.16, .95)), ((.26, 0, .28), .30, (1, 1.12, .95)), ((.42, -.02, .25), .22, N), ((-.10, 0, .46), .335, (1.45, 1.12, .82)), ((-.44, -.25, .33), .17, N), ((-.44, .25, .33), .17, N)],
   K=(.70, -.06, .29), kopf=kopfblick((-.10, -.70, .72), (.90, -.42, .0)), bein=[((.28, -.21, .40), (.16, -.46, .62), .10, .082), ((.28, .19, .40), (.36, .34, .78), .10, .082), ((-.44, -.24, .38), (-.66, -.42, .62), .12, .090), ((-.44, .24, .38), (-.70, .34, .72), .12, .090)],
   schwanz=((-.68, 0, .16), (-1.02, -.16, .10), (-1.12, -.52, .11)), bauch=((-.05, 0, .36), (.05, -.12, 1)), achse=(1, 0, .05)),
 'streck': dict(leib=[((-.38, 0, .62), .305, (1.05, 1.14, 1)), ((-.20, 0, .55), .35, (1.08, 1.15, .98)), ((.02, 0, .43), .34, (1.1, 1.15, .95)), ((.24, 0, .31), .285, (1.08, 1.12, .92)), ((.38, 0, .28), .215, N), ((-.08, 0, .37), .30, (1.5, 1.2, .78)), ((-.38, -.17, .44), .165, N), ((-.38, .17, .44), .165, N)],
   K=(.55, -.08, .50), kopf=kopfdreh(-.72, .42), bein=[((.34, -.17, .20), (.84, -.21, .07), .11, .084), ((.34, .16, .20), (.90, .17, .07), .11, .084), ((-.36, -.18, .38), (-.36, -.20, .07), .135, .086), ((-.36, .18, .38), (-.36, .20, .07), .135, .086)],
   schwanz=((-.58, 0, .68), (-.98, 0, .82), (-.80, .05, 1.34)), bauch=((-.02, 0, .44), (.3, 0, -1)), achse=(1, 0, -.3)),
 'fress': dict(leib=[((-.20, 0, .28), .41, (1.06, 1.16, .92)), ((-.10, 0, .36), .395, (1.06, 1.15, .95)), ((.03, 0, .42), .35, (1.06, 1.13, 1)), ((.15, 0, .46), .285, (1.05, 1.1, 1)), ((.25, -.02, .50), .215, N), ((.08, 0, .27), .34, (1.1, 1.2, .88)), ((.02, -.33, .16), .175, (1.25, .85, .95)), ((.02, .33, .16), .175, (1.25, .85, .95))],
   K=(.46, -.13, .47), kopf=kopfdreh(-.80, -.12), bein=[((.24, -.16, .36), (.36, -.23, .075), .10, .080), ((.24, .15, .36), (.42, .17, .075), .10, .080), ((.08, -.34, .13), (.26, -.38, .075), .12, .088), ((.08, .34, .13), (.26, .38, .075), .12, .088)],
   schwanz=((-.54, 0, .16), (-.98, -.60, .11), (-.30, -.76, .13)), bauch=((.0, 0, .36), (.8, -.1, -.6)), achse=(.8, 0, .6)),
}
def mi(a, b, t):
    if isinstance(a, dict): return {k: mi(a[k], b[k], t) for k in a}
    if hasattr(a, 'slerp') and len(a) == 4: return a.slerp(b, t)
    if isinstance(a, (list, tuple)): return type(a)(mi(x, y, t) for x, y in zip(a, b))
    return a + (b - a) * t
def leib_bauen(teile, res=.024):
    mb = bpy.data.metaballs.new('mb'); mb.resolution = res; mb.render_resolution = res; mb.threshold = .35; o = bpy.data.objects.new('mb', mb); bpy.context.collection.objects.link(o)
    for p, r, sk, *d in teile:
        e = mb.elements.new(type='ELLIPSOID'); e.co = p; e.radius = r * 1.62; e.size_x, e.size_y, e.size_z = sk; e.stiffness = 2
        if d: e.rotation = d[0]
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); n = bpy.data.objects.new('koerper', me); bpy.context.collection.objects.link(n)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); m = n.modifiers.new('s', 'SMOOTH'); m.iterations = 4; m.factor = .5; return n
def gesicht_g(o, K, E, auf, mund, zunge, ohren):
    bvh = huelle(o); S = lambda x, y, z: treffer(bvh, K, E @ Vector((x, y, z))); vor = E @ Vector((1, 0, 0)); hoch = E @ Vector((0, 0, 1))
    fell = stoff('g_ohr', '#D9701F', .9, 0, 0, 0, 0, .5); innen = stoff('g_innen', '#F2A79B', .6); dunkel = stoff('g_dunkel', '#5E3014', .5); lidst = stoff('g_lid', '#E88F38', .9, 0, 0, 0, 0, .4)
    for s, zuck in ((1, ohren[0]), (-1, ohren[1])):
        p = S(.16, s * .70, 1); B = Matrix.Translation(p - (p - K).normalized() * .05) @ E.to_matrix().to_4x4() @ Matrix.Rotation(.26, 4, 'Y') @ Matrix.Rotation(-s * (.36 + zuck), 4, 'X') @ Matrix.Rotation(zuck * .8, 4, 'Y')
        for (mat, g, dx) in ((fell, 1, 0), (innen, .66, .034)):
            def f(u, v): an = u * pi; r = .138 * (1 - v ** 2.0) * g; return (cos(an) * r * .42 + dx * (1 - .5 * v), sin(an) * r, v * .20 * g + .01)
            flaeche(f, lambda u, v: (1, 1, 1), mat, 20, 14, B)
        d = (E @ Vector((1, s * .50, .05))).normalized(); p = S(1, s * .50, .05); q = Matrix((d, hoch.cross(d).normalized(), d.cross(hoch.cross(d)).normalized())).transposed().to_quaternion()
        if auf < .10: rohr([S(1, s * .80, .04) + d * .040, S(1, s * .52, -.10) + d * .042, S(1, s * .26, .0) + d * .040], .013, .013, dunkel)
        else:
            def linse(vers, r, mat, sk): k = kugel(p + d * vers, r, mat, sk); k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = q; return k
            linse(.000, .0985, dunkel, (.40, 1.02, 1.08)); linse(.010, .0945, stoff('g_auge', '#E3A02F', .1, 0, 1), (.40, 1.02, 1.08)); linse(.022, .078, stoff('g_iris', '#B9741A', .12, 0, 1), (.40, 1.0, 1.06)); linse(.033, .062, stoff('g_pup', '#150B06', .06, 0, 1), (.38, .90, 1.10))
            g = stoff('g_licht', '#FFFFFF', .2); e = g.node_tree.nodes['Principled BSDF']; e.inputs['Emission Strength'].default_value = 1; e.inputs['Emission Color'].default_value = (1, 1, 1, 1)
            kugel(p + d * .057 + q @ Vector((0, -.022, .024)), .021, g, seg=16); kugel(p + d * .054 + q @ Vector((0, .022, -.028)), .010, g, seg=12)
            # Lid: Schale über dem Auge, die von oben herunterkommt
            th = radians(-46 + 118 * auf); M = Matrix.Translation(p + d * .006) @ q.to_matrix().to_4x4()
            def lid(u, v): t = radians(118) + (th - radians(118)) * v; ph = u * pi / 2; return (cos(t) * cos(ph) * .047 + .007, sin(ph) * .104, sin(t) * cos(ph) * .110)
            flaeche(lid, lambda u, v: (1, 1, 1), lidst, 20, 16, M); rohr([M @ Vector(lid(u / 6, 1)) for u in range(-6, 7)], .005, .005, dunkel)
        for k in range(3): c = S(1, s * .40, -.36 - .07 * k); a = E @ Vector((.10, s * (.33 - .02 * k), .05 - .055 * k)); rohr([c, c + a * .55 + hoch * .012, c + a], .0042, .0014, stoff('g_schnurr', '#FFFFFF', .4))
        m = S(1, 0, -.36) + vor * .034; 
        if mund < .15: rohr([m, S(1, s * .08, -.50) + vor * .038, S(1, s * .25, -.42) + vor * .034], .0085, .0055, dunkel)
    n = kugel(S(1, 0, -.24) + vor * .030, .043, stoff('g_nase', '#EE8E8A', .3, .1, .4), (.6, 1.2, .8)); n.rotation_mode = 'QUATERNION'; n.rotation_quaternion = E
    if mund >= .15:
        p = S(1, 0, -.46 - .10 * mund); k = kugel(p + vor * .014, .085, stoff('g_mund', '#6B1F22', .5), (.45, .80, .35 + .95 * mund)); k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = E
        k = kugel(p + vor * .034 - hoch * .040 * mund, .055, stoff('g_zunge', '#F0828A', .35, .1, .3), (.5, .85, .35 + .5 * mund)); k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = E
    if zunge > 0:
        k = kugel(S(1, 0, -.42 + .20 * zunge) + vor * .050, .050, stoff('g_zunge', '#F0828A', .35, .1, .3), (.45, .82, .6 + .75 * zunge)); k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = E
def garfield(h, auf=.62, mund=0, zunge=0, ohren=(0, 0)):
    K, E = Vector(h['K']), h['kopf']; T = [tuple(t) for t in h['leib']]; T += kette(h['leib'][4][0], tuple(Vector(h['leib'][4][0]) * .35 + K * .65), .19, .17, 3)
    pf = []
    for i, (a, f, r0, r1) in enumerate(h['bein']): a, f = Vector(a), Vector(f); vor = Vector((.036, 0, -.004)) if f.z < .3 else (f - a).normalized() * .02; T += kette(a, f, r0, r1, 5); pf.append(f + vor); T.append((tuple(pf[-1]), r1 * 1.02, (1.25, 1.04, .8) if f.z < .3 else N))
    S = kette(h['schwanz'][0], h['schwanz'][2], .082, .094, 16, Vector(h['schwanz'][1])); q = E
    T.append((tuple(K), .285, (1, 1.2, .95), q)); T += [(tuple(K + E @ Vector((.135, s * .09, -.125))), .122, (1, 1.05, .86), q) for s in (1, -1)] + [(tuple(K + E @ Vector((.02, s * .205, -.085))), .150, (1, 1, .9), q) for s in (1, -1)]
    o = leib_bauen(T + S); Ei = E.inverted(); bc, bv = Vector(h['bauch'][0]), Vector(h['bauch'][1]).normalized(); ax = Vector(h['achse']).normalized()
    def farbe(p):
        q = Ei @ (p - K); kopf = q.length < .44 and q.x > -.30 and q.z > -.30; c = lin(ORANGE); d = p - bc; b = d.normalized().dot(bv) if d.length > 0 else 0
        if kopf:
            seite = abs(q.y); s = max(weich((cos(q.y * 46) - .25) * 2.2) * weich((q.z - .12) * 12) * weich((.17 - seite) * 14), weich((cos(q.z * 40 + seite * 9 + .9) - .45) * 2.4) * weich((seite - .20) * 14) * weich((.16 - q.x) * 9 + .3) * .9)
            s = max(s, weich((cos(q.x * 30) - .3) * 2) * weich((-.05 - q.x) * 10) * weich((q.z - .02) * 8)); c = misch(c, STREIF, s * .85)
            c = misch(c, CREME, weich((q.x - .13) * 13) * weich((-.012 - q.z) * 15) * weich((.175 - seite) * 13)); c = misch(c, CREME, weich((.052 - Vector((0, seite - .145, q.z - .135)).length) * 30) * weich(q.x * 9) * .55)
        else:
            s = weich((sin(p.dot(ax) * 25 + sin(p.y * 7) * .7 + sin((p - ax * p.dot(ax)).length * 6) * .4) - .30 + .22 * sin(p.dot(ax) * 9 + p.y * 5)) * 2.2); c = misch(c, STREIF, s * weich((.34 - b) * 2.4) * .82); c = misch(c, CREME, weich((b - .62) * 6) * .95)
        for f in pf: c = misch(c, CREME, weich((.115 - (p - f).length) * 16) * .9)
        i = min(range(len(S)), key=lambda j: (p - Vector(S[j][0])).length); d = (p - Vector(S[i][0])).length
        if i > 1 and d < S[i][1] * 1.9 and not kopf: v = i / (len(S) - 1); c = misch(ORANGE, STREIF, max(weich((sin(v * 30) - .05) * 3), weich((v - .86) * 12)) * .9)
        return c
    me = o.data; at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices): at.data[i].color = (*farbe(v.co), 1)
    me.materials.clear(); me.materials.append(stoff('fell_g', None, .85, .05, 0, 0, 0, .3)); haare(o, .046, 260000); gesicht_g(o, K, E, auf, mund, zunge, ohren)
kop = lambda h: {k: (v.copy() if hasattr(v, 'slerp') else [list(x) for x in v] if isinstance(v, list) else v) for k, v in h.items()}
def neig(h, yaw=0, pitch=0, roll=0, dz=0, dx=0): h['kopf'] = h['kopf'] @ kopfdreh(yaw, pitch, roll); K = h['K']; h['K'] = (K[0] + dx, K[1], K[2] + dz); return h
def atmen(h, a, wo=(2, 3, 5)):
    for i in wo: p, r, sk = h['leib'][i]; h['leib'][i] = [p, r * (1 + a), sk]
    return h
def schw(h, dy=0, dz=0, dx=0): a, c, b = h['schwanz']; h['schwanz'] = (a, (c[0], c[1] + dy * .3, c[2]), (b[0] + dx, b[1] + dy, b[2] + dz)); return h
def geh(t):
    ph = t * 2 * pi; h = kop(H['steh']); hub = .018 * sin(ph * 2); w = .042 * sin(ph)
    for i, f in enumerate((1, 1, 1, .8, .5, 2.3, 1, 1)): p, r, sk = h['leib'][i]; h['leib'][i] = [(p[0], p[1] + w * f, p[2] + hub - (.014 * cos(ph * 2) if i == 5 else 0)), r, sk]
    for i, off in enumerate((0, .5, .75, .25)):
        a, f, r0, r1 = h['bein'][i]; c = (t + off) % 1; h['bein'][i] = [(a[0], a[1], a[2] + hub), (f[0] + .135 * cos(c * 2 * pi), f[1], f[2] + max(0, -sin(c * 2 * pi)) * .085), r0, r1]
    K = h['K']; h['K'] = (K[0], K[1] + w * .4, K[2] + hub * .6); h = schw(h, .13 * sin(ph), 0, .04 * sin(ph)); return dict(h=neig(h, .05 * sin(ph), 0, .05 * sin(ph)), auf=.84)
def sitz(t, auf=.82):
    ph = t * 2 * pi; h = atmen(kop(H['sitz']), .012 * sin(ph)); return dict(h=neig(schw(h, .03 * sin(ph), .13 * max(0, sin(ph)), .05 * cos(ph)), .07 * sin(ph), 0, .04 * sin(ph), .006 * sin(ph)), auf=auf, ohren=(0, .32 if t == .5 else 0))
hoch = lambda z=0, a=1, m=0: dict(h=neig(kop(H['sitz']), .10, .34, 0, .015, -.01), auf=a, zunge=z, mund=m)
S_, L_, R_, U_ = H['sitz'], H['lieg'], H['rolle'], H['ruecken']
def rueck(t): ph = t * 2 * pi; h = atmen(kop(U_), .018 * sin(ph)); h['bein'] = [[a, (f[0] + .035 * sin(ph + i * 2), f[1], f[2] + .03 * cos(ph + i * 2)), r0, r1] for i, (a, f, r0, r1) in enumerate(h['bein'])]; return dict(h=neig(schw(h, .10 * sin(ph)), 0, 0, .07 * sin(ph)), auf=.0 if t < .9 else .5)
fress = lambda k: dict(h=neig(kop(H['fress']), 0, (.10, .20, .24)[k], (0, .05, -.05)[k], (-.03, .0, .015)[k]), auf=(.0, .8, .0)[k], mund=(.45, .0, .22)[k])
gaehn = lambda k: dict(h=neig(kop(S_), 0, (.12, .30, .16)[k], .04, (.0, .02, .01)[k]), auf=(.30, .0, .0)[k], mund=(.45, 1, .55)[k], ohren=((-.1, -.1), (-.25, -.25), (-.12, -.12))[k])
streck = lambda k: dict(h=mi(H['steh'], H['streck'], (.5, 1)[k]) if k < 2 else neig(kop(H['streck']), 0, .12), auf=(.4, .0, .0)[k], mund=(0, 0, .6)[k])
# Teile: je ein Bogen, der einzeln geladen und wieder freigegeben wird. Reihenfolge = Bildnummer.
TEILE = {
 'geh': [lambda i=i: geh(i / 12) for i in range(12)],
 'sitz': [lambda i=i: sitz(i / 6) for i in range(6)] + [lambda: sitz(0, .0)] + [lambda t=t: dict(h=mi(H['steh'], S_, t), auf=.82) for t in (.25, .5, .75)],
 'tun': [lambda: hoch(), lambda: hoch(0, .9, .3), lambda: hoch(.6, .7), lambda: hoch(1, .75)] + [lambda k=k: gaehn(k) for k in range(3)] + [lambda k=k: fress(k) for k in range(3)] + [lambda k=k: streck(k) for k in range(3)],
 'lieg': [lambda t=t: dict(h=mi(S_, L_, t), auf=.75) for t in (.33, .66)] + [lambda: dict(h=kop(L_), auf=.72), lambda: dict(h=schw(atmen(kop(L_), .02), 0, .10), auf=.0)] + [lambda t=t: dict(h=mi(L_, R_, t), auf=.0) for t in (.35, .7)] + [lambda: dict(h=kop(R_), auf=0), lambda: dict(h=atmen(kop(R_), .025, (1, 2, 5)), auf=0)] + [lambda t=t: dict(h=mi(L_, U_, t), auf=.7) for t in (.25, .5, .75)] + [lambda i=i: rueck(i / 4) for i in range(4)],
}
B_, H_, TIEF = 3.0, 2.6, .72
def eins(name, k, ppu, smp): bild(name, lambda: garfield(**k), B_, H_, ppu, smp, True, TIEF)
if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:]; ppu, smp, wahl = int(arg[0]), int(arg[1]), arg[2]
    if wahl == 'probe':
        for n, k in (('geh', geh(.1)), ('sitz', sitz(0)), ('hoch', hoch()), ('leck', hoch(1, .75)), ('gaehn', gaehn(1)), ('fress', fress(0)), ('streck', streck(1)), ('lieg', dict(h=kop(L_), auf=.72)), ('rolle', dict(h=kop(R_), auf=0)), ('ruecken', rueck(.25)), ('zw1', dict(h=mi(H['steh'], S_, .5), auf=.6)), ('zw2', dict(h=mi(L_, U_, .5), auf=.3))):
            if len(arg) < 4 or n in arg[3].split(','): eins('probe_g_' + n, k, ppu, smp)
    else:
        for t, l in TEILE.items():
            if wahl in ('alle', t):
                for i, f in enumerate(l): eins(f'garfield_{t}{i:02d}', f(), ppu, smp)
