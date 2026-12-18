// 闇の騎士の描画と動き。全身の元絵1枚(tools/cuts/dknight_A.png の騎士の背中に、同じ絵のマントを重ねた dknight_A2.png)を
// tools/cuts/dknight.json で切った部品(胴・兜・マント2節・剣の腕(上・下・大剣)・空いた腕・脚は各3つ)を js/rig.js で描く。
// ポーズの項目(絵は左向き。+ は前へ・上へ): torso 前かがみ / head うつむく / aArm・aElb 剣の腕 / sword 剣先を前へ起こす
//   sArm・sElb 空いた手 / fLeg・bLeg 脚 / cape マント / glow 0〜1 剣に紅い力 / fade 0〜1 闇に消える / dx + 後ろ・dy + 下
import { ctx, ell, cl, spr, TAU } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig } from './rig.js';
import RIG from '../assets/dknight/rig.js';

const R = prepRig(RIG, 'assets/dknight');
const SC = .3;
// ふだんの構え: 片手で大剣を低く前へ下げ、空いた手を軽く開いて半身に構える(余裕のある剣士)
const STANCE = { dx: 0, dy: 10, torso: .1, head: .08, aArm: .25, aElb: .2, sword: .25, sArm: .3, sElb: .3, fLeg: .25, bLeg: -.2, cape: 0, glow: 0, fade: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

// ---- 追加の技のポーズ(2.15) ----
const NXP = {
  nkcleave: (p, t, w) => { const T = .95 * w; kf(p, t, [[T * .6, { aArm: 2.9, aElb: .7, sword: 1.2, sArm: 2.5, torso: -.3, head: -.2, dx: 18, glow: .8 }], [T, { aArm: 3.0, torso: -.35 }, 'i'],
      [T + .09, { aArm: .3, aElb: 0, sword: .1, sArm: .5, torso: .8, head: .3, dy: 40, dx: -34, fLeg: .6, bLeg: -.45 }, 'o'], [T + .6, {}], [T + 1.0, 'base']]); if (t > T * .6 && t < T) p.dx += shake(4); },
  nkspin: (p, t, w) => { const T = .8 * w; if (t < T) kf(p, t, [[T, { aArm: -1.2, aElb: .2, sword: 1.0, torso: -.1, dx: 14, cape: .4, dy: 20 }, 'i']]);
    else if (t < T + .35) { const c = Math.cos((t - T) / .35 * TAU); p.flip = (c < 0 ? -1 : 1) * Math.max(.35, Math.abs(c)); Object.assign(p, { aArm: 1.3, aElb: 0, sword: .2, torso: .1, cape: .8, dy: 18, glow: .6 }); } else kf(p, t - T - .35, [[0, { aArm: 1.3, dy: 18 }], [.5, 'base']]); },
  nkcrescent: (p, t, w) => { const T = .85 * w; kf(p, t, [[T * .7, { aArm: 2.6, aElb: .5, sword: 1.0, torso: -.25, dx: 16, glow: 1 }], [T, { aArm: 2.7 }, 'i'], [T + .1, { aArm: .3, sword: .2, torso: .6, dy: 30, dx: -26 }, 'o'], [T + .25, { aArm: 1.8, sword: .4, torso: .3, dy: 20 }, 'o'], [T + 1.0, 'base']]); },
  nkstep: (p, t, w) => { const T = .5 * w; kf(p, t, [[T, { torso: .4, dy: 26, aArm: -.5, aElb: .8, sword: .8, glow: 1 }], [T + .42, {}], [T + .7, { aArm: -.8, sword: .9, torso: .1 }], [T + .82, { aArm: 2.0, sword: .3, torso: .5, dy: 24, dx: -26 }, 'o'], [T + 1.0, 'base']]); p.fade = t > T && t < T + .5 ? (t < T + .1 ? (t - T) / .1 : t > T + .4 ? 1 - (t - T - .4) / .1 : 1) : 0; },
  nkgrip: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { sArm: 1.8, sElb: .1, torso: .1, glow: .6 }], [T + .9, { sArm: 1.5, aArm: -.4, sword: .9, torso: -.1, dx: 12 }, 'i'], [T + 1.0, { aArm: 1.5, aElb: 0, sword: .4, torso: .5, dy: 24, dx: -30 }, 'o'], [T + 1.2, 'base']]); },
  nkback: (p, t, w) => { const T = .55 * w; kf(p, t, [[T, { aArm: 2.4, sword: 1.0, torso: -.2, cape: .5 }, 'i'], [T + .1, { aArm: -1.0, sword: .5, torso: .3, dy: 20, cape: -.4 }, 'o'], [T + .8, 'base']]); if (t > T && t < T + .3) p.flip = -1; },
  nkfour: (p, t, w) => { const T = .6 * w; kf(p, t, [[T, { aArm: 2.4, sword: 1.0, torso: -.2, dx: 14 }, 'i'], [T + .08, { aArm: .6, sword: .3, torso: .5, dy: 24, dx: -24 }, 'o'], [T + .4, { aArm: .3, aElb: 1.2, sword: .9, torso: .1 }], [T + .52, { aArm: 1.2, aElb: 0, sword: .82, torso: .45, dx: -30 }, 'o'],
      [T + .8, { aArm: -1.2, sword: 1.0, dy: 18 }], [T + 1.15, { aArm: 1.3, sword: .2, dy: 18 }], [T + 1.3, { aArm: 2.9, sword: 1.2, torso: -.3, dy: 4 }], [T + 1.52, { aArm: .3, sword: .1, torso: .8, dy: 40, dx: -30 }, 'o'], [T + 2.0, 'base']]);
    if (t > T + .8 && t < T + 1.15) { const c = Math.cos((t - T - .8) / .35 * TAU); p.flip = (c < 0 ? -1 : 1) * Math.max(.35, Math.abs(c)); } },
  nkrift: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { aArm: 1.8, sword: .4, torso: -.1, glow: 1 }, 'i'], [T + .2, { aArm: -.4, sword: .8, torso: .3, dy: 20 }, 'o'], [T + .9, {}], [T + 1.3, 'base']]); },
  nkclones: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { torso: .4, dy: 30, aArm: -.5, aElb: .8, sword: .8, cape: .7, glow: 1 }], [T + 1.0, {}], [T + 1.3, 'base']]); p.fade = t > T && t < T + .9 ? .85 : 0; },
  nkblood: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .7, { aArm: 2.7, aElb: 1.0, sword: -1.6, torso: -.2, glow: 1 }], [T, { aArm: 2.8 }, 'i'], [T + .12, { aArm: .35, aElb: .6, sword: -1.1, torso: .7, dy: 48, fLeg: .6 }, 'o'], [T + 1.0, {}], [T + 1.5, 'base']]); },
  nkvoid: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { sArm: 1.7, sElb: 0, torso: .1, glow: .6, dx: 6 }], [T + .9, { sArm: 1.6 }], [T + 1.0, { sArm: .8, torso: -.1, dx: 12 }, 'o'], [T + 1.3, 'base']]); },
  nkjudge: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { dy: 50, torso: .45, aArm: 2.4, aElb: .6, sword: 1.2, fLeg: .55 }], [T, { dy: 54 }, 'i'], [T + .15, { dy: -10, torso: -.2, aArm: 2.9, cape: .8 }, 'o'], [T + .62, {}], [T + .7, { aArm: .3, sword: .1, torso: .8, dy: 44, dx: -26 }, 'o'], [T + 1.6, 'base']]); p.glow = t < T + 1.1 ? 1 : 0; },
  nkredmoon: (p, t) => { kf(p, t, [[1.0, { aArm: 2.9, aElb: .1, sword: .9, sArm: 2.6, torso: -.25, head: -.5, cape: .5, glow: 1 }], [3.9, {}], [4.2, 'base']]); if (t > 1 && t < 3.9) p.dx += shake(3); },
  nkblades: (p, t) => { kf(p, t, [[1.0, { aArm: 2.9, aElb: .1, sword: .9, torso: -.25, head: -.5, cape: .5, glow: 1 }], [1.3, { aArm: .4, sword: .2, torso: .6, dy: 30 }, 'o'], [4.1, {}], [4.4, 'base']]); },
};

