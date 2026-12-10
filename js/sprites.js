// キャラと敵の描画。
// プレイヤー: ポーズ画像(assets/hunters/<見た目ID>/<ポーズ>.png)があればそれを使い、無ければ仮の絵で描く。
// 敵: パーツごとに関節で動かす。部位破壊したパーツは壊れた絵に差し替える。
import { ctx, TAU, ell, cl } from './core.js';

// ---------- プレイヤーのポーズ画像 ----------
export const POSES = ['idle', 'walk1', 'walk2', 'walk3', 'walk4', 'atk1', 'atk2', 'atk3', 'roll1', 'roll2', 'hit',
  'charge', 'chop', 'down', 'faint', 'drink', 'whet', 'ears', 'win'];
const frames = {}; // frames[avId][pose] = Image | null(無い)
export function loadFrames(avId) {
  if (frames[avId]) return;
  frames[avId] = {};
  for (const p of POSES) {
    const im = new Image();
    im.onload = () => { frames[avId][p] = im; };
    im.onerror = () => { frames[avId][p] = null; };
    im.src = 'assets/hunters/' + avId + '/' + p + '.png';
  }
}
const frame = (avId, p) => frames[avId] && frames[avId][p];

// 行動から、使うポーズと動きの量を決める
function poseOf(h) {
  const A = h.act, k = A && A.k;
  if (!A) return h.moving ? 'walk' + (1 + (Math.floor(h.walk * 7) % 4)) : 'idle';
  if (k === 's1' || k === 's2' || k === 's3') return A.t < A.hit ? 'atk1' : k === 's3' ? 'atk3' : 'atk2';
  if (k === 'charge') return 'charge';
  if (k === 'chop') return A.t < A.hit ? 'charge' : 'chop';
  if (k === 'roll') return A.t < A.dur * .3 ? 'roll1' : 'roll2';
  if (k === 'down') return A.t < .25 ? 'hit' : 'down';
  if (k === 'dead') return 'faint';
  return { drink: 'drink', whet: 'whet', ears: 'ears', win: 'win' }[k] || 'idle';
}

