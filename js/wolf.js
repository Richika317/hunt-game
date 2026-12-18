// 影狼の描画と動き。全身の元絵1枚を関節ごとに切り分けた部品(assets/wolf、tools/cuts/wolf.json)を js/rig.js で描く。
// 作り方は docs/monster_motion.md と docs/monster_cut.md。ポーズの項目(絵は左向き):
//   pitch + で前かがみ(鼻先が下がる)/ − で後ろ足立ち、neck・head + でうつむく、jaw + で口を開く、
//   tail + でしっぽを上げる、tw しっぽのうねり、fN/fF(手前・奥の前脚)・bN/bF(後ろ脚)+ で脚を前へ。
//   dx + は後ろ、dy + は下(体が下がるとひざを曲げる)。fade 0〜1 で影に溶ける(影走りなど)。
import { ctx, ell, cl, spr, TAU } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig, rigPoint } from './rig.js';
import RIG from '../assets/wolf/rig.js';

const R = prepRig(RIG, 'assets/wolf');
const SC = .3; // 部品の絵 1px あたりのゲームの大きさ(肩の高さがハンターの2倍弱)

// ふだんの構え: 頭を低く下げ、口を少し開けてうなる。前脚を踏ん張り、しっぽは低く
const STANCE = { dx: 0, dy: 10, pitch: .06, neck: .18, head: .04, jaw: .14, tail: -.08, tw: 0, fN: -.06, fF: .08, bN: .06, bF: -.08, fade: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);
// 走りの姿(影走りなど): 体を低く伸ばし、脚を前後に大きく
function run(p, ph, k = 1) {
  const s = Math.sin(ph), c = Math.cos(ph);
  Object.assign(p, { fN: .75 * s * k, fF: .75 * Math.sin(ph + .6) * k, bN: -.7 * s * k, bF: -.7 * Math.sin(ph + .6) * k, pitch: .1 + c * .08 * k, dy: 12 - Math.abs(c) * 10 * k, neck: .05, head: -.05, tail: .1 + s * .1, tw: s * .3 });
}

