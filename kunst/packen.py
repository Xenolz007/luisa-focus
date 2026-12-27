# Schneidet die Renderbilder zu und legt sie für die App ab: app/public/lerngarten/bild, daten.js, app/assets/deko, Symbole.
import numpy as np, json, os, shutil, glob, plan
from concurrent.futures import ThreadPoolExecutor
pool, auftrag = ThreadPoolExecutor(6), []   # Speichern läuft nebeneinander
def sichere(im, pfad, **k): auftrag.append(pool.submit(im.save, pfad, **k))
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
HIER = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HIER, 'bilder'); APP = os.path.join(HIER, '..', 'app'); Z = os.path.join(APP, 'public', 'lerngarten', 'bild'); DEKO = os.path.join(APP, 'assets', 'deko')
for d in (Z, DEKO):
    shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
def lade(n):
    im = Image.open(os.path.join(B, n + '.png')).convert('RGBA'); A = np.asarray(im).copy(); h, w = A.shape[:2]; a = A[..., 3].astype('f4')
    rand = np.minimum(np.minimum(np.arange(w), w - 1 - np.arange(w))[None], np.minimum(np.arange(h), h - 1 - np.arange(h))[:, None]) / 60   # Schatten zum Bildrand hin ausblenden
    s = (A[..., :3].max(-1) < 14) & (a < 215); a = np.where(s, np.clip(a - 9, 0, 255) * np.clip(rand, 0, 1), a); A[..., 3] = a.astype('u1'); A[A[..., 3] == 0] = 0; return Image.fromarray(A)
def schnitt(im):
    a = im.getchannel('A').point(lambda v: 255 if v > 3 else 0); return a.getbbox()
D = {'einzel': {}, 'tiere': {}}
FU = {'brunnen': 1.35, 'laterne': .5, 'bank': .6, 'taubenhaus': .75, 'bogen': .75, 'pavillon': 1.7, 'korb': .6, 'baum': 1.1, 'kirschbaum': 1.1, 'vogel': .9}
def einzel(name, datei, ppu, fuss, q=86):
    im = lade(datei); b = schnitt(im); sichere(im.crop(b), os.path.join(Z, name + '.webp'), quality=q, method=4)
    if b[0] < 2 or b[2] > im.width - 2: print('Rand berührt:', name, b, im.size)
    D['einzel'][name] = [b[2] - b[0], b[3] - b[1], round(im.width / 2 - b[0], 1), round(im.height - fuss * ppu - b[1], 1), ppu]   # Breite, Höhe, Anker x/y, Pixel je Einheit
for n in ('rose1', 'rose2', 'rose3', 'orchidee1', 'orchidee2', 'orchidee3', 'sonnenblume1', 'sonnenblume2', 'sonnenblume3', 'tulpen', 'gaensebluemchen', 'lavendel', 'keimling'): einzel(n, n, 200, .42)
for n, f in FU.items(): einzel(n, 'bau_' + n, 190, f)
for k in range(3): einzel(f'falter{k}', f'falter{k}', 200, .5)
def bogen(name, dateien, ppu, fuss, breite=2400):
    teile, x, y, zeile = [], 0, 0, 0
    for d in dateien:
        im = lade(d); b = schnitt(im); c = im.crop(b)
        if x + c.width > breite: x, y, zeile = 0, y + zeile + 4, 0
        teile.append((c, x, y, im.width / 2 - b[0], im.height - fuss * ppu - b[1])); x += c.width + 4; zeile = max(zeile, c.height)
    S = Image.new('RGBA', (breite, y + zeile)); 
    for c, x, y, _, _ in teile: S.paste(c, (x, y))
    sichere(S, os.path.join(Z, name + '.webp'), quality=84, method=4); D['tiere'][name] = {'ppu': ppu, 'f': [[x, y, c.width, c.height, round(a, 1), round(b, 1)] for c, x, y, a, b in teile]}
