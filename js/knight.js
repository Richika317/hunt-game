// 堕ちた騎士の描画と動き。全身の元絵1枚を関節ごとに切り分けた部品(assets/knight、tools/cuts/knight.json)を js/rig.js で描く。
// 作り方は docs/monster_motion.md と docs/monster_cut.md。ポーズの項目(絵は左向き):
//   torso + で前かがみ、head + でうつむく、aArm/aElb(剣の腕)+ で前へ振り上げる、sword + で剣先を上へ起こす、
//   sArm/sElb(盾の腕。絵では後ろへ下げている)+ で前へ、shield + で盾を起こす、fLeg/bLeg + で脚を前へ、cape + でマントが持ち上がる。
//   dx + は後ろ、dy + は下(体が下がるとひざを曲げる)。glow 0〜1 で剣に黒い力がたまる。
import { ctx, ell, cl, spr, TAU } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig, rigPoint } from './rig.js';
import RIG from '../assets/knight/rig.js';

const R = prepRig(RIG, 'assets/knight');
const SC = .27; // 部品の絵 1px あたりのゲームの大きさ(背はハンターの2.5倍くらい)

// ふだんの構え: 腰を落として前かがみ、剣先を前へ向け、盾を体の前へ寄せる
const STANCE = { dx: 0, dy: 14, torso: .12, head: .05, aArm: .45, aElb: .35, sword: .55, sArm: .55, sElb: .2, shield: 0, fLeg: .22, bLeg: -.15, cape: 0, glow: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

// ---- 追加の技のポーズ(2.11) ----
const KXP = {
  kupper: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .6, { aArm: -.6, aElb: .2, sword: -.9, torso: .5, head: .25, dy: 32, dx: 10, fLeg: .5, bLeg: -.4 }], [T, { aArm: -.7, dy: 36 }, 'i'],
      [T + .1, { aArm: 2.7, aElb: 0, sword: .4, torso: -.3, head: -.3, dy: 6, dx: -26 }, 'o'], [T + .5, { aArm: 2.6 }], [T + .9, 'base']]); if (t > T * .6 && t < T) p.dx += shake(4); },
  kscharge: (p, t, w) => { const T = .8 * w; if (t < T) kf(p, t, [[T, { sArm: 1.5, sElb: .2, shield: .3, torso: .5, head: .3, aArm: .2, sword: -.3, dy: 22, fLeg: .5, bLeg: -.45 }, 'i']]);
    else if (t < T + .35) { const s = Math.sin((t - T) * 26); Object.assign(p, { sArm: 1.5, sElb: .2, shield: .3, torso: .6, head: .3, aArm: .2, sword: -.3, dy: 18 - Math.abs(s) * 6, fLeg: .2 + s * .6, bLeg: -.1 - s * .6, cape: .6 }); }
    else kf(p, t - T - .35, [[0, { sArm: 1.5, torso: .6, dy: 20 }], [.5, 'base']]); },
  kspin: (p, t, w) => { const T = .75 * w; if (t < T) kf(p, t, [[T, { aArm: -1.2, aElb: .2, sword: 1.0, torso: -.1, dx: 14, cape: .3, dy: 20 }, 'i']]);
    else if (t < T + .35) { const u = (t - T) / .35, c = Math.cos(u * TAU); p.flip = (c < 0 ? -1 : 1) * Math.max(.35, Math.abs(c)); Object.assign(p, { aArm: 1.3, aElb: 0, sword: .2, torso: .1, cape: .7, dy: 18 }); }
    else kf(p, t - T - .35, [[0, { aArm: 1.3, sword: .2, dy: 18 }], [.45, 'base']]); },
  kcrawl: (p, t, w) => { const T = .9 * w; kf(p, t, [[T * .6, { aArm: 2.5, aElb: .5, sword: 1.0, torso: -.25, dx: 18, fLeg: .4 }], [T, { aArm: 2.6 }, 'i'], [T + .1, { aArm: .1, aElb: 0, sword: .2, torso: .75, head: .3, dy: 36, dx: -30, fLeg: .6, bLeg: -.4 }, 'o'], [T + .7, {}], [T + 1.1, 'base']]); },
  kstab: (p, t, w) => { const T = .9 * w; kf(p, t, [[T * .7, { aArm: 2.7, aElb: 1.0, sword: -1.6, torso: -.2, dy: 4, sArm: 1.2 }], [T, { aArm: 2.8 }, 'i'], [T + .12, { aArm: .35, aElb: .6, sword: -1.1, torso: .7, head: .3, dy: 50, fLeg: .6, bLeg: -.45 }, 'o'], [T + .8, {}], [T + 1.1, 'base']]); p.glow = t < T + .3 ? cl(t / T, 0, 1) : 0; },
  kstep2: (p, t, w) => { const T = .6 * w; kf(p, t, [[T * .8, { aArm: 2.5, aElb: .6, sword: 1.1, torso: -.2, dx: 18 }], [T, { aArm: 2.6 }, 'i'], [T + .08, { aArm: .75, aElb: .05, sword: .3, torso: .5, dx: -30, dy: 28 }, 'o'],
      [T + .4, { aArm: -1.2, aElb: .3, sword: 1.0, torso: -.1, dx: 10, dy: 18 }, 'i'], [T + .53, { aArm: 2.0, aElb: 0, sword: .5, torso: .45, dx: -30, dy: 26 }, 'o'], [T + 1.0, 'base']]); },
  kcross: (p, t, w) => { const T = .85 * w; kf(p, t, [[T * .7, { aArm: 2.7, aElb: .4, sword: .9, torso: -.3, dx: 16 }], [T, { aArm: 2.8 }, 'i'], [T + .1, { aArm: .2, aElb: 0, sword: .1, torso: .7, dy: 34, dx: -26 }, 'o'],
      [T + .2, { aArm: -1.2, aElb: .2, sword: 1.0, torso: .2, dy: 24 }, 'o'], [T + .32, { aArm: 1.6, sword: .3, torso: .35 }, 'o'], [T + 1.0, 'base']]); },
  kshock: (p, t, w) => { const T = .9 * w; kf(p, t, [[T * .7, { sArm: 2.3, sElb: .3, shield: .6, torso: -.2, dy: 6 }], [T, { sArm: 2.4 }, 'i'], [T + .08, { sArm: 1.1, sElb: .1, shield: .2, torso: .55, dy: 34, fLeg: .55, bLeg: -.45 }, 'o'], [T + .5, { dy: 30 }], [T + .58, { dy: 38, torso: .6 }, 'o'], [T + 1.1, 'base']]); },
  korbs: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { aArm: 1.6, aElb: .1, sword: .1, torso: -.1, head: -.1 }], [T + 1.0, { aArm: 1.55 }], [T + 1.4, 'base']]); p.glow = t < T + .9 ? cl(t / T, 0, 1) : 0; },
  kjump2: (p, t, w) => { const T = .7 * w, u = t - T; if (u < 0) { kf(p, t, [[T, { dy: 56, torso: .45, aArm: 2.4, aElb: .6, sword: 1.2, fLeg: .55, bLeg: -.4 }]]); return; } if (u > 1.6) { kf(p, u - 1.6, [[0, { dy: 50, torso: .7 }], [.3, 'base']]); return; }
    const v = u < .8 ? u : u - .8; if (v < .45) Object.assign(p, { dy: -10, torso: -.1, aArm: .6, aElb: 1.0, sword: -1.8, fLeg: .5, bLeg: .3, cape: .7 }); else Object.assign(p, { aArm: .3, aElb: .6, sword: -1.1, torso: .75, head: .35, dy: 56, dx: -10, fLeg: .7, bLeg: -.5, cape: -.3 }); },
  kfive: (p, t, w) => { const T = .55 * w, u = t - T; if (u < 0) { kf(p, t, [[T, { aArm: 2.4, aElb: .6, sword: 1.0, torso: -.2, dx: 14 }]]); return; } if (u > 1.75) { kf(p, u - 1.75, [[0, { torso: .4, dy: 26 }], [.25, 'base']]); return; }
    const i = Math.floor(u / .35), v = u % .35, q = cl(v < .07 ? v / .07 : v < .2 ? 1 : 1 - (v - .2) / .15, 0, 1); Object.assign(p, i % 2 ? { aArm: -1.2 + 2.6 * q, aElb: .2, sword: 1.0 - .7 * q, torso: .1 + .3 * q, dy: 18 + 10 * q, dx: 10 - 30 * q } : { aArm: 2.5 - 1.9 * q, aElb: .5 - .45 * q, sword: 1.0 - .7 * q, torso: -.2 + .6 * q, dy: 14 + 14 * q, dx: 14 - 34 * q }); },
  kexec: (p, t, w) => { const T = 1.5 * w; kf(p, t, [[T * .6, { aArm: 2.9, aElb: .1, sword: .9, sArm: 2.6, sElb: .2, torso: -.3, head: -.4, dy: 4, dx: 10 }], [T, { aArm: 3.0, sArm: 2.7 }, 'i'],
      [T + .1, { aArm: .4, aElb: 0, sword: .2, sArm: .5, torso: .85, head: .35, dy: 44, dx: -36, fLeg: .65, bLeg: -.5 }, 'o'], [T + .8, {}], [T + 1.2, 'base']]); p.glow = t < T + .2 ? cl(t / T, 0, 1) : cl(1 - (t - T - .2) / .6, 0, 1); if (t > T * .6 && t < T) p.dx += shake(5); },
  kgrave: (p, t) => { kf(p, t, [[1.0, { aArm: 2.9, aElb: .1, sword: .9, torso: -.25, head: -.5, dy: 6, cape: .4 }], [2.9, { aArm: 2.95 }], [3.1, { aArm: .4, sword: .2, torso: .7, dy: 40, dx: -24 }, 'o'], [3.4, 'base']]); p.glow = t < 3.1 ? cl(t, 0, 1) : 0; if (t > 1 && t < 2.9) p.dx += shake(3); },
  kabyss: (p, t) => { kf(p, t, [[.4, { aArm: 2.7, aElb: .8, sword: -1.6, torso: -.15, dy: 6 }], [.6, { aArm: .35, aElb: .6, sword: -1.1, torso: .7, head: .3, dy: 52, fLeg: .6, bLeg: -.45 }, 'o'], [4.5, {}], [4.9, 'base']]); p.glow = t > .4 && t < 4.6 ? 1 : 0; if (t > .6 && t < 4.6) p.dx += shake(2); },
};

