// 狩りの場面。ソロでもマルチでも動く。
// マルチでは部屋主(ホスト)がモンスターを計算し、他の人にはその状態を送る。
// 自分のハンターの当たり判定は各自のブラウザで行う。
import { $, ctx, TAU, YS, V, cl, ad, ell, fmt, seeded, inp, running, K, say, clearLog, FX, resetFX, burst, num, stepFX,
  drawFXGround, drawFXAir, follow, beginWorld, view, nameTag } from './core.js';
import { drawHunter, drawGolem, golemHitParts, GOLEM_PARTS } from './sprites.js';
import { aimFrom } from './controls.js';
import { sfx } from './audio.js';
import { gear, MAT, atkOf, totalDef, lookOf, gearOf } from './data.js';

const W = 2400, H = 1600, CAMP = { x: 210, y: 300 };
const SL = {
  s1: { dur: .4, hit: .14, dmg: 16, rng: 74, arc: 2.1, lg: 55 },
  s2: { dur: .4, hit: .14, dmg: 18, rng: 74, arc: 2.1, lg: 55 },
  s3: { dur: .62, hit: .25, dmg: 32, rng: 84, arc: 2.7, lg: 85 },
  chop: { dur: .7, hit: .27, dmg: [36, 58, 84, 118], rng: 92, arc: 1.7, lg: 45 },
};

let P, M, G, net = null, rocks = [], tufts = [], patches = [], trees = [], remotes = new Map();
let onEnd = () => {};
const auth = () => !net || net.isHost; // モンスターを計算する側か

// ---------- 開始 ----------
export function startHunt(o) {
  net = o.net || null; onEnd = o.onEnd;
  const rnd = seeded(o.seed || 11);
  rocks = []; let tries = 0;
  while (rocks.length < 13 && tries++ < 5000) {
    const r = { x: 160 + rnd() * (W - 320), y: 160 + rnd() * (H - 320), r: 34 + rnd() * 36 };
    if (Math.hypot(r.x - CAMP.x, r.y - CAMP.y) < 340 || Math.hypot(r.x - 1400, r.y - 850) < 260) continue;
    if (rocks.some(q => Math.hypot(q.x - r.x, q.y - r.y) < q.r + r.r + 130)) continue;
    r.v = Array.from({ length: 9 }, () => .82 + rnd() * .3); rocks.push(r);
  }
  tufts = Array.from({ length: 800 }, () => ({ x: rnd() * W, y: rnd() * H, s: 4 + rnd() * 6 }));
  patches = Array.from({ length: 12 }, () => ({ x: rnd() * W, y: rnd() * H, rx: 90 + rnd() * 200, ry: 60 + rnd() * 120 }));
  trees = [];
  for (let x = -20; x <= W + 20; x += 70) trees.push({ x: x + rnd() * 20, y: -20 + rnd() * 30, r: 46 + rnd() * 20 }, { x: x + rnd() * 20, y: H + 20 - rnd() * 30, r: 46 + rnd() * 20 });
  for (let y = 50; y <= H - 50; y += 70) trees.push({ x: -20 + rnd() * 30, y: y + rnd() * 20, r: 46 + rnd() * 20 }, { x: W + 20 - rnd() * 30, y: y + rnd() * 20, r: 46 + rnd() * 20 });
  const s = o.save.stats, wpn = gear(s.equip.w);
  const slot = o.slot || 0;
  P = { x: CAMP.x + (slot % 4) * 30, y: CAMP.y + Math.floor(slot / 4) * 30, r: 15, a: 0, face: 1, hp: 100, red: 0, st: 100, sh: 100,
    pot: 10, potG: s.potG, act: null, inv: 0, buf: null, walk: 0, moving: false,
    atk: atkOf(wpn, s.lv[wpn.id]), def: totalDef(s), name: o.name, look: lookOf(s.ap, gearOf(s)) };
  M = { x: 1400, y: 850, r: 52, a: Math.PI, face: -1, hp: 3600 * (net ? 1 + .35 * (o.party - 1) : 1), max: 0, mode: 'idle', t: 1, atk: null, atkId: 0,
    fl: 0, stun: 0, enr: 0, calm: 0, limp: 0, seen: 0, legT: 0, wa: Math.PI, moving: false, hitT: 0, deadT: 0,
    dmg: { head: 0, arm: 0, crystal: 0 }, broken: { head: 0, arm: 0, crystal: 0 } };
  M.max = M.hp;
  G = { state: 'play', time: 0, limit: o.quest.limit, quest: o.quest, carts: 0, stones: [], drops: [], dodge: 0, carved: [],
    endT: 0, warnSh: 0, sendT: 0, mTarget: null, struck: -1, result: null };
  remotes = new Map();
  resetFX(); clearLog();
  follow(P.x, P.y, W, H, true);
  if (net) {
    net.on('pst', (m, from) => { if (net.isHost) upRemote(from, m); });
    net.on('snap', m => { if (!net.isHost) applySnap(m); });
    net.on('hit', (m, from) => { if (net.isHost) applyHit(m.k, m.d, m.lv, m.sk, from); });
    net.on('strike', m => { if (!net.isHost) checkStrike(m); });
    net.on('stones', m => { if (!net.isHost) addStones(m); });
    net.on('say', m => { if (!net.isHost) { const t = String(m.msg).slice(0, 60); say(t); if (/破壊/.test(t)) sfx('break'); } });
    net.on('drop', m => { if (!net.isHost) G.drops.push(m); });
    net.on('faint', () => { if (net.isHost) addCart(); });
    net.on('end', m => { if (!net.isHost) finish(m); });
    net.on('peerleft', id => { remotes.delete(id); });
  }
  say(o.quest.name + ' 開始!');
}

