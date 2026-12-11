// 紅蓮竜の描画と動き。部品(assets/dragon/*.png)を関節の球の位置でつなぐ。
// 作り方は docs/monster_motion.md(ゴーレムが手本)。角度の向き:
//   torso + で前かがみ(頭が下がる)、neck + で首を前・下へ振る、wingN/wingF + で翼を上へ広げる、
//   tail + でしっぽを上げる、flN/flF/hlN/hlF(前脚・後脚、N=手前 F=奥)+ で脚を前へ、
//   rear + で後脚を軸に前を持ち上げる(立ち上がる)。dx + は後ろ、dy + は下。
import { ctx, TAU, ell, cl, spr, cachedImg } from './core.js';
import { poseKF, shake } from './mpose.js';

function im(n) { return cachedImg('assets/dragon2/' + n + '.png'); } // 細かく分けた部品(関節の球なし)
const DARK = {}; // 奥の部品用に、一度だけ暗くした絵を作っておく
function dark(n) { if (DARK[n]) return DARK[n]; const i = im(n); if (!i) return null; const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.filter = 'brightness(.72)'; g.drawImage(i, 0, 0); return DARK[n] = c; }

const E = {"flN_u": [[43, 13], [57, 272]], "flN_m": [[65, 13], [38, 274]], "flN_f": [[193, 8], [8, 114]], "hlN_u": [[98, 14], [163, 292]], "hlN_m": [[83, 29], [93, 297]], "hlN_f": [[230, 10], [10, 166]]}; // 脚の部品の付け根と先(手前の脚の絵で測った。奥の脚も同じ形)
const K = .62; // 胴の絵 1px あたりの大きさ
let BY = -150; // 胴の付け根(pv)の地面からの高さ。ふだんの構えで足先が地面につくよう、最初に1回計算する
const bx = px => (px - 140) * K * 1.35;
export const DS = .56; // 狩り場での全体の大きさ(ハンターとのつり合い)
// 部品の鎖(assets/dragon2)。pv: その部品の付け根(絵の px)、tip: 次の部品がつく所、k: 大きさ(胴に対して)、
// par: 親、at: 親の絵のどこにつくか('tip' なら親の先)、base: ふだんの角度のずれ。関節の球はなく、付け根は親の下に重ねて隠す
const RIG = {
  body: { pv: [140, 100], k: 1.35 },
  neck1: { par: 'body', at: [52, 30], base: -.15, pv: [74, 247], tip: [113, 11], k: .8, ov: .6 },
  neck2: { par: 'neck1', at: 'tip', base: .15, pv: [31, 247], tip: [110, 14], k: .68, ov: .64 },
  neck3: { par: 'neck2', at: 'tip', base: .2, pv: [20, 216], tip: [73, 11], k: .6, ov: .7 },
  head: { par: 'neck3', at: 'tip', pv: [228, 128], tip: [10, 126], k: .7, base: .1 },
  jaw: { par: 'head', at: [168, 124], pv: [151, 9], tip: [6, 79], k: .7, base: .3 },
  tail1: { par: 'body', at: [250, 112], base: .2, pv: [14, 65], tip: [303, 64], k: .72, ov: .8 },
  tail2: { par: 'tail1', at: 'tip', base: .25, pv: [13, 42], tip: [286, 38], k: .62, ov: .82 },
  tail3: { par: 'tail2', at: 'tip', base: .1, pv: [12, 113], tip: [242, 23], k: .56, ov: .82 },
  tail4: { par: 'tail3', at: 'tip', pv: [141, 26], tip: [11, 152], k: .54, ov: .82 },
  wingN_i: { par: 'body', at: [112, 60], base: .25, pv: [21, 328], tip: [302, 9], k: .72 },
  wingN_o: { par: 'wingN_i', at: 'tip', pv: [19, 136], tip: [348, 129], k: .72 },
  wingF_i: { par: 'body', at: [136, 52], base: .15, pv: [21, 328], tip: [302, 9], k: .68 },
  wingF_o: { par: 'wingF_i', at: 'tip', pv: [19, 136], tip: [348, 129], k: .68 },
};
for (const [s, at] of [['flN', [66, 112]], ['flF', [84, 100]], ['hlN', [214, 100]], ['hlF', [196, 92]]]) { // 4本の脚: 上・下・足先
  const L = s[0] === 'f' ? 'fl' : 'hl', kk = (s[0] === 'f' ? .5 : .54) * (s.endsWith('F') ? .94 : 1);
  RIG[s + '_u'] = { par: 'body', at, pv: E[L + 'N_u'][0], tip: E[L + 'N_u'][1], k: kk, ov: .62, img: s + '_u' };
  RIG[s + '_m'] = { par: s + '_u', at: 'tip', pv: E[L + 'N_m'][0], tip: E[L + 'N_m'][1], k: kk, ov: .72, img: s + '_m' };
  RIG[s + '_f'] = { par: s + '_m', at: 'tip', pv: E[L + 'N_f'][0], tip: E[L + 'N_f'][1], k: kk, img: s + '_f' };
}
// ふだんの構え: 首を少し下げて前を見据え、翼を半分広げ、しっぽを上げる
const STANCE = { dx: 0, dy: 0, torso: .05, neck: .12, wingN: .1, wingF: .05, tail: .1, flN: .08, flF: -.12, hlN: .05, hlF: -.15, rear: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

export function dragonPose(m, now) {
  const p = { ...STANCE, flipX: 1 }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 600);
  p.dy += br * 2; p.wingN += br * .05; p.wingF += br * .04; p.tail += Math.sin(now / 800) * .06; p.neck += br * .03;
  if (m.moving) { // 4本脚で歩く: 対角の脚が一緒に動く
    const s = Math.sin(m.legT * .5), c = Math.cos(m.legT * .5);
    p.flN = .1 + s * .45; p.hlF = -.1 + s * .45; p.flF = -.1 - s * .45; p.hlN = .05 - s * .45; p.dy = -Math.abs(c) * 4; p.neck = .18 + c * .05; p.tail = .05 + s * .08;
  }
  if (m.mode === 'flinch') Object.assign(p, { torso: -.25, neck: -.5, wingN: .5, wingF: .45, tail: .35, dx: 14, flN: -.2, hlN: .25 });
  if (m.mode === 'stun') { p.neck = .5 + Math.sin(now / 150) * .25; p.torso = .15; p.wingN = -.15; p.wingF = -.2; p.dy = 8; }
  if (m.mode === 'para') { Object.assign(p, { neck: .3, wingN: .3, wingF: .2, tail: .2 }); p.dx = shake(4); }
  if (m.mode === 'sleep') Object.assign(p, { torso: .1, neck: .9, wingN: -.25, wingF: -.3, tail: -.2, flN: .5, flF: .4, hlN: .5, hlF: .4, dy: 34 + Math.sin(now / 700) * 2 });
  if (m.mode === 'dead') { Object.assign(p, { neck: .9, wingN: -.3, wingF: -.35, tail: -.3 }); p.rot = cl(m.deadT / 1.2, 0, 1) * 1.5; }
  if (A) {
    const t = A.t;
    if (A.k === 'dbite3') { // 噛みつき三連: 首を引いて、前へ3回食らいつく
      const T = .45 * w;
      if (t < T) kf(p, t, [[T, { neck: -.65, torso: -.15, wingN: .3, wingF: .25, dx: 10, flN: -.15 }]]);
      else { const i = Math.min(2, Math.floor((t - T) / .32)), u = (t - T) - i * .32, q = u < .1 ? u / .1 : Math.max(0, 1 - (u - .1) / .22);
        Object.assign(p, { neck: -.4 + 1.3 * q, torso: .25 * q, dx: -30 * q, flN: .45 * q, hlN: -.25 * q, wingN: .3, wingF: .25 });
        if (t > T + .96) kf(p, t - T - .96, [[.2, 'base']]); }
    } else if (A.k === 'claw') { // 踏みつけ: 後脚で立ち上がり、前脚で地面を叩き割る
      const T = .8 * w;
      kf(p, t, [[T * .7, { rear: .42, neck: -.35, wingN: .9, wingF: .8, flN: .9, flF: .7, tail: -.2, dx: 6 }], [T, { rear: .48, wingN: 1, flN: 1 }, 'i'],
        [T + .1, { rear: -.06, neck: .45, wingN: .2, wingF: .15, flN: .15, flF: -.05, torso: .15, dy: 10, dx: -18 }, 'o'], [T + .45, { dy: 8 }], [T + .75, 'base']]);
    } else if (A.k === 'dsweep') { // しっぽなぎ払い: 首を前に低く、しっぽを高く振り上げてから、後ろを大きく払う
      const T = .55 * w;
      kf(p, t, [[T * .85, { tail: .95, neck: .45, torso: .2, wingN: .45, wingF: .4, hlN: -.25, dx: -10 }], [T, { tail: 1.05 }, 'i'],
        [T + .12, { tail: -.75, torso: -.05, neck: .2, hlN: .3, dx: 12 }, 'o'], [T + .4, { tail: -.6 }], [T + .7, 'base']]);
    } else if (A.k === 'dwing') { // 翼の突風: 翼を高く振り上げ、2回大きく羽ばたく
      const T = .7 * w;
      if (t < T) kf(p, t, [[T, { wingN: 1.35, wingF: 1.25, rear: .2, neck: -.3, tail: .3 }]]);
      else { const ph = ((t - T) % .4) / .4, q = ph < .3 ? ph / .3 : 1 - (ph - .3) / .7; Object.assign(p, { wingN: 1.35 - 2 * q, wingF: 1.25 - 1.9 * q, rear: .2 - .1 * q, neck: -.3 + .3 * q, tail: .3, dy: -4 * q });
        if (t > T + .8) kf(p, t - T - .8, [[.3, 'base']]); }
    } else if (A.k === 'breath') { // 炎のブレス: 首を高く引いてため、首を振りながら前へ吐き続ける
      const T = .9 * w;
      kf(p, t, [[T * .8, { neck: -.8, torso: -.3, rear: .15, wingN: .7, wingF: .6, tail: .3, dx: 12 }], [T, { neck: -.9 }, 'i'],
        [T + .15, { neck: .35, torso: .1, rear: 0, dx: -10, flN: .3 }, 'o'], [T + 1.4, { neck: .45 }], [T + 1.8, 'base']]);
      if (t > T && t < T + 1.4) p.dx += shake(4);
    } else if (A.k === 'dfball') { // 火球三連: 胸をふくらませ、首を突き出して3回吐く
      const T = .6 * w;
      if (t < T) kf(p, t, [[T, { neck: -.7, torso: -.25, wingN: .5, wingF: .45, dx: 10 }]]);
      else { const u = ((t - T) % .35) / .35, q = u < .25 ? u / .25 : 1 - (u - .25) / .75; Object.assign(p, { neck: -.5 + 1.0 * q, torso: -.1 + .2 * q, dx: 6 - 14 * q, wingN: .5, wingF: .45 });
        if (t > T + 1.05) kf(p, t - T - 1.05, [[.25, 'base']]); }
    } else if (A.k === 'dpounce') { // 飛びかかり: 低く身を沈め、翼を広げて跳び、前脚から着地
      const T = .7 * w, J = .55;
      kf(p, t, [[T, { torso: .25, neck: .4, wingN: -.3, wingF: -.35, flN: .5, hlN: .6, dy: 18 }, 'i'],
        [T + .15, { torso: -.2, neck: -.3, wingN: 1.2, wingF: 1.1, flN: -.7, flF: -.6, hlN: -.8, hlF: -.7, dy: 0 }, 'o'], [T + J - .1, { flN: .9, flF: .8, neck: .3, torso: .2 }],
        [T + J, { torso: .35, neck: .7, flN: .2, wingN: .3, dy: 14 }, 'o'], [T + J + .3, {}], [T + J + .6, 'base']]);
    } else if (A.k === 'roar') { // 咆哮: 身を縮め、翼を大きく広げて天に吠える
      kf(p, t, [[.28, { neck: .5, torso: .2, wingN: -.2, wingF: -.25, dy: 10 }],
        [.42, { neck: -.85, torso: -.3, rear: .25, wingN: 1.1, wingF: 1, tail: .5 }, 'o'], [1.4, { neck: -.8 }], [1.7, 'base']]);
      if (t > .42 && t < 1.4) p.dx += shake(6);
    } else if (A.k === 'dsky') { // 紅蓮流星: 深くかがんで飛び上がり、空で羽ばたき、急降下で叩きつける
      kf(p, t, [[.5, { torso: .3, neck: .4, wingN: 1.2, wingF: 1.1, flN: .6, hlN: .6, dy: 22 }],
        [.65, { torso: -.2, neck: -.4, wingN: -.4, wingF: -.45, flN: -.5, hlN: -.6, flF: -.5, hlF: -.6, dy: -10 }, 'o'], [4.6, {}],
        [4.8, { neck: .5, wingN: 1.2, wingF: 1.1, flN: .7, flF: .6 }],
        [4.9, { torso: .3, neck: .8, wingN: .4, wingF: .35, flN: .2, hlN: .2, dy: 18 }, 'o'], [5.25, {}], [5.6, 'base']]);
      if (t > .65 && t < 4.6) { const fl = Math.sin(t * 14); p.wingN = fl * .9; p.wingF = fl * .8; }
    } else if (A.k === 'dnova') { // 紅蓮爆炎: 立ち上がって翼で身を包み、力をため、炎の輪のたびに翼を広げて吠える
      kf(p, t, [[1.2, { rear: .35, wingN: -.5, wingF: -.55, neck: .5, tail: -.1, dy: 4 }], [1.95, { rear: .45, wingN: -.6, neck: .6 }, 'i'],
        [2.05, { rear: .3, wingN: 1.3, wingF: 1.2, neck: -.85, tail: .6 }, 'o'], [2.9, { neck: -.8 }], [3.4, 'base']]);
      if (t < 2) p.dx += shake(8 * cl(t / 2, 0, 1)); else if (t < 2.9) p.dx += shake(4);
    }
  }
  return p;
}

