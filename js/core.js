// 共通の土台: キャンバス、入力、数学、ログ、エフェクト、斜め見下ろしの投影
export const $ = id => document.getElementById(id);
export const cv = $('cv'), stage = $('stage');
export let ctx = cv.getContext('2d');
// 別のキャンバスに描くとき(プレビューなど)。戻す関数を返す
// エフェクトの濃さ(設定の「自分のエフェクト」「仲間のエフェクト」%)。FX の各要素は o(me/ally/foe)を持つ
export const FXA = { me: 1, ally: 1, foe: 1 };
const GA = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha'); let AK = 1;
function hookAlpha(c) { if (c.__fa) return; c.__fa = 1; Object.defineProperty(c, 'globalAlpha', { configurable: true, get() { return GA.get.call(this) / (this.__ak || 1); }, set(v) { GA.set.call(this, v * (this.__ak || 1)); } }); }
// これ以降に描くものの濃さを k 倍にする(1 で元に戻す)
export function fxAlpha(k) { hookAlpha(ctx); k = Math.max(.001, k); const cur = ctx.globalAlpha; ctx.__ak = k; AK = k; ctx.globalAlpha = cur; }
const ok = it => FXA[it.o] ?? 1;
// 新しくできた FX(まだ持ち主が決まっていない物)に持ち主の印をつける
export function tagFX(o) { for (const k of ['p', 'arcs', 'rings', 'lines', 'spr']) for (const it of FX[k]) if (!it.o) it.o = o; }
export function useCtx(c) { const old = ctx; ctx = c; return () => { ctx = old; }; }
export const TAU = Math.PI * 2;
// モンスターの絵のまわりに細い白いふち(持ち主の希望)。いまの座標で (x0,y0)-(x1,y1) の範囲に draw() で描く物を、別のキャンバスに描いてから
// 白く塗った写しを8方向へ少しずらして下に敷き、その上に本体を重ねる。影の円などは draw() の外で描くこと
const OUT = {}; // 大きさごとの下書きキャンバス
// ふちの色(設定で変えられる)。描く前に setEdge で決める(自分・敵・味方)
export const EDGE_COLORS = [['white', '白', '#ffffff'], ['red', '赤', '#ff3b3b'], ['blue', '青', '#3b8bff'], ['yellow', '黄', '#ffe03b'], ['green', '緑', '#3bd66a'], ['purple', '紫', '#b45cff'], ['orange', 'オレンジ', '#ff9a2a']];
let edgeCol = '#ffffff';
export function setEdge(k) { edgeCol = (EDGE_COLORS.find(c => c[0] === k) || EDGE_COLORS[0])[2]; }
// 状態異常の色(姉妹作メニー・フェイツと同じ色): 体に薄く重ねる。描く前に setTint、描いたら setTint(null)
export const ST_COL = { para: '#ffe85b', frz: '#67eaff', sleep: '#c7afff', poison: '#c3ff58' };
let tintCol = null, tintA = 0;
export function setTint(c, a = .42) { tintCol = c; tintA = a; }
// 色ちがい(【超級】のモンスター): 明るさ・陰はそのままで色だけ変える。描く前に setVar、描いたら setVar(null)
let varCol = null, varA = 0;
export function setVar(c, a = .85) { varCol = c; varA = a; }
// 動かない物(村の人の絵・看板など)は、ふちを付けた絵を1回だけ作ってしまっておく(ck: しまう名前)。毎回作るより軽い
const OCACHE = new Map();
export function outlined(draw, x0, y0, x1, y1, px = 1.3, white = 0, ck) {
  const T = ctx.getTransform(), W = ctx.canvas.width, H = ctx.canvas.height;
  if (ck) { const sc = Math.hypot(T.a, T.b), key = ck + '|' + sc.toFixed(3) + '|' + edgeCol, p0 = T.transformPoint({ x: x0, y: y0 });
    let e = OCACHE.get(key);
    if (!e) { if (OCACHE.size > 120) OCACHE.clear();
      const cw = Math.ceil((x1 - x0) * sc) + 12, chh = Math.ceil((y1 - y0) * sc) + 12, c = document.createElement('canvas'); c.width = cw; c.height = chh;
      const g = c.getContext('2d'), save = ctx; // 同じ手順で、しまう用のキャンバスへ描く
      const back = useCtx(g); try { g.setTransform(sc, 0, 0, sc, 6 - x0 * sc, 6 - y0 * sc); outlined(draw, x0, y0, x1, y1, px, 0); } finally { back(); }
      e = { c }; OCACHE.set(key, e); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(e.c, Math.round(p0.x) - 6, Math.round(p0.y) - 6); ctx.restore(); return; }
  const pts = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => T.transformPoint({ x, y }));
  const bx = Math.max(0, Math.floor(Math.min(...pts.map(p => p.x))) - 3), by = Math.max(0, Math.floor(Math.min(...pts.map(p => p.y))) - 3);
  const ex = Math.min(W, Math.ceil(Math.max(...pts.map(p => p.x))) + 3), ey = Math.min(H, Math.ceil(Math.max(...pts.map(p => p.y))) + 3), w = ex - bx, h = ey - by;
  if (w < 4 || h < 4) return;
  // 下書き用のキャンバスは大きさごとに分けて使う(狩りで大きなモンスターを描いて大きくなったキャンバスを、村の小さな人にも使い回すと重くなっていた)
  const bw = 1 << Math.ceil(Math.log2(Math.max(64, w))), bh = 1 << Math.ceil(Math.log2(Math.max(64, h))), key = bw + 'x' + bh;
  let O = OUT[key]; if (!O) { O = OUT[key] = { a: document.createElement('canvas'), b: document.createElement('canvas') }; for (const c of [O.a, O.b]) { c.width = bw; c.height = bh; } }
  const oc = O.a.getContext('2d'), tc = O.b.getContext('2d');
  oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, w, h); oc.globalAlpha = 1; oc.setTransform(T.a, T.b, T.c, T.d, T.e - bx, T.f - by);
  const back = useCtx(oc); try { draw(); } finally { back(); }
  tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, w, h); tc.drawImage(O.a, 0, 0, w, h, 0, 0, w, h);
  tc.globalCompositeOperation = 'source-in'; tc.fillStyle = edgeCol; tc.fillRect(0, 0, w, h); tc.globalCompositeOperation = 'source-over';
  if (varCol) { oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalAlpha = varA; oc.globalCompositeOperation = 'color'; oc.fillStyle = varCol; oc.fillRect(0, 0, w, h); oc.globalAlpha = 1; oc.globalCompositeOperation = 'destination-in'; oc.drawImage(O.b, 0, 0, w, h, 0, 0, w, h); oc.globalCompositeOperation = 'source-over'; } // 色ちがい(形は tc の写しで切り抜く)
  const r = Math.max(1, px * Math.hypot(T.a, T.b));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.drawImage(O.b, 0, 0, w, h, bx + Math.cos(a) * r, by + Math.sin(a) * r, w, h); }
  ctx.drawImage(O.a, 0, 0, w, h, bx, by, w, h);
  if (tintCol) { tc.globalCompositeOperation = 'source-in'; tc.fillStyle = tintCol; tc.fillRect(0, 0, w, h); tc.globalCompositeOperation = 'source-over'; ctx.globalAlpha = tintA; ctx.drawImage(O.b, 0, 0, w, h, bx, by, w, h); ctx.globalAlpha = 1; } // 状態異常の色
  if (white > 0) { tc.globalCompositeOperation = 'source-in'; tc.fillStyle = '#fff'; tc.fillRect(0, 0, w, h); tc.globalCompositeOperation = 'source-over'; ctx.globalAlpha = white; ctx.drawImage(O.b, 0, 0, w, h, bx, by, w, h); } // 少し白く(無敵のあいだ)
  ctx.restore();
}
export const YS = 0.62; // 斜め見下ろし: 地面の奥行きをこの比率で縮める

