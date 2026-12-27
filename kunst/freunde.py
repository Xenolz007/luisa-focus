# Kater Knödel (rund, cremefarben, schokobraune Pfoten) und Hund Krümel (klein, grau-weiß, zottelig). Eigene Figuren, gleiche Bauweise wie tiere.py.
# Aufruf: blender -b -P freunde.py -- ppu proben probe|knoedel|kruemel [Reihe]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tiere import *
CREME, SAND, MILCH, SCHOKO, KAKAO = '#F6E7CD', '#DDBE93', '#FFFAF0', '#6B4632', '#4A2F22'
KATZEN['knoedel'] = (SCHOKO, KAKAO, MILCH, '#6FB4DC')
def weich(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)
def faerbe(o, name, f, laenge):
    me = o.data; at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices): at.data[i].color = (*f(v.co), 1)
    me.materials.clear(); me.materials.append(stoff('fell_' + name, None, .85, .05, 0, 0, 0, .3)); haare(o, laenge)
def nah(p, kette_, ab=0):
    """Wie sehr gehört p zu dieser Kette (Schwanz)? 0 bis 1"""
    return max((weich((r * 1.75 - (p - Vector(q)).length) / (r * .5)) for q, r, _ in kette_[ab:]), default=0)

def knoedel(pose='geh', t=0):
    ph = t * 2 * pi; zu = False
    if pose == 'geh':   # watschelt: Bauch schwingt seitlich, kurze Beine
        hub = .016 * sin(ph * 2); w = .035 * sin(ph); K = Vector((.60, -.03 + w * .5, .88 + hub * .6))
        T = [((x, w * (1 - abs(x)), z + hub), r, (1.12, 1.16, 1.0)) for x, r, z in ((-.40, .29, .54), (-.22, .355, .53), (0, .375, .52), (.20, .335, .53), (.36, .24, .59))] + [((-.03, w * 1.8, .35 + hub), .29, (1.65, 1.2, .72))]
        T += kette((.36, 0, .60 + hub), (.55, 0, .72 + hub), .19, .17, 4)
        for (x, y, off) in ((.33, -.17, 0), (.33, .17, .5), (-.38, -.18, .75), (-.38, .18, .25)):
            c = (t + off) % 1; dx = .13 * cos(c * 2 * pi); z = max(0, -sin(c * 2 * pi)) * .085; fuss = Vector((x + dx, y, .06 + z)); T += kette((x, y, .34 + hub), fuss, .125, .078, 5); T.append(((fuss.x + .035, y, fuss.z - .006), .074, (1.25, 1, .72)))
        S = kette((-.58, 0, .56 + hub), (-.92 + .03 * sin(ph), .10 * sin(ph), 1.10), .085, .125, 12, Vector((-1.02, .05 * sin(ph), .56))); dreh = -.55 + .06 * sin(ph); socken = .17
    elif pose == 'sitz':   # breit auf dem Po, Bauch vor den Beinen
        at = .008 * sin(ph); K = Vector((.12, -.06, 1.00 + at)); T = [((-.12, 0, .28), .42, (1.05, 1.15, .86)), ((-.02, 0, .37), .39 + at, (1.02, 1.12, .92)), ((.02, 0, .58), .28 + at, (1, 1.1, 1)), ((.06, 0, .76), .20, (1, 1.08, 1)), ((.13, 0, .31), .33, (1, 1.18, .9))]
        for y in (-.115, .115): T += kette((.22, y, .60), (.43, y * .95, .43), .095, .074, 6); T.append(((.455, y * .92, .415), .078, (1.15, 1, .85)))   # Vorderpfoten liegen auf dem Bauch
        for y in (-.27, .27): T += [((.18, y * 1.1, .11), .14, (1.3, .9, .85)), ((.46, y * 1.1, .10), .100, (1.2, 1, 1.05))]
        S = kette((-.50, 0, .13), (-.20, -.72, .12 + .04 * max(0, sin(ph))), .085, .115, 14, Vector((-.86, -.66, .10))); dreh = -.95 + .08 * sin(ph); zu = t > .6; socken = 0
    else:   # schläft auf dem Bauch, breit wie ein Kissen
        at = .016 * sin(ph); K = Vector((.42, -.14, .27)); T = [((-.22, 0, .25 + at), .34 + at, (1.2, 1.2, .82)), ((.04, 0, .26 + at), .35 + at, (1.12, 1.2, .82)), ((.24, 0, .20), .22, (1, 1.2, .85))]
        for y in (-.30, .22): T += kette((.28, y, .10), (.60, y - .02, .06), .085, .072, 5)
        S = kette((-.50, 0, .12), (-.12, -.60, .11), .085, .115, 14, Vector((-.90, -.58, .10))); dreh = -.75; zu = True; socken = 0
    R = Matrix.Rotation(dreh, 4, 'Z'); T.append((tuple(K), .275, (1, 1.18, .93))); T += [(tuple(K + R @ Vector((.17, s * .085, -.095))), .125, (1, 1.05, .85)) for s in (1, -1)]
    o = koerper(T + S)
    def farbe(p):
        q = p - K; vorn = q @ Vector((cos(dreh), sin(dreh), 0)); c = misch(CREME, SAND, weich((p.z - K.z + .25) * 1.2) * .55 if q.length > .4 else .18)
        if q.length < .45 and vorn > .10: c = misch(c, MILCH, weich((-.02 - q.z) * 9))
        if p.x > .05 and abs(p.y) < .24 and pose == 'sitz' and p.z < K.z - .25: c = misch(c, MILCH, .8)
        if socken: c = misch(c, SCHOKO, weich((socken - p.z) * 16))
        elif pose == 'sitz':
            for y in (-.115, .115): c = misch(c, SCHOKO, weich((.125 - (p - Vector((.47, y * .92, .41))).length) * 22))
            for y in (-.27, .27): c = misch(c, SCHOKO, weich((.175 - (p - Vector((.49, y * 1.1, .10))).length) * 18))
        else:
            for y in (-.32, .20): c = misch(c, SCHOKO, weich((.150 - (p - Vector((.58, y, .06))).length) * 18))
        return misch(c, misch(SCHOKO, KAKAO, .5 + .5 * sin(p.x * 14)), nah(p, S, 3))
    faerbe(o, 'knoedel', farbe, .058); gesicht(o, K, 'knoedel', dreh, zu)