// ---------- 入力 ----------
function act(k, o) { P.act = Object.assign({ k, t: 0, dur: 1 }, SL[k] || {}, o || {}); }
// 攻撃の向き: マウス/右スティックの向き → 無ければ移動の向き
function faceInput() { const am = aimFrom(P.x, P.y); if (am != null) { P.a = am; return; } const v = inp(); if (v.l > .2) P.a = Math.atan2(v.y, v.x); }
export function huntPress(k) {
  const A = P.act, v = inp();
  if (G.state !== 'play' || P.hp <= 0) return;
  const can = A && (SL[A.k] && A.t > A.hit + .03 || A.k === 'charge');
  if (k === 'roll') {
    if (A && !can) { if (SL[A.k]) P.buf = 'roll'; return; }
    if (P.st < 15) return; P.st -= 20;
    const a = v.l > .2 ? Math.atan2(v.y, v.x) : P.a; P.a = a; act('roll', { dur: .48, a }); P.buf = null; sfx('roll'); return;
  }
  if (k === 'atk') {
    if (!A) { faceInput(); act('s1'); }
    else if (/^s[123]$/.test(A.k) && A.t > A.hit * .5) P.buf = A.k === 's1' ? 's2' : A.k === 's2' ? 's3' : 's1';
    return;
  }
  if (A) return;
  if (k === 'charge') { faceInput(); act('charge', { dur: 99, lv: 0 }); }
  else if (k === 'drink') { if (P.pot <= 0) { say('ポーションがない!'); return; } P.pot--; act('drink', { dur: 1.1, heal: 40 }); }
  else if (k === 'drinkG') { if (P.potG <= 0) { say('ハイポーションがない!'); return; } P.potG--; act('drink', { dur: 1.1, heal: 75 }); }
  else if (k === 'whet') act('whet', { dur: 1.8 });
}
export function huntRelease(k) { if (k === 'charge' && P.act && P.act.k === 'charge') act('chop', { lv: P.act.lv }); }

// ---------- 当たり判定・ダメージ ----------
const hitParts = () => golemHitParts(M);
function swing(rng, arc, dmg, lv, k) {
  FX.arcs.push({ x: P.x, y: P.y, a: P.a, arc, r: rng, t: 0, big: k === 'chop', gold: k === 'chop' && lv === 3 });
  sfx(k === 'chop' || k === 's3' ? 'bigswing' : 'swing');
  if (M.mode === 'dead') return;
  let best = null;
  for (const q of hitParts()) {
    const dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy);
    if (d > rng + q.r) continue;
    if (d > q.r && Math.abs(ad(Math.atan2(dy, dx), P.a)) > arc / 2 + Math.asin(Math.min(1, q.r / d))) continue;
    const pr = GOLEM_PARTS[q.k].pr; if (!best || pr > best.pr) best = Object.assign({ pr }, q);
  }
  if (!best) return;
  const sm = P.sh > 70 ? 1.2 : P.sh > 40 ? 1.05 : P.sh > 15 ? .9 : .6;
  const mul = GOLEM_PARTS[best.k].mult * (M.mode === 'stun' ? 1.15 : 1);
  const d = Math.round(dmg * P.atk * sm * mul * (.92 + Math.random() * .16));
  P.sh = Math.max(0, P.sh - 1.5);
  num(best.x, best.y, 90, d, best.k === 'head');
  FX.hitstop = .045 + lv * .03; FX.shake = Math.max(FX.shake, 3 + lv * 3);
  burst(best.x, best.y, 90, 6 + lv * 3, best.k === 'head' ? '#ffb347' : '#f4ead6', 220);
  M.hitT = .08; sfx(lv >= 2 || k === 'chop' ? 'heavy' : 'hit');
  if (P.sh <= 15 && !G.warnSh) { G.warnSh = 1; say('切れ味が落ちている — 砥石で研ごう'); }
  if (auth()) applyHit(best.k, d, lv, k, null);
  else net.send({ t: 'hit', k: best.k, d, lv, sk: k });
}
function announce(msg) { say(msg); if (/破壊/.test(msg)) sfx('break'); if (net && net.isHost) net.broadcast({ t: 'say', msg }); }
// モンスターにダメージを与える(ホストのみ)
function applyHit(k, d, lv, sk) {
  if (M.mode === 'dead' || !GOLEM_PARTS[k]) return;
  d = cl(d | 0, 0, 2000);
  M.hp -= d; M.hitT = .08;
  if (!M.seen) { M.seen = 1; matk('roar'); }
  const part = GOLEM_PARTS[k];
  if (part.brk && !M.broken[k]) {
    M.dmg[k] += d;
    if (M.dmg[k] >= part.brk) {
      M.broken[k] = 1; announce(part.label + 'を破壊した!'); stagger(1.5);
      if (part.drop) { const dr = { x: M.x + (Math.random() - .5) * 120, y: M.y + 60 + Math.random() * 40, item: part.drop }; G.drops.push(dr); if (net) net.broadcast({ t: 'drop', ...dr }); }
    }
  }
  if (k === 'head') { M.stun += sk === 'chop' ? lv * 12 : sk === 's3' ? 6 : 2; if (M.stun >= 100 && M.mode !== 'stun') { M.stun = 0; M.mode = 'stun'; M.t = 5; M.atk = null; announce('ゴーレムがめまいを起こした!'); } }
  M.fl += d; if (M.fl >= 300) { M.fl = 0; if (M.mode !== 'stun') stagger(1); }
  if (M.enr <= 0) { M.calm += d; if (M.calm >= 750 && M.mode !== 'stun') { M.calm = 0; M.enr = 28; matk('roar'); announce('ゴーレムが怒り状態になった!'); } }
  if (M.hp <= 0) { M.hp = 0; M.mode = 'dead'; M.atk = null; announce('ゴーレムを討伐した!'); G.endT = 3.2; FX.shake = 12; G.stones = []; }
  else if (!M.limp && M.hp < M.max * .2) { M.limp = 1; announce('ゴーレムが足を引きずっている…'); }
}
function stagger(t) { if (M.mode === 'dead') return; M.mode = 'flinch'; M.t = t; M.atk = null; }
function matk(k) { M.mode = 'atk'; M.atk = { k, t: 0, done: 0 }; M.atkId++; }

