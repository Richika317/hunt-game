// 村とギルド酒場。歩き回って施設や人に話しかける。ギルド酒場では他のハンターと同じ部屋にいる。
import { settings } from './controls.js';
import { drawAmbient } from './ambient.js';
import { ctx, TAU, YS, cl, ell, seeded, inp, running, follow, beginWorld, view, nameTag, rankTag, bubble, outlined, warpFx, stepFX, drawFXAir, cachedImg, setEdge, questMark, soft } from './core.js';
import { drawHunter } from './sprites.js';
// 村の建物と人の絵(assets/town, assets/npc。持ち主が描いた絵)
function tImg(p) { return cachedImg('assets/' + p + '.png'); }
for (const n of ['smith', 'shop', 'tavern', 'home', 'board', 'gem_tent', 'alchemy', 'farm', 'well', 'fence', 'tree', 'camp',
  'grass', 'road', 'stone', 'lamp', 'barrel', 'crates', 'chest', 'chest_open', 'signpost', 'table_round', 'flowerbed', 'tuft',
  'hall_wall', 'hall_door', 'hall_floor', 'carpet', 'counter', 'table_set', 'long_table', 'barrel_rack', 'hall_board', 'chandelier', 'fireplace', 'plant', 'floor_wood', 'floor_grass', 'floor_stone', 'floor_field']) tImg('town/' + n);
// 地面の模様(草地・石畳・床・道)。絵を敷き詰める。sc = 絵の大きさの倍率
const PAT = {};
const DIMG = { grass: 'brightness(.74) saturate(.78)', stone: 'brightness(.86) saturate(.9)', road: 'brightness(.84) saturate(.85)', hall_floor: 'brightness(.9)', floor_wood: 'brightness(.85)', floor_grass: 'brightness(.78) saturate(.8)', floor_stone: 'brightness(.85) saturate(.9)', floor_field: 'brightness(.8) saturate(.85)' }; // 地面は明るすぎないように前もって暗くしておく
function pat(n, sc, dy = 0) {
  const k = n + sc + ',' + dy; if (PAT[k]) return PAT[k]; let im = tImg('town/' + n); if (!im) return null;
  if (DIMG[n]) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = DIMG[n]; g.drawImage(im, 0, 0); im = c; }
  if (n !== 'road' && !/^floor_/.test(n)) im = seamless(im); // floor_* は持ち主のつなぎ目なしの絵(そのまま並べる)
  const p = ctx.createPattern(im, n === 'road' ? 'repeat-x' : 'repeat'); p.setTransform(new DOMMatrix().translate(0, dy).scale(sc)); return PAT[k] = p;
}
// 敷き詰める絵のつなぎ目を消す: 端の色が反対側の端へなめらかに変わるように混ぜ、少し透けている所も不透明にする
function seamless(src) {
  const B = Math.round(Math.min(src.width, src.height) * .08), W = src.width - B, H = src.height - B;
  const a = document.createElement('canvas'); a.width = src.width; a.height = src.height; const ga = a.getContext('2d'); ga.drawImage(src, 0, 0);
  const d = ga.getImageData(0, 0, src.width, src.height).data, SW = src.width;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const gc = c.getContext('2d'), o = gc.createImageData(W, H), od = o.data;
  const px = (x, y, k) => d[(y * SW + x) * 4 + k];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) {
    const tx = x < B ? x / B : 1, ty = y < B ? y / B : 1;
    // 横に混ぜる → 縦に混ぜる
    const row = yy => px(x, yy, k) * tx + px(x < B ? W + x : x, yy, k) * (1 - tx);
    od[(y * W + x) * 4 + k] = row(y) * ty + row(y < B ? H + y : y) * (1 - ty);
  }
  for (let i = 3; i < od.length; i += 4) od[i] = 255;
  gc.putImageData(o, 0, 0); return c;
}
// 道: (x0,y0) から (x1,y1) へ、幅 w の帯に道の絵を並べる
function road(x0, y0, x1, y1, w) {
  const P = pat('road', w / 134, -w / 2); if (!P) return false;
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); ctx.fillStyle = P; ctx.fillRect(0, -w / 2, Math.hypot(x1 - x0, y1 - y0), w); ctx.restore(); return true;
}
for (const n of ['npc_smith', 'npc_guild', 'npc_shop', 'npc_gem', 'npc_farm']) tImg('npc/' + n);
// 絵を足元(下の真ん中)を基準に描く。w は横幅
function foot(p, x, y, w, flip) { const im = tImg(p); if (!im) return false; const h = w * im.height / im.width; ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return true; }
import { lookOf, CROPS, PLOTS, itemInfo } from './data.js';
import { scatterDeco, drawDeco } from './deco.js';

let map = null, T = null, net = null, remotes = new Map(), bubbles = new Map(), sendT = 0, near = null;
export const town = { onInteract: () => {}, farm: () => [], hr: () => 1, qmark: () => null, guide: null }; // guide: はじめての人への道案内 { id, t }(main.js が入れる) // qmark(id): クエストを受けている人は 0(準備中)/1(準備完了)、受けていなければ null // farm: 畑の状態(main.js が入れる)

