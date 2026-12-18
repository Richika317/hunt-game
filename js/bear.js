// 氷の巨大熊の描画と動き。全身の元絵1枚(tools/cuts/bear_A.png、壊れた姿 bear_B.png: 背中の氷が折れ、しっぽが短い)を
// tools/cuts/bear.json で切った16部品(胴・頭・あご・しっぽ・脚は4本×もも/すね/足)を js/rig.js で描く。
// ポーズの項目(絵は左向き): rise 後ろ足で立ち上がる角度(後ろ足を中心に体ごと起こす) / pitch 前かがみ / head・jaw / tail
//   fN・fF・bN・bF 脚の振り(+ 前へ) / paw 前脚を頭の上へ振り上げる量 / dx + 後ろ・dy + 下 / low 腹ばい(0〜1)
import { ctx, ell, cl, spr } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig } from './rig.js';
import RIG from '../assets/bear/rig.js';

const R = prepRig(RIG, 'assets/bear');
const SC = .38, HIND = 185; // 後ろ足の位置(体の中心から後ろへ、元絵の縮小後の px)
// ふだんの構え: 頭を低く下げ、肩を盛り上げて、のしのしと重そうに構える
const STANCE = { dx: 0, dy: 6, rise: 0, pitch: .04, head: .12, jaw: .1, tail: 0, fN: .05, fF: -.05, bN: 0, bF: 0, paw: 0, low: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

// ---- 追加の技のポーズ(2.16)。flip で体を回す ----
const BXP = {
  broll: (p, t, w) => { const T = .8 * w; if (t < T) kf(p, t, [[T, { pitch: .5, head: .8, low: .4, fN: .6, bN: .5, dy: 16 }]]); else if (t < T + .6) { Object.assign(p, { pitch: .5, head: .9, low: .5, fN: .8, fF: .8, bN: .7, bF: .7, dy: 18 }); p.rot = -(t - T) * 14; } else kf(p, t - T - .6, [[0, { pitch: .5, low: .4, dy: 16 }], [.4, 'base']]); },
  bclap: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { rise: .55, head: -.3, paw: 1, jaw: .6 }], [T, { rise: .6 }, 'i'], [T + .08, { rise: .15, paw: .2, pitch: .3, head: .3, dy: 12, dx: -16 }, 'o'], [T + .5, {}], [T + .9, 'base']]); },
  bfan: (p, t, w) => { const T = .85 * w; kf(p, t, [[T * .8, { rise: .45, paw: .9, head: -.2 }], [T, { rise: .5 }, 'i'], [T + .1, { rise: -.05, paw: 0, pitch: .35, dy: 14 }, 'o'], [T + 1.0, 'base']]); },
  bswipe2: (p, t, w) => { const T = .65 * w; kf(p, t, [[T, { rise: .3, fN: 1.2, head: -.1 }, 'i'], [T + .1, { rise: .1, fN: -.4, fF: 1.0, pitch: .2, dx: -14 }, 'o'], [T + .35, { fF: 1.2 }, 'i'], [T + .48, { fF: -.4, fN: .2, dx: -18 }, 'o'], [T + 1.0, 'base']]); },
  bbelly: (p, t, w) => { const T = .9 * w; kf(p, t, [[T * .8, { rise: .7, head: -.4, paw: .8, jaw: .7 }], [T, { rise: .75 }, 'i'], [T + .12, { rise: -.15, low: 1, pitch: .2, head: .3, fN: 1.1, fF: 1.0, dy: 22, dx: -30 }, 'o'], [T + .8, { low: 1 }], [T + 1.2, 'base']]); },
  bfrostball: (p, t, w) => { const T = .75 * w; kf(p, t, [[T, { head: -.45, jaw: .4, pitch: -.15, dx: 10 }, 'i'], [T + .12, { head: .25, jaw: 1, pitch: .2, dx: -12 }, 'o'], [T + .6, {}], [T + 1.1, 'base']]); },
  bshake: (p, t, w) => { const T = .9 * w; kf(p, t, [[T, { pitch: .15, low: .2, dy: 10 }], [T + .4, {}], [T + 1.0, 'base']]); if (t < T + .2) { p.dx += shake(6); p.head += Math.sin(t * 40) * .1; } },
  bavalanche: (p, t, w) => { const T = 1.3 * w; kf(p, t, [[T * .6, { rise: .7, head: -.7, jaw: 1.1, paw: .7 }], [T, { rise: .75 }, 'i'], [T + .12, { rise: -.05, pitch: .35, head: .3, paw: 0, fN: .9, dy: 16 }, 'o'], [T + .7, {}], [T + 1.1, 'base']]); if (t > T * .3 && t < T) p.dx += shake(4); },
  bleap: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { low: .5, pitch: .3, dy: 20, bN: .5, bF: .5 }], [T, { dy: 24 }, 'i'], [T + .15, { rise: .4, paw: 1, fN: .9, fF: .8, bN: -.6, bF: -.6, dy: -6 }, 'o'], [T + .62, {}], [T + .7, { rise: -.1, paw: 0, pitch: .4, dy: 20, dx: -20 }, 'o'], [T + 1.3, 'base']]); },
  bzigzag: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { rise: .5, paw: .9 }], [T, { rise: .55 }, 'i'], [T + .1, { rise: 0, pitch: .4, paw: 0, dy: 16 }, 'o'], [T + 1.0, {}], [T + 1.4, 'base']]); },
  bclaws: (p, t, w) => { const T = .8 * w; if (t < T || t > T + .7) { kf(p, t, [[T, { rise: .35, fN: 1.0, head: -.2 }], [T + .7, {}], [T + 1.3, 'base']]); return; } const u = (t - T) % .1 / .1, alt = Math.floor((t - T) / .1) % 2; Object.assign(p, { rise: .25, fN: alt ? -.3 + u : 1 - 1.3 * u, fF: alt ? 1 - 1.3 * u : -.3 + u, pitch: .2, dy: 6 }); },
  bfreezer: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { rise: .45, head: -.6, jaw: 1, paw: .4 }], [T + .8, { rise: .5, paw: .9 }], [T + 1.0, { rise: 0, pitch: .3, paw: 0, dy: 14 }, 'o'], [T + 1.6, 'base']]); },
  bsnowball: (p, t, w) => { const T = .9 * w; kf(p, t, [[T * .8, { pitch: .5, low: .3, fN: .9, fF: .8, head: .5, dy: 12 }], [T, { pitch: .55 }, 'i'], [T + .12, { pitch: -.1, fN: -.6, fF: -.5, dx: -20 }, 'o'], [T + 1.5, 'base']]); },
  bquake3: (p, t, w) => { const T = .7 * w, u = t - T; if (u < 0) { kf(p, t, [[T, { rise: .5, paw: .8 }]]); return; } if (u > 1.0) { kf(p, u - 1.0, [[0, { pitch: .3, dy: 12 }], [.4, 'base']]); return; } const v = u % .45, q = v < .1 ? v / .1 : v < .3 ? 1 : 0; Object.assign(p, { rise: .5 - .5 * Math.min(1, v / .1) + (v > .3 ? (v - .3) / .15 * .5 : 0), paw: .8 * (1 - q), pitch: .3 * q, dy: 12 * q }); },
  biceberg: (p, t) => { kf(p, t, [[1.0, { rise: .6, head: -.8, jaw: 1.1, paw: .8 }], [3.6, { rise: .55 }], [4.0, 'base']]); if (t > 1 && t < 3.6) p.dx += shake(3); },
  bsilver: (p, t) => { kf(p, t, [[1.0, { rise: .4, head: -.7, jaw: 1.1, paw: .5 }, 'o'], [4.0, { rise: .35 }], [4.4, 'base']]); if (t > 1 && t < 4) p.dx += shake(3); },
};

