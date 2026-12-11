# 4列×3段(など)に並んだ素材の絵を、マスごとに切り出す: python3 tools/cut_sheet.py 絵.png 出力先 名前1,名前2,… [列数 段数] [最大幅]
# 名前の先頭に ! を付けると左右反転して保存(三日月のふくらみを右にそろえるときなど)。名前が - のマスは捨てる
import sys, os
import numpy as np
from PIL import Image
src, out, names = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
cols, rows = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (4, 3)
mw = int(sys.argv[6]) if len(sys.argv) > 6 else 360
im = Image.open(src).convert('RGBA'); W, H = im.size; os.makedirs(out, exist_ok=True)
for i, n in enumerate(names):
  if n == '-': continue
  c = np.array(im.crop(((i % cols) * W // cols, (i // cols) * H // rows, (i % cols + 1) * W // cols, (i // cols + 1) * H // rows)))
  c[..., 3] = np.where(c[..., 3] < 14, 0, c[..., 3])  # うすい背景のにじみを消す
  ys, xs = np.nonzero(c[..., 3] > 14)
  if not len(xs): print('空', n); continue
  t = Image.fromarray(c[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5])
  if n.startswith('!'): n = n[1:]; t = t.transpose(Image.FLIP_LEFT_RIGHT)
  if t.width > mw: t = t.resize((mw, round(t.height * mw / t.width)), Image.LANCZOS)
  t.save(os.path.join(out, n + '.png')); print(n, t.size)
