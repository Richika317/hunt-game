// オーク族長の描画と動き。全身の元絵1枚を関節ごとに切り分けた部品(assets/orc、tools/cuts/orc.json)を js/rig.js で描く。
// 作り方は docs/monster_motion.md(ゴーレムが手本)と docs/monster_cut.md。ポーズの項目(角度の向き。絵は左向き):
//   torso + で前かがみ、head + でうなずく(下を向く)、nArm/nElb(手前の腕・ひじ)+ で前へ振り上げる、
//   cArm/cElb(棍棒を持つ奥の腕・ひじ)+ で前へ振り上げる(2.5 くらいで頭の上)、club + で棍棒の先を前へ、
//   fLeg/bLeg(前脚・後ろ脚)+ で脚を前へ、cape + でマントがなびく。dx + は後ろ、dy + は下(体が下がるとひざを曲げる)。
import { ctx, ell, cl, spr } from './core.js';
import { poseKF, shake } from './mpose.js';
import { prepRig, drawRig, rigPoint } from './rig.js';
import RIG from '../assets/orc/rig.js';

const R = prepRig(RIG, 'assets/orc');
const SC = .46; // 部品の絵 1px あたりのゲームの大きさ(族長はハンターの2倍強)
export const OS = 1;

// ふだんの構え: 少し腰を落とし、棍棒を前に構え、手前の拳を握って前に出す
const STANCE = { dx: 0, dy: 6, torso: .1, head: .05, nArm: .25, nElb: .35, cArm: .45, cElb: .25, club: .2, fLeg: .18, bLeg: -.12, cape: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

export function orcPose(m, now) {
  const p = { ...STANCE, flip: 1 }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 650);
  p.dy += br * 2; p.torso += br * .015; p.cape += Math.sin(now / 900) * .04; p.club += br * .04;
  if (m.moving) { // 大股で歩く: 脚を交互に出し、棍棒の腕を振る
    const s = Math.sin(m.legT * .55), c = Math.cos(m.legT * .55);
    p.fLeg = .1 + s * .45; p.bLeg = -.05 - s * .45; p.dy = 4 - Math.abs(c) * 6; p.nArm = .2 - s * .35; p.cArm = .45 + s * .2; p.cape = .1 + Math.abs(s) * .08; p.torso = .14;
  }
  if (m.mode === 'flinch') Object.assign(p, { torso: -.3, head: -.4, nArm: -.4, cArm: 1.1, club: .6, dx: 18, fLeg: -.1, bLeg: .2, cape: .3 });
  if (m.mode === 'stun') { p.head = .45 + Math.sin(now / 150) * .25; p.torso = .25; p.cArm = .05; p.club = -.2; p.nArm = .05; p.dy = 14; }
  if (m.mode === 'para') { Object.assign(p, { head: .2, nArm: .4, cArm: .8 }); p.dx = shake(4); }
  if (m.mode === 'sleep') Object.assign(p, { torso: .35, head: .6, nArm: 0, nElb: 0, cArm: 0, cElb: 0, club: -.3, dy: 40 + Math.sin(now / 700) * 2 });
  if (m.mode === 'dead') { Object.assign(p, { head: .5, nArm: -.2, cArm: -.1, club: -.6 }); p.rot = cl(m.deadT / 1.1, 0, 1) * 1.45; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'oslam') { // 振り下ろし: 棍棒を頭の上まで振りかぶり、体ごと前へ叩きつける
      const T = .8 * w;
      kf(p, t, [[T * .75, { cArm: 2.7, cElb: .6, club: .5, torso: -.18, head: -.25, nArm: -.2, fLeg: .3, dx: 12, cape: .2 }], [T, { cArm: 2.85 }, 'i'],
        [T + .1, { cArm: -.25, cElb: .05, club: .35, torso: .5, head: .2, nArm: .5, dy: 18, dx: -24, fLeg: .45, cape: -.15 }, 'o'], [T + .5, { dy: 16 }], [T + .9, 'base']]);
    } else if (k === 'osweep') { // なぎ払い: 棍棒を後ろへ大きく引き、前を横一文字に払う
      const T = .7 * w;
      kf(p, t, [[T * .8, { cArm: -1.0, cElb: .5, club: -.4, torso: -.15, head: -.1, dx: 14, bLeg: -.3, cape: .25 }], [T, { cArm: -1.15 }, 'i'],
        [T + .12, { cArm: 1.9, cElb: .1, club: .6, torso: .3, dx: -18, fLeg: .4, nArm: -.3, cape: -.2 }, 'o'], [T + .45, { cArm: 2.0 }], [T + .8, 'base']]);
    } else if (k === 'ocombo') { // 怒涛の三連打ち: 前へ踏み込みながら3回叩きつける(3回目がいちばん大きい)
      const T = .45 * w;
      if (t < T) kf(p, t, [[T, { cArm: 2.3, cElb: .5, club: .4, torso: -.1, dx: 10 }]]);
      else { const i = Math.min(2, Math.floor((t - T) / .4)), u = (t - T) - i * .4, big = i === 2 ? 1.25 : 1, q = u < .1 ? u / .1 : u < .25 ? 1 : 1 - (u - .25) / .15;
        Object.assign(p, { cArm: 2.4 * big - (2.6 * big) * q, cElb: .5 - .4 * q, club: .4, torso: -.1 + .55 * q, head: .2 * q, dy: 6 + 12 * q, dx: 10 - 30 * q, fLeg: .2 + .3 * q, nArm: .4 * q });
        if (t > T + 1.2) kf(p, t - T - 1.2, [[.2, 'base']]); }
    } else if (k === 'otackle') { // 肩当て突進: 身を低くして肩の骨の飾りを前に出し、まっすぐ突っ込む
      const T = .8 * w;
      if (t < T) kf(p, t, [[T, { torso: .55, head: .3, nArm: -.35, nElb: .9, cArm: .1, club: -.4, dy: 16, dx: 8, fLeg: .4, bLeg: -.4 }, 'i']]);
      else if (t < T + .9) { const s = Math.sin((t - T) * 22); Object.assign(p, { torso: .55, head: .3, nArm: -.35, nElb: .9, cArm: .1, club: -.4, dy: 12 - Math.abs(s) * 6, fLeg: .2 + s * .5, bLeg: -.1 - s * .5, cape: .45 }); }
      else kf(p, t - T - .9, [[0, { torso: .55, dy: 12 }], [.4, 'base']]);
    } else if (k === 'oleap') { // 跳躍叩きつけ: 深くしゃがんで跳び上がり、落ちながら棍棒を叩きつける
      const T = .6 * w, J = .6;
      kf(p, t, [[T, { dy: 30, torso: .35, cArm: 2.5, cElb: .4, club: .3, nArm: -.3, fLeg: .4, bLeg: -.3 }, 'i'],
        [T + .15, { dy: -6, torso: -.15, cArm: 2.9, fLeg: .5, bLeg: .3, cape: .4 }, 'o'], [T + J - .08, { cArm: 2.6, torso: -.05 }],
        [T + J, { cArm: -.3, club: .4, torso: .5, head: .2, dy: 26, dx: -16, cape: -.2 }, 'o'], [T + J + .35, {}], [T + J + .7, 'base']]);
    } else if (k === 'roar') { // 戦の雄叫び: 身を縮めてから胸を張り、棍棒を突き上げて吠える
      kf(p, t, [[.7, { torso: .35, head: .4, cArm: .2, nArm: .1, dy: 16 }],
        [.84, { torso: -.3, head: -.55, cArm: 2.9, cElb: .2, club: .1, nArm: 1.4, nElb: .6, dy: 2, cape: .3 }, 'o'], [1.8, { head: -.5 }], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(6);
    } else if (k === 'ospin') { // 必殺 大旋風: 棍棒を横に構えて体ごと回り続け、ハンターへ迫る
      const T = 1.0;
      if (t < T) kf(p, t, [[T, { cArm: -1.1, cElb: .4, club: -.3, torso: -.1, dx: 14, cape: .3 }, 'i']]);
      else if (t < T + 2.0) { const s = Math.sin((t - T) * 9.5); p.flip = s >= 0 ? 1 : -1; Object.assign(p, { cArm: 1.6, cElb: .1, club: .9, torso: .1, nArm: -.6, nElb: .3, dy: 8, cape: .5, fLeg: .3 * s, bLeg: -.3 * s }); }
      else kf(p, t - T - 2.0, [[0, { cArm: 1.6, torso: .25, head: .3, dy: 14 }], [.6, 'base']]);
    } else if (k === 'oquake') { // 必殺 大地砕き: 棍棒を両手で天に掲げて力をため、地面を砕いて衝撃波を3回広げる
      const T = 1.6;
      kf(p, t, [[1.2, { cArm: 3.0, cElb: .15, club: .2, nArm: 2.6, nElb: .3, torso: -.3, head: -.4, dy: -4, cape: .35 }], [T, { cArm: 3.1, nArm: 2.7 }, 'i'],
        [T + .1, { cArm: -.3, club: .4, nArm: .3, torso: .6, head: .3, dy: 30, dx: -20 }, 'o'], [T + 1.0, { dy: 26 }], [T + 1.4, 'base']]);
      if (t < T) p.dx += shake(7 * cl(t / T, 0, 1));
    }
  }
  return p;
}

// ポーズ → 部品ごとの角度(+ で絵の上で時計回り)。胴が傾いても脚はまっすぐ立つように打ち消す。体が下がるとひざを曲げる
function angles(p) {
  const c = cl(p.dy / 40, 0, 1) * .9;
  const leg = a => { const u = a + c * .9, s = -2 * c * .9 - Math.max(0, a) * .25; return [u, s, -(u + s)]; };
  const [fT, fS, fF] = leg(p.fLeg + p.torso), [bT, bS, bF] = leg(p.bLeg + p.torso);
  return { body: -p.torso, head: p.head * .8, cape: p.cape * .6 - p.torso * .5, nU: p.nArm, nF: p.nElb, nH: 0, aU: p.cArm, aF: p.cElb, aH: 0, club: p.club,
    fT, fS, fF, bT, bS, bF };
}
// 棍棒の先(当たる所)の位置。左向きの絵での位置(足元が原点)
export function orcClubTip(m, now) {
  const p = orcPose(m, now), q = rigPoint(R, angles(p), 'club', 60 * R.scale, 840 * R.scale);
  return { x: (q.x * SC + p.dx) * OS, y: (q.y * SC + p.dy) * OS };
}

export function drawOrc(x, y, m, now) {
  const p = orcPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 105 * OS, 26 * OS);
  if (enr && !dead) { ctx.fillStyle = 'rgba(255,60,20,' + (.14 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 135 * OS, 34 * OS); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flip * OS, OS); ctx.translate(p.dx, p.dy);
  if (p.rot) ctx.rotate(p.rot);
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  drawRig(R, angles(p), SC, B);
  ctx.restore();
  // 状態異常の印
  const top = y - 250 * OS;
  if (m.mode === 'stun') spr('st_stun', x, top + 20, 110, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 50 : -50), top + 90 - z * 50, 50 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 140, top + 90 + Math.random() * 120, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 80 - t * 70, 36 + t * 10, { a: 1 - t * t }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 40 : -40), y - 270 * OS, 50 * pu); } // 激昂の印
}

// 当たり判定の部位(上から見た平面)
export const ORC_PARTS = {
  head: { label: '頭', mult: 1.45, pr: 4 },
  club: { label: '棍棒', mult: .9, pr: 3 },
  arm: { label: '肩の骨飾り', mult: 1.1, pr: 2 },
  body: { label: '胴体', mult: 1, pr: 1 },
};
export function orcHitParts(m) {
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 52, 'body'), pt(36, 0, 30, 'head'), pt(-10, 44, 28, 'arm'), pt(110, -30, 34, 'club')];
}
