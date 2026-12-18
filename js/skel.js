// 骸骨王の描画と動き。全身の元絵1枚(tools/cuts/skel_A.png にマント skel_cape.png を重ねた skel_A2.png)を
// 関節ごとに切り分けた部品(assets/skel、tools/cuts/skel.json)を js/rig.js で描く。作り方は docs/monster_motion.md。
// ポーズの項目(絵は左向き。+ は前へ・上へ):
//   torso 前かがみ / head うつむく / nArm・nElb 杖の腕(手前) / staff 杖を前へ倒す / aArm・aElb 剣の腕(奥) / sword 剣先を前へ起こす
//   fLeg・bLeg 脚を前へ / cape マントが持ち上がる / dx + 後ろ・dy + 下 / glow 0〜1 杖と目に紫の力がたまる / spin 回転(1 で一回り)
import { ctx, ell, cl, spr } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig, rigPoint } from './rig.js';
import RIG from '../assets/skel/rig.js';

const R = prepRig(RIG, 'assets/skel');
const SC = .33; // 背はハンターの3倍くらい

// ふだんの構え: 少し背を丸め、杖を前に立て、剣を低く前へ向ける(王の余裕)
const STANCE = { dx: 0, dy: 6, torso: .08, head: .08, nArm: .15, nElb: 0, staff: 0, aArm: .25, aElb: .35, sword: .2, fLeg: .1, bLeg: -.1, cape: 0, glow: 0, spin: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

// ---- 追加の技のポーズ(2.12)。spin は 1 で一回り ----
const SXP = {
  skbash: (p, t, w) => { const T = .7 * w; kf(p, t, [[T * .8, { nArm: -1.3, nElb: .3, staff: -.6, torso: -.2, dx: 16, cape: .3 }], [T, { nArm: -1.45 }, 'i'], [T + .1, { nArm: 2.0, nElb: 0, staff: .6, torso: .4, dx: -24, dy: 18 }, 'o'], [T + .8, 'base']]); },
  skcurse: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { nArm: 2.5, staff: -.2, torso: -.2, head: -.4, glow: 1, cape: .5 }], [T + 1.0, { nArm: 2.4 }], [T + 1.2, 'base']]); },
  skskull: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { nArm: 1.4, nElb: .1, staff: .9, torso: -.1, glow: 1 }], [T + .9, { nArm: 1.3 }], [T + 1.3, 'base']]); if (t > T && t < T + .8) p.staff += Math.sin(t * 30) * .08; },
  skwall: (p, t, w) => { const T = .85 * w; kf(p, t, [[T * .8, { nArm: 2.2, nElb: .5, staff: -.3, torso: -.2, glow: .8 }], [T, { nArm: 2.3 }, 'i'], [T + .1, { nArm: .5, nElb: 0, staff: -.9, torso: .5, dy: 24, glow: 1 }, 'o'], [T + .9, 'base']]); },
  skdrain: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { nArm: 1.5, nElb: 0, staff: 1.0, torso: .15, head: .1, glow: 1, cape: .4 }], [T + .9, {}], [T + 1.2, 'base']]); if (t > T && t < T + .9) p.dx += shake(2); },
  skcleave2: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .6, { aArm: 2.9, aElb: .9, sword: 1.2, torso: -.3, dx: 18 }], [T, { aArm: 3.05 }, 'i'], [T + .09, { aArm: .35, aElb: -.1, sword: -.15, torso: .4, dx: -34, dy: 24, fLeg: .5 }, 'o'],
      [T + .45, { aArm: 2.8, sword: 1.1, torso: -.25, dy: 8 }, 'i'], [T + .64, { aArm: .3, sword: -.2, torso: .45, dx: -36, dy: 26 }, 'o'], [T + 1.0, 'base']]); },
  sktomb: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { nArm: 2.6, staff: -.3, aArm: 2.0, torso: -.25, head: -.5, glow: 1, cape: .6 }], [T + 1.0, {}], [T + 1.4, 'base']]); },
  skstorm: (p, t, w) => { const T = .7 * w; if (t < T) kf(p, t, [[T, { nArm: -1.2, aArm: 1.6, aElb: 0, sword: .6, torso: .1, dy: 12 }, 'i']]); else if (t < T + 1.05) { Object.assign(p, { nArm: -1.3, aArm: 1.6, aElb: 0, sword: .6, torso: .1, cape: .8, dy: 12 }); p.spin = (t - T) / .35; } else kf(p, t - T - 1.05, [[0, { dy: 12 }], [.35, 'base']]); },
  skhandx: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { nArm: .4, staff: -1.0, torso: .4, head: .2, glow: 1, dy: 20 }], [T + 1.1, {}], [T + 1.5, 'base']]); },
  skwalls3: (p, t, w) => { const T = .9 * w; kf(p, t, [[T, { nArm: 1.8, staff: .4, aArm: 1.6, torso: -.15, glow: 1, cape: .5 }], [T + 1.0, {}], [T + 1.4, 'base']]); },
  skgrasp: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { nArm: 2.4, nElb: .2, staff: -.2, torso: -.2, glow: 1 }], [T + .5, { nArm: 2.5 }], [T + .6, { nArm: .6, staff: -.8, torso: .5, dy: 20 }, 'o'], [T + 1.0, { nArm: -.6, torso: -.1, dx: 14 }], [T + 1.6, 'base']]); },
  sksouls: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { nArm: 2.2, aArm: 2.0, torso: -.2, head: -.4, glow: 1, cape: .6 }], [T + 1.1, {}], [T + 1.5, 'base']]); },
  skleap: (p, t, w) => { const T = .8 * w; kf(p, t, [[T * .8, { dy: 34, torso: .4, aArm: 2.6, aElb: .6, sword: 1.0, fLeg: .5, bLeg: -.4 }], [T, { dy: 38 }, 'i'], [T + .15, { dy: -8, torso: -.2, aArm: 2.9, cape: .8 }, 'o'], [T + .62, {}], [T + .7, { aArm: .3, sword: -.2, torso: .5, dy: 30, dx: -24 }, 'o'], [T + 1.3, 'base']]); },
  skrain: (p, t, w) => { const T = .9 * w; kf(p, t, [[T, { nArm: 2.7, staff: -.4, torso: -.25, head: -.55, glow: 1, cape: .7 }], [T + 1.2, {}], [T + 1.6, 'base']]); },
  skspokes: (p, t) => { kf(p, t, [[1.0, { nArm: 2.6, staff: -.3, aArm: 2.4, torso: -.25, head: -.55, glow: 1, cape: .9 }], [1.6, { nArm: .5, staff: -1.0, aArm: .4, torso: .5, dy: 26 }, 'o'], [3.9, {}], [4.2, 'base']]); if (t > 1.6 && t < 3.9) p.dx += shake(3); },
  skpyre: (p, t) => { kf(p, t, [[.5, { nArm: 2.6, staff: -.2, aArm: 2.2, aElb: .3, torso: -.25, head: -.55, glow: 1, fLeg: -.3, bLeg: .3, cape: .9 }, 'i'], [4.2, {}], [4.8, 'base']]); },
};