// 自分のハンターが攻撃を受ける
function hurt(d, kb, sx, sy) {
  const A = P.act;
  if (P.inv > 0 || P.hp <= 0 || G.state !== 'play' || M.mode === 'dead') return;
  if (A && A.k === 'roll' && A.t > .03 && A.t < .33) { if (!A.ev) { A.ev = 1; G.dodge++; } return; }
  d = Math.round(d * (M.enr > 0 ? 1.15 : 1) * (1 - P.def));
  P.hp -= d; P.red = Math.min(P.red + d * .5, Math.max(0, 100 - P.hp)); P.inv = .9; sfx('hurt');
  FX.shake = Math.max(FX.shake, 9); FX.flash = .3; P.buf = null;
  const a = Math.atan2(P.y - sy, P.x - sx);
  if (P.hp <= 0) {
    P.hp = 0; P.red = 0; P.act = { k: 'dead', t: 0, dur: 2.4 }; say('力尽きました');
    if (auth()) addCart(); else net.send({ t: 'faint' });
    return;
  }
  P.act = { k: 'down', t: 0, dur: .7, vx: Math.cos(a) * kb, vy: Math.sin(a) * kb };
}
function addCart() {
  G.carts++; announce('力尽きた ハンターがいる (' + G.carts + '/3)');
  if (G.carts >= 3) endQuest(false, '3回力尽きました');
}

// ホストから届いた攻撃(自分に当たるか確かめる)
function checkStrike(m) {
  const d = Math.hypot(P.x - m.x, P.y - m.y);
  if (m.kind === 'bite') { if (d < 64) hurt(24, 260, M.x, M.y); }
  else if (m.kind === 'tail') { if (Math.hypot(P.x - M.x, P.y - M.y) < m.r) hurt(26, 320, M.x, M.y); }
  else if (m.kind === 'roar') { sfx('roar'); const pa = P.act; if (d < 430 && P.hp > 0 && !(pa && (pa.k === 'roll' || pa.k === 'down' || pa.k === 'dead'))) { P.act = { k: 'ears', t: 0, dur: 1.3 }; P.buf = null; } }
}
function strike(kind, x, y, r) {
  const m = { kind, x, y, r }; checkStrike(m);
  if (net && net.isHost) net.broadcast({ t: 'strike', ...m });
}
function addStones(m) {
  for (const s of m.list) G.stones.push({ sx: m.sx, sy: m.sy, x: s.x, y: s.y, t: -s.d, land: 1.15 });
}

