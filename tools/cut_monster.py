# モンスターの全身の元絵1枚を、関節ごとの部品に切り分ける(やり方は docs/monster_cut.md)。
#   python3 tools/cut_monster.py grid 元絵.png        … 座標の目盛りを重ねた絵(/tmp/cut/grid.png)。切り口と関節の点を決めるのに使う
#   python3 tools/cut_monster.py cut  tools/cuts/xxx.json … 切り分けて、部品の絵と rig.json / rig.js を出力先に書く
#                                                      確認用に /tmp/cut/check.png(元絵・組み直し・ずれ・切り口)も作る
# 切り方の指定(json):
# {
#   "src": "元絵.png", "broken": "壊れた姿の元絵.png"(なくてもよい), "out": "assets/xxx",
#   "ground": 地面の y, "center": 体の中心の x(どちらも元絵の px。ゲームではここが足元の原点になる),
#   "parts": { 名前: { "parent": 親の名前 or null, "pivot": [x, y](回る点=切り口の真ん中), "poly": [[x, y], …](切り取る形。親の側へ少し食い込ませる),
#                      "broken": true(壊れた姿の絵からも同じ形で切る), "grp": "head"(部位破壊の部位。壊れたらこの部位の部品が壊れた絵になる) } , … },
#   "copies": [ { "from": ["flN_u", …], "to": ["flF_u", …], "shift": [dx, dy], "scale": .92 } ](奥の脚・奥の翼は手前の部品を少し小さく暗くして使う),
#   "order": [描く順(奥から手前)], "scale": .5(部品を縮めて保存。座標は元絵の px のまま書く)
#   "finish": 1 でかけらと関節のすき間の仕上げをする(関数 finish の説明)。部品の "minus": [形, …] で、入りこんだほかの部品の絵を抜く
#   部品に "dark": true で、前もって少し暗くした絵で描く(奥の脚など)。copies に "dark": 0 で写しを暗くしない(持ち替えた盾など)
# }
# 部品はすべて元絵の座標のまま使うので、角度を全部 0 にすると元絵とぴったり同じになる(check.png で確かめる)。
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = '/tmp/cut'


def load(p):
  return np.array(Image.open(p).convert('RGBA'))


def font(sz):
  for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']:
    if os.path.exists(f): return ImageFont.truetype(f, sz)
  return ImageFont.load_default()