// ---------- 地図 ----------
const rnd = seeded(5);
const VILLAGE = {
  id: 'village', name: 'ナギの村', W: 1600, H: 1100, spawn: { x: 800, y: 700 }, ground: '#6f8f3e',
  buildings: [
    { x: 800, y: 250, w: 380, d: 120, h: 150, roof: '#7a3a24', wall: '#c8a878', label: 'ギルド酒場', big: 1, img: 'tavern', iw: 420 },
    { x: 400, y: 360, w: 260, d: 100, h: 110, roof: '#3e4652', wall: '#9a8f80', label: '鍛冶屋', chimney: 1, img: 'smith', iw: 300 },
    { x: 1200, y: 360, w: 220, d: 90, h: 90, roof: '#b8452e', wall: '#d8c09a', label: 'アイテム屋', stall: 1, img: 'shop', iw: 250 },
    { x: 380, y: 860, w: 220, d: 100, h: 100, roof: '#8a6a3a', wall: '#e0cfa8', label: '自宅', img: 'home', iw: 240 },
  ],
  spots: [
    { id: 'hall', x: 843, y: 270, r: 60, label: 'ギルド酒場に入る' }, // 絵の扉の前
    { id: 'smith', x: 400, y: 420, r: 60, label: '鍛冶屋の親方', pic: 'npc_smith', npc: { ap: { s: 'm', h: 'short', c: '#e8e8f0' }, g: 'g2', b: 'b0', k: 'k0', f: 'f2' } },
    { id: 'shop', x: 1200, y: 410, r: 60, label: 'アイテム屋', pic: 'npc_shop', npc: { ap: { s: 'f', h: 'bob', c: '#c8742a' }, g: 'g0', b: 'b0', k: 'k0', f: 'f0' } },
    { id: 'home', x: 426, y: 852, r: 60, label: '自宅' }, // 絵の扉の前(ワープの光は階段の下)
    { id: 'chest', x: 580, y: 900, r: 50, label: 'アイテムチェスト', chest: 1 },
    { id: 'tofarm', x: 1555, y: 640, r: 60, label: '農場へ行く', sign: 1 },
    { id: 'gem', x: 1010, y: 700, r: 60, label: '宝石鑑定士', pic: 'npc_gem', npc: { ap: { s: 'm', h: 'long', c: '#9a6ae0' }, g: 'g3', b: 'b3', k: 'k0', f: 'f0' } },
    { id: 'quest', x: 1200, y: 850, r: 60, label: '依頼受付', pic: 'npc_guild', npc: { ap: { s: 'f', h: 'pony', c: '#2a2420' }, g: 'g3', b: 'b3', k: 'k3', f: 'f3' }, board: 1 },
  ],
  props: [],
};
const FARM = {
  id: 'farm', name: '農場', W: 1200, H: 820, spawn: { x: 120, y: 560 }, ground: '#7a9a46',
  buildings: [{ x: 290, y: 360, w: 240, d: 90, h: 100, roof: '#6a4a2a', wall: '#d8c09a', label: '納屋', img: 'home', iw: 250, flip: 1 }], // 入口(左)のそば。扉が入口を向くよう反転
  spots: [
    ...Array.from({ length: PLOTS }, (_, i) => ({ id: 'plot' + i, i, x: 620 + (i % 3) * 175, y: 290 + Math.floor(i / 3) * 170, r: 60, label: '畑 ' + (i + 1), plot: 1 })),
    { id: 'craft', x: 470, y: 410, r: 60, label: '錬金台', table: 1 },
    { id: 'chest', x: 230, y: 650, r: 50, label: 'アイテムチェスト', chest: 1, flip: 1 }, // 向きを反転
    { id: 'tovillage', x: 50, y: 560, r: 60, label: '村へ戻る', sign: 1 },
  ],
  props: [],
};
for (let i = 0; i < 26; i++) { const t = i / 26; FARM.props.push({ k: 'tree', x: 40 + t * 1120, y: 70 + Math.sin(i) * 12, r: 40 + (i % 3) * 8, solid: 30 }); }
for (const [x, y] of [[440, 330], [470, 345], [120, 670]]) FARM.props.push({ k: 'barrel', x, y, solid: 14 }); // 納屋の横と入口のそば(畑・道にかからない所)
const HALL = {
  id: 'hall', name: 'ギルド酒場', W: 1100, H: 760, spawn: { x: 550, y: 600 }, ground: '#7a5a3a', indoor: 1,
  buildings: [],
  spots: [
    { id: 'hallquest', x: 550, y: 200, r: 70, label: '依頼掲示板', board: 1 },
    { id: 'hallnpc', x: 665, y: 212, r: 60, label: '依頼係', /* 掲示板のすぐ横(持ち主の希望) */ pic: 'npc_guild', npc: { ap: { s: 'f', h: 'pony', c: '#2a2420' }, g: 'g3', b: 'b3', k: 'k3', f: 'f3' } },
    { id: 'exit', x: 550, y: 730, r: 60, label: '村へ出る' },
    { id: 'chest', x: 220, y: 230, r: 50, label: 'アイテムチェスト', chest: 1 },
    { id: 'smith', x: 110, y: 420, r: 55, label: '鍛冶屋(出張)', pic: 'npc_smith', npc: { ap: { s: 'm', h: 'spiky', c: '#3a2a20' }, g: 'g2', b: 'b2', k: 'k0', f: 'f2' } },
    { id: 'gem', x: 110, y: 610, r: 55, label: '宝石鑑定士', pic: 'npc_gem', npc: { ap: { s: 'm', h: 'long', c: '#9a6ae0' }, g: 'g3', b: 'b3', k: 'k0', f: 'f0' } },
    { id: 'shop', x: 1000, y: 610, r: 55, label: 'アイテム屋(出張)', pic: 'npc_shop', npc: { ap: { s: 'f', h: 'bob', c: '#c8742a' }, g: 'g0', b: 'b0', k: 'k0', f: 'f0' } },
    { id: 'craft', x: 1010, y: 250, r: 55, label: '錬金台', table: 1 },
    { id: 'farmmgr', x: 320, y: 700, r: 60, label: '農場の管理人', pic: 'npc_farm', deco: 1 }, // 農場の管理人に話しかける(看板はなし。持ち主の希望)
  ],
  props: [],
};
// 木は村の外側をぐるりと囲む森にする(中には生やさない)。gaps: 出入り口の [辺, 位置] には生やさない
function forest(M, gaps) {
  const add = (x, y) => M.props.push({ k: 'tree', x: x + (rnd() - .5) * 40, y: y + (rnd() - .5) * 24, r: 44 + rnd() * 16 });
  const gap = (side, v) => gaps.some(([s, g]) => s === side && Math.abs(v - g) < 130);
  for (let x = -120; x <= M.W + 120; x += 95) { if (!gap('top', x)) { add(x, -30); add(x + 45, -140); } add(x, M.H + 115); add(x + 45, M.H + 225); }
  for (let y = 40; y <= M.H; y += 90) { if (!gap('left', y)) { add(-50, y); add(-160, y + 45); } if (!gap('right', y)) { add(M.W + 50, y); add(M.W + 160, y + 45); } }
}
forest(VILLAGE, [['right', 640]]);
forest(FARM, [['left', 560], ['top', 9999]]);
for (const [x, y] of [[560, 440], [600, 450], [1060, 430], [1340, 440], [520, 900], [1080, 880]]) VILLAGE.props.push({ k: 'barrel', x, y, solid: 14 });
for (const [x, y] of [[660, 560], [940, 560], [660, 840], [940, 840]]) VILLAGE.props.push({ k: 'lamp', x, y, solid: 8 });
VILLAGE.props.push({ k: 'well', x: 800, y: 700 - 90, solid: 34 });
VILLAGE.props.push({ k: 'pic', p: 'gem_tent', x: 1080, y: 650, w: 150 });
for (let i = 0; i < 9; i++) FARM.props.push({ k: 'pic', p: 'fence', x: 230 + i * 72, y: 770, w: 80 });
for (const [x, y] of [[300, 420], [800, 420], [300, 600], [800, 600]]) HALL.props.push({ k: 'table', x: x + 0, y, solid: 50 });
HALL.props.push({ k: 'ltable', x: 1000, y: 420, solid: 50 });
HALL.props.push({ k: 'img', p: 'counter', x: 735, y: 300, w: 150, dy: 8, solid: 40 }); // 依頼係のカウンター(依頼係はこの奥)
HALL.props.push({ k: 'img', p: 'fireplace', x: 360, y: 160, w: 150, dy: 4, solid: 40 });
HALL.props.push({ k: 'img', p: 'barrel_rack', x: 880, y: 160, w: 130, dy: 4, solid: 40 });
for (const [x, y] of [[1065, 170], [35, 720], [1065, 720]]) HALL.props.push({ k: 'img', p: 'plant', x, y, w: 66, dy: 4, solid: 18 });
// 村の小物: 木箱・花壇・草むら
VILLAGE.props.push({ k: 'img', p: 'crates', x: 250, y: 450, w: 80, dy: 6, solid: 30 });
VILLAGE.props.push({ k: 'img', p: 'crates', x: 1380, y: 450, w: 70, dy: 6, solid: 26, flip: 1 });
for (const [x, y] of [[560, 640], [800, 880]]) VILLAGE.props.push({ k: 'img', p: 'flowerbed', x, y, w: 96, dy: 8, solid: 34 });
VILLAGE.props.push({ k: 'img', p: 'table_round', x: 1330, y: 880, w: 76, dy: 6, solid: 28 });
{ const segs = [[400, 440], [1200, 440], [380, 900], [1200, 900], [843, 290], [1600, 640]], dseg = (x, y, bx, by) => { const ax = 800, ay = 640, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); };
  // 地面の花・草むら・茂みなど(建物・道・広場・話しかける所にはかけない)
  const free = (M, x, y) => !M.buildings.some(b => x > b.x - b.w / 2 - 40 && x < b.x + b.w / 2 + 40 && y > b.y - b.d - 60 && y < b.y + 50) && !M.spots.some(sp => Math.hypot(sp.x - x, sp.y - y) < 80) && !M.props.some(q => q.solid && Math.hypot(q.x - x, q.y - y) < q.solid + 30);
  for (const o of scatterDeco(rnd, 70, 120, 140, 1480, 960, (x, y) => free(VILLAGE, x, y) && Math.hypot((x - 800) / 300, (y - 640) / 260) >= 1 && !segs.some(([bx, by]) => dseg(x, y, bx, by) < 70))) VILLAGE.props.push({ k: 'deco', ...o }); }
{ // 農場: 畑と道(y=560)・建物にはかけない
  const free = (x, y) => !FARM.buildings.some(b => x > b.x - b.w / 2 - 40 && x < b.x + b.w / 2 + 40 && y > b.y - b.d - 60 && y < b.y + 50) && !FARM.spots.some(sp => Math.hypot(sp.x - x, sp.y - y) < (sp.id && sp.id.startsWith('plot') ? 100 : 80)) && Math.abs(y - 560) > 70 && !FARM.props.some(q => q.solid && Math.hypot(q.x - x, q.y - y) < q.solid + 30);
  for (const o of scatterDeco(rnd, 55, 80, 160, FARM.W - 60, FARM.H - 40, free, ['meadow', 'farm'])) FARM.props.push({ k: 'deco', ...o }); }

