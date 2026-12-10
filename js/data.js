// ゲームのデータ(装備・クエスト・素材・見た目)

// プレイヤーの見た目。画像(ポーズのコマ)が届いたら frames に登録する。
// frames が無い間は仮の絵(色違い)で描く。
export const AVATARS = [
  { id: 'red', name: '紅', cape: '#9a2a24', armor: '#b8894a', hair: '#e8d2a8', plume: '#e0892a' },
  { id: 'blue', name: '蒼', cape: '#2a4a9a', armor: '#9aa6b4', hair: '#3a2a20', plume: '#5ab4ff' },
  { id: 'pink', name: '桜', cape: '#c45a8a', armor: '#e8d8e0', hair: '#f4b4cc', plume: '#ff8ac0' },
  { id: 'green', name: '翠', cape: '#2f6b3a', armor: '#8a7a5a', hair: '#c8a060', plume: '#9ae060' },
  { id: 'black', name: '黒', cape: '#2a2230', armor: '#4a4250', hair: '#e8e8f0', plume: '#a05aff' },
  { id: 'gold', name: '金', cape: '#7a5a1a', armor: '#e0c060', hair: '#8a4a20', plume: '#fff0a0' },
];
export const avatar = id => AVATARS.find(a => a.id === id) || AVATARS[0];

// 素材
export const MAT = {
  shard: '岩巨人の欠片',
  shell: '岩巨人の岩殻',
  core: '魔晶の核',
  head: '岩巨人の頭殻',
  arm: '岩巨人の剛腕',
  crystal: '背中の魔晶石',
  gem: '地脈の宝玉',
};

// 武器(大剣)。atk は攻撃力の倍率
export const WEAPONS = [
  { id: 'w0', name: '鉄の大剣', atk: 1.0, cost: {}, z: 0 },
  { id: 'w1', name: '岩砕きの大剣', atk: 1.15, cost: { [MAT.shard]: 4, [MAT.shell]: 2 }, z: 300 },
  { id: 'w2', name: 'ゴーレムブレイカー', atk: 1.3, cost: { [MAT.shell]: 4, [MAT.core]: 2, [MAT.head]: 1 }, z: 800 },
  { id: 'w3', name: '地脈大剣グランガイア', atk: 1.5, cost: { [MAT.core]: 3, [MAT.crystal]: 2, [MAT.gem]: 1 }, z: 2000 },
];
// 防具。def は受けるダメージを減らす割合
export const ARMORS = [
  { id: 'a0', name: 'ハンター装備', def: 0, cost: {}, z: 0 },
  { id: 'a1', name: '岩殻の鎧', def: .15, cost: { [MAT.shard]: 5, [MAT.shell]: 3 }, z: 400 },
  { id: 'a2', name: '剛腕の鎧', def: .25, cost: { [MAT.shell]: 4, [MAT.arm]: 2, [MAT.core]: 1 }, z: 1000 },
  { id: 'a3', name: '地脈の鎧', def: .35, cost: { [MAT.crystal]: 2, [MAT.gem]: 1, [MAT.core]: 2 }, z: 2500 },
];
export const gear = id => WEAPONS.find(w => w.id === id) || ARMORS.find(a => a.id === id);

// アイテム屋
export const SHOP = [
  { id: 'potG', name: '回復薬グレート', desc: '体力を大きく回復(狩りに5個まで持てる)', z: 60, max: 5 },
];

// クエスト。monster が null のものは画像待ちで受注できない
export const QUESTS = [
  { id: 'q_golem', name: '岩巨人ゴーレム討伐', stars: 3, monster: 'golem', limit: 900, reward: 800, desc: '岩場に現れた岩巨人を討伐せよ' },
  { id: 'q_dragon', name: '紅蓮竜討伐', stars: 5, monster: null, desc: '画像の準備中' },
  { id: 'q_orc', name: 'オーク族長討伐', stars: 4, monster: null, desc: '画像の準備中' },
  { id: 'q_wolf', name: '影狼討伐', stars: 4, monster: null, desc: '画像の準備中' },
  { id: 'q_knight', name: '堕ちた騎士討伐', stars: 6, monster: null, desc: '画像の準備中' },
];
export const quest = id => QUESTS.find(q => q.id === id);
