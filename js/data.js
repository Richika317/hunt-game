// ゲームのデータ(装備・クエスト・素材・見た目)

// キャラの見た目(性別・髪型・髪の色)。頭は防具なし。
// 画像: assets/head/face_m.png / face_f.png(髪なしの横顔)、assets/hair/<髪型ID>.png(明るい灰色で描いた髪。色はゲームで付ける)
export const SEXES = [{ id: 'f', name: '女性' }, { id: 'm', name: '男性' }];
export const HAIRS = [
  { id: 'long', name: 'ロング' }, { id: 'pony', name: 'ポニーテール' }, { id: 'twin', name: 'ツインテール' },
  { id: 'bob', name: 'ボブ' }, { id: 'short', name: 'ショート' }, { id: 'spiky', name: 'ツンツン' },
];
export const HAIR_COLORS = ['#e8e8f0', '#f4d27a', '#c8742a', '#7a3a1a', '#2a2420', '#c43a3a', '#f4a4c4', '#5a8ae0', '#5ac48a', '#9a6ae0'];
export const defaultAp = () => ({ s: 'f', h: 'long', c: HAIR_COLORS[0] });
export function cleanAp(a) {
  const o = defaultAp(); if (!a || typeof a !== 'object') return o;
  if (SEXES.some(x => x.id === a.s)) o.s = a.s;
  if (HAIRS.some(x => x.id === a.h)) o.h = a.h;
  if (HAIR_COLORS.includes(a.c)) o.c = a.c;
  return o;
}

// 素材
export const MAT = {
  shard: '岩巨人の欠片',
  shell: '岩巨人の岩殻',
  core: '魔晶の核',
  head: '岩巨人の頭殻',
  arm: '岩巨人の剛腕',
  crystal: '背中の魔晶石',
  gem: '地脈の宝玉',
  // 紅蓮竜
  dScale: '紅蓮竜の鱗', dShell: '紅蓮竜の甲殻', dFlame: '竜の炎袋', dHorn: '紅蓮竜の角', dWing: '紅蓮竜の翼膜', dTail: '紅蓮竜の尾', dOrb: '紅蓮の竜玉',
  // オーク族長
  oHide: 'オークの厚皮', oFang: '族長の大牙', oNeck: '骨と羽根の首飾り', oClub: '族長の棍棒のかけら', oCape: '族長の毛皮', oPaint: '戦化粧の壺', oMedal: '族長の金勲章',
  // 影狼
  wHide: '影狼の黒毛皮', wFang: '影狼の牙', wClaw: '影狼の鉤爪', wMane: '影のたてがみ', wTail: '影狼の尾', wEye: '影狼の紫眼', wOrb: '影月の宝玉',
  // 堕ちた騎士
  kPlate: '黒鉄の鎧片', kCloth: '黒鉄の塊', kBlade: '堕ちた刃のかけら', kHelm: '砕けた兜飾り', kShield: '黒鉄の盾片', kCape: '騎士のマント', kSoul: '堕ちた騎士団の紋章',
};