// 画面サイズ
export const V = { w: 800, h: 450, dpr: 1, zoom: 1 };
// 画質: 描く画素数の上限。画面が大きくても(フルスクリーンでも)この数より増やさないので重くならない
export const QUALITY = { high: 1920 * 1080, std: 1280 * 720, low: 854 * 480 };
export const gfx = { q: 'std' };
export function resize() {
  const r = cv.getBoundingClientRect();
  V.w = Math.max(1, r.width); V.h = Math.max(1, r.height);
  V.dpr = Math.min(window.devicePixelRatio || 1, Math.sqrt(QUALITY[gfx.q] / (V.w * V.h)));
  cv.width = Math.round(V.w * V.dpr); cv.height = Math.round(V.h * V.dpr);
  // 画面の大きさに合わせて拡大する(どの大きさでも同じ範囲が見える)
  V.zoom = Math.max(.55, Math.min(V.w / 940, V.h / 560));
  // 文字やボタンも画面の大きさに合わせて拡大縮小(UIの位置と大きさの比率が変わらない)
  stage.style.setProperty('--ui', Math.max(.72, Math.min(2.2, Math.min(V.h / 620, V.w / 1000))).toFixed(3));
}
const ro = new ResizeObserver(resize); ro.observe(cv); resize();

// 数学
export const cl = (v, a, b) => v < a ? a : v > b ? b : v;
export const ad = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = t => { t = Math.max(0, t); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };
export function seeded(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
// ふんわりした円(影・足元の光・小さな光の粒)。ふちがぼけた丸を色ごとに1枚だけ作って、のばして使う。c は 'r,g,b'(2.25)
const SOFT = new Map();
export function soft(x, y, rx, ry, c, a) {
  if (!(rx > 0) || !(ry > 0) || !(a > 0)) return; let s = SOFT.get(c);
  if (!s) { s = document.createElement('canvas'); s.width = s.height = 96; const g = s.getContext('2d'), gr = g.createRadialGradient(48, 48, 0, 48, 48, 48); for (const [k, v] of [[0, 1], [.45, .92], [.7, .55], [.88, .16], [1, 0]]) gr.addColorStop(k, 'rgba(' + c + ',' + v + ')'); g.fillStyle = gr; g.fillRect(0, 0, 96, 96); SOFT.set(c, s); }
  const o = ctx.globalAlpha; ctx.globalAlpha = o * Math.min(1, a); ctx.drawImage(s, x - rx * 1.15, y - ry * 1.15, rx * 2.3, ry * 2.3); ctx.globalAlpha = o;
}
export function ell(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }

// ---- 入力 ----
export const K = new Set();
export const joy = { x: 0, y: 0, run: false };
export const input = { onDown: () => {}, onUp: () => {} };
export const hooks = { held: () => false }; // 行動の割り当ては controls.js が入れる
export const padv = { x: 0, y: 0 };          // コントローラーの左スティック
export function inp() {
  let x = joy.x + padv.x, y = joy.y + padv.y;
  if (hooks.held('left')) x--;
  if (hooks.held('right')) x++;
  if (hooks.held('up')) y--;
  if (hooks.held('down')) y++;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  return { x, y, l: Math.min(l, 1) };
}
export const running = () => hooks.held('run') || joy.run;
const GAMEKEYS = ['ControlLeft', 'KeyZ', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Tab', 'KeyC', 'KeyX', 'KeyG', 'KeyJ', 'KeyK', 'Space', 'KeyE', 'KeyQ', 'KeyR', 'KeyF', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
export const keys = { block: () => false };
function down(c) { if (K.has(c)) return; K.add(c); input.onDown(c); }
function up(c) { if (!K.has(c)) return; K.delete(c); input.onUp(c); }
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea')) return; // チャット入力中はゲーム操作しない
  if (!keys.block() && (GAMEKEYS.includes(e.code) || e.ctrlKey && /^(Key|Digit|Space)/.test(e.code))) e.preventDefault(); // Ctrl でダッシュ中にブラウザの Ctrl+S などが出ないように
  if (e.repeat) return; down(e.code);
});
addEventListener('keyup', e => up(e.code));
addEventListener('blur', () => { for (const c of [...K]) up(c); });
export const vdown = down, vup = up; // タッチボタン用

