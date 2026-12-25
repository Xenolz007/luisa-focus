import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from basis import *
def bl(rau=.5, sheen=.35): return stoff('bluete%d' % int(rau * 100), None, rau, .12, 0, .28, 0, sheen)
# ---------- Rose ----------
def rosenkopf(M, rnd, dunkel='#3E0008', hell='#B80018', rand='#E3142F', offen=1.):
    N = 40; mat = stoff('rose', None, .5, .06, 0, .16, 0, .05)
    for i in range(N):
        t = i / (N - 1); ang = i * 2.39996 + rnd.uniform(-.12, .12)
        rt = (.035 + .47 * t ** 1.15) * (1 + rnd.uniform(-.05, .05)); h = (.60 - .22 * t ** 2.2) * (1 + rnd.uniform(-.05, .05)); wrap = 1.75 - 1.02 * t ** .6
        curl = (.05 + .34 * t ** 1.5) * offen; ph = rnd.uniform(0, 6); wav = .012 + .03 * t; kipp = rnd.uniform(-.06, .06)
        def f(u, v):
            vv = v * (1 - .20 * abs(u) ** 3.2 + .035 * (1 - abs(u)) ** 3); k = max(0, (vv - .62) / .38)
            r = rt * (1 - (1 - min(1, vv * 1.12)) ** 2.3) + .012 + curl * k ** 2.2 * .55 + wav * k * sin(u * 5 + ph) + .02 * abs(u) ** 3 * k
            z = h * vv * (1 - .42 * t ** 3) - curl * k ** 3 * .42 + wav * .6 * k * cos(u * 4 + ph) + kipp * u * .2
            a = ang + u * wrap * (.35 + .65 * min(1, vv * 1.7)); return (r * cos(a), r * sin(a), z)
        def c(u, v):
            x = misch(dunkel, hell, .12 + .95 * v ** 1.25 * (.62 + .38 * t)); return misch(x, rand, max(0, (v - .84) / .16) ** 1.6 * .65 + .10 * t * v)
        flaeche(f, c, mat, 18, 20, M, 'rb')
    g = stoff('kelch', '#3F7A3B', .5)
    for k in range(5):
        a = k * 2 * pi / 5; blatt(M @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, .03, .02)) @ Matrix.Rotation(-.25, 4, 'X'), .42, .07, '#3F7A3B', '#6FA653', .3, .5)
def rosenblaetter(p, dirv, rnd, gr=.5):
    d = Vector(dirv).normalized(); q = d.to_track_quat('Y', 'Z').to_matrix().to_4x4(); M = Matrix.Translation(p) @ q @ Matrix.Scale(gr, 4); st = stoff('stiel', '#4F7F3A', .5)
    rohr([M @ Vector((0, 0, 0)), M @ Vector((0, .5, .03)), M @ Vector((0, .95, -.05))], .018 * gr * 1.4, .01 * gr, st)
    a, b = rnd.choice([('#1F5A2E', '#4C8F45'), ('#27643A', '#5C9C4B'), ('#1A4F2C', '#3F8241')])
    for (y, s, L) in ((.92, 0, .78), (.62, 1, .62), (.62, -1, .62), (.28, 1, .5), (.28, -1, .5)):
        blatt(M @ Matrix.Translation((0, y, 0)) @ Matrix.Rotation(-s * 1.1 + rnd.uniform(-.12, .12), 4, 'Z') @ Matrix.Rotation(rnd.uniform(-.15, .2), 4, 'Y'), L, L * .36, a, b, .28, .28, .05)
