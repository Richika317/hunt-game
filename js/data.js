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

// ---- 2026-12-12 に届いたモンスター(段階・シリーズ 8〜14)。素材7つ・武器8種・防具1シリーズをこの表からまとめて作る ----
// mats: [キー, 名前, アイテムのファイル名, 説明, 仮アイコン]。順番: 0 基本素材 / 1 2つ目 / 2 3つ目 / 3〜5 部位破壊など / 6 宝玉(まれ)
export const NEWMON = [
  { id: 'skel', tier: 8, sn: '冥王', atk: 1.74, z: 3200, def: .47, az: 1050, stat: ['sleep', 22],
    look: { blade: '#e8d8c8', edge: '#b060ff', guard: '#e0b040', grip: '#4a2a5a', shape: 'gold', glow: '#b060ff', gem: '#c060ff' }, alook: { main: '#5a2a6a', sub: '#e8dcc8', boot: '#3a2a3a', trim: '#e0b040', cape: '#6a2a8a', style: 'ornate' },
    mats: [['sBone', '王の骨', 's_bone', '骸骨王の太い骨。軽くて硬い武具の基本素材', ['rock', '#e8dcc8']], ['sCloth', '紫の衣の切れ端', 's_cloth', 'マントを壊すと手に入る、金の刺しゅうの紫の布', ['plate', '#6a2a8a']],
      ['sPlate', '獅子の金飾り', 's_plate', '鎧から外れた、獅子をかたどった金の飾り', ['plate', '#e0b040']], ['sCrown', '欠けた王冠', 's_crown', '頭を壊すと手に入る、宝石のはまった王冠', ['orb', '#e0b040', '#c060ff']],
      ['sCrystal', '冥紫晶', 's_crystal', '杖を壊すと手に入る、ひびの入った紫の結晶', ['gem', '#b060ff']], ['sSkull', '王のどくろ', 's_skull', '紫の光が残るどくろ。重い', ['rock', '#e8dcc8', '#b060ff']],
      ['sOrb', '冥府の宝玉', 's_orb', 'まれに手に入る、紫の炎が燃える宝玉', ['orb', '#6a2a8a', '#d0a0ff']]],
    wn: { gs: '冥王大剣ロイヤルボーン', db: '冥王短剣ボーンファング', kt: '冥王刀・骨月', ax: '冥王斧クラウンリーパー', mg: '冥王杖ネクロクラウン', bw: '冥王弓ソウルハープ', rp: '冥王細剣レクイエム', sp: '冥王槍デスロード' } },
  { id: 'spider', tier: 9, sn: '毒蜘蛛', atk: 1.78, z: 3400, def: .48, az: 1100, stat: ['poison', 26],
    look: { blade: '#5a3a6a', edge: '#b8f040', guard: '#8a4aaa', grip: '#2a1a30', shape: 'plain', glow: '#b8f040' }, alook: { main: '#4a2a5a', sub: '#8a4aaa', boot: '#2a1a30', trim: '#b8f040', cape: '#e8e0f0', style: 'leather' },
    mats: [['pShell', '毒蜘蛛の甲殻', 'p_shell', '紫に光る硬い甲殻。毒に強い武具の基本素材', ['plate', '#8a4aaa']], ['pFang', '毒蜘蛛の牙', 'p_fang', '毒のしみこんだ白い牙', ['rock', '#e8e0d0']],
      ['pLeg', '毒蜘蛛の脚', 'p_leg', '脚を壊すと手に入る、鋭い脚の節', ['rock', '#5a3a6a']], ['pSilk', '毒蜘蛛の糸', 'p_silk', '鋼より強い白い糸のたば', ['plate', '#f0f0f0']],
      ['pSac', '毒袋', 'p_sac', '腹を壊すと手に入る、緑の毒がたっぷり入った袋', ['orb', '#b8f040']], ['pEye', '紅い単眼', 'p_eye', '頭を壊すと手に入る、赤く光る眼', ['orb', '#e02a2a']],
      ['pOrb', '猛毒の宝玉', 'p_orb', 'まれに手に入る、緑の毒が渦巻く宝玉', ['orb', '#2a8a2a', '#b8f040']]],
    wn: { gs: '毒蜘蛛大剣ヴェノムレッグ', db: '毒蜘蛛短剣スティンガー', kt: '毒蜘蛛刀・紫糸', ax: '毒蜘蛛斧ポイズンクレセント', mg: '毒蜘蛛杖ヴェノムアイ', bw: '毒蜘蛛弓シルクボウ', rp: '毒蜘蛛細剣ニードル', sp: '毒蜘蛛槍ファングスピア' } },
  { id: 'worm', tier: 10, sn: '砂竜虫', atk: 1.82, z: 3600, def: .49, az: 1150, elem: ['water', 28],
    look: { blade: '#d8b888', edge: '#a85a3a', guard: '#8a5a3a', grip: '#6a3a2a', shape: 'rock', glow: '#f0c060' }, alook: { main: '#d8b888', sub: '#a87848', boot: '#6a3a2a', trim: '#a85a3a', cape: '#c8a878', style: 'stone' },
    mats: [['mScale', '砂ワームの鱗', 'm_scale', '砂色の分厚い鱗。武具の基本素材', ['plate', '#d8b888']], ['mTeeth', '砂ワームの歯の輪', 'm_teeth', '口のまわりに並んでいた歯の輪', ['rock', '#f0e8d8']],
      ['mFlesh', '砂ワームの肉', 'm_flesh', '弾力のある分厚い肉', ['plate', '#8a5a4a']], ['mShard', '鱗のかけら', 'm_shard', '背中を壊すと手に入る、割れた鱗', ['rock', '#c8a878']],
      ['mCrystal', '砂水晶', 'm_crystal', '頭を壊すと手に入る、砂の中で育った水晶', ['gem', '#f0d8a0']], ['mStone', '砂ワームの胃石', 'm_stone', 'しっぽを壊すと手に入る、丸い石', ['rock', '#a89a88']],
      ['mOrb', '砂渦の宝玉', 'm_orb', 'まれに手に入る、砂が渦を巻く琥珀色の宝玉', ['orb', '#c87a20', '#f0c060']]],
    wn: { gs: '砂竜虫大剣デューンファング', db: '砂竜虫短剣サンドトゥース', kt: '砂竜虫刀・砂紋', ax: '砂竜虫斧デザートクレセント', mg: '砂竜虫杖アンバーコア', bw: '砂竜虫弓デューンボウ', rp: '砂竜虫細剣サンドニードル', sp: '砂竜虫槍ドリルスパイク' } },
  { id: 'dknight', tier: 11, sn: '闇騎', atk: 1.88, z: 3900, def: .51, az: 1250, elem: ['dragon', 32],
    look: { blade: '#2a2228', edge: '#ff2a3a', guard: '#3a2a30', grip: '#6a1a22', shape: 'plain', glow: '#ff2a3a' }, alook: { main: '#2e262a', sub: '#1e181c', boot: '#141012', trim: '#e02a3a', cape: '#a01a2a', style: 'heavy' },
    mats: [['nPlate', '闇鉄の鎧片', 'n_plate', '赤い光がひび割れに走る黒い鎧のかけら', ['plate', '#2e262a', '#e02a3a']], ['nCloth', '紅の布', 'n_cloth', 'マントを壊すと手に入る、ぼろぼろの紅い布', ['plate', '#a01a2a']],
      ['nBlade', '紅刃のかけら', 'n_blade', '剣を壊すと手に入る、赤く光る刃のかけら', ['rock', '#e02a3a']], ['nHorn', '闇の兜角', 'n_horn', '兜を壊すと手に入る、曲がった角', ['rock', '#2e262a']],
      ['nTear', '血涙の結晶', 'n_tear', '闇の騎士の兜から落ちた、赤いしずくの結晶', ['gem', '#e02a3a']], ['nCrest', '闇の紋章', 'n_crest', '闇の騎士団の紋章', ['orb', '#2e262a', '#e02a3a']],
      ['nOrb', '闇の宝玉', 'n_orb', 'まれに手に入る、赤い闇が渦巻く宝玉', ['orb', '#4a0a14', '#ff4a5a']]],
    wn: { gs: '闇騎大剣ブラッドムーン', db: '闇騎短剣クリムゾンティア', kt: '闇騎刀・紅月', ax: '闇騎斧ナイトメアエッジ', mg: '闇騎杖ブラッドコア', bw: '闇騎弓クリムゾンウィング', rp: '闇騎細剣ダークオース', sp: '闇騎槍ブラッドランス' } },
  { id: 'bear', tier: 12, sn: '氷熊', atk: 1.92, z: 4100, def: .52, az: 1300, elem: ['ice', 30],
    look: { blade: '#a8d8ff', edge: '#e8f4ff', guard: '#c8c8d0', grip: '#3a4a6a', shape: 'plain', glow: '#a8e8ff' }, alook: { main: '#e8f0f8', sub: '#8ac0f0', boot: '#4a5a7a', trim: '#a8d8ff', cape: '#f0f4f8', style: 'leather' },
    mats: [['bFur', '氷熊の白毛皮', 'b_fur', '冷気を通さない真っ白な毛皮。武具の基本素材', ['plate', '#f0f4f8']], ['bIce', '氷熊の氷甲', 'b_ice', '背中を覆っていた氷のよろい', ['plate', '#8ac0f0']],
      ['bFang', '氷熊の牙', 'b_fang', '頭を壊すと手に入る、大きな白い牙', ['rock', '#f0e8d8']], ['bClaw', '氷熊の爪', 'b_claw', '前脚を壊すと手に入る、黒い大きな爪', ['rock', '#2a2a30']],
      ['bShard', '氷柱のかけら', 'b_shard', '背中の氷柱を壊すと手に入る、鋭い氷', ['gem', '#a8d8ff']], ['bMeat', '凍った肉', 'b_meat', '霜のついた分厚い肉。錬金の材料になるかも', ['plate', '#a05a6a']],
      ['bOrb', '氷河の宝玉', 'b_orb', 'まれに手に入る、吹雪が渦巻く宝玉', ['orb', '#3a7ac8', '#e8f4ff']]],
    wn: { gs: '氷熊大剣グレイシャーファング', db: '氷熊短剣フロストクロウ', kt: '氷熊刀・氷華', ax: '氷熊斧ブリザードリーパー', mg: '氷熊杖アイスハート', bw: '氷熊弓フロストボウ', rp: '氷熊細剣アイスニードル', sp: '氷熊槍グレイシャースパイア' } },
  { id: 'eagle', tier: 13, sn: '雷鷲', atk: 1.96, z: 4300, def: .53, az: 1350, elem: ['thunder', 32],
    look: { blade: '#f0e0b0', edge: '#5a8aff', guard: '#e0b040', grip: '#8a7a5a', shape: 'gold', glow: '#8ab0ff', gem: '#5a8aff' }, alook: { main: '#f0e8d8', sub: '#e0b040', boot: '#6a5a3a', trim: '#5a8aff', cape: '#f0e0b0', style: 'ornate' },
    mats: [['eFeather', '大鷲の金羽', 'e_feather', '金色に輝く大きな羽。軽い武具の基本素材', ['plate', '#e0b040']], ['eWhite', '雷の白羽', 'e_white', '雷をためこんだ白い羽', ['plate', '#f0f0f0', '#5a8aff']],
      ['eTalon', '大鷲の鉤爪', 'e_talon', '脚を壊すと手に入る、鋭い鉤爪', ['rock', '#e0b040']], ['eBeak', '大鷲のくちばし', 'e_beak', '頭を壊すと手に入る、金のくちばし', ['rock', '#e0b040']],
      ['eTail', '焦げた尾羽', 'e_tail', '翼を壊すと手に入る、雷で焦げた羽', ['plate', '#8a5a3a']], ['ePouch', '雷袋', 'e_pouch', '雷の力がつまった袋', ['orb', '#5a8aff']],
      ['eOrb', '雷鳴の宝玉', 'e_orb', 'まれに手に入る、稲妻が走る金の宝玉', ['orb', '#e0b040', '#5a8aff']]],
    wn: { gs: '雷鷲大剣サンダーウィング', db: '雷鷲短剣ストームタロン', kt: '雷鷲刀・迅雷', ax: '雷鷲斧スカイクレスト', mg: '雷鷲杖ストームアイ', bw: '雷鷲弓ゴールドウィング', rp: '雷鷲細剣ライトニング', sp: '雷鷲槍スカイスピア' } },
  { id: 'iceq', tier: 14, sn: '氷后', atk: 2.02, z: 4600, def: .55, az: 1450, elem: ['ice', 34],
    look: { blade: '#a8d8ff', edge: '#ffffff', guard: '#c8d0e0', grip: '#c8d0e0', shape: 'gold', glow: '#c8f0ff', gem: '#5aa8ff' }, alook: { main: '#f0f4fa', sub: '#c8d8f0', boot: '#a0b0c8', trim: '#5aa8ff', cape: '#e8f0fa', style: 'ornate' },
    mats: [['qShard', '女王の氷晶', 'q_shard', '青く光る鋭い氷の結晶。武具の基本素材', ['gem', '#5aa8ff']], ['qHair', '女王の銀髪', 'q_hair', '冷たく輝く銀の髪のたば', ['plate', '#e0e0f0']],
      ['qCloth', '凍てつく衣', 'q_cloth', 'ドレスを壊すと手に入る、雪の結晶の刺しゅうの布', ['plate', '#f0f4fa']], ['qTiara', '氷のティアラ', 'q_tiara', '頭を壊すと手に入る、氷の宝石のティアラ', ['gem', '#5aa8ff', '#c8d0e0']],
      ['qIce', '永久氷塊', 'q_ice', '決して溶けない氷のかたまり', ['rock', '#c8e8ff']], ['qStaff', '氷杖のかけら', 'q_staff', '杖を壊すと手に入る、氷の宝石のついたかけら', ['gem', '#5aa8ff']],
      ['qOrb', '氷の女王の宝玉', 'q_orb', 'まれに手に入る、銀河のような光が渦巻く宝玉', ['orb', '#c8d8f0', '#ffffff']]],
    wn: { gs: '氷后大剣クイーンズグレイス', db: '氷后短剣スノーティア', kt: '氷后刀・六花', ax: '氷后斧ダイヤモンドダスト', mg: '氷后杖エターナルフロスト', bw: '氷后弓オーロラボウ', rp: '氷后細剣クリスタルロンド', sp: '氷后槍アイシクルクラウン' } },
  { id: 'tbeast', tier: 15, sn: '雷獣', atk: 2.1, z: 4900, def: .57, az: 1550, elem: ['thunder', 36],
    look: { blade: '#f0e8ff', edge: '#ffe45a', guard: '#e0b040', grip: '#6a4a8a', shape: 'gold', glow: '#ffe45a', gem: '#9a4ae0' }, alook: { main: '#f0eaf8', sub: '#9a5ad0', boot: '#6a3a9a', trim: '#e0b040', cape: '#f0eaf8', style: 'ornate' },
    mats: [['tFur', '雷獣の白毛', 't_fur', 'ふかふかで、さわるとぱちっと静電気が走る白い毛。武具の基本素材', ['plate', '#f0eaf8']], ['tGold', '金の雷飾り', 't_gold', '体に巻きついていた金の飾り。紫の宝石がはまっている', ['gem', '#e0b040', '#9a4ae0']],
      ['tFang', '雷獣の牙', 't_fang', '頭を壊すと手に入る、雷の模様が走る大きな牙', ['claw', '#f8f4ec']], ['tHorn', '金の雷角', 't_horn', 'たてがみを壊すと手に入る、金色の稲妻のかけら', ['claw', '#e0b040']],
      ['tTail', '紫電の尾毛', 't_tail', 'しっぽを壊すと手に入る、紫に光る長い毛のたば', ['plate', '#9a5ad0']], ['tGem', '紫雷石', 't_gem', '雷の力がこもった紫の宝石', ['gem', '#9a4ae0']],
      ['tOrb', '雷光の宝玉', 't_orb', 'まれに手に入る、中で雷がはじけ続ける金色の宝玉', ['orb', '#ffe45a', '#ffffff']]],
    wn: { gs: '雷獣大剣ライジンフォール', db: '雷獣短剣スパークファング', kt: '雷獣刀・紫電', ax: '雷獣斧サンダーハウル', mg: '雷獣杖ボルテックス', bw: '雷獣弓ライトニングウィスプ', rp: '雷獣細剣プラズマステップ', sp: '雷獣槍ゴロゴロスパイア' } },
];
for (const m of NEWMON) for (const [k, n] of m.mats) MAT[k] = n;