// ---- メッセージログ ----
const logs = [];
export function say(t) {
  logs.unshift({ t, at: performance.now() }); if (logs.length > 4) logs.pop(); renderLog();
}
function renderLog() { $('log').innerHTML = logs.map(l => '<div>' + esc(l.t) + '</div>').join(''); }
export function tickLog() { if (logs.length && performance.now() - logs[logs.length - 1].at > 4000) { logs.pop(); renderLog(); } }
export function clearLog() { logs.length = 0; renderLog(); }

// ---- 画像の置き場(全部ここで読む)。ゲーム開始前に preloadAll で全部読み込む ----
const IMC = new Map();
// 読み終わっていれば画像、まだなら null(最初に全部読むので、ふだんは必ず画像が返る)
let KNOWN = null; // manifest.json にある画像の一覧
export const hasImg = src => !KNOWN || KNOWN.has(src); // その絵があるか(無い絵を読みに行かないため)
export function cachedImg(src) {
  let e = IMC.get(src); if (!e) { e = { im: new Image(), ok: false }; IMC.set(src, e); e.im.onload = () => { e.ok = true; }; e.im.src = src; }
  return e.ok ? e.im : null;
}
// manifest.json の画像を全部読み、描ける状態(decode)にしてから終わる。onp(読んだ数, 全部の数)
export function preloadImages(list, onp) {
  KNOWN = new Set(list); let n = 0; const step = () => onp && onp(++n, list.length);
  return Promise.all(list.map(src => new Promise(res => {
    let e = IMC.get(src); if (!e) { e = { im: new Image(), ok: false }; IMC.set(src, e); }
    if (e.ok) { step(); return res(); }
    const done = () => { step(); res(); };
    e.im.onload = () => { e.ok = true; (e.im.decode ? e.im.decode().catch(() => {}) : Promise.resolve()).then(done); };
    let tries = 0; e.im.onerror = () => { if (++tries > 2) return done(); setTimeout(() => { e.im.src = src + '?r=' + tries; }, 400 * tries); }; // 電波が途切れて読めなかった絵は、2回まで取り直す(前は消えたままになっていた)
    if (!e.im.getAttribute('src')) e.im.src = src; else if (e.im.complete) { e.ok = !!e.im.naturalWidth; done(); }
  })));
}

