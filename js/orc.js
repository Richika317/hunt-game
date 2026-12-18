// オーク族長の描画と動き。全身の元絵1枚を関節ごとに切り分けた部品(assets/orc、tools/cuts/orc.json)を js/rig.js で描く。
// 作り方は docs/monster_motion.md(ゴーレムが手本)と docs/monster_cut.md。ポーズの項目(角度の向き。絵は左向き):
//   torso + で前かがみ、head + でうなずく(下を向く)、nArm/nElb(手前の腕・ひじ)+ で前へ振り上げる、
//   cArm/cElb(棍棒を持つ奥の腕・ひじ)+ で前へ振り上げる(2.5 くらいで頭の上)、club + で棍棒の先を前へ、
//   fLeg/bLeg(前脚・後ろ脚)+ で脚を前へ、cape + でマントがなびく。dx + は後ろ、dy + は下(体が下がるとひざを曲げる)。
import { ctx, ell, cl, spr, TAU } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig, rigPoint } from './rig.js';
import RIG from '../assets/orc/rig.js';

const R = prepRig(RIG, 'assets/orc');
const SC = .46; // 部品の絵 1px あたりのゲームの大きさ(族長はハンターの2倍強)
export const OS = 1;

// ふだんの構え: 少し腰を落とし、棍棒を前に構え、手前の拳を握って前に出す
const STANCE = { dx: 0, dy: 6, torso: .1, head: .05, nArm: .2, nElb: .3, cArm: .12, cElb: .15, club: -.05, fLeg: .18, bLeg: -.12, cape: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

// ---- 追加の技のポーズ(2.09) ----
const OXP = {
  ostomp2: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { fLeg: 1.0, torso: -.15, cArm: 1.4, cElb: .4, nArm: 1.0, dy: -2 }], [T, { fLeg: 1.1 }, 'i'], [T + .07, { fLeg: .05, torso: .3, dy: 20, cArm: .6 }, 'o'],
      [T + .4, { bLeg: .9, fLeg: -.1, torso: -.1, dy: 0 }, 'i'], [T + .5, { bLeg: -.2, torso: .35, dy: 22 }, 'o'], [T + 1.0, 'base']]); },
  obone: (p, t, w) => { const T = .75 * w; kf(p, t, [[T * .7, { nArm: -1.3, nElb: 1.2, torso: -.2, head: -.2, dx: 14, cArm: .4 }], [T, { nArm: -1.4 }, 'i'], [T + .1, { nArm: 1.9, nElb: .1, torso: .35, dx: -20, fLeg: .5 }, 'o'], [T + .7, 'base']]); },
  oupper: (p, t, w) => { const T = .9 * w; kf(p, t, [[T * .6, { cArm: -.9, cElb: .2, club: .9, torso: .6, head: .3, dy: 28, dx: 10, fLeg: .5, bLeg: -.4 }], [T, { cArm: -1.0, dy: 32 }, 'i'],
      [T + .1, { cArm: 2.7, cElb: 0, club: .3, torso: -.35, head: -.4, dy: -6, dx: -24, nArm: -.6 }, 'o'], [T + .5, { cArm: 2.6 }], [T + .9, 'base']]); if (t > T * .6 && t < T) p.dx += shake(4); },
  ospinslam: (p, t, w) => { const T = .85 * w; if (t < T) kf(p, t, [[T, { cArm: -1.3, cElb: .4, club: -.4, torso: -.1, dx: 16, cape: .4 }, 'i']]);
    else if (t < T + .3) { const u = (t - T) / .3, c = Math.cos(u * TAU); p.flip = (c < 0 ? -1 : 1) * Math.max(.35, Math.abs(c)); Object.assign(p, { cArm: 1.5, cElb: .1, club: .8, torso: .1, cape: .6, dy: 8 }); }
    else kf(p, t - T - .3, [[0, { cArm: 2.5, cElb: .3, club: .6, torso: -.2, dy: 4 }], [.15, { cArm: -.45, cElb: 0, club: .5, torso: .7, head: .3, dy: 28, dx: -30 }, 'o'], [.4, {}], [.7, 'base']]); },
  owar: (p, t, w) => { const T = 1.0 * w; if (t < T) { const s = Math.sin(t * 18); Object.assign(p, { nArm: .9 + s * .4, nElb: 2.2, torso: -.2, head: -.4, dy: 2 }); }
    else kf(p, t - T, [[0, { nArm: .9, nElb: 2.2, torso: -.2, head: -.4 }], [.25, { torso: -.35, head: -.7, nArm: 1.6, nElb: .5, cArm: 2.3, cElb: .2, cape: .4 }, 'o'], [.8, {}], [1.0, 'base']]); if (t > T && t < T + .8) p.dx += shake(5); },
  orampage: (p, t, w) => { const T = .6 * w; if (t < T) kf(p, t, [[T, { cArm: 2.3, cElb: .5, club: .5, torso: -.2, dx: 12 }]]);
    else if (t < T + 1.75) { const i = Math.floor((t - T) / .35), u = (t - T) % .35, q = cl(u < .07 ? u / .07 : u < .18 ? 1 : 1 - (u - .18) / .17, 0, 1), alt = i % 2;
      Object.assign(p, { cArm: (alt ? 1.6 : 2.4) - 2.8 * q, cElb: .5 - .45 * q, club: .5, torso: -.15 + .75 * q, head: .3 * q, dy: 6 + 18 * q, dx: 12 - 36 * q, fLeg: alt ? -.2 + .5 * q : .2 + .4 * q, nArm: .8 * q }); }
    else kf(p, t - T - 1.75, [[0, { torso: .6, dy: 20 }], [.35, 'base']]); },
  ocrackline: (p, t, w) => { const T = 1.0 * w; kf(p, t, [[T * .6, { cArm: 2.55, cElb: .3, club: .4, nArm: 2.4, nElb: .4, torso: -.25, head: -.4, dx: 16 }], [T, { cArm: 2.65, nArm: 2.55 }, 'i'],
      [T + .1, { cArm: -.4, club: .5, nArm: .4, torso: .8, head: .35, dy: 34, dx: -30, fLeg: .55 }, 'o'], [T + .7, { dy: 30 }], [T + 1.0, 'base']]); if (t > T * .6 && t < T) p.dx += shake(5); },
  oleap2: (p, t, w) => { const T = .9 * w, J = .75; if (t < T + J + .05) kf(p, t, [[T * .8, { dy: 44, torso: .5, cArm: 2.4, cElb: .5, club: .5, fLeg: .55, bLeg: -.4 }], [T, { dy: 48 }, 'i'],
      [T + .15, { dy: -12, torso: -.25, cArm: 2.7, fLeg: .6, bLeg: .4, cape: .6 }, 'o'], [T + J - .08, { cArm: 2.6 }], [T + J, { cArm: -.45, club: .5, torso: .7, head: .3, dy: 34, dx: -22 }, 'o']]);
    else if (t < T + J + .5) { const u = (t - T - J - .05) / .45, c = Math.cos(u * TAU); Object.assign(p, { cArm: 1.5, cElb: .1, club: .8, torso: .15, dy: 12, cape: .5 }); p.flip = (c < 0 ? -1 : 1) * Math.max(.35, Math.abs(c)); }
    else kf(p, t - T - J - .5, [[0, { cArm: 1.5, torso: .3, dy: 14 }], [.4, 'base']]); },
  otackle3: (p, t, w) => { const T = .5 * w; const u = t - T; if (u < 0) { kf(p, t, [[T, { torso: .5, head: .3, dy: 14, fLeg: .5 }]]); return; } const ph = u % .8;
    if (u > 2.4) { kf(p, u - 2.4, [[0, { torso: .7, dy: 16 }], [.5, 'base']]); return; }
    if (ph < .35) Object.assign(p, { torso: .5 + ph, head: .35, nArm: -.5, nElb: 1.1, cArm: .1, club: -.5, dy: 18, dx: 10, fLeg: .55, bLeg: -.5 });
    else { const s = Math.sin(u * 24); Object.assign(p, { torso: .75, head: .4, nArm: -.5, nElb: 1.1, cArm: .1, club: -.5, dy: 14 - Math.abs(s) * 8, fLeg: .2 + s * .6, bLeg: -.1 - s * .6, cape: .6 }); } },
  osmash: (p, t, w) => { const T = 1.1 * w; kf(p, t, [[T * .6, { cArm: 2.5, cElb: .6, club: .7, torso: -.25, head: -.35, dx: 18, fLeg: .45 }], [T, { cArm: 2.65, torso: -.3 }, 'i'],
      [T + .09, { cArm: -.5, cElb: 0, club: .6, torso: .8, head: .35, dy: 32, dx: -34, fLeg: .6, bLeg: -.4 }, 'o'], [T + .8, { dy: 30 }], [T + 1.1, 'base']]); if (t > T * .6 && t < T) p.dx += shake(5); },
  obloodrage: (p, t) => { if (t < 1.2) { kf(p, t, [[.4, { torso: .4, head: .4, dy: 18, cArm: .3 }], [.7, { torso: -.3, head: -.7, cArm: 2.5, nArm: 1.6, cape: .4, dy: 0 }, 'o'], [1.2, {}]]); p.dx += shake(6); return; }
    if (t < 4.2) { const i = Math.floor((t - 1.4 + .25) / .35), u = (t - 1.4 + .25) % .35, q = cl(u < .25 ? u / .25 : 1 - (u - .25) / .1, 0, 1); p.flip = i % 2 ? -1 : 1;
      Object.assign(p, { cArm: 2.4 - 2.9 * q, cElb: .4 - .35 * q, club: .5, torso: -.2 + .9 * q, head: .3 * q, dy: 6 + 22 * q, dx: 10 - 32 * q, fLeg: .2 + .4 * q, cape: .5 }); return; }
    kf(p, t - 4.2, [[.1, { cArm: -.5, torso: .85, head: .4, dy: 36 }, 'o'], [.6, 'base']]); },
  oboulder: (p, t, w) => { const T = 1.0 * w; kf(p, t, [[.6, { torso: .35, head: .4, dy: 16 }], [T, { torso: -.2, head: -.75, cArm: 2.6, cElb: .2, nArm: 1.5, nElb: .5, cape: .4, dy: 0 }, 'o'], [4.4, { head: -.6 }], [5.0, 'base']]); if (t > T && t < 4.4) p.dx += shake(4); },
};

