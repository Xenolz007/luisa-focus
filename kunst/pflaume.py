# Pflaume, die Mondkatze: rundlich, pflaumenfarben, Mond auf der Stirn, Knickohr, Ringelschwanz, mintgrüner Schal. Vorlage: pflaume.html, hier etwas dicker.
# Aufruf: blender -b -P pflaume.py -- ppu proben probe|alle
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tiere import *
PFLAUME, NACHT, CREME, MINT = '#8E5BAE', '#4A2C66', '#FBE0BE', '#2FB08C'
def weich(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)
def gesicht_p(o, K, dreh, zu):
    bvh = huelle(o); D = Matrix.Rotation(dreh, 4, 'Z'); E = D @ Matrix.Rotation(-.30, 4, 'Y'); S = lambda x, y, z: treffer(bvh, K, E @ Vector((x, y, z))); vor = E @ Vector((1, 0, 0))
    fell = stoff('p_ohr', '#6E4490', .9, 0, 0, 0, 0, .5); innen = stoff('p_innen', '#E08AA0', .6)
    for s in (1, -1):
        p = treffer(bvh, K, D @ Vector((-.10, s * .74, 1))); B = Matrix.Translation(p - (p - K).normalized() * .05) @ D @ Matrix.Rotation(-s * .34, 4, 'X') @ Matrix.Rotation(-.05, 4, 'Y')
        for (mat, g, dx) in ((fell, 1, 0), (innen, .68, .032)):
            if s > 0 and g < 1: continue
            def f(u, v):
                an = u * pi; r = .145 * (1 - v ** 1.8) * g; k = max(0, v - .50) if s > 0 else 0   # Knickohr: die Spitze klappt nach vorn
                return (cos(an) * r * (.12 if s > 0 else .40) + dx * (1 - .5 * v) + k * .42, sin(an) * r, (v - k) * .25 * g + .01 - k * .20)
            flaeche(f, lambda u, v: (1, 1, 1), mat, 20, 16, B)
        d = (E @ Vector((1, s * .54, .08))).normalized(); p = treffer(bvh, K, d); q = d.to_track_quat('X', 'Z')
        if zu: rohr([S(1, s * .78, .05) + d * .040, S(1, s * .54, -.06) + d * .040, S(1, s * .32, .04) + d * .040], .011, .011, stoff('p_lid', '#22122F', .5))
        else:
            for vers, r, mat, sk in ((.002, .094, stoff('p_rand', '#22122F', .5), (.42, 1, 1.06)), (.012, .085, stoff('p_weiss', '#FFFBF2', .15, 0, 1), (.42, 1, 1.06)), (.024, .070, stoff('p_iris', '#F2A62B', .1, 0, 1), (.42, 1, 1.06)), (.042, .046, stoff('p_pup', '#100818', .06, 0, 1), (.36, .52, 1.12))):
                k = kugel(p + d * vers, r, mat, sk); k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = q
            g = stoff('p_licht', '#FFFFFF', .2); e = g.node_tree.nodes['Principled BSDF']; e.inputs['Emission Strength'].default_value = 1; e.inputs['Emission Color'].default_value = (1, 1, 1, 1); kugel(p + d * .058 + Vector((-.014, -.012, .030)), .015, g, seg=16)
        for k in range(2): c = S(1, s * .42, -.40 - .08 * k); a = E @ Vector((.10, s * .30, .03 - .06 * k)); rohr([c, c + a * .55 + Vector((0, 0, .012)), c + a], .0042, .0016, stoff('p_schnurr', '#FFF6E8', .4))
        m = S(1, 0, -.38) + vor * .034; rohr([m, S(1, s * .08, -.52) + vor * .038, S(1, s * .22, -.48) + vor * .034], .0075, .005, stoff('p_lid', '#22122F', .5))
    n = kugel(S(1, 0, -.26) + vor * .028, .040, stoff('p_nase', '#EC7F95', .3, .1, .4), (.6, 1.2, .8)); n.rotation_euler = (0, 0, dreh)
    # Mond auf der Stirn: Sichel aus zwei Bögen, knapp über dem Fell
    def mond(u, v):
        a = .55 + v * (2 * pi - 1.1); y, z = .200 * cos(a), .200 * sin(a); yi, zi = .078 + .152 * cos(a), .045 + .152 * sin(a); t = (u + 1) / 2 * sin(pi * v) ** .5; d = E @ Vector((1, y + (yi - y) * t * .92, .56 + z + (zi - z) * t * .92)); return tuple(treffer(bvh, K, d) + d.normalized() * .040)
    flaeche(mond, lambda u, v: lin('#FFEBC4'), stoff('p_mond', None, .5), 6, 40)