export function dknightPose(m, now) {
  const p = { ...STANCE, flip: 1 }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 600);
  p.dy += br * 2; p.cape += Math.sin(now / 650) * .12; p.sword += br * .03; p.glow = .15 + .1 * Math.sin(now / 300);
  if (m.moving) { const s = Math.sin(m.legT * .55), c = Math.cos(m.legT * .55); p.fLeg = .2 + s * .45; p.bLeg = -.15 - s * .45; p.dy = 8 - Math.abs(c) * 6; p.sArm = .3 - s * .25; p.cape = .25 + Math.abs(s) * .15; }
  if (m.mode === 'flinch') Object.assign(p, { torso: -.3, head: -.4, aArm: -.2, sword: 0, sArm: .8, dx: 24, fLeg: -.1, bLeg: .3, cape: .35 });
  if (m.mode === 'stun') { p.head = .45 + Math.sin(now / 150) * .25; p.torso = .3; p.sword = -.3; p.dy = 26; }
  if (m.mode === 'para') { Object.assign(p, { head: .2, aArm: .5, sArm: 1.0 }); p.dx = shake(4); }
  if (m.mode === 'sleep') sleepPose(p, m, { torso: .4, head: .6, aArm: 0, sword: -.4, sArm: .1, dy: 60 + Math.sin(now / 700) * 2, fLeg: .6, bLeg: -.4 });
  if (m.mode === 'dead') { Object.assign(p, { head: .5, aArm: -.2, sword: -.6, sArm: -.2 }); p.rot = cl(m.deadT / 1.1, 0, 1) * 1.45; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'dvslash') { // 紅月斬: 大剣を後ろの低い所へ引き、ためてから下から上へ斬り上げる
      const T = .85 * w;
      kf(p, t, [[T * .6, { aArm: -.8, aElb: .5, sword: -.4, torso: .35, dy: 28, dx: 16, sArm: 1.0, fLeg: .5, bLeg: -.4, cape: .3 }], [T, { aArm: -.9, dy: 32 }, 'i'],
        [T + .1, { aArm: 2.8, aElb: .2, sword: 1.1, torso: -.3, head: -.2, dx: -36, dy: 6, sArm: -.2, cape: .7, glow: 1 }, 'o'], [T + .5, {}], [T + .9, 'base']]);
      if (t > T * .6 && t < T) p.dx += shake(4);
    } else if (k === 'drend') { // 血の連斬: 踏み込みながら4回、右・左・右・叩き斬り
      const T = .5 * w, g = .32;
      const hit = (i, a0, a1) => [[T + i * g - .1, { aArm: a0, aElb: .4, sword: .9, torso: -.1, glow: .8 }, 'i'], [T + i * g, { aArm: a1, aElb: .05, sword: .2, torso: .45, dx: -14 - i * 8, dy: 22, glow: 1 }, 'o']];
      kf(p, t, [[T - .1, { aArm: 2.2, sword: 1.0, torso: -.1, dx: 10 }], ...hit(0, 2.3, .3), ...hit(1, -.6, 1.9), ...hit(2, 2.3, .3), [T + 3 * g - .1, { aArm: 2.9, aElb: .8, sword: 1.1, torso: -.3, head: -.3 }, 'i'],
        [T + 3 * g + .02, { aArm: .4, aElb: 0, sword: .1, torso: .7, head: .25, dx: -50, dy: 34, fLeg: .6, glow: 1 }, 'o'], [T + 3 * g + .45, {}], [T + 3 * g + .85, 'base']]);
    } else if (k === 'dwave') { // 紅の剣波: 剣を頭上に掲げて紅い力をため、振り下ろして剣の波を飛ばす
      const T = 1.0 * w;
      kf(p, t, [[T * .7, { aArm: 2.8, aElb: .3, sword: .8, sArm: 1.4, torso: -.25, head: -.3, glow: 1 }], [T, { aArm: 2.95 }, 'i'],
        [T + .1, { aArm: .5, aElb: 0, sword: .2, torso: .55, head: .2, dx: -30, dy: 28, glow: 1, fLeg: .55 }, 'o'], [T + .6, {}], [T + 1.0, 'base']]);
      if (t > T * .7 && t < T) p.dx += shake(4);
    } else if (k === 'dblink') { // 闇渡り: 闇に溶けて消え、ハンターの後ろに現れて斬り払う
      const T = .6 * w;
      kf(p, t, [[T, { torso: .3, dy: 26, sArm: 1.2, cape: .6 }, 'i'], [T + .2, { fade: 1 }, 'o'], [T + .7, { fade: 1, aArm: 2.3, sword: 1.0 }], [T + .85, { fade: 0 }, 'o'],
        [T + .95, { aArm: .4, aElb: 0, sword: .2, torso: .5, dx: -30, dy: 20, glow: 1 }, 'o'], [T + 1.35, {}], [T + 1.7, 'base']]);
    } else if (k === 'dpierce') { // 貫き: 剣を引き絞って低く沈み、地をすべるように長く突き進む
      const T = .8 * w;
      kf(p, t, [[T, { aArm: -.3, aElb: 1.5, sword: .9, torso: .4, dx: 26, dy: 34, fLeg: .5, bLeg: -.5, sArm: 1.2, cape: .3 }, 'i'],
        [T + .1, { aArm: 1.5, aElb: 0, sword: .1, torso: .55, dx: -40, dy: 26, fLeg: .8, bLeg: -.6, cape: .9, glow: 1 }, 'o'], [T + .7, {}], [T + 1.05, 'base']]);
    } else if (k === 'dstomp') { // 闇の踏み鳴らし: 剣を地面に突き立て、片足で大地を踏みならす(足元に紅い割れ目)
      const T = .7 * w;
      kf(p, t, [[T, { fLeg: 1.3, bLeg: -.1, dy: -10, torso: -.2, head: -.2, aArm: -.1, aElb: .2, sword: -1.1, sArm: 1.1 }, 'i'], [T + .08, { fLeg: .35, dy: 32, torso: .3, head: .2, sword: -1.2 }, 'o'], [T + .5, {}], [T + .8, 'base']]);
    } else if (k === 'roar') { // 闇の咆哮: 剣を横に払い、胸を張って叫ぶ
      kf(p, t, [[.7, { torso: .3, head: .35, dy: 24 }], [.84, { torso: -.25, head: -.55, aArm: 1.6, sword: .6, sArm: 1.4, sElb: .1, dy: 4, cape: .8, glow: 1 }, 'o'], [1.8, {}], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(5);
    } else if (k === 'dmoon') { // 必殺 血月落とし: 天高く跳び、紅い月のような一撃を地面へ叩きこむ。少しして紅い柱の輪
      const T = 1.3, J = 1.1;
      kf(p, t, [[T * .8, { dy: 54, torso: .45, aArm: 2.6, aElb: .6, sword: 1.1, fLeg: .6, bLeg: -.4, glow: 1 }], [T, { dy: 58 }, 'i'],
        [T + .2, { dy: -10, torso: -.2, aArm: 2.9, fLeg: .7, bLeg: .3, cape: .8 }, 'o'], [T + J - .05, { aArm: 3.0 }],
        [T + J, { aArm: .3, aElb: 0, sword: -.1, torso: .75, head: .35, dy: 60, dx: -20, fLeg: .7, bLeg: -.5, cape: -.3 }, 'o'], [T + J + 1.2, {}], [T + J + 1.7, 'base']]);
      p.glow = t < T + J + .5 ? 1 : p.glow;
    } else if (k === 'dslay') { // 必殺 千刃の嵐: 消えては現れ、ハンターを6方向から斬り抜ける
      const T = 1.2;
      if (t < T) { kf(p, t, [[1.0, { torso: .4, dy: 30, aArm: -.5, aElb: .8, sword: .8, cape: .7, glow: 1 }], [T, { fade: .8 }, 'i']]); p.dx += shake(4 * cl(t, 0, 1)); }
      else if (t < T + 6 * .55) { const u = ((t - T) % .55) / .55; Object.assign(p, { aArm: u < .7 ? -.4 : 2.0, aElb: .2, sword: u < .7 ? .9 : .3, torso: .5, dy: 22, dx: -20, cape: .9, glow: 1, fade: u < .25 ? 1 - u / .25 : u > .8 ? (u - .8) / .2 : 0 }); }
      else kf(p, t - T - 6 * .55, [[.5, 'base']]);
    }
    else if (NXP[k]) NXP[k](p, t, w);
  }
  return p;
}