GRAU, DUNKEL, WEISS = '#B4B8BF', '#7E848F', '#F8F7F4'
def hundegesicht(o, K, dreh, zu, zunge=0):
    bvh = huelle(o); D = Matrix.Rotation(dreh, 4, 'Z'); E = D @ Matrix.Rotation(-.22, 4, 'Y'); S = lambda x, y, z: treffer(bvh, K, E @ Vector((x, y, z)))
    fell = stoff('hohr', DUNKEL, .9, 0, 0, 0, 0, .5); innen = stoff('hohr_innen', '#D9A7A4', .7)
    for s in (1, -1):   # Stehohren, spitz und groß
        p = treffer(bvh, K, D @ Vector((-.18, s * .62, 1))); B = Matrix.Translation(p - (p - K).normalized() * .05) @ D @ Matrix.Rotation(-s * .22, 4, 'X') @ Matrix.Rotation(-.10, 4, 'Y')
        for (mat, g, dx) in ((fell, 1, 0), (innen, .66, .032)):
            def f(u, v): an = u * pi; r = .105 * (1 - v ** 2.2) * g; return (cos(an) * r * .42 + dx * (1 - .5 * v), sin(an) * r, v * .27 * g + .01)
            flaeche(f, lambda u, v: (1, 1, 1), mat, 20, 12, B)
        d = (E @ Vector((1, s * .50, .34))).normalized(); p = treffer(bvh, K, d); q = d.to_track_quat('X', 'Z')
        if zu: rohr([S(1, s * .70, .30) + d * .072, S(1, s * .50, .20) + d * .072, S(1, s * .32, .30) + d * .072], .011, .011, stoff('lid', '#33242E', .5))
        else:
            for vers, r, mat in ((.034, .072, stoff('hrand', '#1E171C', .4)), (.046, .064, stoff('hauge', '#7A4A2A', .08, 0, 1)), (.060, .044, stoff('pup', '#0E0A10', .06, 0, 1))):
                k = kugel(p + d * vers, r, mat, (.5, 1, 1.08)); k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = q
            g = stoff('hlicht', '#FFFFFF', .2); e = g.node_tree.nodes['Principled BSDF']; e.inputs['Emission Strength'].default_value = 1; e.inputs['Emission Color'].default_value = (1, 1, 1, 1); kugel(p + d * .084 + Vector((-.010, -.010, .022)), .015, g, seg=16)
    n = S(1, 0, -.12); vor = E @ Vector((1, 0, 0)); k = kugel(n + vor * .052, .052, stoff('hnase', '#1F1A20', .25, 0, .8), (.75, 1.15, .85)); k.rotation_euler = (0, 0, dreh)
    for s in (1, -1): rohr([S(1, 0, -.30) + vor * .066, S(1, s * .10, -.42) + vor * .066, S(1, s * .24, -.38) + vor * .058], .009, .006, stoff('lid', '#33242E', .5))
    if zunge: a = S(1, 0, -.42) + vor * .056; k = kugel(a + Vector((0, 0, -.035 * zunge)) + vor * .012, .040, stoff('zunge', '#F08A9A', .35, .1), (.45, .85, .6 + .7 * zunge)); k.rotation_euler = (0, 0, dreh)