// 武器: 8種類 × 5段階(鉄・岩砕き・ゴーレム・地脈・紅蓮竜)。atk は攻撃力の倍率。モンスターを足したら段階(系統)を足す
// look は仮の絵の色(形は種類ごと)。画像 assets/gear/<武器ID>.png があればそちらを使う
import { TYPES } from './weapons.js';
const TIER = [
  { atk: 1.0, cost: {}, z: 0, look: { blade: '#dfe4e8', edge: '#5b6670', guard: '#8a7a5a', grip: '#5a3a1e', shape: 'plain', glow: '#ffffff' } },
  { atk: 1.15, cost: { [MAT.shard]: 4, [MAT.shell]: 2 }, z: 300, look: { blade: '#9a9284', edge: '#4a4438', guard: '#6a6254', grip: '#4a3420', shape: 'rock', glow: '#ffd9a0' } },
  { atk: 1.3, cost: { [MAT.shell]: 4, [MAT.core]: 2, [MAT.head]: 1 }, z: 800, look: { blade: '#4a443c', edge: '#ff8a2a', guard: '#2e2a24', grip: '#3a2a1a', shape: 'magma', glow: '#ff8a2a' } },
  { atk: 1.5, cost: { [MAT.core]: 3, [MAT.crystal]: 2, [MAT.gem]: 1 }, z: 2000, look: { blade: '#b8b0a0', edge: '#e0c060', guard: '#e0c060', grip: '#5a3a1e', shape: 'gold', glow: '#7aff9a', gem: '#5aff8a' } },
  { atk: 1.62, cost: { [MAT.dScale]: 4, [MAT.dShell]: 2, [MAT.dFlame]: 1, [MAT.dHorn]: 1 }, z: 2600, look: { blade: '#b8302a', edge: '#ffb040', guard: '#e0c060', grip: '#5a1a14', shape: 'magma', glow: '#ff7a2a', gem: '#ff5a2a' } }, // 紅蓮竜
  { atk: 1.42, cost: { [MAT.oHide]: 4, [MAT.oFang]: 2, [MAT.oNeck]: 1, [MAT.oClub]: 1 }, z: 1800, look: { blade: '#a89a80', edge: '#e0d0b0', guard: '#6a4a30', grip: '#5a3a20', shape: 'rock', glow: '#c83a2a' } }, // オーク族長(段階5)
  { atk: 1.56, cost: { [MAT.wHide]: 4, [MAT.wFang]: 2, [MAT.wClaw]: 1, [MAT.wEye]: 1 }, z: 2300, look: { blade: '#3a3040', edge: '#b060ff', guard: '#4a4050', grip: '#2a2030', shape: 'plain', glow: '#a050ff' } }, // 影狼(段階6)
  { atk: 1.68, cost: { [MAT.kPlate]: 4, [MAT.kBlade]: 2, [MAT.kCloth]: 1, [MAT.kHelm]: 1 }, z: 3000, look: { blade: '#4a4648', edge: '#c8282a', guard: '#2a2628', grip: '#5a1a1a', shape: 'plain', glow: '#c8282a' } }, // 堕ちた騎士(段階7)
];
const WNAMES = {
  gs: ['鉄の大剣', '岩砕きの大剣', 'ゴーレムブレイカー', '地脈大剣グランガイア', '紅蓮大剣ドラグフレア', '豪牙大剣オルグクラッシュ', '影狼大剣ノクスファング', '黒騎大剣ルインブレイド'],
  db: ['鉄の短剣', '岩刃の短剣', 'ゴーレムファング', '地脈刃ガイアエッジ', '紅蓮牙ヒートファング', '豪牙短剣オルグファング', '影牙短刀シャドウクロウ', '黒騎短剣ブラッドピアス'],
  kt: ['鉄の刀', '岩斬りの刀', '岩巨人斬・灼', '地脈刀・天昇', '紅蓮刀・焔鱗', '豪牙刀・骨砕', '影狼刀・朧月', '黒騎刀・堕月'],
  ax: ['鉄の斧', '岩砕きの斧', 'ゴーレムクラッシャー', '地脈大斧ガイアロード', '紅蓮斧ドラゴンヘッド', '豪牙斧オルグブレイカー', '影狼斧ナイトリーパー', '黒騎斧ドゥームクレスト'],
  mg: ['見習いの杖', '魔晶の杖', 'ゴーレムロッド', '地脈杖ガイアノヴァ', '紅蓮杖ドラグコア', '豪牙杖トーテムロッド', '影月杖ルナシェイド', '黒騎杖フォールンソウル'],
  bw: ['狩人の弓', '岩殻の弓', 'ゴーレムボウ', '地脈弓アセンドアロー', '紅蓮弓ウィングフレア', '豪牙弓ボーンハンター', '影狼弓ムーンハウル', '黒騎弓レクイエム'],
  rp: ['鉄のレイピア', '岩針のレイピア', 'ゴーレムスティング', '地脈細剣グランフェイト', '紅蓮細剣スカーレット', '豪牙細剣ボーンスティング', '影狼細剣ノクターン', '黒騎細剣ノワールオース'],
  sp: ['鉄の槍', '岩穿ちの槍', 'ゴーレムランス', '地脈槍ガイアスパイア', '紅蓮槍ドラグスパイク', '豪牙槍オルグランス', '影狼槍シャドウスパイア', '黒騎槍ルインランス'],
};
export const WEAPONS = [];
// 属性と状態異常: 2段階目は状態異常、3段階目(マグマ)は火、4段階目(地脈)は雷
const ST1 = { gs: null, db: ['poison', 14], kt: ['poison', 10], ax: null, mg: ['sleep', 14], bw: ['sleep', 12], rp: ['para', 12], sp: ['para', 12] };
for (const t of TYPES) TIER.forEach((tr, i) => WEAPONS.push({ id: t.id + i, type: t.id, tier: i, name: WNAMES[t.id][i], atk: tr.atk, cost: tr.cost, z: tr.z, look: { ...tr.look, type: t.id },
  elem: i === 2 ? ['fire', 16] : i === 3 ? ['thunder', 18] : i === 4 ? ['fire', 24] : null, stat: i === 1 ? ST1[t.id] : i === 5 ? ['poison', 20] : i === 6 ? ['para', 18] : i === 7 ? ['dragon', 26] : null })); // 豪牙(オーク族長)は毒、影狼は麻痺、黒騎(堕ちた騎士)は龍
