// InBody 報告拍照、健康 App 截圖：全部在手機裡辨識，照片不會傳出去。辨識程式（Tesseract，約 6 MB）第一次用到才下載，放在自己的網站 vendor/ocr
import { readMove, RINGS, solveInbody, within } from './core.js';

const BASE = new URL('../vendor/ocr/', import.meta.url).href;
const load = (lang = 'eng') => import(`${BASE}tesseract.esm.min.js`).then(m => m.default.createWorker(lang, 1, { workerPath: `${BASE}worker.min.js`, corePath: `${BASE}tesseract-core-simd-lstm.wasm.js`, langPath: BASE.slice(0, -1), gzip: true, workerBlobURL: false, cacheMethod: 'none' }));

// 把照片整理成白底黑字：縮到好讀的大小、除掉陰影、擦掉長條和格線（黏在數字旁邊會害它讀錯）
async function clean(file) {
  const img = await createImageBitmap(file, { resizeWidth: 2200, resizeQuality: 'high' }).catch(() => { throw Object.assign(new Error('img'), { say: '這個檔案打不開，換一張照片' }); }), k = Math.min(2, 2200 / Math.max(img.width, img.height)), W = Math.round(img.width * k), H = Math.round(img.height * k), cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, H); img.close?.();
  const d = x.getImageData(0, 0, W, H), p = d.data, g = new Uint8ClampedArray(W * H), sum = new Float64Array((W + 1) * (H + 1)), R = 30, long = Math.round(W * .02);
  for (let y = 0, i = 0; y < H; y++) for (let a = 0, row = 0; a < W; a++, i++) { g[i] = p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11; row += g[i]; sum[(y + 1) * (W + 1) + a + 1] = sum[y * (W + 1) + a + 1] + row; }
  const v = new Uint8ClampedArray(W * H), runs = [];
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1), A = y0 * (W + 1), B = y1 * (W + 1); let from = -1;
    for (let a = 0; a <= W; a++) {
      let c = 255; if (a < W) { const x0 = Math.max(0, a - R), x1 = Math.min(W, a + R + 1); c = v[y * W + a] = g[y * W + a] / Math.max(1, (sum[B + x1] - sum[A + x1] - sum[B + x0] + sum[A + x0]) / ((x1 - x0) * (y1 - y0))) * 235; }
      if (c < 150) { if (from < 0) from = a; } else if (from >= 0) { if (a - from > long) runs.push([y, from, a]); from = -1; }
    }
  }
  for (const [y, a, b] of runs) for (let r = Math.max(0, y - 3); r <= Math.min(H - 1, y + 3); r++) v.fill(255, r * W + Math.max(0, a - 4), r * W + Math.min(W, b + 4));
  for (let i = 0; i < v.length; i++) p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v[i];
  x.putImageData(d, 0, 0); return cv;
}

// 用兩種方式各讀一次，數字對得起來才回傳；對不起來就是 null
export async function readReport(file) {
  const cv = await clean(file), w = await load(), out = [];
  try { for (const mode of ['11', '6']) { await w.setParameters({ tessedit_pageseg_mode: mode }); const { data } = await w.recognize(cv, {}, { text: true, blocks: true }); out.push({ text: data.text, words: (data.blocks || []).flatMap(b => b.paragraphs).flatMap(q => q.lines).flatMap(l => l.words).map(({ text: t, bbox: b }) => ({ t, x: (b.x0 + b.x1) / 2 / cv.height, y: (b.y0 + b.y1) / 2 / cv.height })) }); } } finally { w.terminate(); }   // 很吃記憶體，讀完就關掉
  return solveInbody(out);
}

// 健康 App 的截圖：字很清楚，不用整理，縮放到差不多 1,080 寬就讀得到。中間隔很開的字拆成兩段，並排的三個數字才不會黏在一起
export async function readHealth(file) {
  const img = await createImageBitmap(file).catch(() => { throw Object.assign(new Error('img'), { say: '這個檔案打不開，換一張圖' }); }), k = Math.min(3, 1080 / img.width), cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) }), x = cv.getContext('2d'), W = cv.width;
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, cv.width, cv.height); img.close?.();
  const run = async () => {
    const w = await load('chi_tra'); let out = null;
    try {
      for (const mode of ['11', '6']) {   // 先當成散開的字讀；三個圈沒讀齊，再當成一整塊讀一次，補上缺的
        await w.setParameters({ tessedit_pageseg_mode: mode }); const { data } = await w.recognize(cv, {}, { text: true, blocks: true }), lines = [];
        for (const l of (data.blocks || []).flatMap(b => b.paragraphs).flatMap(q => q.lines)) { let now = null; for (const { text: t, bbox: b } of l.words) { if (now && b.x0 - now.x1 < (b.y1 - b.y0) * 1.1) { now.t += t; now.x1 = Math.max(now.x1, b.x1); now.y0 = Math.min(now.y0, b.y0); now.y1 = Math.max(now.y1, b.y1); } else lines.push(now = { t, ...b }); } }
        const r = readMove(lines.map(({ t, x0, y0, x1, y1 }) => ({ t, x: x0 / W, y: y0 / W, w: (x1 - x0) / W, h: (y1 - y0) / W })), cv.height / W); out = r && out ? { ...r, ...out, d: out.d || r.d } : out || r; if (out && RINGS.every(k => out[k])) break;
      }
    } finally { w.terminate(); }   // 很吃記憶體，讀完就關掉
    return out;
  };
  return within(run(), 60, '讀太久了，網路可能太慢。先自己填，或等一下再試');
}
