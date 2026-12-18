// 毒の大蜘蛛の描画と動き。全身の元絵1枚(tools/cuts/spider_A.png、壊れた姿 spider_B.png: 牙が折れ腹が割れる)を
// tools/cuts/spider.json で切った部品(胴・腹・頭・牙・脚8本×2〜3節。脚は「いちばん近い骨の線」で切り分け)を js/rig.js で描く。
// ポーズの項目(絵は左向き): pitch + で前のめり(− で前を持ち上げる) / abd + で腹を持ち上げる / head + でうつむく / fang 0〜1 牙を開く
//   front + で前の4本の脚を振り上げる / reach + で前脚を前へ伸ばす / crouch 0〜1 で8本の脚を曲げて低く / gait 歩きの位相(秒) / dx + 後ろ・dy + 下
import { ctx, ell, cl, spr, TAU } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig, rigPoint } from './rig.js';
import RIG from '../assets/spider/rig.js';

const R = prepRig(RIG, 'assets/spider');
const SC = .32; // 幅はハンターの4倍くらい
const STANCE = { dx: 0, dy: 0, pitch: .04, abd: 0, head: 0, fang: 0, front: 0, reach: 0, crouch: .15, gait: 0, walk: 0 };
const KEYS = Object.keys(STANCE).filter(k => k !== 'gait' && k !== 'walk');
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);
const LEGS = ['F1', 'N1', 'F2', 'N2', 'F3', 'N3', 'F4', 'N4'];

