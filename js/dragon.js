// 紅蓮竜の描画と動き。全身の元絵1枚を関節ごとに切り分けた部品(assets/dragon3、tools/cuts/dragon.json)を js/rig.js で描く。
// 作り方は docs/monster_motion.md(ゴーレムが手本)と docs/monster_cut.md。ポーズの項目(角度の向き):
//   torso + で前かがみ(頭が下がる)、neck + で首を前・下へ振る(3節と頭に分けて曲げる)、wingN/wingF + で翼を上へ広げる、
//   tail + でしっぽを上げる(4節。先ほど遅れて揺れる)、flN/flF/hlN/hlF(前脚・後脚、N=手前 F=奥)+ で脚を前へ、
//   rear + で後脚を軸に前を持ち上げる(立ち上がる)、jaw + で口を開ける。dx + は後ろ、dy + は下。
import { ctx, ell, cl, spr, TAU } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig, rigPoint } from './rig.js';
import RIG from '../assets/dragon3/rig.js';

const R = prepRig(RIG, 'assets/dragon3');
const SC = .62; // 部品の絵 1px あたりのゲームの大きさ(DS をかける前)
export const DS = .74; // 狩り場での全体の大きさ(ハンターとのつり合い)
const HIP = [(680 * R.scale - R.center) * SC, 0]; // 立ち上がるときの軸(後脚の足元)