export function orcPose(m, now) {
  const p = { ...STANCE, flip: 1 }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 650);
  p.dy += br * 2; p.torso += br * .015; p.cape += Math.sin(now / 900) * .04; p.club += br * .04;
  if (m.moving) { // 大股で歩く: 脚を交互に出し、棍棒の腕を振る
    const s = Math.sin(m.legT * .55), c = Math.cos(m.legT * .55);
    p.fLeg = .1 + s * .45; p.bLeg = -.05 - s * .45; p.dy = 4 - Math.abs(c) * 6; p.nArm = .2 - s * .35; p.cArm = .12 + s * .2; p.cape = .1 + Math.abs(s) * .08; p.torso = .14;
  }
  if (m.mode === 'flinch') Object.assign(p, { torso: -.3, head: -.4, nArm: -.4, cArm: 1.1, club: .6, dx: 18, fLeg: -.1, bLeg: .2, cape: .3 });
  if (m.mode === 'stun') { p.head = .45 + Math.sin(now / 150) * .25; p.torso = .25; p.cArm = .05; p.club = -.2; p.nArm = .05; p.dy = 14; }
  if (m.mode === 'para') { Object.assign(p, { head: .2, nArm: .4, cArm: .8 }); p.dx = shake(4); }
  if (m.mode === 'sleep') sleepPose(p, m, { torso: .35, head: .6, nArm: 0, nElb: 0, cArm: 0, cElb: 0, club: -.3, dy: 40 + Math.sin(now / 700) * 2 });
  if (m.mode === 'dead') { Object.assign(p, { head: .5, nArm: -.2, cArm: -.1, club: -.6 }); p.rot = cl(m.deadT / 1.1, 0, 1) * 1.45; }
  if (A) {
    const t = A.t, k = A.k;
    // どの技も「んーーーぶんっ」: わざとらしいほど大きく振りかぶって止まり(震える)、一気に振り抜いて、余韻でしばらく止まる
    if (k === 'oslam') { // 振り下ろし: 棍棒を頭の上の後ろまで振りかぶって止まり、体ごと前へ叩きつける
      const T = 1.15 * w;
      kf(p, t, [[T * .5, { cArm: 2.45, cElb: .8, club: .7, torso: -.22, head: -.35, nArm: -.5, nElb: .6, fLeg: .4, bLeg: -.25, dx: 16, dy: 2, cape: .3 }], [T, { cArm: 2.6, torso: -.26 }, 'i'],
        [T + .09, { cArm: -.45, cElb: 0, club: .5, torso: .7, head: .3, nArm: .9, nElb: .2, dy: 28, dx: -34, fLeg: .55, bLeg: -.35, cape: -.25 }, 'o'], [T + .7, { dy: 26 }], [T + 1.1, 'base']]);
      if (t > T * .5 && t < T) p.dx += shake(5);
    } else if (k === 'osweep') { // なぎ払い: 棍棒を後ろへ思いきり引いて止まり、前を横一文字に払って振り抜く
      const T = 1.0 * w;
      kf(p, t, [[T * .55, { cArm: -1.5, cElb: .6, club: -.6, torso: -.25, head: -.15, dx: 22, bLeg: -.45, fLeg: .3, cape: .35 }], [T, { cArm: -1.65 }, 'i'],
        [T + .12, { cArm: 2.3, cElb: 0, club: .8, torso: .4, dx: -26, fLeg: .55, nArm: -.5, cape: -.3 }, 'o'], [T + .6, { cArm: 2.4 }], [T + 1.0, 'base']]);
      if (t > T * .55 && t < T) p.dx += shake(4);
    } else if (k === 'ocombo') { // 三連打ち: 1発ごとに大きく振りかぶって踏み込み、3発目はいちばん大きく
      const T = .6 * w;
      if (t < T) kf(p, t, [[T, { cArm: 2.35, cElb: .6, club: .5, torso: -.18, dx: 14 }]]);
      else { const i = Math.min(2, Math.floor((t - T) / .5)), u = (t - T) - i * .5, big = i === 2 ? 1.2 : 1, q = cl(u < .08 ? u / .08 : u < .3 ? 1 : 1 - (u - .3) / .2, 0, 1);
        Object.assign(p, { cArm: 2.35 * big - (2.85 * big) * q, cElb: .6 - .55 * q, club: .5, torso: -.18 + .75 * q, head: .3 * q, dy: 6 + 18 * q, dx: 14 - 40 * q, fLeg: .2 + .4 * q, nArm: .7 * q });
        if (t > T + 1.5) kf(p, t - T - 1.5, [[.3, 'base']]); }
    } else if (k === 'otackle') { // 肩当て突進: 足を踏み鳴らして身を低くし、肩の骨の飾りを突き出して突っ込む
      const T = 1.0 * w;
      if (t < T) { kf(p, t, [[T * .4, { torso: .3, fLeg: .6, dy: 4 }], [T * .55, { fLeg: .05, dy: 14 }, 'o'], [T, { torso: .7, head: .4, nArm: -.5, nElb: 1.1, cArm: .1, club: -.5, dy: 20, dx: 12, fLeg: .5, bLeg: -.5 }, 'i']]); if (t > T * .55) p.dx += shake(3); }
      else if (t < T + .9) { const s = Math.sin((t - T) * 22); Object.assign(p, { torso: .7, head: .4, nArm: -.5, nElb: 1.1, cArm: .1, club: -.5, dy: 14 - Math.abs(s) * 8, fLeg: .2 + s * .6, bLeg: -.1 - s * .6, cape: .55 }); }
      else kf(p, t - T - .9, [[0, { torso: .7, dy: 16 }], [.5, 'base']]);
    } else if (k === 'oleap') { // 跳躍叩きつけ: 深く深くしゃがんでためて跳び上がり、落ちながら叩きつける
      const T = .85 * w, J = .7;
      kf(p, t, [[T * .8, { dy: 42, torso: .45, cArm: 2.4, cElb: .5, club: .5, nArm: -.5, fLeg: .5, bLeg: -.35 }], [T, { dy: 46 }, 'i'],
        [T + .15, { dy: -10, torso: -.2, cArm: 2.65, fLeg: .6, bLeg: .35, cape: .5 }, 'o'], [T + J - .08, { cArm: 2.55, torso: -.1 }],
        [T + J, { cArm: -.45, club: .5, torso: .65, head: .3, dy: 32, dx: -22, cape: -.25 }, 'o'], [T + J + .45, {}], [T + J + .8, 'base']]);
      if (t > T * .8 && t < T) p.dx += shake(5);
        } else if (k === 'roar') { // 戦の雄叫び: 身を縮めてから胸を張り、棍棒を突き上げて吠える
      kf(p, t, [[.7, { torso: .35, head: .4, cArm: .2, nArm: .1, dy: 16 }],
        [.84, { torso: -.15, head: -.55, cArm: 2.55, cElb: .2, club: .1, nArm: 1.4, nElb: .6, dy: 2, cape: .3 }, 'o'], [1.8, { head: -.5 }], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(6);
    } else if (k === 'ospin') { // 必殺 大旋風: 棍棒を横に構えて体ごと回り続け、ハンターへ迫る
      const T = 1.3;
      if (t < T) kf(p, t, [[T, { cArm: -1.1, cElb: .4, club: -.3, torso: -.1, dx: 14, cape: .3 }, 'i']]);
      else if (t < T + 2.2) { const s = Math.sin((t - T) * 9.5); p.flip = s >= 0 ? 1 : -1; Object.assign(p, { cArm: 1.6, cElb: .1, club: .9, torso: .1, nArm: -.6, nElb: .3, dy: 8, cape: .5, fLeg: .3 * s, bLeg: -.3 * s }); }
      else kf(p, t - T - 2.2, [[0, { cArm: 1.6, torso: .35, head: .4, dy: 18 }], [.7, 'base']]); if (t < T) p.dx += shake(4 * t / T);
    } else if (k === 'oquake') { // 必殺 大地砕き: 棍棒を両手で天に掲げて力をため、地面を砕いて衝撃波を3回広げる
      const T = 2.0;
      kf(p, t, [[1.4, { cArm: 2.55, cElb: .15, club: .2, nArm: 2.6, nElb: .3, torso: -.12, head: -.4, dy: -4, cape: .35 }], [T, { cArm: 2.65, nArm: 2.7 }, 'i'],
        [T + .1, { cArm: -.45, club: .5, nArm: .3, torso: .75, head: .35, dy: 36, dx: -26 }, 'o'], [T + 1.1, { dy: 30 }], [T + 1.6, 'base']]);
      if (t < T) p.dx += shake(7 * cl(t / T, 0, 1));
    }
    else if (OXP[k]) OXP[k](p, t, w);
  }
  return p;
}

// ポーズ → 部品ごとの角度(+ で絵の上で時計回り)。胴が傾いても脚はまっすぐ立つように打ち消す。体が下がるとひざを曲げる
function angles(p) {
  const c = cl(p.dy / 40, 0, 1) * .9;
  const leg = a => { const u = a + c * .9, s = -2 * c * .9 - Math.max(0, a) * .25; return [u, s, -(u + s)]; };
  const [fT, fS, fF] = leg(p.fLeg + p.torso), [bT, bS, bF] = leg(p.bLeg + p.torso);
  return { body: -p.torso, head: p.head * .8, cape: p.cape * .5, nU: p.nArm, nF: p.nElb, nH: 0, aU: p.cArm, aF: p.cElb, aH: 0, club: p.club,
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