export function bearPose(m, now) {
  const p = { ...STANCE }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 700);
  p.dy += br * 2; p.head += br * .03; p.tail = Math.sin(now / 500) * .08; p.jaw += Math.max(0, Math.sin(now / 1300)) * .15; // 白い息を吐くように口が少し動く
  if (m.moving) { const s = Math.sin(m.legT * .42), c = Math.cos(m.legT * .42); p.fN = s * .38; p.fF = -s * .38; p.bN = -s * .34; p.bF = s * .34; p.dy = 6 - Math.abs(c) * 5; p.pitch += c * .03; p.head += s * .05; }
  if (m.mode === 'flinch') Object.assign(p, { rise: .18, head: -.4, jaw: .8, dx: 26, fN: .4, fF: .3 });
  if (m.mode === 'stun') { p.head = .5 + Math.sin(now / 150) * .2; p.dy = 30; p.low = .4; p.jaw = .5; }
  if (m.mode === 'para') { Object.assign(p, { head: -.2, jaw: .6, rise: .05 }); p.dx = shake(4); }
  if (m.mode === 'sleep') sleepPose(p, m, { low: 1, head: .45, jaw: 0, dy: 40 + Math.sin(now / 900) * 3, tail: .2 });
  if (m.mode === 'dead') { Object.assign(p, { head: .5, jaw: .6, low: 1 }); p.roll = cl(m.deadT / 1.2, 0, 1) * .5; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'bswipe') { // 氷爪なぎ払い: 少し立ち上がって前脚を高く振り上げ、横へ大きくなぎ払う
      const T = .8 * w;
      kf(p, t, [[T * .7, { rise: .22, paw: 1, head: -.2, jaw: .5, fN: -.3 }], [T, { rise: .25, paw: 1.1 }, 'i'], [T + .12, { rise: .04, paw: -.2, fN: .9, head: .2, jaw: .8, dx: -24, pitch: .15 }, 'o'], [T + .55, {}], [T + .9, 'base']]);
      if (t > T * .7 && t < T) p.dx += shake(3);
    } else if (k === 'bslam') { // 両腕の叩きつけ: 後ろ足で高く立ち上がり、全体重で前へ倒れこんで両前脚を叩きつける
      const T = 1.15 * w;
      kf(p, t, [[T * .75, { rise: .75, paw: 1.2, head: -.5, jaw: 1, fN: .3, fF: .5, tail: -.3 }], [T, { rise: .8 }, 'i'],
        [T + .15, { rise: -.05, paw: -.3, fN: .7, fF: .7, pitch: .25, head: .35, jaw: .4, dy: 26, dx: -40 }, 'o'], [T + .8, {}], [T + 1.2, 'base']]);
      if (t > T * .75 && t < T) p.dx += shake(4);
    } else if (k === 'bbite') { // 噛みつき: 頭を低く突き出して大きく口を開け、前へ食らいつく
      const T = .7 * w;
      kf(p, t, [[T, { pitch: -.06, head: -.25, jaw: .2, dx: 20, bN: .2, bF: .2 }, 'i'], [T + .1, { pitch: .2, head: .35, jaw: 1.1, dx: -50, fN: .6, fF: .4, dy: 14 }, 'o'], [T + .22, { jaw: .1 }], [T + .6, {}], [T + .9, 'base']]);
    } else if (k === 'bslide') { // 氷の腹すべり: 腹ばいになり、凍った地面をすべって突っ込む
      const T = .6 * w;
      kf(p, t, [[T, { low: 1, pitch: .2, head: -.1, fN: 1.2, fF: 1.2, bN: -1.1, bF: -1.1, dy: 30, jaw: .6 }, 'o'], [T + 1.1, {}], [T + 1.45, 'base']]);
    } else if (k === 'bbreath') { // 凍てつく息: 頭を持ち上げて息を吸い、首を左から右へ振りながら冷気を吐く
      const T = .9 * w;
      kf(p, t, [[T, { rise: .12, head: -.55, jaw: .2, pitch: -.05 }, 'i'], [T + .2, { rise: 0, head: .1, jaw: 1, pitch: .1, dx: -10 }, 'o'], [T + 1.4, { head: .2, jaw: 1 }], [T + 1.7, 'base']]);
    } else if (k === 'bicicle') { // 氷柱呼び: 立ち上がって天に吠えると、ハンターのまわりに氷柱が落ちる
      const T = .9 * w;
      kf(p, t, [[T, { rise: .55, head: -.8, jaw: 1.1, paw: .7, tail: -.2 }, 'o'], [T + 1.4, {}], [T + 1.9, 'base']]);
      if (t > T && t < T + 1.4) p.dx += shake(3);
    } else if (k === 'bhip') { // 尻もち: 後ろを向いたまま跳ね上がり、お尻から落ちて後ろを押しつぶす
      const T = .6 * w;
      kf(p, t, [[T, { pitch: .25, head: .3, bN: .4, bF: .4, dy: 18 }, 'i'], [T + .2, { pitch: -.3, dy: -40, bN: -.4, bF: -.4, dx: 30 }, 'o'], [T + .32, { pitch: -.15, dy: 34, dx: 50, low: .5 }, 'i'], [T + .9, {}], [T + 1.3, 'base']]);
    } else if (k === 'roar') { // 咆哮: 立ち上がって両腕を広げ、天に吠える
      kf(p, t, [[.7, { rise: .1, head: .3, dy: 16 }], [.84, { rise: .62, head: -.9, jaw: 1.2, paw: 1, tail: -.2 }, 'o'], [1.8, {}], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(5);
    } else if (k === 'bglacier') { // 必殺 氷河割り: 高く立ち上がって力をため、叩きつけると5方向へ氷の割れ目が走る
      const T = 1.7;
      kf(p, t, [[T * .8, { rise: .85, paw: 1.3, head: -.6, jaw: 1, tail: -.3 }], [T, { rise: .9 }, 'i'], [T + .15, { rise: -.08, paw: -.3, fN: .8, fF: .8, pitch: .3, head: .4, dy: 32, dx: -40 }, 'o'], [T + 1.6, {}], [T + 2.1, 'base']]);
      if (t > T * .5 && t < T) p.dx += shake(5);
    } else if (k === 'bblizzard') { // 必殺 大吹雪: その場で踏ん張って吠え続けると、まわり一面が吹雪になる(熊の近くだけ風がない)
      const T = 1.2;
      kf(p, t, [[T, { rise: .4, head: -.7, jaw: 1.1, paw: .5 }, 'o'], [T + 3.2, { rise: .35 }], [T + 3.7, 'base']]);
      if (t > T && t < T + 3.2) p.dx += shake(3);
    }
    else if (BXP[k]) BXP[k](p, t, w);
  }
  return p;
}

