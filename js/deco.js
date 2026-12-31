// 地面の飾り(花・草むら・茂み・キノコ・落ち葉・小石・切り株…)。殺風景にならないように村・農場・キャンプ・狩り場に散らす
// 絵は assets/town/deco_<名前>.png(発注リストの sheet_deco)。まだ無い絵は代わりの絵(alt)で描き、それも無ければ描かない
import { ctx, YS, cachedImg } from './core.js';

// n: 絵の名前 / w: 幅 / wt: 出やすさ / alt: 絵が無いときの代わり(assets/ からの道)
// flat: 地面に平たい物(人より必ず下に描く) / solid: ぶつかる大きさ(茂み・切り株・丸太)
export const DECO = [
  { n: 'flower_y', w: 46, wt: 5, alt: 'town/tuft' }, // 黄色い小花
  { n: 'flower_w', w: 44, wt: 5, alt: 'town/tuft' }, // 白い小花
  { n: 'flower_p', w: 44, wt: 4 }, // ピンクの小花
  { n: 'flower_b', w: 42, wt: 3 }, // 青紫の小花
  { n: 'dandelion', w: 34, wt: 3 }, // たんぽぽ
  { n: 'grass1', w: 50, wt: 6, alt: 'town/tuft' }, // 草むら
  { n: 'grass2', w: 40, wt: 5, alt: 'town/tuft' }, // 小さな草むら
  { n: 'fern', w: 56, wt: 3 }, // シダ
  { n: 'clover', flat: 1, w: 46, wt: 3 }, // クローバー(地面に平たく)
  { n: 'bush', solid: 22, w: 76, wt: 2 }, // 茂み
  { n: 'mush', w: 30, wt: 2 }, // キノコ
  { n: 'leaves', flat: 1, w: 52, wt: 2 }, // 落ち葉
  { n: 'stones', w: 40, wt: 3, alt: 'rocks/small' }, // 小石
  { n: 'stump', solid: 20, w: 56, wt: 1 }, // 切り株
  { n: 'log', solid: 26, w: 96, wt: 1 }, // 倒れた丸太
  { n: 'puddle', flat: 1, w: 70, wt: 1 }, // 水たまり
];
// 土地ごとの飾り(発注リストの deco_<土地>。絵は assets/town/deco_<土地>_<名前>.png)。土地を足すたびにここと発注リストに足す
const SAND = ['#c8a060', '#f0d8a0', '#a07840'], GREEN = ['#3e6a2a', '#7aa04a', '#5a3a20'], RED = ['#a8482a', '#e07a4a', '#7a3020'], WOOD = ['#4a3220', '#9a6a3a', '#6a4a2a'], PURP = ['#8a4aff', '#e0b0ff', '#4a3a6a'], DARK = ['#4a4250', '#8a8090', '#2a2430'],
  ICE = ['#8ad0ff', '#e0f4ff', '#5a9ad0'], SNOW = ['#e0eaf4', '#ffffff', '#8a96a4'], MARB = ['#e8e0d0', '#ffffff', '#c8a040'], GOLD = ['#e0b040', '#fff0a0', '#a07820'], STONE = ['#8a8a8c', '#c8c8c8', '#6a6a6c'], DARKR = ['#4a2a34', '#c83040', '#2a1a20'];