// ---- エフェクトの画像(assets/fx/<名前>.png。持ち主が描いた絵) ----
export function fxImg(n) { return cachedImg(n.startsWith('r:') ? 'assets/rocks/' + n.slice(2) + '.png' : n.startsWith('t:') ? 'assets/town/' + n.slice(2) + '.png' : 'assets/fx/' + n + '.png'); } // 't:名前' は土地の絵 // 'r:名前' は岩の絵 // 'r:名前' は岩の絵
for (const n of ['slash_w', 'slash_g', 'slash_r', 'thrust', 'hit', 'clang', 'star', 'crack', 'dust1', 'dust2', 'debris', 'ring', 'circle_p', 'circle_y', 'circle_b', 'circle_g', 'fireball', 'ice', 'frost', 'beam', 'bolt', 'heal', 'explode', 'orb_p',
  'arrow', 'arrow_c', 'issen', 'arrow_rain', 'pillar', 'flash', 'aura_y', 'aura_b', 'aura_r', 'charge', 'slash_line', 'pierce', 'st_stun', 'st_sleep', 'st_poison', 'st_para', 'st_tired', 'st_dodge', 'st_atk', 'st_def', 'st_stam', 'stock_ev', 'stock_ct', 'stock_empty', 'rage']) fxImg(n);