def rose(seed=1, n=5, **kw):
    rnd = random.Random(seed); st = stoff('stiel', '#4F7F3A', .5); dorn = stoff('dorn', '#8C5A3C', .5)
    for i in range(n):
        a = i * 2.4 + rnd.uniform(-.3, .3); r = 0 if i == 0 else rnd.uniform(.42, .66); H = 1.35 if i == 0 else rnd.uniform(.78, 1.12); top = Vector((r * cos(a) * 1.15, r * sin(a) * .8, H))
        P = [(rnd.uniform(-.06, .06), rnd.uniform(-.06, .06), 0), (top.x * .35, top.y * .35, H * .5), (top.x * .85, top.y * .85, H * .86), tuple(top)]; rohr(P, .032, .02, st)
        for k in range(3):
            z = .25 + k * .22; q = Vector(P[0]).lerp(Vector(P[2]), z); bpy.ops.mesh.primitive_cone_add(radius1=.014, radius2=0, depth=.06, location=q + Vector((.03, -.01, 0)), rotation=(0, 1.3, k)); bpy.context.object.data.materials.append(dorn)
        rosenkopf(achse(top, (cos(a) * r * .75, sin(a) * r * .4 - .55, 1), rnd.uniform(0, 6), rnd.uniform(.52, .62) if i else .68), rnd, **kw)
        for k in range(5): 
            t = rnd.uniform(.25, .85); q = Vector(P[0]).lerp(top, t); b = a + rnd.uniform(-1.6, 1.6) if i else k * 1.26; rosenblaetter(q, (cos(b), sin(b) * .9, rnd.uniform(-.1, .45)), rnd, rnd.uniform(.34, .46))
    for k in range(9): b = k * .7 + rnd.uniform(-.2, .2); rosenblaetter((0, 0, rnd.uniform(.12, .3)), (cos(b), sin(b), rnd.uniform(.05, .4)), rnd, rnd.uniform(.42, .56))
# ---------- Sonnenblume ----------
def sonnenkopf(M, rnd, R=.5):
    mat = stoff('sbl', None, .5, .1, 0, .3, 0, .15)
    for lage, (n, L, z, off) in enumerate(((21, .60, -.02, 0), (21, .55, .02, .15), (17, .44, .06, .07))):
        for i in range(n):
            a = i * 2 * pi / n + off + rnd.uniform(-.06, .06); l = L * rnd.uniform(.88, 1.1); b = .115 * rnd.uniform(.85, 1.12); hoch = rnd.uniform(-.05, .22) + lage * .13; tw = rnd.uniform(-.35, .35); bg = rnd.uniform(.02, .3)
            def f(u, v):
                w = b * sin(pi * (.10 + .90 * v) ** .82) ** .8 * (1 - .25 * v); x = u * w; zz = .035 * cos(u * 3) * (1 - v) + abs(u) * w * .35 + hoch * v * l - bg * v ** 2.4 * l + tw * x * v; return (x, R * .82 + v * l, z + zz)
            def c(u, v): return misch(misch('#E07A00', '#FFC21A', v * 1.9), misch('#FFD84A', '#F2A100', max(0, 1 - abs(abs(u) - .4) * 7) * .5), .5 * min(1, v * 2))
            flaeche(f, c, mat, 8, 16, M @ Matrix.Rotation(a, 4, 'Z'), 'sb')
    scheibe = stoff('scheibe', '#3A1D0C', .9); o = kugel((0, 0, 0), 1, scheibe); o.matrix_world = M @ Matrix.Diagonal((R * .96, R * .96, R * .24, 1))
    V, F, C = [], [], []; n = 900
    for i in range(n):
        q = sqrt((i + .5) / n); a = i * 2.39996; r = q * R * .95; z = R * .23 * sqrt(max(0, 1 - q * q * .93)) + .004; h = .018 + .05 * max(0, q - .55) + rnd.uniform(0, .008); s = R * .032
        col = misch('#4A2A10', '#2A1407', q * 1.6) if q < .5 else misch('#6B3A0E', '#E59A12', (q - .5) * 2.3); 
        if q < .2: col = misch('#7C8A2A', '#4A2A10', q * 5)
        k = len(V); nx, ny = cos(a), sin(a); lean = .5 * q
        for e in range(5): b = e * 2 * pi / 5; V.append((r * nx + s * cos(b), r * ny + s * sin(b), z)); C.append(misch(col, '#140903', .45))
        V.append((r * nx + lean * h * nx, r * ny + lean * h * ny, z + h)); C.append(misch(col, '#FFC94D', .25 if q > .55 else .05)); F += [(k + e, k + (e + 1) % 5, k + 5) for e in range(5)]
    objekt('samen', V, F, stoff('samen', None, .7), C, False, M)
    for i in range(18): blatt(M @ Matrix.Rotation(i * 2 * pi / 18, 4, 'Z') @ Matrix.Translation((0, R * .5, -.1)), .5, .1, '#3E7A32', '#6EA648', .2, -.1)
