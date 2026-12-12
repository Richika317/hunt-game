// 操作の設定: 行動ごとのキー/マウス/コントローラーの割り当て、マウスの向き、コントローラーの読み取り。
// 設定はこの端末のブラウザに保存する(端末ごとに操作環境が違うため、クラウドには保存しない)。
import { K, vdown, vup, hooks, padv, cv, cam, V, YS, gfx, resize } from './core.js';

export const ACTIONS = [
  { id: 'up', name: '上へ移動' }, { id: 'down', name: '下へ移動' }, { id: 'left', name: '左へ移動' }, { id: 'right', name: '右へ移動' },
  { id: 'run', name: 'ダッシュ' }, { id: 'attack', name: '攻撃(長押しで溜めなど)' }, { id: 'sub', name: 'サブ攻撃(長押しでガード・構え)' }, { id: 'roll', name: '回避' },
  { id: 'potion', name: 'ポーション' }, { id: 'hipotion', name: 'ハイポーション' }, { id: 'item', name: '選んだアイテムを使う' }, { id: 'itemNext', name: 'アイテムを切り替え(次)' }, { id: 'itemPrev', name: 'アイテムを切り替え(前)' },
  { id: 'ult', name: '奥義(技ゲージが満タンのとき)' }, { id: 'interact', name: '話す・調べる' }, { id: 'menu', name: 'メニュー・一時停止' },
];
// key: キーボード/マウスで変えられる割り当て、alt: いつも使える予備、pad: コントローラー
const DEF = {
  up: { key: 'KeyW', alt: 'ArrowUp', pad: '' }, down: { key: 'KeyS', alt: 'ArrowDown', pad: '' },
  left: { key: 'KeyA', alt: 'ArrowLeft', pad: '' }, right: { key: 'KeyD', alt: 'ArrowRight', pad: '' }, // コントローラーの移動は左スティック(変えられない)
  run: { key: 'ShiftLeft', alt: 'ControlLeft', pad: 'Pad5' },
  attack: { key: 'Mouse0', alt: 'KeyJ', pad: 'Pad3' }, sub: { key: 'Mouse2', alt: 'KeyK', pad: 'Pad2' },
  roll: { key: 'Space', alt: '', pad: 'Pad0' }, potion: { key: 'KeyR', alt: '', pad: '' }, hipotion: { key: 'KeyG', alt: '', pad: '' }, item: { key: 'Mouse1', alt: 'KeyC', pad: 'Pad1' }, itemNext: { key: 'KeyE', alt: 'KeyX', pad: 'Pad7', padAlt: 'Pad15' }, itemPrev: { key: 'KeyQ', alt: '', pad: 'Pad6', padAlt: 'Pad14' }, ult: { key: '', alt: '', pad: 'Pad4' },
  interact: { key: 'KeyF', alt: 'Enter', pad: 'Pad0' }, menu: { key: 'Escape', alt: 'KeyP', pad: 'Pad9' },
};
const KEY = 'hta-settings-v1';
export const DEF_PHRASES = ['よろしく!', '行こう!', 'ナイス!', 'ありがとう!', '回復します', '頭をねらって!', '助けて!', 'おつかれさま!'];
export const settings = { bind: {}, se: .8, bgm: .5, mouseAim: true, wheelRev: false, quality: 'std', phrases: [...DEF_PHRASES], edge: { me: 'white', foe: 'red', ally: 'blue' }, fxa: { me: 100, ally: 100 } }; // fxa: エフェクトの濃さ%(自分・仲間) // edge: ふちの色(自分・敵・味方)
function load() {
  let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { s = {}; }
  for (const a of ACTIONS) {
    const d = DEF[a.id], b = (s.bind || {})[a.id] || {};
    const re = (s.bv | 0) < 2 && ['run', 'potion', 'hipotion', 'item', 'itemNext', 'itemPrev'].includes(a.id); // 割り当てを変えた所は前の保存を使わない(2: Q/E でアイテム欄、ホイール押しで使う)
    const rp = (s.bv | 0) < 3; // 3: コントローラーの配置を新しくした(前の保存のコントローラーの割り当ては使わない)
    settings.bind[a.id] = { key: !re && typeof b.key === 'string' ? b.key : d.key, alt: d.alt, pad: !rp && typeof b.pad === 'string' ? b.pad : d.pad, padAlt: d.padAlt || '' };
  }
  if (Number.isFinite(s.se)) settings.se = Math.max(0, Math.min(1, s.se));
  if (Number.isFinite(s.bgm)) settings.bgm = Math.max(0, Math.min(1, s.bgm));
  if (typeof s.mouseAim === 'boolean') settings.mouseAim = s.mouseAim;
  if (typeof s.wheelRev === 'boolean') settings.wheelRev = s.wheelRev;
  if (['high', 'std', 'low'].includes(s.quality)) settings.quality = s.quality;
  if (Array.isArray(s.phrases)) settings.phrases = DEF_PHRASES.map((d, i) => typeof s.phrases[i] === 'string' ? s.phrases[i].slice(0, 16) : d);
  const EK = ['white', 'red', 'blue', 'yellow', 'green', 'purple', 'orange']; if (s.edge && typeof s.edge === 'object') for (const k of ['me', 'foe', 'ally']) if (EK.includes(s.edge[k])) settings.edge[k] = s.edge[k];
  if (s.fxa && typeof s.fxa === 'object') for (const k of ['me', 'ally']) if (Number.isFinite(s.fxa[k])) settings.fxa[k] = Math.max(0, Math.min(100, Math.round(s.fxa[k])));
  gfx.q = settings.quality; resize();
}
export function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify({ bv: 3, bind: Object.fromEntries(Object.entries(settings.bind).map(([k, v]) => [k, { key: v.key, pad: v.pad }])), se: settings.se, bgm: settings.bgm, mouseAim: settings.mouseAim, wheelRev: settings.wheelRev, quality: settings.quality, phrases: settings.phrases, edge: settings.edge, fxa: settings.fxa })); } catch { /* 保存できない環境 */ } }
export function resetBinds() { for (const a of ACTIONS) settings.bind[a.id] = { padAlt: '', ...DEF[a.id] }; saveSettings(); }
load();

