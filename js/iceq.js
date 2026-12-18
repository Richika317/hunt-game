// 氷の女王の描画と動き。全身の元絵1枚(tools/cuts/iceq_A.png、壊れた姿 iceq_B.png)を tools/cuts/iceq.json で切った17部品
// (胴・スカートのすそ・頭・光の輪・髪2節・杖・杖の腕(上・下)・空いた腕(上・下)・脚は2本×もも/すね/足)を js/rig.js で描く。
// いつも少し宙に浮いている。ポーズの項目(絵は左向き): float 浮く高さ / torso 前かがみ / head / aArm・aElb 杖の腕(+ 前・上へ) / staff 杖の傾き
//   sArm・sElb 空いた手 / lN・lF 脚 / hair 髪のなびき / skirt すそ / spin くるりと回る(0〜1) / glow 杖の光 / fade 雪になって消える(0〜1) / dx・dy
import { ctx, ell, cl, spr } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig, rigPoint } from './rig.js';
import RIG from '../assets/iceq/rig.js';

const R = prepRig(RIG, 'assets/iceq');
const SC = .42;
// ふだん: 杖を立てて静かに浮かび、空いた手をそっと下ろしている(女王らしく動きは少なく、優雅に)
const STANCE = { dx: 0, dy: 0, float: 40, torso: 0, head: 0, aArm: 0, aElb: 0, staff: 0, sArm: 0, sElb: 0, lN: 0, lF: 0, hair: 0, skirt: 0, spin: 0, glow: 0, fade: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

// ---- 追加の技のポーズ(2.18)。spin 1 で一回り ----
const QXP = {
  qshards: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { aArm: 2.2, staff: -.4, torso: -.15, glow: 1, hair: .3 }, 'i'], [T + .12, { aArm: .9, staff: .8, torso: .25, hair: -.2, dx: -10 }, 'o'], [T + .9, 'base']]); },
  qflower: (p, t, w) => { const T = .6 * w; kf(p, t, [[T, { aArm: 1.6, staff: .3, sArm: 1.4, glow: 1, float: 55 }], [T + .9, { aArm: 1.7 }], [T + 1.2, 'base']]); },
  qspin: (p, t, w) => { const T = .6 * w; kf(p, t, [[T, { aArm: 1.2, sArm: 1.2, skirt: .3, float: 50 }, 'i'], [T + .35, { skirt: .6, hair: .6 }], [T + .8, 'base']]); if (t > T && t < T + .35) p.spin = (t - T) / .35; },
  qlance: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { aArm: .3, aElb: 1.3, staff: 1.2, torso: -.1, dx: 12, glow: 1 }, 'i'], [T + .08, { aArm: 1.4, aElb: 0, staff: .82, torso: .35, dx: -24, hair: -.3 }, 'o'], [T + .8, 'base']]); },
  qmist: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { sArm: 1.6, sElb: 0, torso: .15, hair: .3, glow: .5 }, 'i'], [T + .5, { sArm: 1.5 }], [T + 1.0, 'base']]); if (t > T && t < T + .5) p.hair += Math.sin(t * 20) * .1; },
  qicicles: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { aArm: 2.6, staff: -.3, sArm: 2.2, head: -.4, glow: 1, float: 60 }], [T + 1.0, {}], [T + 1.3, 'base']]); },
  qflake: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { aArm: -.6, staff: -.6, torso: -.1, glow: 1 }, 'i'], [T + .12, { aArm: 1.8, staff: .6, torso: .2, dx: -12 }, 'o'], [T + 1.1, 'base']]); },
  qcrossf: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { aArm: 2.4, staff: -.5, torso: -.2, glow: 1 }, 'i'], [T + .15, { aArm: .3, staff: -1.0, torso: .4, float: 25 }, 'o'], [T + .9, {}], [T + 1.3, 'base']]); },
  qhail: (p, t, w) => { const T = .9 * w; kf(p, t, [[T, { aArm: 2.6, sArm: 2.4, head: -.5, glow: 1, hair: .5, float: 65 }], [T + 1.2, {}], [T + 1.6, 'base']]); if (t > T && t < T + 1.1) p.dx += shake(2); },
  qstatues: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { aArm: 1.5, staff: .2, sArm: 1.5, glow: 1 }], [T + 1.2, { aArm: 1.6 }], [T + 1.35, { sArm: -.4, aArm: .6, torso: -.15 }, 'o'], [T + 1.7, 'base']]); },
  qspiral: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { aArm: 1.0, sArm: 1.0, skirt: .5, glow: 1 }, 'i'], [T + .7, { skirt: .6 }], [T + 1.4, 'base']]); if (t > T && t < T + .7) p.spin = (t - T) / .35; },
  qcomet: (p, t, w) => { const T = 1.0 * w; kf(p, t, [[T * .8, { aArm: 2.8, staff: -.2, sArm: 2.6, head: -.6, glow: 1, float: 70 }], [T, { aArm: 2.9 }, 'i'], [T + .15, { aArm: .8, staff: .7, sArm: .5, torso: .35, float: 30 }, 'o'], [T + 1.5, 'base']]); },
  qwave3: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { aArm: 2.2, aElb: .8, staff: -1.3, torso: -.1, glow: 1 }, 'i'], [T + .1, { aArm: .5, aElb: .5, staff: -1.0, torso: .4, float: 20 }, 'o'], [T + 1.2, {}], [T + 1.6, 'base']]); },
  qtriangle: (p, t, w) => { const T = .6 * w; kf(p, t, [[T, { torso: .3, aArm: -.4, staff: .5, hair: .7, skirt: .6, glow: 1 }], [T + 1.5, {}], [T + 2.2, 'base']]); p.fade = t > T - .1 && t < T + .05 ? .7 : 0; },
  qaurora: (p, t) => { kf(p, t, [[1.0, { aArm: 2.8, staff: -.2, sArm: 2.6, head: -.6, glow: 1, hair: .6, float: 80 }], [3.8, {}], [4.2, 'base']]); },
  qheart: (p, t) => { kf(p, t, [[1.0, { aArm: 1.2, aElb: .2, staff: .5, sArm: 1.3, torso: .1, glow: 1, float: 70 }], [4.0, {}], [4.4, 'base']]); if (t > 1 && t < 4) { const b = (t - 1.6 + 10) % .8; if (b < .1) p.dx += shake(5); } },
};