// ---------- 更新: 自分のハンター ----------
function upP(dt) {
  const v = inp(), A = P.act;
  if (P.inv > 0) P.inv -= dt;
  if (P.red > 0 && P.hp > 0) { const g = Math.min(P.red, 3.5 * dt); P.red -= g; P.hp = Math.min(100, P.hp + g); }
  P.moving = false;
  if (!A) {
    const run = running() && v.l > .1 && P.st > 1, sp = run ? 250 : 165;
    P.x += v.x * sp * dt; P.y += v.y * sp * dt;
    if (v.l > .1) { P.a = Math.atan2(v.y, v.x); P.walk += dt * v.l * (run ? 1.5 : 1); P.moving = true; }
    P.st = run ? P.st - 20 * dt : Math.min(100, P.st + 30 * dt);
  } else {
    A.t += dt; const k = A.k;
    if (k !== 'roll') P.st = Math.min(100, P.st + 14 * dt);
    if (k === 'roll') { const s = 520 * (1 - A.t / A.dur); P.x += Math.cos(A.a) * s * dt; P.y += Math.sin(A.a) * s * dt; }
    else if (SL[k]) {
      if (A.t < A.hit) { P.x += Math.cos(P.a) * A.lg / A.hit * dt; P.y += Math.sin(P.a) * A.lg / A.hit * dt; }
      if (A.t >= A.hit && !A.done) { A.done = 1; swing(A.rng, A.arc, k === 'chop' ? A.dmg[A.lv] : A.dmg, k === 'chop' ? A.lv : 0, k); }
    } else if (k === 'charge') {
      const lv = Math.min(3, Math.floor(A.t / .55));
      if (lv > A.lv) { A.lv = lv; burst(P.x, P.y, 50, 8 + lv * 3, lv === 3 ? '#ffd35a' : '#fff', 130); sfx('charge', lv); }
      const am = aimFrom(P.x, P.y), ta = am != null ? am : v.l > .2 ? Math.atan2(v.y, v.x) : null;
      if (ta != null) P.a += cl(ad(ta, P.a), -3 * dt, 3 * dt);
      if (A.t > 2.4) act('chop', { lv: A.lv });
    } else if (k === 'drink') {
      P.x += v.x * 55 * dt; P.y += v.y * 55 * dt;
      if (A.t >= A.dur) { P.hp = Math.min(100, P.hp + A.heal); P.red = Math.max(0, P.red - A.heal); burst(P.x, P.y, 40, 14, '#7fe07a', 90); sfx('potion'); }
    } else if (k === 'whet') { if (A.t >= A.dur) { P.sh = 100; G.warnSh = 0; say('切れ味が回復した'); burst(P.x, P.y, 30, 10, '#fff', 90); } }
    else if (k === 'down') { const f = Math.pow(.02, dt); P.x += A.vx * dt; P.y += A.vy * dt; A.vx *= f; A.vy *= f; }
    else if (k === 'dead' && A.t >= A.dur) {
      if (G.state !== 'play') return;
      Object.assign(P, { x: CAMP.x, y: CAMP.y, hp: 100, red: 0, st: 100, inv: 2, act: null, buf: null }); say('ベースキャンプから再出発');
    }
    if (P.act === A && A.t >= A.dur) { P.act = null; const b = P.buf; P.buf = null; if (b === 'roll') huntPress('roll'); else if (b) { faceInput(); act(b); } }
    else if (P.act === A && P.buf && SL[k] && A.t > A.dur * .72) { const b = P.buf; P.buf = null; P.act = null; if (b === 'roll') huntPress('roll'); else { faceInput(); act(b); } }
  }
  const am = !P.act ? aimFrom(P.x, P.y) : null;
  if (am != null) { P.aim = am; if (Math.abs(Math.cos(am)) > .15) P.face = Math.cos(am) > 0 ? 1 : -1; }
  else { P.aim = null; if (Math.abs(Math.cos(P.a)) > .2) P.face = Math.cos(P.a) > 0 ? 1 : -1; }
  pushOut(P, 40);
}
function pushOut(e, m) {
  let hit = false;
  for (const o of rocks) { const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy), mm = o.r * .95 + e.r; if (d < mm && d > 0) { e.x = o.x + dx / d * mm; e.y = o.y + dy / d * mm; hit = true; } }
  e.x = cl(e.x, m, W - m); e.y = cl(e.y, m, H - m); return hit;
}