def sonnenblume(seed=1, H=2.5, neig=.95, R=.44):
    rnd = random.Random(seed); st = stoff('sbstiel', '#6E9A40', .6, noise=('#4F7F34', 30)); sx = rnd.uniform(-.12, .12)
    P = [(0, 0, 0), (sx, .03, H * .4), (sx * .6, .02, H * .85), (sx * .2, -.05, H)]; rohr(P, .062, .045, st)
    rohr([(sx * .2, -.05, H * .97), (sx * .2, -.10, H + .02), (sx * .2, -.18, H + .02)], .05, .06, st)
    sonnenkopf(achse((sx * .2, -.2, H + .02), (rnd.uniform(-.25, .25), -neig, .62), rnd.uniform(0, 6)), rnd, R)
    for i in range(7):
        t = .1 + i * .105; a = i * 2.2 + rnd.uniform(-.3, .3); p = Vector(P[0]).lerp(Vector(P[2]), t); d = Vector((cos(a), sin(a) * .8, .45)).normalized(); g = .85 - .06 * i; e = p + d * .28 * g; rohr([p, p + d * .15 * g, e], .022, .015, st)
        q = Vector((cos(a), sin(a) * .8, .12)).normalized().to_track_quat('Y', 'Z').to_matrix().to_4x4(); blatt(Matrix.Translation(e) @ q, .82 * g, .36 * g, '#2F6A2C', '#6CA544', .22, .42, .03)
# ---------- Orchidee (Phalaenopsis) ----------
ORCH = {'pink': ('#FBE3F2', '#E45BB0', '#B01676', '#8E0E5B'), 'weiss': ('#FFFFFF', '#FFF4FA', '#F0C6E0', '#C2185B'), 'lila': ('#EBD5FA', '#A45BD6', '#6A249E', '#4C1382')}
def orchbluete(M, sorte, rnd):
    rand, mitte, ader, lippe = ORCH[sorte]; mat = stoff('orch', None, .38, .18, 0, .26, 0, .3)
    def blt(rot, L, B, z, rund, bg):
        def br(v): return B * (sin(pi * (.04 + .96 * v) ** rund) ** .62)
        def f(u, v): w = br(v); return (u * w, .03 + v * L, z + bg * v * (1 - v) * L * 1.4 - .10 * (v ** 3) * L - .16 * u * u * w + .012 * sin(u * 7 + v * 9))
        def c(u, v):
            adern = max(0, 1 - abs(((u * 6.5 * (1 - .25 * v)) % 1) - .5) * 5.5) * (1 - v) ** .55; x = misch(mitte, rand, max(v ** 1.6, abs(u) ** 3 * .8)); x = misch(x, ader, adern * .62); return misch(x, ader, max(0, 1 - v * 5) * .6)
        flaeche(f, c, mat, 30, 26, M @ Matrix.Rotation(rot, 4, 'Z'), 'ob')
    for r in (0, 2.18, -2.18): blt(r, .50, .19, -.012, .92, .16)
    for r in (1.36, -1.36): blt(r, .56, .37, .022, .72, .22)
    lm = stoff('lippe', None, .32, .15, .2, .1)
    def lap(rot, L, B, hoch, z0):
        def f(u, v): w = B * sin(pi * (.08 + .9 * v) ** .9) ** .7; return (u * w, v * L, z0 + hoch * v * (1.25 - v) + .22 * u * u * w)
        def c(u, v): return misch(misch('#FFC83D', lippe, v * 3.2), '#FF7DB8' if sorte != 'lila' else '#C58BF0', max(0, 1 - abs(((u * 4) % 1) - .5) * 6) * .3)
        flaeche(f, c, lm, 14, 14, M @ Matrix.Rotation(rot, 4, 'Z'), 'lp')
    lap(pi, .30, .105, .26, .05); lap(pi - 1.05, .20, .10, .42, .05); lap(pi + 1.05, .20, .10, .42, .05)
    o = kugel((0, 0, 0), 1, stoff('saeule', rand, .35, .2)); o.matrix_world = M @ Matrix.Translation((0, .02, .10)) @ Matrix.Diagonal((.045, .06, .085, 1))
    o = kugel((0, 0, 0), 1, stoff('gelb', '#FFC02E', .35)); o.matrix_world = M @ Matrix.Translation((0, -.045, .11)) @ Matrix.Diagonal((.03, .03, .028, 1))