def kruemel(pose='geh', t=0):
    ph = t * 2 * pi; zu = False; zunge = 0
    if pose == 'geh':   # trippelt, Schwanz wedelt
        hub = .022 * abs(sin(ph)); K = Vector((.42, -.03, .70 + hub)); T = [((x, 0, .38 + hub), r, (1.1, .95, 1)) for x, r in ((-.28, .155), (-.12, .165), (.06, .165), (.22, .16))] + kette((.24, 0, .44 + hub), (.38, 0, .60 + hub), .135, .125, 4); beine = ((.22, -.09, 0), (.22, .09, .5), (-.28, -.09, .5), (-.28, .09, 0))
        for (x, y, off) in beine:
            c = (t + off) % 1; dx = .14 * cos(c * 2 * pi); z = max(0, -sin(c * 2 * pi)) * .09; T += kette((x, y, .32 + hub), (x + dx, y, .05 + z), .088, .054, 6); T.append(((x + dx + .03, y, .045 + z), .056, (1.25, 1, .75)))
        wz = Vector((-.40, 0, .48 + hub)); dreh = -.55; w = .13 * sin(ph * 2); zunge = .5
    elif pose == 'sitz':
        K = Vector((.13, -.04, .78 + .006 * sin(ph))); T = [((-.13, 0, .19), .205, (1.1, 1, .95)), ((-.07, 0, .32), .175, (1, .95, 1.1)), ((.01, 0, .46), .155, (1, .95, 1.1)), ((.07, 0, .58), .14, (1, 1, 1))]
        for y in (-.075, .075): T += kette((.10, y, .42), (.18, y, .06), .078, .052, 7); T.append(((.215, y, .045), .056, (1.25, 1, .75))); T += [((-.05, y * 2, .13), .125, (1.25, .75, 1)), ((.07, y * 2.4, .042), .054, (1.5, 1, .75))]
        wz = Vector((-.31, 0, .20)); dreh = -.95; w = .16 * sin(ph); zunge = .55 + .45 * sin(ph * 2)
    else:
        at = .012 * sin(ph); K = Vector((.24, -.20, .22)); T = [((.28 * cos(a) * .85 - .02, .23 * sin(a), .15 + at), .155 + at * .5, (1, 1, .92)) for a in [i * 2 * pi / 11 for i in range(11)]] + [((0, 0, .15), .18, (1, 1, .9))]; wz = Vector((-.26, -.14, .17)); dreh = -1.0; w = 0; zu = True
    # Ringelschwanz: rollt sich über den Rücken
    S = [(tuple(wz + Vector((-.10 + .15 * cos(a) * (1 - .25 * i / 13), w * i / 13, .15 + .15 * sin(a) * (1 - .25 * i / 13)))), .062 + .012 * sin(pi * i / 13), (1, 1, 1)) for i, a in enumerate([-.9 - j * .33 for j in range(14)])]
    R = Matrix.Rotation(dreh, 4, 'Z') @ Matrix.Rotation(.10, 4, 'Y'); T.append((tuple(K), .205, (1, 1.08, .98))); T += [(tuple(K + R @ Vector((x, 0, z))), r, (1, 1, .9)) for x, z, r in ((.13, -.055, .125), (.20, -.065, .100), (.255, -.068, .082))]; T += [(tuple(K + R @ Vector((.05, s * .13, -.08))), .10, (1, 1, 1)) for s in (1, -1)]
    o = koerper(T + S, .024)
    def farbe(p):
        q = R.inverted() @ (p - K); fleck = .5 + .5 * sin(p.x * 13 + 1) * sin(p.z * 11); c = misch(GRAU, DUNKEL, fleck * .5)
        if q.length < .42:
            c = misch(c, WEISS, max(weich((q.x - .17) * 12), weich((-.09 - q.z) * 12) * weich((q.x + .05) * 8), weich((.045 - abs(q.y)) * 30) * weich((q.x) * 8)))
        elif pose != 'schlaf' or p.z < .07: c = misch(c, WEISS, max(weich((.17 - p.z) * 14), weich((p.x - .02) * 9) * weich((K.z - .20 - p.z) * 9) * (1 if pose == 'sitz' else weich((.42 - p.z) * 9))))
        return misch(c, WEISS, nah(p, S, 8) * .9)
    faerbe(o, 'kruemel', farbe, .085); hundegesicht(o, K, dreh, zu, zunge)

POSEN, TIEF = {'geh': (12, 2.7, 2.4), 'sitz': (6, 2.3, 2.4), 'schlaf': (2, 2.3, 1.8)}, .62   # TIEF: Platz unter den Füßen, der Schwanz liegt vor dem Tier
if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:]; ppu, smp, wahl = int(arg[0]), int(arg[1]), arg[2]; F = {'knoedel': knoedel, 'kruemel': kruemel}
    if wahl == 'probe':
        for n, f in F.items():
            for p, t in (('geh', .1), ('sitz', .2), ('schlaf', 0)): bild(f'probe_{n}_{p}', lambda: f(p, t), *POSEN[p][1:], ppu, smp, True, TIEF)
    else:
        for p, (n, b, h) in POSEN.items():
            for i in range(n): bild(f'{wahl}_{p}{i:02d}', lambda: F[wahl](p, .25 + i / 2 if p == 'schlaf' else i / n), b, h, ppu, smp, True, TIEF)
