# The ground as a height map seen from above, read from the nearness map of a picture (see relief.py).
# python ground.py DIR NAME MASK.png : MASK is white where a solid piece (tower, wall, bridge ...) hides the ground.
# Writes NAME-ground.bin (heights, uint16, 1/256 m above LOW) and NAME-ground.jpg (its color where the picture does not show it).
import sys, numpy as np, cv2
from scipy.ndimage import median_filter, gaussian_filter, percentile_filter
D, NAME, MASK = sys.argv[1:4]; PW, PH, F, G = 2000, 1125, 1545., (770, 434); SC = 1.8 * F; P = np.arctan((PH / 2 - 400) / F); c, s = np.cos(P), np.sin(P)
X0, X1, Z0, Z1, CELL, LOW = -90., 96., -206., -20., .6, -80.; NX, NZ = int((X1 - X0) / CELL) + 1, int((Z1 - Z0) / CELL) + 1
read = lambda f: np.fromfile(f, '<u2').astype('f4')[:G[0] * G[1]].reshape(G[1], G[0]) / 512
# where trees were lifted out, the nearness comes from the picture without them, brought to the same scale
near, bare, gone = read(f'{D}/{NAME}.bin'), read(f'{D}/{NAME}c.bin'), cv2.resize(cv2.imread(f'{D}/{NAME}-treemask.png', 0), G, interpolation=cv2.INTER_AREA); gone = cv2.dilate(gone, np.ones((7, 7), 'u1')) > 8
q = np.log(near / bare); w = ((~gone) & (np.abs(q) < .3)).astype('f4'); q = cv2.GaussianBlur(q * w, (0, 0), 12) / np.maximum(cv2.GaussianBlur(w, (0, 0), 12), 1e-4); near = np.where(gone, bare * np.exp(q), near); img = cv2.imread(f'{D}/{NAME}-clean.jpg')
W, H = G[0] * 2, G[1] * 2; n = cv2.resize(near, (W, H), interpolation=cv2.INTER_NEAREST); n = np.where(np.abs(cv2.resize(near, (W, H)) / n - 1) < .012, cv2.resize(near, (W, H)), n)
col = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA).astype('f4'); m = cv2.dilate(cv2.resize(cv2.imread(MASK, 0), (W, H)), np.ones((9, 9), 'u1')) > 20
u, v = np.meshgrid((np.arange(W) + .5) / W * PW, (np.arange(H) + .5) / H * PH); dep = SC / n; a = (u - PW / 2) / F * dep; b = (PH / 2 - v) / F * dep; x, y, z = a, b * c - dep * s, -b * s - dep * c
odd = np.zeros((G[1], G[0]), 'u1')
for x0, y0, x1, y1 in {'p8': [(1322, 212, 1378, 332), (1280, 290, 1400, 445), (1690, 180, 1870, 335)]}.get(NAME, []): odd[int(y0 / PH * G[1]):int(y1 / PH * G[1]), int(x0 / PW * G[0]):int(x1 / PW * G[0])] = 1  # thin near things the nearness map misses
lim = np.where((np.arange(G[0]) + .5) / G[0] * PW > 1190, 17.6, 15.4).astype('f4')[None] * np.ones((G[1], 1), 'f4')  # what is farther than this belongs to the backdrop
L = np.log(near); K3 = np.ones((3, 3), 'u1'); edge = cv2.resize(((cv2.dilate(L, K3) - cv2.erode(L, K3)) > np.where(near > 34, .09, .03)).astype('u1'), (W, H), interpolation=cv2.INTER_NEAREST) > 0  # smeared borders between near and far
ok = ~m & ~edge & (cv2.resize(odd, (W, H), interpolation=cv2.INTER_NEAREST) == 0) & (n > cv2.resize(lim, (W, H)) - 2.2 * (u < 1190)) & (z > Z0) & (z < Z1)
i = np.round((x - X0) / CELL).astype(int); j = np.round((z - Z0) / CELL).astype(int); ok &= (i >= 0) & (i < NX) & (j >= 0) & (j < NZ); k = (j * NX + i)[ok]; yy = y[ok]; o = np.lexsort((yy, k)); k, yy, cc = k[o], yy[o], col[ok][o]
cells, first, cnt = np.unique(k, return_index=True, return_counts=True); pick = first + (cnt * .72).astype(int); h = np.full(NX * NZ, np.nan, 'f4'); h[cells] = yy[pick]
rgb = np.zeros((NX * NZ, 3), 'f4'); top = first + cnt - 1; rgb[cells] = np.add.reduceat(cc, first) / cnt[:, None]; h = h.reshape(NZ, NX); rgb = rgb.reshape(NZ, NX, 3)
# how high the ground may be without hiding something the picture shows farther away
gx, gz = np.meshgrid(X0 + np.arange(NX) * CELL, Z0 + np.arange(NZ) * CELL); kd = cv2.resize(cv2.imread(MASK.replace('mask', 'deep')), (W, H), interpolation=cv2.INTER_NEAREST).astype('f4'); kd = np.where(kd[..., 0] > 250, (kd[..., 2] * 256 + kd[..., 1]) / 100, 0)  # how far the solid pieces are
view = np.where(kd > 5, kd, dep); far = np.maximum.accumulate(view[::-1], 0)[::-1]
farkit = np.maximum.accumulate(kd[::-1], 0)[::-1]
def bound(h0, far=far, tol=1.012):
    d = -(h0 * s + gz * c); U = PW / 2 + gx / d * F; ci = np.clip((U / PW * W).astype(int), 0, W - 1); lo = np.zeros(d.shape, int); hi = np.full(d.shape, H)  # last row still showing something farther
    for _ in range(11): mid = (lo + hi) // 2; g = far[np.minimum(mid, H - 1), ci] > d * tol; lo = np.where(g, mid, lo); hi = np.where(g, hi, mid)
    V = (lo + 1) / H * PH; B = (PH / 2 - V) / F * d; out = B * c - d * s; out = np.where(lo >= H - 2, out - 1.5, out); return np.where((U < 0) | (U > PW), 1e3, out)
