// 雷獣の描画と動き。全身の元絵1枚(tools/cuts/tbeast_A.png、壊れた姿 tbeast_B.png: たてがみの金の稲妻が消え、しっぽの先が焦げる)を
// tools/cuts/tbeast.json で切った18部品(胴・たてがみ・頭・あご・しっぽ2節・脚は4本×もも/すね/足)を js/rig.js で描く。
// ポーズの項目(絵は左向き): pitch 前かがみ(− で後ろ足立ち) / mane たてがみ(首)を起こす / head・jaw / tail・tw しっぽ
//   fN・fF・bN・bF 脚の振り(+ 前へ) / dy + 下(体を沈める) / dx + 後ろ / spin 体ごと回る(0〜1) / volt 体の雷(0〜1) / fade 雷になって消える(0〜1)
import { ctx, ell, cl, spr } from './core.js';
import { poseKF, shake, sleepPose } from './mpose.js';
import { prepRig, drawRig } from './rig.js';
import RIG from '../assets/tbeast/rig.js';

const R = prepRig(RIG, 'assets/tbeast');
const SC = .32;
// ふだん: 頭を高く上げ、毛を逆立てて小刻みに体をふるわせる(いつ跳ぶかわからない落ち着きのなさ)
const STANCE = { dx: 0, dy: 4, pitch: -.02, mane: .05, head: -.05, jaw: .2, tail: .1, tw: 0, fN: .04, fF: -.04, bN: 0, bF: 0, spin: 0, volt: .2, fade: 0 };
const KEYS = Object.keys(STANCE);
const kf = (p, t, keys) => poseKF(p, t, keys, KEYS);

// ---- 追加の技のポーズ(2.19)。fade 雷になって消える ----
const TXP = {
  tclaw2: (p, t, w) => { const T = .5 * w; kf(p, t, [[T, { pitch: -.3, fN: 1.2, mane: .3, volt: 1 }, 'i'], [T + .08, { pitch: .2, fN: -.4, fF: 1.0, dx: -14 }, 'o'], [T + .25, { fF: 1.2 }, 'i'], [T + .38, { fF: -.4, fN: .2, dx: -16 }, 'o'], [T + .9, 'base']]); },
  tblitz: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { dy: 30, pitch: .25, volt: 1, mane: -.2 }, 'i'], [T + .3, { pitch: .3, fN: 1, fF: .8, bN: -.9, bF: -.8, tail: .7 }], [T + .9, 'base']]); p.fade = t > T && t < T + .3 ? .7 : 0; },
  tringc: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { dy: 20, pitch: .2, mane: .5, volt: 1, tail: .6 }, 'i'], [T + .1, { dy: 0, pitch: -.2, mane: .6, jaw: 1 }, 'o'], [T + .9, 'base']]); },
  tbolt3: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { pitch: -.4, head: -.6, jaw: 1, mane: .5, volt: 1 }], [T + .8, {}], [T + 1.2, 'base']]); },
  tback: (p, t, w) => { const T = .45 * w; kf(p, t, [[T, { dy: 24, pitch: .2, bN: .5, bF: .5 }, 'i'], [T + .15, { dy: -6, pitch: -.3, fN: 1, fF: .9, bN: -.6, volt: 1 }, 'o'], [T + .3, { dy: 20, pitch: .2 }, 'o'], [T + .5, { pitch: -.3, head: -.4, jaw: 1 }], [T + 1.0, 'base']]); },
  thorn: (p, t, w) => { const T = .6 * w; kf(p, t, [[T, { pitch: .35, head: .5, mane: -.2, dy: 14, dx: 10 }, 'i'], [T + .08, { pitch: -.3, head: -.6, mane: .4, dx: -24, dy: 0 }, 'o'], [T + .8, 'base']]); },
  tsparks: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { head: -.3, jaw: .4, pitch: -.1, volt: 1 }, 'i'], [T + .1, { head: .2, jaw: 1.1, pitch: .15, dx: -10 }, 'o'], [T + .9, 'base']]); },
  tzig: (p, t, w) => { const T = .75 * w; kf(p, t, [[T, { pitch: -.35, fN: 1.0, fF: .9, mane: .4, volt: 1 }, 'i'], [T + .1, { pitch: .3, fN: -.2, fF: -.2, dy: 16 }, 'o'], [T + 1.0, 'base']]); },
  thowl2: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { pitch: .2, head: .4, mane: .3, dy: 14 }, 'i'], [T + .08, { pitch: -.3, head: -.6, jaw: 1.2, mane: .6, volt: 1, dy: 0 }, 'o'], [T + .7, {}], [T + 1.0, 'base']]); if (t > T && t < T + .7) p.dx += shake(4); },
  tdouble: (p, t, w) => { const T = .6 * w; kf(p, t, [[T, { dy: 30, pitch: .25, volt: 1 }, 'i'], [T + .7, {}], [T + 1.2, 'base']]); p.fade = t > T && t < T + .7 ? .85 : 0; },
  tmines: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { pitch: -.2, mane: .5, volt: 1, tail: .7 }], [T + 1.4, {}], [T + 1.8, 'base']]); if (t > T && t < T + 1.4) p.dx += shake(2); },
  trings2: (p, t, w) => { const T = .7 * w; kf(p, t, [[T, { pitch: -.4, head: -.6, jaw: 1, volt: 1 }], [T + 1.0, {}], [T + 1.4, 'base']]); },
  tfield: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { dy: 24, pitch: .25, mane: .5, volt: 1, tail: .8 }], [T + 1.0, {}], [T + 1.5, 'base']]); if (t > T && t < T + .9) p.dx += shake(3); },
  tspears: (p, t, w) => { const T = .8 * w; kf(p, t, [[T, { pitch: .25, head: .3, mane: .6, volt: 1, dy: 16 }, 'i'], [T + .1, { pitch: -.2, head: -.3, jaw: 1, dx: -14, dy: 0 }, 'o'], [T + 1.0, 'base']]); },
  tdownpour: (p, t) => { kf(p, t, [[1.0, { pitch: -.45, head: -.8, jaw: 1.2, mane: .6, volt: 1, fN: .9 }, 'o'], [3.6, {}], [4.0, 'base']]); if (t > 1 && t < 3.6) p.dx += shake(3); },
  tgod: (p, t) => { kf(p, t, [[1.0, { dy: 30, pitch: .25, volt: 1, mane: -.2 }, 'i'], [3.6, {}], [3.8, { pitch: -.45, head: -.8, jaw: 1.2, mane: .5 }, 'o'], [4.2, 'base']]); p.fade = t > 1.0 && t < 3.6 ? .9 : 0; },
};