// ---------- 入る ----------
export function enterTown(which, o) {
  map = which === 'hall' ? HALL : which === 'farm' ? FARM : VILLAGE;
  net = o.net || null; remotes = new Map(); bubbles = new Map();
  const sp = o.from === 'hall' ? { x: 800, y: 340 } : o.from === 'farm' ? { x: 1480, y: 660 } : map.spawn;
  T = { x: sp.x + (Math.random() - .5) * 40, y: sp.y, a: Math.PI / 2, face: -1, walk: 0, moving: false, act: null, look: lookOf(o.ap, o.gear), name: o.name, r: 15 };
  follow(T.x, T.y, map.W, map.H, true);
  if (net && map === HALL) {
    net.on('lp', (m, from) => { if (net.isHost) upRemote(from, m); }, 'lobby');
    net.on('lsnap', m => { if (!net.isHost) { const seen = new Set(); for (const p of m.ps) { if (p.id === net.myId) continue; seen.add(p.id); upRemote(p.id, p); } for (const id of [...remotes.keys()]) if (!seen.has(id)) remotes.delete(id); } }, 'lobby');
    net.on('chat', (m, from) => {
      const msg = String(m.msg || '').slice(0, 40); if (!msg) return;
      const id = net.isHost ? from : m.id;
      if (net.isHost) net.broadcast({ t: 'chat', id: from, msg }, from);
      showBubble(id, msg);
    }, 'lobby');
    net.on('peerleft', id => remotes.delete(id), 'lobby');
  }
}
export function leaveTown() { if (net) net.clear('lobby'); }
export const townMap = () => map && map.id;

function upRemote(id, m) {
  let r = remotes.get(id);
  const pl = net.players.get(id) || {};
  if (!r) { r = { id, x: m.x, y: m.y, walk: 0, act: null }; remotes.set(id, r); }
  r.name = pl.name || 'ハンター'; r.look = lookOf(pl.ap, pl.gear); r.hr = pl.hr || 1;
  Object.assign(r, { tx: m.x, ty: m.y, face: m.f, moving: !!m.mv, run: m.mv === 2 });
}
export function showBubble(id, text) { bubbles.set(id, { text, until: performance.now() + 4000 }); }
export function sendChat(msg) {
  msg = String(msg).trim().slice(0, 40); if (!msg || !net) return;
  showBubble(net.myId, msg);
  if (net.isHost) net.broadcast({ t: 'chat', id: net.myId, msg }); else net.send({ t: 'chat', msg });
}

