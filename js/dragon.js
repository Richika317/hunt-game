// 紅蓮竜の描画と動き。部品(assets/dragon/*.png)を関節の球の位置でつなぐ。
// 作り方は docs/monster_motion.md(ゴーレムが手本)。角度の向き:
//   torso + で前かがみ(頭が下がる)、neck + で首を前・下へ振る、wingN/wingF + で翼を上へ広げる、
//   tail + でしっぽを上げる、flN/flF/hlN/hlF(前脚・後脚、N=手前 F=奥)+ で脚を前へ、
//   rear + で後脚を軸に前を持ち上げる(立ち上がる)。dx + は後ろ、dy + は下。
import { ctx, TAU, ell, cl, spr, cachedImg } from './core.js';
import { poseKF, shake } from './mpose.js';

function im(n) { return cachedImg('assets/dragon/' + n + '.png'); }
const DARK = {}; // 奥の部品用に、一度だけ暗くした絵を作っておく
function dark(n) { if (DARK[n]) return DARK[n]; const i = im(n); if (!i) return null; const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.filter = 'brightness(.72)'; g.drawImage(i, 0, 0); return DARK[n] = c; }
for (const n of ['body', 'neck', 'neck_b', 'wingN', 'wingN_b', 'wingF', 'wingF_b', 'tail', 'tail_b', 'flN', 'flF', 'hlN', 'hlF']) im(n);

const K = .62;
export const DS = .74; // 狩り場での全体の大きさ(ハンターとのつり合い) // 胴の絵 1px あたりのゲームの大きさ
// 部品: 絵の中の関節の球の位置 [x, y]、大きさ(胴に対して)、胴のどこにつくか [x, y](胴の絵の px)
const PART = {
  body: { j: [0, 0], s: 1, at: [0, 0] },
  neck: { j: [150, 290], s: .82, at: [38, 12] },
  wingN: { j: [17, 250], s: 1.12, at: [112, 50] },
  wingF: { j: [15, 248], s: 1.0, at: [140, 40] },
  tail: { j: [17, 35], s: .82, at: [214, 128] },
  flN: { j: [35, 26], s: .58, at: [75, 170] },
  flF: { j: [35, 25], s: .56, at: [72, 115] },
  hlN: { j: [30, 25], s: .57, at: [203, 163] },
  hlF: { j: [30, 25], s: .55, at: [200, 115] },
};
const BODY_C = [140, 120], BY = -124; // 胴の中心(絵の px)と、その地面からの高さ
const bx = px => (px - BODY_C[0]) * K, by = py => (py - BODY_C[1]) * K + BY;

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

// 部品を1つ、つく場所 at(胴の絵の px)に関節を合わせて、角度 a で描く
let DIM = false; // true のあいだ part は暗い絵を使う
function part(n, a, b) {
  const P = PART[n.replace('_b', '')], i = DIM ? dark(n) : im(n); if (!i) return;
  const s = K * P.s;
  ctx.save(); ctx.translate(bx(P.at[0]), by(P.at[1])); if (a) ctx.rotate(a);
  ctx.drawImage(i, -P.j[0] * s, -P.j[1] * s, i.width * s, i.height * s); ctx.restore();
}
// 口の位置(炎を吐く場所)。首の絵の中の口 (70, 115)
export function dragonMouth(m, now) {
  const p = dragonPose(m, now), P = PART.neck, s = K * P.s, a = p.neck, jx = 70 - P.j[0], jy = 115 - P.j[1];
  const a2 = -a * .9; let x = bx(P.at[0]) + (jx * Math.cos(a2) - jy * Math.sin(a2)) * s, y = by(P.at[1]) + (jx * Math.sin(a2) + jy * Math.cos(a2)) * s;
  return { x: (x - p.dx) * DS, y: (y + p.dy) * DS }; // 左向きの絵での位置(足元が原点)
}

export function drawDragon(x, y, m, now) {
  const p = dragonPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  if (!im('body')) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 150 * DS, 34 * DS);
  if (enr && !dead) { ctx.fillStyle = 'rgba(255,60,20,' + (.14 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 190 * DS, 44 * DS); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flipX * DS, DS); ctx.translate(p.dx, p.dy);
  if (p.rot) ctx.rotate(p.rot);
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  // 後脚を軸に前を持ち上げる(立ち上がり)
  const hip = [bx(203), 0]; ctx.translate(hip[0], hip[1]); ctx.rotate(p.rear); ctx.translate(-hip[0], -hip[1]);
  const lean = fn => { const c = [bx(BODY_C[0]), by(BODY_C[1])]; ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(-p.torso); ctx.translate(-c[0], -c[1]); fn(); ctx.restore(); };
  const dim = fn => { DIM = true; fn(); DIM = false; }; // 奥の部品は暗く(前もって暗くした絵)
  // 奥から: 奥の翼・奥の脚 → 手前の翼・しっぽ(付け根の球は胴に隠れる)→ 胴 → 首 → 手前の脚
  lean(() => dim(() => part(B.wing ? 'wingF_b' : 'wingF', -p.wingF)));
  dim(() => { part('hlF', p.hlF - p.rear); part('flF', p.flF + p.rear * .3); });
  lean(() => { part(B.wing ? 'wingN_b' : 'wingN', -p.wingN); part(B.tail ? 'tail_b' : 'tail', -p.tail); part('body', 0); part(B.head ? 'neck_b' : 'neck', -p.neck * .9); }); // 首の球は胴の筒の口にはめる
  part('hlN', p.hlN - p.rear); part('flN', p.flN - p.rear * .2); // 立ち上がっても後脚は地面に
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
