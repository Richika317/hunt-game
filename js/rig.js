// 全身1枚から切り分けたモンスターの部品(tools/cut_monster.py が作る rig.json)を、関節の角度で描く。
// 部品は元絵の座標のまま置くので、角度が全部 0 なら元絵とぴったり同じ姿になる。
//   ang[部品名] = 角度(ラジアン。+ で絵の上で時計回り)。親の部品が回ると子もいっしょに回る。
//   B = 壊れた部位の集まり({ head: 1 } など。切り方の grp)。壊れた絵がある部品はそちらを使う。
// 奥の部品(写し)は前もって暗くした絵を使う(毎フレーム filter をかけると重いので)。
import { outlined, ctx, cachedImg } from './core.js';

const DARK = {};
// 切り分けの道具が出力先に書く rig.js(export default {...})を import して、ここに通す
//   例: import R from '../assets/dragon3/rig.js'; const DR = prepRig(R, 'assets/dragon3');
export function prepRig(r, dir) {
  r.dir = dir;
  for (const P of Object.values(r.parts)) { cachedImg(dir + '/' + P.img + '.png'); if (P.b) cachedImg(dir + '/' + P.b.img + '.png'); }
  return r;
}

function img(r, n, dk) {
  const k = r.dir + '/' + n, i = cachedImg(k + '.png'); if (!dk || !i) return i;
  if (DARK[k]) return DARK[k];
  if (!i.complete || !i.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
  const g = c.getContext('2d'); g.filter = 'brightness(.78) saturate(.92)'; g.drawImage(i, 0, 0); return DARK[k] = c;
}

// 2次元の変換 [a, b, c, d, e, f](canvas の transform と同じ並び)
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const rotAt = (a, x, y) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]; };
const ID = [1, 0, 0, 1, 0, 0];

// 部品 n の置き場所(親から順にかけ合わせる)。元絵の座標 → 今の姿の座標
export function rigFrames(r, ang) {
  const F = {};
  const get = n => {
    if (F[n]) return F[n];
    const P = r.parts[n], par = P.parent ? get(P.parent) : ID, a = ang[n] || 0;
    return F[n] = a ? mul(par, rotAt(a, P.pivot[0], P.pivot[1])) : par;
  };
  for (const n in r.parts) get(n);
  return F;
}
// 元絵の上の点 (x, y) が今どこにあるか(口の位置など)。足元の原点からの位置で返す
export function rigPoint(r, ang, n, x, y) {
  const m = rigFrames(r, ang)[n]; return { x: m[0] * x + m[2] * y + m[4] - r.center, y: m[1] * x + m[3] * y + m[5] - r.ground };
}

// 今の ctx の原点を足元(元絵の center, ground)として描く。sc = 元絵 1px あたりの大きさ
export function drawRig(r, ang, sc, B = {}) {
  // 白いふちをつけて描く(範囲は部品の絵の外側に、回ってもはみ出さないよう余白を足す)
  if (!r.box) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const P of Object.values(r.parts)) { a = Math.min(a, P.x); b = Math.min(b, P.y); c = Math.max(c, P.x + P.w); d = Math.max(d, P.y + P.h); } const px = (c - a) * .45, py = (d - b) * .6; r.box = [(a - px - r.center) * sc, (b - py - r.ground) * sc, (c + px - r.center) * sc, (d + py * .3 - r.ground) * sc]; }
  outlined(() => drawRigRaw(r, ang, sc, B), ...r.box);
}
function drawRigRaw(r, ang, sc, B) {
  const F = rigFrames(r, ang);
  ctx.save(); ctx.scale(sc, sc); ctx.translate(-r.center, -r.ground);
  const base = ctx.getTransform();
  for (const n of r.order) {
    const P = r.parts[n], bk = P.b && B[P.grp] ? P.b : P;
    const i = img(r, bk.img, P.dark); if (!i) continue;
    let m = F[n];
    if (P.copy) { const { s, from, to } = P.copy; m = mul(m, [s, 0, 0, s, to[0] - from[0] * s, to[1] - from[1] * s]); }
    ctx.setTransform(base); ctx.transform(...m);
    ctx.drawImage(i, bk.x, bk.y, bk.w, bk.h);
  }
  ctx.restore();
}