export function iceqPose(m, now) {
  const p = { ...STANCE, flip: 1 }, A = m.atk, w = m.enr > 0 ? .72 : 1;
  p.float += Math.sin(now / 800) * 8; p.hair = Math.sin(now / 700) * .08; p.skirt = Math.sin(now / 600) * .06; p.lN = Math.sin(now / 900) * .05; p.lF = -p.lN; p.glow = .2 + .1 * Math.sin(now / 400);
  if (m.moving) { p.torso = .15; p.hair = .3 + Math.sin(now / 200) * .06; p.skirt = .25; p.lN = -.25; p.lF = -.35; p.float = 60; }
  if (m.mode === 'flinch') Object.assign(p, { torso: -.3, head: -.35, aArm: -.3, sArm: .8, dx: 26, hair: -.2, float: 25 });
  if (m.mode === 'stun') { p.float = 10; p.torso = .35; p.head = .4 + Math.sin(now / 150) * .25; p.aArm = -.3; p.staff = -.4; }
  if (m.mode === 'para') { Object.assign(p, { head: -.2, sArm: .9 }); p.dx = shake(4); }
  if (m.mode === 'sleep') sleepPose(p, m, { float: 10, torso: .25, head: .5, aArm: -.2, staff: -.3, sArm: -.2, lN: .4, lF: .3 });
  if (m.mode === 'dead') { Object.assign(p, { float: 0, head: .5, aArm: -.4, staff: -.9 }); p.rot = cl(m.deadT / 1.2, 0, 1) * 1.3; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'qstaff') { // 杖打ち: 杖を後ろへ引いて、氷の刃のように横へ振り抜く
      const T = .6 * w;
      kf(p, t, [[T, { aArm: -.6, aElb: .5, staff: .6, torso: -.15, sArm: .5, hair: -.1 }, 'i'], [T + .1, { aArm: 1.3, aElb: .1, staff: -.4, torso: .3, dx: -26, hair: .35, skirt: .3, glow: .9 }, 'o'], [T + .5, {}], [T + .8, 'base']]);
    } else if (k === 'qwhirl') { // 凍気の舞: 杖を抱えてくるりと一回転、まわりに凍気の渦
      const T = .7 * w;
      kf(p, t, [[T, { aArm: .4, aElb: .8, staff: .3, sArm: 1.2, sElb: .4, torso: -.1, float: 30 }, 'i'], [T + .45, { spin: 1, hair: .5, skirt: .5, float: 70, glow: 1 }], [T + .8, {}], [T + 1.1, 'base']]);
    } else if (k === 'qspear') { // 天氷槍: 杖を高く掲げて祈ると、空から大きな氷の槍が落ちる
      const T = .8 * w;
      kf(p, t, [[T, { aArm: 2.2, aElb: -.2, staff: -.3, head: -.4, torso: -.2, sArm: .6, float: 70, glow: 1 }, 'o'], [T + .9, {}], [T + 1.2, { aArm: .8, staff: .3 }, 'i'], [T + 1.5, 'base']]);
    } else if (k === 'qmirror') { // 氷鏡の牢: 空いた手を差し出して、ハンターのまわりに氷の鏡を4枚立てる
      const T = .7 * w;
      kf(p, t, [[T, { sArm: 1.6, sElb: -.1, torso: .1, head: .1, hair: .2, glow: .8 }, 'o'], [T + 1.4, { sArm: 1.7 }], [T + 1.55, { sArm: .3, sElb: .5 }, 'o'], [T + 1.9, 'base']]);
    } else if (k === 'qpath') { // 凍結の道: 杖の先で地面をなぞると、まっすぐな氷の道が走る
      const T = .65 * w;
      kf(p, t, [[T, { aArm: 1.0, aElb: .2, staff: 1.0, torso: .3, float: 20, head: .2 }, 'i'], [T + .2, { aArm: .3, staff: 1.4, torso: .45, float: 10, dx: -20, glow: 1 }, 'o'], [T + .9, {}], [T + 1.2, 'base']]);
    } else if (k === 'qblink') { // 雪の舞: 雪の粒になって消え、少し離れた所に現れる
      const T = .5 * w;
      kf(p, t, [[T, { sArm: 1.0, torso: -.1, hair: .3 }], [T + .25, { fade: 1 }, 'o'], [T + .7, { fade: 1 }], [T + .95, { fade: 0 }, 'i'], [T + 1.3, 'base']]);
    } else if (k === 'qorbit') { // 氷晶の衛星: 杖をくるりと回して、まわりに氷の結晶を3つ回らせる
      const T = .7 * w;
      kf(p, t, [[T, { aArm: 1.5, aElb: .3, staff: -.6, sArm: .9, glow: 1, float: 55 }, 'o'], [T + 2.6, { aArm: 1.3 }], [T + 3.0, 'base']]);
    } else if (k === 'roar') { // 冷たい声: 両手を広げて冷気を放つ
      kf(p, t, [[.7, { torso: .2, head: .2, float: 30 }], [.84, { torso: -.25, head: -.45, aArm: 1.4, sArm: 1.6, staff: -.4, hair: .5, skirt: .4, float: 70, glow: 1 }, 'o'], [1.8, {}], [2.1, 'base']]);
    } else if (k === 'qzero') { // 必殺 絶対零度: 高く昇って杖を天に掲げ、あたり一面を凍らせる(雪の結晶の印の上だけ無事)
      const T = 1.0;
      kf(p, t, [[T, { float: 160, aArm: 2.4, aElb: -.2, staff: -.4, sArm: 1.8, head: -.5, torso: -.2, hair: .4, skirt: .4, glow: 1 }, 'o'], [T + 2.7, { float: 170 }], [T + 2.85, { aArm: .4, staff: .6, torso: .4, head: .3, sArm: .2 }, 'o'], [T + 3.6, 'base']]);
    } else if (k === 'qprison') { // 必殺 永久氷獄: 両手で杖を前に突き出し、ハンターを3重の氷の輪で締めつける
      const T = 1.1;
      kf(p, t, [[T, { aArm: 1.2, aElb: .1, staff: .9, sArm: 1.3, sElb: .1, torso: .2, hair: .4, glow: 1, float: 60 }, 'o'], [T + 2.4, { aArm: 1.3 }], [T + 2.8, 'base']]);
      if (t > T && t < T + 2.4) p.dx += shake(2);
    }
    else if (QXP[k]) QXP[k](p, t, w);
  }
  return p;
}