export function tbeastPose(m, now) {
  const p = { ...STANCE }, A = m.atk, w = m.enr > 0 ? .72 : 1;
  p.dx += shake(.8); p.tail += Math.sin(now / 260) * .1; p.tw = Math.sin(now / 200) * .12; p.mane += Math.sin(now / 330) * .04; p.volt += Math.max(0, Math.sin(now / 170)) * .2;
  if (m.moving) { const s = Math.sin(m.legT * .6), c = Math.cos(m.legT * .6); p.fN = s * .55; p.fF = -s * .45; p.bN = -s * .5; p.bF = s * .45; p.dy = 4 - Math.abs(c) * 10; p.pitch = .08 + c * .05; p.tail = .25; }
  if (m.mode === 'flinch') Object.assign(p, { pitch: -.3, mane: -.3, head: -.4, jaw: .8, dx: 30, fN: .5, fF: .4, tail: .4 });
  if (m.mode === 'stun') { p.head = .5 + Math.sin(now / 150) * .3; p.dy = 30; p.pitch = .2; p.jaw = .6; p.volt = 0; }
  if (m.mode === 'para') { Object.assign(p, { head: -.2, jaw: .7, mane: .2 }); p.dx = shake(4); }
  if (m.mode === 'sleep') sleepPose(p, m, { dy: 70 + Math.sin(now / 900) * 3, pitch: .1, mane: .3, head: .5, jaw: 0, fN: 1.2, fF: 1.1, bN: -1.1, bF: -1.0, tail: -.3, volt: 0 });
  if (m.mode === 'dead') { Object.assign(p, { head: .6, jaw: .7, mane: .3, volt: 0 }); p.rot = cl(m.deadT / 1.1, 0, 1) * .6; p.dy = 40; }
  if (A) {
    const t = A.t, k = A.k;
    if (k === 'tbite') { // 雷牙: 首をすくめて火花を散らし、跳ねるように噛みつく
      const T = .55 * w;
      kf(p, t, [[T, { mane: -.15, head: -.35, jaw: .1, pitch: -.1, dx: 20, dy: 16, bN: .3, bF: .3, volt: .8 }, 'i'], [T + .08, { mane: .3, head: .35, jaw: 1, pitch: .2, dx: -60, dy: -6, fN: .7, fF: .6, volt: 1 }, 'o'], [T + .2, { jaw: .1 }], [T + .55, {}], [T + .85, 'base']]);
    } else if (k === 'tcharge') { // 雷鳴の体当たり: 低く身構えて雷をため、稲妻の速さでまっすぐ駆け抜ける
      const T = .9 * w;
      kf(p, t, [[T, { dy: 34, pitch: .2, mane: -.2, head: .1, jaw: .3, fN: .5, fF: .4, bN: -.4, bF: -.5, volt: 1, tail: -.2 }, 'i'], [T + .06, { dy: 0, pitch: .3, fN: 1.0, fF: .8, bN: -.9, bF: -.8, tail: .6, volt: 1, fade: .5 }, 'o'], [T + .4, { fade: .5 }], [T + .55, { fade: 0, dy: 20, pitch: -.15, fN: -.5, fF: -.4 }, 'o'], [T + .95, 'base']]);
      if (t > T * .4 && t < T) p.dx += shake(4);
    } else if (k === 'tdischarge') { // 放電: 四本の足で踏ん張り、毛をいっぱいに逆立てて全身から放電する
      const T = 1.0 * w;
      kf(p, t, [[T, { dy: 24, pitch: 0, mane: .4, head: -.2, jaw: .9, fN: -.35, fF: .35, bN: .35, bF: -.35, tail: .7, volt: 1 }, 'i'], [T + .1, { dy: 10, mane: .6, head: -.5, jaw: 1.1, tail: .9, volt: 1 }, 'o'], [T + .6, {}], [T + .95, 'base']]);
      if (t < T) p.dx += shake(2 + 4 * t / T);
    } else if (k === 'tleap') { // 雷跳び: ジグザグに3回跳ねて近づき、着地のたびに足元へ雷
      const T = .45 * w, g = .42;
      const hop = i => [[T + i * g, { dy: 26, pitch: .15, fN: .4, bN: -.4 }, 'i'], [T + i * g + .2, { dy: -50, pitch: -.1, fN: 1.0, fF: .9, bN: -1.0, bF: -.9, tail: .5 }, 'o'], [T + i * g + .38, { dy: 22, pitch: .2, fN: -.3, fF: -.2, volt: 1 }, 'i']];
      kf(p, t, [[T, { dy: 26 }], ...hop(0), ...hop(1), ...hop(2), [T + 3 * g + .45, 'base']]);
    } else if (k === 'tspin') { // 稲妻回転: 後ろ足を軸にくるりと一回転して、雷をまとったしっぽで周りをなぎ払う
      const T = .6 * w;
      kf(p, t, [[T, { dy: 20, pitch: .15, tail: -.4, tw: -.4, mane: -.1, volt: .8 }, 'i'], [T + .4, { spin: 1, dy: 10, tail: .8, tw: .5, volt: 1 }], [T + .7, {}], [T + 1.0, 'base']]);
    } else if (k === 'tball') { // 雷球: 胸をそらして雷をため、口から雷の球を吐き出す
      const T = .8 * w;
      kf(p, t, [[T, { pitch: -.25, mane: .1, head: -.5, jaw: .9, dx: 16, fN: .3, volt: 1 }, 'i'], [T + .1, { pitch: .2, head: .3, jaw: 1.1, dx: -24, fN: .5 }, 'o'], [T + .6, {}], [T + .9, 'base']]);
    } else if (k === 'tpylon') { // 雷柱: 天に向かって吠え、ハンターのまわりに雷の柱を3本立てる。柱と柱の間を雷が走る
      const T = .8 * w;
      kf(p, t, [[T, { pitch: -.45, mane: .5, head: -.8, jaw: 1.1, fN: .9, fF: .7, dy: -10, tail: .5, volt: 1 }, 'o'], [T + 1.6, {}], [T + 2.0, 'base']]);
      if (t > T && t < T + 1.6) p.dx += shake(3);
    } else if (k === 'roar') { // 遠吠え: 顔を真上へ向けて長く吠える
      kf(p, t, [[.7, { pitch: .1, head: .3, dy: 16 }], [.84, { pitch: -.35, mane: .5, head: -.9, jaw: 1.2, fN: .7, tail: .5, volt: 1 }, 'o'], [1.8, {}], [2.1, 'base']]);
      if (t > .84 && t < 1.8) p.dx += shake(4);
    } else if (k === 'tthunder') { // 必殺 万雷: 後ろ足で高く立ち上がり、吠え続けるあいだ狩り場じゅうに雷が降る
      const T = 1.0;
      kf(p, t, [[T, { pitch: -.6, mane: .6, head: -.9, jaw: 1.2, fN: 1.2, fF: 1.0, dy: -20, tail: .7, volt: 1 }, 'o'], [T + 3.2, { pitch: -.55 }], [T + 3.6, 'base']]);
      if (t > T && t < T + 3.2) p.dx += shake(4);
    } else if (k === 'tcage') { // 必殺 雷の檻: ハンターのまわりを稲妻の速さで一周し、閉じた輪の中へ雷を落とす
      const T = .8, U = 1.6;
      if (t < T) kf(p, t, [[T, { dy: 30, pitch: .25, volt: 1, mane: -.2 }, 'i']]);
      else if (t < T + U) { const s = Math.sin(now / 45); Object.assign(p, { fade: .55, pitch: .3, fN: 1 + s * .3, fF: .8 - s * .3, bN: -.9 - s * .3, bF: -.8 + s * .3, tail: .7, volt: 1 }); }
      else kf(p, t - T - U, [[.15, { pitch: -.45, head: -.8, jaw: 1.2, mane: .5, fN: .9, volt: 1 }, 'o'], [1.2, {}], [1.6, 'base']]);
    }
    else if (TXP[k]) TXP[k](p, t, w);
  }
  return p;
}