// ハンターを描く。x,y は足元(投影後の座標)。h はプレイヤーの状態
export function drawHunter(x, y, h, av) {
  const A = h.act, k = A && A.k, pose = poseOf(h);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 18, 7);
  ctx.translate(x, y);
  if (h.face > 0) ctx.scale(-1, 1); // 画像も仮の絵も左向きが基準
  if (h.alpha != null) ctx.globalAlpha = h.alpha;
  // コードで付ける動き(揺れ・回転・倒れ)
  if (k === 'roll') { const p = A.t / A.dur; ctx.translate(0, -30); ctx.rotate(-p * TAU); ctx.scale(.85, .85); ctx.translate(0, 30); }
  else if (k === 'down') { const p = cl(A.t / .3, 0, 1); ctx.rotate(p * 1.25); }
  else if (k === 'dead') ctx.rotate(1.35);
  else if (!A && h.moving) ctx.translate(0, -Math.abs(Math.sin(h.walk * 14)) * 3);
  else if (!A) ctx.scale(1, 1 + Math.sin(performance.now() / 400) * .012);
  if (A && (k === 's1' || k === 's2' || k === 's3' || k === 'chop') && A.t >= A.hit) ctx.rotate(-.08);
  const im = frame(av.id, pose) || (pose.startsWith('walk') ? frame(av.id, 'idle') : null) || frame(av.id, 'idle');
  if (im) {
    const H = 96, W = im.width * H / im.height;
    ctx.drawImage(im, -W / 2, -H, W, H);
  } else {
    drawPlaceholder(h, av);
  }
  if (k === 'charge' && A.lv > 0) {
    ctx.strokeStyle = ['', '#fff6', '#fff', '#ffb030'][A.lv]; ctx.lineWidth = 2 + A.lv;
    ctx.beginPath(); ctx.ellipse(0, -36, 30 + Math.sin(performance.now() / 50) * 2, 42, 0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

// 仮の絵(左向き)。ポーズ画像が届くまでこれで動く
function drawPlaceholder(h, av) {
  const A = h.act, k = A && A.k, w = h.walk * 14;
  const sw = !A && h.moving ? Math.sin(w) * .6 : 0;
  const crouch = k === 'whet' || k === 'charge' ? 6 : 0;
  ctx.translate(0, crouch);
  // 剣の角度(0=右、左向きなので前は π)
  let sa = -1.0, front = false, glow = 0;
  if (k === 's1' || k === 's2' || k === 's3' || k === 'chop') {
    const p = cl((A.t - A.hit * .3) / (A.hit * .9), 0, 1);
    if (k === 's2') sa = -3.5 + p * 1.9; else sa = -1.7 - p * (k === 's3' ? 2.2 : 1.9);
    front = A.t >= A.hit * .6;
  } else if (k === 'charge') { sa = -1.75; glow = A.lv; }
  else if (k === 'whet') { sa = Math.PI; front = true; }
  const leg = (dx, a, c) => {
    ctx.save(); ctx.translate(dx, -30); ctx.rotate(a);
    ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(-4, 0, 8, 26, 3); ctx.fill();
    ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.roundRect(-7, 22, 12, 8, 3); ctx.fill(); ctx.restore();
  };
  const sword = () => {
    ctx.save(); ctx.translate(-2, -50); ctx.rotate(sa);
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(0, -2.5, 12, 5);
    ctx.fillStyle = '#c9a24a'; ctx.fillRect(11, -7, 4, 14);
    ctx.fillStyle = '#e4e8ec'; ctx.strokeStyle = '#5b6670'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(15, -5); ctx.lineTo(62, -4); ctx.lineTo(68, 0); ctx.lineTo(62, 4); ctx.lineTo(15, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (glow) { ctx.fillStyle = ['', '#fff7', '#fffb', '#ffd35a'][glow]; ctx.fillRect(15, -5, 50, 10); }
    ctx.restore();
  };
  // 奥の脚、マント
  leg(4, -sw, '#3b3026');
  const cf = Math.sin(performance.now() / 160 + w) * 3;
  ctx.fillStyle = av.cape; ctx.beginPath(); ctx.moveTo(2, -58); ctx.quadraticCurveTo(18 + cf, -40, 14 + cf, -24); ctx.lineTo(4, -26); ctx.closePath(); ctx.fill();
  if (!front) sword();
  // 胴体
  ctx.fillStyle = av.armor; ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-9, -60, 18, 32, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5a4630'; ctx.fillRect(-9, -36, 18, 4);
  leg(-4, sw, '#4a3c30');
  // 頭
  ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(1, -70, 11, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2d6b8'; ctx.beginPath(); ctx.arc(-4, -69, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2a1c10'; ell(-7, -70, 1.6, 2);
  ctx.fillStyle = av.plume; ctx.beginPath(); ctx.moveTo(4, -80); ctx.quadraticCurveTo(16, -86, 18, -74); ctx.quadraticCurveTo(10, -78, 4, -76); ctx.fill();
  // 腕
  ctx.strokeStyle = av.armor; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, -54);
  if (k === 'drink') ctx.lineTo(-8, -66); else if (k === 'ears') ctx.lineTo(-2, -70); else ctx.lineTo(-2 + Math.cos(sa) * 10, -50 + Math.sin(sa) * 10);
  ctx.stroke();
  if (k === 'drink') { ctx.fillStyle = '#6fd36a'; ell(-10, -68, 3.5, 5); }
  if (front) sword();
}

// ---------- 敵: 岩巨人ゴーレム(パーツと関節) ----------
// 左向きが基準。root は足元。各パーツの関節角度をポーズで決めて描く。
const STONE = '#8d8473', STONE_D = '#5e574b', LINE = '#2f2a22';
function rock(pts, fill) {
  ctx.fillStyle = fill; ctx.strokeStyle = LINE; ctx.lineWidth = 3;
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
}
function cracks(lines, a) {
  ctx.strokeStyle = 'rgba(255,140,40,' + a + ')'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const l of lines) { ctx.beginPath(); l.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
}
const GOLEM = {
  leg(near, a) {
    ctx.save(); ctx.translate(near ? -16 : 20, -62); ctx.rotate(a);
    rock([[-18, -6], [16, -8], [20, 34], [12, 58], [-16, 58], [-20, 30]], near ? STONE : STONE_D);
    rock([[-24, 50], [22, 50], [26, 66], [-26, 66]], near ? '#7a7262' : '#524c42');
    ctx.restore();
  },
  arm(near, a, broken, glow) {
    ctx.save(); ctx.translate(near ? -22 : 14, -74); ctx.rotate(a);
    rock([[-15, -10], [15, -12], [18, 40], [-16, 44]], near ? STONE : STONE_D);
    if (!(near && broken)) {
      rock([[-14, 38], [16, 36], [14, 74], [-12, 76]], near ? '#978e7c' : '#5a5348');
      rock([[-22, 70], [20, 68], [24, 100], [-20, 104]], near ? '#a39a88' : '#625a4e'); // 拳
      if (near) cracks([[[-8, 80], [2, 88], [10, 82]]], glow);
    } else {
      rock([[-14, 38], [14, 36], [8, 50], [0, 44], [-8, 52]], '#978e7c');
      ctx.fillStyle = '#ff8a2a'; ell(0, 42, 7, 3);
    }
    ctx.restore();
  },
  torso(glow) {
    rock([[-58, -10], [-50, -90], [-20, -118], [30, -116], [58, -84], [60, -6], [20, 8], [-30, 8]], STONE);
    rock([[-36, -70], [-14, -96], [18, -90], [22, -58], [-6, -44]], '#a0978a');
    cracks([[[-44, -30], [-24, -44], [-8, -30], [16, -46], [40, -34]], [[-30, -10], [-10, -18], [14, -8]], [[24, -80], [38, -66], [46, -48]]], glow);
  },
  crystal(broken, enr) {
    ctx.save(); ctx.translate(30, -110);
    const c = enr ? '#ff6a4a' : '#b98cff';
    if (!broken) {
      for (const [x, h, a] of [[0, 54, .25], [16, 38, .55], [-14, 34, -.1]]) {
        ctx.save(); ctx.translate(x, 0); ctx.rotate(a);
        ctx.fillStyle = c; ctx.strokeStyle = LINE; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, -h); ctx.lineTo(8, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(0, -h + 8); ctx.lineTo(1, -4); ctx.fill();
        ctx.restore();
      }
    } else {
      ctx.fillStyle = c; ctx.strokeStyle = LINE; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-4, -12); ctx.lineTo(2, -6); ctx.lineTo(8, -14); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  },
  head(a, broken, enr, dead) {
    ctx.save(); ctx.translate(-46, -112); ctx.rotate(a);
    rock([[-30, -4], [-26, -36], [0, -46], [24, -34], [26, 0], [4, 10], [-22, 8]], '#9a917f');
    rock([[-34, -2], [-20, -10], [-4, -6], [-8, 8], [-26, 10]], '#7f776a'); // あご
    const eye = dead ? '#333' : enr ? '#ff3a1a' : '#ffd35a';
    ctx.fillStyle = eye; ell(-16, -20, 5, 3.5);
    ctx.fillStyle = broken ? '#222' : eye; ell(-2, -22, 4.5, 3.2);
    if (!dead) { ctx.fillStyle = enr ? 'rgba(255,60,20,.25)' : 'rgba(255,210,90,.22)'; ell(-9, -21, 16, 8); }
    if (broken) { ctx.strokeStyle = LINE; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-6, -44); ctx.lineTo(2, -30); ctx.lineTo(-4, -18); ctx.lineTo(6, -8); ctx.stroke(); }
    ctx.restore();
  },
};

// ゴーレムのポーズを決める(m: モンスターの表示用の状態)
function golemPose(m, now) {
  const p = { dx: 0, dy: 0, rot: 0, torso: 0, head: 0, nArm: .15, fArm: -.1, nLeg: 0, fLeg: 0, flipX: 1 };
  const A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 500);
  p.dy = br * 2; p.nArm += br * .04; p.fArm -= br * .04;
  if (m.moving) { const s = Math.sin(m.legT * .5); p.nLeg = s * .45; p.fLeg = -s * .45; p.nArm = -s * .35; p.fArm = s * .35; p.dy = -Math.abs(s) * 5; }
  if (m.mode === 'flinch') { p.torso = .2; p.head = .3; p.dx = 8; }
  if (m.mode === 'stun') { p.head = Math.sin(now / 150) * .25; p.torso = Math.sin(now / 300) * .08; }
  if (m.mode === 'dead') { p.rot = cl(m.deadT / 1, 0, 1) * 1.45; p.head = .4; p.nArm = .8; }
  if (A) {
    const t = A.t;
    if (A.k === 'bite') { // 殴りつけ
      const T = .6 * w;
      if (t < T) { p.nArm = .2 + 1.6 * (t / T); p.torso = .15 * (t / T); p.dx = 6 * (t / T); }
      else { const q = cl((t - T) / .15, 0, 1); p.nArm = 1.8 - 3.6 * q; p.torso = .15 - .35 * q; p.dx = -18 * q; }
    } else if (A.k === 'tail') { // ぶん回し(横回転)
      const T = .55 * w;
      p.nArm = -1.5; p.fArm = 1.3;
      if (t >= T && t < T + .55) p.flipX = Math.cos((t - T) / .55 * TAU);
      else if (t < T) { p.torso = -.1; p.dy = 4; }
    } else if (A.k === 'rush') { // 体当たり
      const T = .85 * w;
      if (t < T) { p.torso = -.35 * Math.min(1, t / .3); p.dy = 10; p.nArm = .9; p.fArm = .9; }
      else { p.torso = -.4; const s = Math.sin(t * 22); p.nLeg = s * .7; p.fLeg = -s * .7; p.nArm = 1.1; p.fArm = 1.1; }
    } else if (A.k === 'stone') { // 岩投げ
      const T = .7 * w;
      if (t < T) { const q = t / T; p.nArm = 3 * q; p.fArm = 2.8 * q; p.torso = .15 * q; p.dy = -6 * q; }
      else { const q = cl((t - T) / .2, 0, 1); p.nArm = 3 - 3.6 * q; p.fArm = 2.8 - 3.4 * q; p.torso = .15 - .35 * q; }
    } else if (A.k === 'roar') {
      const q = cl(t / .35, 0, 1); p.head = .45 * q; p.torso = .12 * q; p.nArm = 1.3 * q; p.fArm = 1.1 * q;
      if (t > .35 && t < 1.4) p.dx = (Math.random() - .5) * 4;
    }
  }
  return p;
}

// ゴーレムを描く。x,y は足元(投影後の座標)
export function drawGolem(x, y, m, now) {
  const p = golemPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead';
  const glow = dead ? 0 : enr ? .6 + .3 * Math.sin(now / 120) : .3;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 80, 20);
  if (enr && !dead) { ctx.fillStyle = 'rgba(255,60,20,' + (.12 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 110, 30); }
  ctx.translate(x, y);
  ctx.scale((m.face > 0 ? -1 : 1) * p.flipX, 1);
  ctx.translate(p.dx, p.dy); ctx.rotate(p.rot);
  if (dead) ctx.globalAlpha = .9;
  if (m.hitT > 0) ctx.filter = 'brightness(1.6)';
  GOLEM.leg(false, p.fLeg);
  ctx.save(); ctx.translate(0, -62); ctx.rotate(-p.torso); ctx.translate(0, 62);
  ctx.save(); ctx.translate(0, -62); GOLEM.arm(false, p.fArm, false, glow); ctx.restore();
  ctx.save(); ctx.translate(0, -62); GOLEM.torso(glow); ctx.restore();
  ctx.save(); ctx.translate(0, -62); GOLEM.crystal(m.broken.crystal, enr); ctx.restore();
  ctx.save(); ctx.translate(0, -62); GOLEM.head(-p.head, m.broken.head, enr, dead); ctx.restore();
  ctx.restore();
  GOLEM.leg(true, p.nLeg);
  ctx.save(); ctx.translate(0, -62); ctx.rotate(-p.torso); ctx.translate(0, 62);
  ctx.translate(0, -62); GOLEM.arm(true, p.nArm, m.broken.arm, glow);
  ctx.restore();
  ctx.filter = 'none';
  if (m.mode === 'stun') {
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 3; i++) { const a = now / 250 + i * TAU / 3; ell(-46 + Math.cos(a) * 30, -190 + Math.sin(a) * 9, 5, 5); }
  }
  ctx.restore();
}

// ゴーレムの当たり判定の部位(上から見た平面)。face の向き a と位置から計算
export const GOLEM_PARTS = {
  head: { label: '頭部', mult: 1.45, brk: 320, drop: null, pr: 4 },
  arm: { label: '剛腕', mult: 1.15, brk: 300, drop: '岩巨人の剛腕', pr: 3 },
  crystal: { label: '背中の魔晶石', mult: 1.25, brk: 260, drop: '背中の魔晶石', pr: 2 },
  body: { label: '胴体', mult: 1, pr: 1 },
};
export function golemHitParts(m) {
  const c = Math.cos(m.a), s = Math.sin(m.a), pt = (f, side, r, k) => ({ x: m.x + c * f - s * side, y: m.y + s * f + c * side, r, k });
  return [pt(0, 0, 56, 'body'), pt(46, 0, 30, 'head'), pt(8, 52, 26, 'arm'), pt(8, -52, 26, 'arm'), pt(-48, 0, 28, 'crystal')];
}