// 土地の大物(stage_<土地> の絵 assets/town/s_<土地>_<名前>.png): [名前, 幅, 出やすさ, ぶつかる大きさ(0 はぶつからない), 壊れるかけらの色, 平たい]
const B = (set, list) => list.map(([n, w, wt, solid, brk, flat]) => ({ n: 's_' + set + '_' + n, img: 'town/s_' + set + '_' + n, w, wt, ...(solid ? { solid } : {}), ...(brk ? { brk } : {}), ...(flat ? { flat: 1 } : {}) }));
const L = (set, list) => list.map(([n, w, wt, o]) => ({ n: set + '_' + n, w, wt, ...o })); // 4つ目に { flat: 1 } や { solid: 20 } を書ける
export const DECO_SETS = {
  meadow: DECO, // 村・草原
  farm: L('farm', [['hay', 70, 2], ['scarecrow', 70, 1], ['basket', 46, 2], ['pumpkin', 44, 3], ['sunflower', 40, 3], ['barrow', 76, 1], ['tools', 50, 1], ['sack', 44, 2], ['can', 34, 2], ['bucket', 34, 2], ['pampas', 70, 2], ['post', 30, 2]]),
  camp: L('camp', [['straw', 66, 2], ['bedroll', 70, 1], ['pot', 50, 1], ['torch', 26, 2], ['rack', 70, 1], ['desk', 76, 1], ['seat', 44, 2], ['lantern', 24, 2], ['sack', 44, 2], ['rope', 36, 2], ['flag', 40, 1], ['box', 46, 2]]),
  volcano: [ // 火山の狩り場の絵(stage_volcano)+ deco_volcano(届いたら)
    { n: 'vv', img: 'town/v_vent', w: 96, wt: 2, solid: 26 }, { n: 'vc', img: 'town/v_crystal', w: 62, wt: 3 }, { n: 'vt', img: 'town/v_tree', w: 130, wt: 2, solid: 24 }, { n: 'vp', img: 'town/v_pebbles', w: 90, wt: 4, flat: 1 },
    ...L('volcano', [['ash', 56, 4, { flat: 1 }], ['crack', 70, 3, { flat: 1 }], ['obsidian', 44, 3], ['sulfur', 40, 2], ['bones', 50, 1], ['charlog', 90, 1, { solid: 24 }], ['stump', 56, 1, { solid: 18 }], ['steam', 50, 1], ['glowrock', 44, 2], ['pebbles', 44, 4, { flat: 1 }], ['fire', 30, 2], ['weed', 44, 3]])],
  ruins: [ // 堕ちた騎士の狩り場(崩れた城跡)の絵(stage_knight)。柱・かがり火・旗はぶつかり、モンスターの攻撃で壊れる(hunt.js の BREAKS)
    { n: 'kn_pillar1', img: 'town/kn_pillar1', w: 90, wt: 1.4, solid: 22 }, { n: 'kn_pillar2', img: 'town/kn_pillar2', w: 96, wt: 1.2, solid: 22 }, { n: 'kn_brazier', img: 'town/kn_brazier', w: 64, wt: .8, solid: 18 },
    { n: 'kn_banner', img: 'town/kn_banner', w: 80, wt: .8, solid: 8 }, { n: 'kn_grave', img: 'town/kn_grave', w: 130, wt: .8, solid: 30 }, { n: 'kn_rubble', img: 'town/kn_rubble', w: 150, wt: .8, solid: 40 },
    { n: 'kn_vines', img: 'town/kn_vines', w: 110, wt: .6 }],
  wolfwood: [ // 影狼の狩り場(月夜の森)の絵(stage_wolf)。木はぶつかり、モンスターの攻撃で倒れる(hunt.js の BREAKS)
    { n: 'wf_tree1', img: 'town/wf_tree1', w: 190, wt: 1.6, solid: 22 }, { n: 'wf_tree2', img: 'town/wf_tree2', w: 180, wt: 1.2, solid: 22 }, { n: 'wf_bluetree', img: 'town/wf_bluetree', w: 200, wt: 1.4, solid: 26 },
    { n: 'wf_shroom', img: 'town/wf_shroom', w: 70, wt: 2 }, { n: 'wf_rock', img: 'town/wf_rock', w: 110, wt: 1, solid: 34 }, { n: 'wf_log', img: 'town/wf_log', w: 130, wt: .8, solid: 30 },
    { n: 'wf_mist', img: 'town/wf_mist', w: 170, wt: .8, flat: 1 }, { n: 'wf_flower', img: 'town/wf_flower', w: 60, wt: 2 }, { n: 'wf_clawrock', img: 'town/wf_clawrock', w: 100, wt: .7, solid: 30 }],
  orcfort: [ // オークの狩り場の絵(stage_orc)。木・斧の切り株・たき火・トーテムはぶつかり、モンスターの攻撃で壊れる(hunt.js の BREAKS)
    { n: 'of_pine1', img: 'town/of_pine1', w: 150, wt: 2.5, solid: 22 }, { n: 'of_pine2', img: 'town/of_pine2', w: 165, wt: 2, solid: 22 }, { n: 'of_stump', img: 'town/of_stump', w: 96, wt: 1.2, solid: 26 },
    { n: 'of_fire', img: 'town/of_fire', w: 92, wt: 1, solid: 30 }, { n: 'of_totem', img: 'town/of_totem', w: 54, wt: 1.2, solid: 14 }, { n: 'of_bones', img: 'town/of_bones', w: 120, wt: 1.5, flat: 1 }],
  orc: L('orc', [['mushroom', 34, 3], ['fern', 50, 4], ['bones', 52, 2, { flat: 1 }], ['arrows', 34, 2], ['ashes', 60, 1, { flat: 1 }], ['axe', 46, 1, { flat: 1 }], ['skull', 36, 1], ['mossrock', 54, 3, { solid: 20 }], ['logs', 80, 1, { solid: 28 }], ['mud', 74, 2, { flat: 1 }], ['roots', 66, 2], ['totem', 30, 1, { solid: 10 }]]),
  wolf: L('wolf', [['glowshroom', 36, 4], ['flower', 40, 3], ['fern', 52, 4], ['mossrock', 50, 3, { solid: 18 }], ['roots', 66, 2, { flat: 1 }], ['leaves', 54, 3, { flat: 1 }], ['fireflies', 50, 2], ['web', 50, 1], ['bones', 52, 1, { flat: 1 }], ['stump', 50, 2, { solid: 18 }], ['mistpool', 76, 1, { flat: 1 }], ['clawrock', 50, 1, { solid: 18 }]]),
  knight: L('knight', [['bricks', 56, 4, { solid: 16 }], ['tile', 60, 3, { flat: 1 }], ['sword', 26, 2], ['shield', 42, 1, { flat: 1 }], ['helmet', 34, 1], ['weeds', 44, 4, { flat: 1 }], ['ivy', 60, 2, { flat: 1 }], ['candles', 28, 2], ['grave', 40, 1, { solid: 14 }], ['skull', 30, 1], ['armor', 56, 1, { flat: 1 }], ['chains', 50, 1, { flat: 1 }]]),
  // ---- 2026-12-12 に届いた12の土地(stage_<土地> の大物は B(土地, …)、deco_<土地> の小物は L)。brk: 壊れるときのかけらの色(hunt.js の BREAKS に入る) ----
  desertbig: B('desert', [['cactus', 80, 2, 16, SAND], ['pear', 70, 1.5, 18, GREEN], ['redrock', 150, 1, 44, RED], ['column', 90, 1, 22, SAND], ['ribs', 150, .7, 0], ['tree', 140, 1, 20, WOOD], ['sphinx', 160, .5, 50, SAND], ['dune1', 170, 1.2, 0, null, 1], ['jackal', 150, .5, 46, SAND], ['dune2', 160, 1.2, 0, null, 1]]),
  desert: L('desert', [['cactus', 40, 3, { solid: 10 }], ['pebbles', 50, 4, { flat: 1 }], ['grass', 50, 4], ['bones', 54, 2, { flat: 1 }], ['pot', 50, 1], ['flower', 36, 2], ['scorpion', 44, 1], ['crack', 70, 3, { flat: 1 }], ['sand', 70, 2, { flat: 1 }], ['redstone', 44, 2], ['shards', 46, 1, { flat: 1 }], ['twig', 46, 2, { flat: 1 }]]),
  cavebig: B('cave', [['crystal1', 110, 1.5, 26, PURP], ['crystal2', 120, 1.2, 26, PURP], ['pillar', 100, 1.2, 26, DARK], ['stalactite', 120, .6, 0], ['darkrock', 140, 1, 40, DARK], ['web', 150, .6, 0], ['pool1', 150, 1, 0, null, 1], ['rocks1', 130, 1, 34, DARK], ['pool2', 150, .8, 0, null, 1], ['rocks2', 130, 1, 34, DARK]]),
  cave: L('cave', [['crystal', 46, 3], ['pebbles', 50, 4, { flat: 1 }], ['shroom', 44, 3], ['web', 56, 2, { flat: 1 }], ['bone', 40, 2, { flat: 1 }], ['shard', 44, 2], ['puddle', 70, 2, { flat: 1 }], ['moss', 60, 3, { flat: 1 }], ['ore', 46, 2], ['pickaxe', 50, 1, { flat: 1 }], ['sparkle', 50, 2, { flat: 1 }], ['wing', 50, 1, { flat: 1 }]]),
  snowbig: B('snow', [['pine', 140, 2, 22, GREEN], ['oldtree', 170, 1, 24, WOOD], ['icepeak', 130, 1, 32, ICE], ['iceblock', 120, 1.2, 34, ICE], ['pond', 170, .8, 0, null, 1], ['snowrock', 130, 1.2, 34, SNOW], ['crystal', 100, 1.2, 20, ICE], ['drift1', 150, 1.2, 0, null, 1], ['icesprout', 100, 1, 0], ['drift2', 150, 1, 0, null, 1]]),
  snow: L('snow', [['ball', 34, 2], ['iceshard', 46, 3, { flat: 1 }], ['grass', 50, 4], ['rocks', 54, 3], ['twig', 50, 2, { flat: 1 }], ['icicle', 50, 1], ['steps', 60, 2, { flat: 1 }], ['flower', 40, 3], ['bone', 50, 1, { flat: 1 }], ['pile', 56, 3], ['wind', 70, 2, { flat: 1 }], ['stump', 54, 1, { solid: 18 }]]),
  templebig: B('temple', [['pillar1', 80, 2, 20, MARB], ['pillar2', 80, 1.5, 20, MARB], ['sun', 110, .6, 30, GOLD], ['eclipse', 110, .6, 30, GOLD], ['candela', 70, 1, 14, GOLD], ['altar', 170, .4, 50, MARB], ['stairs1', 150, .5, 44, MARB], ['arch', 150, .6, 30, MARB], ['stairs2', 150, .5, 44, MARB], ['gate', 160, .5, 30, MARB]]),
  temple: L('temple', [['gold', 46, 3, { flat: 1 }], ['petals', 50, 3, { flat: 1 }], ['candle', 30, 3], ['feather', 40, 2, { flat: 1 }], ['sparkle', 50, 2, { flat: 1 }], ['blackstone', 34, 2], ['pebbles', 46, 3, { flat: 1 }], ['sunsign', 54, 1, { flat: 1 }], ['emblem', 46, 1], ['shield', 54, 1], ['scrolls', 50, 1, { flat: 1 }], ['prayer', 60, 1, { solid: 16 }]]),
  meadow2big: B('meadow2', [['oak', 190, 1.5, 26, GREEN], ['blossom', 160, 1.5, 22, GREEN], ['rock', 120, 1.2, 34, STONE], ['bush', 100, 2, 24, GREEN], ['mound', 160, 1, 0, null, 1], ['arch', 140, .5, 30, STONE], ['log', 130, 1, 30, WOOD], ['grass', 70, 2, 0], ['branch', 120, .8, 26, WOOD], ['reeds', 70, 1.5, 0]]),
  meadow2: L('meadow2', [['flowers', 46, 5], ['grass', 50, 6], ['pebbles', 44, 3, { flat: 1 }], ['shroom', 40, 2], ['clover', 40, 3, { flat: 1 }], ['antler', 44, 1, { flat: 1 }], ['feather', 36, 1, { flat: 1 }], ['wheat', 44, 3], ['dandelion', 42, 3], ['stump', 54, 1, { solid: 18 }], ['puddle', 70, 1, { flat: 1 }], ['leaves', 50, 2, { flat: 1 }]]),
  cryptbig: B('crypt', [['pillar1', 90, 1.5, 22, STONE], ['pillar2', 90, 1.5, 22, STONE], ['coffin', 140, 1, 40, STONE], ['bones', 120, 1, 0], ['candela', 70, 1, 14, PURP], ['graves', 150, 1, 36, STONE], ['flag', 80, .8, 8, PURP], ['knight', 110, .5, 30, STONE], ['banner', 80, .8, 8, STONE], ['king', 110, .5, 30, STONE]]),
  crypt: L('crypt', [['skull', 36, 3], ['bones', 56, 4, { flat: 1 }], ['candle', 30, 3], ['dagger', 46, 1, { flat: 1 }], ['urn', 50, 2], ['glowstones', 54, 3, { flat: 1 }], ['web', 54, 2, { flat: 1 }], ['chain', 56, 2, { flat: 1 }], ['slabs', 60, 3, { flat: 1 }], ['helmet', 40, 1], ['tile', 60, 2, { flat: 1 }], ['grave', 44, 2, { solid: 14 }]]),
  shorebig: B('shore', [['column', 90, 1.2, 22, STONE], ['fallen', 140, 1, 34, STONE], ['coral', 120, 1.2, 30, RED], ['conch', 100, .6, 24, SAND], ['kelp', 90, 1.5, 0], ['wreck', 180, .5, 44, WOOD], ['rock1', 150, 1, 40, STONE], ['arch', 150, .5, 30, STONE], ['rock2', 150, 1, 40, STONE], ['gate', 150, .5, 30, STONE]]),
  shore: L('shore', [['shell', 36, 4, { flat: 1 }], ['starfish', 34, 3, { flat: 1 }], ['coral', 40, 3], ['seaweed', 44, 3], ['rocks', 50, 3], ['pearl', 22, 1, { flat: 1 }], ['driftwood', 56, 2, { flat: 1 }], ['puddle', 70, 3, { flat: 1 }], ['fishbone', 46, 2, { flat: 1 }], ['urn', 46, 1], ['foam', 60, 2, { flat: 1 }], ['crab', 34, 2]]),
  deepwoodbig: B('deepwood', [['tree1', 200, 1.5, 26, GREEN], ['tree2', 200, 1.2, 26, GREEN], ['tree3', 190, 1.2, 26, GREEN], ['stump', 120, 1, 30, WOOD], ['rock', 120, 1, 34, STONE], ['shrine', 150, .4, 40, STONE], ['lilies', 70, 1.5, 0], ['log', 140, 1, 32, WOOD], ['bells', 70, 1.5, 0], ['branch', 130, .8, 28, WOOD]]),
  deepwood: L('deepwood', [['lilies', 44, 3], ['fern', 54, 5], ['shroom', 40, 3], ['mossrock', 50, 3, { solid: 16 }], ['roots', 60, 2, { flat: 1 }], ['leaves', 50, 3, { flat: 1 }], ['ivy', 56, 2, { flat: 1 }], ['acorns', 36, 2, { flat: 1 }], ['stump', 54, 1, { solid: 18 }], ['fireflies', 50, 2], ['puddle', 70, 1, { flat: 1 }], ['twig', 50, 2, { flat: 1 }]]),
  cliffbig: B('cliff', [['spire1', 120, 1.5, 32, STONE], ['spire2', 130, 1, 32, STONE], ['deadtree', 150, 1.2, 20, WOOD], ['nest', 110, .5, 26, WOOD], ['ledge', 170, .6, 44, STONE], ['crystal', 90, 1, 20, GOLD], ['stump', 100, 1, 24, WOOD], ['slab1', 150, 1, 0, null, 1], ['fallen', 150, 1, 30, WOOD], ['slab2', 150, 1, 0, null, 1]]),
  cliff: L('cliff', [['pebbles', 46, 4, { flat: 1 }], ['burnt', 50, 3], ['shards', 46, 2, { flat: 1 }], ['feather', 46, 2, { flat: 1 }], ['rocks', 50, 3], ['grass', 54, 4], ['crack', 70, 3, { flat: 1 }], ['bones', 54, 1, { flat: 1 }], ['egg', 40, 1, { flat: 1 }], ['flowers', 40, 3], ['slab', 60, 2, { flat: 1 }], ['twig', 50, 2, { flat: 1 }]]),
  skybig: B('sky', [['pillar1', 80, 2, 20, MARB], ['pillar2', 80, 1.5, 20, MARB], ['island', 130, .6, 0], ['scales', 100, .5, 26, GOLD], ['tree', 150, 1.2, 24, GREEN], ['cloud', 150, 1, 0, null, 1], ['halo1', 130, .5, 36, ICE], ['arch', 150, .6, 30, MARB], ['halo2', 130, .5, 36, GOLD], ['ruin', 160, .6, 34, MARB]]),
  sky: L('sky', [['flowers', 46, 4], ['goldfeather', 44, 2, { flat: 1 }], ['pebbles', 46, 3, { flat: 1 }], ['cloud', 70, 2, { flat: 1 }], ['sparkle', 50, 2, { flat: 1 }], ['gold', 44, 2, { flat: 1 }], ['grass', 50, 5], ['feather', 44, 2, { flat: 1 }], ['crystal', 44, 2], ['bird', 50, 1, { solid: 14 }], ['emblem', 50, 1, { flat: 1 }], ['petals', 50, 3, { flat: 1 }]]),
  abyssbig: B('abyss', [['spire1', 130, 1.5, 32, DARKR], ['spire2', 140, 1, 30, DARKR], ['crystal', 100, 1.2, 24, RED], ['tree', 150, 1.2, 20, DARKR], ['wing', 120, .6, 0], ['flame', 70, 1, 0], ['obelisk', 80, 1, 18, DARKR], ['skull', 100, .8, 0], ['arch', 110, .7, 22, DARKR], ['ribs', 130, .8, 0]]),
  abyss: L('abyss', [['pebbles', 50, 4, { flat: 1 }], ['crack', 70, 4, { flat: 1 }], ['feather', 44, 2, { flat: 1 }], ['flame', 40, 2], ['grass', 50, 4], ['bone', 46, 2, { flat: 1 }], ['shards', 46, 2, { flat: 1 }], ['smoke', 80, 2, { flat: 1 }], ['mask', 46, 1, { flat: 1 }], ['spike', 40, 2], ['cloth', 56, 1, { flat: 1 }], ['eye', 40, 1]]),
  mazebig: B('maze', [['wall1', 170, 1.2, 46, DARK], ['wall2', 170, 1, 46, DARK], ['pillar', 80, 1.5, 20, DARK], ['crystal', 80, 1, 20, PURP], ['chest', 90, .6, 26, GOLD], ['circle', 140, .7, 0, null, 1], ['stairs1', 150, .5, 44, DARK], ['door1', 130, .4, 30, DARK], ['stairs2', 150, .5, 44, DARK], ['door2', 130, .4, 30, DARK]]),
  maze: L('maze', [['coins', 44, 3, { flat: 1 }], ['crystal', 36, 3], ['stones', 46, 3, { flat: 1 }], ['book', 44, 1, { flat: 1 }], ['key', 44, 1, { flat: 1 }], ['candle', 30, 3], ['fragment', 50, 2, { flat: 1 }], ['circle', 70, 2, { flat: 1 }], ['paper', 54, 2, { flat: 1 }], ['gem', 32, 2], ['crack', 70, 3, { flat: 1 }], ['chain', 54, 2, { flat: 1 }]]),
};
const imgOf = d => 'assets/' + (d.img || 'town/deco_' + d.n) + '.png';
for (const set of Object.values(DECO_SETS)) for (const d of set) { cachedImg(imgOf(d)); if (d.alt) cachedImg('assets/' + d.alt + '.png'); }
// sets: 使う土地の名前(いくつか混ぜられる。例 ['meadow','farm'])
const pickIn = (r, list) => { let v = r() * list.reduce((a, d) => a + d.wt, 0); for (const d of list) { v -= d.wt; if (v < 0) return d; } return list[0]; };