function angles(p) {
  const c = cl(p.dy / 40, 0, 1) * .6, low = p.low, r = p.rise;
  const leg = (a, front) => { const u = a + c * .3 * (front ? -1 : 1) + low * (front ? -.4 : .4), l = (front ? 1 : -1) * (c * .6 + low * .7); return [u, l, -(u + l)]; };
  const pw = p.paw * (1.4 + r); // 立ち上がると前脚が前へ持ち上がる
  const [nT, nS, nP] = leg(p.fN + pw - r, 1), [fT, fS, fP] = leg(p.fF + pw * .8 - r, 1), [bnT, bnS, bnP] = leg(p.bN - r, 0), [bfT, bfS, bfP] = leg(p.bF - r, 0);
  return { body: -p.pitch, head: -p.head + r * .3, jaw: -p.jaw * .4, tail: -p.tail - r * .3,
    fNT: nT, fNS: nS, fNP: nP + r * .3, fFT: fT, fFS: fS, fFP: fP + r * .3, bNT: bnT, bNS: bnS, bNP: bnP, bFT: bfT, bFS: bfS, bFP: bfP };
}
export function drawBear(x, y, m, now) {
  const p = bearPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.32)'; ell(x, y, 190, 40);
  if (enr && !dead) { ctx.fillStyle = 'rgba(120,200,255,' + (.16 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 220, 48); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * (p.flip || 1), 1); ctx.translate(p.dx, p.dy - Math.max(0, p.rise) * 75); if (p.rot) { ctx.translate(0, -90); ctx.rotate(p.rot); ctx.translate(0, 90); } // 転がる
  const hx = HIND * SC; ctx.translate(hx, 0); ctx.rotate(p.rise + (p.roll || 0)); ctx.translate(-hx, 0); // 後ろ足を中心に起こす
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  drawRig(R, angles(p), SC, B);
  ctx.restore();
  const top = y - 230 - p.rise * 120;
  if (m.mode === 'stun') spr('st_stun', x, top + 20, 120, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 110 : -110), top + 80 - z * 50, 54 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 240, top + 80 + Math.random() * 110, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 70 - t * 70, 36 + t * 10, { a: 1 - t * t }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 110 : -110), top + 10, 54 * pu); }
}
// 口の位置(息の出どころ)
export function bearMouth(m, now) { const p = bearPose(m, now); return { x: -270 * SC * .95, y: -(300 + p.rise * 260) * SC }; }

export const BEAR_PARTS = {
  head: { label: '頭', mult: 1.35, pr: 4 },
  back: { label: '背中の氷', mult: .7, pr: 3 },
  tail: { label: 'しっぽ', mult: 1.0, pr: 2 },
  body: { label: '胴', mult: .9, pr: 1 },
};
export function bearHitParts(m) {
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 70, 'body'), pt(130, 0, 42, 'head'), pt(-40, -10, 48, 'back'), pt(-170, 0, 38, 'tail')];
}