export const weaponsOf = type => WEAPONS.filter(w => w.type === type);

// 防具は「手・体・腰・足」の4部位。シリーズ(見た目と素材)ごとに4部位そろっている。
// 部位ごとに別々に作成・装備・強化できる。頭は防具なし(キャラの顔と髪を見せる)。
export const SLOTS = [
  { k: 'g', name: '手' }, { k: 'b', name: '体' }, { k: 'k', name: '腰' }, { k: 'f', name: '足' },
];
// look は仮の絵の色と形。画像 assets/armor/<部位ID>/<パーツ>.png があればそちらを使う
const SERIES = [
  { n: 'ハンター', def: 0, cost: {}, z: 0,
    look: { main: '#b8894a', sub: '#8a6a40', boot: '#3a2a1a', trim: '#5a4630', cape: '#9a2a24', style: 'leather' } },
  { n: '岩殻', def: .15, cost: { [MAT.shard]: 2, [MAT.shell]: 1 }, z: 100,
    look: { main: '#8d8473', sub: '#6e665a', boot: '#3e3a32', trim: '#ff9a3a', cape: '#4a4438', style: 'stone' } },
  { n: '剛腕', def: .25, cost: { [MAT.shell]: 1, [MAT.arm]: 1, [MAT.shard]: 2 }, z: 250,
    look: { main: '#6a6254', sub: '#8d8473', boot: '#2e2a24', trim: '#ff7a2a', cape: '#2e2a24', style: 'heavy' } },
  { n: '地脈', def: .35, cost: { [MAT.crystal]: 1, [MAT.core]: 1, [MAT.shell]: 1 }, z: 600,
    look: { main: '#c8c0b0', sub: '#a09886', boot: '#5a4a30', trim: '#e0c060', cape: '#2a6a4a', style: 'ornate' } },
  { n: '紅蓮', def: .42, cost: { [MAT.dScale]: 3, [MAT.dShell]: 1, [MAT.dWing]: 1 }, z: 900, // 紅蓮竜
    look: { main: '#8a2a22', sub: '#5a1a16', boot: '#3a1a12', trim: '#e0b050', cape: '#8a1a1a', style: 'ornate' } },
  { n: '豪牙', def: .38, cost: { [MAT.oHide]: 3, [MAT.oFang]: 1, [MAT.oCape]: 1 }, z: 750, // オーク族長
    look: { main: '#6a5442', sub: '#4a3a2c', boot: '#3a2a1a', trim: '#e0d0b0', cape: '#5a3a24', style: 'heavy' } },
  { n: '影牙', def: .40, cost: { [MAT.wHide]: 3, [MAT.wClaw]: 1, [MAT.wMane]: 1 }, z: 850, // 影狼
    look: { main: '#3a3040', sub: '#2a2230', boot: '#1e1a24', trim: '#a050ff', cape: '#2a2030', style: 'leather' } },
  { n: '黒騎', def: .45, cost: { [MAT.kPlate]: 3, [MAT.kShield]: 1, [MAT.kCape]: 1 }, z: 1000, // 堕ちた騎士
    look: { main: '#3a3838', sub: '#2a2828', boot: '#1e1c1c', trim: '#a83a2a', cape: '#5a1a22', style: 'heavy' } },
];
const PIECE = { g: ['アーム', '籠手'], b: ['メイル', '鎧'], k: ['フォールド', '腰当て'], f: ['グリーヴ', '具足'] };
export const ARMORS = [];
// 防具には必ずスキルが1つ(Lv1)。シリーズごとにテーマに合わせて決める(持ち主の希望)
export const ARMOR_SKILL = [
  { g: 'heal', b: 'hp', k: 'stam', f: 'evade' },     // ハンター
  { g: 'atk', b: 'def', k: 'hp', f: 'stam' },        // 岩殻
  { g: 'break', b: 'def', k: 'hp', f: 'stam' },      // ゴーレム
  { g: 'gauge', b: 'hp', k: 'elem', f: 'evade' },    // 地脈
  { g: 'elem', b: 'atk', k: 'def', f: 'evade' },     // 紅蓮
  { g: 'break', b: 'hp', k: 'atk', f: 'stam' },      // 豪牙
  { g: 'weak', b: 'evade', k: 'just', f: 'stam' },   // 影牙
  { g: 'atk', b: 'def', k: 'gauge', f: 'just' },     // 黒騎
];
SERIES.forEach((s, i) => SLOTS.forEach(sl => {
  const cost = { ...s.cost };
  if (i === 3 && sl.k === 'b') cost[MAT.gem] = 1; // 地脈の鎧(体)だけ宝玉が必要
  if (i === 4 && sl.k === 'b') cost[MAT.dOrb] = 1; // 紅蓮の鎧(体)は竜玉が必要
  if (i === 4 && sl.k === 'k') cost[MAT.dTail] = 1;
  if (i === 5 && sl.k === 'b') cost[MAT.oNeck] = 1; // 豪牙の鎧(体)は首飾り、腰は戦化粧
  if (i === 5 && sl.k === 'k') cost[MAT.oPaint] = 1;
  if (i === 6 && sl.k === 'b') cost[MAT.wEye] = 1; // 影牙の鎧(体)は紫眼、腰は尾
  if (i === 6 && sl.k === 'k') cost[MAT.wTail] = 1;
  if (i === 7 && sl.k === 'b') cost[MAT.kSoul] = 1; // 黒騎の鎧(体)は紋章、腰は黒鉄の塊
  if (i === 7 && sl.k === 'k') cost[MAT.kCloth] = 1;
  ARMORS.push({ id: sl.k + i, slot: sl.k, series: i, name: s.n + (i ? 'の' + PIECE[sl.k][1] : PIECE[sl.k][0]), def: s.def / 4, cost, z: s.z, look: s.look, skill: ARMOR_SKILL[i][sl.k] });
}));
export const armorsOf = slot => ARMORS.filter(a => a.slot === slot);
// 強化(+1〜+5)。武器は攻撃 +4%/段、防具は防御 +2%/段
export const MAX_LV = 5;
export function upgradeCost(it, lv) { // lv: 今の段階(0〜4)。紅蓮竜の装備は紅蓮竜の素材で鍛える
  const s = it.tier ?? it.series, dr = s === 4, oc = s === 5, wf = s === 6, kn = s === 7; // 紅蓮竜・オーク族長の装備はそれぞれの素材で鍛える
  const A = kn ? MAT.kPlate : wf ? MAT.wHide : oc ? MAT.oHide : dr ? MAT.dScale : MAT.shard, B = kn ? MAT.kBlade : wf ? MAT.wFang : oc ? MAT.oFang : dr ? MAT.dShell : MAT.shell, C = kn ? MAT.kHelm : wf ? MAT.wClaw : oc ? MAT.oNeck : dr ? MAT.dFlame : MAT.core;
  const c = { [A]: 2 + lv };
  if (lv >= 2) c[B] = lv - 1;
  if (lv >= 4) c[C] = 1;
  return { cost: c, z: 150 * (lv + 1) };
}
export const atkOf = (w, lv) => w.atk * (1 + .04 * (lv || 0));
export const defOf = (a, lv) => a.def + .005 * (lv || 0);
// 4部位の防御の合計(最大60%)
export const totalDef = st => Math.min(.6, SLOTS.reduce((n, sl) => { const a = ARMORS.find(x => x.id === st.equip[sl.k]); return n + (a ? defOf(a, st.lv[a.id]) : 0); }, 0));
export const gear = id => WEAPONS.find(w => w.id === id) || ARMORS.find(a => a.id === id);

