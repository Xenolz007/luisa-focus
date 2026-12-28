"""Sucht das dunkelgrüne Symbol von Isi Focus im Bild und gibt seine Mitte in Prozent aus. Maestro sieht die Namen auf dem Homescreen nicht."""
import sys
from PIL import Image
b = Image.open(sys.argv[1]).convert('RGB'); w, h = 100, round(100 * b.height / b.width); k = b.resize((w, h))
gruen = lambda p: p[1] > p[0] + 18 and p[1] > p[2] + 4 and p[1] < 120
felder = {}
for y in range(h):
    for x in range(w):
        if gruen(k.getpixel((x, y))): felder.setdefault((min(3, x * 4 // w), y * 18 // h), []).append((x, y))
# Der goldene Phönix gehört dazu, sonst wäre auch das Karten-Widget grün genug.
gold = lambda p: p[0] > 130 and p[0] > p[1] + 25 and p[1] > p[2] + 25
mit_gold = lambda f: sum(gold(k.getpixel((x, y))) for x in range(min(p[0] for p in f), max(p[0] for p in f) + 1) for y in range(min(p[1] for p in f), max(p[1] for p in f) + 1)) >= 4
bestes = max((f for f in felder.values() if len(f) >= 25 and mit_gold(f)), key=len, default=[])
if len(bestes) < 25: sys.exit(f'Symbol nicht gefunden ({len(bestes)} Punkte)')
x = sum(p[0] for p in bestes) / len(bestes); y = sum(p[1] for p in bestes) / len(bestes)
print(f'-e X={round(100 * x / w)} -e Y={round(100 * y / h)}')