export function knightPose(m, now) {
  const p = { ...STANCE, flip: 1 }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 700);
  p.dy += br * 2; p.torso += br * .012; p.cape += Math.sin(now / 800) * .08; p.sword += br * .03;
  if (m.moving) { // 重い足取りで歩く: 脚を交互に出し、体を上下に揺らす
    const s = Math.sin(m.legT * .5), c = Math.cos(m.legT * .5);
    p.fLeg = .15 + s * .4; p.bLeg = -.1 - s * .4; p.dy = 10 - Math.abs(c) * 6; p.aArm = .45 - s * .15; p.sArm = .55 + s * .15; p.cape = .15 + Math.abs(s) * .1;
  }
  if (m.mode === 'flinch') Object.assign(p, { torso: -.3, head: -.35, aArm: -.3, sword: .2, sArm: .1, dx: 22, fLeg: -.1, bLeg: .25, cape: .3 });
  if (m.mode === 'stun') { p.head = .4 + Math.sin(now / 150) * .25; p.torso = .3; p.aArm = .05; p.sword = -.2; p.sArm = .1; p.dy = 24; }
  if (m.mode === 'para') { Object.assign(p, { head: .2, aArm: .6, sArm: .9 }); p.dx = shake(4); }
  if (m.mode === 'sleep') sleepPose(p, m, { torso: .45, head: .55, aArm: 0, aElb: 0, sword: -.5, sArm: .2, sElb: 0, dy: 60 + Math.sin(now / 700) * 2, fLeg: .6, bLeg: -.4 });
  if (m.mode === 'dead') { Object.assign(p, { head: .5, aArm: -.2, sword: -.6, sArm: -.1 }); p.rot = cl(m.deadT / 1.1, 0, 1) * 1.45; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'kslash') { // 横斬り: 剣を肩の後ろへ大きく引き、ためて、前を横一文字に払う
      const T = .95 * w;
      kf(p, t, [[T * .6, { aArm: 2.5, aElb: .6, sword: 1.1, torso: -.25, head: -.15, dx: 22, fLeg: .35, bLeg: -.3, sArm: 1.1, cape: .3 }], [T, { aArm: 2.65, torso: -.3 }, 'i'],
        [T + .1, { aArm: .75, aElb: .05, sword: .3, torso: .5, head: .15, dx: -34, dy: 28, sArm: .3, cape: -.2 }, 'o'], [T + .55, { aArm: .65 }], [T + .95, 'base']]);
      if (t > T * .6 && t < T) p.dx += shake(4);
    } else if (k === 'kthrust') { // 突き: 剣を引き絞って低く構え、全身で踏み込んで突く
      const T = .9 * w;
      kf(p, t, [[T * .65, { aArm: -.45, aElb: 1.4, sword: .42, torso: .25, dx: 26, dy: 30, bLeg: -.45, fLeg: .45, sArm: 1.2, cape: .2 }], [T, { aArm: -.55, aElb: 1.5, dx: 30 }, 'i'],
        [T + .1, { aArm: 1.1, aElb: 0, sword: .5, torso: .5, dx: -60, dy: 26, fLeg: .75, bLeg: -.55, sArm: .3, cape: .5 }, 'o'], [T + .55, {}], [T + .95, 'base']]);
      if (t > T * .65 && t < T) p.dx += shake(4);
    } else if (k === 'kbash') { // 盾打ち: 盾を前に突き出して肩から当たる(素早い)
      const T = .55 * w;
      kf(p, t, [[T, { sArm: 1.1, sElb: .6, shield: .2, torso: .3, dx: 18, dy: 22, aArm: -.2, fLeg: .2 }, 'i'],
        [T + .1, { sArm: 2.2, sElb: .1, torso: .45, dx: -44, dy: 20, fLeg: .6, bLeg: -.4 }, 'o'], [T + .45, {}], [T + .8, 'base']]);
    } else if (k === 'kcombo') { // 三連斬り: 右・左に斬り返し、3発目は頭上から振り下ろす
      const T = .6 * w;
      kf(p, t, [[T, { aArm: 2.4, aElb: .6, sword: 1.1, torso: -.2, dx: 16 }, 'i'],
        [T + .08, { aArm: .5, aElb: .05, sword: .2, torso: .4, dx: -18, dy: 24 }, 'o'], [T + .4, { aArm: .4 }],
        [T + .5, { aArm: 2.1, aElb: .2, sword: .9, torso: .1, dx: -30, dy: 12 }, 'o'], [T + .82, { aArm: 2.75, aElb: .9, sword: 1.0, torso: -.3, head: -.3, dx: -10, dy: 6 }, 'i'],
        [T + .92, { aArm: .45, aElb: 0, sword: .25, torso: .7, head: .25, dx: -40, dy: 34, fLeg: .6 }, 'o'], [T + 1.4, {}], [T + 1.8, 'base']]);
    } else if (k === 'kleap') { // 跳び斬り: 深く沈み、剣を振りかぶって跳び、落ちながら叩き斬る
      const T = .8 * w, J = .65;
      kf(p, t, [[T * .8, { dy: 50, torso: .4, aArm: 2.6, aElb: .8, sword: 1.1, sArm: 1, fLeg: .55, bLeg: -.4 }], [T, { dy: 54 }, 'i'],
        [T + .15, { dy: -6, torso: -.2, aArm: 2.8, fLeg: .7, bLeg: .3, cape: .6 }, 'o'], [T + J - .06, { aArm: 2.7 }],
        [T + J, { aArm: .45, aElb: 0, sword: .25, torso: .7, head: .3, dy: 40, dx: -24, cape: -.3 }, 'o'], [T + J + .45, {}], [T + J + .8, 'base']]);
    } else if (k === 'kguard') { // 盾構え: 盾を前に掲げて受け、最後に横へ強く斬り返す
      const T = 1.3;
      kf(p, t, [[.25, { sArm: 1.8, sElb: .5, shield: .25, torso: .15, dy: 26, aArm: -.4, aElb: .9, sword: .9, dx: 10 }], [T, { sArm: 1.9 }, 'i'],
        [T + .1, { aArm: 1.6, aElb: .1, sword: .1, torso: .45, dx: -30, dy: 24, sArm: .4 }, 'o'], [T + .5, {}], [T + .9, 'base']]);
      if (t > .25 && t < T) p.dx += shake(2);
    } else if (k === 'roar') { // 鬨の声: 剣を天へ突き上げる
      kf(p, t, [[.7, { torso: .3, head: .35, aArm: .2, dy: 26 }], [.84, { torso: -.2, head: -.5, aArm: 2.9, aElb: .1, sword: .4, sArm: .9, dy: 6, cape: .5 }, 'o'], [1.8, {}], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(5);
    } else if (k === 'kdark') { // 必殺 堕剣・黒月: 剣に黒い力をため、前へ3回、斬撃の波を飛ばす
      const T = 1.8;
      if (t < T) { kf(p, t, [[1.2, { aArm: 2.85, aElb: .2, sword: .6, sArm: 1.2, torso: -.25, head: -.4, dy: 8, cape: .5 }], [T, { aArm: 2.9 }, 'i']]); p.glow = cl(t / T, 0, 1); p.dx += shake(5 * p.glow); }
      else { const i = Math.min(2, Math.floor((t - T) / .55)), u = t - T - i * .55, q = cl(u < .1 ? u / .1 : u < .35 ? 1 : 1 - (u - .35) / .2, 0, 1);
        Object.assign(p, { aArm: 2.85 - 2.6 * q, aElb: .2, sword: .6 + .6 * q, torso: -.2 + .8 * q, dy: 8 + 26 * q, dx: -30 * q, glow: 1 - i * .2 });
        if (t > T + 1.65) kf(p, t - T - 1.65, [[.5, 'base']]); }
    } else if (k === 'kfall') { // 必殺 堕天墜撃: 高く跳び、剣を下に向けて落ち、地面に突き立てる
      const T = 1.2, J = 1.0;
      kf(p, t, [[T * .8, { dy: 56, torso: .45, aArm: 2.4, aElb: .6, sword: 1.2, fLeg: .55, bLeg: -.4 }], [T, { dy: 60 }, 'i'],
        [T + .2, { dy: -10, torso: -.1, aArm: .6, aElb: 1.0, sword: -1.8, fLeg: .5, bLeg: .3, cape: .7 }, 'o'], [T + J - .05, {}],
        [T + J, { aArm: .3, aElb: .6, sword: -1.1, torso: .75, head: .35, dy: 60, dx: -10, fLeg: .7, bLeg: -.5, cape: -.3 }, 'o'], [T + J + 1.2, {}], [T + J + 1.7, 'base']]);
      p.glow = t < T + J ? cl(t / T, 0, 1) : cl(1 - (t - T - J) / 1.5, 0, 1);
    }
    else if (KXP[k]) KXP[k](p, t, w);
  }
  return p;
}

