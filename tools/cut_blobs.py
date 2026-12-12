# 白い背景(または透明)の上に並んだ絵を「つながった絵のまとまり」ごとに切り出す(マスの位置に頼らない)
# python3 tools/cut_blobs.py 絵.png 出力先 名前1,名前2,… [最大幅] [まとめる距離px] [高さをそろえる]
# 名前は左上から右へ、段ごとに並べる。名前が - のものは捨てる。頭に ! をつけると左右反転して保存
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
src, out = sys.argv[1], sys.argv[2]
names = sys.argv[3].split(',')
mw = int(sys.argv[4]) if len(sys.argv) > 4 else 360
gap = int(sys.argv[5]) if len(sys.argv) > 5 and sys.argv[5] != '-' else 0
fixh = int(sys.argv[6]) if len(sys.argv) > 6 else 0
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGBA'); A0 = np.array(im).astype(float)
c = A0[..., :3]; al = A0[..., 3] / 255
if not gap: gap = 18 if al.min() > .9 else 5
if al.min() > .9:  # 白い背景: 白さで透明にする
  d = np.maximum(248 - c.min(2), (c.max(2) - c.min(2)) * 1.2)
  a = np.clip((d - 20) / 26, 0, 1)
else: a = al
mask = a > float(os.environ.get('TH', '.5' if al.min() > .9 else '.9'))
lab, k = ndimage.label(ndimage.binary_dilation(mask, iterations=gap))
objs = ndimage.find_objects(lab)
area = ndimage.sum(mask, lab, range(1, k + 1))
blobs = [[sl[0].start, sl[0].stop, sl[1].start, sl[1].stop, [i + 1], area[i]] for i, sl in enumerate(objs) if area[i] >= 300]
GRID = os.environ.get('GRID')  # 例 4x3: まとまりを「中心がどのマスにあるか」でまとめる(切り口はマスでなく絵の形のまま)
if GRID:
  gc, gr = map(int, GRID.split('x')); H0, W0 = mask.shape; cells = {}
  blobs = [[sl[0].start, sl[0].stop, sl[1].start, sl[1].stop, [i + 1], area[i]] for i, sl in enumerate(objs) if area[i] >= 40]
  ch = H0 / gr; nb = []
  for bb in blobs:  # 上下の2つの絵がくっついていたら、段の境目の近くでいちばん細い所で切り分ける
    r0, r1 = int(bb[0] / ch), int((bb[1] - 1) / ch)
    if r1 > r0 and bb[1] - bb[0] > ch * 1.2:
      li = bb[4][0]; seg = (lab[bb[0]:bb[1], bb[2]:bb[3]] == li) & mask[bb[0]:bb[1], bb[2]:bb[3]]
      yb = int(round((bb[0] + bb[1]) / 2 / ch) * ch) - bb[0]; lo, hi = max(1, yb - int(ch * .3)), min(seg.shape[0] - 1, yb + int(ch * .3))
      cut = lo + int(np.argmin(seg[lo:hi].sum(1))); k2 = lab.max() + 1
      sub = lab[bb[0]:bb[1], bb[2]:bb[3]]; sub[cut:][sub[cut:] == li] = k2
      nb.append([bb[0], bb[0] + cut, bb[2], bb[3], [li], 1]); nb.append([bb[0] + cut, bb[1], bb[2], bb[3], [k2], 1])
    else: nb.append(bb)
  blobs = nb
  for bb in blobs:
    key = (min(gr - 1, int((bb[0] + bb[1]) / 2 / H0 * gr)), min(gc - 1, int((bb[2] + bb[3]) / 2 / W0 * gc)))
    t = cells.get(key)
    if not t: cells[key] = bb
    else: t[0] = min(t[0], bb[0]); t[1] = max(t[1], bb[1]); t[2] = min(t[2], bb[2]); t[3] = max(t[3], bb[3]); t[4] += bb[4]; t[5] += bb[5]
  blobs = [cells[k] for k in sorted(cells)]
elif blobs:
  # 小さいかけら(しずく・散らばった骨など)は、いちばん近い大きなまとまりに入れる
    big = max(b[5] for b in blobs); med = sorted(b[5] for b in blobs)[len(blobs) // 2]
    small = [b for b in blobs if b[5] < med * .12]; blobs = [b for b in blobs if b[5] >= med * .12]
    for sb in small:
      cy, cx = (sb[0] + sb[1]) / 2, (sb[2] + sb[3]) / 2
      dist = lambda b: max(0, b[0] - cy, cy - b[1]) + max(0, b[2] - cx, cx - b[3])
      t = min(blobs, key=dist); t[0] = min(t[0], sb[0]); t[1] = max(t[1], sb[1]); t[2] = min(t[2], sb[2]); t[3] = max(t[3], sb[3]); t[4] += sb[4]
blobs = [tuple(b[:4]) + (b[4],) for b in blobs]
# 段に分ける(上下の重なりで)
blobs.sort(key=lambda b: (b[0] + b[1]) / 2)
rows = []
for b in blobs:
  cy = (b[0] + b[1]) / 2
  for r in rows:
    if r['y0'] - 20 < cy < r['y1'] + 20: r['b'].append(b); r['y0'] = min(r['y0'], b[0]); r['y1'] = max(r['y1'], b[1]); break
  else: rows.append({'y0': b[0], 'y1': b[1], 'b': [b]})
order = [b for r in sorted(rows, key=lambda r: r['y0']) for b in sorted(r['b'], key=lambda b: b[2])]
print('まとまり', len(order), '名前', len(names))
if os.environ.get('DBG'):
  from PIL import ImageDraw
  v = im.convert('RGB'); dr = ImageDraw.Draw(v)
  for i, b in enumerate(order): dr.rectangle([b[2], b[0], b[3], b[1]], outline=(255, 0, 0), width=4); dr.text((b[2] + 6, b[0] + 6), str(i), fill=(255, 0, 0))
  v.thumbnail((900, 900)); v.save(os.environ['DBG'])
for b, n in zip(order, names):
  if n == '-': continue
  y0, y1, x0, x1, li = b
  keep = ndimage.binary_dilation(np.isin(lab[y0:y1, x0:x1], li), iterations=2 + gap // 2)
  aa = a[y0:y1, x0:x1] * keep; cc = c[y0:y1, x0:x1]
  if al.min() > .9: cc = np.clip((cc - (1 - aa[..., None]) * 250) / np.maximum(aa[..., None], .2), 0, 255)
  ys, xs = np.nonzero(aa > .05)
  rgba = np.dstack([cc, aa * 255]).astype(np.uint8)[max(0, ys.min() - 2):ys.max() + 3, max(0, xs.min() - 2):xs.max() + 3]
  t = Image.fromarray(rgba, 'RGBA')
  flip = n.startswith('!'); n = n.lstrip('!'); fh = fixh
  if '@' in n: n, fh = n.split('@'); fh = int(fh)
  if flip: t = t.transpose(Image.FLIP_LEFT_RIGHT)
  if fh: t = t.resize((round(t.width * fh / t.height), fh), Image.LANCZOS)
  elif t.width > mw: t = t.resize((mw, round(t.height * mw / t.width)), Image.LANCZOS)
  t.save(os.path.join(out, n + '.png')); print(n, t.size)
