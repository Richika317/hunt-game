// 砂の大ワームの描画と動き。全身の元絵1枚(tools/cuts/worm_A.png、壊れた姿 worm_B.png: 背中に穴・しっぽが短い)を
// tools/cuts/worm.json で体の節ごとに切った部品(頭・節7つ・しっぽ。いちばん近い背骨の線で切り分け)を js/rig.js で描く。
// 根元は地面に近い節(s6)。そこから頭へ向かって親子でつながる。ポーズの項目(絵は左向き):
//   lift + で体を起こす(頭が上がる) / reach + で体を前へ伸ばす / head + でうつむく / wave 体のうねりの大きさ / ph うねりの位相
//   tail + でしっぽを持ち上げる / sink 0〜1 で砂に潜る(地面から下は見えない) / dx + 後ろ・dy + 下
import { ctx, ell, cl, spr } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig, rigPoint } from './rig.js';
import RIG from '../assets/worm/rig.js';

const R = prepRig(RIG, 'assets/worm');
const SC = .34;
const STANCE = { dx: 0, dy: 0, lift: 0, reach: 0, head: 0, wave: .06, tail: 0, sink: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);
const CHAIN = ['s5', 's4', 's3', 's2', 's1']; // 根元から頭へ

// ---- 追加の技のポーズ(2.14) ----
const MXP = {
  mgulp: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { lift: .3, head: -.2, reach: .4, wave: .02 }, 'i'], [T + .45, { reach: .5 }], [T + .55, { lift: .1, head: .5, reach: .9, dx: -30 }, 'o'], [T + 1.0, 'base']]); if (t > T && t < T + .45) p.dx += shake(3); },
  mburrow: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .6, { lift: .4, head: .6, reach: .3 }, 'i'], [T, { sink: .6, lift: -.2, head: .7 }, 'o'], [T + .9, { sink: .6 }], [T + 1.1, { sink: 0, lift: .2 }, 'o'], [T + 1.3, 'base']]); },
  mwide: (p, t, w) => { const T = .75 * w; kf(p, t, [[T, { lift: .35, wave: .3, reach: -.2, dx: 14 }, 'i'], [T + .15, { lift: .1, wave: .35, reach: .6, dx: -20 }, 'o'], [T + .9, 'base']]); p.ph = t * 9; },
  mtailslam: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { tail: 1.2, lift: .1, head: .2 }, 'i'], [T + .1, { tail: -.6, dy: 6 }, 'o'], [T + .5, {}], [T + .9, 'base']]); },
  mpit: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { lift: .2, head: .6, wave: .25, dy: 10 }], [T + .9, {}], [T + 1.3, 'base']]); p.ph = t * 10; },
  mslam2: (p, t, w) => { const T = .9 * w; kf(p, t, [[T * .8, { lift: .95, head: -.6, reach: -.2 }], [T, { lift: 1.0 }, 'i'], [T + .1, { lift: -.1, head: .6, reach: .6, dy: 10 }, 'o'],
      [T + .45, { lift: .85, head: -.5, reach: 0, dy: 0 }, 'i'], [T + .6, { lift: -.15, head: .65, reach: .9, dy: 12, dx: -20 }, 'o'], [T + 1.1, 'base']]); },
  mwaves: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { lift: .5, head: -.3, wave: .2 }, 'i'], [T + .15, { lift: 0, head: .6, reach: .7, dy: 8 }, 'o'], [T + .9, {}], [T + 1.3, 'base']]); },
  mgeysers: (p, t, w) => { const T = .9 * w; kf(p, t, [[T, { lift: .9, head: -.7, wave: .05 }, 'i'], [T + .12, { lift: -.2, head: .5, dy: 14 }, 'o'], [T + 1.1, {}], [T + 1.6, 'base']]); if (t > T && t < T + 1) p.dx += shake(3); },
  mspit5: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { lift: .5, head: -.4, reach: -.2 }, 'i'], [T + .12, { lift: .3, head: .2, reach: .4, dx: -12 }, 'o'], [T + 1.2, 'base']]); },
  mswallow: (p, t, w) => { const T = 1.2 * w; kf(p, t, [[T * .8, { lift: 1.15, head: -.75, reach: -.3 }], [T, { lift: 1.2 }, 'i'], [T + .3, { lift: -.25, head: .8, reach: 1.1, dy: 16, dx: -40 }, 'o'], [T + .9, {}], [T + 1.3, 'base']]); },
  mtremor: (p, t, w) => { const T = 1.0 * w; kf(p, t, [[T, { lift: .2, wave: .4, dy: 8 }], [T + 1.2, {}], [T + 1.8, 'base']]); p.ph = t * 14; if (t > T * .5 && t < T + 1.2) p.dx += shake(4); },
  mlash: (p, t, w) => { const T = .7 * w, u = t - T; if (u < 0 || u > .9) { kf(p, Math.max(0, t), u < 0 ? [[T, { tail: 1.1, lift: .1 }]] : [[0, { tail: -.5 }], [.3, 'base']]); if (u > .9) kf(p, u - .9, [[0, { tail: -.5 }], [.3, 'base']]); return; } const v = u % .3, q = v < .1 ? v / .1 : 1 - (v - .1) / .2; p.tail = 1.1 - 1.7 * q; p.flip = Math.floor(u / .3) === 1 ? -1 : 1; },
  mcircle: (p, t) => { kf(p, t, [[.6, { lift: .4, head: .6, reach: .3 }, 'i'], [.8, { sink: 1, lift: -.3 }, 'o'], [3.9, { sink: 1 }], [4.05, { sink: 0, lift: 1.0, head: -.7, dy: -20 }, 'o'], [4.4, 'base']]); },
  mtwister: (p, t) => { kf(p, t, [[1.0, { lift: .7, head: -.4, wave: .05 }, 'i'], [3.2, { lift: .6 }], [3.6, 'base']]); if (t > 1 && t < 3.2) { p.ph = t * 8; p.wave = .3; p.head = -.4 + Math.sin(t * 6) * .3; } },
};

