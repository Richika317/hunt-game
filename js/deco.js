// 地面の飾り(花・草むら・茂み・キノコ・落ち葉・小石・切り株…)。殺風景にならないように村・農場・キャンプ・狩り場に散らす
// 絵は assets/town/deco_<名前>.png(発注リストの sheet_deco)。まだ無い絵は代わりの絵(alt)で描き、それも無ければ描かない
import { ctx, YS, cachedImg } from './core.js';

// n: 絵の名前 / w: 幅 / wt: 出やすさ / alt: 絵が無いときの代わり(assets/ からの道)
export const DECO = [
  { n: 'flower_y', w: 46, wt: 5, alt: 'town/tuft' }, // 黄色い小花
  { n: 'flower_w', w: 44, wt: 5, alt: 'town/tuft' }, // 白い小花
  { n: 'flower_p', w: 44, wt: 4 }, // ピンクの小花
  { n: 'flower_b', w: 42, wt: 3 }, // 青紫の小花
  { n: 'dandelion', w: 34, wt: 3 }, // たんぽぽ
  { n: 'grass1', w: 50, wt: 6, alt: 'town/tuft' }, // 草むら
  { n: 'grass2', w: 40, wt: 5, alt: 'town/tuft' }, // 小さな草むら
  { n: 'fern', w: 56, wt: 3 }, // シダ
  { n: 'clover', w: 46, wt: 3 }, // クローバー(地面に平たく)
  { n: 'bush', w: 76, wt: 2 }, // 茂み
  { n: 'mush', w: 30, wt: 2 }, // キノコ
  { n: 'leaves', w: 52, wt: 2 }, // 落ち葉
  { n: 'stones', w: 40, wt: 3, alt: 'rocks/small' }, // 小石
  { n: 'stump', w: 56, wt: 1 }, // 切り株
  { n: 'log', w: 96, wt: 1 }, // 倒れた丸太
  { n: 'puddle', w: 70, wt: 1 }, // 水たまり
];
for (const d of DECO) { cachedImg('assets/town/deco_' + d.n + '.png'); if (d.alt) cachedImg('assets/' + d.alt + '.png'); }
const SUM = DECO.reduce((s, d) => s + d.wt, 0);
const pick = r => { let v = r() * SUM; for (const d of DECO) { v -= d.wt; if (v < 0) return d; } return DECO[0]; };

// 範囲 (x0,y0)-(x1,y1) に n 個散らす。ok(x,y) が false の所(建物・道など)には置かない。花は小さな群れで固まりやすい
export function scatterDeco(rnd, n, x0, y0, x1, y1, ok = () => true, only) {
  const out = []; let tries = 0;
  while (out.length < n && tries++ < n * 30) {
    const d = only ? only[Math.floor(rnd() * only.length)] : pick(rnd), x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    if (!ok(x, y) || out.some(o => Math.hypot(o.x - x, o.y - y) < 34)) continue;
    const s = .8 + rnd() * .45, o = { d, x, y, s, flip: rnd() < .5 };
    out.push(o);
    if (/^flower|dandelion/.test(d.n) && rnd() < .6) for (let k = 0; k < 2; k++) { const a = rnd() * 6.28, r = 36 + rnd() * 24, xx = x + Math.cos(a) * r, yy = y + Math.sin(a) * r * .7; if (ok(xx, yy)) out.push({ d, x: xx, y: yy, s: s * (.75 + rnd() * .3), flip: rnd() < .5 }); }
  }
  return out;
}
const DECO_F = /^(flower|dandelion|grass|fern|clover|stones|leaves|mush)/; // 小さい物(群れで散らす花・草)
export const smallDeco = DECO.filter(d => DECO_F.test(d.n));

// 1つ描く(y は画面の上の足元。地面の絵は足元基準)。描けたら true
export function drawDeco(o, sy = o.y * YS) {
  let im = cachedImg('assets/town/deco_' + o.d.n + '.png'), w = o.d.w * o.s;
  if (!im && o.d.alt) { im = cachedImg('assets/' + o.d.alt + '.png'); w *= .9; }
  if (!im) return false;
  const h = w * im.height / im.width; ctx.save(); ctx.translate(o.x, sy + 4); if (o.flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return true;
}