// アイテムの一覧(チェストのマス目に出す情報)。cat: use 使う物(手持ちに入れられる) / mat 素材 / gem 宝石
// 画像 assets/items/<key>.png があればアイコンに使う
export const ITEMS = {
  'ポーション': { key: 'potion', cat: 'use', max: 10, heal: 40, desc: '体力を回復する(手持ちに10個まで)', icon: ['bottle', '#5ad05a'] },
  'ハイポーション': { key: 'hipotion', cat: 'use', max: 5, heal: 75, desc: '体力を大きく回復する(手持ちに5個まで)', icon: ['bottle', '#2a9a4a', '#e0c060'] },
  [MAT.shard]: { key: 'shard', cat: 'mat', desc: 'ゴーレムの体から剥がれた岩のかけら。武具の基本素材', icon: ['rock', '#8d8473', '#ff9a3a'] },
  [MAT.shell]: { key: 'shell', cat: 'mat', desc: '分厚く硬い岩の甲殻', icon: ['plate', '#9a917f'] },
  [MAT.core]: { key: 'core', cat: 'mat', desc: 'ゴーレムを動かす魔力の核。脈打つように光る', icon: ['orb', '#ff8a2a'] },
  [MAT.head]: { key: 'head', cat: 'mat', desc: '頭部を破壊すると手に入る頑丈な殻', icon: ['rock', '#7d7262', '#ffd35a'] },
  [MAT.arm]: { key: 'arm', cat: 'mat', desc: '剛腕を破壊すると手に入る巨大な拳', icon: ['rock', '#6e665a'] },
  [MAT.crystal]: { key: 'crystal', cat: 'mat', desc: '背中の魔晶石を破壊すると手に入る結晶', icon: ['gem', '#b98cff'] },
  [MAT.gem]: { key: 'gem_earth', cat: 'mat', desc: 'まれに手に入る宝玉。中で炎が揺らめく', icon: ['orb', '#e03a2a', '#ffcf4a'] },
  [MAT.dScale]: { key: 'd_scale', cat: 'mat', desc: '紅蓮竜の赤い鱗。熱に強い武具の基本素材', icon: ['rock', '#c83a2a'] },
  [MAT.dShell]: { key: 'd_shell', cat: 'mat', desc: '黒く硬い竜の甲殻', icon: ['plate', '#3a2a2a'] },
  [MAT.dFlame]: { key: 'd_flame', cat: 'mat', desc: '中で炎がゆらめく袋。火の力をもつ', icon: ['orb', '#ff7a2a'] },
  [MAT.dHorn]: { key: 'd_horn', cat: 'mat', desc: '頭を破壊すると手に入る、根元から折れた角', icon: ['rock', '#e0c890'] },
  [MAT.dWing]: { key: 'd_wing', cat: 'mat', desc: '翼を破壊すると手に入る、破れた翼膜', icon: ['plate', '#8a2a22'] },
  [MAT.dTail]: { key: 'd_tail', cat: 'mat', desc: 'しっぽを破壊すると手に入る、尾の先', icon: ['rock', '#a8302a'] },
  [MAT.dOrb]: { key: 'd_orb', cat: 'mat', desc: 'まれに手に入る深紅の宝玉。中で炎が渦巻く', icon: ['orb', '#e02a1a', '#ffb040'] },
  [MAT.oHide]: { key: 'o_hide', cat: 'mat', desc: 'オークの分厚い獣の皮。丈夫な武具の基本素材', icon: ['plate', '#8a7a62'] },
  [MAT.oFang]: { key: 'o_fang', cat: 'mat', desc: '大きく黄ばんだ族長の牙', icon: ['rock', '#e0d0b0'] },
  [MAT.oNeck]: { key: 'o_neck', cat: 'mat', desc: '骨と羽根で作られた族長の首飾り', icon: ['orb', '#c8a070'] },
  [MAT.oClub]: { key: 'o_club', cat: 'mat', desc: '棍棒を破壊すると手に入る、大きな棍棒のかけら', icon: ['rock', '#c8a878', '#c83a2a'] },
  [MAT.oCape]: { key: 'o_cape', cat: 'mat', desc: '肩の骨飾りを壊すと手に入る、毛皮のマントの切れ端', icon: ['plate', '#5a3a24'] },
  [MAT.oPaint]: { key: 'o_paint', cat: 'mat', desc: '血のように赤い戦化粧の壺。力がみなぎる', icon: ['bottle', '#c83a2a'] },
  [MAT.wHide]: { key: 'w_hide', cat: 'mat', desc: '夜の闇を吸ったような影狼の毛皮。軽くて丈夫', icon: ['plate', '#3a3040'] },
  [MAT.wFang]: { key: 'w_fang', cat: 'mat', desc: '黒く光る鋭い牙', icon: ['rock', '#2a2430'] },
  [MAT.wClaw]: { key: 'w_claw', cat: 'mat', desc: '大地をえぐる影狼の鉤爪', icon: ['rock', '#3a3040'] },
  [MAT.wMane]: { key: 'w_mane', cat: 'mat', desc: '影のたてがみを壊すと手に入る、揺らめく影の毛', icon: ['plate', '#4a3a60', '#a050ff'] },
  [MAT.wTail]: { key: 'w_tail', cat: 'mat', desc: 'しっぽを破壊すると手に入る、ふさふさの黒い尾', icon: ['plate', '#2a2230'] },
  [MAT.wEye]: { key: 'w_eye', cat: 'mat', desc: '頭を壊すとまれに手に入る、紫に光る眼の結晶', icon: ['orb', '#a050ff', '#e0b0ff'] },
  [MAT.wOrb]: { key: 'w_orb', cat: 'mat', desc: 'まれに手に入る、影と月の力を宿した宝玉', icon: ['orb', '#6a3aa0', '#d0a0ff'] },
  [MAT.kPlate]: { key: 'k_plate', cat: 'mat', desc: '堕ちた騎士の黒い鎧のかけら。重く丈夫', icon: ['plate', '#3a3838'] },
  [MAT.kCloth]: { key: 'k_cloth', cat: 'mat', desc: '騎士の体からはがれ落ちた、黒い鉄の塊。重い', icon: ['rock', '#3a3838'] },
  [MAT.kBlade]: { key: 'k_blade', cat: 'mat', desc: '大剣から欠け落ちた黒い刃', icon: ['rock', '#4a4648'] },
  [MAT.kHelm]: { key: 'k_helm', cat: 'mat', desc: '兜を壊すと手に入る、角のような兜飾り', icon: ['rock', '#5a5658', '#c8282a'] },
  [MAT.kShield]: { key: 'k_shield', cat: 'mat', desc: '盾を壊すと手に入る、黒鉄の盾のかけら', icon: ['plate', '#4a4648'] },
  [MAT.kCape]: { key: 'k_cape', cat: 'mat', desc: 'マントを壊すと手に入る、ぼろぼろの赤いマント', icon: ['plate', '#5a1a22'] },
  [MAT.kSoul]: { key: 'k_soul', cat: 'mat', desc: 'まれに手に入る、堕ちた騎士団の紋章。今も黒い力がしみ出ている', icon: ['orb', '#4a4648', '#c8d0ff'] },
  [MAT.oMedal]: { key: 'o_medal', cat: 'mat', desc: 'まれに手に入る、族長の金の勲章', icon: ['orb', '#e0b040', '#fff0a0'] },
  '未鑑定の宝石': { key: 'gem_raw', cat: 'gem', desc: '宝石鑑定士に見せるとスキル付きの宝石になる', icon: ['rock', '#8a7a6a', '#d8c8a8'] },
  // 錬金で作る、狩りで使う物(アイテム選択で使う)
  'エクスポーション': { key: 'elixir', cat: 'use', max: 2, heal: 999, desc: '体力を全回復する', icon: ['bottle', '#e04a8a', '#ffd98a'] },
  'スタミナポーション': { key: 'stamina', cat: 'use', max: 3, buff: ['stam', 90], desc: '90秒間スタミナが減らない', icon: ['bottle', '#f0b030'] },
  'アタックポーション': { key: 'might', cat: 'use', max: 3, buff: ['atk', 120], desc: '120秒間 攻撃力 +10%', icon: ['bottle', '#d83a2a'] },
  'テレポートクリスタル': { key: 'teleport', cat: 'use', max: 3, tele: 5, desc: '狩り場で使うと5秒の詠唱のあとベースキャンプへ戻る(回避でやめられる)', icon: ['gem', '#6ac8ff'] },
  'ディフェンスポーション': { key: 'armor', cat: 'use', max: 3, buff: ['def', 120], desc: '120秒間 受けるダメージ -15%', icon: ['bottle', '#5a8ae0'] },
  // 農場
  '薬草': { key: 'herb', cat: 'farm', desc: 'ポーションの材料', icon: ['leaf', '#5ac44a'] },
  '美味しいキノコ': { key: 'mushroom', cat: 'farm', desc: 'ポーションの材料になるキノコ', icon: ['shroom', '#d8823a'] },
  'ハチミツ': { key: 'honey', cat: 'farm', desc: '薬の効き目を強めるハチミツ', icon: ['orb', '#f0b030', '#fff0a0'] },
  '魔力草': { key: 'manaherb', cat: 'farm', desc: '魔力を帯びた草。強い薬の材料', icon: ['leaf', '#9a6ae0'] },
  '薬草の種': { key: 'seed_herb', cat: 'seed', desc: '農場に植えると10分で薬草が育つ', icon: ['seed', '#7ac44a'] },
  'キノコの菌床': { key: 'seed_mushroom', cat: 'seed', desc: '農場に植えると20分で美味しいキノコが育つ', icon: ['seed', '#4a8ae0'] },
  '蜜花の種': { key: 'seed_honey', cat: 'seed', desc: '農場に植えると30分でハチミツがとれる', icon: ['seed', '#f0b030'] },
  '魔力草の種': { key: 'seed_mana', cat: 'seed', desc: '農場に植えると40分で魔力草が育つ', icon: ['seed', '#9a6ae0'] },
};
// 農場の作物(min: 育つまでの分)
export const CROPS = {
  '薬草の種': { yield: '薬草', n: [3, 5], min: 10, color: '#5ac44a' },
  'キノコの菌床': { yield: '美味しいキノコ', n: [2, 3], min: 20, color: '#4a8ae0' },
  '蜜花の種': { yield: 'ハチミツ', n: [2, 3], min: 30, color: '#f0b030' },
  '魔力草の種': { yield: '魔力草', n: [2, 3], min: 40, color: '#9a6ae0' },
};
export const PLOTS = 6;
// 錬金のレシピ(作った物はチェストへ)
export const RECIPES = [
  { out: 'ポーション', n: 1, in: { '薬草': 1, '美味しいキノコ': 1 } },
  { out: 'ハイポーション', n: 1, in: { 'ポーション': 1, 'ハチミツ': 1 } },
  { out: 'エクスポーション', n: 1, in: { 'ハイポーション': 1, '魔力草': 1, [MAT.core]: 1 } },
  { out: 'スタミナポーション', n: 1, in: { '魔力草': 1, 'ハチミツ': 1 } },
  { out: 'アタックポーション', n: 1, in: { '魔力草': 1, [MAT.shard]: 2 } },
  { out: 'ディフェンスポーション', n: 1, in: { '魔力草': 1, [MAT.shell]: 1 } },
  { out: 'アタックポーション', n: 2, in: { '魔力草': 1, [MAT.dFlame]: 1 } }, // 竜の炎袋で2つ作れる
  { out: 'アタックポーション', n: 2, in: { 'ハチミツ': 1, [MAT.oPaint]: 1 } }, // 戦化粧の壺でも2つ
  { out: 'スタミナポーション', n: 2, in: { 'ハチミツ': 1, [MAT.wEye]: 1 } }, // 影狼の紫眼でも2つ
  { out: 'ディフェンスポーション', n: 2, in: { 'ハチミツ': 1, [MAT.kCloth]: 1 } }, // 黒鉄の塊でも2つ
];
export const itemInfo = n => ITEMS[n] || { key: '', cat: 'mat', desc: '', icon: ['rock', '#8a8070'] };
export const POUCH_SLOTS = 10; // 手持ちのマス数(持ち主の希望で10)