function angles(p) {
  const c = cl(p.dy / 50, 0, 1) * .8, P = -p.pitch;
  const front = a => { const u = a - c * .5, l = c * 1.1 - Math.min(0, a) * .3; return [u, l, -(u + l)]; };
  const back = a => { const u = a + c * .8, l = -c * 1.4 - Math.max(0, a) * .3; return [u, l, -(u + l)]; };
  const [a1, a2, a3] = front(p.fN - P), [b1, b2, b3] = front(p.fF - P), [c1, c2, c3] = back(p.bN - P), [d1, d2, d3] = back(p.bF - P);
  return { body: P, mane: -p.mane, head: -p.head + p.mane * .3, jaw: -p.jaw * .35, t1: -p.tail, t2: -p.tail * .4 + p.tw * .5,
    fNT: a1, fNS: a2, fNP: a3, fFT: b1, fFS: b2, fFP: b3, bNT: c1, bNS: c2, bNP: c3, bFT: d1, bFS: d2, bFP: d3 };
}
export function drawTbeast(x, y, m, now) {
  const p = tbeastPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead', B = m.broken || {};
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,' + (.32 * (1 - p.fade * .6)) + ')'; ell(x, y, 160, 34);
  if (enr && !dead) { ctx.fillStyle = 'rgba(200,120,255,' + (.16 + .06 * Math.sin(now / 90)) + ')'; ell(x, y, 190, 40); }
  const sp = p.spin * Math.PI * 2;
  ctx.translate(x, y); ctx.scale((m.face > 0 ? -1 : 1) * (Math.abs(Math.cos(sp)) < .2 ? .2 : Math.cos(sp)), 1); ctx.translate(p.dx, p.dy); // 回る: 横の幅を縮めて一回転に見せる
  if (p.rot) ctx.rotate(p.rot);
  ctx.globalAlpha = 1 - p.fade * .8;
  if (dead) ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (m.deadT || 0) - 1.6) * .8);
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0);
  drawRig(R, angles(p), SC, B);
  ctx.restore();
  const v = dead ? 0 : Math.max(p.volt, p.fade, enr ? .5 : 0); // 体のまわりにはじける小さな雷
  if (v > .3 && Math.random() < v * .7) spr('bw_spark', x + (Math.random() - .5) * 300, y - 40 - Math.random() * 200, 50 + 50 * v, { a: .9, add: 1, tint: Math.random() < .5 ? '#ffe45a' : '#c890ff' });
  const top = y - 290;
  if (m.mode === 'stun') spr('st_stun', x, top + 40, 110, { rot: Math.sin(now / 200) * .15 });
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; spr('st_sleep', x + (m.face > 0 ? 110 : -110), top + 150 - z * 50, 50 + z * 14, { a: 1 - z }); }
  if (m.mode === 'para') for (let i = 0; i < 2; i++) spr('st_para', x + (Math.random() - .5) * 220, top + 120 + Math.random() * 110, 80, { a: .9, add: 1 });
  if (m.pz) for (let i = 0; i < 2; i++) { const z = (now / 900 + i / 2) % 1; spr('st_poison', x - 20 + i * 40, top + 110 - z * 70, 36 + z * 10, { a: 1 - z * z }); }
  if (enr && !dead) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)); spr('rage', x + (m.face > 0 ? 110 : -110), top + 30, 50 * pu); }
}

export const TBEAST_PARTS = {
  head: { label: '頭', mult: 1.4, pr: 4 },
  mane: { label: 'たてがみ', mult: 1.0, pr: 3 },
  tail: { label: 'しっぽ', mult: 1.1, pr: 2 },
  body: { label: '胴', mult: .9, pr: 1 },
};
export function tbeastHitParts(m) {
  if (m.atk && m.atk.fade) return []; // 雷になって駆けている間は当たらない
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 62, 'body'), pt(150, 0, 34, 'head'), pt(90, 0, 40, 'mane'), pt(-180, 0, 42, 'tail')];
}