// ---- 追加の技のポーズ(2.13) ----
const PXP = {
  pfangs: (p, t, w) => { const T = .6 * w; if (t < T) { kf(p, t, [[T, { pitch: -.2, head: -.2, fang: 1, crouch: .4, dx: 10 }]]); return; } if (t > T + .8) { kf(p, t - T - .8, [[0, { pitch: .2 }], [.1, 'base']]); return; }
    const u = (t - T) % .4, q = u < .06 ? u / .06 : Math.max(0, 1 - (u - .06) / .3); Object.assign(p, { pitch: -.1 + .35 * q, head: .3 * q, fang: q > .6 ? .1 : 1, dx: 10 - 26 * q, reach: .4 * q, crouch: .3 }); },
  pwebshot: (p, t, w) => { const T = .75 * w; kf(p, t, [[T * .8, { abd: .9, pitch: .25, crouch: .35, dx: 6 }], [T, { abd: 1.0 }, 'i'], [T + .1, { abd: .5, pitch: .1, dx: -10 }, 'o'], [T + .4, { abd: .6 }], [T + 1.0, 'base']]); },
  pbackspit: (p, t, w) => { const T = .5 * w; kf(p, t, [[T, { crouch: .6, pitch: .2, dy: 6 }, 'i'], [T + .2, { crouch: 0, pitch: -.35, dy: -20, front: .5 }, 'o'], [T + .35, { crouch: .4, dy: 4, head: -.3, fang: 1, pitch: -.2 }, 'o'], [T + .6, { head: .1 }], [T + 1.0, 'base']]); },
  pstomp: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .7, { crouch: 0, dy: -22, front: .7, pitch: -.15 }], [T, { dy: -26 }, 'i'], [T + .08, { crouch: .8, dy: 18, front: -.2, pitch: .15 }, 'o'], [T + .5, {}], [T + .9, 'base']]); if (t > T && t < T + .4) p.dx += shake(4); },
  pspin: (p, t, w) => { const T = .7 * w; if (t < T) kf(p, t, [[T, { crouch: .5, abd: .6, front: .4 }, 'i']]); else if (t < T + .35) { const c = Math.cos((t - T) / .35 * TAU); p.flip = (c < 0 ? -1 : 1) * Math.max(.35, Math.abs(c)); Object.assign(p, { crouch: .4, abd: .7, front: .5 }); } else kf(p, t - T - .35, [[0, { crouch: .4 }], [.45, 'base']]); },
  pspray: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { pitch: -.25, head: -.25, fang: 1, front: .4, dx: 8 }, 'i'], [T + .15, { pitch: .15, head: .2, dx: -10 }, 'o'], [T + .6, {}], [T + .9, 'base']]); },
  ppierce: (p, t, w) => { const T = .65 * w; kf(p, t, [[T * .8, { front: .9, reach: -.4, pitch: -.25, dx: 14 }], [T, { front: 1.0 }, 'i'], [T + .08, { front: .2, reach: 1.2, pitch: .2, dx: -26 }, 'o'], [T + .35, { reach: 1.1 }], [T + .8, 'base']]); },
  ptrap: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { abd: 1.0, pitch: .3, crouch: .4 }, 'i'], [T + .2, { abd: .4 }, 'o'], [T + .9, {}], [T + 1.3, 'base']]); },
  peggs: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { abd: -.4, pitch: -.15, crouch: .5, dy: 8 }], [T + .9, { abd: -.5 }], [T + 1.5, {}], [T + 2.2, 'base']]); if (t > T && t < T + .9) p.dy += Math.sin(t * 18) * 2; },
  pdash: (p, t, w) => { const T = .7 * w; if (t < T) kf(p, t, [[T, { crouch: .8, pitch: .2, dy: 10, fang: .8 }]]); else if (t < T + .55) { Object.assign(p, { crouch: .7, pitch: .15, dy: 8, fang: .9, walk: 1 }); p.gait = t * 3; } else kf(p, t - T - .55, [[0, { crouch: .7 }], [.35, 'base']]); },
  pacid: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { pitch: -.45, head: -.45, abd: -.2, front: .7, fang: 1, crouch: .2 }, 'i'], [T + 1.0, {}], [T + 1.6, 'base']]); if (t > T && t < T + .9) p.dx += shake(3); },
  pclaw4: (p, t, w) => { const T = .55 * w, u = t - T; if (u < 0) { kf(p, t, [[T, { front: 1.0, pitch: -.25, dx: 12 }]]); return; } if (u > 1.2) { kf(p, u - 1.2, [[0, { front: -.2 }], [.4, 'base']]); return; }
    const v = u % .3, q = cl(v < .06 ? v / .06 : v < .15 ? 1 : 1 - (v - .15) / .15, 0, 1); Object.assign(p, { front: 1.0 - 1.3 * q, reach: .6 * q, pitch: -.2 + .4 * q, dx: 10 - 26 * q, dy: 10 * q }); },
  plines: (p, t, w) => { const T = .85 * w; kf(p, t, [[T, { pitch: -.3, head: -.3, fang: 1, crouch: .3 }, 'i'], [T + .12, { pitch: .2, head: .2, dx: -10 }, 'o'], [T + .5, {}], [T + 1.0, 'base']]); },
  pnet: (p, t, w) => { const T = .6 * w; kf(p, t, [[T, { abd: 1.0, pitch: .3, crouch: .3 }, 'i'], [T + .2, { abd: .4 }, 'o'], [T + 1.2, { pitch: -.2, fang: 1 }], [T + 1.6, 'base']]); },
  pswarm: (p, t) => { kf(p, t, [[1.0, { abd: .8, pitch: .3, crouch: .5, dy: 8 }], [3.2, {}], [3.6, 'base']]); if (t < 3.2) p.dy += Math.sin(t * 20) * 2; },
  pplague: (p, t) => { kf(p, t, [[.8, { crouch: .7, abd: .9, pitch: .2, fang: 1 }], [1.5, { crouch: 0, dy: -16, pitch: -.3, front: .7 }, 'o'], [3.4, {}], [3.8, 'base']]); if (t > 1.5 && t < 3.4) p.dx += shake(3); },
};