// ---------- 当たり ----------
function solids() {
  const s = [];
  for (const b of map.buildings) s.push({ x1: b.x - b.w / 2, x2: b.x + b.w / 2, y1: b.y - b.d, y2: b.y });
  for (const b of map.spots) { if (b.table) s.push({ x1: b.x - 42, x2: b.x + 42, y1: b.y - 30, y2: b.y + 6 }); // 錬金台は通り抜けない
    if (b.board) { const w = (map === HALL ? 170 : 105) * .46; s.push({ x1: b.x - w, x2: b.x + w, y1: b.y - 60, y2: b.y + 8 }); } } // 掲示板は通り抜けない
  return s;
}
function collide(e) {
  for (const r of solids()) {
    if (e.x > r.x1 - e.r && e.x < r.x2 + e.r && e.y > r.y1 - e.r && e.y < r.y2 + e.r) {
      const dl = e.x - (r.x1 - e.r), dr = r.x2 + e.r - e.x, du = e.y - (r.y1 - e.r), dd = r.y2 + e.r - e.y, m = Math.min(dl, dr, du, dd);
      if (m === dl) e.x = r.x1 - e.r; else if (m === dr) e.x = r.x2 + e.r; else if (m === du) e.y = r.y1 - e.r; else e.y = r.y2 + e.r;
    }
  }
  for (const p of map.props) if (p.solid) { const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy), m = p.solid + e.r; if (d < m && d > 0) { e.x = p.x + dx / d * m; e.y = p.y + dy / d * m; } }
  const top = map.indoor ? 150 : 40;
  e.x = cl(e.x, 40, map.W - 40); e.y = cl(e.y, top, map.H - 20);
}

// ---------- 更新 ----------
export function townPress(k) { if (k === 'act' && near) town.onInteract(near.id); }
// クリック: 施設や人をクリックしたら、そこまで歩いて話しかける。地面ならそこへ歩く
const spotPos = s => ({ x: s.x + (s.npc && s.board ? 80 : 0), y: s.y });
export function spotAt(wx, wy) {
  let best = null, bd = 1e9;
  // 人や掲示板は足元から上に描かれるので、足元より上(画面で約90px)までをクリック範囲にする
  for (const s of map.spots) { const p = spotPos(s), dx = Math.abs(wx - p.x), dy = p.y - wy; if (dx < 45 && dy > -40 && dy < 170) { const d = dx + Math.abs(dy - 60) * .3; if (d < bd) { bd = d; best = s; } } }
  for (const b of map.buildings) { if (wx > b.x - b.w / 2 && wx < b.x + b.w / 2 && wy > b.y - b.d - 260 && wy < b.y + 10) { const s = map.spots.find(q => Math.abs(q.x - b.x) < 60 && Math.abs(q.y - b.y) < 120); if (s && !best) best = s; } }
  return best;
}
export function townClick(wx, wy) {
  const s = spotAt(wx, wy);
  if (s) {
    if (near === s) { town.onInteract(s.id); return; }
    T.goto = { x: s.x, y: s.y + 34, spot: s, t: 0 };
  } else T.goto = { x: cl(wx, 40, map.W - 40), y: cl(wy, map.indoor ? 150 : 40, map.H - 20), t: 0 };
}
export function stepTown(dt) {
  let v = inp(); const run = running();
  if (v.l > .1) T.goto = null; // キーやスティックで動いたらクリック移動は取り消し
  else if (T.goto && T.goto.spot && near === T.goto.spot) { const sp = T.goto.spot; T.goto = null; town.onInteract(sp.id); v = { x: 0, y: 0, l: 0 }; }
  else if (T.goto) {
    const dx = T.goto.x - T.x, dy = T.goto.y - T.y, d = Math.hypot(dx, dy); T.goto.t += dt;
    if (d < 14 || T.goto.t > 6) { const sp = T.goto.spot; T.goto = null; if (sp && d < 90) town.onInteract(sp.id); }
    else v = { x: dx / d, y: dy / d, l: 1 };
  }
  T.moving = v.l > .1;
  T.run = run;
  if (T.moving) { const sp = run ? 340 : 235; T.x += v.x * sp * dt; T.y += v.y * sp * dt; T.walk += dt * (run ? 1.5 : 1) * 1.3; if (Math.abs(v.x) > .2) T.face = v.x > 0 ? 1 : -1; }
  collide(T);
  near = null; let bd = 1e9;
  for (const s of map.spots) { const d = Math.hypot(T.x - s.x, T.y - (s.y + 30)); if (d < s.r + 30 && d < bd) { bd = d; near = s; } }
  if (net && map === HALL) {
    sendT -= dt;
    if (sendT <= 0) {
      sendT = 1 / 8;
      const me = { x: Math.round(T.x), y: Math.round(T.y), f: T.face, mv: T.moving ? (T.run ? 2 : 1) : 0 };
      if (net.isHost) net.broadcast({ t: 'lsnap', ps: [{ id: net.myId, ...me }, ...[...remotes.values()].map(r => ({ id: r.id, x: Math.round(r.tx), y: Math.round(r.ty), f: r.face, mv: r.moving ? (r.run ? 2 : 1) : 0 }))] });
      else net.send({ t: 'lp', ...me });
    }
    for (const r of remotes.values()) { r.x += (r.tx - r.x) * Math.min(1, dt * 10); r.y += (r.ty - r.y) * Math.min(1, dt * 10); if (r.moving) r.walk += dt; }
  }
  stepFX(dt);
  follow(T.x, T.y, map.W, map.H, false, dt);
}
export const nearSpot = () => near;
// その位置にいるほかのプレイヤー(右クリック・長押しで装備を見る)
export function remoteAt(wx, wy) { let best = null, bd = 1e9; for (const r of remotes.values()) { const dx = Math.abs(wx - r.x), dy = r.y - wy; if (dx < 38 && dy > -20 && dy < 170) { const d = dx + Math.abs(dy - 70) * .3; if (d < bd) { bd = d; best = r; } } } return best && { name: best.name, look: best.look }; }

