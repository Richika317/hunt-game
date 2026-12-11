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
export function drawDeco(o, sy = o.y * YS) {
  let im = cachedImg(imgOf(o.d)), w = o.d.w * o.s;
  if (!im && o.d.alt) { im = cachedImg('assets/' + o.d.alt + '.png'); w *= .9; }
  if (!im) return false;
  const h = w * im.height / im.width; ctx.save(); ctx.translate(o.x, sy + 4); if (o.flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return true;
}