// 押されたコードがその行動か / その行動のボタンが押されているか
export const is = (act, code) => { const b = settings.bind[act]; return !!b && !!code && (b.key === code || b.alt === code || b.pad === code || b.padAlt === code); };
export const held = act => { const b = settings.bind[act]; return !!b && (K.has(b.key) || (b.alt && K.has(b.alt)) || (b.pad && K.has(b.pad)) || (b.padAlt && K.has(b.padAlt))); };
export const actionsOf = code => code && code.startsWith('T:') ? [code.slice(2)] : ACTIONS.filter(a => is(a.id, code)).map(a => a.id); // T: はタッチボタン
hooks.held = held;

// 割り当ての付け替え(slot は 'key' か 'pad')。同じコードを使っている別の行動からは外す
export function rebind(act, slot, code) {
  for (const a of ACTIONS) { const b = settings.bind[a.id]; if (a.id !== act && b[slot] === code && !(slot === 'key' && ['attack', 'interact'].includes(a.id) && ['attack', 'interact'].includes(act)) && !(slot === 'pad' && ['roll', 'interact'].includes(a.id) && ['roll', 'interact'].includes(act))) b[slot] = ''; }
  settings.bind[act][slot] = code; saveSettings();
}
const PADN = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '十字↑', '十字↓', '十字←', '十字→', 'Home'];
export function codeName(c) {
  if (!c) return '—';
  if (c.startsWith('Pad')) return PADN[+c.slice(3)] || c;
  const m = { Mouse0: '左クリック', Mouse1: 'ホイール押し', Mouse2: '右クリック', Space: 'スペース', ShiftLeft: '左Shift', ShiftRight: '右Shift', Escape: 'Esc', Enter: 'Enter',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ControlLeft: '左Ctrl', AltLeft: '左Alt', Tab: 'Tab' };
  if (m[c]) return m[c];
  if (c.startsWith('Key')) return c.slice(3);
  if (c.startsWith('Digit')) return c.slice(5);
  return c;
}