// ---- 追加の技のポーズ(2.10) ----
const WXP = {
  wsnap: (p, t, w) => { const T = .5 * w; if (t < T) { kf(p, t, [[T, { pitch: .2, neck: -.3, jaw: .6, dy: 18, dx: 10 }]]); return; } if (t > T + .84) { kf(p, t - T - .84, [[0, { pitch: .25 }], [.16, 'base']]); return; }
    const u = (t - T) % .28, q = u < .06 ? u / .06 : Math.max(0, 1 - (u - .06) / .2); Object.assign(p, { pitch: .1 + .25 * q, neck: -.3 + .7 * q, jaw: q > .6 ? .15 : .9, dx: 10 - 26 * q, fN: .5 * q, dy: 14 }); },
  wkick: (p, t, w) => { const T = .55 * w; kf(p, t, [[T * .8, { pitch: .45, neck: .3, bN: .5, bF: .45, dy: 20, tail: .6 }], [T, { pitch: .5, dy: 22 }, 'i'], [T + .08, { pitch: .7, bN: -1.4, bF: -1.2, neck: .5, dy: 6, dx: -10, tail: .9 }, 'o'], [T + .4, { bN: -1.2 }], [T + .8, 'base']]); },
  wcircle: (p, t, w) => { const T = .3 * w, u = t - T; if (u > .8 && u < .95) Object.assign(p, { pitch: -.3, neck: -.3, jaw: .9, fN: 1.2, fF: 1.0, bN: -1, bF: -.9, dy: -6 }); else if (u >= .95) kf(p, u - .95, [[0, { pitch: .35, neck: .4, jaw: .2, dy: 30 }], [.6, 'base']]); else p.pitch += .1; },
  wclawline: (p, t, w) => { const T = .7 * w; kf(p, t, [[T * .8, { pitch: -.35, fN: 1.3, fF: .4, neck: -.3, jaw: .6, dy: 0 }], [T, { fN: 1.45 }, 'i'], [T + .1, { pitch: .35, fN: -.6, neck: .3, dy: 26, dx: -18 }, 'o'], [T + .8, 'base']]); },
  whowlw: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { pitch: .3, neck: .5, head: .3, jaw: .1, dy: 22 }], [T, { neck: .6 }, 'i'], [T + .08, { pitch: -.2, neck: -.4, head: -.3, jaw: 1, dy: 4, dx: -12 }, 'o'], [T + .6, {}], [T + .9, 'base']]); if (t > T && t < T + .6) p.dx += shake(5); },
  wclone: (p, t, w) => { const T = .5 * w; kf(p, t, [[T, { pitch: -.4, neck: -.8, jaw: 1, dy: 0, tail: .5 }], [T + 1.0, { neck: -.7 }], [T + 1.2, 'base']]); p.fade = t > T && t < T + .9 ? .45 : 0; },
  wxclaw: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .6, { dy: 40, pitch: .3, bN: .6, bF: .55 }], [T - .2, { dy: -6, pitch: -.5, fN: 1.4, fF: 1.3, neck: -.3, jaw: .8 }, 'o'], [T + .1, { pitch: .4, fN: -.6, fF: .9, dy: 20 }, 'o'], [T + .22, { fF: -.6, fN: .2, dy: 30 }, 'o'], [T + .9, 'base']]); },
  wcross: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { pitch: .4, neck: .6, head: .4, fN: .6, dy: 22 }], [T, { neck: .7 }, 'i'], [T + .1, { pitch: .55, neck: .8, fN: -.3, fF: -.2, dy: 30 }, 'o'], [T + 1.0, {}], [T + 1.4, 'base']]); },
  wtornado: (p, t, w) => { const T = .6 * w; if (t < T) kf(p, t, [[T, { pitch: .15, tail: .6, tw: -.6, dy: 18 }]]); else if (t < T + 1.05) { const u = (t - T) / .35, c = Math.cos(u * TAU); p.flip = (c < 0 ? -1 : 1) * Math.max(.35, Math.abs(c)); Object.assign(p, { dy: 16, pitch: .1, tail: .4, tw: -.8 * Math.sin(u * 6.28), fN: .4, bN: -.4 }); }
    else kf(p, t - T - 1.05, [[0, { dy: 16 }], [.35, 'base']]); },
  wpounce2: (p, t, w) => { const T = .55 * w, u = t - T; if (u < 0) { kf(p, t, [[T, { dy: 46, pitch: .3, jaw: .5, bN: .6, bF: .55, fN: -.4 }]]); return; } if (u > 1.4) { kf(p, u - 1.4, [[0, { dy: 30 }], [.4, { pitch: -.3, neck: -.8, jaw: 1, dy: 0 }, 'o'], [.6, {}]]); return; }
    const v = u < .7 ? u : u - .7; if (v < .5) Object.assign(p, { dy: -8, pitch: -.35, neck: -.3, jaw: .9, fN: 1.3, fF: 1.15, bN: -1.1, bF: -1, tail: .4, tw: .5 }); else Object.assign(p, { dy: 36, pitch: .35, neck: .4, jaw: .2, fN: -.2, bN: .5, dx: -16 }); },
  wfangrain: (p, t, w) => { const T = .9 * w; kf(p, t, [[T * .8, { pitch: -.5, neck: -.9, jaw: 1, dy: 0, tail: .5 }], [T + .7, { neck: -.85 }], [T + 1.3, 'base']]); if (t > T * .8 && t < T + .7) p.dx += shake(4); },
  wjaws: (p, t, w) => { const T = .4 * w; kf(p, t, [[T, { pitch: .3, neck: .5, head: .3, dy: 20 }], [T + 1.2, { pitch: .35, neck: .55, jaw: .9 }], [T + 1.35, { jaw: .05, neck: .3 }, 'o'], [T + 1.6, 'base']]); },
  wmooneclipse: (p, t) => { kf(p, t, [[.6, { pitch: -.45, neck: -.85, jaw: 1, dy: 0 }], [3.4, { pitch: -.4 }], [3.8, 'base']]); p.fade = t > .6 && t < 3.4 ? .85 : 0; },
  wpack: (p, t, w) => { const T = 1.0 * w; kf(p, t, [[.5, { pitch: .3, neck: .5, dy: 18 }], [T, { pitch: -.5, neck: -.95, jaw: 1, dy: 0, tail: .6 }, 'o'], [3.6, { neck: -.85 }], [4.0, 'base']]); if (t > T && t < 2.2) p.dx += shake(4); },
};