// ---- 組み立て: 2次元の変換(行列)で、親から順に部品の位置と向きを決める ----
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const Tr = (x, y) => [1, 0, 0, 1, x, y], Ro = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0], Sc = s => [s, 0, 0, s, 0, 0];
const app = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];
// 姿(p)から各部品の角度を決める。+ の向きは dragonPose の説明と同じ
function angles(p) {
  const A = {}, nv = p.neck, tl = -p.tail;
  const n = nv > 0 ? -nv : -nv * .55; // 首を後ろへ引くのは控えめに(ひっくり返らない)
  const dn = Math.max(0, nv); // 前・下へ振るときは先の節ほど大きく曲げて頭を下げる
  A.neck1 = n * .3; A.neck2 = n * .35 - dn * .15; A.neck3 = n * .35 - dn * .35; A.head = n * .1 - dn * .25 + (p.headR || 0); A.jaw = p.jaw || 0;
  A.tail1 = tl * .3; A.tail2 = tl * .3 + (p.tailC || 0) * .3; A.tail3 = tl * .25 + (p.tailC || 0) * .5; A.tail4 = tl * .2 + (p.tailC || 0) * .6;
  const wg = v => v > 0 ? -v * .62 : -v * .8; // 翼を上げすぎると頭の前に回るので控えめに
  A.wingN_i = wg(p.wingN); A.wingN_o = wg(p.wingN) * .5 - Math.min(0, p.wingN) * .9; A.wingF_i = wg(p.wingF); A.wingF_o = wg(p.wingF) * .5 - Math.min(0, p.wingF) * .9;
  // 体が下がった分(dy)は、ひざを曲げて吸収する(足先が地面にめりこまない)
  const cr = Math.acos(cl(1 - Math.max(0, p.dy) / 95, -1, 1));
  for (const [s, v, r] of [['flN', p.flN, -p.rear * .2], ['flF', p.flF, p.rear * .3], ['hlN', p.hlN, -p.rear * .8], ['hlF', p.hlF, -p.rear * .8]]) {
    const u = v + r + cr * .9, front = s[0] === 'f'; A[s + '_u'] = u;
    A[s + '_m'] = (front ? -Math.max(0, v + r) * .7 : Math.max(0, v + r) * .9 - Math.min(0, v + r) * .4) - cr * 1.8; // ひじ・ひざが曲がる
    A[s + '_f'] = -(A[s + '_u'] + A[s + '_m']) * .9; // 足先は地面と平らに近く
  }
  return A;
}
// 部品ごとの変換(足元が原点、左向き)
function solve(p) {
  const A = angles(p), M = {};
  const root = mul(mul(Tr(bx(203), 0), Ro(p.rear)), Tr(-bx(203), 0)); // 後脚を軸に立ち上がる
  M.body = mul(mul(mul(mul(root, Tr(p.dx, p.dy + BY)), Ro(-p.torso)), Sc(K * RIG.body.k)), Tr(-RIG.body.pv[0], -RIG.body.pv[1]));
  const done = new Set(['body']);
  const go = n => { if (done.has(n)) return; const r = RIG[n]; go(r.par); const P = RIG[r.par], ov = P.ov || .9, at = r.at === 'tip' ? [P.pv[0] + (P.tip[0] - P.pv[0]) * ov, P.pv[1] + (P.tip[1] - P.pv[1]) * ov] : r.at;
    M[n] = mul(mul(mul(mul(M[r.par], Tr(at[0], at[1])), Sc(r.k / (P.k || 1))), Ro((A[n] || 0) + (r.base || 0))), Tr(-r.pv[0], -r.pv[1])); done.add(n); };
  for (const n in RIG) go(n);
  return M;
}
// 口の位置(炎を吐く所)。左向きの絵での位置(足元が原点)
let grounded = false;
function ground() { // ふだんの構えで、いちばん低い足先が y=0 になるよう BY を合わせる
  if (grounded) return; grounded = true; BY = 0; const M = solve({ ...STANCE, flipX: 1 });
  let lo = -1e9; for (const s of ['flN', 'hlN']) { const q = app(M[s + '_f'], [RIG[s + '_f'].pv[0] * .5, im(s + '_f') ? im(s + '_f').height - 6 : 140]); lo = Math.max(lo, q[1]); }
  BY = -lo;
}
export function dragonMouth(m, now) {
  ground(); const p = dragonPose(m, now), M = solve(p), q = app(M.head, RIG.head.tip);
  return { x: q[0] * DS, y: q[1] * DS };
}
function drawPart(M, n, img, dim) {
  const i = dim ? dark(img) : im(img); if (!i) return;
  ctx.save(); ctx.transform(M[n][0], M[n][1], M[n][2], M[n][3], M[n][4], M[n][5]); ctx.drawImage(i, 0, 0); ctx.restore();
}

