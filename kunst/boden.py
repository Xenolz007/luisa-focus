# Bodendaten für die Karte (braucht numpy und scipy, läuft außerhalb von Blender). Erzeugt bilder/boden.npz.
import math, numpy as np, plan
from scipy.ndimage import gaussian_filter, distance_transform_edt
G = np.random.default_rng(5); W, T = plan.W, plan.T; nx = ny = 1200
xs = np.linspace(-W / 2 - 5, W / 2 + 5, nx); ys = np.linspace(-T / 2 - 9, T / 2 + 9, ny); art = np.zeros((ny, nx), 'i'); tx, ty, tr = plan.TEICH
for j, y in enumerate(ys):
    for i, x in enumerate(xs):
        if plan.im_beet(x, y): art[j, i] = 2
        elif math.hypot(x - tx, y - ty) < tr + .25: art[j, i] = 3
        elif plan.auf_weg(x, y): art[j, i] = 1
s = (ys[1] - ys[0], xs[1] - xs[0]); d = lambda k, m: np.minimum(distance_transform_edt(art == k, sampling=s), m)
def rausch(g): n = gaussian_filter(G.normal(size=(ny, nx)), g); return n / n.std()
np.savez('bilder/boden.npz', xs=xs, ys=ys, art=art, beet=d(2, .35), teich=d(3, 1.2), weg=d(1, .2), n1=rausch(2), n2=rausch(40))