// ふだんの構え: 首を少し下げて前を見据え、翼を半分広げ、しっぽを上げる
const STANCE = { dx: 0, dy: 0, torso: .05, neck: .12, wingN: .1, wingF: .05, tail: .1, flN: .08, flF: -.12, hlN: .05, hlF: -.15, rear: 0, jaw: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

// ---- 追加の技のポーズ(2.08)。_jaw を入れると口の開きを上書き ----
const DXP = {
  dtspin: (p, t, w) => { const T = .7 * w; kf(p, t, [[T * .8, { torso: .25, neck: .35, tail: 1.05, wingN: .45, wingF: .4, dy: 12, hlN: -.2 }], [T, { tail: 1.15 }, 'i'], [T + .35, { tail: .2, torso: .05, neck: .2, dy: 6 }], [T + .8, 'base']]);
    if (t > T && t < T + .35) { const u = (t - T) / .35, c = Math.cos(u * TAU); p.flipX = (c < 0 ? -1 : 1) * Math.max(.35, Math.abs(c)); p.tail = 1.1 - .6 * u; } },
  dglide: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { torso: .3, neck: .4, wingN: 1.3, wingF: 1.2, flN: .4, hlN: .5, dy: 20 }], [T, { dy: 22 }, 'i'],
      [T + .12, { torso: -.05, neck: .15, wingN: .35, wingF: .3, flN: -.7, flF: -.6, hlN: -.9, hlF: -.8, tail: .05, dy: 0 }, 'o'], [T + .7, { wingN: .3 }], [T + .85, { torso: .25, neck: .4, flN: .3, wingN: .6, dy: 12 }, 'o'], [T + .9 + .2, 'base']]);
    if (t > T + .12 && t < T + .7) p.wingN += Math.sin(t * 30) * .08; },
  dlava: (p, t, w) => { const T = .7 * w; kf(p, t, [[T * .85, { neck: -.8, torso: -.25, wingN: .55, wingF: .5, dx: 12 }], [T, { neck: -.9 }, 'i'], [T + .12, { neck: .45, torso: .12, dx: -14 }, 'o'], [T + .8, 'base']]); p._jaw = t > T * .6 && t < T + .4 ? (t < T ? .5 : 1) : null; },
  dhorn: (p, t, w) => { const T = .6 * w; kf(p, t, [[T * .85, { neck: .85, torso: .3, flN: .35, hlN: .4, dy: 14, dx: 12 }], [T, { neck: .95 }, 'i'], [T + .1, { neck: -.7, torso: -.25, rear: .25, dx: -30, flN: -.2, dy: 0 }, 'o'], [T + .4, { neck: -.6 }], [T + .75, 'base']]); },
  dfwall: (p, t, w) => { const T = .9 * w; kf(p, t, [[T * .8, { rear: .35, neck: -.85, torso: -.3, wingN: .9, wingF: .8, tail: .4 }], [T, { neck: -.95 }, 'i'], [T + .15, { rear: 0, neck: .95, torso: .3, dy: 10, dx: -10 }, 'o'], [T + .55, { neck: .9 }], [T + .9, 'base']]);
    p._jaw = t > T * .6 && t < T + .6 ? .95 : null; },
  dclaw2: (p, t, w) => { const T = .55 * w; kf(p, t, [[T * .85, { rear: .3, flN: 1.0, neck: -.3, wingN: .6, wingF: .5 }], [T, { flN: 1.1 }, 'i'], [T + .1, { rear: .05, flN: -.2, flF: .9, torso: .15, dx: -16 }, 'o'],
      [T + .35, { flF: 1.1, rear: .2 }, 'i'], [T + .45, { flF: -.25, flN: .2, torso: .2, dx: -20 }, 'o'], [T + 1.0, 'base']]); },
  dtslam: (p, t, w) => { const T = .75 * w; kf(p, t, [[T * .85, { tail: 1.4, torso: .35, neck: .5, hlN: -.3, dy: 10 }], [T, { tail: 1.5 }, 'i'], [T + .1, { tail: -.9, torso: -.15, neck: .1, hlN: .3, dx: 14 }, 'o'], [T + .5, { tail: -.8 }], [T + .9, 'base']]); },
  dmeteor: (p, t, w) => { const T = 1.0 * w; kf(p, t, [[T * .6, { rear: .4, neck: -.85, wingN: 1.3, wingF: 1.2, tail: .5 }], [T, { neck: -1.0 }, 'i'], [T + .2, { neck: -.6, rear: .3 }, 'o'], [T + .9, { rear: .2 }], [T + 1.6, 'base']]);
    if (t < T + .9) { const fl = Math.sin(t * 13); p.wingN = .2 + fl * .9; p.wingF = .15 + fl * .8; } p._jaw = t > T * .7 && t < T + .5 ? 1 : null; },
  dsweepb: (p, t, w) => { const T = 1.0 * w; kf(p, t, [[T * .8, { neck: -.8, torso: -.3, rear: .2, wingN: .8, wingF: .7, dx: 12 }], [T, { neck: -.9 }, 'i'], [T + .15, { neck: .35, torso: .1, rear: 0, dx: -10 }, 'o'], [T + 1.2, { neck: .4 }], [T + 1.5, 'base']]);
    if (t > T && t < T + 1.2) { p.dx += shake(3); p.neck += Math.sin((t - T) / 1.2 * Math.PI) * .15; } p._jaw = t > T * .7 && t < T + 1.25 ? 1 : null; },
  dchain: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { neck: -.7, torso: -.2, wingN: .6, wingF: .55, rear: .2 }], [T, { neck: -.8 }, 'i'], [T + .12, { neck: 1.0, torso: .35, rear: 0, dy: 12, dx: -12, flN: .3 }, 'o'], [T + .9, { neck: .95 }], [T + 1.3, 'base']]);
    p._jaw = t > T * .6 && t < T + .9 ? .9 : null; },
  ddive: (p, t, w) => { const T = 1.4 * w; kf(p, t, [[.25, { torso: .3, neck: .4, wingN: 1.2, wingF: 1.1, flN: .6, hlN: .6, dy: 20 }], [.45, { torso: -.2, neck: -.3, flN: -.4, hlN: -.6, flF: -.4, hlF: -.6, dy: 0 }, 'o'], [T, { torso: .1, neck: .2 }],
      [T + .1, { torso: .5, neck: .7, wingN: -.3, wingF: -.35, flN: 1.0, flF: .9 }, 'o'], [T + .3, { torso: .4, neck: .8, flN: .2, flF: .1, dy: 16 }, 'o'], [T + .8, {}], [T + 1.3, 'base']]);
    if (t > .45 && t < T) { const fl = Math.sin(t * 14); p.wingN = .3 + fl * .9; p.wingF = .25 + fl * .8; } },
  dxblade: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { wingN: 1.45, wingF: 1.35, rear: .3, neck: -.4, tail: .4 }], [T, { wingN: 1.55 }, 'i'], [T + .1, { wingN: -.6, wingF: 1.3, rear: .15, dx: -10 }, 'o'],
      [T + .2, { wingF: -.6, rear: .05, neck: .2, dx: -16 }, 'o'], [T + .5, {}], [T + .9, 'base']]); },
  dflip: (p, t, w) => { const T = .6 * w; kf(p, t, [[T, { torso: .3, neck: .4, tail: .6, flN: .4, hlN: .5, dy: 18 }, 'i'], [T + .45, { torso: 0, neck: .2, tail: -.3, dy: 0 }], [T + .6, { dy: 14, torso: .2 }, 'o'], [T + .9, 'base']]);
    if (t > T && t < T + .45) { const u = (t - T) / .45; p.rot = -u * TAU; p.spin = 1; p.dy -= Math.sin(u * Math.PI) * 60; p.tail = .4 + Math.sin(u * Math.PI) * .9; } },
  dgeyser: (p, t, w) => { const T = 1.0 * w; kf(p, t, [[T * .75, { rear: .48, neck: -.4, wingN: 1.0, wingF: .9, flN: 1.0, flF: .8, tail: -.2, dx: 6 }], [T, { rear: .52, flN: 1.1 }, 'i'],
      [T + .1, { rear: -.06, neck: .5, wingN: .2, wingF: .15, flN: .15, flF: -.05, torso: .2, dy: 12, dx: -20 }, 'o'], [T + 1.5, { dy: 10 }], [T + 1.9, 'base']]); if (t > T + .1 && t < T + 1.6) p.dx += shake(2); },
  dcage: (p, t) => { kf(p, t, [[.5, { rear: .3, neck: -.8, wingN: 1.25, wingF: 1.15, tail: .5 }], [1.2, { rear: .45, neck: -.95 }], [5.0, { rear: .4, neck: -.85 }], [5.3, 'base']]); if (t > .5 && t < 5) p.dx += shake(3); p._jaw = t > .4 && t < 1.8 ? 1 : null; },
  dsun: (p, t) => { kf(p, t, [[.8, { rear: .4, neck: -.9, wingN: 1.4, wingF: 1.3, tail: .5, torso: -.2 }], [2.9, { rear: .45, neck: -1.0 }], [3.05, { rear: 0, neck: .8, torso: .35, wingN: -.3, wingF: -.35, dy: 14 }, 'o'], [3.9, { neck: .7 }], [4.6, 'base']]);
    if (t < 2.9) { p.dx += shake(5 * t / 2.9); p.wingN += Math.sin(t * 10) * .12; } p._jaw = t > .5 && t < 2.95 ? .9 : null; },
};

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
  if (m.mode === 'sleep') sleepPose(p, m, { torso: .1, neck: .9, wingN: -.25, wingF: -.3, tail: -.2, flN: .5, flF: .4, hlN: .5, hlF: .4, dy: 34 + Math.sin(now / 700) * 2 });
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
      kf(p, t, [[.7, { neck: .5, torso: .2, wingN: -.2, wingF: -.25, dy: 10 }],
        [.84, { neck: -.85, torso: -.3, rear: .25, wingN: 1.1, wingF: 1, tail: .5 }, 'o'], [1.8, { neck: -.8 }], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(6);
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
    else if (DXP[A.k]) DXP[A.k](p, t, w);
  }
  // 口: 噛みつき・咆哮・ブレス・火球で開ける
  p.jaw = .08 + br * .04;
  if (m.mode === 'stun') p.jaw = .5; if (m.mode === 'dead') p.jaw = .6; if (m.mode === 'sleep') p.jaw = 0; if (m.mode === 'flinch') p.jaw = .7;
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'roar' && t > .72) p.jaw = t < 1.8 ? 1 : cl((2.1 - t) / .3, 0, 1);
    else if (k === 'breath') { const T = .9 * w; if (t > T * .7 && t < T + 1.5) p.jaw = .95; }
    else if (k === 'dfball') { const T = .6 * w; if (t > T * .6 && t < T + 1.05) { const u = ((t - T) % .35) / .35; p.jaw = t < T ? .5 : u < .3 ? 1 : .5; } }
    else if (k === 'dbite3') { const T = .45 * w; if (t < T) p.jaw = .9 * t / T; else if (t < T + .96) { const u = ((t - T) % .32); p.jaw = u < .08 ? .1 : Math.min(1, (u - .08) / .12); } }
    else if (k === 'dnova' && t > 2 && t < 2.9) p.jaw = 1;
    else if (k === 'dpounce') { const T = .7 * w; if (t > T && t < T + .55) p.jaw = .9; }
  }
  if (p._jaw != null) p.jaw = p._jaw;
  return p;
}