export function wormPose(m, now) {
  const p = { ...STANCE, flip: 1, ph: now / 500 }, A = m.atk, w = m.enr > 0 ? .72 : 1;
  p.dy += Math.sin(now / 600) * 3;
  if (m.moving) { p.wave = .16; p.ph = m.legT * .8; p.lift = -.05; } // 大きくうねって進む
  if (m.mode === 'flinch') Object.assign(p, { lift: .35, head: -.4, dx: 26, wave: .2, tail: .3 });
  if (m.mode === 'stun') { p.head = .5 + Math.sin(now / 150) * .2; p.lift = -.3; p.wave = .02; }
  if (m.mode === 'para') { p.dx = shake(4); p.wave = .02; }
  if (m.mode === 'sleep') sleepPose(p, m, { lift: -.45, head: .5, wave: .01, dy: 30 });
  if (m.mode === 'dead') { Object.assign(p, { lift: -.5, head: .6, wave: 0, tail: -.2 }); p.dy = cl(m.deadT, 0, 1) * 30; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'mbite') { // 丸のみ: 体を高く起こして後ろへ引き、口を突き出して前へ食らいつく
      const T = .85 * w;
      kf(p, t, [[T * .7, { lift: .55, head: -.35, reach: -.3, dx: 22, wave: .02 }], [T, { lift: .6 }, 'i'], [T + .1, { lift: -.15, head: .35, reach: .55, dx: -60, dy: 16 }, 'o'], [T + .55, {}], [T + .9, 'base']]);
      if (t > T * .7 && t < T) p.dx += shake(3);
    } else if (k === 'msweep') { // 尾払い: しっぽを高く持ち上げ、後ろを薙ぎ払う
      const T = .7 * w;
      kf(p, t, [[T, { tail: .9, lift: -.1, dx: -14 }, 'i'], [T + .1, { tail: -.6, lift: .05, dx: 18 }, 'o'], [T + .5, {}], [T + .85, 'base']]);
    } else if (k === 'msand') { // 砂の弾: 頭を振りかぶり、口から砂のかたまりを3つ吐く
      const T = .6 * w;
      kf(p, t, [[T, { lift: .3, head: -.3, reach: -.15 }, 'i']]);
      if (t >= T) { const u = ((t - T) % .35) / .35, q = u < .25 ? u / .25 : 1 - (u - .25) / .75; Object.assign(p, { lift: .3 - .2 * q, head: -.3 + .5 * q, reach: -.15 + .3 * q }); if (t > T + 1.05) kf(p, t - T - 1.05, [[.4, 'base']]); }
    } else if (k === 'mslam') { // 叩きつけ: 天まで体を伸ばし、前の地面へ体ごと倒れこむ
      const T = 1.1 * w;
      kf(p, t, [[T * .75, { lift: .85, reach: -.2, head: -.5, dy: -10, wave: .02 }], [T, { lift: .9 }, 'i'], [T + .14, { lift: -.55, reach: .7, head: .4, dx: -70, dy: 20 }, 'o'], [T + .8, {}], [T + 1.2, 'base']]);
      if (t > T * .75 && t < T) p.dx += shake(4);
    } else if (k === 'mcharge') { // 砂走り: 低く構え、大きくうねりながら前へ突進する
      const T = .7 * w;
      kf(p, t, [[T, { lift: -.2, reach: .2, head: .2, dx: 20 }, 'i'], [T + 1.0, { lift: -.15, reach: .4, wave: .25 }], [T + 1.5, 'base']]);
      if (t > T && t < T + 1.0) p.ph = t * 9;
    } else if (k === 'mdive') { // 潜航: 砂に潜り、ハンターの真下から突き上げる(位置は hunt.js が動かす)
      const T = .6 * w;
      kf(p, t, [[T, { lift: .3, head: .5, reach: .3 }, 'i'], [T + .4, { sink: 1, lift: -.3 }, 'o'], [T + 1.7, { sink: 1 }], [T + 1.85, { sink: 0, lift: .95, head: -.6, reach: -.2, dy: -10 }, 'o'], [T + 2.4, {}], [T + 2.8, 'base']]);
    } else if (k === 'roar') { // 砂の咆哮: 体を起こし、天へ向かって口を開く
      kf(p, t, [[.7, { lift: -.1, head: .3 }], [.84, { lift: .7, head: -.7, reach: -.2, wave: .03 }, 'o'], [1.8, {}], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(5);
    } else if (k === 'mquake') { // 必殺 地中大噴出: 潜って、ハンターの下から3回突き上げる(最後は大きい)
      const T = .8;
      kf(p, t, [[T, { lift: .4, head: .6, reach: .3 }, 'i'], [T + .4, { sink: 1 }, 'o'], [T + 3.6, { sink: 1 }], [T + 3.75, { sink: 0, lift: 1.0, head: -.7, dy: -20 }, 'o'], [T + 4.4, {}], [T + 4.8, 'base']]);
    } else if (k === 'mstorm') { // 必殺 大砂嵐: 体を起こしてぐるぐる回し、まわりに砂の柱を立てる
      const T = 1.2;
      kf(p, t, [[T, { lift: .7, head: -.4, wave: .05 }, 'i'], [T + 2.6, { lift: .6 }], [T + 3.0, 'base']]);
      if (t > T && t < T + 2.6) { p.ph = t * 8; p.wave = .3; p.head = -.4 + Math.sin(t * 6) * .3; }
    }
    else if (MXP[k]) MXP[k](p, t, w);
  }
  return p;
}

function angles(p) {
  const a = { s6: p.lift * .22 };
  CHAIN.forEach((n, i) => { a[n] = p.lift * (.1 + i * .025) - p.reach * (i < 2 ? -.06 : .08) + Math.sin(p.ph + i * .9) * p.wave * (1 - i * .08); });
  a.head = -p.head * .7 + p.reach * .15;
  a.s7 = p.tail * .35 + Math.sin(p.ph - 1) * p.wave; a.tail = p.tail * .5 + Math.sin(p.ph - 2) * p.wave * 1.4;
  return a;
}
export function wormMouth(m, now) { const p = wormPose(m, now), q = rigPoint(R, angles(p), 'head', 140, 240); return { x: q.x * SC + p.dx, y: q.y * SC + p.dy + p.sink * 420 }; }

export function drawWorm(x, y, m, now) {
  const p = wormPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  if (p.sink < .95) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 170 * (1 - p.sink), 34 * (1 - p.sink)); }
  if (p.sink > .02) { ctx.fillStyle = 'rgba(120,90,50,' + (.35 * Math.min(1, p.sink * 2)) + ')'; ell(x, y, 120, 30); for (let i = 0; i < 5; i++) { const a = now / 300 + i * 1.3; ctx.fillStyle = 'rgba(200,170,110,.5)'; ell(x + Math.cos(a) * 80, y + Math.sin(a) * 16, 14, 6); } } // 砂の渦
  if (enr && !dead) { ctx.fillStyle = 'rgba(255,170,60,' + (.12 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 200, 40); }
  if (p.sink > .01) { ctx.beginPath(); ctx.rect(x - 2000, y - 2000, 4000, 2000 + 6); ctx.clip(); } // 地面より下は見せない(砂に潜る)
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flip, 1); ctx.translate(p.dx, p.dy + p.sink * 420);
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  drawRig(R, angles(p), SC, B);
  ctx.restore();
  if (p.sink > .9) return;
  const top = y - 330;
  if (m.mode === 'stun') spr('st_stun', x, top + 40, 110, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 80 : -80), top + 120 - z * 50, 50 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 220, top + 120 + Math.random() * 120, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 110 - t * 70, 36 + t * 10, { a: 1 - t * t }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 80 : -80), y - 340, 50 * pu); }
}

export const WORM_PARTS = {
  head: { label: '口', mult: 1.5, pr: 4 },
  back: { label: '背中', mult: 1.1, pr: 3 },
  tail: { label: 'しっぽ', mult: 1.0, pr: 2 },
  body: { label: '胴', mult: .9, pr: 1 },
};
export function wormHitParts(m) {
  if (m.atk && m.atk.sink) return []; // 潜っている間は当たらない
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 60, 'body'), pt(150, 0, 42, 'head'), pt(40, 50, 44, 'back'), pt(-150, 30, 46, 'tail')];
}
