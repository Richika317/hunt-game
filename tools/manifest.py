# assets の中の画像と音の一覧(assets/manifest.json)を作る。ゲームは最初にこれを全部読み込んでから始まる。
# 画像や音を足したら、必ずこれを実行してから push する: python3 tools/manifest.py
import os, json, hashlib
root = os.path.join(os.path.dirname(__file__), '..')
out = {'img': [], 'audio': [], 'h': {}}  # h: ファイルごとの短い目印(中身が変わると変わる。前に読んだ物と同じなら読み直さない)
# 今は使っていないが、持ち主の絵なので消さずに残してあるフォルダ(読み込まない)
SKIP = ('assets/dragon/', 'assets/dragon2/')
for d, _, fs in os.walk(os.path.join(root, 'assets')):
    for f in sorted(fs):
        p = os.path.relpath(os.path.join(d, f), root).replace(os.sep, '/')
        if p.startswith(SKIP): continue
        if f.endswith(('.png', '.jpg', '.webp')): out['img'].append(p)
        elif f.endswith('.mp3'): out['audio'].append(p)
        else: continue
        out['h'][p] = hashlib.md5(open(os.path.join(d, f), 'rb').read()).hexdigest()[:8]
out['img'].sort(); out['audio'].sort()
json.dump(out, open(os.path.join(root, 'assets', 'manifest.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out['img']), 'images,', len(out['audio']), 'sounds')