export function wolfPose(m, now) {
  const p = { ...STANCE, flip: 1 }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 520);
  p.dy += br * 2; p.pitch += br * .01; p.jaw += Math.max(0, Math.sin(now / 260)) * .06; p.tw = Math.sin(now / 700) * .25; p.tail += Math.sin(now / 900) * .05;
  if (m.moving) run(p, m.legT * .75, .9);
  if (m.mode === 'flinch') Object.assign(p, { pitch: -.35, neck: -.5, head: -.3, jaw: .6, dx: 26, fN: .5, fF: .4, bN: .2, tail: .4 });
  if (m.mode === 'stun') { p.head = .3 + Math.sin(now / 150) * .25; p.neck = .5; p.pitch = .15; p.dy = 20; p.jaw = .3; p.tail = -.3; }
  if (m.mode === 'para') { Object.assign(p, { neck: .1, jaw: .4, tail: .3 }); p.dx = shake(4); }
  if (m.mode === 'sleep') sleepPose(p, m, { pitch: .05, neck: .7, head: .35, jaw: 0, tail: -.25, tw: 0, dy: 60 + Math.sin(now / 700) * 2, fN: .9, fF: .9, bN: -.7, bF: -.7 });
  if (m.mode === 'dead') { Object.assign(p, { neck: .4, head: .3, jaw: .5, tail: -.4 }); p.rot = cl(m.deadT / 1.1, 0, 1) * 1.45; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'wbite') { // 噛みつき突進: 身を引いて口を大きく開け、ためて、一気に踏み込んで噛む
      const T = .55 * w;
      kf(p, t, [[T * .7, { dx: 24, dy: 24, pitch: -.12, neck: -.25, head: -.2, jaw: .75, fN: -.3, fF: -.25, bN: .35, bF: .3, tail: .25 }], [T, { dx: 28, jaw: .85 }, 'i'],
        [T + .12, { dx: -46, dy: 8, pitch: .2, neck: .35, head: .15, jaw: .9, fN: .9, fF: .7, bN: -.6, bF: -.5, tail: -.1 }, 'o'], [T + .2, { jaw: 0 }, 'o'], [T + .5, { jaw: .1 }], [T + .8, 'base']]);
      if (t > T * .7 && t < T) p.dx += shake(4);
    } else if (k === 'wclaw') { // 爪の二連撃: 後ろ足で立ち上がって前脚を高く掲げ、手前・奥の順に振り下ろす
      const T = .7 * w;
      kf(p, t, [[T * .75, { pitch: -.6, dy: -6, dx: 20, neck: -.3, head: -.25, jaw: .7, fN: 1.5, fF: 1.25, bN: .3, bF: .25, tail: -.25 }], [T, { pitch: -.68, fN: 1.6 }, 'i'],
        [T + .1, { pitch: .15, dy: 18, dx: -24, fN: -.45, fF: 1.3, neck: .25, jaw: .9 }, 'o'], [T + .3, { pitch: -.25, fF: 1.45, dx: -14 }],
        [T + .4, { pitch: .25, dy: 22, dx: -40, fF: -.5, fN: .2, neck: .35, jaw: .8 }, 'o'], [T + .7, {}], [T + 1.0, 'base']]);
      if (t > T * .75 && t < T) p.dx += shake(4);
    } else if (k === 'wtail') { // 尾払い: 低く身構え、体ごと一回転してしっぽで周りをなぎ払う
      const T = .5 * w;
      if (t < T) kf(p, t, [[T, { dy: 26, pitch: .2, tail: .5, tw: .6, bN: .3, bF: .2 }, 'i']]);
      else if (t < T + .4) { const u = (t - T) / .4; p.flip = Math.cos(u * Math.PI * 2) >= 0 ? 1 : -1; Object.assign(p, { dy: 16, pitch: .1, tail: .35, tw: -.8 * Math.sin(u * 6.28), fN: .4, bN: -.4 }); }
      else kf(p, t - T - .4, [[0, { dy: 18, tail: .3 }], [.5, 'base']]);
    } else if (k === 'wpounce') { // 跳びかかり: 深く沈んでため、大きく跳んで前脚から落ちかかる
      const T = .6 * w, J = .55;
      kf(p, t, [[T * .8, { dy: 46, pitch: .3, neck: .1, jaw: .5, fN: -.4, fF: -.35, bN: .6, bF: .55, tail: .3 }], [T, { dy: 50 }, 'i'],
        [T + .12, { dy: -8, pitch: -.35, neck: -.3, jaw: .9, fN: 1.3, fF: 1.15, bN: -1.1, bF: -1, tail: .4, tw: .5 }, 'o'], [T + J - .06, { pitch: -.1 }],
        [T + J, { dy: 36, pitch: .35, neck: .4, jaw: .2, fN: -.2, fF: -.1, bN: .5, bF: .4, dx: -20 }, 'o'], [T + J + .35, {}], [T + J + .6, 'base']]);
      if (t > T * .8 && t < T) p.dx += shake(4);
    } else if (k === 'wdash' || k === 'wmoon') { // 影走り(必殺の影月連牙も): 影に沈み、ねらいを定めて駆け抜ける
      const T = k === 'wmoon' ? 1.4 : .8 * w, per = k === 'wmoon' ? .75 : .8, n = k === 'wmoon' ? 5 : 3, aim = k === 'wmoon' ? .4 : .42;
      if (t < T) { kf(p, t, k === 'wmoon' ? [[.9, { pitch: -.45, neck: -.8, head: -.35, jaw: .95, tail: .3, dy: 0 }], [T, { pitch: .25, dy: 34, neck: .3, jaw: .4 }, 'i']] : [[T, { pitch: .25, dy: 34, neck: .3, jaw: .4, tail: .3 }, 'i']]); p.fade = cl(t / T, 0, 1) * .6; if (k === 'wmoon' && t < .9) p.dx += shake(5); }
      else if (t < T + per * n) { const u = (t - T) % per; if (u < aim) { Object.assign(p, { pitch: .25, dy: 34, neck: .3, jaw: .5, fN: -.3, bN: .5 }); p.fade = .55; } else { run(p, now / 45, 1.3); p.jaw = .7; p.fade = .45; } }
      else { kf(p, t - T - per * n, [[0, { dy: 20, pitch: .2 }], [.5, 'base']]); p.fade = cl(1 - (t - T - per * n) / .4, 0, 1) * .5; }
    } else if (k === 'wfang') { // 影の牙: 天をあおいで吠え、ハンターの足元から影の牙を3回突き出す
      const T = .7 * w;
      kf(p, t, [[T * .6, { pitch: .2, dy: 26, neck: .4, jaw: .2 }], [T, { pitch: -.45, dy: 2, neck: -.85, head: -.3, jaw: 1, fN: .3, tail: .3 }, 'o'], [T + 1.9, { pitch: -.4, neck: -.8 }], [T + 2.3, 'base']]);
      if (t > T && t < T + 1.9) p.dx += shake(3);
    } else if (k === 'roar') { // 遠吠え: 身を縮めてから天をあおぎ、長く吠える
      kf(p, t, [[.7, { pitch: .25, dy: 30, neck: .45, jaw: .2 }], [.84, { pitch: -.5, dy: 0, neck: -.9, head: -.35, jaw: 1.05, fN: .35, tail: .35 }, 'o'], [1.8, { neck: -.85 }], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(5);
    } else if (k === 'weclipse') { // 必殺 黒月墜とし: 高く跳んで姿を消し、ハンターの上から3回落ちてくる
      const T = 1.2, per = 1.0;
      if (t < T) { kf(p, t, [[.8, { pitch: -.45, neck: -.85, jaw: 1, dy: 0 }], [T, { dy: 50, pitch: .3, neck: .1, jaw: .5, bN: .6, bF: .55, fN: -.4 }, 'i']]); if (t < .8) p.dx += shake(5); }
      else if (t < T + per * 3) { const u = (t - T) % per; if (u < .75) Object.assign(p, { pitch: .55, neck: .45, jaw: .9, fN: .9, fF: .8, bN: -.9, bF: -.8, tail: .5, tw: .6, dy: -10 }); else kf(p, u - .75, [[0, { pitch: .55, fN: .9, fF: .8 }], [.06, { dy: 40, pitch: .35, neck: .4, jaw: .3, fN: -.2, fF: -.1, bN: .5, bF: .4 }, 'o']]); }
      else kf(p, t - T - per * 3, [[0, { dy: 40, pitch: .35 }], [.6, 'base']]);
    }
    else if (WXP[k]) WXP[k](p, t, w);
  }
  return p;
}

