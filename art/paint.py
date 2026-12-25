"""把 scenes.js 畫出來的四層（背景、背景的光、人物、前面的光）變成水彩加鉛筆線的插圖。python3 paint.py 來源資料夾 輸出資料夾 [代號...]"""
import sys, os, glob, numpy as np, cv2
from PIL import Image
src, dst, *ids = sys.argv[1:]; os.makedirs(dst, exist_ok=True)
ids = ids or sorted({os.path.basename(p)[:-6] for p in glob.glob(f'{src}/*-b.png')})
rng = np.random.default_rng(7); W, H = 1440, 1800
def noise(s, seed):   # 平滑雜訊，s 是大小
    r = np.random.default_rng(seed); return cv2.resize(r.random((max(2, int(H / s) + 2), max(2, int(W / s) + 2)), np.float32), (W, H), interpolation=cv2.INTER_CUBIC) * 2 - 1
def load(p): return cv2.imread(p, cv2.IMREAD_UNCHANGED)
gy, gx = np.mgrid[0:H, 0:W].astype(np.float32)
def wobble(im, a, s, seed, border=cv2.BORDER_REPLICATE): return cv2.remap(im, gx + noise(s, seed) * a, gy + noise(s, seed + 50) * a, cv2.INTER_LINEAR, borderMode=border)
paper = np.clip(noise(3.2, 1) * .5 + noise(7, 2) * .35 + noise(1.6, 3) * .4, -1, 1); paper = cv2.GaussianBlur(paper, (0, 0), .8)
flow = noise(210, 4) * .5 + noise(90, 5) * .32 + noise(36, 6) * .18
def kuwahara(im, r):   # 四個方向裡挑最平的那塊，顏色會變成一筆一筆的
    f = im.astype(np.float32); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); k = r + 1; best = None
    for ax, ay in ((0, 0), (r, 0), (0, r), (r, r)):
        an = (ax, ay); m = cv2.boxFilter(f, -1, (k, k), anchor=an, borderType=cv2.BORDER_REFLECT); v = cv2.boxFilter(g * g, -1, (k, k), anchor=an, borderType=cv2.BORDER_REFLECT) - cv2.boxFilter(g, -1, (k, k), anchor=an, borderType=cv2.BORDER_REFLECT) ** 2
        best = (m, v) if best is None else (np.where((v < best[1])[..., None], m, best[0]), np.minimum(v, best[1]))
    return np.clip(best[0], 0, 255).astype(np.uint8)
def paint(im, seed, r, rough):
    p = kuwahara(kuwahara(wobble(im, rough, 34, seed), r), max(2, r // 2)).astype(np.float32) / 255
    g = cv2.GaussianBlur(cv2.cvtColor((p * 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.6); e = np.hypot(cv2.Sobel(g, -1, 1, 0), cv2.Sobel(g, -1, 0, 1)); e = np.clip(cv2.GaussianBlur(e, (0, 0), 1.4) / 95, 0, 1)
    d = 1 + flow * .3 + paper * .13 + e * .5   # 顏料濃淡：大塊的水痕、紙紋、色塊邊緣積得比較深
    return p ** d[..., None], e
def pencil(e, seed, a): return np.clip(np.clip(e * 1.5 - .28, 0, 1) * (.62 + .5 * noise(26, seed)) * (.8 + .5 * paper), 0, 1) * a
def over(im, x): a = x[..., 3:].astype(np.float32) / 255; return im * (1 - a) + x[..., :3].astype(np.float32) / 255 * a
INK = np.array([74, 44, 62], np.float32) / 255
for id in ids:
    b, f, x, mid = (load(f'{src}/{id}-{k}.png') for k in 'bfxm'); seed = sum(map(ord, id))
    bg, e = paint(b[..., :3], seed, 11, 3.4); bg = bg * (1 - pencil(e, seed + 9, .55)[..., None]) + INK * pencil(e, seed + 9, .55)[..., None]
    f = wobble(f, 1.7, 26, seed + 20, cv2.BORDER_CONSTANT); a = f[..., 3:].astype(np.float32) / 255; ch = f[..., :3].astype(np.float32) / 255
    ch = np.clip(ch, 0, 1) ** (1 + flow * .22 + paper * .16)[..., None]
    im = over(bg, wobble(mid, 1.6, 26, seed + 40, cv2.BORDER_CONSTANT)); im = im * (1 - a) + ch * a
    im = over(im, wobble(x, 1.6, 26, seed + 30, cv2.BORDER_CONSTANT))
    # 四周留白：顏料到邊邊就沒了，邊線不整齊
    m = 46 + noise(120, seed + 1) * 16 + noise(28, seed + 2) * 9 + noise(9, seed + 3) * 4; d = np.minimum(np.minimum(gx, W - 1 - gx), np.minimum(gy, H - 1 - gy)); k = np.clip((d - m) / 5, 0, 1); rim = np.exp(-((d - m - 7) / 6) ** 2) * k
    PAPER = np.array([232, 244, 250], np.float32) / 255 * (1 + paper[..., None] * .018); im = np.clip(im, 0, 1) ** (1 + rim * .5)[..., None]; im = PAPER * (1 - k[..., None]) + im * k[..., None]
    out = cv2.resize((np.clip(im, 0, 1) * 255).astype(np.uint8), (720, 900), interpolation=cv2.INTER_AREA); Image.fromarray(out[..., ::-1]).save(f'{dst}/{id}.webp', quality=80, method=6); print(id, os.path.getsize(f'{dst}/{id}.webp') // 1024, 'KB')