export function spiderPose(m, now) {
  const p = { ...STANCE, flip: 1 }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 520);
  p.dy += br * 2; p.abd += Math.sin(now / 800) * .025; p.fang = .1 + .1 * Math.max(0, Math.sin(now / 300));
  if (m.moving) { p.walk = 1; p.gait = m.legT * .9; p.dy = 4 + Math.abs(Math.sin(p.gait * 2)) * 3; } // すばやく脚を動かして這う
  if (m.mode === 'flinch') Object.assign(p, { pitch: -.18, head: -.2, abd: -.1, front: .4, dx: 26, crouch: 0, fang: .6 });
  if (m.mode === 'stun') { p.head = .25 + Math.sin(now / 150) * .1; p.pitch = .2; p.crouch = .7; p.dy = 30; }
  if (m.mode === 'para') { p.dx = shake(4); p.fang = .6; p.front = .2 + Math.random() * .1; }
  if (m.mode === 'sleep') sleepPose(p, m, { pitch: .12, head: .2, crouch: 1, dy: 46 + Math.sin(now / 700) * 2, abd: -.06 });
  if (m.mode === 'dead') { Object.assign(p, { crouch: 1, front: 1.2, fang: .8, head: .3 }); p.rot = cl(m.deadT / 1.1, 0, 1) * Math.PI * .95; p.dy = 10 + cl(m.deadT, 0, 1) * 40; } // ひっくり返って脚を縮める
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'pbite') { // 毒牙: 前を高く持ち上げ、牙を開いてためてから、前へ倒れこんで噛みつく
      const T = .8 * w;
      kf(p, t, [[T * .7, { pitch: -.32, head: -.25, front: .55, fang: 1, dx: 18, crouch: .35 }], [T, { pitch: -.36 }, 'i'],
        [T + .1, { pitch: .32, head: .25, front: -.2, reach: .5, fang: .2, dx: -50, dy: 18, crouch: .1 }, 'o'], [T + .5, {}], [T + .85, 'base']]);
      if (t > T * .7 && t < T) p.dx += shake(3);
    } else if (k === 'pspit') { // 毒液弾: 腹を持ち上げ、頭を振って毒の玉を3つ吐く
      const T = .7 * w;
      kf(p, t, [[T, { pitch: -.12, abd: .18, head: -.18, fang: 1, crouch: .3 }, 'i']]);
      if (t >= T) { const u = ((t - T) % .32) / .32, q = u < .25 ? u / .25 : 1 - (u - .25) / .75; Object.assign(p, { head: -.18 + .35 * q, pitch: -.12 + .15 * q, fang: 1 - .6 * q, abd: .18 }); if (t > T + 1.0) kf(p, t - T - 1.0, [[.4, 'base']]); }
    } else if (k === 'pweb') { // 蜘蛛の糸: 腹を前へ曲げて、糸のかたまりを飛ばす
      const T = .85 * w;
      kf(p, t, [[T, { abd: .45, pitch: -.15, crouch: .55, dy: 10, dx: 12 }, 'i'], [T + .12, { abd: -.15, pitch: .08, dx: -10 }, 'o'], [T + .6, {}], [T + .95, 'base']]);
    } else if (k === 'pleap') { // 跳びかかり: 脚を縮めて沈み、ハンターのいた所へ跳ぶ(高さは hunt.js の jz)
      const T = .75 * w, J = .6;
      kf(p, t, [[T, { crouch: 1, dy: 26, pitch: .1, fang: .6 }, 'i'], [T + .12, { crouch: 0, front: .7, reach: .4, pitch: -.2, fang: 1, dy: -6 }, 'o'], [T + J - .05, {}],
        [T + J, { crouch: .8, front: 0, reach: .2, pitch: .2, dy: 22, fang: .2 }, 'o'], [T + J + .45, {}], [T + J + .8, 'base']]);
    } else if (k === 'pslash') { // 前脚なぎ: 前の脚を高く振り上げ、左右から叩きつける
      const T = .75 * w;
      kf(p, t, [[T * .7, { front: 1.1, reach: -.2, pitch: -.28, head: -.2, fang: .8, dx: 14 }], [T, { front: 1.2 }, 'i'], [T + .1, { front: -.3, reach: .6, pitch: .25, dx: -30, dy: 14 }, 'o'], [T + .5, {}], [T + .85, 'base']]);
    } else if (k === 'pswing') { // 腹振り: 腹を大きく振り上げ、後ろへ叩きつける
      const T = .7 * w;
      kf(p, t, [[T, { abd: .5, pitch: .18, dx: -12, crouch: .4 }, 'i'], [T + .1, { abd: -.35, pitch: -.1, dx: 20, dy: 10 }, 'o'], [T + .5, {}], [T + .85, 'base']]);
    } else if (k === 'pdrop') { // 天井落とし: 糸で上へ消え、ハンターの真上から落ちてくる(高さは hunt.js の jz)
      const T = .6 * w;
      kf(p, t, [[T, { crouch: .8, dy: 14 }, 'i'], [T + .15, { crouch: 0, front: .5, pitch: -.1 }, 'o'], [T + 1.6, { front: .9, fang: 1 }], [T + 1.75, { crouch: .9, front: 0, dy: 24 }, 'o'], [T + 2.2, {}], [T + 2.5, 'base']]);
    } else if (k === 'roar') { // 威嚇: 前を持ち上げ、前脚と牙を大きく広げる
      kf(p, t, [[.7, { crouch: .5, pitch: .1 }], [.84, { pitch: -.4, head: -.3, front: 1.1, reach: -.3, fang: 1, abd: .2 }, 'o'], [1.8, {}], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(4);
    } else if (k === 'pnest') { // 必殺 毒霧の巣: 腹を高く上げて毒を吹き出し、周りに毒の霧を次々と立てる
      const T = 1.6;
      kf(p, t, [[T, { abd: .55, pitch: -.2, crouch: .45, fang: 1, front: .4 }, 'i'], [T + 2.6, { abd: .4 }], [T + 3.0, 'base']]);
      if (t > T && t < T + 2.6) { p.abd += Math.sin(t * 18) * .05; p.dx += shake(2); }
    } else if (k === 'prain') { // 必殺 毒の雨: 体をそらし、空へ毒を噴き上げる。毒の玉がたくさん降る
      const T = 1.4;
      kf(p, t, [[T, { pitch: -.45, head: -.4, abd: -.2, front: .8, fang: 1, crouch: .2 }, 'i'], [T + 2.2, {}], [T + 2.6, 'base']]);
      if (t > T && t < T + 2.2) { p.head = -.4 + Math.sin(t * 14) * .08; p.dx += shake(3); }
    }
    else if (PXP[k]) PXP[k](p, t, w);
  }
  return p;
}