export function skelPose(m, now) {
  const p = { ...STANCE, flip: 1 }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 650);
  p.dy += br * 2; p.head += Math.sin(now / 900) * .05; p.cape += Math.sin(now / 700) * .12; p.aArm += br * .04;
  if (m.moving) { // カタカタと骨を鳴らして歩く: 膝を高く上げ、体を左右にゆらす
    const s = Math.sin(m.legT * .55), c = Math.cos(m.legT * .55);
    p.fLeg = .1 + s * .45; p.bLeg = -.1 - s * .45; p.dy = 4 - Math.abs(c) * 7; p.head = .08 + s * .08; p.aArm = .25 + s * .2; p.cape = .2 + Math.abs(c) * .15;
  }
  if (m.mode === 'flinch') Object.assign(p, { torso: -.35, head: -.45, nArm: -.2, aArm: -.4, sword: -.3, dx: 24, fLeg: -.15, bLeg: .3, cape: .35 });
  if (m.mode === 'stun') { p.head = .5 + Math.sin(now / 140) * .3; p.torso = .35; p.nArm = .5; p.staff = .5; p.aArm = 0; p.dy = 30; }
  if (m.mode === 'para') { Object.assign(p, { head: -.2, nArm: .4, aArm: .7 }); p.dx = shake(5); }
  if (m.mode === 'sleep') sleepPose(p, m, { torso: .5, head: .7, nArm: .3, staff: .4, aArm: 0, aElb: 0, sword: -.4, dy: 70 + Math.sin(now / 700) * 2, fLeg: .7, bLeg: -.5 });
  if (m.mode === 'dead') { Object.assign(p, { head: .6, nArm: -.3, staff: -.6, aArm: -.3, sword: -.5 }); p.rot = cl(m.deadT / 1.2, 0, 1) * 1.35; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'skcleave') { // 王剣の振り下ろし: 剣を頭の後ろまで振りかぶり、カタカタ震えてから、前の地面まで叩き斬る
      const T = 1.0 * w;
      kf(p, t, [[T * .55, { aArm: 2.9, aElb: .9, sword: 1.2, torso: -.3, head: -.25, dx: 20, nArm: .6, cape: .4 }], [T, { aArm: 3.05, torso: -.35 }, 'i'],
        [T + .09, { aArm: .35, aElb: -.1, sword: -.15, torso: .4, head: .2, dx: -38, dy: 26, fLeg: .55, bLeg: -.35, nArm: -.2, cape: -.2 }, 'o'], [T + .55, {}], [T + .95, 'base']]);
      if (t > T * .55 && t < T) { p.dx += shake(5); p.head += shake(.08); }
    } else if (k === 'skspin') { // 骨旋風: 剣を真横に伸ばし、その場で2回転して周りを薙ぎ払う
      const T = .8 * w, S = 1.0;
      kf(p, t, [[T, { aArm: 1.6, aElb: 0, sword: .7, torso: -.1, dy: 20, nArm: .9, staff: .6, cape: .3 }, 'i'], [T + S, { aArm: 1.7 }], [T + S + .5, 'base']]);
      if (t > T && t < T + S) { const u = (t - T) / S; p.spin = u * 2; p.cape = .6; p.dy = 20 + Math.sin(u * 12) * 3; }
    } else if (k === 'skbone') { // 骨の槍: 杖を高く掲げ、地面に突き立てる。地面から骨の槍が一列に生える
      const T = .9 * w;
      kf(p, t, [[T * .7, { nArm: 2.4, nElb: .3, staff: -.2, torso: -.2, head: -.3, glow: .8, dy: 0 }], [T, { nArm: 2.5 }, 'i'],
        [T + .1, { nArm: .9, nElb: -.6, staff: .25, torso: .45, head: .25, dy: 34, dx: -14, fLeg: .45, glow: 1 }, 'o'], [T + 1.1, { glow: .6 }], [T + 1.5, 'base']]);
    } else if (k === 'skorb') { // 冥府の紫炎: 杖を前へ突き出し、紫の魂の玉を3つ撃つ(撃つたびに杖をしゃくる)
      const T = .7 * w;
      kf(p, t, [[T, { nArm: 1.7, nElb: -.2, staff: 1.1, torso: .1, head: -.1, glow: 1, dx: 10 }, 'i']]);
      if (t >= T) { const u = ((t - T) % .38) / .38, q = u < .2 ? u / .2 : 1 - (u - .2) / .8; Object.assign(p, { nArm: 1.7 + .35 * q, staff: 1.1 + .4 * q, torso: .1 + .15 * q, dx: 10 - 14 * q, glow: 1 });
        if (t > T + 1.2) kf(p, t - T - 1.2, [[.4, 'base']]); }
    } else if (k === 'skhands') { // 亡者の手: 杖を両手で天に掲げ、足元から亡者を呼ぶ(3回)
      const T = .9 * w;
      kf(p, t, [[T, { nArm: 2.7, nElb: .2, staff: -.4, aArm: 1.9, aElb: .6, sword: .5, torso: -.3, head: -.5, glow: 1, dy: 2, cape: .5 }, 'i'], [T + 2.0, {}], [T + 2.4, 'base']]);
      if (t > T && t < T + 2) p.dy += shake(2);
    } else if (k === 'skjab') { // 杖突き: 杖の石突きで素早く前を突く
      const T = .5 * w;
      kf(p, t, [[T, { nArm: -.4, nElb: .8, staff: 1.4, torso: -.1, dx: 16 }, 'i'], [T + .08, { nArm: 1.3, nElb: -.3, staff: 1.55, torso: .35, dx: -30, dy: 18, fLeg: .4 }, 'o'], [T + .4, {}], [T + .7, 'base']]);
    } else if (k === 'skstep') { // 王の踏み込み: 後ろへ跳び退いてから、一気に前へ滑るように斬り抜ける
      const T = .55 * w, D = .45;
      kf(p, t, [[T, { dx: 26, dy: 26, torso: .3, aArm: -.5, aElb: 1.0, sword: 1.2, fLeg: .4, bLeg: -.5, cape: .6 }, 'i'],
        [T + .1, { aArm: 1.9, aElb: 0, sword: .3, torso: .55, dx: -20, dy: 22, fLeg: .7, bLeg: -.6, cape: .8 }, 'o'], [T + D + .3, {}], [T + D + .7, 'base']]);
    } else if (k === 'roar') { // 王の号令: 杖を天へ、あごを開いて叫ぶ(頭をのけぞらせる)
      kf(p, t, [[.7, { torso: .3, head: .4, nArm: .3, dy: 22 }], [.84, { torso: -.25, head: -.7, nArm: 2.6, staff: -.3, aArm: 1.2, glow: 1, dy: 0, cape: .7 }, 'o'], [1.8, {}], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(5);
    } else if (k === 'skdoom') { // 必殺 死者の王国: 杖を天に掲げて長くため、地面に突き立てる。骨の槍の輪が3重に広がる
      const T = 1.9;
      kf(p, t, [[1.4, { nArm: 2.8, nElb: .2, staff: -.3, aArm: 1.5, torso: -.35, head: -.6, glow: 1, dy: -4, cape: .7 }], [T, { nArm: 2.9 }, 'i'],
        [T + .12, { nArm: 1.0, nElb: -.6, staff: .3, torso: .6, head: .3, dy: 44, dx: -10, fLeg: .5, bLeg: -.4, glow: 1 }, 'o'], [T + 1.7, {}], [T + 2.2, 'base']]);
      if (t < T) p.dx += shake(4 * cl(t / T, 0, 1));
    } else if (k === 'skjudge') { // 必殺 冥王の裁き: 宙に浮かび、紫の光の柱を次々と落とす
      const T = 1.3;
      kf(p, t, [[T, { nArm: 2.6, staff: -.2, aArm: 2.2, aElb: .3, sword: .4, torso: -.25, head: -.55, glow: 1, fLeg: -.3, bLeg: .3, cape: .9 }, 'i'], [T + 3.0, {}], [T + 3.6, 'base']]);
      if (t > T && t < T + 3) p.dy -= 0; // 浮かぶ高さは hunt.js の jz
    }
    else if (SXP[k]) SXP[k](p, t, w);
  }
  return p;
}