// 武器: 8種類 × 5段階(鉄・岩砕き・ゴーレム・地脈・紅蓮竜)。atk は攻撃力の倍率。モンスターを足したら段階(系統)を足す
// look は仮の絵の色(形は種類ごと)。画像 assets/gear/<武器ID>.png があればそちらを使う
import { TYPES } from './weapons.js';
const TIER = [
  { atk: 1.0, cost: {}, z: 0, look: { blade: '#dfe4e8', edge: '#5b6670', guard: '#8a7a5a', grip: '#5a3a1e', shape: 'plain', glow: '#ffffff' } },
  { atk: 1.15, cost: { [MAT.shard]: 4, [MAT.shell]: 2 }, z: 300, look: { blade: '#9a9284', edge: '#4a4438', guard: '#6a6254', grip: '#4a3420', shape: 'rock', glow: '#ffd9a0' } },
  { atk: 1.3, cost: { [MAT.shell]: 4, [MAT.core]: 2, [MAT.head]: 1 }, z: 800, look: { blade: '#4a443c', edge: '#ff8a2a', guard: '#2e2a24', grip: '#3a2a1a', shape: 'magma', glow: '#ff8a2a' } },
  { atk: 1.5, cost: { [MAT.core]: 3, [MAT.crystal]: 2, [MAT.gem]: 1 }, z: 2000, look: { blade: '#b8b0a0', edge: '#e0c060', guard: '#e0c060', grip: '#5a3a1e', shape: 'gold', glow: '#7aff9a', gem: '#5aff8a' } },
  { atk: 1.52, cost: { [MAT.dScale]: 4, [MAT.dShell]: 2, [MAT.dFlame]: 1, [MAT.dHorn]: 1 }, z: 2600, look: { blade: '#b8302a', edge: '#ffb040', guard: '#e0c060', grip: '#5a1a14', shape: 'magma', glow: '#ff7a2a', gem: '#ff5a2a' } }, // 紅蓮竜
  { atk: 1.57, cost: { [MAT.oHide]: 4, [MAT.oFang]: 2, [MAT.oNeck]: 1, [MAT.oClub]: 1 }, z: 1800, look: { blade: '#a89a80', edge: '#e0d0b0', guard: '#6a4a30', grip: '#5a3a20', shape: 'rock', glow: '#c83a2a' } }, // オーク族長(段階5)
  { atk: 1.62, cost: { [MAT.wHide]: 4, [MAT.wFang]: 2, [MAT.wClaw]: 1, [MAT.wEye]: 1 }, z: 2300, look: { blade: '#3a3040', edge: '#b060ff', guard: '#4a4050', grip: '#2a2030', shape: 'plain', glow: '#a050ff' } }, // 影狼(段階6)
  { atk: 1.68, cost: { [MAT.kPlate]: 4, [MAT.kBlade]: 2, [MAT.kCloth]: 1, [MAT.kHelm]: 1 }, z: 3000, look: { blade: '#4a4648', edge: '#c8282a', guard: '#2a2628', grip: '#5a1a1a', shape: 'plain', glow: '#c8282a' } }, // 堕ちた騎士(段階7)
];
for (const m of NEWMON) TIER[m.tier] = { atk: m.atk, cost: { [m.mats[0][1]]: 4, [m.mats[1][1]]: 2, [m.mats[2][1]]: 1, [m.mats[3][1]]: 1 }, z: m.z, look: m.look };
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
for (const m of NEWMON) for (const k in WNAMES) WNAMES[k][m.tier] = m.wn[k];
export const WEAPONS = [];
// 属性と状態異常: 2段階目は状態異常、3段階目(マグマ)は火、4段階目(地脈)は雷
const ST1 = { gs: null, db: ['poison', 14], kt: ['poison', 10], ax: null, mg: ['sleep', 14], bw: ['sleep', 12], rp: ['para', 12], sp: ['para', 12] };
const NM = i => NEWMON.find(m => m.tier === i);
for (const t of TYPES) TIER.forEach((tr, i) => WEAPONS.push({ id: t.id + i, type: t.id, tier: i, name: WNAMES[t.id][i], atk: tr.atk, cost: tr.cost, z: tr.z, look: { ...tr.look, type: t.id },
  elem: i === 2 ? ['fire', 16] : i === 3 ? ['thunder', 18] : i === 4 ? ['fire', 24] : NM(i) ? NM(i).elem || null : null, stat: i === 1 ? ST1[t.id] : i === 5 ? ['poison', 20] : i === 6 ? ['para', 18] : i === 7 ? ['dragon', 26] : NM(i) ? NM(i).stat || null : null })); // 豪牙(オーク族長)は毒、影狼は麻痺、黒騎(堕ちた騎士)は龍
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
  { n: '紅蓮', def: .38, cost: { [MAT.dScale]: 3, [MAT.dShell]: 1, [MAT.dWing]: 1 }, z: 900, // 紅蓮竜
    look: { main: '#8a2a22', sub: '#5a1a16', boot: '#3a1a12', trim: '#e0b050', cape: '#8a1a1a', style: 'ornate' } },
  { n: '豪牙', def: .40, cost: { [MAT.oHide]: 3, [MAT.oFang]: 1, [MAT.oCape]: 1 }, z: 750, // オーク族長
    look: { main: '#6a5442', sub: '#4a3a2c', boot: '#3a2a1a', trim: '#e0d0b0', cape: '#5a3a24', style: 'heavy' } },
  { n: '影牙', def: .42, cost: { [MAT.wHide]: 3, [MAT.wClaw]: 1, [MAT.wMane]: 1 }, z: 850, // 影狼
    look: { main: '#3a3040', sub: '#2a2230', boot: '#1e1a24', trim: '#a050ff', cape: '#2a2030', style: 'leather' } },
  { n: '黒騎', def: .45, cost: { [MAT.kPlate]: 3, [MAT.kShield]: 1, [MAT.kCape]: 1 }, z: 1000, // 堕ちた騎士
    look: { main: '#3a3838', sub: '#2a2828', boot: '#1e1c1c', trim: '#a83a2a', cape: '#5a1a22', style: 'heavy' } },
];
for (const m of NEWMON) SERIES[m.tier] = { n: m.sn, def: m.def, cost: { [m.mats[0][1]]: 3, [m.mats[1][1]]: 1, [m.mats[4][1]]: 1 }, z: m.az, look: m.alook };
const PIECE = { g: ['アーム', '籠手'], b: ['メイル', '鎧'], k: ['フォールド', '腰当て'], f: ['グリーヴ', '具足'] };
export const ARMORS = [];
// 防具には必ずスキルが1つ(Lv1)。シリーズごとにテーマに合わせて決める(持ち主の希望)
// 防具のスキル(2.20、持ち主の希望で種類をばらけさせ、段階が高いほどレベルも高く)。[1つ目, 2つ目]。
// 1つ目のレベル = 1 + 段階/4(段階0〜3 Lv1・4〜7 Lv2・8〜11 Lv3・12〜15 Lv4)、2つ目は段階6から(6〜10 Lv1・11〜15 Lv2)。armorSkills で数える
export const ARMOR_SKILL = [
  { g: ['heal'], b: ['hp'], k: ['stam'], f: ['evade'] },                                                         // 0 ハンター
  { g: ['atk'], b: ['def'], k: ['hp'], f: ['stamfix'] },                                                         // 1 岩殻
  { g: ['break'], b: ['guard'], k: ['hp'], f: ['stam'] },                                                        // 2 剛腕
  { g: ['gauge'], b: ['mpregen'], k: ['elem'], f: ['rolldist'] },                                                // 3 地脈
  { g: ['elem'], b: ['atk'], k: ['rage'], f: ['sprint'] },                                                       // 4 紅蓮
  { g: ['break'], b: ['hp'], k: ['rage'], f: ['stamcont'] },                                                     // 5 豪牙
  { g: ['weak', 'just'], b: ['evade', 'rolldist'], k: ['just', 'stockup'], f: ['sprint', 'evade'] },             // 6 影牙
  { g: ['atk', 'ultdmg'], b: ['guard', 'def'], k: ['gauge', 'motiv'], f: ['just', 'stamfix'] },                  // 7 黒騎
  { g: ['gauge', 'mpfast'], b: ['hp', 'revarmor'], k: ['def', 'revive'], f: ['justheal', 'just'] },              // 8 冥王(骸骨王)
  { g: ['weak', 'elem'], b: ['def', 'stamcont'], k: ['chgspd', 'stam'], f: ['evade', 'sprint'] },                // 9 毒蜘蛛
  { g: ['break', 'atk'], b: ['hp', 'guard'], k: ['reward', 'hp'], f: ['stamfix', 'rolldist'] },                 // 10 砂竜虫
  { g: ['atk', 'rage'], b: ['ultdmg', 'def'], k: ['just', 'stockup'], f: ['evade', 'rolldist'] },                // 11 闇の騎士
  { g: ['break', 'chgspd'], b: ['hp', 'guard'], k: ['def', 'heal'], f: ['stam', 'stamcont'] },                   // 12 氷熊
  { g: ['range', 'weak'], b: ['evade', 'sprint'], k: ['mpregen', 'range'], f: ['rolldist', 'stamfix'] },         // 13 雷鷲
  { g: ['elem', 'mpfast'], b: ['heal', 'wide'], k: ['mpregen', 'gauge'], f: ['justheal', 'evade'] },             // 14 氷后
  { g: ['atk', 'weak'], b: ['ultdmg', 'gauge'], k: ['stockup', 'just'], f: ['sprint', 'rage'] },                 // 15 雷獣
];
export const armorSkills = (series, slot) => { const l = (ARMOR_SKILL[series] || {})[slot] || []; return l.map((id, j) => [id, j ? (series >= 6 ? 1 + Math.floor((series - 6) / 5) : 0) : 1 + Math.floor(series / 4)]).filter(x => x[1] > 0); };

