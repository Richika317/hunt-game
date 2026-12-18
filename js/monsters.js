// モンスターのデータ: 部位ごとの通りやすさ、属性、状態異常の効きやすさ、部位破壊と討伐報酬の確率。
// 図鑑にもこのデータがそのまま表示される。
import { MAT } from './data.js';

// ダメージの種類(武器ごと)
export const DMG = [
  { id: 'cut', name: '斬' }, { id: 'pierce', name: '突' }, { id: 'shot', name: '弾' }, { id: 'magic', name: '魔' },
];
export const DMG_OF = { gs: 'cut', db: 'cut', kt: 'cut', ax: 'cut', rp: 'pierce', sp: 'pierce', bw: 'shot', mg: 'magic' };
// 属性
export const ELEMS = [
  { id: 'fire', name: '火', color: '#ff6a3a' }, { id: 'water', name: '水', color: '#4aa8ff' }, { id: 'thunder', name: '雷', color: '#ffe04a' },
  { id: 'ice', name: '氷', color: '#9ae8ff' }, { id: 'dragon', name: '龍', color: '#c05aff' },
];
// 状態異常
export const STATUS = [
  { id: 'poison', name: '毒', color: '#b45aff', desc: 'しばらくの間、体力が減り続ける' },
  { id: 'para', name: '麻痺', color: '#ffe04a', desc: '数秒間まったく動けなくなる' },
  { id: 'sleep', name: '睡眠', color: '#9ad0ff', desc: '眠る。最初の一撃は威力2倍で目を覚ます' },
  { id: 'stun', name: '気絶', color: '#ffd35a', desc: '頭への攻撃でたまる。数秒間めまいを起こす' },
];
// 状態異常のたまりやすさ(★の数)→ 必要な蓄積値
export const STATUS_THR = [0, 260, 190, 140]; // ★の数ごとの必要な蓄積値(★0は効かない、★3が一番効きやすい)