def grid(path):
  im = Image.open(path).convert('RGBA'); w, h = im.size
  step = 50 if max(w, h) < 1200 else 100
  bg = Image.new('RGBA', im.size, (235, 235, 235, 255)); bg.alpha_composite(im)
  d = ImageDraw.Draw(bg); f = font(max(12, w // 90))
  for x in range(0, w, step):
    d.line([(x, 0), (x, h)], fill=(0, 120, 255, 255) if x % (step * 2) == 0 else (0, 120, 255, 110), width=1); d.text((x + 2, 2), str(x), fill=(0, 60, 200, 255), font=f)
  for y in range(0, h, step):
    d.line([(0, y), (w, y)], fill=(255, 60, 0, 255) if y % (step * 2) == 0 else (255, 60, 0, 110), width=1); d.text((2, y + 2), str(y), fill=(200, 40, 0, 255), font=f)
  os.makedirs(OUT, exist_ok=True); bg.convert('RGB').save(OUT + '/grid.png'); print(OUT + '/grid.png', w, h)


def mask_of(poly, w, h):
  m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).polygon([tuple(p) for p in poly], fill=255)
  return np.array(m)


def crop(src, mask, name, outdir):
  a = src.copy(); a[..., 3] = (a[..., 3].astype(np.uint16) * mask // 255).astype(np.uint8)
  ys, xs = np.nonzero(a[..., 3] > 0)
  if len(xs) == 0: sys.exit('部品 ' + name + ' が空です(poly の位置を確かめる)')
  x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
  Image.fromarray(a[y0:y1, x0:x1]).save(os.path.join(outdir, name + '.png'))
  return int(x0), int(y0), int(x1 - x0), int(y1 - y0)


# 仕上げ(2.22。json に "finish": 1 を書いた物だけ):
#  1. 本体から離れた小さなかけらを、くっついている正しい部品へ移す(動いたときに宙に浮かないように)
#  2. 関節のすき間を防ぐ: 親子の境目で、下に描く方の部品へ、上の部品の絵を少しだけ写して下に敷く。
#     どの角度まで開いてもよいかは "open"(ラジアン。全体、または部品ごと)。止まっている姿は元絵と同じまま
def finish(S, src, M, k):
  import cv2
  al = src[..., 3] > 30; R = {n: m > 0 for n, m in M.items()}; ell = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
  for n in list(R):
    if S['parts'][n].get('keep'): continue
    c, lab, st, _ = cv2.connectedComponentsWithStats((R[n] & al).astype(np.uint8), connectivity=8)
    if c <= 2: continue
    big = 1 + int(np.argmax(st[1:, 4]))
    near = cv2.dilate((lab == big).astype(np.uint8), ell(2)) > 0
    for i in range(1, c):
      if i == big or st[i, 4] > max(60, .12 * st[big, 4]) and st[i, 4] > 700 * k * k: continue
      bit = lab == i; R[n] &= ~(cv2.dilate(bit.astype(np.uint8), ell(2)) > 0) | near  # いったん外す
      rim = cv2.dilate(bit.astype(np.uint8), ell(3)) > 0; score = {m: int((R[m] & al & rim & ~bit).sum()) for m in R if m != n}
      if any((R[m] & bit).sum() > .8 * bit.sum() for m in R if m != n): continue  # もうほかの部品にも入っている
      to = max(score, key=score.get)
      if score[to]: R[to] = R[to] | bit
      else: R[min((m for m in R if (R[m] & al).any()), key=lambda m: cv2.distanceTransform((~(R[m] & al)).astype(np.uint8), cv2.DIST_L2, 5)[bit].min())] |= bit
  out = {n: m.copy() for n, m in R.items()}; order = S['order']; yy, xx = np.mgrid[0:al.shape[0], 0:al.shape[1]].astype(np.float32)
  for n, P in S['parts'].items():
    p = P.get('parent')
    if not p or p not in R or n not in order or p not in order: continue
    lo, hi = (n, p) if order.index(n) < order.index(p) else (p, n)
    A, B = R[lo] & al, R[hi] & al
    if not A.any() or not B.any(): continue
    seam = B & (cv2.dilate(A.astype(np.uint8), ell(2)) > 0)
    if not seam.any(): continue
    px, py = P['pivot']; r = np.hypot(xx - px, yy - py); th = P.get('open', S.get('open', .6))
    if not th: continue
    d = cv2.distanceTransform((~A).astype(np.uint8), cv2.DIST_L2, 5); rm = min(r[seam].max(), P.get('reach', S.get('reach', 200)) * k) + 4
    ext = B & ~A & (d < th * r + 3) & (r < rm)
    c, lab = cv2.connectedComponents((ext | A).astype(np.uint8), connectivity=4)  # 下の部品とつながっている所だけ
    keep = np.unique(lab[A]); out[lo] |= ext & np.isin(lab, keep)
  return {n: (np.where(m, 255, 0)).astype(np.uint8) for n, m in out.items()}


# "fill": [{ "part": 部品, "area": [[x,y]…], "from": [dx, dy] }]: となりの部品の絵が重なって写っている所を、同じ部品の (dx,dy) ずらした所の絵でうめる(from がなければまわりの色でうめる)
def patch(src, n, fill, k):
  a = src
  for F in fill:
    if n not in F['part'].split(): continue
    if a is src: a = src.copy()
    h, w = a.shape[:2]; m = mask_of([[q * k for q in c] for c in F['area']], w, h) > 0; ys, xs = np.nonzero(m)
    if 'from' not in F:  # "from" がないとき: まわりの色でなめらかにうめる
      import cv2
      a[..., :3] = np.where(m[..., None], cv2.inpaint(np.ascontiguousarray(a[..., :3]), cv2.dilate(m.astype(np.uint8), np.ones((5, 5))), 9, cv2.INPAINT_TELEA), a[..., :3]); continue
    dx, dy = F['from']
    a[ys, xs] = src[np.clip(ys + round(dy * k), 0, h - 1), np.clip(xs + round(dx * k), 0, w - 1)]
  return a


def cut(spec_path):
  S = json.load(open(spec_path)); base = os.path.dirname(os.path.abspath(spec_path))
  rp = lambda p: p if os.path.isabs(p) or os.path.exists(p) else os.path.join(base, p)
  src = load(rp(S['src'])); h, w = src.shape[:2]
  brk = load(rp(S['broken'])) if S.get('broken') else None
  if brk is not None and brk.shape != src.shape:  # 壊れた姿の絵の大きさがちがうときは合わせる
    brk = np.array(Image.fromarray(brk).resize((w, h), Image.LANCZOS))
  k = S.get('scale', 1)  # 部品を小さくして保存(座標は元絵の px で書いたまま、ここで縮める)
  if k != 1:
    rs = lambda a: np.array(Image.fromarray(a).resize((round(w * k), round(h * k)), Image.LANCZOS))
    src = rs(src); brk = rs(brk) if brk is not None else None; h, w = src.shape[:2]
    sc = lambda q: [round(q[0] * k, 2), round(q[1] * k, 2)]
    S['ground'] *= k; S['center'] *= k
    for P in S['parts'].values(): P['pivot'] = sc(P['pivot']); P['poly'] = [sc(q) for q in P['poly']]
  outdir = S['out']; os.makedirs(outdir, exist_ok=True)
  for f in os.listdir(outdir):  # 前に切った部品を消してから書く
    if f.endswith('.png'): os.remove(os.path.join(outdir, f))
  rig = {'scale': k, 'w': w, 'h': h, 'ground': S['ground'], 'center': S['center'], 'parts': {}, 'order': S['order']}
  # "seg": [[x0,y0],[x1,y1]] を持つ部品(脚がたくさんある物)は、形を描かずに「いちばん近い骨の線」の画素をもらう。
  #   segw: 線からの最大の距離。形(poly)を持つ部品の中の画素は、線のすぐ近く(core)だけもらう
  SEG = [(n, P) for n, P in S['parts'].items() if P.get('seg')]
  if SEG:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); best = np.full((h, w), 1e9, np.float32); who = np.full((h, w), -1, np.int16)
    for i, (n, P) in enumerate(SEG):
      pts = [[q[0] * k, q[1] * k] for q in P['seg']]  # 折れ線でもよい
      for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        dx, dy = x1 - x0, y1 - y0; L2 = dx * dx + dy * dy or 1
        u = np.clip(((xx - x0) * dx + (yy - y0) * dy) / L2, 0, 1); d = np.hypot(xx - (x0 + u * dx), yy - (y0 + u * dy)) / k
        m = d < best; best[m] = d[m]; who[m] = i
    inbody = np.zeros((h, w), bool)
    for n, P in S['parts'].items():
      if not P.get('seg'): inbody |= np.array(mask_of(P['poly'], w, h)) > 0
  M = {}  # 部品ごとの切り取る形
  for n, P in S['parts'].items():
    if P.get('seg'):
      i = [q[0] for q in SEG].index(n); mm = (who == i) & (best < P.get('segw', 90)) & (~inbody | (best < P.get('core', 26)))
      M[n] = (mm * 255).astype(np.uint8)
    else: M[n] = mask_of(P['poly'], w, h)
  lost = np.zeros((h, w), bool)
  for n, P in S['parts'].items():
    for q in P.get('minus', []):  # ほかの部品の絵が入りこんだ所を抜く
      m = (mask_of([[a * k for a in c] for c in q], w, h) > 0) & (M[n] > 0); M[n][m] = 0; lost |= m
  lost &= src[..., 3] > 0  # 抜いた所がどの部品にもなくなったら、くっついている部品へ渡す
  for m in M.values(): lost &= m == 0
  if lost.any():
    import cv2
    c, lab = cv2.connectedComponents(lost.astype(np.uint8))
    for i in range(1, c):
      bit = lab == i; rim = cv2.dilate(bit.astype(np.uint8), np.ones((5, 5))) > 0
      to = max((n for n in M), key=lambda n: int(((M[n] > 0) & (src[..., 3] > 30) & rim).sum()) if not any(mask_of([[a * k for a in e] for e in q], w, h)[bit].any() for q in S['parts'][n].get('minus', [])) else -1); M[to][bit] = 255
  fill = S.get('fill', [])
  FA, FB = (finish(S, src, M, k), finish(S, brk, M, k) if brk is not None else None) if S.get('finish') else (M, M)
  for n, P in S['parts'].items():
    im, bm = patch(src, n, fill, k), patch(brk, n, fill, k) if brk is not None else None
    x, y, pw, ph = crop(im, FA[n], n, outdir)
    e = {'img': n, 'x': x, 'y': y, 'w': pw, 'h': ph, 'pivot': P['pivot'], 'parent': P.get('parent'), 'grp': P.get('grp')}
    if P.get('dark'): e['dark'] = 1
    if P.get('broken') and brk is not None:
      bx, by, bw, bh = crop(bm, FB[n], n + '_b', outdir); e['b'] = {'img': n + '_b', 'x': bx, 'y': by, 'w': bw, 'h': bh}
    rig['parts'][n] = e
  for C in S.get('copies', []):  # 奥の部品: 手前の部品の絵を、ずらして少し小さく暗くして使う
    s, (dx, dy) = C.get('scale', 1), C.get('shift', [0, 0])
    p0 = rig['parts'][C['from'][0]]['pivot']; o = [p0[0] + dx, p0[1] + dy]  # 拡大縮小は先頭の部品の関節を中心に
    T = lambda q: [o[0] + (q[0] - p0[0]) * s, o[1] + (q[1] - p0[1]) * s]
    for fr, to in zip(C['from'], C['to']):
      F = rig['parts'][fr]; par = F['parent']
      par = C['to'][C['from'].index(par)] if par in C['from'] else S.get('copy_parent', {}).get(to, par)
      e = {'img': F['img'], 'x': F['x'], 'y': F['y'], 'w': F['w'], 'h': F['h'], 'pivot': T(F['pivot']), 'parent': par, 'grp': F.get('grp'), 'dark': C.get('dark', 1),
           'copy': {'s': s, 'from': F['pivot'], 'to': T(F['pivot'])}}
      if 'b' in F: e['b'] = F['b']
      rig['parts'][to] = e
  for n in rig['order']:
    if n not in rig['parts']: sys.exit('order の ' + n + ' が parts にありません')
  json.dump(rig, open(os.path.join(outdir, 'rig.json'), 'w'), ensure_ascii=False, indent=1)
  open(os.path.join(outdir, 'rig.js'), 'w').write('// tools/cut_monster.py が作った(手で直さない)\nexport default ' + json.dumps(rig, ensure_ascii=False) + ';\n')
  check(S, rig, src, outdir)
  print('部品', len(S['parts']), '個 →', outdir)


def check(S, rig, src, outdir):
  # 角度0で組み直した絵(写し部品は除く)と元絵を比べる
  h, w = src.shape[:2]; re = Image.new('RGBA', (w, h), (0, 0, 0, 0))
  for n in rig['order']:
    P = rig['parts'][n]
    if 'copy' in P: continue
    re.alpha_composite(Image.open(os.path.join(outdir, P['img'] + '.png')), (P['x'], P['y']))
  ra = np.array(re); diff = np.abs(ra[..., 3].astype(int) - src[..., 3].astype(int))
  miss = int((diff > 40).sum()); tot = int((src[..., 3] > 40).sum())
  # 4枚並べる: 元絵 / 組み直し / ずれ(赤) / 切り口と関節
  bgc = (90, 110, 80, 255)
  def onbg(a): b = Image.new('RGBA', (w, h), bgc); b.alpha_composite(Image.fromarray(a) if isinstance(a, np.ndarray) else a); return b
  dimg = np.zeros((h, w, 4), np.uint8); dimg[..., 0] = 255; dimg[..., 3] = np.where(diff > 40, 255, 0)
  ov = onbg(src); d = ImageDraw.Draw(ov); f = font(max(11, w // 80))
  cols = [(255, 230, 0), (0, 230, 255), (255, 80, 220), (120, 255, 90), (255, 140, 0), (160, 120, 255)]
  for i, (n, P) in enumerate(S['parts'].items()):
    c = cols[i % len(cols)]; d.line([tuple(p) for p in P['poly'] + P['poly'][:1]], fill=c + (255,), width=max(1, w // 500))
    x, y = P['pivot']; r = max(3, w // 200); d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 255), outline=(0, 0, 0, 255)); d.text((x + r + 1, y - r), n, fill=c + (255,), font=f)
  for n, P in rig['parts'].items():
    if 'copy' in P: x, y = P['pivot']; r = max(3, w // 200); d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 255, 255, 255)); d.text((x + r + 1, y - r), n, fill=(220, 220, 220, 255), font=f)
  gy = S['ground']; d.line([(0, gy), (w, gy)], fill=(255, 255, 255, 200)); d.line([(S['center'], 0), (S['center'], h)], fill=(255, 255, 255, 120))
  sheet = Image.new('RGB', (w * 2, h * 2), (40, 40, 40))
  for k, im in enumerate([onbg(src), onbg(re), onbg(dimg), ov]): sheet.paste(im.convert('RGB'), ((k % 2) * w, (k // 2) * h))
  os.makedirs(OUT, exist_ok=True); sheet.save(OUT + '/check.png')
  print('ずれ', miss, 'px / 全体', tot, 'px(', round(100 * miss / max(1, tot), 2), '%) →', OUT + '/check.png')


if __name__ == '__main__':
  if len(sys.argv) < 3: sys.exit(__doc__ or '使い方は先頭のコメント')
  {'grid': grid, 'cut': cut}[sys.argv[1]](sys.argv[2])