// 画像を1枚描く。x,y が中心。w は横幅(高さは絵の比率)。o: rot 回転, a 透明度, add 光らせる(加算), sy 縦のつぶし, h 高さを指定, ax/ay 中心の位置(0〜1)
// 色を付けたエフェクトの絵(色ごとに1回だけ作って取っておく)
const TINT = {};
function tinted(n, im, col) {
  const k = n + col; if (TINT[k]) return TINT[k];
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .8; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return TINT[k] = c; // 形と透け具合はそのまま、色だけ塗りかえる
}
export function spr(n, x, y, w, o = {}) {
  let im = fxImg(n); if (!im || w <= 0) return false;
  if (o.tint) im = tinted(n, im, o.tint);
  const h = o.h || w * im.height / im.width;
  ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.sy) ctx.scale(1, o.sy); if (o.flip) ctx.scale(-1, 1);
  ctx.globalAlpha *= o.a ?? 1; if (o.add) ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(im, -w * (o.ax ?? .5), -h * (o.ay ?? .5), w, h); ctx.restore(); return true;
}
// 少しの間だけ出る画像のエフェクト。g: 地面に貼る(縦につぶす)。grow: 大きくなりながら消える
export function fxs(n, x, y, z, w, l, o = {}) { FX.spr.push({ n, x, y, z, w, l, t: 0, ...o }); }
function drawSpr(ground) {
  for (const s of FX.spr) {
    if (!!s.g !== ground || s.t < 0 || ok(s) <= 0) continue; fxAlpha(ok(s));
    const p = s.t / s.l, a = (s.fadeIn && p < .15 ? p / .15 : 1) * (p > (s.hold ?? .4) ? 1 - (p - (s.hold ?? .4)) / (1 - (s.hold ?? .4)) : 1), w = s.w * (s.grow ? 1 + s.grow * Math.sqrt(p) : 1) * (s.pop && p < .12 ? .6 + p / .12 * .4 : 1);
    spr(s.n, s.x, s.y * YS - (s.z || 0), w, { tint: s.tint, rot: s.rot, a: Math.max(0, a) * (s.alpha ?? 1), add: s.add ?? 1, sy: ground ? YS : s.sy, flip: s.flip });
  }
  fxAlpha(1);
}