# places the picture hides but which must be there: the yard behind the front wall, the yard of the upper fort
for poly, lev in [([(-36, -92.5), (-27, -90), (-17.5, -87.4), (-7.4, -84.2), (-1.8, -90.6), (4, -92.5), (9, -100.5), (4, -103), (-6, -98), (-20, -97.5), (-30, -98), (-35, -99)], -28.6), ([(-24, -131), (-9, -126), (6, -126), (15, -131), (12, -146), (-22, -146)], -.4), ([(38, -141), (74, -141), (74, -160), (38, -160)], 4)]:
    a = np.zeros((NZ, NX), 'u1'); cv2.fillPoly(a, [np.array([[round((p - X0) / CELL), round((q - Z0) / CELL)] for p, q in poly], 'i4')], 1); w = (a > 0) & (np.isnan(h) | (h > lev + (1.2 if lev < 1 else 5)) | (np.abs(h - lev) < (3.4 if lev < -20 else 0))); h[w] = lev if lev > -20 else (lev - 3.2 * np.clip((gz + 91.5) / 3.5, 0, 1))[w]
known = ~np.isnan(h); seen = known.copy(); med = median_filter(np.where(known, h, 0), 3); lone = np.abs(med - np.where(known, h, 0)) > 3; h[known & lone & (cv2.blur(known.astype('f4'), (3, 3)) > .8)] = med[known & lone & (cv2.blur(known.astype('f4'), (3, 3)) > .8)]
def spread(val, know, clamp=None, steps=(32, 16, 8, 4, 2, 1)):  # fill the unknown like a stretched skin, from coarse to fine
    out = None
    for q in steps:
        A = val[::q, ::q] if q == 1 else None
        if q > 1: w = cv2.resize(know.astype('f4'), (max(2, NX // q), max(2, NZ // q)), interpolation=cv2.INTER_AREA); A = cv2.resize(np.where(know if val.ndim == 2 else know[..., None], val, 0).astype('f4'), (w.shape[1], w.shape[0]), interpolation=cv2.INTER_AREA); A = A / np.maximum(w, 1e-6)[(...,) + (None,) * (val.ndim - 2)]; K = w > .02
        else: K = know
        sh = (A.shape[1], A.shape[0]); cur = np.full_like(A, np.mean(A[K], 0)) if out is None else cv2.resize(out, sh); C = None if clamp is None else cv2.resize(clamp.astype('f4'), sh, interpolation=cv2.INTER_NEAREST); K3 = K if val.ndim == 2 else K[..., None]
        for _ in range(160):
            cur = np.where(K3, A, cur); cur = cv2.blur(cur, (3, 3), borderType=cv2.BORDER_REPLICATE)
            if C is not None: cur = np.minimum(cur, C)
        out = np.where(K3, A, cur)
    return out.astype('f4')
w = np.nan_to_num(h); kb = bound(w, farkit, 1.004); kb = bound(np.minimum(w, kb), farkit, 1.004); h = np.where(known, np.minimum(h, np.maximum(kb - .1, h - 9)), h); h0 = spread(np.nan_to_num(h), known); ub = bound(h0); ub = bound(np.minimum(h0, ub)); ub = np.where(known, 1e3, ub); full = spread(np.nan_to_num(h), known, ub - .15)
full = np.where(known, full, gaussian_filter(full, 1.)); full = np.minimum(full, np.where(known, 1e3, ub)); rough = gaussian_filter(np.random.RandomState(4).randn(NZ, NX), 1.6) * 1.1; full = np.where(known, full, full + np.minimum(0, rough) * np.minimum(1, cv2.distanceTransform((~known).astype('u1'), 2, 3) / 4))
for _ in range(2): full = np.minimum(full, np.maximum(bound(full, farkit, 1.004) - .1, full - 6))
a = np.zeros((NZ, NX), 'u1'); cv2.fillPoly(a, [np.array([[round((p - X0) / CELL), round((q - Z0) / CELL)] for p, q in [(-37, -92), (-36, -87.5), (-7, -78), (-4, -81.5), (4.5, -88), (4, -92), (-1.6, -90.4), (-7.4, -85), (-17.5, -88), (-27, -91)]], 'i4')], 1); full = np.where((a > 0) & (NAME == 'p8'), np.minimum(full, -31.4), full)  # nothing rises over the front wall
color = spread(rgb, seen & (rgb.sum(-1) > 0)); np.clip((full - LOW) * 256, 0, 65535).astype('<u2').tofile(f'{D}/{NAME}-ground.bin'); cv2.imwrite(f'{D}/{NAME}-ground.jpg', np.clip(color, 0, 255).astype('u1'), [1, 90]); print(NX, NZ, 'seen', round(float(seen.mean()), 3), 'height', full.min(), full.max())
g = np.gradient(full, CELL); sh = np.clip(.75 - .35 * g[1] + .35 * g[0], .15, 1.3)[..., None]; cv2.imwrite(f'{D}/ground-view.jpg', np.hstack([np.clip(color * sh, 0, 255), np.clip(cv2.applyColorMap(np.clip((full + 45) * 3.2, 0, 255).astype('u1'), 2) * sh, 0, 255)]).astype('u1').repeat(3, 0).repeat(3, 1))

# where the ground's picture is only a guess: under and around the buildings, and where trees and people were painted out (blue, for the page)
fm = cv2.dilate((cv2.resize(cv2.imread(MASK, 0), (1000, 562), interpolation=cv2.INTER_AREA) > 40).astype('u1') * 255, np.ones((13, 13), 'u1')); tm = cv2.dilate((cv2.resize(cv2.imread(f'{D}/{NAME}-treemask.png', 0), (1000, 562), interpolation=cv2.INTER_AREA) > 40).astype('u1') * 255, np.ones((5, 5), 'u1'))
fo = np.zeros((281, 500, 3), 'u1'); fo[..., 0] = cv2.resize(cv2.GaussianBlur(np.maximum(fm, tm), (0, 0), 3), (500, 281), interpolation=cv2.INTER_AREA); cv2.imwrite(f'{D}/{NAME}-fill.png', fo)

# what lies far away, with everything near taken out and its surroundings run on behind it
ex = cv2.dilate(((near > lim) | (odd > 0) | (cv2.resize(cv2.imread(MASK, 0), G, interpolation=cv2.INTER_AREA) > 10)).astype('u1'), np.ones((7, 7), 'u1')); small = cv2.resize(img, G, interpolation=cv2.INTER_AREA).astype('f4')
def run_on(v, hide):
    o = None
    for q in (64, 32, 16, 8, 4, 2, 1):
        sh = (max(2, G[0] // q), max(2, G[1] // q)); w = cv2.resize(1. - hide, sh, interpolation=cv2.INTER_AREA).astype('f4'); A = cv2.resize(v * (1. - hide)[(...,) + (None,) * (v.ndim - 2)], sh, interpolation=cv2.INTER_AREA); W = w if v.ndim == 2 else w[..., None]; A = A / np.maximum(W, 1e-5); K = W > .3; o = np.where(K, A, 0) + np.where(K, 0, A[w > .3].mean(0)) if o is None else cv2.resize(o, sh)
        for _ in range(60): o = cv2.blur(np.where(K, A, o), (3, 3), borderType=cv2.BORDER_REPLICATE)
        o = np.where(K, A, o)
    return o.astype('f4')
fn = np.clip(run_on(np.minimum(near, 15.4), ex), 8, 15.4); fc = run_on(small, ex); cloud = sum(cv2.resize(np.random.RandomState(k).randn(4 * 2 ** k, 7 * 2 ** k).astype('f4'), G, interpolation=cv2.INTER_CUBIC) * .5 ** k for k in range(5)); deepin = np.clip(cv2.distanceTransform(ex, 2, 3) / 26, 0, 1)[..., None]; fc = fc * (1 - .72 * deepin) + .72 * deepin * (np.array([200, 196, 188], 'f4') + 9 * cloud[..., None]); hid = cv2.resize(cv2.GaussianBlur(ex.astype('f4'), (0, 0), 1.2), (2048, 1152))[..., None]; big = cv2.resize(img, (2048, 1152), interpolation=cv2.INTER_AREA); cv2.imwrite(f'{D}/{NAME}-far.jpg', np.clip(big * (1 - hid) + cv2.resize(fc, (2048, 1152)) * hid, 0, 255).astype('u1'), [1, 82]); np.concatenate([near, cv2.GaussianBlur(fn, (0, 0), 11)]).__mul__(512).clip(0, 65535).astype('<u2').tofile(f'{D}/{NAME}-near.bin')