// ポーズ → 部品ごとの角度(+ で絵の上で時計回り)。首・しっぽは節ごとに分けて曲げ、しっぽの先は少し遅れて揺れる
function angles(p, now) {
  const n = -p.neck, t = -p.tail, wv = Math.sin(now / 520) * .05;
  const c = cl(p.dy / 36, 0, 1) * .95; // 体が下がったら(着地・眠り)ひざを曲げて、足を地面に残す
  const leg = (a, back) => { const u = a + (back ? -c : c), m = (back ? a * .35 : -a * .3) + (back ? 2 * c : -2 * c); return [u, m, -(u + m) * .85]; }; // 足先はなるべく地面と平行に
  const [fNu, fNm, fNf] = leg(p.flN - p.rear * .2 + p.torso), [fFu, fFm, fFf] = leg(p.flF + p.rear * .3 + p.torso);
  const [hNu, hNm, hNf] = leg(p.hlN - p.rear + p.torso, 1), [hFu, hFm, hFf] = leg(p.hlF - p.rear + p.torso, 1);
  return {
    body: -p.torso, neck1: n * .3, neck2: n * .3, neck3: n * .22, head: n * .12, jaw: -p.jaw * .55,
    wingN: -p.wingN * .55, wingN_o: -p.wingN * .3, wingF: -p.wingF * .5,
    tail1: t * .4, tail2: t * .25 + wv, tail3: t * .2 + wv * 1.4, tail4: t * .15 + wv * 1.8,
    flN_u: fNu, flN_m: fNm, flN_f: fNf, flF_u: fFu, flF_m: fFm, flF_f: fFf,
    hlN_u: hNu, hlN_m: hNm, hlN_f: hNf, hlF_u: hFu, hlF_m: hFm, hlF_f: hFf,
  };
}
// 口の位置(炎を吐く場所)。左向きの絵での位置(足元が原点)
export function dragonMouth(m, now) {
  const p = dragonPose(m, now), q = rigPoint(R, angles(p, now), 'head', 95 * R.scale, 335 * R.scale);
  let x = q.x * SC - HIP[0], y = q.y * SC; const c = Math.cos(p.rear), s = Math.sin(p.rear);
  [x, y] = [x * c - y * s + HIP[0], x * s + y * c];
  return { x: (x + p.dx) * DS, y: (y + p.dy) * DS };
}

export function drawDragon(x, y, m, now) {
  const p = dragonPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 150 * DS, 34 * DS);
  if (enr && !dead) { ctx.fillStyle = 'rgba(255,60,20,' + (.14 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 190 * DS, 44 * DS); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flipX * DS, DS); ctx.translate(p.dx, p.dy);
  if (p.rot) { if (p.spin) ctx.translate(0, -130); ctx.rotate(p.rot); if (p.spin) ctx.translate(0, 130); } // 宙返りは体の真ん中で回る
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  ctx.translate(HIP[0], HIP[1]); ctx.rotate(p.rear); ctx.translate(-HIP[0], -HIP[1]); // 後脚を軸に前を持ち上げる(立ち上がり)
  drawRig(R, angles(p, now), SC, B);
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