// ポーズ → 部品ごとの角度(+ で絵の上で時計回り)。体が傾いても脚はまっすぐ立つように打ち消す。体が下がるとひざを曲げる
function angles(p) {
  const c = cl(p.dy / 50, 0, 1) * .8;
  const front = a => { const u = a - c * .5, l = c * 1.1 - Math.min(0, a) * .3; return [u, l, -(u + l)]; }; // 前脚はひじが後ろへ、手首が前へ
  const back = a => { const u = a + c * .8, l = -c * 1.4 - Math.max(0, a) * .3; return [u, l, -(u + l)]; }; // 後ろ脚はかかとが後ろへ
  const P = -p.pitch, [fNu, fNl, fNf] = front(p.fN - P), [fFu, fFl, fFf] = front(p.fF - P), [bNu, bNl, bNf] = back(p.bN - P), [bFu, bFl, bFf] = back(p.bF - P);
  return { body: P, neck: -p.neck, head: -p.head, jaw: -p.jaw * .35, t1: -p.tail, t2: -p.tail * .4 + p.tw * .5, t3: p.tw * .7,
    fN_u: fNu, fN_l: fNl, fN_f: fNf, fF_u: fFu, fF_l: fFl, fF_f: fFf, bN_u: bNu, bN_l: bNl, bN_f: bNf, bF_u: bFu, bF_l: bFl, bF_f: bFf };
}
// 口の先(噛みつきの当たる所)の位置。左向きの絵での位置(足元が原点)
export function wolfMouth(m, now) {
  const p = wolfPose(m, now), q = rigPoint(R, angles(p), 'head', 30, 420);
  return { x: q.x * SC + p.dx, y: q.y * SC + p.dy };
}