// ---------- 更新: モンスター(ホストのみ) ----------
function endA() { M.mode = 'idle'; M.atk = null; M.t = (M.enr > 0 ? .35 : .8) + Math.random() * .7; }
function choose(d, toP) {
  const r = Math.random(), fac = Math.abs(ad(toP, M.a)) < .7;
  if (d > 420) { if (r < .45) matk('rush'); else if (r < .75) matk('stone'); else { M.mode = 'move'; M.t = 1.8; } }
  else if (d < 170) { if (!fac && r < .6 || r < .3) matk('tail'); else if (r < .75) matk('bite'); else matk(r < .88 ? 'stone' : 'rush'); }
  else { if (r < .4) { M.mode = 'move'; M.t = 1.1; } else if (r < .65) matk('rush'); else if (r < .85) matk('stone'); else matk('bite'); }
}
// 一番近い、生きているハンターを狙う
function target() {
  let best = P.hp > 0 ? P : null, bd = best ? Math.hypot(P.x - M.x, P.y - M.y) : 1e9;
  for (const r of remotes.values()) { if (r.hp <= 0) continue; const d = Math.hypot(r.x - M.x, r.y - M.y); if (d < bd) { bd = d; best = r; } }
  return best;
}
function upM(dt) {
  if (M.hitT > 0) M.hitT -= dt;
  if (M.mode === 'dead') { M.deadT += dt; return; }
  if (M.enr > 0) M.enr -= dt;
  const f = M.enr > 0 ? 1.3 : 1, sp = f * (M.limp ? .8 : 1), w = M.enr > 0 ? .72 : 1;
  const T = target(), tx = T ? T.x : M.x + Math.cos(M.wa) * 100, ty = T ? T.y : M.y + Math.sin(M.wa) * 100;
  const dx = tx - M.x, dy = ty - M.y, d = Math.hypot(dx, dy), toP = Math.atan2(dy, dx);
  const turn = (t, r) => { M.a += cl(ad(t, M.a), -r * dt, r * dt); };
  const fwd = s => { M.x += Math.cos(M.a) * s * dt; M.y += Math.sin(M.a) * s * dt; M.legT += dt * s / 40; M.moving = true; };
  M.moving = false;
  if (M.mode === 'flinch' || M.mode === 'stun') { M.t -= dt; if (M.t <= 0) { M.mode = 'idle'; M.t = .3; } }
  else if (M.mode === 'idle') {
    if (!M.seen || !T) { M.t -= dt; if (M.t <= 0) { M.wa = Math.random() * TAU; M.t = 2 + Math.random() * 2; } turn(M.wa, 1); fwd(45); if (!M.seen && T && d < 460) { M.seen = 1; matk('roar'); } }
    else { turn(toP, 2 * f); M.t -= dt; if (M.t <= 0) choose(d, toP); }
  } else if (M.mode === 'move') { turn(toP, 2.4 * f); fwd(140 * sp); M.t -= dt; if (d < 160 || M.t <= 0) choose(d, toP); }
  else if (M.mode === 'atk') {
    const A = M.atk; A.t += dt;
    if (A.k === 'roar') { if (A.t > .35 && !A.done) { A.done = 1; FX.rings.push({ x: M.x, y: M.y, t: 0 }); FX.shake = 8; strike('roar', M.x, M.y, 0); } if (A.t > 1.7) endA(); }
    else if (A.k === 'bite') {
      const t0 = .6 * w;
      if (A.t < t0) turn(toP, 3 * f);
      else { if (A.t < t0 + .2) fwd(260); if (!A.done) { A.done = 1; strike('bite', M.x + Math.cos(M.a) * 80, M.y + Math.sin(M.a) * 80, 0); burst(M.x + Math.cos(M.a) * 90, M.y + Math.sin(M.a) * 90, 20, 12, '#a8977c', 180); } if (A.t > t0 + .55) endA(); }
    } else if (A.k === 'tail') {
      const t0 = .55 * w, S = .55;
      if (A.t >= t0 && A.t < t0 + S) { M.a += TAU / S * dt; if (!A.done) { A.done = 1; strike('tail', M.x, M.y, M.broken.arm ? 140 : 175); } }
      else if (A.t > t0 + S + .45) endA();
    } else if (A.k === 'rush') {
      const t0 = .85 * w;
      if (A.t < t0) { turn(toP, 3.5 * f); A.dir = M.a; }
      else if (A.t < t0 + 1.15) {
        M.a = A.dir; fwd(620 * sp);
        if (rocks.some(o => Math.hypot(o.x - M.x, o.y - M.y) < o.r + M.r * .8)) {
          pushOut(M, 70); FX.shake = 10; burst(M.x + Math.cos(M.a) * 60, M.y + Math.sin(M.a) * 60, 40, 18, '#b9a98f', 260);
          announce('ゴーレムが岩に激突した!'); stagger(1.8); return;
        }
        if (M.x < 80 || M.x > W - 80 || M.y < 80 || M.y > H - 80) A.t = Math.max(A.t, t0 + 1.15);
      } else if (A.t < t0 + 1.5) fwd(200 * (t0 + 1.5 - A.t)); else endA();
    } else if (A.k === 'stone') {
      const t0 = .7 * w;
      if (A.t < t0) turn(toP, 2.5);
      else if (!A.done) {
        A.done = 1; const n = M.enr > 0 ? 5 : 3, list = [];
        for (let i = 0; i < n; i++) { const r = i ? 80 + Math.random() * 150 : 0, a = Math.random() * TAU; list.push({ x: cl(tx + Math.cos(a) * r, 60, W - 60), y: cl(ty + Math.sin(a) * r, 60, H - 60), d: i * .12 }); }
        const m = { list, sx: M.x, sy: M.y }; addStones(m); if (net && net.isHost) net.broadcast({ t: 'stones', ...m });
        FX.shake = 6; burst(M.x, M.y, 10, 14, '#a8977c', 160);
      }
      if (A.t > t0 + .7) endA();
    }
  }
  if (Math.abs(Math.cos(M.a)) > .25) M.face = Math.cos(M.a) > 0 ? 1 : -1;
  pushOut(M, 70);
}
// 体当たりの接触判定(各自)
function rushContact() {
  const A = M.atk; if (!A || A.k !== 'rush' || M.mode !== 'atk') return;
  const t0 = .85 * (M.enr > 0 ? .72 : 1);
  if (A.t >= t0 && A.t < t0 + 1.15 && G.struck !== M.atkId && Math.hypot(P.x - M.x, P.y - M.y) < M.r + P.r + 14) { G.struck = M.atkId; hurt(32, 480, M.x, M.y); }
}