SERIES.forEach((s, i) => SLOTS.forEach(sl => {
  const cost = { ...s.cost };
  if (i === 3 && sl.k === 'b') cost[MAT.gem] = 1; // 地脈の鎧(体)だけ宝玉が必要
  if (i === 4 && sl.k === 'b') cost[MAT.dOrb] = 1; // 紅蓮の鎧(体)は竜玉が必要
  if (i === 4 && sl.k === 'k') cost[MAT.dTail] = 1;
  if (i === 5 && sl.k === 'b') cost[MAT.oMedal] = 1; // 豪牙の鎧(体)は金勲章(2.24。前は首飾りになっていて、金勲章の使い道がなかった)、腰は戦化粧
  if (i === 5 && sl.k === 'k') cost[MAT.oPaint] = 1;
  if (i === 6 && sl.k === 'b') cost[MAT.wOrb] = 1; // 影牙の鎧(体)は宝玉(2.24。前は紫眼になっていて、宝玉の使い道がなかった)、腰は尾
  if (i === 6 && sl.k === 'k') cost[MAT.wTail] = 1;
  if (i === 7 && sl.k === 'b') cost[MAT.kSoul] = 1; // 黒騎の鎧(体)は紋章、腰は黒鉄の塊
  if (i === 7 && sl.k === 'k') cost[MAT.kCloth] = 1;
  const nm = NEWMON.find(m => m.tier === i); if (nm && sl.k === 'b') cost[nm.mats[6][1]] = 1; if (nm && sl.k === 'k') cost[nm.mats[5][1]] = 1; // 新しいモンスター: 体は宝玉、腰は6つ目の素材
  ARMORS.push({ id: sl.k + i, slot: sl.k, series: i, name: s.n + (i ? 'の' + PIECE[sl.k][1] : PIECE[sl.k][0]), def: s.def / 4, cost, z: s.z, look: s.look, skill: (ARMOR_SKILL[i][sl.k] || [])[0], skills: armorSkills(i, sl.k) });
}));
export const armorsOf = slot => ARMORS.filter(a => a.slot === slot);
// 強化(+1〜+5)。武器は攻撃 +4%/段、防具は防御 +2%/段
export const MAX_LV = 5;
export function upgradeCost(it, lv) { // lv: 今の段階(0〜4)。紅蓮竜の装備は紅蓮竜の素材で鍛える
  const s = it.tier ?? it.series, dr = s === 4, oc = s === 5, wf = s === 6, kn = s === 7; // 紅蓮竜・オーク族長の装備はそれぞれの素材で鍛える
  const A = kn ? MAT.kPlate : wf ? MAT.wHide : oc ? MAT.oHide : dr ? MAT.dScale : MAT.shard, B = kn ? MAT.kBlade : wf ? MAT.wFang : oc ? MAT.oFang : dr ? MAT.dShell : MAT.shell, C = kn ? MAT.kHelm : wf ? MAT.wClaw : oc ? MAT.oNeck : dr ? MAT.dFlame : MAT.core;
  const nm = NEWMON.find(m => m.tier === s); if (nm) { const c = { [nm.mats[0][1]]: 2 + lv }; if (lv >= 2) c[nm.mats[1][1]] = lv - 1; if (lv >= 4) c[nm.mats[3][1]] = 1; return { cost: c, z: 180 * (lv + 1) }; }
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
  ...Object.fromEntries(NEWMON.flatMap(m => m.mats.map(([k, n, f, d, ic]) => [n, { key: f, cat: 'mat', desc: d, icon: ic }]))),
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
  { id: 'q_skel', rank: 4, urgent: 1, name: '【緊急】骸骨王', stars: 9, monster: 'skel', limit: 900, reward: 3800, hpMul: 1.2, desc: '王家の地下墓地で骸骨の王が目を覚ました! 倒せばハンターランクが上がる', gems: [1, 2], gemP: .6 },
  // HR5
  { id: 'q_skel2', rank: 5, name: '骸骨王討伐', stars: 9, monster: 'skel', limit: 900, reward: 2400, desc: '地下墓地をさまよう骸骨王を討伐せよ。足元から亡者の手が伸びてくる', gems: [0, 1], gemP: .35 },
  { id: 'q_spider', rank: 5, name: '毒の大蜘蛛討伐', stars: 9, monster: 'spider', limit: 900, reward: 2300, desc: '紫水晶の洞窟に巣を張る大蜘蛛を討伐せよ。毒と糸に気をつけて', gems: [0, 1], gemP: .35 },
  { id: 'q_worm', rank: 5, name: '砂の大ワーム討伐', stars: 9, monster: 'worm', limit: 900, reward: 2400, desc: '砂の遺跡の下を泳ぐ大ワームを討伐せよ。足元からの突き上げに注意', gems: [0, 1], gemP: .35 },
  { id: 'q_golem_ex', rank: 5, name: '【超級】蒼鉄の岩巨人ゴーレム討伐', stars: 8, monster: 'golem', tint: '#3a6aff', limit: 1500, reward: 3000, desc: '蒼い鉄の体を持つ岩巨人。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_dknight', rank: 5, urgent: 1, name: '【緊急】闇の騎士', stars: 10, monster: 'dknight', limit: 900, reward: 3200, desc: '奈落の深淵から闇の騎士が現れた。倒せばハンターランクが上がる', gems: [1, 2], gemP: .5 },
  { id: 'q_bear', rank: 6, name: '氷の巨大熊討伐', stars: 10, monster: 'bear', limit: 900, reward: 2800, desc: '雪原で暴れる氷の巨大熊を討伐せよ。吹雪のときは熊のそばへ', gems: [0, 1], gemP: .4 },
  { id: 'q_eagle', rank: 6, name: '雷の大鷲討伐', stars: 10, monster: 'eagle', limit: 900, reward: 2900, desc: '雷鳴の断崖に巣くう大鷲を討伐せよ。空からの急降下に注意', gems: [0, 1], gemP: .4 },
  { id: 'q_dknight2', rank: 6, name: '闇の騎士討伐', stars: 10, monster: 'dknight', limit: 900, reward: 2700, desc: '深淵をさまよう紅い大剣の騎士を討伐せよ。闇に消えたら足元に注意', gems: [0, 1], gemP: .4 },
  { id: 'q_skel_hr', rank: 6, name: '【上級】骸骨王討伐', stars: 11, monster: 'skel', limit: 900, reward: 3600, hpMul: 2.2, dmgMul: 1.4, desc: '紫の炎をまとう骸骨王。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_spider_hr', rank: 6, name: '【上級】毒の大蜘蛛討伐', stars: 11, monster: 'spider', limit: 900, reward: 3500, hpMul: 2.2, dmgMul: 1.4, desc: '猛毒をたくわえた大蜘蛛。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_worm_hr', rank: 6, name: '【上級】砂の大ワーム討伐', stars: 11, monster: 'worm', limit: 900, reward: 3600, hpMul: 2.2, dmgMul: 1.4, desc: '砂嵐を呼ぶ大ワーム。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_dragon_ex', rank: 6, name: '【超級】蒼炎の紅蓮竜討伐', stars: 10, monster: 'dragon', tint: '#30a0ff', limit: 1500, reward: 4800, desc: '蒼い炎を吐く紅蓮竜。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_orc_ex', rank: 6, name: '【超級】翠牙のオーク族長討伐', stars: 10, monster: 'orc', tint: '#40c060', limit: 1500, reward: 4000, desc: '緑の戦化粧の族長。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_wolf_ex', rank: 6, name: '【超級】琥珀の影狼討伐', stars: 11, monster: 'wolf', tint: '#ffa020', limit: 1500, reward: 4800, desc: '琥珀色の毛並みの影狼。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_knight_ex', rank: 6, name: '【超級】黄金の堕ちた騎士討伐', stars: 11, monster: 'knight', tint: '#e0b030', limit: 1500, reward: 5200, desc: '黄金の鎧の騎士。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_iceq', rank: 6, urgent: 1, name: '【緊急】氷の女王', stars: 11, monster: 'iceq', limit: 900, reward: 3600, desc: '雪原の奥の氷の城から女王が現れた。倒せばハンターランクが上がる', gems: [1, 2], gemP: .5 },
  { id: 'q_iceq2', rank: 7, name: '氷の女王討伐', stars: 11, monster: 'iceq', limit: 900, reward: 3100, desc: '雪原を凍らせる氷の女王を討伐せよ。絶対零度は雪の結晶の印の上へ', gems: [0, 1], gemP: .45 },
  { id: 'q_dknight_hr', rank: 7, name: '【上級】闇の騎士討伐', stars: 12, monster: 'dknight', limit: 900, reward: 4000, hpMul: 2.2, dmgMul: 1.4, desc: '紅い月の力を得た闇の騎士。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_bear_hr', rank: 7, name: '【上級】氷の巨大熊討伐', stars: 12, monster: 'bear', limit: 900, reward: 4200, hpMul: 2.2, dmgMul: 1.4, desc: '吹雪をまとって猛る巨大熊。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_eagle_hr', rank: 7, name: '【上級】雷の大鷲討伐', stars: 12, monster: 'eagle', limit: 900, reward: 4300, hpMul: 2.2, dmgMul: 1.4, desc: '雷雲を従える大鷲。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_skel_ex', rank: 7, name: '【超級】翡翠の骸骨王討伐', stars: 13, monster: 'skel', tint: '#40ff90', limit: 1500, reward: 5400, desc: '翡翠の炎をまとう骸骨王。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_spider_ex', rank: 7, name: '【超級】紅の毒の大蜘蛛討伐', stars: 13, monster: 'spider', tint: '#ff3050', limit: 1500, reward: 5300, desc: '紅い大蜘蛛。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_worm_ex', rank: 7, name: '【超級】紫晶の砂の大ワーム討伐', stars: 13, monster: 'worm', tint: '#9040ff', limit: 1500, reward: 5400, desc: '紫の結晶をまとう大ワーム。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_tbeast', rank: 7, urgent: 1, name: '【緊急】雷獣', stars: 12, monster: 'tbeast', limit: 900, reward: 4000, desc: '浮島の雷雲から雷獣が降りてきた。倒せばハンターランクが上がる', gems: [1, 2], gemP: .55 },
  { id: 'q_tbeast2', rank: 8, name: '雷獣討伐', stars: 12, monster: 'tbeast', limit: 900, reward: 3400, desc: '稲妻のように駆ける雷獣を討伐せよ。雷の檻が閉じる前に外へ', gems: [0, 1], gemP: .45 },
  { id: 'q_iceq_hr', rank: 8, name: '【上級】氷の女王討伐', stars: 13, monster: 'iceq', limit: 900, reward: 4600, hpMul: 2.2, dmgMul: 1.4, desc: 'オーロラをまとう氷の女王。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_tbeast_hr', rank: 8, name: '【上級】雷獣討伐', stars: 13, monster: 'tbeast', limit: 900, reward: 5000, hpMul: 2.2, dmgMul: 1.4, desc: '雷神の力に目覚めた雷獣。未鑑定の宝石が必ず手に入る', gems: [1, 2], gemP: 1 },
  { id: 'q_dknight_ex', rank: 8, name: '【超級】蒼月の闇の騎士討伐', stars: 14, monster: 'dknight', tint: '#3060ff', limit: 1500, reward: 6000, desc: '蒼い月の騎士。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_bear_ex', rank: 8, name: '【超級】灼熱の氷の巨大熊討伐', stars: 14, monster: 'bear', tint: '#ff7030', limit: 1500, reward: 6200, desc: '熱をまとった巨大熊。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_eagle_ex', rank: 8, name: '【超級】碧雷の雷の大鷲討伐', stars: 14, monster: 'eagle', tint: '#40ffd0', limit: 1500, reward: 6300, desc: '碧い雷の大鷲。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_iceq_ex', rank: 8, name: '【超級】桜氷の氷の女王討伐', stars: 15, monster: 'iceq', tint: '#ff50b0', limit: 1500, reward: 6800, desc: '桜色の氷の女王。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_tbeast_ex', rank: 8, name: '【超級】紅雷の雷獣討伐', stars: 15, monster: 'tbeast', tint: '#ff3030', limit: 1500, reward: 7500, desc: '紅い雷の雷獣。体力が多く、攻撃のあとに余波の輪が来る。未鑑定の宝石が2つ以上手に入る', gems: [2, 3], gemP: 1 },
  { id: 'q_fangel', rank: 8, urgent: 1, name: '【緊急】堕天使長', stars: 13, monster: null, desc: '準備中(HR8の緊急クエスト)' },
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