// アイテム屋(買った物はチェストへ)
export const SHOP = [
  { id: 'ポーション', name: 'ポーション', desc: '体力を回復する', z: 30 },
  { id: 'ハイポーション', name: 'ハイポーション', desc: '体力を大きく回復する', z: 80 },
  { id: 'テレポートクリスタル', name: 'テレポートクリスタル', desc: '狩り場からベースキャンプへ戻る(詠唱5秒)', z: 120 },
  { id: '薬草の種', name: '薬草の種', desc: '農場で薬草が育つ(10分)', z: 20 },
  { id: 'キノコの菌床', name: 'キノコの菌床', desc: '農場で美味しいキノコが育つ(20分)', z: 30 },
  { id: '蜜花の種', name: '蜜花の種', desc: '農場でハチミツがとれる(30分)', z: 50 },
  { id: '魔力草の種', name: '魔力草の種', desc: '農場で魔力草が育つ(40分)', z: 80 },
];

// クエスト。monster が null のものは画像待ちで受注できない
// クエストはハンターランク(HR)ごと。rank: 受けられるようになるHR。urgent: 緊急クエスト(そのランクのボス。倒すとHRが1上がる)
// そのランクの普通のクエストを5回クリアすると、そのランクの緊急クエストが出る(URGENT_NEED)。10階層ごとのボス(姉妹作と同じ順)が緊急クエストのボス
export const URGENT_NEED = 5;
export const QUESTS = [
  // 普通のクエストはモンスターをゲームに入れた順にランクへ(持ち主の希望): HR1 ゴーレム → HR2 紅蓮竜 → HR3 オーク族長 → HR4 影狼・堕ちた騎士(HR5 ができるまでは騎士もここ)
  // 緊急クエストは姉妹作の10階層ごとのボスの順(RANK_BOSS)
  // HR1
  { id: 'q_golem2', rank: 1, name: '岩巨人ゴーレム討伐', stars: 1, monster: 'golem', limit: 900, reward: 600, hpMul: .8, dmgMul: .85, desc: '岩場に現れた岩巨人を討伐せよ', gems: [0, 1], gemP: .2 },
  { id: 'q_golem', rank: 1, urgent: 1, name: '【緊急】岩巨人ゴーレム', stars: 2, monster: 'golem', limit: 900, reward: 1000, hpMul: 1.2, desc: '怒り狂った岩巨人が村の近くに! 倒せばハンターランクが上がる', gems: [0, 1], gemP: .4 },
  // HR2
  { id: 'q_dragon2', rank: 2, name: '紅蓮竜討伐', stars: 3, monster: 'dragon', limit: 900, reward: 1100, hpMul: .85, dmgMul: .9, desc: '火山のふもとに降り立った紅蓮竜を討伐せよ', gems: [0, 1], gemP: .25 },
  { id: 'q_orc', rank: 2, urgent: 1, name: '【緊急】オーク族長', stars: 4, monster: 'orc', limit: 900, reward: 1800, desc: 'オークの族長が森のとりでで暴れている! 倒せばハンターランクが上がる', gems: [0, 1], gemP: .45 },
  // HR3
  { id: 'q_orc2', rank: 3, name: 'オーク族長討伐', stars: 5, monster: 'orc', limit: 900, reward: 1400, desc: '森のとりでを根城にするオークの族長を討伐せよ', gems: [0, 1], gemP: .3 },
  { id: 'q_golem_hr', rank: 3, name: '【上級】岩巨人ゴーレム討伐', stars: 5, monster: 'golem', limit: 900, reward: 2000, hpMul: 2.2, dmgMul: 1.4, desc: '強くなった岩巨人。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_dragon', rank: 3, urgent: 1, name: '【緊急】紅蓮竜', stars: 6, monster: 'dragon', limit: 900, reward: 2600, hpMul: 1.2, desc: '怒りに燃える紅蓮竜が火山から飛び立った! 倒せばハンターランクが上がる', gems: [0, 1], gemP: .5 },
  // HR4
  { id: 'q_wolf', rank: 4, name: '影狼討伐', stars: 7, monster: 'wolf', limit: 900, reward: 1500, desc: '月夜の森にひそむ影狼を討伐せよ。影にまぎれて素早く襲ってくる', gems: [0, 1], gemP: .3 },
  { id: 'q_knight', rank: 4, name: '堕ちた騎士討伐', stars: 7, monster: 'knight', limit: 900, reward: 1800, desc: '崩れた城跡をさまよう、黒い鎧の騎士を討伐せよ', gems: [0, 1], gemP: .32 },
  { id: 'q_dragon_hr', rank: 4, name: '【上級】紅蓮竜討伐', stars: 8, monster: 'dragon', limit: 900, reward: 3200, hpMul: 2.2, dmgMul: 1.4, desc: '怒りに燃える紅蓮竜。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_orc_hr', rank: 4, name: '【上級】オーク族長討伐', stars: 8, monster: 'orc', limit: 900, reward: 2600, hpMul: 2.2, dmgMul: 1.4, desc: '戦化粧で猛り狂う族長。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_wolf_hr', rank: 4, name: '【上級】影狼討伐', stars: 9, monster: 'wolf', limit: 900, reward: 3200, hpMul: 2.2, dmgMul: 1.4, desc: '紫の眼を燃やす影狼。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_knight_hr', rank: 4, name: '【上級】堕ちた騎士討伐', stars: 9, monster: 'knight', limit: 900, reward: 3600, hpMul: 2.2, dmgMul: 1.4, desc: '黒い力に飲まれた騎士。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_skel', rank: 4, urgent: 1, name: '【緊急】骸骨王', stars: 9, monster: null, desc: '画像の準備中(HR4の緊急クエスト)' },
];
// HRごとの緊急クエストのボス(姉妹作の10階層ごとのボスと同じ順)。まだ作っていないボスは準備中
export const RANK_BOSS = ['', 'ゴーレム', 'オーク族長', '紅蓮竜', '骸骨王', '闇の騎士', '氷の女王', '雷獣', '堕天使長', '魔王の影', '迷宮の主'];