// ポーズ → 部品ごとの角度(+ で絵の上で時計回り)
function angles(p) {
  const c = cl(p.dy / 50, 0, 1) * .8;
  const leg = a => { const u = a + c * .8, s = -2 * c * .8 - Math.max(0, a) * .25; return [u, s, -(u + s)]; };
  const [fT, fS, fF] = leg(p.fLeg + p.torso), [bT, bS, bF] = leg(p.bLeg + p.torso);
  return { body: -p.torso, head: -p.head * .8, cape1: -p.cape * .4, cape2: -p.cape * .5, nU: p.nArm, nF: p.nElb, staff: -p.staff - p.nArm - p.nElb + p.torso, // 杖はふだん地面にまっすぐ立つ(腕を動かしても傾かない)
    aU: p.aArm, aF: p.aElb, sword: p.sword,
    fLT: fT, fLS: fS, fLF: fF, bLT: bT, bLS: bS, bLF: bF };
}
// 杖の先(紫の宝石)の位置(左向きの絵での位置、足元が原点)
export function skelStaffTip(m, now) {
  const p = skelPose(m, now), q = rigPoint(R, angles(p), 'staff', 115, 215);
  return { x: q.x * SC * Math.max(.5, Math.abs(Math.cos(p.spin * Math.PI))) + p.dx, y: q.y * SC + p.dy };
}

