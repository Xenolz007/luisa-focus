"""Sucht das dunkelgrüne Symbol von Isi Focus im Bild und gibt seine Mitte in Prozent aus. Maestro sieht die Namen auf dem Homescreen nicht."""
import sys
from PIL import Image
b = Image.open(sys.argv[1]).convert('RGB'); w, h = 100, round(100 * b.height / b.width); k = b.resize((w, h))
gruen = lambda p: p[1] > p[0] + 18 and p[1] > p[2] + 4 and p[1] < 120
felder = {}
for y in range(h):
    for x in range(w):
        if gruen(k.getpixel((x, y))): felder.setdefault((min(3, x * 4 // w), y * 18 // h), []).append((x, y))
bestes = max(felder.values(), key=len, default=[])
if len(bestes) < 25: sys.exit(f'Symbol nicht gefunden ({len(bestes)} Punkte)')
x = sum(p[0] for p in bestes) / len(bestes); y = sum(p[1] for p in bestes) / len(bestes)
print(f'-e X={round(100 * x / w)} -e Y={round(100 * y / h)}')