export const quest = id => QUESTS.find(q => q.id === id);

// 見た目に関わる装備だけを取り出す(マルチで他の人に送る)
// 重ね着(st.layer): 見た目だけ別の持っている装備にする。武器は同じ種類のときだけ。e に本当の装備(調べる画面の「装備」タブ用)
export const gearOf = st => { const e = st.equip, L = st.layer || {}, ok = k => L[k] && L[k] !== e[k] && (st.owned || []).includes(L[k]) && (k !== 'w' || L.w.slice(0, 2) === e.w.slice(0, 2));
  const o = { w: e.w, wl: st.lv[e.w] || 0, g: e.g, b: e.b, k: e.k, f: e.f }, ly = ['w', 'g', 'b', 'k', 'f'].filter(ok);
  if (ly.length) { o.e = { ...o }; for (const k of ly) o[k] = L[k]; if (ly.includes('w')) o.wl = 0; }
  return o; };
export const cleanGear = g => {
  const o = { w: 'gs0', wl: 0, g: 'g0', b: 'b0', k: 'k0', f: 'f0' };
  if (!g || typeof g !== 'object') return o;
  if (WEAPONS.some(w => w.id === g.w)) o.w = g.w; else if (/^w[0-3]$/.test(g.w || '')) o.w = 'gs' + g.w[1];
  for (const k of ['g', 'b', 'k', 'f']) if (ARMORS.some(a => a.id === g[k] && a.slot === k)) o[k] = g[k];
  o.wl = Math.max(0, Math.min(MAX_LV, g.wl | 0));
  if (g.e && typeof g.e === 'object' && !g.e.e) o.e = cleanGear(g.e);
  return o;
};
export const lookOf = (ap, g) => ({ ap: cleanAp(ap), ...cleanGear(g) });