function angles(p) {
  const c = cl(p.dy / 50, 0, 1) * .8;
  const leg = a => { const u = a + c * .8, s = -2 * c * .8 - Math.max(0, a) * .25; return [u, s, -(u + s)]; };
  const [fT, fS, fF] = leg(p.fLeg + p.torso), [bT, bS, bF] = leg(p.bLeg + p.torso);
  return { body: -p.torso, head: -p.head * .8, cape1: -p.cape * .4, cape2: -p.cape * .5, aU: p.aArm, aF: p.aElb, sword: p.sword - .25, sU: p.sArm - .3, sF: p.sElb - .3,
    fLT: fT, fLS: fS, fLF: fF, bLT: bT, bLS: bS, bLF: bF };
}
export function drawDknight(x, y, m, now) {
  const p = dknightPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,' + (.32 * (1 - p.fade * .7)) + ')'; ell(x, y, 110, 26);
  if (enr && !dead) { ctx.fillStyle = 'rgba(230,30,50,' + (.15 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 140, 32); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flip, 1); ctx.translate(p.dx, p.dy);
  if (p.rot) ctx.rotate(p.rot);
  ctx.globalAlpha = 1 - p.fade * .95;
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  if (p.fade < .97) drawRig(R, angles(p), SC, B);
  ctx.restore();
  if (p.fade > .05) for (let i = 0; i < 3; i++) spr('db_smoke', x + (Math.random() - .5) * 80, y - 60 - Math.random() * 120, 90, { a: p.fade * .5, add: 0, tint: '#5a0a1a' }); // 闇の煙
  const top = y - 310;
  if (m.mode === 'stun') spr('st_stun', x, top + 20, 110, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 50 : -50), top + 120 - z * 50, 50 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 160, top + 110 + Math.random() * 120, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 100 - t * 70, 36 + t * 10, { a: 1 - t * t }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 50 : -50), y - 320, 50 * pu); }
}

export const DKNIGHT_PARTS = {
  head: { label: '兜', mult: 1.4, pr: 4 },
  sword: { label: '大剣', mult: .6, pr: 3 },
  cape: { label: 'マント', mult: 1.1, pr: 2 },
  body: { label: '鎧', mult: .9, pr: 1 },
};
export function dknightHitParts(m) {
  if (m.atk && m.atk.fade) return []; // 闇に消えている間は当たらない
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 52, 'body'), pt(25, 0, 28, 'head'), pt(-70, 25, 38, 'cape'), pt(80, -30, 34, 'sword')];
}