export const MONSTERS = {
  golem: {
    id: 'golem', name: '岩巨人ゴーレム', kind: '巨人型', size: '大型', habitat: '岩場',
    desc: '古代の魔力で動く岩の巨人。背中の魔晶石から力を得ており、怒ると割れ目のマグマが赤く燃える。動きは鈍いが一撃が重く、岩を投げてくる。',
    hp: 3000,
    // 通りやすさ: 数値が大きいほどダメージが通る(物理は 0〜100、属性は 0〜30 くらい)
    parts: {
      head: { name: '頭部', hz: { cut: 72, pierce: 75, shot: 60, magic: 58 }, el: { fire: 0, water: 25, thunder: 12, ice: 18, dragon: 10 }, brk: 320,
        reward: [{ item: MAT.head, p: 100 }], breakFx: '片目の光が消える' },
      arm: { name: '剛腕', hz: { cut: 45, pierce: 40, shot: 38, magic: 45 }, el: { fire: 0, water: 15, thunder: 8, ice: 12, dragon: 5 }, brk: 300,
        reward: [{ item: MAT.arm, p: 100 }], breakFx: '拳が折れ、ぶん回しの範囲が狭くなる' },
      crystal: { name: '背中の魔晶石', hz: { cut: 55, pierce: 62, shot: 68, magic: 50 }, el: { fire: 5, water: 20, thunder: 25, ice: 10, dragon: 15 }, brk: 260,
        reward: [{ item: MAT.crystal, p: 85 }, { item: MAT.gem, p: 15 }], breakFx: '結晶が根元から折れる' },
      body: { name: '胴体', hz: { cut: 35, pierce: 35, shot: 30, magic: 40 }, el: { fire: 0, water: 15, thunder: 5, ice: 10, dragon: 5 } },
    },
    status: { poison: 2, para: 1, sleep: 2, stun: 3 },
    // 討伐報酬: 項目ごとに p% の確率で n[0]〜n[1] 個
    rewards: [
      { item: MAT.shard, n: [2, 4], p: 100 }, { item: MAT.shell, n: [1, 2], p: 80 }, { item: MAT.core, n: [1, 1], p: 45 },
      { item: MAT.head, n: [1, 1], p: 10 }, { item: MAT.gem, n: [1, 1], p: 5 },
    ],
    attacks: ['殴りつけ', '素早い殴り', 'ぶん回し', '体当たり', '岩投げ', '挟み潰し', '地割れ踏み', '岩柱', '岩転がり', '土砂浴びせ', '咆哮', '必殺 岩石大噴火', '必殺 地脈崩壊',
      '【上級】ロケット拳', '【上級】三連鉄槌', '【上級】結晶光線', '【上級】跳ね回り', '【上級】大車輪', '【上級】必殺 大崩落', '【上級】必殺 結晶光輪'],
    tips: '頭は斬・突がよく通り、背中の魔晶石は弓が効く。水属性が弱点。突進を岩に誘導すると激突して大きな隙ができる。',
  },
  orc: {
    id: 'orc', name: 'オーク族長', kind: '獣人型', size: '大型', habitat: '森のとりで',
    desc: 'オークの群れを束ねる大柄な族長。獣の毛皮と骨の飾りをまとい、牙を打ち込んだ巨大な棍棒を振り回す。動きは大ぶりだが、一撃は地面を割るほど重い。戦化粧で怒ると手がつけられない。',
    hp: 3300,
    parts: {
      head: { name: '頭', hz: { cut: 70, pierce: 72, shot: 60, magic: 58 }, el: { fire: 22, water: 8, thunder: 15, ice: 10, dragon: 10 }, brk: 340,
        reward: [{ item: MAT.oFang, p: 100 }], breakFx: '牙が折れる' },
      club: { name: '棍棒', hz: { cut: 35, pierce: 30, shot: 40, magic: 45 }, el: { fire: 25, water: 5, thunder: 10, ice: 5, dragon: 5 }, brk: 320,
        reward: [{ item: MAT.oClub, p: 100 }], breakFx: '棍棒にひびが入る' },
      arm: { name: '肩の骨飾り', hz: { cut: 50, pierce: 48, shot: 55, magic: 50 }, el: { fire: 18, water: 8, thunder: 12, ice: 8, dragon: 8 }, brk: 300,
        reward: [{ item: MAT.oCape, p: 100 }], breakFx: '肩の骨の飾りが割れる' },
      body: { name: '胴体', hz: { cut: 45, pierce: 45, shot: 40, magic: 42 }, el: { fire: 15, water: 5, thunder: 10, ice: 8, dragon: 8 } },
    },
    status: { poison: 2, para: 2, sleep: 3, stun: 2 },
    rewards: [
      { item: MAT.oHide, n: [2, 4], p: 100 }, { item: MAT.oFang, n: [1, 2], p: 75 }, { item: MAT.oNeck, n: [1, 1], p: 50 }, { item: MAT.oPaint, n: [1, 1], p: 35 },
      { item: MAT.oMedal, n: [1, 1], p: 6 },
    ],
    attacks: ['振り下ろし', 'なぎ払い', '三連打ち', '肩当て突進', '跳躍叩きつけ', '雄叫び', '大旋風', '大地砕き', '地団駄', '骨つぶて', '振り上げ', '回転振り下ろし', '戦太鼓', '【上級】暴れ打ち', '【上級】地割れ叩き', '【上級】大跳躍の連撃', '【上級】怒りの三連突進', '【上級】大地返し', '【上級】必殺 血の狂乱', '【上級】必殺 族長の落石'],
    tips: '頭は斬・突がよく通る。火の属性が弱点で、眠りがよく効く。攻撃は大ぶりなので、振りかぶりを見てから横へ回り込もう。棍棒は硬いが壊せる。',
  },
  tbeast: {
    id: 'tbeast', name: '雷獣', kind: '獣型', size: '大型', habitat: '浮島',
    desc: '雷雲の浮かぶ空の島にすむ、白と紫の毛並みの大きな獣。体じゅうに雷を走らせ、稲妻の速さで駆ける。吠えれば雷の柱が立ち、本気になると狩り場じゅうに雷を降らせる。',
    hp: 5000,
    parts: {
      head: { name: '頭', hz: { cut: 65, pierce: 60, shot: 60, magic: 55 }, el: { fire: 15, water: 30, thunder: 0, ice: 20, dragon: 12 }, brk: 400,
        reward: [{ item: MAT.tFang, p: 100 }], breakFx: '牙が折れる' },
      mane: { name: 'たてがみ', hz: { cut: 50, pierce: 40, shot: 45, magic: 45 }, el: { fire: 18, water: 28, thunder: 0, ice: 15, dragon: 10 }, brk: 420,
        reward: [{ item: MAT.tHorn, p: 100 }], breakFx: 'たてがみの金の稲妻が消える' },
      tail: { name: 'しっぽ', hz: { cut: 55, pierce: 40, shot: 45, magic: 45 }, el: { fire: 15, water: 25, thunder: 0, ice: 15, dragon: 8 }, brk: 320,
        reward: [{ item: MAT.tTail, p: 100 }], breakFx: 'しっぽの先が焦げる' },
      body: { name: '胴', hz: { cut: 45, pierce: 45, shot: 40, magic: 40 }, el: { fire: 12, water: 25, thunder: 0, ice: 15, dragon: 10 } },
    },
    status: { poison: 2, para: 1, sleep: 2, stun: 2 },
    rewards: [
      { item: MAT.tFur, n: [2, 4], p: 100 }, { item: MAT.tGold, n: [1, 2], p: 65 }, { item: MAT.tGem, n: [1, 2], p: 50 }, { item: MAT.tTail, n: [1, 1], p: 25 },
      { item: MAT.tOrb, n: [1, 1], p: 6 },
    ],
    attacks: ['雷牙', '雷鳴の体当たり', '放電', '雷跳び', '稲妻回転', '雷球', '雷柱', '遠吠え', '万雷', '雷の檻', '雷爪', '稲妻の突き抜け', '放電の輪', '三連落雷', '跳び退き落雷', '角の突き上げ', '火花の扇', '【上級】ジグザグ稲妻', '【上級】雷吠え', '【上級】分身突進', '【上級】雷の地雷', '【上級】雷の波紋', '【上級】帯電地帯', '【上級】雷槍', '【上級】必殺 雷の豪雨', '【上級】必殺 雷神降臨'],
    tips: '水の属性が弱点。麻痺は効きにくい。体当たりで駆け抜けた跡は少しあとに雷が走るので、跡の上に立たないように。雷の檻はぐるりと回り終わる前に輪の外へ。',
  },
  iceq: {
    id: 'iceq', name: '氷の女王', kind: '魔人型', size: '大型', habitat: '雪原',
    desc: '雪原の奥、氷の城に君臨する女王。いつも宙に浮かび、氷晶の杖ひとつで吹雪も氷の槍も自在にあやつる。怒らせると、あたり一面を一瞬で凍りつかせる。',
    hp: 4800,
    parts: {
      head: { name: 'ティアラ', hz: { cut: 60, pierce: 60, shot: 60, magic: 50 }, el: { fire: 32, water: 5, thunder: 18, ice: 0, dragon: 12 }, brk: 380,
        reward: [{ item: MAT.qTiara, p: 100 }], breakFx: 'ティアラが欠ける' },
      staff: { name: '杖', hz: { cut: 30, pierce: 30, shot: 35, magic: 30 }, el: { fire: 25, water: 0, thunder: 10, ice: 0, dragon: 10 }, brk: 420,
        reward: [{ item: MAT.qStaff, p: 100 }], breakFx: '杖の氷晶が砕ける' },
      cloth: { name: '衣のすそ', hz: { cut: 60, pierce: 45, shot: 50, magic: 50 }, el: { fire: 30, water: 5, thunder: 15, ice: 0, dragon: 8 }, brk: 300,
        reward: [{ item: MAT.qCloth, p: 100 }], breakFx: '衣のすそが裂ける' },
      body: { name: '体', hz: { cut: 45, pierce: 45, shot: 45, magic: 40 }, el: { fire: 30, water: 5, thunder: 15, ice: 0, dragon: 10 } },
    },
    status: { poison: 2, para: 2, sleep: 1, stun: 2 },
    rewards: [
      { item: MAT.qShard, n: [2, 4], p: 100 }, { item: MAT.qHair, n: [1, 2], p: 65 }, { item: MAT.qIce, n: [1, 2], p: 50 }, { item: MAT.qCloth, n: [1, 1], p: 25 },
      { item: MAT.qOrb, n: [1, 1], p: 6 },
    ],
    attacks: ['杖打ち', '凍気の舞', '天氷槍', '氷鏡の牢', '凍結の道', '雪の舞', '氷晶の衛星', '冷たい声', '絶対零度', '永久氷獄', '氷の礫', '氷の花', '氷の舞い', '氷槍の突き', '冷気の霧', '氷柱の雨', '雪の結晶の刃', '【上級】凍結の十字線', '【上級】雹の嵐', '【上級】氷像の兵', '【上級】氷の渦', '【上級】氷の彗星', '【上級】凍てつく波', '【上級】吹雪の舞踏', '【上級】必殺 オーロラの扇', '【上級】必殺 氷河の心臓'],
    tips: '火の属性が弱点。眠りは効きにくい。凍結の道に当たると少し動けなくなる。絶対零度は、地面に出る雪の結晶の印の上に入れば無事。',
  },
  eagle: {
    id: 'eagle', name: '雷の大鷲', kind: '飛竜型', size: '大型', habitat: '雷鳴の断崖',
    desc: '断崖の上の雷雲にすむ、金色の羽の大鷲。翼を打てば稲妻まじりの突風が起こり、鳴けば空から雷が落ちる。高い空から獲物めがけて一直線に急降下してくる。',
    hp: 4500,
    parts: {
      head: { name: '頭', hz: { cut: 65, pierce: 60, shot: 60, magic: 55 }, el: { fire: 10, water: 15, thunder: 0, ice: 30, dragon: 12 }, brk: 380,
        reward: [{ item: MAT.eBeak, p: 100 }], breakFx: 'くちばしが欠ける' },
      wing: { name: '翼', hz: { cut: 50, pierce: 40, shot: 55, magic: 50 }, el: { fire: 15, water: 10, thunder: 0, ice: 28, dragon: 10 }, brk: 420,
        reward: [{ item: MAT.eWhite, p: 100 }], breakFx: '翼の羽が抜ける' },
      tail: { name: '尾羽', hz: { cut: 55, pierce: 40, shot: 50, magic: 45 }, el: { fire: 15, water: 10, thunder: 0, ice: 25, dragon: 8 }, brk: 320,
        reward: [{ item: MAT.eTail, p: 100 }], breakFx: '尾羽が焦げて切れる' },
      body: { name: '胴', hz: { cut: 40, pierce: 45, shot: 45, magic: 40 }, el: { fire: 10, water: 10, thunder: 0, ice: 25, dragon: 8 } },
    },
    status: { poison: 2, para: 1, sleep: 2, stun: 2 },
    rewards: [
      { item: MAT.eFeather, n: [2, 4], p: 100 }, { item: MAT.eTalon, n: [1, 2], p: 70 }, { item: MAT.ePouch, n: [1, 1], p: 45 }, { item: MAT.eWhite, n: [1, 1], p: 25 },
      { item: MAT.eOrb, n: [1, 1], p: 6 },
    ],
    attacks: ['くちばし突き', '急降下爪撃', '雷風', '雷呼び', '低空かすめ', '雷球', '尾羽ばらい', '鳴き声', '雷霆の嵐', '天雷墜とし', '爪の連撃', '翼の刃', '雷の線', '羽根の雨', '急降下かすめ', '雷鳴', '双雷', '【上級】雷の十字', '【上級】三連急降下', '【上級】帯電の羽ばたき', '【上級】連鎖雷', '【上級】雷の円陣', '【上級】竜巻', '【上級】雷雲', '【上級】必殺 天の雷網', '【上級】必殺 天空の裁き'],
    tips: '氷の属性が弱点。麻痺は効きにくい。高く飛んでいる間は攻撃が届かないので、赤い範囲をよけて降りてくるのを待とう。弓や魔法は翼をねらいやすい。',
  },
  bear: {
    id: 'bear', name: '氷の巨大熊', kind: '獣型', size: '大型', habitat: '雪原',
    desc: '吹雪の雪原にすむ、背中に氷の鎧をまとった巨大な白熊。立ち上がると見上げるほど大きく、その腕の一振りで木もなぎ倒す。吠えると空から氷柱が降り、本気になると辺り一面を吹雪に変える。',
    hp: 4700,
    parts: {
      head: { name: '頭', hz: { cut: 65, pierce: 60, shot: 55, magic: 55 }, el: { fire: 30, water: 5, thunder: 15, ice: 0, dragon: 10 }, brk: 400,
        reward: [{ item: MAT.bFang, p: 100 }], breakFx: '牙が折れる' },
      back: { name: '背中の氷', hz: { cut: 25, pierce: 30, shot: 30, magic: 35 }, el: { fire: 35, water: 0, thunder: 10, ice: 0, dragon: 10 }, brk: 450,
        reward: [{ item: MAT.bIce, p: 100 }], breakFx: '背中の氷が砕ける' },
      tail: { name: 'しっぽ', hz: { cut: 55, pierce: 45, shot: 45, magic: 45 }, el: { fire: 25, water: 5, thunder: 10, ice: 0, dragon: 8 }, brk: 300,
        reward: [{ item: MAT.bFur, p: 100 }], breakFx: 'しっぽが短くなる' },
      body: { name: '胴', hz: { cut: 45, pierce: 45, shot: 40, magic: 40 }, el: { fire: 28, water: 5, thunder: 12, ice: 0, dragon: 8 } },
    },
    status: { poison: 2, para: 2, sleep: 2, stun: 2 },
    rewards: [
      { item: MAT.bFur, n: [2, 4], p: 100 }, { item: MAT.bClaw, n: [1, 2], p: 70 }, { item: MAT.bMeat, n: [1, 2], p: 55 }, { item: MAT.bShard, n: [1, 2], p: 45 },
      { item: MAT.bOrb, n: [1, 1], p: 6 },
    ],
    attacks: ['氷爪なぎ払い', '両腕の叩きつけ', '噛みつき', '氷の腹すべり', '凍てつく息', '氷柱呼び', '尻もち', '咆哮', '氷河割り', '大吹雪', '丸まり転がり', '両腕挟み', '氷柱の扇', '往復なぎ払い', '腹打ち', '凍てつく吐息弾', '体震い', '【上級】雪崩', '【上級】跳び叩き', '【上級】氷柱の道', '【上級】氷の爪の嵐', '【上級】凍結の輪', '【上級】大雪玉', '【上級】地響き', '【上級】必殺 氷山落とし', '【上級】必殺 白銀の嵐'],
    tips: '火の属性が弱点。背中の氷はとても硬いので頭やしっぽをねらおう。大吹雪は熊のすぐそばだけ風がないので、思い切って近づこう。',
  },
  dknight: {
    id: 'dknight', name: '闇の騎士', kind: '騎士型', size: '大型', habitat: '奈落の深淵',
    desc: '深淵の底をさまよう、紅い大剣の騎士。ぼろぼろのマントをなびかせ、闇に溶けて姿を消しては背後に現れる。剣にためた紅い力を波にして飛ばす。',
    hp: 4400,
    parts: {
      head: { name: '兜', hz: { cut: 60, pierce: 55, shot: 55, magic: 50 }, el: { fire: 15, water: 10, thunder: 20, ice: 10, dragon: 32 }, brk: 380,
        reward: [{ item: MAT.nHorn, p: 100 }], breakFx: '兜の角が折れる' },
      sword: { name: '大剣', hz: { cut: 25, pierce: 25, shot: 30, magic: 30 }, el: { fire: 5, water: 5, thunder: 10, ice: 5, dragon: 20 }, brk: 420,
        reward: [{ item: MAT.nBlade, p: 100 }], breakFx: '剣の刃が欠ける' },
      cape: { name: 'マント', hz: { cut: 55, pierce: 40, shot: 45, magic: 50 }, el: { fire: 25, water: 5, thunder: 10, ice: 5, dragon: 25 }, brk: 300,
        reward: [{ item: MAT.nCloth, p: 100 }], breakFx: 'マントが裂ける' },
      body: { name: '鎧', hz: { cut: 40, pierce: 40, shot: 40, magic: 45 }, el: { fire: 10, water: 8, thunder: 15, ice: 8, dragon: 28 } },
    },
    status: { poison: 2, para: 2, sleep: 2, stun: 2 },
    rewards: [
      { item: MAT.nPlate, n: [2, 4], p: 100 }, { item: MAT.nTear, n: [1, 2], p: 65 }, { item: MAT.nCrest, n: [1, 1], p: 45 }, { item: MAT.nCloth, n: [1, 1], p: 25 },
      { item: MAT.nOrb, n: [1, 1], p: 6 },
    ],
    attacks: ['紅月斬', '血の連斬', '紅の剣波', '闇渡り', '貫き', '闇の踏み鳴らし', '闇の咆哮', '血月落とし', '千刃の嵐', '大剣の叩き割り', '紅の大回転', '紅の三日月', '影踏み斬り', '闇の手', '振り返り斬り', '【上級】紅蓮四段', '【上級】次元の裂け目', '【上級】闇の分身斬り', '【上級】血の柱の列', '【上級】虚無の球', '【上級】紅月の断罪', '【上級】必殺 紅い月蝕', '【上級】必殺 千の紅刃'],
    tips: '龍の属性が弱点。闇に消えている間は攻撃が当たらない。消えたらハンターの足元に赤い範囲が出るので、すぐに動こう。剣は硬いが壊せる。',
  },
  worm: {
    id: 'worm', name: '砂の大ワーム', kind: '地中型', size: '大型', habitat: '砂の遺跡',
    desc: '砂漠の遺跡の下を泳ぐように進む、巨大なワーム。歯の並んだ大きな口で何でも丸のみにする。砂に潜って姿を消し、足元から突然突き上げてくる。',
    hp: 4200,
    parts: {
      head: { name: '口', hz: { cut: 65, pierce: 60, shot: 60, magic: 55 }, el: { fire: 8, water: 28, thunder: 12, ice: 20, dragon: 10 }, brk: 400,
        reward: [{ item: MAT.mCrystal, p: 100 }], breakFx: '歯が折れる' },
      back: { name: '背中', hz: { cut: 40, pierce: 45, shot: 45, magic: 45 }, el: { fire: 5, water: 22, thunder: 10, ice: 15, dragon: 8 }, brk: 360,
        reward: [{ item: MAT.mShard, p: 100 }], breakFx: '背中の鱗が割れる' },
      tail: { name: 'しっぽ', hz: { cut: 55, pierce: 40, shot: 40, magic: 45 }, el: { fire: 5, water: 20, thunder: 10, ice: 15, dragon: 8 }, brk: 320,
        reward: [{ item: MAT.mStone, p: 100 }], breakFx: 'しっぽの先が切れる' },
      body: { name: '胴', hz: { cut: 35, pierce: 40, shot: 40, magic: 40 }, el: { fire: 5, water: 20, thunder: 10, ice: 15, dragon: 8 } },
    },
    status: { poison: 2, para: 1, sleep: 2, stun: 2 },
    rewards: [
      { item: MAT.mScale, n: [2, 4], p: 100 }, { item: MAT.mTeeth, n: [1, 2], p: 70 }, { item: MAT.mFlesh, n: [1, 2], p: 60 }, { item: MAT.mShard, n: [1, 1], p: 20 },
      { item: MAT.mOrb, n: [1, 1], p: 6 },
    ],
    attacks: ['丸のみ', '尾払い', '砂の弾', '叩きつけ', '砂走り', '潜航', '砂の咆哮', '地中大噴出', '大砂嵐', '吸い込み', '地中の三連突き', '大うねり', 'しっぽ叩き', '流砂', '叩きつけ二連', '【上級】砂津波', '【上級】砂の間欠泉', '【上級】砂弾の扇', '【上級】大口の丸のみ', '【上級】地鳴り', '【上級】尾の連打', '【上級】必殺 地中大回遊', '【上級】必殺 砂の竜巻'],
    tips: '水の属性が弱点。口を壊すと砂水晶が手に入る。砂に潜っている間は攻撃が当たらない。砂の渦が止まった所に赤い範囲が出たら、すぐに離れよう。',
  },
  spider: {
    id: 'spider', name: '毒の大蜘蛛', kind: '甲虫型', size: '大型', habitat: '紫水晶の洞窟',
    desc: '紫水晶の光る洞窟の奥に巣を張る、巨大な蜘蛛。8つの赤い目で獲物を探し、毒の牙と糸で動きを止めてから襲いかかる。天井に張りつき、真上から落ちてくることもある。',
    hp: 3900,
    parts: {
      head: { name: '頭', hz: { cut: 60, pierce: 55, shot: 55, magic: 50 }, el: { fire: 25, water: 8, thunder: 12, ice: 15, dragon: 8 }, brk: 360,
        reward: [{ item: MAT.pEye, p: 100 }], breakFx: '牙が折れる' },
      leg: { name: '前脚', hz: { cut: 45, pierce: 35, shot: 40, magic: 40 }, el: { fire: 18, water: 6, thunder: 10, ice: 12, dragon: 6 }, brk: 320,
        reward: [{ item: MAT.pLeg, p: 100 }], breakFx: '前脚の甲殻が割れる' },
      abd: { name: '腹', hz: { cut: 55, pierce: 60, shot: 60, magic: 55 }, el: { fire: 28, water: 8, thunder: 14, ice: 15, dragon: 8 }, brk: 400,
        reward: [{ item: MAT.pSac, p: 100 }], breakFx: '腹が割れて毒がもれる' },
      body: { name: '胴', hz: { cut: 38, pierce: 35, shot: 40, magic: 45 }, el: { fire: 20, water: 6, thunder: 10, ice: 12, dragon: 6 } },
    },
    status: { poison: 0, para: 2, sleep: 3, stun: 2 },
    rewards: [
      { item: MAT.pShell, n: [2, 4], p: 100 }, { item: MAT.pFang, n: [1, 2], p: 75 }, { item: MAT.pSilk, n: [1, 2], p: 55 }, { item: MAT.pLeg, n: [1, 1], p: 20 },
      { item: MAT.pOrb, n: [1, 1], p: 6 },
    ],
    attacks: ['毒牙', '毒液弾', '蜘蛛の糸', '跳びかかり', '前脚なぎ', '腹振り', '天井落とし', '威嚇', '毒霧の巣', '毒の雨', '毒牙二連', '糸の弾', '跳び退き吐き', '八脚の踏み鳴らし', '糸車', '毒霧吹き', '突き刺し', '【上級】糸の罠', '【上級】卵爆弾', '【上級】毒の突進', '【上級】酸の雨', '【上級】四連脚撃', '【上級】毒の線', '【上級】大きな網', '【上級】必殺 子蜘蛛の大群', '【上級】必殺 毒の大波'],
    tips: '火の属性が弱点で、眠りがよく効く。毒は効かない。毒を受けると体力が少しずつ減るので、早めに回復しよう。足元に白い印が出たら蜘蛛の糸。当たると少し動けなくなる。姿が消えたら、上から落ちてくる合図。',
  },
  skel: {
    id: 'skel', name: '骸骨王', kind: '不死型', size: '大型', habitat: '王家の地下墓地',
    desc: '地下墓地の奥で目を覚ました、いにしえの王の骸骨。紫の宝石の杖で亡者を呼び、金の王剣で侵入者を斬り捨てる。王冠とマントは今も王の誇りを示している。',
    hp: 4000,
    parts: {
      head: { name: '王冠の頭', hz: { cut: 55, pierce: 45, shot: 60, magic: 50 }, el: { fire: 22, water: 8, thunder: 10, ice: 5, dragon: 15 }, brk: 380,
        reward: [{ item: MAT.sCrown, p: 100 }], breakFx: '王冠が欠ける' },
      staff: { name: '杖', hz: { cut: 35, pierce: 25, shot: 30, magic: 20 }, el: { fire: 12, water: 5, thunder: 18, ice: 5, dragon: 10 }, brk: 340,
        reward: [{ item: MAT.sCrystal, p: 100 }], breakFx: '杖の宝石にひびが入る' },
      cape: { name: 'マント', hz: { cut: 70, pierce: 45, shot: 50, magic: 55 }, el: { fire: 28, water: 5, thunder: 8, ice: 5, dragon: 12 }, brk: 280,
        reward: [{ item: MAT.sCloth, p: 100 }], breakFx: 'マントが裂ける' },
      body: { name: 'あばら', hz: { cut: 40, pierce: 30, shot: 45, magic: 50 }, el: { fire: 20, water: 6, thunder: 10, ice: 5, dragon: 14 } },
    },
    status: { poison: 0, para: 2, sleep: 1, stun: 3 },
    rewards: [
      { item: MAT.sBone, n: [2, 4], p: 100 }, { item: MAT.sPlate, n: [1, 2], p: 75 }, { item: MAT.sSkull, n: [1, 1], p: 45 }, { item: MAT.sCrown, n: [1, 1], p: 15 },
      { item: MAT.sOrb, n: [1, 1], p: 6 },
    ],
    attacks: ['王剣の振り下ろし', '骨旋風', '骨の槍', '冥府の紫炎', '亡者の手', '杖突き', '王の踏み込み', '王の号令', '死者の王国', '冥王の裁き', '杖打ち払い', '呪いの輪', '髑髏の群れ', '骨の壁', '魂吸い', '王剣二連', '墓石落とし', '【上級】骨の嵐', '【上級】亡者の手の列', '【上級】紫炎の三重壁', '【上級】冥界の握り', '【上級】魂の環', '【上級】骨王の跳躍', '【上級】骨の雨', '【上級】必殺 死者の軍勢', '【上級】必殺 滅びの紫炎'],
    tips: '火の属性が弱点で、気絶がよく効く。骨なので毒は効かない。突きは骨のすき間を抜けて通りにくいので、斬るか叩こう。足元に紫の印が出たら亡者の手。印から離れればよけられる。',
  },
  knight: {
    id: 'knight', name: '堕ちた騎士', kind: '亡霊型', size: '大型', habitat: '崩れた城跡',
    desc: 'かつて国を守った騎士が、黒い力に飲まれた姿。ぼろぼろの赤いマントをなびかせ、巨大な剣と盾を軽々と扱う。盾でこちらの攻撃を受け止め、すきを見せると鋭く斬り返してくる。',
    hp: 3800,
    parts: {
      head: { name: '兜', hz: { cut: 60, pierce: 55, shot: 50, magic: 62 }, el: { fire: 10, water: 10, thunder: 12, ice: 10, dragon: 25 }, brk: 380,
        reward: [{ item: MAT.kHelm, p: 100 }], breakFx: '兜が割れる' },
      shield: { name: '盾', hz: { cut: 20, pierce: 18, shot: 25, magic: 35 }, el: { fire: 5, water: 5, thunder: 8, ice: 5, dragon: 15 }, brk: 360,
        reward: [{ item: MAT.kShield, p: 100 }], breakFx: '盾が欠ける' },
      cape: { name: 'マント', hz: { cut: 70, pierce: 50, shot: 55, magic: 60 }, el: { fire: 25, water: 5, thunder: 10, ice: 8, dragon: 15 }, brk: 280,
        reward: [{ item: MAT.kCape, p: 100 }], breakFx: 'マントが裂ける' },
      body: { name: '鎧', hz: { cut: 38, pierce: 42, shot: 38, magic: 50 }, el: { fire: 8, water: 8, thunder: 15, ice: 8, dragon: 22 } },
    },
    status: { poison: 1, para: 3, sleep: 2, stun: 3 },
    rewards: [
      { item: MAT.kPlate, n: [2, 4], p: 100 }, { item: MAT.kBlade, n: [1, 2], p: 75 }, { item: MAT.kCloth, n: [1, 1], p: 50 }, { item: MAT.kHelm, n: [1, 1], p: 20 },
      { item: MAT.kSoul, n: [1, 1], p: 6 },
    ],
    attacks: ['横斬り', '突き', '盾打ち', '三連斬り', '跳び斬り', '盾構え', '鬨の声', '堕剣・黒月', '堕天墜撃', '斬り上げ', '盾突進', '回転斬り', '地を這う斬撃', '剣を突き立てる', '踏み込み二段斬り', '【上級】十字斬り', '【上級】盾の衝撃', '【上級】闇の玉', '【上級】跳び突き二連', '【上級】五連斬り', '【上級】処刑の一撃', '【上級】必殺 墓標の剣', '【上級】必殺 深淵の門'],
    tips: '龍の属性が弱点で、麻痺と気絶がよく効く。鎧は硬いので兜をねらおう。盾を構えている間は攻撃がほとんど通らないので、攻撃をやめて斬り返しをよけ、終わったすきに打ちこもう。',
  },
  wolf: {
    id: 'wolf', name: '影狼', kind: '牙獣型', size: '大型', habitat: '月夜の森',
    desc: '月の出る夜にだけ姿を見せる、巨大な黒い狼。背中から影のたてがみが炎のように立ちのぼり、紫の眼で獲物をとらえる。影にまぎれて消え、思いもよらない所から襲いかかる。',
    hp: 3200,
    parts: {
      head: { name: '頭', hz: { cut: 72, pierce: 70, shot: 62, magic: 55 }, el: { fire: 15, water: 8, thunder: 22, ice: 10, dragon: 12 }, brk: 320,
        reward: [{ item: MAT.wFang, p: 100 }, { item: MAT.wEye, p: 40 }], breakFx: '牙が欠ける' },
      mane: { name: '影のたてがみ', hz: { cut: 55, pierce: 50, shot: 65, magic: 70 }, el: { fire: 25, water: 5, thunder: 18, ice: 8, dragon: 10 }, brk: 300,
        reward: [{ item: MAT.wMane, p: 100 }], breakFx: 'たてがみの影が消える' },
      tail: { name: '尾', hz: { cut: 60, pierce: 40, shot: 45, magic: 48 }, el: { fire: 18, water: 5, thunder: 15, ice: 8, dragon: 8 }, brk: 280,
        reward: [{ item: MAT.wTail, p: 100 }], breakFx: 'しっぽが短く切れる' },
      body: { name: '胴体', hz: { cut: 45, pierce: 45, shot: 42, magic: 45 }, el: { fire: 12, water: 5, thunder: 15, ice: 8, dragon: 8 } },
    },
    status: { poison: 3, para: 1, sleep: 2, stun: 2 },
    rewards: [
      { item: MAT.wHide, n: [2, 4], p: 100 }, { item: MAT.wFang, n: [1, 2], p: 75 }, { item: MAT.wClaw, n: [1, 2], p: 60 }, { item: MAT.wEye, n: [1, 1], p: 20 },
      { item: MAT.wOrb, n: [1, 1], p: 6 },
    ],
    attacks: ['噛みつき突進', '爪の二連撃', '尾払い', '跳びかかり', '影走り', '影の牙', '遠吠え', '影月連牙', '黒月墜とし', '三連噛み', '後ろ蹴り', '回り込み噛み', '影の爪痕', '咆哮波', '影分身', '【上級】月影の爪', '【上級】影の十字', '【上級】尾の竜巻', '【上級】二段跳びかかり', '【上級】影牙の雨', '【上級】大顎', '【上級】必殺 月蝕の輪', '【上級】必殺 影の群れ'],
    tips: '雷の属性が弱点で、毒がよく効く。動きが速いので、攻撃のあとの着地や止まった瞬間をねらおう。影走りは赤い線の横へよけるとかわしやすい。',
  },
  dragon: {
    id: 'dragon', name: '紅蓮竜', kind: '飛竜型', size: '大型', habitat: '火山のふもと',
    desc: '赤い鱗におおわれた大きな竜。口から炎を吐き、空から火の雨を降らせる。翼で飛び上がって急降下してくることもある。怒ると全身が赤く燃え上がる。',
    hp: 3600,
    parts: {
      head: { name: '頭', hz: { cut: 70, pierce: 65, shot: 55, magic: 55 }, el: { fire: 0, water: 25, thunder: 10, ice: 22, dragon: 15 }, brk: 380,
        reward: [{ item: MAT.dHorn, p: 100 }], breakFx: '角が根元から折れる' },
      wing: { name: '翼', hz: { cut: 50, pierce: 55, shot: 65, magic: 50 }, el: { fire: 0, water: 18, thunder: 15, ice: 18, dragon: 10 }, brk: 340,
        reward: [{ item: MAT.dWing, p: 100 }], breakFx: '翼の膜が破れて穴が開く' },
      tail: { name: 'しっぽ', hz: { cut: 55, pierce: 45, shot: 45, magic: 45 }, el: { fire: 0, water: 15, thunder: 10, ice: 15, dragon: 10 }, brk: 320,
        reward: [{ item: MAT.dTail, p: 100 }], breakFx: 'しっぽの先が傷つき、しっぽ回しの範囲が狭くなる' },
      body: { name: '胴体', hz: { cut: 40, pierce: 40, shot: 35, magic: 40 }, el: { fire: 0, water: 15, thunder: 8, ice: 12, dragon: 8 } },
    },
    status: { poison: 2, para: 2, sleep: 1, stun: 2 },
    rewards: [
      { item: MAT.dScale, n: [2, 4], p: 100 }, { item: MAT.dShell, n: [1, 2], p: 80 }, { item: MAT.dFlame, n: [1, 1], p: 45 },
      { item: MAT.dHorn, n: [1, 1], p: 10 }, { item: MAT.dOrb, n: [1, 1], p: 5 },
    ],
    attacks: ['噛みつき', '踏みつけ', 'しっぽ回し', '突進', '火球', '炎のブレス', '咆哮', '尾の大回転', '低空突進', '溶岩吐き', '角突き上げ', '炎の壁', '爪の二連', '尾の叩きつけ', '【上級】火球の雨', '【上級】薙ぎ払いの息', '【上級】火柱の連鎖', '【上級】急降下', '【上級】翼の刃', '【上級】宙返り尾撃', '【上級】溶岩噴出', '【上級】必殺 紅蓮の檻', '【上級】必殺 紅蓮の太陽'],
    tips: '頭は斬撃が、翼は弓がよく通る。水と氷の属性が弱点。炎のブレスは正面にしか届かないので、横か後ろへ回り込もう。',
  },
};
export const monster = id => MONSTERS[id];

// 弱点の★: 全部位の属性通りやすさの最大値から
export function elemStars(m, el) {
  const v = Math.max(...Object.values(m.parts).map(p => p.el[el] || 0));
  return v >= 25 ? 3 : v >= 18 ? 2 : v >= 10 ? 1 : 0;
}
// 報酬を引く
export function rollRewards(table) {
  const out = [];
  for (const r of table) if (Math.random() * 100 < r.p) out.push([r.item, r.n[0] + Math.floor(Math.random() * (r.n[1] - r.n[0] + 1))]);
  return out;
}
export function rollOne(table) {
  let x = Math.random() * 100;
  for (const r of table) { if (x < r.p) return r.item; x -= r.p; }
  return table[0].item;
}