// ---------- 描画 ----------
function drawBuilding(b) {
  const x0 = b.x - b.w / 2, yb = b.y * YS, yt = (b.y - b.d) * YS;
  if (b.img && tImg('town/' + b.img)) { // 持ち主の建物の絵。名前の札は屋根の上に
    soft(b.x + 10, yb - 4, b.iw * .45, 18, '0,0,0', .22);
    const im = tImg('town/' + b.img), h = b.iw * im.height / im.width; foot('town/' + b.img, b.x, yb + 14, b.iw, b.flip);
    ctx.font = '700 15px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; const tw = ctx.measureText(b.label).width + 34, ty = yb + 14 - h - 10;
    nameTag(b.x, ty + 8, b.label, '#ffe2a8'); return; }
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x0 + 8, yb - 4, b.w, 10);
  // 壁(正面)
  ctx.fillStyle = b.wall; ctx.strokeStyle = '#3a2a16'; ctx.lineWidth = 2;
  ctx.fillRect(x0, yb - b.h, b.w, b.h); ctx.strokeRect(x0, yb - b.h, b.w, b.h);
  // 木の柱
  ctx.fillStyle = '#5a3e22'; for (let i = 0; i <= 4; i++) ctx.fillRect(x0 + i * (b.w - 10) / 4, yb - b.h, 10, b.h);
  // 屋根
  const ry = yb - b.h, rh = (b.d * YS) + 40;
  ctx.fillStyle = b.roof; ctx.beginPath(); ctx.moveTo(x0 - 18, ry + 6); ctx.lineTo(x0 + 20, ry - rh); ctx.lineTo(x0 + b.w - 20, ry - rh); ctx.lineTo(x0 + b.w + 18, ry + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
  for (let i = 1; i < 5; i++) { const y = ry + 6 - (rh + 6) * i / 5; ctx.beginPath(); ctx.moveTo(x0 - 18 + 38 * i / 5, y); ctx.lineTo(x0 + b.w + 18 - 38 * i / 5, y); ctx.stroke(); }
  if (b.chimney) { ctx.fillStyle = '#5a5248'; ctx.fillRect(x0 + b.w - 70, ry - rh - 20, 24, 50); const t = performance.now() / 600; ctx.fillStyle = 'rgba(200,200,200,.35)'; for (let i = 0; i < 3; i++) ell(x0 + b.w - 58 + Math.sin(t + i) * 6, ry - rh - 30 - ((t * 20 + i * 18) % 54), 10 + i * 3, 8 + i * 2); }
  if (b.stall) { for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f0e0c0' : '#c84a32'; ctx.fillRect(x0 + i * b.w / 6, ry - 4, b.w / 6, 16); } }
  // 扉
  ctx.fillStyle = '#3a2814'; const dw = b.big ? 70 : 40; ctx.beginPath(); ctx.roundRect(b.x - dw / 2, yb - (b.big ? 80 : 54), dw, b.big ? 80 : 54, [dw / 2, dw / 2, 0, 0]); ctx.fill();
  if (b.big) { ctx.fillStyle = '#a02a20'; ctx.fillRect(b.x - 120, ry - 10, 34, 60); ctx.fillRect(b.x + 86, ry - 10, 34, 60); ctx.fillStyle = '#f0c060'; ell(b.x - 103, ry + 18, 8, 8); ell(b.x + 103, ry + 18, 8, 8); }
  // 看板
  ctx.font = '700 15px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(b.label).width + 20;
  ctx.fillStyle = '#3a2814'; ctx.beginPath(); ctx.roundRect(b.x - tw / 2, ry - rh - 6, tw, 24, 6); ctx.fill();
  ctx.fillStyle = '#ffe2a8'; ctx.fillText(b.label, b.x, ry - rh + 11);
}
// はじめての人への道案内: 行き先の上でゆれる矢印と短い言葉。画面の外にあるときは、画面のはしでその方向を指す(2.23)
function drawGuide(vw, now) {
  const g = town.guide, s = g && map.spots.find(q => q.id === g.id); if (!s || near === s) return;
  const gx = s.x + (s.npc && s.board ? 80 : 0), low = s.y * YS - 150 < vw.y + vw.h * .2 && s.y * YS > vw.y + 40, gy = low ? s.y * YS + 42 : s.y * YS - 150, /* 画面の上のはしに近い人は、顔に重ならないよう足元に出す */ x = cl(gx, vw.x + 90, vw.x + vw.w - 90), y = cl(gy, vw.y + vw.h * .2, vw.y + vw.h * .8), off = Math.hypot(gx - x, gy - y) > 4;
  const a = off ? Math.atan2(gy - y, gx - x) : low ? -Math.PI / 2 : Math.PI / 2, b = 5 * Math.sin(now / 180);
  ctx.save(); ctx.translate(x + Math.cos(a) * (off ? 34 : 14) + Math.cos(a) * b, y + Math.sin(a) * (off ? 26 : 14) + Math.sin(a) * b); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-9, -13); ctx.lineTo(-3, 0); ctx.lineTo(-9, 13); ctx.closePath(); ctx.fillStyle = '#ffcf4a'; ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fill(); ctx.restore();
  ctx.save(); ctx.font = '700 15px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a1608'; ctx.fillStyle = '#ffe7a0'; const ty = !off && low ? y + 14 : y - (off ? 24 : 12); ctx.strokeText(g.t, x, ty); ctx.fillText(g.t, x, ty); ctx.restore();
}
function roleTag(x, y, t) {
  ctx.font = '700 12px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(t).width + 14; ctx.fillStyle = 'rgba(30,20,12,.85)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 10, w, 20, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe9b8'; ctx.fillText(t, x, y + 1); ctx.textBaseline = 'alphabetic';
}
function drawProp(p) {
  const y = p.y * YS, t = performance.now();
  if (p.k === 'pic') { if (p.w) foot('town/' + p.p, p.x, y + 6, p.w); return; }
  if (p.k === 'deco') { drawDeco(p, y); return; } // 地面の花・草など
  if (p.k === 'tree' && foot('town/tree', p.x, y + 8, p.r * 2.6)) return;
  if (p.k === 'well' && foot('town/well', p.x, y + 8, 85)) return;
  if (p.k === 'tree') {
    soft(p.x + 5, y + 2, p.r * .8, p.r * .28, '0,0,0', .25);
    ctx.fillStyle = '#4a3420'; ctx.fillRect(p.x - 6, y - 30, 12, 30);
    ctx.fillStyle = '#2c4a1e'; ell(p.x, y - 40 - p.r * .5, p.r, p.r * .85); ctx.fillStyle = '#3f6626'; ell(p.x - 4, y - 46 - p.r * .5, p.r * .82, p.r * .66); ctx.fillStyle = '#5a8a32'; ell(p.x - p.r * .3, y - 54 - p.r * .55, p.r * .42, p.r * .32);
  } else if (p.k === 'barrel' && foot('town/barrel', p.x, y + 4, 32)) { /* 樽の絵 */
  } else if (p.k === 'lamp' && foot('town/lamp', p.x + 8, y + 4, 42)) { // 街灯の絵。灯りがゆらぐ
    const f = .7 + .3 * Math.sin(t / 200 + p.x); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,60,' + .22 * f + ')'; ell(p.x - 1, y - 62, 24, 20); ctx.restore();
  } else if (p.k === 'table' && foot('town/table_set', p.x, y + 12, 140)) { /* 丸テーブルと椅子 */
  } else if (p.k === 'ltable' && foot('town/long_table', p.x, y + 12, 160)) { /* 長テーブル */
  } else if (p.k === 'img') { foot('town/' + p.p, p.x, y + (p.dy || 0), p.w, p.flip);
  } else if (p.k === 'barrel') {
    soft(p.x + 3, y + 2, 16, 6, '0,0,0', .25);
    ctx.fillStyle = '#8a5a2a'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(p.x - 13, y - 34, 26, 34, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a5a5a'; ctx.fillRect(p.x - 13, y - 26, 26, 3); ctx.fillRect(p.x - 13, y - 10, 26, 3);
  } else if (p.k === 'lamp') {
    ctx.fillStyle = '#2a2420'; ctx.fillRect(p.x - 3, y - 70, 6, 70); const f = .7 + .3 * Math.sin(t / 200 + p.x);
    ctx.fillStyle = 'rgba(255,190,80,' + .25 * f + ')'; ell(p.x, y - 74, 26, 22); ctx.fillStyle = '#ffd27a'; ctx.fillRect(p.x - 7, y - 84, 14, 16);
  } else if (p.k === 'well') {
    ctx.fillStyle = '#7a7266'; ctx.strokeStyle = '#3a342c'; ctx.lineWidth = 2; ell(p.x, y - 10, 38, 18); ctx.stroke(); ctx.fillStyle = '#26323a'; ell(p.x, y - 14, 28, 11);
    ctx.fillStyle = '#5a3e22'; ctx.fillRect(p.x - 34, y - 70, 6, 60); ctx.fillRect(p.x + 28, y - 70, 6, 60); ctx.fillStyle = '#7a3a24'; ctx.fillRect(p.x - 42, y - 80, 84, 12);
  } else if (p.k === 'table') {
    soft(p.x + 4, y + 4, 60, 16, '0,0,0', .25);
    ctx.fillStyle = '#6a4424'; ctx.fillRect(p.x - 50, y - 26, 8, 26); ctx.fillRect(p.x + 42, y - 26, 8, 26);
    ctx.fillStyle = '#8a5c30'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2; ell(p.x, y - 28, 62, 22); ctx.stroke();
    ctx.fillStyle = '#d8c080'; ell(p.x - 18, y - 32, 8, 5); ctx.fillStyle = '#c8a060'; ell(p.x + 16, y - 30, 7, 4);
  }
}
const WARPS = ['hall', 'home', 'tofarm', 'tovillage', 'exit'];
let NOSH = false; // ふちをつけて描くときは影を描かない(影までふちがつくため)
function drawNPC(s) {
  const y = s.y * YS;
  if (s.plot) { // 畑: 植えた物の育ち具合を描く
    const f = town.farm()[s.i], c = f && CROPS[f.s];
    if (!foot('town/farm', s.x, y + 26, 150)) {
    ctx.fillStyle = '#5a3e22'; ctx.strokeStyle = '#3a2814'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(s.x - 62, y - 34, 124, 50, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#4a3218'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(s.x - 54, y - 22 + k * 14); ctx.lineTo(s.x + 54, y - 22 + k * 14); ctx.stroke(); } }
    if (c) {
      const p = Math.min(1, (Date.now() - f.at) / (c.min * 60000));
      const cp = tImg(c.yield === 'ハチミツ' ? 'town/deco_farm_sunflower' : 'items/' + itemInfo(c.yield).key); // 作物の絵(持ち主の絵)を、育つほど大きく(2.25)
      if (cp) for (let k = 0; k < 6; k++) { const w = 13 + p * 17, hh = w * cp.height / cp.width, px = s.x - 41 + (k % 3) * 40 + (k > 2 ? -5 : 5), py = y - 9 + Math.floor(k / 3) * 22; ctx.save(); if (p < 1) ctx.globalAlpha *= .75 + p * .25; ctx.drawImage(cp, px - w / 2, py - hh, w, hh); ctx.restore(); }
      else for (let k = 0; k < 6; k++) { const px = s.x - 45 + (k % 3) * 45, py = y - 20 + Math.floor(k / 3) * 22, h = 4 + p * 18;
        ctx.strokeStyle = '#3a8a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - h); ctx.stroke();
        ctx.fillStyle = '#5ac44a'; ell(px - 4, py - h * .7, 4, 2); ell(px + 4, py - h * .8, 4, 2);
        if (p >= 1) { ctx.fillStyle = c.color; ell(px, py - h - 3, 5, 5); } }
    }
    return;
  }
  if (s.table && foot('town/alchemy', s.x, y + 10, 100, true)) return; // 向きを反転(持ち主の希望)
  if (s.table) { ctx.fillStyle = '#6a4424'; ctx.fillRect(s.x - 40, y - 26, 8, 26); ctx.fillRect(s.x + 32, y - 26, 8, 26); ctx.fillStyle = '#8a5c30'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2; ctx.fillRect(s.x - 46, y - 34, 92, 12); ctx.strokeRect(s.x - 46, y - 34, 92, 12);
    ctx.fillStyle = '#6fd36a'; ell(s.x - 22, y - 42, 6, 8); ctx.fillStyle = '#5a8ae0'; ell(s.x, y - 44, 5, 10); ctx.fillStyle = '#d8c8a8'; ell(s.x + 22, y - 40, 9, 5); return; }
  if (s.sign && tImg('town/signpost')) { // 道しるべの絵。文字は矢印の板に書く(村へ戻るは左向き)
    const left = s.id === 'tovillage', long = s.id === 'farmmgr', im = tImg('town/signpost'), w = long ? 96 : 72, h = w * im.height / im.width; foot('town/signpost', s.x, y + 6, w, left);
    ctx.fillStyle = '#3a2410'; ctx.font = '700 ' + (long ? 11 : 13) + 'px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(s.id === 'tofarm' ? '農場' : long ? '農場の管理' : '村', s.x + (left ? -1 : 1) * w * .1, y + 6 - h * .68); return; }
  if (s.sign) { ctx.fillStyle = '#5a3e22'; ctx.fillRect(s.x - 3, y - 50, 6, 50); ctx.fillStyle = '#8a5c30'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2; ctx.fillRect(s.x - 34, y - 62, 68, 22); ctx.strokeRect(s.x - 34, y - 62, 68, 22);
    ctx.fillStyle = '#ffe2a8'; ctx.font = '700 12px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s.id === 'tofarm' ? '農場 →' : s.id === 'farmmgr' ? '農場の管理' : '← 村', s.x, y - 46); return; }
  if (s.chest && tImg('town/chest')) { const op = near === s; if (!NOSH) { soft(s.x + 3, y + 2, 32, 9, '0,0,0', .25); } foot(op ? 'town/chest_open' : 'town/chest', s.x, y + 6, op ? 66 : 64, s.flip); return; } // 宝箱の絵(近づくと開く)
  if (s.chest) { // 宝箱
    soft(s.x + 4, y + 2, 34, 9, '0,0,0', .25);
    ctx.fillStyle = '#7a4a22'; ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 2; ctx.fillRect(s.x - 30, y - 30, 60, 30); ctx.strokeRect(s.x - 30, y - 30, 60, 30);
    ctx.fillStyle = '#9a5e2a'; ctx.beginPath(); ctx.moveTo(s.x - 32, y - 30); ctx.quadraticCurveTo(s.x, y - 54, s.x + 32, y - 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0c060'; ctx.fillRect(s.x - 32, y - 32, 64, 4); ctx.fillRect(s.x - 4, y - 34, 8, 12); ctx.fillRect(s.x - 30, y - 12, 60, 3);
    return;
  }
  if (s.board && map === HALL && foot('town/hall_board', s.x, y + 6, 170)) { /* 酒場の依頼掲示板 */ }
  else if (s.board && foot('town/board', s.x, y + 6, 105)) { /* 掲示板の絵 */ }
  else if (s.board) {
    ctx.fillStyle = '#5a3e22'; ctx.fillRect(s.x - 56, y - 70, 8, 70); ctx.fillRect(s.x + 48, y - 70, 8, 70);
    ctx.fillStyle = '#8a5c30'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2; ctx.fillRect(s.x - 60, y - 110, 120, 60); ctx.strokeRect(s.x - 60, y - 110, 120, 60);
    ctx.fillStyle = '#f0e4c8'; for (let i = 0; i < 5; i++) ctx.fillRect(s.x - 50 + i * 21, y - 102 + (i % 2) * 8, 16, 22);
  }
  if (s.pic && tImg('npc/' + s.pic)) { const fc = s.x > 800 ? -1 : 1, H = s.pic === 'npc_farm' ? 80 : s.pic === 'npc_smith' ? 104 : 98, im = tImg('npc/' + s.pic); foot('npc/' + s.pic, s.x + (s.board ? 80 : 0), y + 4, H * im.width / im.height, fc > 0); return; } // 村の人の絵(左向きの絵なので、右を向くときは反転)
  if (s.npc) { setEdge('white'); } if (s.npc) drawHunter(s.x + (s.board ? 80 : 0), y, { face: s.x > 800 ? -1 : 1, act: null, moving: false, walk: 0 }, { ap: s.npc.ap, w: null, g: s.npc.g, b: s.npc.b, k: s.npc.k, f: s.npc.f });
}
export function drawTown() {
  const now = performance.now();
  beginWorld(map.indoor ? '#2a1c10' : '#2a3a1e');
  const vw = view();
  ctx.save(); ctx.scale(1, YS);
  ctx.fillStyle = (map.indoor ? pat('floor_wood', .3) || pat('hall_floor', .5) : pat('floor_grass', .28) || pat('grass', .55)) || map.ground;
  if (map.indoor) ctx.fillRect(0, 0, map.W, map.H); else ctx.fillRect(-1200, -1200, map.W + 2400, map.H + 2400); // 外の地面も草地(余白を出さない)
  if (map === FARM) { if (!road(0, 560, 1200, 560, 84)) { ctx.fillStyle = '#9a8060'; ctx.fillRect(0, 520, 1200, 80); } }
  if (map === VILLAGE) {
    const RD = [[400, 440], [1200, 440], [380, 900], [1200, 900], [843, 290], [1600, 640]];
    if (tImg('town/road')) for (const [x, y] of RD) road(800, 640, x, y, 70);
    else { ctx.strokeStyle = '#9a8060'; ctx.lineWidth = 60; ctx.lineCap = 'round'; for (const [x, y] of RD) { ctx.beginPath(); ctx.moveTo(800, 640); ctx.lineTo(x, y); ctx.stroke(); } }
    ctx.fillStyle = pat('floor_stone', .24) || pat('stone', .42) || '#a89070'; ell(800, 640, 260, 220); // 石畳の広場
    ctx.strokeStyle = 'rgba(60,50,40,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(800, 640, 260, 220, 0, 0, TAU); ctx.stroke();
  } else if (map === HALL) {
    if (tImg('town/carpet')) ctx.drawImage(tImg('town/carpet'), 455, 240, 190, 500); else { ctx.fillStyle = '#8a2a22'; ctx.fillRect(470, 250, 160, 470); }
  }
  ctx.restore();
  if (map === HALL) foot('town/hall_door', 550, map.H * YS + 30, 120); // 出口の扉(床の高さに描くので人が上を通れる)
  if (map.indoor && tImg('town/hall_wall')) { // 奥の壁(窓と旗の壁を並べる)とシャンデリア
    const im = tImg('town/hall_wall'), h = 175, w = h * im.width / im.height, yb = 150 * YS + 6;
    for (let x = 0; x < map.W; x += w - 2) ctx.drawImage(im, x, yb - h, w, h);
    for (const x of [280, 820]) { foot('town/chandelier', x, yb - 70, 82); const f = .7 + .3 * Math.sin(now / 230 + x); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,180,80,' + .16 * f + ')'; ell(x, yb - 100, 60, 34); ctx.restore(); }
  } else if (map.indoor) {
    ctx.fillStyle = '#5a3e26'; ctx.fillRect(0, 150 * YS - 160, map.W, 160);
    ctx.fillStyle = '#3a2814'; for (let x = 0; x < map.W; x += 120) ctx.fillRect(x, 150 * YS - 160, 14, 160);
    ctx.fillStyle = '#a02a20'; for (const x of [200, 900]) { ctx.fillRect(x, 150 * YS - 140, 60, 90); ctx.fillStyle = '#f0c060'; ell(x + 30, 150 * YS - 100, 12, 12); ctx.fillStyle = '#a02a20'; }
    ctx.fillStyle = '#ffd27a'; for (const x of [120, 400, 700, 980]) { const f = .7 + .3 * Math.sin(now / 220 + x); ctx.globalAlpha = .25 * f; ell(x, 150 * YS - 120, 40, 30); ctx.globalAlpha = 1; ctx.fillRect(x - 6, 150 * YS - 130, 12, 18); }
    ctx.fillStyle = '#3a2814'; ctx.fillRect(500, map.H * YS - 10, 100, 10);
  }
  const list = [];
  for (const b of map.buildings) list.push({ y: b.y, d: () => drawBuilding(b) });
  for (const p of map.props) if (p.x > vw.x - 100 && p.x < vw.x + vw.w + 100) list.push({ y: p.k === 'deco' && p.d.flat ? -1e5 + p.y : p.y, d: () => drawProp(p) }); // 平たい飾りは一番下
  // 入れる所(酒場の扉・自宅・農場や村への道・酒場の出口)にうっすらワープの光
  for (const s of map.spots) if (WARPS.includes(s.id)) list.push({ y: s.y + 29, d: () => warpFx(s.x, (s.y + 30) * YS) });
  // 話せる人・調べられる物は細い白いふちで描く(人の絵は drawHunter が自分でふちをつける)
  for (const s of map.spots) if (s.npc || s.deco || s.board || s.chest || s.plot || s.table || s.sign) list.push({ y: s.plot ? -1e9 : s.y, d: () => { // 畑はいつも人より下(地面と同じ)
    if (s.npc && !(s.pic && tImg('npc/' + s.pic))) { drawNPC(s); return; }
    const y = s.y * YS; if (s.chest) { soft(s.x + 3, y + 2, 32, 9, '0,0,0', .25); } // 影はふちの外
    setEdge('white'); NOSH = true; try { outlined(() => drawNPC(s), s.x - 170, y - 240, s.x + 260, y + 50, 1.1, 0, s.plot ? null : map.id + ':' + s.id + ':' + (s.chest && near === s ? 1 : 0) + ':' + (s.pic && tImg('npc/' + s.pic) ? 1 : 0)); } finally { NOSH = false; } } }); // 畑は育つので毎回、ほかはしまった絵を使う
  for (const r of remotes.values()) list.push({ y: r.y, d: () => { setEdge(settings.edge.ally); drawHunter(r.x, r.y * YS, r, r.look); rankTag(r.x, r.y * YS - 104, r.name, r.hr, String(r.look.w || 'gs').slice(0, 2)); { const q = town.qmark(r.id); if (q != null) questMark(r.x, r.y * YS - 130, q); } const b = bubbles.get(r.id); if (b && b.until > now) bubble(r.x, r.y * YS - 122, b.text); } });
  list.push({ y: T.y, d: () => { setEdge(settings.edge.me); drawHunter(T.x, T.y * YS, T, T.look); if (net) rankTag(T.x, T.y * YS - 104, T.name, town.hr(), String(T.look.w || 'gs').slice(0, 2), '#ffd98a'); { const q = net && town.qmark(net.myId); if (q != null && q !== false) questMark(T.x, T.y * YS - 130, q); } const b = net && bubbles.get(net.myId); if (b && b.until > now) bubble(T.x, T.y * YS - 122, b.text); } });
  list.sort((a, b) => a.y - b.y); for (const o of list) o.d();
  // 頭の上に役割(白いふちの札。持ち主の希望)
  for (const s of map.spots) { if (!s.label || s.plot || s.sign || WARPS.includes(s.id) || !(s.npc || s.pic || s.table || s.chest || s.board)) continue;
    const y = s.y * YS, hx = s.x + (s.npc && s.board ? 80 : 0), top = s.pic ? (s.pic === 'npc_farm' ? 84 : s.pic === 'npc_smith' ? 110 : 104) : s.table ? 92 : s.chest ? 62 : s.board ? (map === HALL ? 150 : 128) : 110;
    let ty = y - top - 8; { const sx = (hx - vw.x) / vw.w, lim = vw.y + vw.h * .1; if ((sx < .24 || sx > .84) && ty < lim && lim - ty < 60) ty = lim; } // 画面の上のはしの表示(場所とお金・メニュー)の下にかくれないように下げる(2.23)
    roleTag(hx, ty, s.label); }
  // 畑: 収穫できる物は絵と言葉、育っている物は近づくと残り時間(前はふちの中に書いていて、字がつぶれて読めなかった: 2.25)
  if (map === FARM) for (const s of map.spots) { if (!s.plot) continue; const f = town.farm()[s.i], c = f && CROPS[f.s]; if (!c) continue; const left = c.min * 60000 - (Date.now() - f.at), y = s.y * YS;
    if (left > 0 && near !== s) continue; const t = left > 0 ? c.yield + ' あと' + Math.ceil(left / 60000) + '分' : '収穫できる!', b = left > 0 ? 0 : 3 * Math.sin(now / 260 + s.i);
    ctx.save(); ctx.font = '700 14px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4.5; ctx.strokeStyle = '#2a1608'; ctx.fillStyle = left > 0 ? '#f3e6c8' : '#ffe28a'; ctx.strokeText(t, s.x, y - 52 + b); ctx.fillText(t, s.x, y - 52 + b); ctx.restore(); }
  drawGuide(vw, now);
  if (near) { const y = (near.y + 30) * YS; ctx.strokeStyle = 'rgba(255,220,140,' + (.5 + .3 * Math.sin(now / 200)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(near.x + (near.npc && near.board ? 80 : 0), near.y * YS + 4, 40, 14, 0, 0, TAU); ctx.stroke(); }
  if (T.goto && !T.goto.spot) { ctx.strokeStyle = 'rgba(255,230,160,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(T.goto.x, T.goto.y * YS, 14, 6, 0, 0, TAU); ctx.stroke(); }
  if (!map.indoor) drawAmbient(map.id, view(), now); // 花びら・綿毛(2.25)
  drawFXAir();
  ctx.restore();
}
export function setTownLook(av, gear, name) { if (T) { T.look = lookOf(av, gear); T.name = name; } }
export const townDebug = () => T && { x: Math.round(T.x), y: Math.round(T.y), goto: T.goto && { x: T.goto.x, y: T.goto.y, s: T.goto.spot && T.goto.spot.id }, near: near && near.id };
export const debugPos = (x, y) => { if (T) { T.x = x; T.y = y; T.goto = null; } }; // 試験用
export const debugRemote = r => remotes.set(r.id, r); // 試験用