def schal(mitte, achse_, R, haenge):
    M = achse(mitte, achse_); mat = stoff('p_schal', None, .85, 0, 0, 0, 0, .4); streif = lambda q: misch(MINT, '#FFF3DC', weich((sin(q) - .45) * 5))
    flaeche(lambda u, v: ((R + .062 * cos(u * pi)) * cos(v * 2 * pi), (R + .062 * cos(u * pi)) * sin(v * 2 * pi), .078 * sin(u * pi)), lambda u, v: streif(v * 2 * pi * 11), mat, 16, 90, M)
    a, b = Vector(haenge[0]), Vector(haenge[1]); quer = Vector(haenge[2]).normalized(); n = (b - a).cross(quer).normalized()
    flaeche(lambda u, v: tuple(a + (b - a) * v + quer * .085 * max(-1, min(1, sin(u * pi) * 1.4)) + n * .026 * cos(u * pi)), lambda u, v: streif(v * 17), mat, 24, 40)
def pflaume(pose='geh', t=0):
    ph = t * 2 * pi; zu = False
    if pose == 'geh':
        hub = .016 * sin(ph * 2); w = .03 * sin(ph); K = Vector((.62, -.03 + w * .5, .90 + hub * .6))
        T = [((x, w * (1 - abs(x)), z + hub), r, (1.12, 1.14, 1)) for x, r, z in ((-.40, .28, .54), (-.22, .335, .53), (0, .35, .52), (.20, .315, .53), (.36, .24, .59))] + [((-.03, w * 1.8, .37 + hub), .27, (1.65, 1.18, .74))] + kette((.36, 0, .62 + hub), (.57, 0, .76 + hub), .19, .17, 4)
        pf = []
        for (x, y, off) in ((.34, -.17, 0), (.34, .17, .5), (-.38, -.18, .75), (-.38, .18, .25)):
            c = (t + off) % 1; dx = .14 * cos(c * 2 * pi); z = max(0, -sin(c * 2 * pi)) * .09; fuss = Vector((x + dx, y, .062 + z)); T += kette((x, y, .36 + hub), fuss, .125, .080, 5); pf.append(Vector((fuss.x + .035, y, fuss.z - .004))); T.append((tuple(pf[-1]), .080, (1.25, 1, .75)))
        S = kette((-.60, 0, .58 + hub), (-.92 + .03 * sin(ph), .10 * sin(ph), 1.18), .075, .082, 14, Vector((-1.04, .05 * sin(ph), .58))); dreh = -.58 + .06 * sin(ph)
        sch = ((.44, w * .3, .70 + hub), (.80, 0, .60), .315, ((.52, -.33, .62 + hub), (.49 + .02 * sin(ph), -.40, .33 + hub), (1, 0, .05)))
    elif pose == 'sitz':
        at = .008 * sin(ph); K = Vector((.13, -.06, 1.04 + at)); T = [((-.12, 0, .28), .39, (1.05, 1.13, .88)), ((-.02, 0, .37), .365 + at, (1.02, 1.1, .94)), ((.02, 0, .58), .27 + at, (1, 1.08, 1)), ((.06, 0, .76), .20, (1, 1.08, 1)), ((.12, 0, .31), .30, (1, 1.16, .92))]; pf = []
        for y in (-.12, .12): T += kette((.20, y, .52), (.38, y, .09), .10, .074, 7); pf.append(Vector((.43, y, .075)))
        for y in (-.30, .30): T.append(((.12, y, .14), .15, (1.25, .85, .95))); pf.append(Vector((.32, y * 1.08, .075)))
        T += [(tuple(p), .088, (1.25, 1, .82)) for p in pf]; S = kette((-.48, 0, .13), (-.16, -.70, .12 + .05 * max(0, sin(ph))), .080, .084, 16, Vector((-.86, -.64, .10))); dreh = -.95 + .08 * sin(ph); zu = t > .8
        sch = ((.07, -.02, .845 + at), (.12, -.04, 1), .275, ((.12, -.31, .81), (.20 + .012 * sin(ph), -.43, .47), (.9, .35, 0)))
    else:
        at = .014 * sin(ph); K = Vector((.42, -.14, .29)); T = [((-.22, 0, .24 + at), .32 + at, (1.2, 1.2, .82)), ((.04, 0, .25 + at), .33 + at, (1.12, 1.2, .82)), ((.24, 0, .20), .22, (1, 1.2, .85))]; pf = [Vector((.64, -.36, .06)), Vector((.62, .16, .06))]
        T += kette((.28, -.30, .10), pf[0], .085, .072, 5) + kette((.28, .20, .10), pf[1], .085, .072, 5); S = kette((-.52, 0, .12), (-.10, -.60, .11), .078, .084, 16, Vector((-.88, -.56, .10))); dreh = -.80; zu = True
        sch = ((.20, -.04, .22), (.85, -.30, .30), .385, ((.20, -.41, .20), (.10, -.66, .045), (.9, -.2, .05)))
    R = Matrix.Rotation(dreh, 4, 'Z'); T.append((tuple(K), .275, (1, 1.2, .94))); T += [(tuple(K + R @ Vector((.17, s * .09, -.095))), .122, (1, 1.05, .85)) for s in (1, -1)] + [(tuple(K + R @ Vector((.03, s * .19, -.08))), .14, (1, 1, .9)) for s in (1, -1)]
    o = koerper(T + S, .025)
    def farbe(p):
        q = R.inverted() @ (p - K); kopf = q.length < .43 and p.z > K.z - .27; flecken = weich((sin(p.x * 11 + 1.3) * sin(p.y * 12 + .6) * sin(p.z * 10 + .4) - .28) * 5); c = misch(PFLAUME, NACHT, 0 if kopf else flecken * .6)
        if kopf:
            c = misch(c, CREME, weich((q.x - .14) * 14) * weich((-.005 - q.z) * 16) * weich((.17 - abs(q.y)) * 13)); wange = Vector((q.x * .2, abs(q.y) - .235, q.z + .055)).length; c = misch(c, '#D9688A', weich((.085 - wange) * 14) * weich(q.x * 9) * .6)
        elif pose == 'sitz': c = misch(c, CREME, weich((1.05 - sqrt(((p.y) / .27) ** 2 + ((p.z - .44) / .36) ** 2)) * 6) * weich((p.x - .10) * 8))
        elif pose == 'geh': c = misch(c, CREME, weich((.31 - p.z) * 10) * weich((.25 - abs(p.y)) * 9) * weich((p.x + .5) * 5))
        for f in pf: c = misch(c, NACHT, weich((.165 - (p - f).length) * 16) * .85)
        i = min(range(len(S)), key=lambda j: (p - Vector(S[j][0])).length); d = (p - Vector(S[i][0])).length
        if i > 2 and d < S[i][1] * 1.9: v = i / (len(S) - 1); c = misch(PFLAUME, NACHT, weich((sin(v * 23) - .1) * 4) * .85); c = misch(c, CREME, weich((v - .80) * 14))
        return c
    me = o.data; at_ = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices): at_.data[i].color = (*farbe(v.co), 1)
    me.materials.clear(); me.materials.append(stoff('fell_p', None, .85, .05, 0, 0, 0, .3)); haare(o, .040); gesicht_p(o, K, dreh, zu); schal(*sch)
POSEN, TIEF = {'geh': (12, 2.7, 2.4), 'sitz': (6, 2.3, 2.4), 'schlaf': (2, 2.3, 1.8)}, .62
if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:]; ppu, smp, wahl = int(arg[0]), int(arg[1]), arg[2]
    for p, (n, b, h) in POSEN.items():
        if wahl == 'probe': bild('probe_pflaume_' + p, lambda: pflaume(p, .15), b, h, ppu, smp, True, TIEF)
        else:
            for i in range(n): bild(f'pflaume_{p}{i:02d}', lambda: pflaume(p, .25 + i / 2 if p == 'schlaf' else i / n), b, h, ppu, smp, True, TIEF)