// ポーズ → 部品ごとの角度。脚は付け根で回し、crouch でひざを曲げる。歩くときは4本ずつ交互に持ち上げる
function angles(p) {
  const a = { body: -p.pitch, abd: -p.abd, head: -p.head, fang: -p.fang * .5 };
  LEGS.forEach((n, i) => {
    const fr = i < 4, ph = p.gait * 6.28 + (i % 2 ? Math.PI : 0) + (i >> 1) * 1.2, sw = p.walk ? Math.sin(ph) * .22 : 0, lift = p.walk ? Math.max(0, Math.cos(ph)) * .3 : 0;
    const dir = n === 'N4' || i >= 4 ? -1 : 1; // 前の脚は前へ、後ろの脚は後ろへ伸びている
    let u = sw - p.crouch * .25 * dir - lift * dir, l = p.crouch * .45 * dir + lift * .8 * dir;
    if (fr) { u += p.front * (i < 2 ? 1 : .6) + p.reach * .3; l -= p.front * (i < 2 ? .7 : .4) - p.reach * .4; }
    a[n + 'u'] = u + p.pitch * (fr ? 1 : 0); a[n + 'l'] = l;
  });
  a.N4a = a.N4u * .5; a.N4u *= .5;
  return a;
}
export function spiderMouth(m, now) { const p = spiderPose(m, now), q = rigPoint(R, angles(p), 'fang', 200, 600); return { x: q.x * SC + p.dx, y: q.y * SC + p.dy }; }

export function drawSpider(x, y, m, now) {
  const p = spiderPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ell(x, y, 170, 34);
  if (enr && !dead) { ctx.fillStyle = 'rgba(160,240,60,' + (.12 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 200, 40); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flip, 1); ctx.translate(p.dx, p.dy);
  if (p.rot) { ctx.translate(0, -60); ctx.rotate(p.rot); ctx.translate(0, 60); }
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  drawRig(R, angles(p), SC, B);
  ctx.restore();
  const top = y - 230;
  if (m.mode === 'stun') spr('st_stun', x, top + 20, 110, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 70 : -70), top + 90 - z * 50, 50 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 220, top + 90 + Math.random() * 100, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 80 - t * 70, 36 + t * 10, { a: 1 - t * t }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 80 : -80), y - 250, 50 * pu); }
}

export const SPIDER_PARTS = {
  head: { label: '頭', mult: 1.4, pr: 4 },
  leg: { label: '前脚', mult: .9, pr: 3 },
  abd: { label: '腹', mult: 1.2, pr: 2 },
  body: { label: '胴', mult: 1.0, pr: 1 },
};
export function spiderHitParts(m) {
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(40, 0, 50, 'body'), pt(110, 0, 34, 'head'), pt(-90, 0, 70, 'abd'), pt(90, 60, 34, 'leg'), pt(90, -60, 34, 'leg')];
}
