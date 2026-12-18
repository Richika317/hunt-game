// 雷の大鷲の描画と動き。全身の元絵1枚(tools/cuts/eagle_A.png、壊れた姿 eagle_B.png: 羽が抜け、尾羽が焦げる)を
// tools/cuts/eagle.json で切った12部品(胴・頭・翼は手前と奥で内と外・尾羽2節・脚は2本×すねと足)を js/rig.js で描く。
// ポーズの項目(絵は左向き): wing 翼の打ち下ろし(+ 下へ、− 上へ) / tip 翼の先 / far 奥の翼のずれ / pitch 前かがみ(+ 頭が下)
//   head・tail / lA・lB 脚の振り(+ 前へ) / tuck 脚をたたむ(0〜1) / claw 爪を前へ突き出す(0〜1) / dx + 後ろ・dy + 下 / flap 自動の羽ばたきの強さ
import { ctx, ell, cl, spr } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig } from './rig.js';
import RIG from '../assets/eagle/rig.js';

const R = prepRig(RIG, 'assets/eagle');
const SC = .34;
// ふだん: 地面に降りて翼を半分ひろげ、胸を張って獲物をにらむ(ときどき小さく羽ばたいて威嚇)
const STANCE = { dx: 0, dy: 0, wing: .15, tip: .05, far: 0, pitch: -.04, head: 0, tail: 0, lA: 0, lB: 0, tuck: 0, claw: 0, flap: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

export function eaglePose(m, now) {
  const p = { ...STANCE }, A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 650);
  p.wing += br * .05; p.head = Math.sin(now / 900) * .06; p.tail = Math.sin(now / 800) * .05;
  if (m.moving) { const s = Math.sin(m.legT * .5); p.flap = .6; p.tuck = .6; p.pitch = .18; p.dy = -30; p.lA = s * .2; }
  if (m.mode === 'flinch') Object.assign(p, { wing: -.6, tip: -.3, pitch: -.35, head: -.4, dx: 26, tail: .3 });
  if (m.mode === 'stun') { Object.assign(p, { wing: .9, tip: .5, far: .3, pitch: .35, dy: 20 }); p.head = .4 + Math.sin(now / 150) * .3; }
  if (m.mode === 'para') { Object.assign(p, { wing: -.4, head: -.2 }); p.dx = shake(4); }
  if (m.mode === 'sleep') sleepPose(p, m, { wing: 1.1, tip: .6, far: .4, pitch: .25, head: .55, dy: 30 + Math.sin(now / 900) * 2, tuck: .8 });
  if (m.mode === 'dead') { Object.assign(p, { wing: 1.2, tip: .7, head: .6, tuck: 1 }); p.rot = cl(m.deadT / 1.1, 0, 1) * .5; p.dy = 30; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'epeck') { // くちばし突き: 首を引いて胸をそらし、全身で前へ突き刺す
      const T = .6 * w;
      kf(p, t, [[T, { pitch: -.35, head: -.45, dx: 26, wing: -.25, lA: -.2 }, 'i'], [T + .08, { pitch: .45, head: .35, dx: -44, wing: .4, lA: .3, dy: 10 }, 'o'], [T + .5, {}], [T + .8, 'base']]);
    } else if (k === 'edive') { // 急降下爪撃: 舞い上がってから翼をたたみ、爪を突き出して斜めに突っ込む
      const T = .5 * w, U = .9;
      kf(p, t, [[T, { flap: 1, tuck: .8, pitch: -.15 }], [T + U, { flap: 0, wing: -.7, tip: -.3, far: -.2, pitch: .35, tuck: 0, claw: 1, lA: .9, lB: .7 }, 'i'], [T + U + .25, { wing: .3, claw: 1, pitch: -.1 }], [T + U + .7, 'base']]);
    } else if (k === 'egust') { // 雷風: 翼を高く振り上げてため、力いっぱい打ち下ろして稲妻まじりの突風を起こす
      const T = .9 * w;
      kf(p, t, [[T * .8, { wing: -.9, tip: -.5, far: -.3, pitch: -.25, head: -.3, dy: -10 }], [T, { wing: -1 }, 'i'], [T + .12, { wing: 1.0, tip: .5, far: .3, pitch: .2, dx: 14 }, 'o'], [T + .25, { wing: .6 }], [T + .4, { wing: -.6 }], [T + .55, { wing: .9 }], [T + 1.0, 'base']]);
    } else if (k === 'ebolt') { // 雷呼び: 翼を大きく広げて天を仰ぎ、全身に雷をまとう
      const T = .7 * w;
      kf(p, t, [[T, { wing: -1.0, tip: -.6, far: -.4, pitch: -.4, head: -.6, tail: -.3 }, 'o'], [T + 1.6, {}], [T + 2.0, 'base']]);
      if (t > T && t < T + 1.6) p.dx += shake(3);
    } else if (k === 'erake') { // 低空かすめ: 地面すれすれを一直線に飛び、両脚の爪でえぐる
      const T = .6 * w;
      kf(p, t, [[T, { wing: -.6, pitch: .2, dy: -10, tuck: .4 }, 'i'], [T + .12, { wing: .5, tip: .3, pitch: .25, dy: -70, claw: 1, lA: 1, lB: .9 }, 'o'], [T + .8, { wing: .3, claw: 1 }], [T + 1.15, 'base']]);
      if (t > T && t < T + .8) p.wing += Math.sin(t * 30) * .25;
    } else if (k === 'eorb') { // 雷球: 翼で体を包むようにためて、ぱっと開いて雷の球を放つ
      const T = .8 * w;
      kf(p, t, [[T, { wing: 1.2, tip: .7, far: .5, pitch: .25, head: .3 }, 'i'], [T + .1, { wing: -.8, tip: -.5, far: -.3, pitch: -.3, head: -.3 }, 'o'], [T + 1.0, {}], [T + 1.3, 'base']]);
    } else if (k === 'etail') { // 尾羽ばらい: 片足で踏ん張って体をひねり、長い尾羽で後ろを打ちはらう
      const T = .55 * w;
      kf(p, t, [[T, { tail: -.5, pitch: .25, head: .2, lB: .4 }, 'i'], [T + .12, { tail: .55, pitch: -.15, dx: 20, wing: -.3 }, 'o'], [T + .5, {}], [T + .8, 'base']]);
    } else if (k === 'roar') { // 鳴き声: 翼をいっぱいに開いて首を伸ばし、甲高く鳴く
      kf(p, t, [[.7, { wing: .5, pitch: .2, head: .3 }], [.84, { wing: -1.0, tip: -.5, far: -.4, pitch: -.35, head: -.55, tail: -.2 }, 'o'], [1.8, {}], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(5);
    } else if (k === 'estorm') { // 必殺 雷霆の嵐: 空高く舞い、羽ばたくたびに雷の帯が地面を走る
      const T = 1.2;
      kf(p, t, [[T, { flap: 1.2, tuck: 1, pitch: -.2, head: -.4 }], [T + 3.4, { flap: 1.2, tuck: 1 }], [T + 3.9, 'base']]);
    } else if (k === 'ezenith') { // 必殺 天雷墜とし: 見えないほど高く昇り、雷そのものとなって落ちてくる
      const T = 1.0, U = 1.6;
      kf(p, t, [[T, { flap: 1.3, tuck: 1, pitch: -.3 }], [T + U, { flap: .2, wing: -.9, tip: -.4, far: -.3, pitch: .5, claw: 1, lA: 1, lB: 1, tuck: 0 }, 'i'], [T + U + .15, { wing: 1.1, tip: .6, pitch: 0, claw: 0 }, 'o'], [T + U + 1.1, {}], [T + U + 1.5, 'base']]);
    }
  }
  if (p.flap > 0) { const f = Math.sin(now / 70); p.wing += f * .7 * Math.min(1, p.flap); p.tip += f * .35 * Math.min(1, p.flap); p.far += f * .2; }
  return p;
}

function angles(p) {
  const tk = p.tuck, cw = p.claw;
  const leg = (a, b) => [a + tk * 1.0 - cw * .7, b + tk * .6 - cw * .3];
  const [aS, aF] = leg(p.lA, 0), [bS, bF] = leg(p.lB, 0);
  return { body: -p.pitch, head: -p.head + p.pitch * .5, wNi: p.wing, wNo: p.tip, wFi: p.wing * .7 + p.far, wFo: p.tip * .7, t1: -p.tail * .6 + p.pitch * .8, t2: -p.tail * .5,
    lA: aS, lAf: aF, lB: bS, lBf: bF };
}
export function drawEagle(x, y, m, now) {
  const p = eaglePose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {}, z = m.jz || 0;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,' + (.3 * Math.max(.3, 1 - z / 600)) + ')'; ell(x, y + z, 160 * Math.max(.5, 1 - z / 900), 34 * Math.max(.5, 1 - z / 900));
  if (enr && !dead) { ctx.fillStyle = 'rgba(255,230,90,' + (.15 + .06 * Math.sin(now / 100)) + ')'; ell(x, y + z, 190, 40); }
  ctx.translate(x, y); ctx.scale(m.face > 0 ? -1 : 1, 1); ctx.translate(p.dx, p.dy);
  if (p.rot) ctx.rotate(p.rot);
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  drawRig(R, angles(p), SC, B);
  ctx.restore();
  if ((enr || (m.atk && (m.atk.k === 'ebolt' || m.atk.k === 'ezenith'))) && !dead && Math.random() < .4) spr('bw_spark', x + (Math.random() - .5) * 260, y - 60 - Math.random() * 200, 70, { a: .9, add: 1, tint: '#ffe45a' }); // 体のまわりに小さな雷
  const top = y - 300;
  if (m.mode === 'stun') spr('st_stun', x, top + 60, 110, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const q = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 90 : -90), top + 140 - q * 50, 50 + q * 14, { a: 1 - q }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 220, top + 120 + Math.random() * 110, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const q = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 110 - q * 70, 36 + q * 10, { a: 1 - q * q }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 90 : -90), top + 40, 50 * pu); }
}

export const EAGLE_PARTS = {
  head: { label: '頭', mult: 1.4, pr: 4 },
  wing: { label: '翼', mult: 1.0, pr: 3 },
  tail: { label: '尾羽', mult: 1.1, pr: 2 },
  body: { label: '胴', mult: .9, pr: 1 },
};
export function eagleHitParts(m) {
  if ((m.jz || 0) > 260) return []; // 高く飛んでいる間は届かない
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 58, 'body'), pt(110, 0, 34, 'head'), pt(-30, -70, 52, 'wing'), pt(-30, 70, 44, 'wing'), pt(-160, 0, 40, 'tail')];
}
