# 白い背景の上に並んだ置物の絵(4列×3段など)を、白を抜いて切り出す: python3 tools/cut_props.py 絵.png 出力先 名前1,名前2,… [列 段] [最大幅]
# 名前が - のマスは捨てる。背景のアルファが半端な絵でも、白さで透明にする(背景がちゃんと透明な絵は cut_sheet.py を使う)
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
src, out, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
cols, rows = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (4, 3)
mw = int(sys.argv[6]) if len(sys.argv) > 6 else 360
im = Image.open(src).convert('RGB'); W, H = im.size
for i, n in enumerate(names):
  if n == '-': continue
  c = np.array(im.crop(((i % cols) * W // cols, (i // cols) * H // rows, (i % cols + 1) * W // cols, (i // cols + 1) * H // rows))).astype(float)
  d = np.maximum(248 - c.min(2), (c.max(2) - c.min(2)) * 1.2)  # 白からの離れぐあい
  a = np.clip((d - 20) / 26, 0, 1)
  lab, k = ndimage.label(a > .5)
  if k: sz = ndimage.sum(np.ones_like(a), lab, range(1, k + 1)); keep = np.isin(lab, [j + 1 for j, s in enumerate(sz) if s > 80]); keep = ndimage.binary_dilation(keep, iterations=4); a = a * keep
  ys, xs = np.nonzero(a > .05)
  c = np.clip((c - (1 - a[..., None]) * 250) / np.maximum(a[..., None], .2), 0, 255)  # 縁の白いにじみを取る
  rgba = np.dstack([c, a * 255]).astype(np.uint8)
  t = Image.fromarray(rgba[max(0, ys.min() - 2):ys.max() + 3, max(0, xs.min() - 2):xs.max() + 3], 'RGBA')
  if t.width > mw: t = t.resize((mw, round(t.height * mw / t.width)), Image.LANCZOS)
  t.save(os.path.join(out, n + '.png')); print(n, t.size)