export function drawSkel(x, y, m, now) {
  const p = skelPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  const sp = Math.cos(p.spin * Math.PI), sx = (sp < 0 ? -1 : 1) * Math.max(.5, Math.abs(sp)); // 回転: 横向きの瞬間も細くしすぎない
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 95, 24);
  if (enr && !dead) { ctx.fillStyle = 'rgba(160,60,255,' + (.14 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 125, 30); }
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * p.flip * sx, 1); ctx.translate(p.dx, p.dy);
  if (p.rot) ctx.rotate(p.rot);
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  drawRig(R, angles(p), SC, B);
  ctx.restore();
  const f = (m.face > 0 ? -1 : 1) * p.flip * sx;
  if (p.glow > .05 && !dead) { const q = rigPoint(R, angles(p), 'staff', 115, 215); spr('db_glow', x + (q.x * SC + p.dx) * f, y + q.y * SC + p.dy, 90 * p.glow, { a: .85 * p.glow, add: 1 }); } // 杖の宝石に紫の力
  const top = y - 300;
  if (m.mode === 'stun') spr('st_stun', x, top + 10, 110, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 50 : -50), top + 120 - z * 50, 50 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 140, top + 110 + Math.random() * 120, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 100 - t * 70, 36 + t * 10, { a: 1 - t * t }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 50 : -50), y - 310, 50 * pu); }
}

// 当たり判定の部位(上から見た平面)
export const SKEL_PARTS = {
  head: { label: '王冠の頭', mult: 1.5, pr: 4 },
  staff: { label: '杖', mult: .7, pr: 3 },
  cape: { label: 'マント', mult: 1.1, pr: 2 },
  body: { label: 'あばら', mult: 1.0, pr: 1 },
};
export function skelHitParts(m) {
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 50, 'body'), pt(20, 0, 28, 'head'), pt(-80, 20, 42, 'cape'), pt(70, -40, 32, 'staff')];
}
