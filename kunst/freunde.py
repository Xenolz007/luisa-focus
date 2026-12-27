# Goldroter Tigerkater nach dem Foto einer echten Katze und Hund Krümel (klein, grau-weiß, zottelig). Gleiche Bauweise wie tiere.py.
# Aufruf: blender -b -P freunde.py -- ppu proben probe|tiger|kruemel [Reihe]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tiere
from tiere import *
GOLD, ROST, HELL = '#F3C48C', '#CB8440', '#FFF3DF'
KATZEN['tiger'] = (GOLD, ROST, HELL, '#C08A3A')
def weich(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)
def faerbe(o, name, f, laenge):
    me = o.data; at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices): at.data[i].color = (*f(v.co), 1)
    me.materials.clear(); me.materials.append(stoff('fell_' + name, None, .85, .05, 0, 0, 0, .3)); haare(o, laenge)
def nah(p, kette_, ab=0):
    """Wie sehr gehört p zu dieser Kette (Schwanz)? 0 bis 1"""
    return max((weich((r * 1.75 - (p - Vector(q)).length) / (r * .5)) for q, r, _ in kette_[ab:]), default=0)

def tigerfell(o, art, kopf, dreh, laenge=.05, streifen=True):
    """Fell nach dem Foto einer echten Katze: goldrot, weiche Tigerstreifen, Streifen auf Stirn und Wangen, heller Mund, helles Kinn, keine weißen Pfoten."""
    K = Vector(kopf); D = Matrix.Rotation(-dreh, 4, 'Z')
    def farbe(p):
        q = D @ (p - K); kopfnah = weich((.40 - q.length) * 10)
        rumpf = max(0, sin(p.x * 36 + sin(p.z * 9 + p.y * 6) * 1.2)) ** 2 * weich((p.z - .08) * 5) * .85
        stirn = max(0, cos(q.y * 52)) ** 3 * weich((q.z - .09) * 16) * weich((q.x + .14) * 8) * .9
        wange = max(0, sin(q.z * 46 + abs(q.y) * 16)) ** 3 * weich((abs(q.y) - .13) * 14) * weich((.09 - q.z) * 12) * weich((q.x + .06) * 9) * .8
        c = misch(GOLD, ROST, rumpf * (1 - kopfnah) + max(stirn, wange) * kopfnah)
        c = misch(c, HELL, max(kopfnah * weich((q.x - .08) * 12) * weich((.015 - q.z) * 14) * weich((.19 - abs(q.y)) * 11), .45 * weich((K.z - .17 - p.z) * 7) * weich((p.z - .16) * 8) * weich((.13 - abs(p.y - K.y * .5)) * 10) * weich((p.x - K.x + .22) * 9)))
        return c
    faerbe(o, 'tiger', farbe, laenge)
def tiger(pose='geh', t=0):
    tiere.fellfarbe = tigerfell; tiere.katze('tiger', pose, t)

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
    arg = sys.argv[sys.argv.index('--') + 1:]; ppu, smp, wahl = int(arg[0]), int(arg[1]), arg[2]; F = {'tiger': tiger, 'kruemel': kruemel}
    if wahl == 'probe':
        for n, f in F.items():
            for p, t in (('geh', .1), ('sitz', .2), ('schlaf', 0)): bild(f'probe_{n}_{p}', lambda: f(p, t), *POSEN[p][1:], ppu, smp, True, TIEF)
    else:
        for p, (n, b, h) in POSEN.items():
            for i in range(n): bild(f'{wahl}_{p}{i:02d}', lambda: F[wahl](p, .25 + i / 2 if p == 'schlaf' else i / n), b, h, ppu, smp, True, TIEF)