// ---------- マルチ: 同期 ----------
function myState() { const A = P.act; return { x: Math.round(P.x), y: Math.round(P.y), a: +P.a.toFixed(2), f: P.face, k: A ? A.k : '', at: A ? +A.t.toFixed(2) : 0, lv: A && A.lv || 0, hp: Math.round(P.hp), mv: P.moving ? 1 : 0 }; }
function upRemote(id, m) {
  let r = remotes.get(id);
  if (!r) { const pl = net.players.get(id) || {}; r = { id, x: m.x, y: m.y, walk: 0, name: pl.name || 'ハンター', look: lookOf(pl.ap, pl.gear) }; remotes.set(id, r); }
  Object.assign(r, { tx: m.x, ty: m.y, a: m.a, face: m.f, hp: m.hp, moving: !!m.mv, act: m.k ? { k: m.k, t: m.at, lv: m.lv, dur: 1, hit: (SL[m.k] || {}).hit || 0 } : null });
}
function snapshot() {
  const A = M.atk;
  const ps = [{ id: net.myId, ...myState() }];
  for (const r of remotes.values()) ps.push({ id: r.id, x: Math.round(r.tx), y: Math.round(r.ty), a: r.a, f: r.face, k: r.act ? r.act.k : '', at: r.act ? r.act.t : 0, lv: r.act ? r.act.lv : 0, hp: r.hp, mv: r.moving ? 1 : 0 });
  return { t: 'snap', time: +G.time.toFixed(1), carts: G.carts, ps,
    m: { x: Math.round(M.x), y: Math.round(M.y), a: +M.a.toFixed(2), f: M.face, mode: M.mode, ak: A ? A.k : '', at: A ? +A.t.toFixed(2) : 0, id: M.atkId,
      enr: +M.enr.toFixed(1), br: M.broken, mv: M.moving ? 1 : 0, hp: M.hp > 0 ? 1 : 0, dt: +M.deadT.toFixed(1) } };
}
function applySnap(s) {
  G.time = s.time; G.carts = s.carts;
  const m = s.m;
  M.tx = m.x; M.ty = m.y; M.ta = m.a; M.face = m.f; M.mode = m.mode; M.enr = m.enr; M.broken = m.br; M.moving = !!m.mv; M.deadT = m.dt;
  if (m.ak) { if (!M.atk || M.atkId !== m.id) M.atk = { k: m.ak, t: m.at }; else M.atk.t = Math.max(M.atk.t, m.at); M.atkId = m.id; } else M.atk = null;
  if (!m.hp && M.mode !== 'dead') M.mode = 'dead';
  const seen = new Set();
  for (const p of s.ps) { if (p.id === net.myId) continue; seen.add(p.id); upRemote(p.id, p); }
  for (const id of [...remotes.keys()]) if (!seen.has(id)) remotes.delete(id);
}
function syncStep(dt) {
  if (!net) return;
  G.sendT -= dt;
  if (G.sendT <= 0) {
    G.sendT = 1 / 12;
    if (net.isHost) net.broadcast(snapshot()); else net.send({ t: 'pst', ...myState() });
  }
  // 見た目のなめらか補間
  for (const r of remotes.values()) {
    const d = Math.hypot(r.tx - r.x, r.ty - r.y);
    if (d > 300) { r.x = r.tx; r.y = r.ty; } else { r.x += (r.tx - r.x) * Math.min(1, dt * 12); r.y += (r.ty - r.y) * Math.min(1, dt * 12); }
    if (r.moving) r.walk += dt; if (r.act) r.act.t += dt;
  }
  if (!net.isHost && M.tx != null) {
    const d = Math.hypot(M.tx - M.x, M.ty - M.y);
    if (d > 400) { M.x = M.tx; M.y = M.ty; } else { M.x += (M.tx - M.x) * Math.min(1, dt * 10); M.y += (M.ty - M.y) * Math.min(1, dt * 10); }
    M.a += ad(M.ta, M.a) * Math.min(1, dt * 10);
    if (M.moving) M.legT += dt * 3.5; if (M.atk) M.atk.t += dt; if (M.mode === 'dead') M.deadT += dt;
    if (M.hitT > 0) M.hitT -= dt;
  }
}

// ---------- 終了 ----------
function endQuest(clear, why) {
  if (G.result) return;
  const m = { t: 'end', clear, why: why || '', time: +G.time.toFixed(1), br: M.broken, carts: G.carts };
  if (net && net.isHost) net.broadcast(m);
  finish(m);
}
function finish(m) {
  if (G.result) return;
  G.state = 'over'; P.act = P.hp > 0 && m.clear ? { k: 'win', t: 0, dur: 99 } : P.act; sfx(m.clear ? 'clear' : 'fail');
  const rw = [];
  if (m.clear) {
    rw.push([MAT.shard, 2 + Math.floor(Math.random() * 3)], [MAT.shell, 1 + Math.floor(Math.random() * 2)], [MAT.core, Math.random() < .5 ? 1 : 0]);
    if (m.br.head) rw.push([MAT.head, 1]);
    if (Math.random() < .08) rw.push([MAT.gem, 1]);
    for (const it of G.carved) rw.push([it, 1]);
  }
  G.result = { clear: m.clear, why: m.why, time: m.time, broken: m.br, carts: m.carts, dodge: G.dodge,
    items: rw.filter(r => r[1] > 0), zenny: m.clear ? G.quest.reward : 0, potG: P.potG };
  setTimeout(() => onEnd(G.result), m.clear ? 1500 : 600);
}