// 範囲 (x0,y0)-(x1,y1) に n 個散らす。ok(x,y) が false の所(建物・道など)には置かない。花は小さな群れで固まりやすい
export function scatterDeco(rnd, n, x0, y0, x1, y1, ok = () => true, sets = ['meadow']) {
  const pool = sets.flatMap(k => DECO_SETS[k] || []), out = []; let tries = 0;
  while (out.length < n && tries++ < n * 30) {
    const d = pickIn(rnd, pool), x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    if (!ok(x, y) || out.some(o => Math.hypot(o.x - x, o.y - y) < 34)) continue;
    const s = .8 + rnd() * .45, o = { d, x, y, s, flip: rnd() < .5 };
    out.push(o);
    if (/flower|dandelion|shroom|sunflower|pumpkin|weeds|pebbles/.test(d.n) && rnd() < .6) for (let k = 0; k < 2; k++) { const a = rnd() * 6.28, r = 36 + rnd() * 24, xx = x + Math.cos(a) * r, yy = y + Math.sin(a) * r * .7; if (ok(xx, yy)) out.push({ d, x: xx, y: yy, s: s * (.75 + rnd() * .3), flip: rnd() < .5 }); }
  }
  return out;
}

// 1つ描く(y は画面の上の足元。地面の絵は足元基準)。描けたら true
export function decoSize(o) { const im = cachedImg(imgOf(o.d)), w = o.d.w * o.s; return [w, im ? w * im.height / im.width : 0]; } // 絵の大きさ [幅, 高さ]
export function drawDeco(o, sy = o.y * YS) {
  let im = cachedImg(imgOf(o.d)), w = o.d.w * o.s;
  if (!im && o.d.alt) { im = cachedImg('assets/' + o.d.alt + '.png'); w *= .9; }
  if (!im) return false;
  const h = w * im.height / im.width; ctx.save(); ctx.translate(o.x, sy + 4); if (o.flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return true;
}