// ---- 割り当て待ち(設定画面で「変更」を押したあと、次の入力を拾う) ----
let waiting = null; // { act, slot, done }
export function waitInput(act, slot, done) { waiting = { act, slot, done }; }
export const isWaiting = () => !!waiting;
function capture(code) {
  if (!waiting) return false;
  const w = waiting;
  if ((w.slot === 'pad') !== code.startsWith('Pad')) return true; // 違う種類の入力は無視して待ち続ける
  waiting = null;
  if (code !== 'Escape' || w.act === 'menu') rebind(w.act, w.slot, code);
  w.done(); return true;
}
addEventListener('keydown', e => { if (waiting) { e.preventDefault(); e.stopImmediatePropagation(); capture(e.code); } }, true);

// ---- マウス ----
export const mouse = { sx: 0, sy: 0, on: false, t: 0 };
cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); mouse.sx = (e.clientX - r.left) * V.w / r.width; mouse.sy = (e.clientY - r.top) * V.h / r.height; mouse.on = true; mouse.t = performance.now(); });
cv.addEventListener('mouseleave', () => { mouse.on = false; });
cv.addEventListener('mousedown', e => {
  if (document.querySelector('.touch')) return; // タッチ操作のときは使わない
  const r = cv.getBoundingClientRect(); mouse.sx = (e.clientX - r.left) * V.w / r.width; mouse.sy = (e.clientY - r.top) * V.h / r.height; mouse.on = true; mouse.t = performance.now();
  e.preventDefault(); if (waiting) { capture('Mouse' + e.button); return; } vdown('Mouse' + e.button);
});
addEventListener('mouseup', e => vup('Mouse' + e.button));
cv.addEventListener('contextmenu', e => e.preventDefault());
// マウスの位置をワールド座標に(斜め見下ろしの投影を戻す)
export const mouseWorld = () => ({ x: cam.x + mouse.sx / V.zoom, y: (cam.y + mouse.sy / V.zoom) / YS });

// ---- コントローラー ----
export const pad = { on: false, aim: null, name: '' };
const prev = [];
export function pollPad() {
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  const g = [...gps].find(x => x && x.connected);
  if (!g) { if (pad.on) { pad.on = false; padv.x = padv.y = 0; for (let i = 0; i < prev.length; i++) if (prev[i]) { prev[i] = false; vup('Pad' + i); } } return; }
  pad.on = true; pad.name = g.id;
  g.buttons.forEach((b, i) => {
    const p = b.pressed || b.value > .5;
    if (p && !prev[i]) { if (!(waiting && capture('Pad' + i))) vdown('Pad' + i); }
    else if (!p && prev[i]) vup('Pad' + i);
    prev[i] = p;
  });
  const dz = v => Math.abs(v) < .2 ? 0 : v;
  padv.x = dz(g.axes[0] || 0); padv.y = dz(g.axes[1] || 0);
  const rx = g.axes[2] || 0, ry = g.axes[3] || 0;
  pad.aim = Math.hypot(rx, ry) > .45 ? Math.atan2(ry, rx) : null;
}
// 向き: 右スティック → マウス(設定がオンで、最近動かした)の順。どちらも無ければ null
export function aimFrom(x, y) {
  if (pad.aim != null) return pad.aim;
  if (settings.mouseAim && mouse.on && performance.now() - mouse.t < 4000 && !document.querySelector('.touch')) {
    const m = mouseWorld(); return Math.atan2(m.y - y, m.x - x);
  }
  return null;
}