def orchidee(seed=1, sorte='pink', triebe=2):
    rnd = random.Random(seed); st = stoff('ostiel', '#6F8A3E', .45); lm = stoff('oblatt', None, .3, .05, .5, .1)
    for i in range(6):
        a = i * pi + rnd.uniform(-.55, .55) + (i // 2) * .5; q = Matrix.Translation((0, 0, .05 + i * .02)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(.5 - .07 * i, 4, 'X'); blatt(q, .70 - .04 * i, .15, '#25602F', '#4E9143', .35, .55, 0, .1, lm)
    for k in range(triebe):
        s = 1 if k % 2 == 0 else -1; H = 1.95 - .5 * k; w = .95 - .1 * k; p0, p1, p2 = Vector((.05 * s, .1 * k, .05)), Vector((.02 * s, .1 + .1 * k, H * 1.42)), Vector((w * s * 1.18, -.12, H * .60)); rohr([bez(p0, p1, p2, t / 12) for t in range(13)], .026, .012, st)
        n = 6 - k
        for i in range(n):
            t = .40 + i * .098; p = bez(p0, p1, p2, t); side = 1 if i % 2 else -1; e = p + Vector((side * .09, -.17, side * .13 - .03)); rohr([p, (p + e) / 2 + Vector((0, 0, .03)), e], .011, .009, st)
            orchbluete(achse(e, (side * .28, -1, .42), 0, .56 - .035 * i) @ Matrix.Rotation(0, 4, 'Z'), sorte, rnd)
        for i in range(4):
            t = .915 + i * .028; p = bez(p0, p1, p2, t); e = p + Vector(((-1) ** i * .05, -.05, -.05)); rohr([p, (p + e) / 2, e], .008, .007, st); kugel(e, .062 - .011 * i, stoff('knospe' + sorte, misch(ORCH[sorte][1], '#9DB86A', .3) and ORCH[sorte][1], .4, .2), (.8, .8, 1.15))
# ---------- Begleiter ----------
def tulpe(M, rnd, a='#FF9BB3', b='#FFE3E8'):
    for i in range(6):
        ang = i * pi / 3; k = 1 if i % 2 else .92
        def f(u, v): r = .17 * sin(pi * min(1, .12 + v * .72)) ** .7 * k + .03 * v ** 5; an = ang + u * .72 * sin(pi * (.12 + .8 * v)) ** .6; return (r * cos(an), r * sin(an), .46 * v * (1 - .12 * u * u))
        flaeche(f, lambda u, v: misch(misch(b, a, v * 1.5), b, abs(u) ** 4 * .7), bl(.42), 12, 14, M)
def tulpen(seed=1, farben=(('#FF7D9C', '#FFE0E6'), ('#FFB35C', '#FFF0C9'), ('#B884E8', '#F3E4FF'))):
    rnd = random.Random(seed); st = stoff('tstiel', '#7FAE55', .45)
    for i in range(7):
        a = i * 2.4; r = .16 * sqrt(i); x, y, H = r * cos(a) * 1.3, r * sin(a), rnd.uniform(.72, 1.05); rohr([(x * .7, y * .7, 0), (x, y, H * .6), (x * 1.15, y * 1.1, H)], .022, .018, st); tulpe(achse((x * 1.15, y * 1.1, H), (x * .5, y * .5 - .12, 1), rnd.uniform(0, 2)), rnd, *farben[i % len(farben)])
        for k in (0, 1): blatt(Matrix.Translation((x * .7, y * .7, 0)) @ Matrix.Rotation(rnd.uniform(0, 6), 4, 'Z') @ Matrix.Rotation(1.15, 4, 'X'), .75, .1, '#3F7F4C', '#86B76A', .4, .35, 0, .2)
def gaensebluemchen(seed=1, n=13):
    rnd = random.Random(seed); st = stoff('gstiel', '#6FA04A', .5)
    for i in range(n):
        a = i * 2.4; r = .155 * sqrt(i); x, y, H = r * cos(a) * 1.3, r * sin(a), rnd.uniform(.26, .5); rohr([(x * .8, y * .8, 0), (x, y, H * .6), (x, y, H)], .012, .01, st); M = achse((x, y, H), (rnd.uniform(-.3, .3), -.55, 1), rnd.uniform(0, 1), rnd.uniform(.85, 1.1))
        for ring in (0, 1):
            for k in range(13):
                an = k * 2 * pi / 13 + ring * .24
                def f(u, v): w = .028 * sin(pi * (.15 + .8 * v)) ** .6; return (u * w, .045 + v * .13, .01 * ring + .05 * v - .055 * v * v)
                flaeche(f, lambda u, v: misch('#D9DCEB', '#F6F1F2', v * 1.6), bl(.5), 4, 6, M @ Matrix.Rotation(an, 4, 'Z'))
        o = kugel((0, 0, 0), 1, stoff('gelbmitte', '#FFC21F', .8, noise=('#E88F00', 60)), seg=20); o.matrix_world = M @ Matrix.Diagonal((.058, .058, .035, 1))
    for i in range(26): a = rnd.uniform(0, 6.28); r = rnd.uniform(.1, .5); blatt(Matrix.Translation((r * cos(a) * 1.2, r * sin(a), 0)) @ Matrix.Rotation(a - pi / 2, 4, 'Z') @ Matrix.Rotation(rnd.uniform(.3, .8), 4, 'X'), .26, .06, '#3F7F37', '#7FB453')
def lavendel(seed=1):
    rnd = random.Random(seed); st = stoff('lstiel', '#7C9A62', .6); bm = [stoff('lav%d' % i, c, .55, .1, 0, .1) for i, c in enumerate(('#8A63D2', '#A483E6', '#6E48B8'))]
    for i in range(34):
        a = i * 2.4; r = .07 * sqrt(i); d = Vector((cos(a) * r * 1.5, sin(a) * r * 1.1, 1)); H = rnd.uniform(.75, 1.05); p = Vector((cos(a) * r * .5, sin(a) * r * .5, 0)); q = p + d * H; rohr([p, p + d * H * .5, q], .009, .007, st)
        for k in range(8):
            for m in range(4):
                b = m * pi / 2 + k * .6; z = p + d * H * (.62 + k * .05); s = .032 * (1 - k * .06); kugel(z + Vector((cos(b) * s, sin(b) * s, 0)), s * .8, rnd.choice(bm), (1, 1, 1.3), seg=8)
SPRITES = {  # Name: (Funktion, Breite, Höhe, Fußpunkt über Bildunterkante)
 'rose1': (lambda: rose(3, 6), 2.6, 2.6), 'rose2': (lambda: rose(8, 5), 2.6, 2.6), 'rose3': (lambda: rose(15, 7), 2.6, 2.6),
 'orchidee1': (lambda: orchidee(2, 'pink'), 3, 2.8), 'orchidee2': (lambda: orchidee(5, 'weiss'), 3, 2.8), 'orchidee3': (lambda: orchidee(9, 'lila'), 3, 2.8),
 'sonnenblume1': (lambda: sonnenblume(1, 2.5), 2.4, 3.6), 'sonnenblume2': (lambda: sonnenblume(4, 2.1, .85, .40), 2.4, 3.6), 'sonnenblume3': (lambda: sonnenblume(7, 2.75, 1.1, .47), 2.4, 3.6),
 'tulpen': (lambda: tulpen(2), 1.9, 2.1), 'gaensebluemchen': (lambda: gaensebluemchen(3), 1.7, 1.5), 'lavendel': (lambda: lavendel(1), 1.8, 1.8),
}
def keimling():
    st = stoff('kstiel', '#8CC45A', .45); rohr([(0, 0, 0), (.02, 0, .2), (0, -.02, .36)], .028, .02, st)
    for s in (1, -1): blatt(Matrix.Translation((0, -.02, .35)) @ Matrix.Rotation(-s * 1.25, 4, 'Z') @ Matrix.Rotation(.45, 4, 'X'), .34, .10, '#5DA843', '#A6DB6E', .3, .35)
    blatt(Matrix.Translation((0, -.02, .36)) @ Matrix.Rotation(.95, 4, 'X'), .20, .05, '#7CC255', '#C4EC8C', .4, .1)
    for i in range(9): a = i * .7; kugel((.13 * cos(a), .10 * sin(a), 0), .07, stoff('krume', '#6E472F', .95), (1.2, 1, .6), seg=12)
SPRITES['keimling'] = (keimling, 1.0, 1.0)
FUSS = .42
if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:]; ppu = int(arg[0]); smp = int(arg[1])
    for n in arg[2:] or SPRITES:
        f, b, h = SPRITES[n]; neu(smp); schattenboden(); f(); a = radians(PITCH); kamera(b + 2.2, h, (0, 0, (h / 2 - FUSS) / cos(a)), ppu); render(n)