function angles(p) {
  return { body: -p.torso, head: -p.head * .8, halo: 0, hair1: -p.hair * .6 - p.torso * .3, hair2: -p.hair * .5, skirt: -p.skirt * .6,
    aU: p.aArm, aF: p.aElb, staff: -p.staff - p.aArm - p.aElb + p.torso, sU: p.sArm, sF: p.sElb,
    lNT: p.lN + p.torso * .5, lNS: Math.max(0, -p.lN) * .4, lNP: 0, lFT: p.lF + p.torso * .5, lFS: Math.max(0, -p.lF) * .4, lFP: 0 };
}
export function iceqStaffTip(m, now) { const p = iceqPose(m, now), q = rigPoint(R, angles(p), 'staff', 245, 55); return { x: q.x * SC + p.dx, y: q.y * SC - p.float }; }
export function drawIceq(x, y, m, now) {
  const p = iceqPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,' + (.28 * (1 - p.fade * .8)) + ')'; ell(x, y, 90, 22);
  if (enr && !dead) { ctx.fillStyle = 'rgba(140,210,255,' + (.18 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 130, 30); }
  ctx.translate(x, y - p.float); ctx.scale((m.face > 0 ? -1 : 1) * (Math.cos(p.spin * Math.PI * 2) >= 0 ? 1 : -1), 1); ctx.translate(p.dx, p.dy);
  if (p.rot) ctx.rotate(p.rot);
  ctx.globalAlpha = 1 - p.fade * .97;
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  if (p.fade < .97) drawRig(R, angles(p), SC, B);
  ctx.restore();
  if (p.fade > .05) for (let i = 0; i < 3; i++) spr('mg_frost', x + (Math.random() - .5) * 120, y - 60 - Math.random() * 220, 60, { a: p.fade * .6, add: 1 }); // 雪になって消える
  if (p.glow > .4 && p.fade < .5 && !dead) { const q = iceqStaffTip(m, now), f = m.face > 0 ? -1 : 1; spr('mg_tip', x + q.x * f, y + q.y, 90 * p.glow, { a: .8 * p.glow, add: 1, tint: '#8ad8ff' }); } // 杖の先の光
  const top = y - 330 - p.float;
  if (m.mode === 'stun') spr('st_stun', x, top + 30, 100, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 50 : -50), top + 100 - z * 50, 48 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 140, top + 120 + Math.random() * 120, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const z = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 100 - z * 70, 36 + z * 10, { a: 1 - z * z }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 55 : -55), top + 20, 50 * pu); }
}

export const ICEQ_PARTS = {
  head: { label: 'ティアラ', mult: 1.4, pr: 4 },
  staff: { label: '杖', mult: .6, pr: 3 },
  cloth: { label: '衣のすそ', mult: 1.1, pr: 2 },
  body: { label: '体', mult: .9, pr: 1 },
};
export function iceqHitParts(m) {
  if (m.atk && m.atk.fade) return []; // 雪になっている間は当たらない
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 46, 'body'), pt(15, 0, 24, 'head'), pt(70, -20, 30, 'staff'), pt(-45, 15, 34, 'cloth')];
}