export function drawDragon(x, y, m, now) {
  const p = dragonPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  if (!im('body')) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 150 * DS, 34 * DS);
  if (enr && !dead) { ctx.fillStyle = 'rgba(255,60,20,' + (.14 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 190 * DS, 44 * DS); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flipX * DS, DS);
  if (p.rot) ctx.rotate(p.rot);
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  ground(); const M = solve(p), W = n => n + (B.wing ? '_b' : '');
  // 奥から順に。付け根は親の下に重なって隠れる
  drawPart(M, 'wingF_o', W('wingF_o'), 1); drawPart(M, 'wingF_i', W('wingF_i'), 1);
  for (const s of ['hlF', 'flF']) for (const j of ['_f', '_m', '_u']) drawPart(M, s + j, (s[0] === 'f' ? 'flF' : 'hlF') + j);
  for (const n of ['tail4', 'tail3', 'tail2', 'tail1']) drawPart(M, n, n);
  for (const s of ['hlN', 'flN']) for (const j of ['_f', '_m', '_u']) drawPart(M, s + j, s + j);
  drawPart(M, 'wingN_o', W('wingN_o')); drawPart(M, 'wingN_i', W('wingN_i'));
  for (const n of ['neck3', 'neck2', 'neck1']) drawPart(M, n, n);
  drawPart(M, 'body', 'body');
  drawPart(M, 'jaw', 'jaw'); drawPart(M, 'head', B.head ? 'head_b' : 'head');
  ctx.restore();
  // 状態異常の印
  const top = y - 300 * DS;
  if (m.mode === 'stun') spr('st_stun', x + (m.face > 0 ? 70 : -70), top + 40, 120, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 80 : -80), top + 120 - z * 50, 50 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 200, top + 120 + Math.random() * 120, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 110 - t * 70, 36 + t * 10, { a: 1 - t * t }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 60 : -60), y - 330 * DS, 50 * pu); } // 激昂の印
}

// 当たり判定の部位(上から見た平面)
export const DRAGON_PARTS = {
  head: { label: '頭', mult: 1.45, pr: 4 },
  wing: { label: '翼', mult: 1.1, pr: 3 },
  tail: { label: 'しっぽ', mult: 1.2, pr: 2 },
  body: { label: '胴体', mult: 1, pr: 1 },
};
export function dragonHitParts(m) {
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 70, 'body'), pt(120, 0, 36, 'head'), pt(-10, 70, 34, 'wing'), pt(-10, -70, 34, 'wing'), pt(-150, 0, 34, 'tail')];
}
