# python3 tools/addatk.py 図鑑の攻撃の1つめ "通常の技,…" "上級の技,…" → js/monsters.js の attacks に足す(上級は【上級】をつける)
import sys, re
first, nor, hard = sys.argv[1], sys.argv[2], sys.argv[3]
p = 'js/monsters.js'; s = open(p).read()
i = s.index("attacks: ['" + first + "'"); j = s.index("],", i)
add = [x for x in nor.split(',') if x] + ['【上級】' + x for x in hard.split(',') if x]
s = s[:j] + ', ' + ', '.join("'" + x + "'" for x in add) + s[j:]
open(p, 'w').write(s); print('ok', len(add))
