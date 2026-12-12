# モンスターの全モーションをコマで並べた画像を作る: python3 tools/monsheet.py [モンスターID] [コマ数]
# 出力: /tmp/sh/<ID>_1.png, _2.png …(1枚に5行ずつ。左から右へ時間が進む)
# 新しいモンスターを作ったら MONS に足す: ID → [sprites.js の描画関数名, 行の一覧]
# 行 = [名前, 状態, 攻撃, 開始秒, 終了秒]。状態: idle/walk/atk/flinch/stun/sleep/para/dead
# 攻撃の終了秒は hunt.js でその攻撃が endA() する時刻に合わせる
import asyncio, sys
from playwright.async_api import async_playwright
MID = sys.argv[1] if len(sys.argv) > 1 else 'golem'
N = int(sys.argv[2]) if len(sys.argv) > 2 else 9
COMMON_TAIL = [['ひるみ', 'flinch', None, 0, .4], ['気絶', 'stun', None, 0, 1.2], ['睡眠', 'sleep', None, 0, 1.4], ['麻痺', 'para', None, 0, .6], ['ダウン(倒した)', 'dead', None, 0, 1.6]]
MONS = {
  'golem': ['drawGolem', [
    ['待機', 'idle', None, 0, 2.6], ['歩き', 'walk', None, 0, 12.5],
    ['咆哮', 'atk', 'roar', 0, 1.7], ['殴りつけ', 'atk', 'bite', 0, 1.15], ['素早い殴り', 'atk', 'jab', 0, .7],
    ['ぶん回し', 'atk', 'tail', 0, 1.55], ['体当たり', 'atk', 'rush', 0, 2.35], ['岩投げ', 'atk', 'stone', 0, 1.3],
    ['岩石大噴火', 'atk', 'meteor', 0, 5.6], ['地脈崩壊', 'atk', 'cata', 0, 3.4],
  ] + COMMON_TAIL],
  'dragon': ['drawDragon', [
    ['待機', 'idle', None, 0, 2.6], ['歩き', 'walk', None, 0, 12.5],
    ['咆哮', 'atk', 'roar', 0, 1.7], ['噛みつき三連', 'atk', 'dbite3', 0, 1.6], ['踏みつけ', 'atk', 'claw', 0, 1.55],
    ['しっぽなぎ払い', 'atk', 'dsweep', 0, 1.25], ['翼の突風', 'atk', 'dwing', 0, 1.8], ['炎のブレス', 'atk', 'breath', 0, 2.7],
    ['火球三連', 'atk', 'dfball', 0, 1.9], ['飛びかかり', 'atk', 'dpounce', 0, 1.9], ['紅蓮流星', 'atk', 'dsky', 0, 5.6], ['紅蓮爆炎', 'atk', 'dnova', 0, 3.4],
  ] + COMMON_TAIL],
  'orc': ['drawOrc', [
    ['待機', 'idle', None, 0, 2.6], ['歩き', 'walk', None, 0, 12.5],
    ['雄叫び', 'atk', 'roar', 0, 2.1], ['振り下ろし', 'atk', 'oslam', 0, 2.25], ['なぎ払い', 'atk', 'osweep', 0, 2.0],
    ['三連打ち', 'atk', 'ocombo', 0, 2.4], ['肩当て突進', 'atk', 'otackle', 0, 2.4], ['跳躍叩きつけ', 'atk', 'oleap', 0, 2.35],
    ['大旋風', 'atk', 'ospin', 0, 4.2], ['大地砕き', 'atk', 'oquake', 0, 3.6],
  ] + COMMON_TAIL],
  'knight': ['drawKnight', [
    ['待機', 'idle', None, 0, 2.6], ['歩き', 'walk', None, 0, 12.5],
    ['鬨の声', 'atk', 'roar', 0, 2.1], ['横斬り', 'atk', 'kslash', 0, 1.9], ['突き', 'atk', 'kthrust', 0, 1.85],
    ['盾打ち', 'atk', 'kbash', 0, 1.35], ['三連斬り', 'atk', 'kcombo', 0, 2.4], ['跳び斬り', 'atk', 'kleap', 0, 2.25],
    ['盾構え', 'atk', 'kguard', 0, 2.2], ['堕剣・黒月', 'atk', 'kdark', 0, 4.0], ['堕天墜撃', 'atk', 'kfall', 0, 3.9],
  ] + COMMON_TAIL],
  'skel': ['drawSkel', [
    ['待機', 'idle', None, 0, 2.6], ['歩き', 'walk', None, 0, 12.5],
    ['王の号令', 'atk', 'roar', 0, 2.1], ['王剣の振り下ろし', 'atk', 'skcleave', 0, 1.95], ['骨旋風', 'atk', 'skspin', 0, 2.3],
    ['骨の槍', 'atk', 'skbone', 0, 2.4], ['冥府の紫炎', 'atk', 'skorb', 0, 2.3], ['亡者の手', 'atk', 'skhands', 0, 3.3],
    ['杖突き', 'atk', 'skjab', 0, 1.2], ['王の踏み込み', 'atk', 'skstep', 0, 1.7], ['死者の王国', 'atk', 'skdoom', 0, 4.1], ['冥王の裁き', 'atk', 'skjudge', 0, 4.9],
  ] + COMMON_TAIL],
  'spider': ['drawSpider', [
    ['待機', 'idle', None, 0, 2.6], ['歩き', 'walk', None, 0, 6.5],
    ['威嚇', 'atk', 'roar', 0, 2.1], ['毒牙', 'atk', 'pbite', 0, 1.65], ['毒液弾', 'atk', 'pspit', 0, 2.1],
    ['蜘蛛の糸', 'atk', 'pweb', 0, 1.8], ['跳びかかり', 'atk', 'pleap', 0, 2.15], ['前脚なぎ', 'atk', 'pslash', 0, 1.6],
    ['腹振り', 'atk', 'pswing', 0, 1.55], ['天井落とし', 'atk', 'pdrop', 0, 3.1], ['毒霧の巣', 'atk', 'pnest', 0, 4.6], ['毒の雨', 'atk', 'prain', 0, 4.0],
  ] + COMMON_TAIL],
  'tbeast': ['drawTbeast', [
    ['待機', 'idle', None, 0, 2.6], ['走り', 'walk', None, 0, 3],
    ['遠吠え', 'atk', 'roar', 0, 2.1], ['雷牙', 'atk', 'tbite', 0, 1.4], ['雷鳴の体当たり', 'atk', 'tcharge', 0, 1.9],
    ['放電', 'atk', 'tdischarge', 0, 2.0], ['雷跳び', 'atk', 'tleap', 0, 2.2], ['稲妻回転', 'atk', 'tspin', 0, 1.6],
    ['雷球', 'atk', 'tball', 0, 1.7], ['雷柱', 'atk', 'tpylon', 0, 2.8], ['万雷', 'atk', 'tthunder', 0, 4.6], ['雷の檻', 'atk', 'tcage', 0, 4.0],
  ] + COMMON_TAIL],
  'iceq': ['drawIceq', [
    ['待機', 'idle', None, 0, 2.6], ['進む', 'walk', None, 0, 3],
    ['冷たい声', 'atk', 'roar', 0, 2.1], ['杖打ち', 'atk', 'qstaff', 0, 1.4], ['凍気の舞', 'atk', 'qwhirl', 0, 1.8],
    ['天氷槍', 'atk', 'qspear', 0, 2.3], ['氷鏡の牢', 'atk', 'qmirror', 0, 2.6], ['凍結の道', 'atk', 'qpath', 0, 1.85],
    ['雪の舞', 'atk', 'qblink', 0, 1.8], ['氷晶の衛星', 'atk', 'qorbit', 0, 3.4], ['絶対零度', 'atk', 'qzero', 0, 4.6], ['永久氷獄', 'atk', 'qprison', 0, 3.9],
  ] + COMMON_TAIL],
  'eagle': ['drawEagle', [
    ['待機', 'idle', None, 0, 2.6], ['飛ぶ', 'walk', None, 0, 3],
    ['鳴き声', 'atk', 'roar', 0, 2.1], ['くちばし突き', 'atk', 'epeck', 0, 1.4], ['急降下爪撃', 'atk', 'edive', 0, 2.1],
    ['雷風', 'atk', 'egust', 0, 1.9], ['雷呼び', 'atk', 'ebolt', 0, 2.7], ['低空かすめ', 'atk', 'erake', 0, 1.75],
    ['雷球', 'atk', 'eorb', 0, 2.1], ['尾羽ばらい', 'atk', 'etail', 0, 1.35], ['雷霆の嵐', 'atk', 'estorm', 0, 5.1], ['天雷墜とし', 'atk', 'ezenith', 0, 4.1],
  ] + COMMON_TAIL],
  'bear': ['drawBear', [
    ['待機', 'idle', None, 0, 2.6], ['歩き', 'walk', None, 0, 6.5],
    ['咆哮', 'atk', 'roar', 0, 2.1], ['氷爪なぎ払い', 'atk', 'bswipe', 0, 1.7], ['両腕の叩きつけ', 'atk', 'bslam', 0, 2.35],
    ['噛みつき', 'atk', 'bbite', 0, 1.6], ['腹すべり', 'atk', 'bslide', 0, 2.05], ['凍てつく息', 'atk', 'bbreath', 0, 2.6],
    ['氷柱呼び', 'atk', 'bicicle', 0, 2.8], ['尻もち', 'atk', 'bhip', 0, 1.9], ['氷河割り', 'atk', 'bglacier', 0, 3.8], ['大吹雪', 'atk', 'bblizzard', 0, 4.9],
  ] + COMMON_TAIL],
  'dknight': ['drawDknight', [
    ['待機', 'idle', None, 0, 2.6], ['歩き', 'walk', None, 0, 6.5],
    ['闇の咆哮', 'atk', 'roar', 0, 2.1], ['紅月斬', 'atk', 'dvslash', 0, 1.75], ['血の連斬', 'atk', 'drend', 0, 2.3],
    ['紅の剣波', 'atk', 'dwave', 0, 2.0], ['闇渡り', 'atk', 'dblink', 0, 2.3], ['貫き', 'atk', 'dpierce', 0, 1.85],
    ['踏み鳴らし', 'atk', 'dstomp', 0, 1.5], ['血月落とし', 'atk', 'dmoon', 0, 4.1], ['千刃の嵐', 'atk', 'dslay', 0, 4.9],
  ] + COMMON_TAIL],
  'worm': ['drawWorm', [
    ['待機', 'idle', None, 0, 2.6], ['進む', 'walk', None, 0, 6.5],
    ['砂の咆哮', 'atk', 'roar', 0, 2.1], ['丸のみ', 'atk', 'mbite', 0, 1.75], ['尾払い', 'atk', 'msweep', 0, 1.55],
    ['砂の弾', 'atk', 'msand', 0, 2.1], ['叩きつけ', 'atk', 'mslam', 0, 2.3], ['砂走り', 'atk', 'mcharge', 0, 2.2],
    ['潜航', 'atk', 'mdive', 0, 3.4], ['地中大噴出', 'atk', 'mquake', 0, 5.6], ['大砂嵐', 'atk', 'mstorm', 0, 4.2],
  ] + COMMON_TAIL],
  'wolf': ['drawWolf', [
    ['待機', 'idle', None, 0, 2.6], ['走り', 'walk', None, 0, 8.5],
    ['遠吠え', 'atk', 'roar', 0, 2.1], ['噛みつき突進', 'atk', 'wbite', 0, 1.4], ['爪の二連撃', 'atk', 'wclaw', 0, 1.75],
    ['尾払い', 'atk', 'wtail', 0, 1.45], ['跳びかかり', 'atk', 'wpounce', 0, 1.8], ['影走り', 'atk', 'wdash', 0, 3.7],
    ['影の牙', 'atk', 'wfang', 0, 3.0], ['影月連牙', 'atk', 'wmoon', 0, 5.8], ['黒月墜とし', 'atk', 'weclipse', 0, 4.9],
  ] + COMMON_TAIL],
}
DRAW, ROWS = MONS[MID]
CW, CH, LW, PER = (150, 205, 120, 5) if MID == 'golem' else (230, 230, 120, 5)
JS = """(a)=>{const c=document.getElementById('c'),g=c.getContext('2d');
 g.setTransform(1,0,0,1,0,0); g.fillStyle='#4a6a3a'; g.fillRect(0,0,c.width,c.height);
 const items=[];
 a.rows.forEach((r,ri)=>{ for(let i=0;i<a.n;i++){ const t=r[3]+(r[4]-r[3])*i/(a.n-1);
   const m={mode:r[1]==='walk'?'move':r[1],atk:r[2]?{k:r[2],t}:null,moving:r[1]==='walk',legT:r[1]==='walk'?t:0,deadT:r[1]==='dead'?t:0};
   const now=r[1]==='atk'||r[1]==='walk'?0:t*1000;
   items.push({x:a.lw+i*a.cw+a.cw/2,y:ri*a.ch+a.ch-14,s:a.draw==='drawGolem'?.55:.6,mon:a.draw,m,now});
 }});
 window.draw({items});
 g.setTransform(1,0,0,1,0,0); g.textBaseline='top';
 a.rows.forEach((r,ri)=>{ g.font='700 17px sans-serif'; g.fillStyle='rgba(0,0,0,.35)'; g.fillRect(0,ri*a.ch,a.lw-6,a.ch-2); g.fillStyle='#fff'; g.fillText(r[0],8,ri*a.ch+10);
   g.font='12px sans-serif'; for(let i=0;i<a.n;i++){ const t=r[3]+(r[4]-r[3])*i/(a.n-1); g.fillStyle='rgba(255,255,255,.8)'; g.fillText(t.toFixed(2)+(r[1]==='walk'?'':'秒'),a.lw+i*a.cw+6,ri*a.ch+6);}
   g.strokeStyle='rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(0,ri*a.ch+a.ch-1); g.lineTo(c.width,ri*a.ch+a.ch-1); g.stroke(); });
}"""
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1600, 'height': 1200})
    await pg.goto('http://localhost:8765/tools/sprite_view.html'); await pg.wait_for_function('() => !!window.draw'); await pg.wait_for_timeout(500)
    await pg.evaluate("(d)=>window.draw({items:[{x:100,y:300,s:.5,mon:d,m:{}}]})", DRAW)
    await pg.wait_for_load_state('networkidle'); await pg.wait_for_timeout(1500) # 画像の読み込みを待つ(待たないと仮の描画が写る)
    for k in range(0, len(ROWS), PER):
      rows = ROWS[k:k+PER]; W, H = LW + N * CW, len(rows) * CH
      await pg.evaluate(f"(()=>{{const c=document.getElementById('c'); c.width={W}; c.height={H};}})()")
      for _ in range(3): await pg.evaluate(JS, {'rows': rows, 'n': N, 'cw': CW, 'ch': CH, 'lw': LW, 'draw': DRAW}); await pg.wait_for_timeout(300)
      await pg.locator('#c').screenshot(path=f'/tmp/sh/{MID}_{k//PER+1}.png')
    await b.close()
asyncio.run(main())