// ポーズ → 部品ごとの角度(+ で絵の上で時計回り)。胴が傾いても脚はまっすぐ立つように打ち消す。体が下がるとひざを曲げる
function angles(p) {
  const c = cl(p.dy / 50, 0, 1) * .8;
  const leg = a => { const u = a + c * .8, s = -2 * c * .8 - Math.max(0, a) * .25; return [u, s, -(u + s)]; };
  const [fT, fS, fF] = leg(p.fLeg + p.torso), [bT, bS, bF] = leg(p.bLeg + p.torso);
  return { body: -p.torso, head: -p.head * .8, cape1: -p.cape * .4, cape2: -p.cape * .5, aU: p.aArm, aF: p.aElb, sword: p.sword - .55, sU: p.sArm - .55, sF: p.sElb - .2, shield: p.shield,
    fLT: fT, fLS: fS, fLF: fF, bLT: bT, bLS: bS, bLF: bF };
}
// 剣先の位置(左向きの絵での位置、足元が原点)
export function knightSwordTip(m, now) {
  const p = knightPose(m, now), q = rigPoint(R, angles(p), 'sword', 20, 1000);
  return { x: q.x * SC + p.dx, y: q.y * SC + p.dy };
}

export function drawKnight(x, y, m, now) {
  const p = knightPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ell(x, y, 120, 28);
  if (enr && !dead) { ctx.fillStyle = 'rgba(200,30,40,' + (.14 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 150, 34); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flip, 1); ctx.translate(p.dx, p.dy);
  if (p.rot) ctx.rotate(p.rot);
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  drawRig(R, angles(p), SC, B);
  ctx.restore();
  if (p.glow > .05) { const an = angles(p), f = (m.face > 0 ? -1 : 1) * p.flip; for (const u of [.2, .5, .8]) { const q = rigPoint(R, an, 'sword', 470 - 430 * u, 520 + 460 * u); spr('db_glow', x + (q.x * SC + p.dx) * f, y + q.y * SC + p.dy, 100 * p.glow, { a: .8 * p.glow, add: 1 }); } } // 剣にたまる黒い力(刃にそって)
  const top = y - 300;
  if (m.mode === 'stun') spr('st_stun', x, top + 20, 110, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 50 : -50), top + 120 - z * 50, 50 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 160, top + 110 + Math.random() * 120, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 100 - t * 70, 36 + t * 10, { a: 1 - t * t }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 50 : -50), y - 310, 50 * pu); } // 激昂の印
}

// 当たり判定の部位(上から見た平面)
export const KNIGHT_PARTS = {
  head: { label: '兜', mult: 1.4, pr: 4 },
  shield: { label: '盾', mult: .6, pr: 3 },
  cape: { label: 'マント', mult: 1.1, pr: 2 },
  body: { label: '鎧', mult: .9, pr: 1 },
};
export function knightHitParts(m) {
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 56, 'body'), pt(30, 0, 30, 'head'), pt(-70, 30, 40, 'cape'), pt(40, -60, 40, 'shield')];
}