// ---- エフェクト(ワールド座標 x,y と高さ z) ----
export const FX = { p: [], arcs: [], rings: [], nums: [], lines: [], spr: [], shake: 0, flash: 0, hitstop: 0, zoom: 1 };
export function resetFX() { FX.p = []; FX.arcs = []; FX.rings = []; FX.nums = []; FX.lines = []; FX.spr = []; FX.shake = 0; FX.flash = 0; FX.hitstop = 0; FX.zoom = 1; }
export function burst(x, y, z, n, c, s) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = s * (.3 + Math.random() * .7);
    FX.p.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, vz: 60 + Math.random() * s * .6, t: 0, l: .3 + Math.random() * .4, c });
  }
}
export function num(x, y, z, v, weak, big) { FX.nums.push({ x: x + (Math.random() - .5) * 24, y, z, v, t: 0, w: weak, big }); }
export function stepFX(dt) {
  const drag = Math.pow(.94, dt * 60); // 画面の速さ(60Hz・144Hzなど)がちがっても同じ飛び方にする
  for (const p of FX.p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= 500 * (p.g ?? 1) * dt; p.vx *= drag; p.vy *= drag; } // g: 重さ(粉は軽く、ふわっと)
  FX.p = FX.p.filter(p => p.t < p.l);
  for (const a of FX.arcs) a.t += dt; FX.arcs = FX.arcs.filter(a => a.t < .2);
  for (const r of FX.rings) r.t += dt; FX.rings = FX.rings.filter(r => r.t < (r.l || .9));
  for (const l of FX.lines) l.t += dt; FX.lines = FX.lines.filter(l => l.t < l.l);
  for (const n of FX.nums) n.t += dt; FX.nums = FX.nums.filter(n => n.t < (n.big ? 1.6 : .9));
  for (const s of FX.spr) { s.t += dt; if (s.vx) s.x += s.vx * dt; if (s.vy) s.y += s.vy * dt; if (s.vz) s.z = Math.max(0, (s.z || 0) + s.vz * dt); } FX.spr = FX.spr.filter(s => s.t < s.l); // vx/vy/vz で動く
  for (const s of FX.spr) if (s.vz) s.vz -= 600 * dt; // 落ちてくる
  FX.shake = Math.max(0, FX.shake - 40 * dt); FX.flash = Math.max(0, FX.flash - dt);
}
// 地面に貼り付くエフェクト(衝撃波の輪・地割れ・砂ぼこりなど)
export function drawFXGround() {
  for (const r of FX.rings) {
    if (ok(r) <= 0) continue; fxAlpha(ok(r));
    const L = r.l || .9, f = r.t / L, R = r.R ? r.R * (.35 + .65 * Math.sqrt(f)) : Math.max(1, 60 + r.t * 520);
    if (r.fill) { ctx.globalAlpha = (1 - f) * .75; ctx.fillStyle = r.fill; ctx.beginPath(); ctx.ellipse(r.x, r.y * YS, R, R * YS, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (!spr(r.img || 'ring', r.x, r.y * YS, R * 2.7, { sy: YS, a: (1 - f) * (1 - f) * (r.a ?? .55), add: 1 })) { ctx.globalAlpha = 1 - f; ctx.strokeStyle = r.c || 'rgb(255,240,210)'; ctx.lineWidth = r.w || 6; ctx.beginPath(); ctx.ellipse(r.x, r.y * YS, R, R * YS, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  fxAlpha(1); drawSpr(true);
}
// 斬撃の弧(体の高さ、振った向きに三日月の絵)
function drawArcs() {
  for (const a of FX.arcs) {
    if (ok(a) <= 0) continue; fxAlpha(ok(a));
    const f = 1 - a.t / .2, im = a.img || (a.gold ? 'slash_g' : a.red ? 'slash_r' : 'slash_w'), ca = Math.cos(a.a), sa = Math.sin(a.a), d = a.r * .45;
    // 絵の三日月はふくらみが右(+x)。振った向き a へふくらむように回す(奥行きは縦につぶす)
    const an = Math.atan2(sa * YS, ca), w = a.r * (a.big ? 1.6 : 1.35) * (Math.min(1, a.arc / 2.4) * .5 + .5);
    if (!spr(im, a.x + ca * d, a.y * YS + sa * d * YS - 40, w, { rot: an, a: Math.min(1, f * 1.6), add: 1, sy: .8 })) {
      ctx.strokeStyle = a.gold ? 'rgba(255,200,80,' + f + ')' : 'rgba(255,255,255,' + (f * .85) + ')'; ctx.lineWidth = (a.big ? 14 : 9) * f + 1;
      ctx.beginPath(); ctx.ellipse(a.x, a.y * YS, a.r * .85, a.r * .85 * YS, 0, a.a - a.arc / 2, a.a + a.arc / 2); ctx.stroke();
    }
  }
  fxAlpha(1);
}
// 線のエフェクト(雷・光線・切り抜けの軌跡)。z は高さ
export function drawFXLines() {
  ctx.lineCap = 'round';
  for (const l of FX.lines) {
    if (ok(l) <= 0) continue; fxAlpha(ok(l));
    const f = 1 - l.t / l.l, z = l.z ?? 40, y1 = l.y1 * YS - z, y2 = l.y2 * YS - (l.z2 ?? z);
    if (l.img && fxImg(l.img)) { // 光線の絵を、始点から終点まで引きのばす(絵は左が根元)
      const L = Math.hypot(l.x2 - l.x1, y2 - y1); spr(l.img, l.x1, y1, L * 1.05, { rot: Math.atan2(y2 - y1, l.x2 - l.x1), ax: .02, h: (l.w || 6) * 3.2 * (.5 + .5 * f), a: Math.min(1, f * 1.5), add: 1 }); continue;
    }
    ctx.globalAlpha = f; ctx.strokeStyle = l.c; ctx.lineWidth = (l.w || 6) * (l.grow ? 1 : .4 + .6 * f);
    if (l.zig) { ctx.beginPath(); ctx.moveTo(l.x1, y1); const n = 9; for (let i = 1; i <= n; i++) { const u = i / n, j = i < n ? (Math.random() - .5) * l.zig : 0; ctx.lineTo(l.x1 + (l.x2 - l.x1) * u - (y2 - y1) / Math.hypot(l.x2 - l.x1, y2 - y1 || 1) * j, y1 + (y2 - y1) * u + (l.x2 - l.x1) / Math.hypot(l.x2 - l.x1, y2 - y1 || 1) * j); } ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(l.x1, y1); ctx.lineTo(l.x2, y2); ctx.stroke(); }
    if (l.core) { ctx.strokeStyle = '#fff'; ctx.lineWidth *= .35; ctx.stroke(); }
  }
  fxAlpha(1); ctx.globalAlpha = 1; ctx.lineCap = 'butt';
}
// 空中のエフェクト(火花、ダメージ数値)
export function drawFXAir() {
  drawArcs(); drawSpr(false);
  for (const p of FX.p) { ctx.globalAlpha = (1 - p.t / p.l) * ok(p); ctx.fillStyle = p.c; ctx.fillRect(p.x - 2, p.y * YS - p.z - 2, 4, 4); }
  ctx.globalAlpha = 1;
  ctx.font = '700 19px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1a120a';
  for (const n of FX.nums) {
    if (n.big) continue;
    ctx.globalAlpha = 1 - Math.max(0, n.t - .5) / .4; ctx.fillStyle = n.w ? '#ffb347' : '#fff';
    const y = n.y * YS - n.z - n.t * 40; ctx.lineJoin = 'round'; ctx.lineWidth = 6.5; ctx.strokeStyle = '#fff'; ctx.strokeText(n.v, n.x, y); ctx.lineWidth = 4; ctx.strokeStyle = '#1a120a'; ctx.strokeText(n.v, n.x, y); ctx.fillText(n.v, n.x, y); // いちばん外に細い白いふち
  }
  for (const n of FX.nums) { // 奥義の大きな数字: ドンと出て、少し縮んで止まる
    if (!n.big) continue;
    const s = n.t < .12 ? 2.6 - n.t / .12 * 1.4 : 1.2, y = n.y * YS - n.z - Math.min(n.t, .3) * 60;
    ctx.globalAlpha = 1 - Math.max(0, n.t - 1.2) / .4; ctx.save(); ctx.translate(n.x, y); ctx.scale(s, s);
    ctx.font = '400 40px "Dela Gothic One",sans-serif'; ctx.lineJoin = 'round'; ctx.lineWidth = 11; ctx.strokeStyle = '#fff'; ctx.strokeText(n.v, 0, 0); ctx.lineWidth = 8; ctx.strokeStyle = '#3a0a00'; ctx.strokeText(n.v, 0, 0);
    if (n.c) { ctx.fillStyle = n.c; ctx.fillText(n.v, 0, 0); } else { // 状態異常の名前は、その色で(姉妹作と同じ)
    const g = ctx.createLinearGradient(0, -34, 0, 4); g.addColorStop(0, '#fffbe0'); g.addColorStop(.5, '#ffd040'); g.addColorStop(1, '#ff7a1a'); ctx.fillStyle = g; ctx.fillText(n.v, 0, 0); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---- カメラ(投影後の座標で持つ) ----
export const cam = { x: 0, y: 0 };
export function follow(x, y, W, H, snap, dt = 1 / 60) {
  const tw = V.w / V.zoom, th = V.h / V.zoom, H2 = H * YS;
  const tx = W < tw ? (W - tw) / 2 : cl(x - tw / 2, -60, W - tw + 60);
  const ty = H2 < th ? (H2 - th) / 2 - 40 : cl(y * YS - th / 2 - 40, -140, H2 - th + 60);
  if (snap) { cam.x = tx; cam.y = ty; } else { const k = 1 - Math.pow(.85, dt * 60); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; } // 画面の速さに関係なく同じ追いかけ方
}
// ワールド描画を始める(呼んだら最後に ctx.restore())
export function beginWorld(bg) {
  ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, V.w, V.h);
  ctx.save();
  const s = FX.shake; ctx.translate((Math.random() - .5) * s, (Math.random() - .5) * s);
  if (FX.zoom !== 1) { ctx.translate(V.w / 2, V.h / 2); ctx.scale(FX.zoom, FX.zoom); ctx.translate(-V.w / 2, -V.h / 2); } // 奥義のときに寄る
  ctx.scale(V.zoom, V.zoom); ctx.translate(-cam.x, -cam.y);
}
export const view = () => ({ x: cam.x, y: cam.y, w: V.w / V.zoom, h: V.h / V.zoom });

// 名前の札と吹き出し(持ち主の絵の枠。横に伸ばして使う)
function uiI(n) { return cachedImg('assets/ui/' + n + '.png'); }
uiI('nametag'); uiI('bubble');
export function nameTag(x, y, text, color) {
  ctx.font = '700 12px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 34, im = uiI('nametag');
  if (im) ctx.drawImage(im, x - w / 2, y - 19, w, 24); else { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(x - w / 2 + 11, y - 15, w - 22, 18, 9); ctx.fill(); }
  ctx.fillStyle = color || '#fff'; ctx.fillText(text, x, y - 3);
}
// 入れる所(扉・道の出口)のうっすらしたワープの光: 地面の淡い輪と、上へ昇っていく光の粒。x,y は地面(画面の座標)
export function warpFx(x, y, R = 34, col = '160,220,255') {
  const t = performance.now() / 1000;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 2, x, y, R); g.addColorStop(0, 'rgba(' + col + ',.22)'); g.addColorStop(.7, 'rgba(' + col + ',.1)'); g.addColorStop(1, 'rgba(' + col + ',0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R, R * .38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(' + col + ',' + (.18 + .08 * Math.sin(t * 2.4)) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, R * .82, R * .31, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) { const ph = (t * .45 + i / 12 + (i * .37) % .2) % 1, ox = Math.sin(i * 7.31) * R * .75, a = Math.sin(ph * Math.PI) * .55, py = y + Math.cos(i * 3.1) * R * .2 - ph * 70, r = 1.4 + (i % 3) * .6;
    ctx.fillStyle = 'rgba(' + col + ',' + a * .5 + ')'; ctx.beginPath(); ctx.arc(x + ox + Math.sin(t * 2 + i) * 3, py, r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.beginPath(); ctx.arc(x + ox + Math.sin(t * 2 + i) * 3, py, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// マルチの名札: ランク・武器の種類のアイコン・名前
export function rankTag(x, y, text, hr, wt, color) {
  ctx.font = '700 12px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center';
  const rk = 'HR' + (hr || 1), rw = ctx.measureText(rk).width, nw = ctx.measureText(text).width, ic = cachedImg('assets/ui/wi_' + (wt || 'gs') + '.png'), iw = 19;
  const inner = iw + 4 + rw + 6 + nw, w = inner + 34, im = uiI('nametag');
  if (im) ctx.drawImage(im, x - w / 2, y - 19, w, 24); else { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(x - w / 2 + 11, y - 15, w - 22, 18, 9); ctx.fill(); }
  let cx = x - inner / 2; ctx.textAlign = 'left';
  { const ccx = cx + iw / 2, ccy = y - 7; ctx.fillStyle = '#f6ead0'; ctx.strokeStyle = '#e8c06a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(ccx, ccy, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (ic && ic.width) { const h = 16, ww = ic.width / ic.height * h; ctx.drawImage(ic, ccx - ww / 2, ccy - h / 2, ww, h); } } cx += iw + 4;
  ctx.fillStyle = '#ffcf5a'; ctx.fillText(rk, cx, y - 3); cx += rw + 6;
  ctx.fillStyle = color || '#fff'; ctx.fillText(text, cx, y - 3); ctx.textAlign = 'center';
}
// クエストを受けている印(頭の上。持ち主の希望)。ready: 準備完了
export function questMark(x, y, ready) {
  const t = ready ? '✓ 準備完了' : '📜 クエスト受注中', b = 1 + Math.sin(performance.now() / 260) * .04;
  ctx.save(); ctx.translate(x, y); ctx.scale(b, b); ctx.font = '700 12px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(t).width + 18; ctx.fillStyle = ready ? '#2f6b2a' : '#7a4a10'; ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(-w / 2, -16, w, 20, 10); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-5, 4); ctx.lineTo(5, 4); ctx.lineTo(0, 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff4d8'; ctx.fillText(t, 0, -2); ctx.restore();
}
export function bubble(x, y, text) {
  ctx.font = '700 13px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center';
  const w = Math.min(240, ctx.measureText(text).width + 40), im = uiI('bubble');
  if (im) ctx.drawImage(im, x - w / 2, y - 44, w, 46);
  else { ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#3a2a16'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 30, w, 24, 10); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#2a1c0c'; ctx.fillText(text, x, y - 20, w - 30);
}