// ---------- 1フレーム ----------
export function stepHunt(dt) {
  if (FX.hitstop > 0) { FX.hitstop -= dt; return; }
  if (G.state === 'play') G.time += dt;
  upP(dt);
  if (auth()) upM(dt); else rushContact();
  if (auth()) rushContact();
  for (const s of G.stones) {
    s.t += dt;
    if (s.t >= s.land && !s.hit) { s.hit = 1; burst(s.x, s.y, 0, 14, '#a8977c', 200); const d = Math.hypot(P.x - s.x, P.y - s.y); if (d < 700) sfx('stone'); if (d < 54) hurt(26, 300, s.x, s.y); if (d < 320) FX.shake = Math.max(FX.shake, 5); }
  }
  G.stones = G.stones.filter(s => s.t < s.land + .35);
  for (const d of G.drops) if (!d.got && P.hp > 0 && Math.hypot(P.x - d.x, P.y - d.y) < 45) { d.got = 1; G.carved.push(d.item); say('剥ぎ取り: ' + d.item + 'を入手した'); burst(d.x, d.y, 10, 12, '#ffd35a', 90); }
  stepFX(dt);
  syncStep(dt);
  if (auth() && G.state === 'play') {
    if (G.endT > 0) { G.endT -= dt; if (G.endT <= 0) endQuest(true); }
    else if (G.time >= G.limit) endQuest(false, '時間切れです');
  }
  follow(P.x, P.y, W, H);
}

