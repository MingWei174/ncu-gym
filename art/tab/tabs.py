"""把 b（底）、a（重點）、g（光）三層變成素描淡彩。ga 是深色紙上的白粉筆，gb 是米色紙上的鉛筆。python3 tabs.py 來源 輸出 [代號...]"""
import sys, os, glob, numpy as np, cv2
from PIL import Image
src, dst, *ids = sys.argv[1:]; os.makedirs(dst, exist_ok=True); ids = ids or sorted({os.path.basename(p)[:-6] for p in glob.glob(f'{src}/*-b.png')})
W, H = 1600, 724
def noise(s, seed): r = np.random.default_rng(seed); return cv2.resize(r.random((int(H / s) + 3, int(W / s) + 3), np.float32), (W, H), interpolation=cv2.INTER_CUBIC) * 2 - 1
def step(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
gy, gx = np.mgrid[0:H, 0:W].astype(np.float32)
def wob(im, a, s, seed): return cv2.remap(im, gx + noise(s, seed) * a, gy + noise(s, seed + 50) * a, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
paper = cv2.GaussianBlur(np.clip(noise(3, 1) * .5 + noise(6, 2) * .35 + noise(1.6, 3) * .45, -1, 1), (0, 0), .7)
# 一個方向的鉛筆線：白雜訊沿著一個角度拉長，再拉開對比。gap 是線和線多寬
def strokes(deg, seed, long=58, gap=1.5):
    D = int(np.hypot(W, H)) + 8; n = np.random.default_rng(seed).random((D, D), np.float32); n = cv2.GaussianBlur(n, (0, 0), sigmaX=long, sigmaY=gap); n = (n - n.mean()) / n.std()
    n += cv2.GaussianBlur(np.random.default_rng(seed + 7).standard_normal((D, D)).astype(np.float32), (0, 0), sigmaX=long * 3, sigmaY=gap * 4) * 2.2
    m = cv2.getRotationMatrix2D((D / 2, D / 2), deg, 1); m[0, 2] += W / 2 - D / 2; m[1, 2] += H / 2 - D / 2; return cv2.warpAffine(n, m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
HATCH = [strokes(38, 11, 30, 1.05), strokes(50, 12, 26, 1.0), strokes(-34, 13, 28, 1.05), strokes(10, 14, 34, 1.0), strokes(78, 15, 24, 1.0)]
def hatch(t, cuts):   # t 越大線越密：每一層先出現淡淡幾筆，再變成一片
    o = np.zeros((H, W), np.float32)
    for h, c in zip(HATCH, cuts): k = np.clip((t - c) / .34, 0, 1); o = 1 - (1 - o) * (1 - step(h, 1.5 - 2.6 * k, 2.3 - 2.3 * k) * np.minimum(1, k * 4) * .6)
    return o
def load(p): return cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
def edge(g, s=1.3): g = cv2.GaussianBlur(g, (0, 0), s); return np.hypot(cv2.Sobel(g, -1, 1, 0), cv2.Sobel(g, -1, 0, 1))
def lum(c): return c[..., 0] * .114 + c[..., 1] * .587 + c[..., 2] * .299
def kuwa(im, r):
    f = (im * 255).astype(np.float32); g = lum(f); k = r + 1; best = None
    for an in ((0, 0), (r, 0), (0, r), (r, r)):
        m = cv2.boxFilter(f, -1, (k, k), anchor=an); v = cv2.boxFilter(g * g, -1, (k, k), anchor=an) - cv2.boxFilter(g, -1, (k, k), anchor=an) ** 2
        best = (m, v) if best is None else (np.where((v < best[1])[..., None], m, best[0]), np.minimum(v, best[1]))
    return np.clip(best[0] / 255, 0, 1)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32) / 255
for id in ids:
    b, a, g = (load(f'{src}/{id}-{k}.png') for k in 'bag'); dark = id[:2] == 'ga'; seed = sum(map(ord, id))
    b = wob(b, 1.6, 30, seed); a = wob(a, 1.3, 30, seed + 5); al = a[..., 3:]; C = b[..., :3]; A = a[..., :3]; L = lum(C); sat = C - L[..., None]
    line = lambda c, k: np.clip(np.clip(edge(lum(c)) * k - .09, 0, 1) * (.72 + .55 * noise(24, seed + 9)) * (.86 + .5 * paper), 0, 1)
    if dark:
        P = rgb('#15102A') * (1 + paper[..., None] * .16); chalk = np.clip(rgb('#DAD4F2') + sat * 1.1, 0, 1); t = np.clip(L * 1.12, 0, 1) ** .82
        out = P * (1 - .6 * t[..., None]) + C * .56 * (1 + paper[..., None] * .24); h = hatch(t, [.17, .33, .5, .66, .8])[..., None] * (.35 + .65 * step(t, .15, .5))[..., None]; out = out * (1 - h * .6) + chalk * h * .6
        e = line(C, 2.6)[..., None]; out = out * (1 - e * .75) + chalk * e * .75
        K = kuwa(A, 5); d = 1 + noise(60, seed + 2)[..., None] * .16 + paper[..., None] * .2; pa = np.clip(K, 0, 1) ** d; hl = hatch(lum(K), [.3, .5, .7, .86, .95])[..., None]; pa = pa * (1 - hl * .2) + np.clip(K * 1.35 + .1, 0, 1) * hl * .2
        e = line(A, 2.2)[..., None]; pa = pa * (1 - e * .5) + np.clip(K * 1.5 + .22, 0, 1) * e * .5; out = out * (1 - al) + pa * al
        ga = g[..., :3] * g[..., 3:]; out = 1 - (1 - np.clip(out, 0, 1)) * (1 - np.clip(ga * (1 + paper[..., None] * .3), 0, 1))
        rim = rgb('#0B0818')
    else:
        P = rgb('#FBF6EC') * (1 + paper[..., None] * .022); t = np.clip((1 - L) * 1.16, 0, 1) ** .9; w = kuwa(C, 7); w = w ** (1 + noise(80, seed + 3)[..., None] * .22 + paper[..., None] * .12); wl = lum(w)[..., None]; w = wl + (w - wl) * .8
        out = P * (1 - (1 - w) * .62); pen = rgb('#4A4258') + sat * .5; h = hatch(t, [.13, .3, .48, .64, .8])[..., None] * (.3 + .7 * step(t, .12, .42))[..., None]; out = out * (1 - h * .56) + pen * h * .56
        e = line(C, 2.8)[..., None]; out = out * (1 - e * .82) + rgb('#3E3548') * e * .82
        K = kuwa(A, 5); d = 1 + noise(70, seed + 2)[..., None] * .2 + paper[..., None] * .14; pa = np.clip(K, 0, 1) ** d; hs = hatch(np.clip(1 - lum(K), 0, 1), [.3, .52, .7, .84, .94])[..., None]; pa = pa * (1 - hs * .24 * (1 - K * .5)); e = line(A, 1.7)[..., None]; pa = pa * (1 - e * .4) + K * .42 * e * .4; ea = edge(al[..., 0], 1.1)[..., None]; out = out * (1 - al) + pa * al; out = out * (1 - np.clip(ea * 1.1 - .1, 0, 1) * (.7 + .5 * noise(22, seed + 12))[..., None] * .34)
        ga = g[..., :3] * g[..., 3:]; out = 1 - (1 - np.clip(out, 0, 1)) * (1 - np.clip(ga, 0, 1))
        rim = rgb('#FBF6EC')
    # 四邊淡出去，像畫在紙上沒有塗滿
    d = np.minimum(np.minimum(gx, W - 1 - gx) * .8, np.minimum(gy, H - 1 - gy)) - 10 - 15 * noise(70, seed + 1) - 8 * noise(18, seed + 4); out = out
    o = cv2.resize((np.clip(out, 0, 1) * 255).astype(np.uint8), (800, 362), interpolation=cv2.INTER_AREA); Image.fromarray(o[..., ::-1]).save(f'{dst}/{id}.webp', quality=82, method=6); print(id, os.path.getsize(f'{dst}/{id}.webp') // 1024, 'KB', end=' ')