export function drawWolf(x, y, m, now) {
  const p = wolfPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,' + (.3 + p.fade * .25) + ')'; ell(x, y, 145 * (1 + p.fade * .3), 28);
  if (enr && !dead) { ctx.fillStyle = 'rgba(150,60,255,' + (.14 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 150, 34); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flip, 1); ctx.translate(p.dx, p.dy);
  if (p.rot) ctx.rotate(p.rot);
  let a = 1 - p.fade; if (dead) a *= Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  ctx.globalAlpha = a;
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  drawRig(R, angles(p), SC, B);
  ctx.restore();
  // 影に溶けている間は、紫の影のもやを重ねる
  if (p.fade > .05) spr('db_smoke', x, y - 70, 260, { a: p.fade * .8, add: 0 });
  const top = y - 280;
  if (m.mode === 'stun') spr('st_stun', x, top + 40, 110, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 70 : -70), top + 120 - z * 50, 50 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 200, top + 110 + Math.random() * 100, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 100 - t * 70, 36 + t * 10, { a: 1 - t * t }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 90 : -90), y - 290, 50 * pu); } // 激昂の印
}

// 当たり判定の部位(上から見た平面)
export const WOLF_PARTS = {
  head: { label: '頭', mult: 1.45, pr: 4 },
  mane: { label: '影のたてがみ', mult: 1.15, pr: 3 },
  tail: { label: '尾', mult: .95, pr: 2 },
  body: { label: '胴体', mult: 1, pr: 1 },
};
export function wolfHitParts(m) {
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(-10, 0, 66, 'body'), pt(185, 0, 40, 'head'), pt(75, 0, 44, 'mane'), pt(-210, 0, 40, 'tail')];
}
