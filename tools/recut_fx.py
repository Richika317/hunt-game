# 技のエフェクトの一枚絵を「つながった絵のまとまり」ごとに切り直す(マスで切ると、はみ出した所が切れたり、となりの絵のかけらが入ったりするため)
# 使い方: python3 tools/recut_fx.py tools/fx/fx_gs.png gs [haze] [列 段]
#   今の assets/fx/<頭>_*.png が元の絵のどのマスか(左右反転か)を、前と同じ切り方でぴったり合う所を探して決め、
#   そのマスに中心がある絵のまとまりで切り直す。haze を付けると、うすい白いもやを消す。前の絵は tools/fx_orig に残す。
import sys, os, glob, shutil
import numpy as np
from PIL import Image
from scipy import ndimage
args = [x for x in sys.argv[1:]]
src, pre = args[0], args[1]; haze = 'haze' in args; nums = [int(x) for x in args[2:] if x.isdigit()]
cols, rows = (nums[0], nums[1]) if len(nums) >= 2 else (4, 3)
raw = np.array(Image.open(src).convert('RGBA')); H, W = raw.shape[:2]
def oldcut(i):  # 前の切り方(cut_sheet.py)と同じ
    c = raw[(i // cols) * H // rows:(i // cols + 1) * H // rows, (i % cols) * W // cols:(i % cols + 1) * W // cols].copy()
    c[..., 3] = np.where(c[..., 3] < 14, 0, c[..., 3]); ys, xs = np.nonzero(c[..., 3] > 14)
    t = Image.fromarray(c[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5])
    if t.width > 360: t = t.resize((360, round(t.height * 360 / t.width)), Image.LANCZOS)
    return t
a = raw.astype(np.float32)
if haze:  # うすい白いもや(色が白っぽく、不透明度が低い所)を消す
    sat = a[..., 0] - a[..., 2]; al = a[..., 3]; pale = sat < 50
    a[..., 3] = np.where(pale & (al < 150), 0, np.where(pale & (al < 215), al * (al - 150) / 65, al))
a = a.astype(np.uint8); m = a[..., 3] > 24
lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=6))
cent = ndimage.center_of_mass(m, lab, range(1, n + 1)); size = ndimage.sum(m, lab, range(1, n + 1))
def newcut(i):
    cx0, cy0 = (i % cols) * W / cols, (i // cols) * H / rows
    ids = [k + 1 for k, (cy, cx) in enumerate(cent) if size[k] > 60 and cx0 <= cx < cx0 + W / cols and cy0 <= cy < cy0 + H / rows]
    sel = np.isin(lab, ids) & m; ys, xs = np.nonzero(sel)
    if not len(xs): return None  # まとまりが見つからないマスは今のまま
    y0, y1, x0, x1 = max(0, ys.min() - 4), ys.max() + 5, max(0, xs.min() - 4), xs.max() + 5
    c = a[y0:y1, x0:x1].copy(); c[~sel[y0:y1, x0:x1]] = 0
    t = Image.fromarray(c)
    if t.width > 360: t = t.resize((360, round(t.height * 360 / t.width)), Image.LANCZOS)
    return t
olds = [oldcut(i) for i in range(cols * rows)]
os.makedirs('tools/fx_orig', exist_ok=True)
for p in sorted(glob.glob(f'assets/fx/{pre}_*.png')):
    keep = 'tools/fx_orig/' + os.path.basename(p)
    if not os.path.exists(keep): shutil.copy(p, keep)
    cur = np.array(Image.open(keep).convert('RGBA'), dtype=np.int16); best = None
    for i, o in enumerate(olds):
        for fl in (0, 1):
            oo = o.transpose(Image.FLIP_LEFT_RIGHT) if fl else o
            if oo.size != (cur.shape[1], cur.shape[0]): continue
            d = np.abs(np.array(oo, dtype=np.int16) - cur).mean()
            if best is None or d < best[0]: best = (d, i, fl)
    if not best or best[0] > 3: print('見つからない', os.path.basename(p), best); continue
    d, i, fl = best; t = newcut(i)
    if t is None: print('そのまま', os.path.basename(p)); continue
    t = t.transpose(Image.FLIP_LEFT_RIGHT) if fl else t
    t.save(p); print(os.path.basename(p), 'マス', i, '反転' if fl else '', t.size)