for k in ('rot', 'grau', 'schwarz'): bogen('katze_' + k, [f'katze_{k}_geh{i:02d}' for i in range(12)] + [f'katze_{k}_sitz{i:02d}' for i in range(6)] + [f'katze_{k}_schlaf{i:02d}' for i in range(2)], 190, .42)
for k in ('knoedel', 'kruemel'): bogen('katze_' + k, [f'{k}_geh{i:02d}' for i in range(12)] + [f'{k}_sitz{i:02d}' for i in range(6)] + [f'{k}_schlaf{i:02d}' for i in range(2)], 190, .62)
for k in ('weiss', 'grau'): bogen('taube_' + k, [f'taube_{k}_flug{i:02d}' for i in range(10)] + [f'taube_{k}_steh00', f'taube_{k}_pick00'], 180, .42)
# Karte: eine kleine Fassung und Kacheln in voller Auflösung
K = Image.open(os.path.join(B, 'karte.png')).convert('RGB'); G = 768; D['karte'] = [K.width, K.height, 144, G]
_ = K.resize((2304, round(K.height * 2304 / K.width)), Image.LANCZOS); sichere(_, os.path.join(Z, 'karte.webp'), quality=80, method=4)
for j in range(0, K.height, G):
    for i in range(0, K.width, G): sichere(K.crop((i, j, min(i + G, K.width), min(j + G, K.height))), os.path.join(Z, f'k{i // G}_{j // G}.webp'), quality=74, method=4)
plan_ = json.load(open(os.path.join(HIER, 'plan.json'))); D['plan'] = plan_
open(os.path.join(APP, 'public', 'lerngarten', 'daten.js'), 'w', encoding='utf-8').write('window.DATEN=' + json.dumps(D, separators=(',', ':')) + ';\n')
kurz = {'rose': 'r', 'orch': 'o', 'sonn': 's', 'tulp': 't', 'gaen': 'g', 'lave': 'l'}
open(os.path.join(APP, 'src', 'lib', 'gartenarten.js'), 'w', encoding='utf-8').write("// Erzeugt von kunst/packen.py: welche Blume an welcher Stelle wächst.\nexport const ARTEN = '" + ''.join(kurz[p[0][:4]] for p in plan_['plaetze']) + "';\n")
# Kleine Bilder für die App-Oberfläche, ohne Schlagschatten
def deko(name, datei, h=300):
    im = lade(datei); r, g, b, a = im.split(); 
    A = np.asarray(im).astype('i4'); sch = (A[..., :3].max(-1) < 14) & (A[..., 3] < 250); al = np.where(sch, 0, A[..., 3]); im.putalpha(Image.fromarray(al.astype('uint8'))); im = im.crop(schnitt(im)); im.resize((round(im.width * h / im.height), h), Image.LANCZOS).save(os.path.join(DEKO, name + '.png'), optimize=True)
for n, d in (('rose', 'rose1'), ('orchidee', 'orchidee1'), ('sonnenblume', 'sonnenblume1'), ('tulpen', 'tulpen'), ('gaensebluemchen', 'gaensebluemchen'), ('lavendel', 'lavendel'), ('keimling', 'keimling'), ('katze', 'katze_rot_sitz00'), ('katze2', 'katze_grau_sitz00'), ('schlaf', 'katze_schwarz_schlaf00'), ('taube', 'taube_weiss_flug02'), ('taubegrau', 'taube_grau_steh00'), ('taubenhaus', 'bau_taubenhaus'), ('kirschbaum', 'bau_kirschbaum'), ('bogen', 'bau_bogen'), ('pavillon', 'bau_pavillon'), ('vogel', 'bau_vogel'), ('knoedel', 'knoedel_sitz01'), ('kruemel', 'kruemel_sitz01')): deko(n, d)
# App-Symbol
S = Image.open(os.path.join(B, 'symbol.png')).convert('RGB'); I = os.path.join(APP, 'public', 'icons'); os.makedirs(I, exist_ok=True); S.resize((4096, 4096), Image.LANCZOS).save(os.path.join(HIER, 'symbol-4096.jpg'), quality=93); s = lambda n: S.resize((n, n), Image.LANCZOS)
s(1024).save(os.path.join(APP, 'assets', 'icon.png')); s(96).save(os.path.join(APP, 'assets', 'favicon.png')); s(512).save(os.path.join(HIER, '..', 'site', 'icon.png'))
from PIL import ImageDraw
m = Image.new('L', (1200, 1200)); ImageDraw.Draw(m).ellipse((0, 0, 1199, 1199), fill=255); sp = s(1200); sp.putalpha(m); sp.resize((400, 400), Image.LANCZOS).save(os.path.join(APP, 'assets', 'splash.png'))
for f in os.listdir(I):
    if f.endswith('.png'): p = os.path.join(I, f); n = Image.open(p).width; s(n).save(p)
for a in auftrag: a.result()
print('Garten:', sum(os.path.getsize(f) for f in glob.glob(Z + '/*')) // 1024, 'KB,', len(os.listdir(Z)), 'Dateien; Karte', K.size)