// ---------- 描画 ----------
function rockPath(o, cx, cy, s) { ctx.beginPath(); o.v.forEach((m, i) => { const a = i / o.v.length * TAU, x = cx + Math.cos(a) * o.r * m * s, y = cy + Math.sin(a) * o.r * m * s * .8; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); }
function drawRock(o) {
  const y = o.y * YS;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ell(o.x + 6, y + 4, o.r * 1.05, o.r * .45);
  const cy = y - o.r * .55, g = ctx.createLinearGradient(0, cy - o.r, 0, cy + o.r);
  g.addColorStop(0, '#b4ab9a'); g.addColorStop(1, '#5f584c');
  ctx.fillStyle = g; ctx.strokeStyle = '#3e382f'; ctx.lineWidth = 2; rockPath(o, o.x, cy, 1); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.14)'; rockPath(o, o.x - o.r * .2, cy - o.r * .25, .45); ctx.fill();
}
function drawTree(t) {
  const y = t.y * YS;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ell(t.x + 6, y + 2, t.r * .8, t.r * .3);
  ctx.fillStyle = '#4a3420'; ctx.fillRect(t.x - 6, y - 30, 12, 30);
  ctx.fillStyle = '#24361a'; ell(t.x, y - 40 - t.r * .5, t.r, t.r * .85);
  ctx.fillStyle = '#35501f'; ell(t.x - 4, y - 46 - t.r * .5, t.r * .85, t.r * .7);
  ctx.fillStyle = '#4b6c2a'; ell(t.x - t.r * .3, y - 54 - t.r * .55, t.r * .45, t.r * .35);
}
export function drawHunt() {
  const now = performance.now();
  beginWorld('#1f2b16');
  const vw = view();
  // 地面
  ctx.save(); ctx.scale(1, YS);
  ctx.fillStyle = '#6c8a3c'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(150,128,80,.35)'; for (const p of patches) ell(p.x, p.y, p.rx, p.ry);
  ctx.restore();
  ctx.strokeStyle = '#4f6c2a'; ctx.lineWidth = 2; ctx.beginPath();
  for (const t of tufts) {
    const y = t.y * YS; if (t.x < vw.x - 20 || t.x > vw.x + vw.w + 20 || y < vw.y - 20 || y > vw.y + vw.h + 20) continue;
    ctx.moveTo(t.x - t.s, y); ctx.lineTo(t.x - t.s * .6, y - t.s); ctx.moveTo(t.x, y); ctx.lineTo(t.x, y - t.s * 1.3); ctx.moveTo(t.x + t.s, y); ctx.lineTo(t.x + t.s * .6, y - t.s);
  }
  ctx.stroke();
  // 落石の予告
  for (const s of G.stones) {
    if (s.t < 0) continue; const p = cl(s.t / s.land, 0, 1);
    ctx.fillStyle = 'rgba(200,40,20,' + (.12 + .25 * p) + ')'; ell(s.x, s.y * YS, 54, 54 * YS);
    ctx.strokeStyle = 'rgba(255,90,40,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x, s.y * YS, 54 * (1 - p) + 6, (54 * (1 - p) + 6) * YS, 0, 0, TAU); ctx.stroke();
  }
  drawFXGround();
  if (P.aim != null && P.hp > 0) { // 向きの目印
    const ax = P.x + Math.cos(P.aim) * 46, ay = (P.y + Math.sin(P.aim) * 46) * YS;
    ctx.save(); ctx.translate(ax, ay); ctx.scale(1, YS); ctx.rotate(P.aim); ctx.fillStyle = 'rgba(255,230,160,.55)';
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // 奥から手前へ並べて描く
  const list = [];
  for (const o of rocks) list.push({ y: o.y, d: () => drawRock(o) });
  for (const t of trees) if (t.x > vw.x - 120 && t.x < vw.x + vw.w + 120) list.push({ y: t.y, d: () => drawTree(t) });
  list.push({ y: 150, d: () => { const x = 140, y = 150 * YS; ctx.fillStyle = '#c9a76a'; ctx.strokeStyle = '#6b5330'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 46, y); ctx.lineTo(x, y - 60); ctx.lineTo(x + 46, y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3a2a16'; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x, y - 28); ctx.lineTo(x + 10, y); ctx.fill(); } });
  list.push({ y: 200, d: () => { const fl = .7 + .3 * Math.sin(now / 77), x = 260, y = 200 * YS; ctx.fillStyle = 'rgba(255,150,40,' + (.25 * fl) + ')'; ell(x, y, 30, 12); ctx.fillStyle = '#ff9a2a'; ell(x, y - 8, 7 * fl, 12 * fl); ctx.fillStyle = '#ffe066'; ell(x, y - 6, 3.5, 6); } });
  for (const d of G.drops) if (!d.got) list.push({ y: d.y, d: () => { const b = Math.sin(now / 250) * 3, y = d.y * YS; ctx.fillStyle = '#8d8473'; ctx.strokeStyle = '#2f2a22'; ctx.lineWidth = 2; ell(d.x, y - 10 + b, 18, 11); ctx.stroke(); ctx.fillStyle = 'rgba(255,220,90,' + (.5 + .5 * Math.sin(now / 160)) + ')'; ell(d.x + 10, y - 24 + b, 3, 3); } });
  for (const s of G.stones) if (s.t >= 0 && s.t < s.land) {
    const p = s.t / s.land, x = s.sx + (s.x - s.sx) * p, y = s.sy + (s.y - s.sy) * p;
    list.push({ y, d: () => { const z = Math.sin(p * Math.PI) * 220 + 20 * (1 - p), r = 14 + Math.sin(p * Math.PI) * 6; ctx.fillStyle = '#8a7d68'; ctx.strokeStyle = '#3c342b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y * YS - z, r, 0, TAU); ctx.fill(); ctx.stroke(); } });
  }
  list.push({ y: M.y, d: () => drawGolem(M.x, M.y * YS, M, now) });
  for (const r of remotes.values()) list.push({ y: r.y, d: () => { drawHunter(r.x, r.y * YS, { ...r, alpha: r.hp <= 0 ? .5 : 1 }, r.look); nameTag(r.x, r.y * YS - 104, r.name); } });
  list.push({ y: P.y, d: () => { drawHunter(P.x, P.y * YS, { ...P, alpha: P.inv > 0 && P.act?.k !== 'dead' && Math.floor(P.inv * 16) % 2 ? .6 : 1 }, P.look); if (net) nameTag(P.x, P.y * YS - 104, P.name, '#ffd98a'); } });
  list.sort((a, b) => a.y - b.y); for (const o of list) o.d();
  drawFXAir();
  ctx.restore();
  if (FX.flash > 0) { ctx.fillStyle = 'rgba(200,30,20,' + FX.flash * .5 + ')'; ctx.fillRect(0, 0, V.w, V.h); }
  // ミニマップ
  const mw = V.w < 600 ? 96 : 130, mh = mw * H / W, mx = V.w - mw - 12, my = V.w < 600 ? 100 : 62, s = mw / W;
  ctx.fillStyle = 'rgba(20,18,12,.62)'; ctx.fillRect(mx - 3, my - 3, mw + 6, mh + 6); ctx.fillStyle = '#55722f'; ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#9a9182'; for (const o of rocks) ctx.fillRect(mx + o.x * s - 2, my + o.y * s - 2, 4, 4);
  ctx.fillStyle = '#c9a76a'; ctx.fillRect(mx + CAMP.x * s - 3, my + CAMP.y * s - 3, 6, 6);
  if (M.seen || !auth()) { ctx.fillStyle = M.enr > 0 ? '#ff4a2a' : '#ff9a2a'; ctx.beginPath(); ctx.arc(mx + M.x * s, my + M.y * s, 4, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#9ad0ff'; for (const r of remotes.values()) { ctx.beginPath(); ctx.arc(mx + r.x * s, my + r.y * s, 2.5, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + P.x * s, my + P.y * s, 3, 0, TAU); ctx.fill();
}

// ---------- HUD ----------
const el = {};
export function huntHud() {
  for (const k of ['hp', 'red', 'st', 'sh', 'tm', 'ct', 'pot', 'party']) el[k] = el[k] || $(k);
  el.hp.style.width = P.hp + '%'; el.red.style.left = P.hp + '%'; el.red.style.width = P.red + '%'; el.st.style.width = Math.max(0, P.st) + '%';
  el.sh.style.width = P.sh + '%'; el.sh.style.background = P.sh > 70 ? '#f4f4f4' : P.sh > 40 ? '#5ad05a' : P.sh > 15 ? '#f0d040' : '#e04030';
  el.tm.textContent = fmt(G.limit - G.time); el.ct.textContent = '力尽き ' + G.carts + '/3';
  el.pot.textContent = 'ポーション ×' + P.pot + '  ハイポーション ×' + P.potG;
  const party = net ? [...remotes.values()].map(r => '<div><span>' + escName(r.name) + '</span><i style="width:' + Math.max(0, r.hp) + '%"></i></div>').join('') : '';
  if (el.party.dataset.v !== party) { el.party.innerHTML = party; el.party.dataset.v = party; }
}
const escName = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const huntState = () => G && G.state;
// 試験用: 状態の確認
export const debugHunt = () => ({ hp: M && Math.round(M.hp), mx: M && Math.round(M.x), my: M && Math.round(M.y), br: M && M.broken, mode: M && M.mode, remotes: remotes.size, state: G && G.state, me: P && { x: Math.round(P.x), y: Math.round(P.y) } });
