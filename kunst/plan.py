# Lageplan: eine Quelle für die gerenderte Karte und für die App. Erzeugt plan.json.
import json, math, os, random
from math import cos, sin, pi, hypot
W, T = 48, 47; rnd = random.Random(7)
BEETE = []  # (art, form, werte): ring = (cx, cy, r0, r1, a0, a1) | rechteck = (cx, cy, b, h)
def ring(art, *w): BEETE.append((art, 'ring', w))
def recht(art, *w): BEETE.append((art, 'rechteck', w))
for i, art in enumerate(('rose', 'orchidee', 'sonne', 'bunt')):   # vier Beete um den Platz
    m = {'orchidee': pi / 4, 'rose': 3 * pi / 4, 'sonne': 5 * pi / 4, 'bunt': 7 * pi / 4}[art]; ring(art, 0, 0, 5.0, 7.6, m - .52, m + .52)
for r0, r1 in ((2.6, 4.3), (5.4, 7.1)):                              # Rosengarten oben links
    for k in range(4): m = pi / 4 + k * pi / 2; ring('rose', -14.5, 13.2, r0, r1, m - .62, m + .62)
for r0, r1 in ((4.4, 5.8), (6.9, 8.2)):                              # Orchideen um den Teich oben rechts
    for k in range(4): m = pi / 4 + k * pi / 2; ring('orchidee', 13.9, 13.2, r0, r1, m - .60, m + .60)
for k in range(5): recht('sonne', -14.6, -7.4 - k * 2.9, 11.5, 1.35)   # Sonnenblumenfeld unten links
for k in range(5): recht('bunt', 14.6, -7.4 - k * 2.9, 11.5, 1.35)     # Bunte Reihen unten rechts
TEICH = (13.9, 13.2, 3.5)
OBEN = 3.2  # Himmelrand über der hinteren Hecke in Bildhöhe
BUESCHE = [(-20.3, 3.4), (-18.4, 2.4), (-6.2, 17.8), (-4.9, 19.4), (5.6, 19.6), (4.3, 9.6), (-8.0, 8.8), (20.2, 2.9), (18.3, 2.2), (-20.6, -3.1), (-18.9, -2.3), (20.4, -3.2), (18.6, -2.4), (-3.0, -18.8), (3.1, -11.6), (3.4, -19.2), (-6.2, -11.9), (6.0, -17.6), (-2.6, -11.4), (-20.8, 20.6), (20.9, 5.0), (7.0, 20.4)]
def im_beet(x, y, rand=0):
    for art, f, w in BEETE:
        if f == 'ring':
            cx, cy, r0, r1, a0, a1 = w; d = hypot(x - cx, y - cy)
            if r0 - rand < d < r1 + rand:
                m = (a0 + a1) / 2; a = (math.atan2(y - cy, x - cx) - m + pi) % (2 * pi) - pi
                if abs(a) * d < (a1 - a0) / 2 * d + rand: return art
        else:
            cx, cy, b, h = w
            if abs(x - cx) < b / 2 + rand and abs(y - cy) < h / 2 + rand: return art
def auf_weg(x, y):
    d = hypot(x, y)
    if d < 4.2 or 9.0 < d < 10.6: return True
    if abs(x) < .95 and d < 22 or abs(y) < .95 and d < 22.5: return True
    if abs(y - 13.2) < .55 and -13.5 < x < 9.8: return True
    if (abs(x + 14.5) < .55 and 0 < y < 12 or abs(x - 13.9) < .55 and 0 < y < 9.3): return True
    if abs(abs(x) - 7.9) < .5 and -20.4 < y < -6.5: return True
    for cx, cy, r in ((-14.5, 13.2, 1.7), ):
        if hypot(x - cx, y - cy) < r: return True
    return False
ABST = {'rose': 1.45, 'orchidee': 1.45, 'sonne': 1.35, 'bunt': 1.15}
PL = {k: [] for k in ABST}
for art, f, w in BEETE:
    s = ABST[art]
    if f == 'ring':
        cx, cy, r0, r1, a0, a1 = w; n = max(1, round((r1 - r0) / s * .95))
        for j in range(n):
            r = r0 + (j + .5) * (r1 - r0) / n; m = max(1, int((a1 - a0) * r / s))
            for i in range(m): a = a0 + (i + .5) * (a1 - a0) / m; PL[art].append((cx + r * cos(a), cy + r * sin(a)))
    else:
        cx, cy, b, h = w; m = int(b / s)
        for i in range(m): PL[art].append((cx - b / 2 + (i + .5) * b / m, cy + rnd.uniform(-.12, .12)))
for k in PL: PL[k].sort(key=lambda p: hypot(p[0], p[1] + 3))
FOLGE = ['rose', 'sonne', 'orchidee', 'bunt', 'rose', 'orchidee', 'bunt', 'sonne']; ART = {'rose': ['rose1', 'rose2', 'rose3'], 'orchidee': ['orchidee1', 'orchidee2', 'orchidee3'], 'sonne': ['sonnenblume1', 'sonnenblume2', 'sonnenblume3'], 'bunt': ['tulpen', 'gaensebluemchen', 'lavendel']}
plaetze, z = [], {k: 0 for k in PL}; i = 0
while any(z[k] < len(PL[k]) for k in PL):
    k = FOLGE[i % len(FOLGE)]; i += 1
    if z[k] >= len(PL[k]): continue
    x, y = PL[k][z[k]]; plaetze.append([ART[k][z[k] % 3], round(x, 2), round(y, 2), rnd.random() < .5]); z[k] += 1
# Bauwerke: Name, x, y, ab Lernminuten
BAU = [('laterne', -3.0, 3.0, 0), ('laterne', 3.0, 3.0, 0), ('laterne', -3.0, -3.0, 0), ('laterne', 3.0, -3.0, 0), ('bank', -3.1, .1 + 1.6, 40), ('taubenhaus', 8.3, 2.3, 60), ('brunnen', 0, 0, 0), ('korb', 2.7, -1.6, 300),
 ('kirschbaum', -11.9, 3.7, 0), ('kirschbaum', 12.2, -3.4, 480), ('bogen', 0, 8.2, 600), ('kirschbaum', -3.6, 10.7, 900), ('pavillon', -14.5, 13.2, 1200), ('baum', 4.4, 16.4, 1500), ('baum', -4.6, -13.6, 1800), ('bank', 11.2, 2.4, 2100), ('kirschbaum', 4.6, -14.6, 2400), ('vogel', 0, 18.6, 3000), ('laterne', -14.6, -5.9, 900), ('laterne', 14.6, -5.9, 900)]
if __name__ == '__main__':
    json.dump({'breite': W, 'tiefe': T, 'plaetze': plaetze, 'bau': BAU, 'teich': TEICH, 'oben': OBEN, 'pitch': 35}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plan.json'), 'w'), separators=(',', ':')); print(len(plaetze), z)
