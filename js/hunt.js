// 狩りの場面。ソロでもマルチでも動く。
// マルチでは部屋主(ホスト)がモンスターを計算し、他の人にはその状態を送る。
// 自分のハンターの当たり判定は各自のブラウザで行う。
import { $, ctx, TAU, YS, V, cl, ad, ell, fmt, seeded, inp, running, K, say as sayCore, clearLog, FX, resetFX, burst, num as numCore, stepFX,
  drawFXGround, drawFXAir, drawFXLines, setEdge, follow, beginWorld, view, nameTag, bubble, gfx, spr, fxs, fxImg, FXA, fxAlpha, tagFX, cachedImg, cam, outlined, warpFx, useCtx, setTint, setVar, ST_COL, soft } from './core.js';
import { drawSkel, skelHitParts, SKEL_PARTS, skelStaffTip } from './skel.js';
import { drawSpider, spiderHitParts, SPIDER_PARTS, spiderMouth } from './spider.js';
import { drawDknight, dknightHitParts, DKNIGHT_PARTS } from './dknight.js';
import { drawBear, bearHitParts, BEAR_PARTS } from './bear.js';
import { drawEagle, eagleHitParts, EAGLE_PARTS } from './eagle.js';
import { drawIceq, iceqHitParts, ICEQ_PARTS } from './iceq.js';
import { drawTbeast, tbeastHitParts, TBEAST_PARTS } from './tbeast.js';
import { drawWorm, wormHitParts, WORM_PARTS, wormMouth } from './worm.js';
import { drawHunter, drawGolem, drawGolemFist, golemHitParts, GOLEM_PARTS, drawWeapon, drawDragon, dragonHitParts, DRAGON_PARTS, dragonMouth, drawOrc, orcHitParts, ORC_PARTS, drawWolf, wolfHitParts, WOLF_PARTS, drawKnight, knightHitParts, KNIGHT_PARTS } from './sprites.js';
// モンスターごとの描き方・当たり判定・部位・呼び名(体の型の仕組み)。新しいモンスターはここに足す
const MDEF = {
  golem: { draw: drawGolem, hit: golemHitParts, parts: GOLEM_PARTS, name: 'ゴーレム', r: 52, tailR: [175, 140], ult: { meteor: '必殺 岩石大噴火', cata: '必殺 地脈崩壊', gavalanche: '必殺 大崩落', gprism: '必殺 結晶光輪' } },
  orc: { draw: drawOrc, hit: orcHitParts, parts: ORC_PARTS, name: 'オーク族長', r: 50, tailR: [190, 160], ult: { ospin: '必殺 大旋風', oquake: '必殺 大地砕き' } },
  dknight: { draw: drawDknight, hit: dknightHitParts, parts: DKNIGHT_PARTS, name: '闇の騎士', r: 54, tailR: [200, 170], ult: { dmoon: '必殺 血月落とし', dslay: '必殺 千刃の嵐' } },
  bear: { draw: drawBear, hit: bearHitParts, parts: BEAR_PARTS, name: '氷の巨大熊', r: 85, tailR: [260, 220], ult: { bglacier: '必殺 氷河割り', bblizzard: '必殺 大吹雪' } },
  eagle: { draw: drawEagle, hit: eagleHitParts, parts: EAGLE_PARTS, name: '雷の大鷲', r: 60, tailR: [240, 200], ult: { estorm: '必殺 雷霆の嵐', ezenith: '必殺 天雷墜とし' } },
  iceq: { draw: drawIceq, hit: iceqHitParts, parts: ICEQ_PARTS, name: '氷の女王', r: 46, tailR: [200, 170], ult: { qzero: '必殺 絶対零度', qprison: '必殺 永久氷獄' } },
  tbeast: { draw: drawTbeast, hit: tbeastHitParts, parts: TBEAST_PARTS, name: '雷獣', r: 66, tailR: [240, 200], ult: { tthunder: '必殺 万雷', tcage: '必殺 雷の檻' } },
  worm: { draw: drawWorm, hit: wormHitParts, parts: WORM_PARTS, name: '砂の大ワーム', r: 70, tailR: [260, 220], ult: { mquake: '必殺 地中大噴出', mstorm: '必殺 大砂嵐' } },
  spider: { draw: drawSpider, hit: spiderHitParts, parts: SPIDER_PARTS, name: '毒の大蜘蛛', r: 80, tailR: [250, 210], ult: { pnest: '必殺 毒霧の巣', prain: '必殺 毒の雨' } },
  skel: { draw: drawSkel, hit: skelHitParts, parts: SKEL_PARTS, name: '骸骨王', r: 50, tailR: [230, 190], ult: { skdoom: '必殺 死者の王国', skjudge: '必殺 冥王の裁き' } },
  knight: { draw: drawKnight, hit: knightHitParts, parts: KNIGHT_PARTS, name: '堕ちた騎士', r: 54, tailR: [200, 170], ult: { kdark: '必殺 堕剣・黒月', kfall: '必殺 堕天墜撃' } },
  wolf: { draw: drawWolf, hit: wolfHitParts, parts: WOLF_PARTS, name: '影狼', r: 62, tailR: [260, 200], ult: { wmoon: '必殺 影月連牙', weclipse: '必殺 黒月墜とし' } },
  dragon: { draw: drawDragon, hit: dragonHitParts, parts: DRAGON_PARTS, name: '紅蓮竜', r: 72, tailR: [210, 160], fire: 1, ult: { meteor: '必殺 紅蓮流星', cata: '必殺 紅蓮爆炎' } },
};
const MD = () => MDEF[MON.id] || MDEF.golem;
const say = (...a) => { if (!DEMO.on) sayCore(...a); }; // 操作方法の映像では文字を出さない
const num = (...a) => { if (!DEMO.on) numCore(...a); }; // 操作方法の映像ではダメージの数字を出さない(持ち主の希望)
import { aimFrom, mouseWorld, mouse, settings } from './controls.js';
import { sfx, playBgm } from './audio.js';
import { gear, MAT, atkOf, totalDef, lookOf, gearOf, itemInfo } from './data.js';
import { ACTS, MOVES, isHold, typeOf } from './weapons.js';
import { skillsOf, UNKNOWN } from './gems.js';
import { MONSTERS, DMG_OF, STATUS_THR, rollRewards, rollOne } from './monsters.js';
import { scatterDeco, drawDeco, DECO_SETS, decoSize } from './deco.js';
import { drawAmbient } from './ambient.js';
// 属性と状態異常の、1回あたりの効き方(手数の多い武器は1回が小さい)
const EMOT = { gs: 1.6, ax: 1.4, kt: 1, sp: 1, rp: .8, db: .55, bw: .8, mg: 1.2 };

const W = 2400, H = 1600;
// ベースキャンプは戦う場所とは別の場所。右の道から狩り場へ出る。狩り場からは歩いて戻れず、ダウンしたらキャンプから再出発。モンスターはキャンプに来ない
const CW = 1200, CH = 760, CAMP_SPAWN = { x: 600, y: 470 }, CAMP_CHEST = { x: 520, y: 330 }, CAMP_EXIT = { y: 430 }, FIELD_IN = { x: 150, y: 800 };
// 狩り場はモンスターごと(地面・置物・まわり)。golem: 岩場の草原 / dragon: 火山
const STAGES = {
  golem: { k: 'field', deco: ['meadow'], base: '#6c8a3c', tile: 'floor_field', tsc: .45, rocks: 1, tufts: 1, border: 'tree', map: '#55722f' },
  knight: { k: 'knight', deco: ['knight', 'ruins'], base: '#5a5a5c', tile: 'floor_knight', tsc: .42, rocks: 0, border: 'ruin', map: '#4a4a50' }, // 崩れた城跡(持ち主の stage_knight)
  wolf: { k: 'wolf', deco: ['wolf', 'wolfwood'], base: '#1e2430', tile: 'floor_wolf', tsc: .5, rocks: 0, border: 'wolfwood', map: '#2a3040' }, // 月夜の森(持ち主の stage_wolf)
  orc: { k: 'orc', deco: ['meadow', 'orc', 'orcfort'], base: '#5a4a2a', tile: 'floor_orc', tsc: .5, rocks: 0, border: 'pine', map: '#4a4a28' }, // 森のとりで(持ち主の stage_orc)

  // 2026-12-12 に届いた土地(stage_<土地>・deco_<土地>)。tile2 は地面のところどころに混ぜる絵、bimgs はまわりを囲む大物、flt は地面の明るさ
  desert: { k: 'desert', deco: ['desert', 'desertbig'], base: '#c8a060', tile: 'floor_desert', tile2: 'floor_desert2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_desert_redrock', 's_desert_dune1', 's_desert_dune2', 's_desert_cactus'], flt: 'brightness(.92)', map: '#b89050' },
  cave: { k: 'cave', deco: ['cave', 'cavebig'], base: '#2a2430', tile: 'floor_cave', tile2: 'floor_cave2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_cave_rocks1', 's_cave_rocks2', 's_cave_darkrock', 's_cave_pillar'], flt: 'brightness(.95)', map: '#3a3044' },
  snow: { k: 'snow', deco: ['snow', 'snowbig'], base: '#dce8f4', tile: 'floor_snow', tile2: 'floor_snow2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_snow_pine', 's_snow_snowrock', 's_snow_iceblock', 's_snow_pine'], flt: 'brightness(.9)', map: '#c0d0e0' },
  temple: { k: 'temple', deco: ['temple', 'templebig'], base: '#e8e0d0', tile: 'floor_temple', tile2: 'floor_temple2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_temple_pillar1', 's_temple_pillar2', 's_temple_pillar1'], flt: 'brightness(.85)', map: '#c8c0a8' },
  meadow2: { k: 'meadow2', deco: ['meadow2', 'meadow2big'], base: '#6a9a3a', tile: 'floor_meadow2', tile2: 'floor_meadow22', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_meadow2_oak', 's_meadow2_blossom', 's_meadow2_bush'], flt: 'brightness(.85) saturate(.9)', map: '#55722f' },
  crypt: { k: 'crypt', deco: ['crypt', 'cryptbig'], base: '#6a6a70', tile: 'floor_crypt', tile2: 'floor_crypt2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_crypt_pillar1', 's_crypt_pillar2', 's_crypt_graves'], flt: 'brightness(.8)', map: '#4a4a50' },
  shore: { k: 'shore', deco: ['shore', 'shorebig'], base: '#d8c8a0', tile: 'floor_shore', tile2: 'floor_shore2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_shore_rock1', 's_shore_rock2', 's_shore_coral'], flt: 'brightness(.92)', map: '#b0a080' },
  deepwood: { k: 'deepwood', deco: ['deepwood', 'deepwoodbig'], base: '#3a5a2a', tile: 'floor_deepwood', tile2: 'floor_deepwood2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_deepwood_tree1', 's_deepwood_tree2', 's_deepwood_tree3'], flt: 'brightness(.85)', map: '#2e4a22' },
  cliff: { k: 'cliff', deco: ['cliff', 'cliffbig'], base: '#6a6a70', tile: 'floor_cliff', tile2: 'floor_cliff2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_cliff_spire1', 's_cliff_spire2', 's_cliff_ledge'], flt: 'brightness(.9)', map: '#55555a' },
  sky: { k: 'sky', deco: ['sky', 'skybig'], base: '#e0e8f0', tile: 'floor_sky', tile2: 'floor_sky2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_sky_cloud', 's_sky_pillar1', 's_sky_ruin'], flt: 'brightness(.88)', map: '#c0d0e0' },
  abyss: { k: 'abyss', deco: ['abyss', 'abyssbig'], base: '#2a1a22', tile: 'floor_abyss', tile2: 'floor_abyss2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_abyss_spire1', 's_abyss_spire2', 's_abyss_tree'], flt: 'brightness(.95)', map: '#3a2430' },
  maze: { k: 'maze', deco: ['maze', 'mazebig'], base: '#4a3a50', tile: 'floor_maze', tile2: 'floor_maze2', tsc: .45, rocks: 0, border: 'gen', bimgs: ['s_maze_wall1', 's_maze_wall2', 's_maze_pillar'], flt: 'brightness(.9)', map: '#3a2a40' },
  dragon: { k: 'volcano', deco: ['volcano'], tile: 'floor_volcano', tsc: .5, base: '#2c201c', rocks: 0, lava: 1, border: 'crag', map: '#3a2a24' },
};
const CAMP_BOTTOM = 540; // キャンプの下の端(下の木の列に入りこまない)
const LAND = { skel: 'crypt', spider: 'cave', worm: 'desert', dknight: 'abyss', bear: 'snow', eagle: 'cliff', iceq: 'snow', tbeast: 'sky' }; // モンスターごとの土地(同じ土地は同じ狩り場)
let STG = STAGES.golem, lavas = [], campTrees = [], campDeco = [], fieldDeco = [], campSolids = [];
const inField = h => h.hp > 0 && (h === P ? P.zone !== 'camp' : !h.zn); // 狩り場にいる、生きているハンター
const ATK = k => !!(ACTS[k] && (ACTS[k].hit != null || ACTS[k].hits)); // 当たる瞬間がある技

let P, M, G, MON, net = null, rocks = [], tufts = [], patches = [], trees = [], remotes = new Map();
let onEnd = () => {}, onCamp = () => {};
const auth = () => !net || net.isHost; // モンスターを計算する側か
// 飲む時間(秒)。回復は飲んでいる間に少しずつ(ポーション1.6秒・ハイポーション2.0秒・全回復の薬2.4秒)。ごくっの間隔 DRINK_GULP
const DRINK_T = { pot: 1.6, hi: 2.0, full: 2.4 }, DRINK_GULP = .42;
// モンスターの体力は★の数で決める(持ち主の希望 2026-12-18: 普通は前の2倍、★ごとに大きく増える。★11の氷の女王が前の5倍の 18000 くらい)
// 上級はさらに1.15倍。前の hpMul は使わない(緊急・上級の差は★で付いている)
const HP_STAR = s => 4800 * Math.pow(1.141, Math.max(0, (s || 1) - 1));
function questHp(q, mon) { if (!q || !q.stars) return mon.hp * (q && q.hpMul || 1); return Math.round(HP_STAR(q.stars) * (/【超級】/.test(q.name || '') ? 1.6 : /【上級】/.test(q.name || '') ? 1.15 : 1)); } // 超級は体力多め(持ち主の希望)
// 氷のモンスター(凍らない・攻撃で凍らせてくる)と雷のモンスター(攻撃で麻痺させてくる)
const ICE_MON = { bear: 1, iceq: 1 }, THUNDER_MON = { eagle: 1, tbeast: 1 };
// ジャスト系(ジャスト回避・ガード・カウンター・相殺)の受付は少しだけ短く(持ち主の希望: 前の 85%)
const JWF = .85, jIn = (t, w) => !!w && t >= w[0] && t < w[0] + (w[1] - w[0]) * JWF;
// 技ゲージのたまり方(持ち主の希望: 前の半分、技ごとに調整)。重い一撃・溜めはたまりやすく、手数の多い技・飛び道具は控えめ
const GW_WT = { gs: 1.25, ax: 1.2, kt: 1, sp: 1, rp: .95, db: .8, bw: .85, mg: .9 };
const gaugeW = (k, lv) => (GW_WT[P.wt] || 1) * (1 + .12 * Math.min(5, lv || 0)) * (SWING_BIG[k] ? 1.1 : 1);

// ---------- 開始 ----------
export function startHunt(o) {
  net = o.net || null; onEnd = o.onEnd; onCamp = o.onCamp || (() => {});
  STG = STAGES[o.quest.stage || o.quest.monster] || STAGES[LAND[o.quest.monster]] || STAGES.golem;
  const rnd = seeded(o.seed || 11);
  rocks = []; let tries = 0;
  while (rocks.length < 13 && tries++ < 5000) {
    const r = { x: 160 + rnd() * (W - 320), y: 160 + rnd() * (H - 320), r: 34 + rnd() * 36 };
    if (Math.hypot(r.x - FIELD_IN.x, r.y - FIELD_IN.y) < 340 || Math.hypot(r.x - 1400, r.y - 850) < 260) continue;
    if (rocks.some(q => Math.hypot(q.x - r.x, q.y - r.y) < q.r + r.r + 130)) continue;
    r.v = Array.from({ length: 9 }, () => .82 + rnd() * .3); r.c = rocks.length % 3; r.id = rocks.length; rocks.push(r);
  }
  if (!STG.rocks) rocks = []; // 岩場はゴーレムの狩り場だけ
  lavas = []; if (STG.lava) { let n = 0; while (lavas.length < 9 && n++ < 3000) { const l = { x: 200 + rnd() * (W - 400), y: 160 + rnd() * (H - 320), rx: 70 + rnd() * 110, ry: 40 + rnd() * 60 };
    l.big = l.rx > 115; const li = cachedImg('assets/town/' + (l.big ? 'v_lava1' : 'v_lava2') + '.png'); if (li) l.ry = l.rx * li.height / li.width * .84 / YS; // 溶岩の絵の形に合わせる(熱い所は内側の溶岩だけ)
    if (Math.hypot(l.x - 1400, l.y - 850) < 300 || Math.hypot(l.x - FIELD_IN.x, l.y - FIELD_IN.y) < 300 || lavas.some(q => Math.hypot(q.x - l.x, q.y - l.y) < 300)) continue; lavas.push(l); } } // 溶岩だまり(今は飾り)
  campTrees = []; for (let x = -20; x <= CW + 20; x += 80) campTrees.push({ x: x + rnd() * 20, y: -10 + rnd() * 20, r: 48 + rnd() * 16 }, ...(x < CW - 200 ? [{ x: x + rnd() * 20, y: CH + 50 - rnd() * 20, r: 48 + rnd() * 16 }] : []));
  for (let y = 60; y <= CH - 40; y += 80) campTrees.push({ x: -10 + rnd() * 20, y: y + rnd() * 20, r: 48 + rnd() * 16 }); for (const y of [80, 160, 640, 720]) campTrees.push({ x: CW + 10 - rnd() * 20, y, r: 48 + rnd() * 16 });
  // 地面の花・草むらなど(殺風景にしない)。キャンプはテント・チェスト・道をよける。狩り場は草原だけ(火山は stage_volcano の絵が届いたら)
  campDeco = scatterDeco(rnd, 40, 60, 140, CW - 40, CH - 30, (x, y) => Math.hypot(x - 300, y - 230) > 170 && Math.hypot(x - CAMP_CHEST.x, y - CAMP_CHEST.y) > 80 && Math.hypot(x - 150, y - 300) > 70 && !(x > 740 && Math.abs(y - CAMP_EXIT.y) < 70) && Math.hypot((x - 560) / 300, (y - 430) / 190) > 1, ['meadow', 'camp']);
  campSolids = [{ x: 150, y: 300, r: 40 }, { x: CAMP_CHEST.x, y: CAMP_CHEST.y, r: 34 }, { x: CW - 160, y: CAMP_EXIT.y - 70, r: 16 }, ...campTrees.map(t => ({ x: t.x, y: t.y, r: t.r * .55 })), ...campDeco.filter(o => !o.d.flat).map(o => ({ x: o.x, y: o.y, r: (o.d.solid || Math.max(10, o.d.w * .32)) * o.s }))]; // キャンプの置物は平たい物以外すべてぶつかる
  fieldDeco = scatterDeco(rnd, 170, 80, 120, W - 80, H - 80, (x, y) => !rocks.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 40) && !lavas.some(l => Math.hypot((l.x - x) / (l.rx + 40), (l.y - y) / (l.ry + 30)) < 1) && !(x < 300 && Math.abs(y - FIELD_IN.y) < 70), STG.deco || ['meadow']); // 土地に合った飾り(絵が届くまで出ない物もある)
  tufts = Array.from({ length: 800 }, () => ({ x: rnd() * W, y: rnd() * H, s: 4 + rnd() * 6 }));
  patches = Array.from({ length: 12 }, () => ({ x: rnd() * W, y: rnd() * H, rx: 90 + rnd() * 200, ry: 60 + rnd() * 120 }));
  trees = [];
  for (let x = -20; x <= W + 20; x += 70) trees.push({ x: x + rnd() * 20, y: -20 + rnd() * 30, r: 46 + rnd() * 20 }, { x: x + rnd() * 20, y: H + 20 - rnd() * 30, r: 46 + rnd() * 20 });
  for (let y = 50; y <= H - 50; y += 70) trees.push({ x: -20 + rnd() * 30, y: y + rnd() * 20, r: 46 + rnd() * 20 }); for (let y = 50; y <= H - 50; y += 70) trees.push( { x: W + 20 - rnd() * 30, y: y + rnd() * 20, r: 46 + rnd() * 20 });
  if (STG.k === 'knight') for (const [n, w, sr, x, y] of [['kn_statue', 150, 46, W - 330, 240], ['kn_brazier', 64, 18, W - 470, 300], ['kn_brazier', 64, 18, W - 190, 300]]) { fieldDeco = fieldDeco.filter(o => Math.hypot(o.x - x, o.y - y) > sr + 60); fieldDeco.push({ d: { n, img: 'town/' + n, w, solid: sr }, x, y, s: 1 }); } // 奥の騎士の像と、両わきのかがり火
  if (STG.k === 'wolf') { const [x, y] = [W - 320, 230]; fieldDeco = fieldDeco.filter(o => Math.hypot(o.x - x, o.y - y) > 110); fieldDeco.push({ d: { n: 'wf_shrine', img: 'town/wf_shrine', w: 170, solid: 50 }, x, y, s: 1 }); } // 森の奥の古いほこら
  if (STG.k === 'orc') { // オークのとりで: 上は木の柵と門、まわりは針葉樹。小屋・見張り台・骨の山を端に置く
    trees = trees.filter(t => t.y > 60); for (let x = 40, k = 0; x <= W + 60; x += 168, k++) trees.push({ x, y: -6, r: 60, fence: Math.abs(x - W / 2) < 90 ? 'of_gate' : 'of_fence' });
    const big = [['of_hut', 250, 70, 300, 210], ['of_tower', 160, 46, W - 280, 230], ['of_hut', 240, 68, W - 340, H - 170], ['of_bonepile', 140, 40, W / 2 + 260, H - 150], ['of_tower', 150, 44, 420, H - 160]];
    for (const [n, w, sr, x, y] of big) { fieldDeco = fieldDeco.filter(o => Math.hypot(o.x - x, o.y - y) > sr + 50); fieldDeco.push({ d: { n, img: 'town/' + n, w, solid: sr }, x, y, s: 1, flip: x > W / 2 }); }
  }
  MON = MONSTERS[o.quest.monster];
  const s = o.save.stats, wpn = gear(s.equip.w), sk = skillsOf(s), L = id => sk[id] || 0;
  const slot = o.slot || 0;
  P = { zone: 'camp', x: CAMP_SPAWN.x + (slot % 4) * 30, y: CAMP_SPAWN.y + Math.floor(slot / 4) * 30, r: 15, a: 0, face: 1, hp: 100, red: 0, st: 100,
    pot: s.pouch['ポーション'] || 0, potG: s.pouch['ハイポーション'] || 0, pouch: { ...s.pouch }, act: null, inv: 0, buf: null, walk: 0, moving: false,
    atk: atkOf(wpn, s.lv[wpn.id]) * (1 + .02 * L('atk')), def: Math.min(.75, totalDef(s) + .01 * L('def')), sk, maxHp: 100 + 10 * L('hp'), name: o.name, look: lookOf(s.ap, gearOf(s)),
    wt: typeOf(wpn.id), gauge: 0, skillCD: 0, buffs: {}, sel: s.sel || '', elem: wpn.elem, stat: wpn.stat, mp: 100, stock: 0, bwc: 0, bwcT: 0, comboI: -1, comboT: 0, spOut: 0, spT: 0, jbuf: 0 };
  M = { x: 1400, y: 850, r: (MDEF[MON.id] || MDEF.golem).r, a: Math.PI, face: -1, hp: questHp(o.quest, MON) * (net && o.party > 1 ? .9 * o.party : 1) /* マルチは人数×0.9倍(2人1.8・3人2.7・4人3.6。持ち主の希望) */, max: 0, mode: 'idle', t: 1, atk: null, atkId: 0,
    fl: 0, stun: 0, enr: 0, calm: 0, limp: 0, seen: 0, legT: 0, wa: Math.PI, moving: false, hitT: 0, deadT: 0,
    dmg: Object.fromEntries(Object.keys(MON.parts).filter(k => MON.parts[k].brk).map(k => [k, 0])), broken: Object.fromEntries(Object.keys(MON.parts).filter(k => MON.parts[k].brk).map(k => [k, 0])),
    sb: {}, sthr: Object.fromEntries(Object.entries({ freeze: ICE_MON[MON.id] ? 0 : 2, ...MON.status }).map(([k, v]) => [k, v ? STATUS_THR[v] : 0])), poisonT: 0, poisonD: 0, imm: {}, flCD: 0, drz: 0, slpS: 0 };
  M.max = M.hp; P.hp = P.maxHp;
  G = { cdmg: {}, proj: [], bolts: [], spikes: [], echoes: [], state: 'play', time: 0, limit: o.quest.limit, quest: o.quest, carts: 0, stones: [], drops: [], dodge: 0, carved: [],
    endT: 0, ult: null, sendT: 0, mTarget: null, struck: -1, result: null };
  remotes = new Map(); { const hb = $('hlog'); if (hb) hb.innerHTML = ''; } // 記録は狩りごとに消す
  resetFX(); clearLog();
  follow(P.x, P.y, CW, CH, true);
  if (net) bindNet();
  say(o.quest.name + ' 開始!'); sfx('queststart'); // 持ち主の音(電車のクラクションを高く2倍速に)
}

// マルチの受信の登録(部屋主が引き継がれたときにも、新しい接続でもう一度呼ぶ)
function bindNet() {
    net.on('pst', (m, from) => { if (net.isHost) upRemote(from, m); });
    net.on('snap', m => { if (!net.isHost) applySnap(m); });
    net.on('hit', (m, from) => { if (net.isHost) applyHit(m.k, m.d, m.lv, m.sk, from, m.pd, m.sv); });
    net.on('strike', m => { if (!net.isHost) checkStrike(m); });
    net.on('sbolt', m => { if (!net.isHost) skyBolt(m.x, m.y, m.s, 1); });
    net.on('stpop', m => { if (!net.isHost && ST_NAME[m.k]) FX.nums.push({ x: M.x, y: M.y, z: 190, v: ST_NAME[m.k], t: 0, w: 1, c: ST_COL[m.k], big: 1 }); });
    net.on('stones', m => { if (!net.isHost) addStones(m); });
    net.on('mfx', m => { if (!net.isHost && MFX[m.k]) MFX[m.k](m.d || {}); });
    net.on('rockbreak', m => { if (!net.isHost) breakRock(m.id); });
    net.on('cbreak', m => { if (!net.isHost) breakCrystal(m.i | 0); });
    net.on('say', m => { if (!net.isHost) { const t = String(m.msg).slice(0, 60); hlog(t); if (/破壊/.test(t)) sfx('break'); if (/激突/.test(t)) sfx('crash'); } });
    net.on('drop', m => { if (!net.isHost) G.drops.push(m); });
    net.on('faint', (m, from) => { if (net.isHost) net.broadcast({ t: 'faint', id: from }, from); const r = remotes.get(net.isHost ? from : m.id); if (r) hlog(r.name + ' がダウンした! 近くで左クリック(調べる)で起こせる'); });
    net.on('revive', (m, from) => { if (net.isHost) net.broadcast(m, from); if (m.id === net.myId) revived(); });
    net.on('ultuse', (m, from) => { if (net.isHost) net.broadcast(m, from); if (SL('motiv')) { P.mot = 30; say('仲間の奥義でやる気が出た!(30秒 攻撃・防御アップ)'); } });
    net.on('wheal', (m, from) => { if (net.isHost) net.broadcast(m, from); if (P.hp > 0 && Math.hypot(m.x - P.x, m.y - P.y) < 1000) { const h = P.maxHp * m.p; P.hp = Math.min(P.maxHp, P.hp + h); P.red = Math.max(0, P.red - h); burst(P.x, P.y, 40, 12, '#8affb0', 120); } });
    net.on('heal', (m, from) => { if (net.isHost) net.broadcast(m, from); if (Math.hypot(m.x - P.x, m.y - P.y) < 1000) healMe(m.hl); healFxAllies(m.x, m.y); tagFX('ally'); });
    net.on('end', m => { if (!net.isHost) finish(m); });
    net.on('peerleft', id => { remotes.delete(id); });
    net.on('chat', (m, from) => { // 定型文: 部屋主が全員に配る
      const msg = String(m.msg || '').slice(0, 40); if (!msg) return;
      const id = net.isHost ? from : m.id;
      if (net.isHost) net.broadcast({ t: 'chat', id: from, msg }, from);
      if (id === net.myId) return;
      bubbles.set(id, { text: msg, until: performance.now() + 4000 });
      const r = remotes.get(id); say((r ? r.name : 'ハンター') + ':' + msg); sfx('tick');
    });
}
// 狩りの最中の定型文
const bubbles = new Map();
export function huntChat(msg) {
  msg = String(msg).trim().slice(0, 40); if (!msg || !net) return;
  bubbles.set(net.myId, { text: msg, until: performance.now() + 4000 });
  if (net.isHost) net.broadcast({ t: 'chat', id: net.myId, msg }); else net.send({ t: 'chat', msg });
}
function drawBubble(id, x, y) { const b = bubbles.get(id); if (b && b.until > performance.now()) bubble(x, y, b.text); }
// 部屋主が替わった: 新しい接続に付け替える。自分が新しい部屋主なら、モンスターの計算を引き継ぐ
export function huntRebind(n) {
  net = n; net.clear('hunt'); bindNet();
  if (net.isHost) { M.hp = Math.max(1, (M.hpR ?? 1) * M.max); M.seen = 1; if (M.tx != null) { M.x = M.tx; M.y = M.ty; } remotes = new Map(); G.reb = G.time; if (!M.atk && M.mode === 'atk') M.mode = 'idle'; M.t = .5; }
}

// ---------- 入力 ----------
function act(k, o) {
  P.act = Object.assign({ k, t: 0, dur: 1 }, ACTS[k] || {}, o || {});
  const A = P.act, def = k === 'roll' || k === 'jg' || A.counter || A.parry || A.just;
  if (def && G) { A.spam = G.time - (P.defT ?? -9) < .5; P.defT = G.time; } // 連打ならジャスト・カウンターなし
  return A;
}
// 攻撃の向き: マウス/右スティックの向き → 無ければ移動の向き
function faceInput() { const am = aimFrom(P.x, P.y); if (am != null) { P.a = am; return; } const v = inp(); if (v.l > .2) P.a = Math.atan2(v.y, v.x); }
const STOCK_MAX = 5;
const hitsOf = A => A.hits || (A.hit != null ? [A.hit] : []);
const lastHit = A => { const h = hitsOf(A); return h.length ? h[h.length - 1] : A.cut ? A.cut.t1 : null; };
// 左クリックの技(連撃)で、モンスターが届く所にいれば自動でモンスターの方を向く(弓などの飛び道具は除く。魔法は杖で殴る技だけ)
function autoFace(k, d) {
  if (P.wt === 'bw' || d.proj || d.beam || !MOVES[P.wt].combo.includes(k)) return;
  if (!M || M.hp <= 0 || M.mode === 'dead' || P.zone === 'camp') return;
  const dist = Math.hypot(M.x - P.x, M.y - P.y), reach = (d.rng || 80) + (d.lg || 0) + (M.r || 50) + 20;
  if (dist <= reach) { P.a = Math.atan2(M.y - P.y, M.x - P.x); if (Math.abs(Math.cos(P.a)) > .1) P.face = Math.cos(P.a) > 0 ? 1 : -1; }
}
// 技を始める(MP・スタミナ・ストックが足りなければ始めない)
function startMove(k, o) {
  const d = ACTS[k]; if (!d) return false;
  if (d.mp && P.mp < d.mp) { say('MPが足りない'); return false; }
  if (d.cost && P.st < d.cost * .5) { say('スタミナが足りない'); return false; }
  if (d.stock && P.stock < d.stock) { say(MOVES[P.wt].stock + 'ストックが足りない(' + P.stock + '/' + d.stock + ')'); return false; }
  if (d.mp) P.mp -= d.mp; if (d.cost && !P.buffs.stam) P.st = Math.max(0, P.st - stFix(d.cost));
  autoFace(k, d);
  begin(act(k, o)); return true;
}
// 今の行動を中断して次を出せるか
function free(A) {
  if (!A) return true;
  if (A.ult || A.seq || A.k === 'dead' || A.k === 'down' || A.k === 'flinch' || A.k === 'tired' || A.k === 'ears' || A.k === 'drink' || A.k === 'revive' || A.k === 'tele') return false;
  if (A.k === 'ktK' || A.k === 'jg' || A.hold) return true;
  const lh = lastHit(A); return lh != null && A.t > lh + .05;
}
// ---- 左右ボタン ----
// 押した瞬間に出る技(ガード・相殺・受け流し・ヒール) / 短く押して離した / 長押しになった / 長押しを離した
// 左右同時長押し: 奥義
const BTN = { L: { down: 0, t: 0, used: 0, hold: 0 }, R: { down: 0, t: 0, used: 0, hold: 0 }, both: null };
const HOLD_L = .2, HOLD_R = .2, BOTH_GAP = .14, BOTH_HOLD = .4;
const now = () => performance.now() / 1000;
export function huntButton(id, isDown, fromPad) {
  if (!P || G.state !== 'play') return;
  if (isDown && id === 'L' && nearChest() && !P.act) { onCamp('chest'); return; }
  if (isDown && id === 'L' && !P.act && P.hp > 0) { const dr = downedNear(); if (dr) { startRevive(dr); return; } } // ダウンした仲間の近くで左: 起こす
  if (P.act && (P.act.k === 'revive' || P.act.k === 'tele')) return; // 起こしている間・テレポートの詠唱中は回避以外できない // キャンプのチェストの前で左: チェストを開く
  const b = BTN[id], o = BTN[id === 'L' ? 'R' : 'L'], t = now();
  if (isDown) {
    if (b.down) return;
    Object.assign(b, { down: 1, t, used: 0, hold: 0 });
    if (o.down && !o.hold && t - o.t < BOTH_GAP && !fromPad) { BTN.both = { t, held: 0 }; b.used = o.used = 1; return; } // 同時押し(コントローラーは同時押しの奥義なし。LB で奥義)
    if (P.hp > 0 && wDown(id)) b.used = 1;
    return;
  }
  if (!b.down) return;
  b.down = 0;
  if (BTN.both) { if (!o.down) BTN.both = null; wUp(id); return; }
  if (b.used) { wUp(id); return; }
  if (P.hp <= 0) return;
  if (b.hold) wHoldEnd(id); else wTap(id);
}
function stepButtons() {
  const t = now();
  if (BTN.both) { if (!BTN.both.held && BTN.L.down && BTN.R.down && t - BTN.both.t > BOTH_HOLD) { BTN.both.held = 1; huntPress('ult'); } return; }
  if (P.hp <= 0) return;
  if (BTN.L.down && !BTN.L.used && !BTN.L.hold && t - BTN.L.t > HOLD_L) { BTN.L.hold = 1; wHold('L'); }
  if (BTN.R.down && !BTN.R.used && !BTN.R.hold && t - BTN.R.t > HOLD_R) { BTN.R.hold = 1; wHold('R'); }
}
// 押した瞬間
function wDown(id) {
  const A = P.act, w = P.wt;
  if (w === 'gs' || w === 'ax') {
    if (id === 'R' && free(A)) { faceInput(); act('jg'); return true; } // ガード(出始めはジャストガード)
    if (id === 'L' && A && A.k === 'jg' && now() - BTN.R.t > BOTH_GAP) { faceInput(); startMove(w === 'gs' ? 'gsO' : 'axO'); return true; } // 相殺
  }
  if (w === 'kt' && A && (A.k === 'ktK' || A.k === 'ktCt' && A.t > .3)) {
    if (id === 'R') { act('ktCt'); return true; } // 受け流し
    if (id === 'L') { faceInput(); startMove('kt3s'); return true; } // 構えを解いて三連
  }
  if (w === 'bw' && id === 'R' && A && A.k === 'bwC' && A.lv > 0) { faceInput(); startMove('bwB', { lv: A.lv }); BTN.L.used = 1; return true; } // チャージ中の右: チャージを使って飛び退き撃ち
  if (w === 'sp' && id === 'L' && A && A.k === 'spC' && A.lv >= 3) { faceInput(); startMove('spX'); BTN.R.used = 1; return true; } // 槍: 投げの溜めが最大のときに左で、相殺して3連突き
  if (w === 'mg' && id === 'L' && A && A.k === 'mgT' && A.full) { // ヒール
    if (P.mp < 100) { say('ヒールにはMPが満タン必要'); return true; }
    P.mp = 0; act('mgH'); return true;
  }
  return false;
}
// 短く押して離した
function wTap(id) {
  const A = P.act, w = P.wt, mv = MOVES[w];
  if (id === 'L') {
    if (w === 'sp' && P.spOut) { say('槍が戻るのを待とう'); return; }
    const ci = A ? mv.combo.indexOf(A.k) : -1;
    if (ci >= 0) { if (A.t > (hitsOf(A)[0] || 0) * .5) P.buf = mv.combo[(ci + 1) % mv.combo.length]; return; }
    if (!free(A)) return;
    faceInput(); startMove(P.comboT > 0 ? mv.combo[(P.comboI + 1) % mv.combo.length] : mv.combo[0]); return;
  }
  if (!free(A)) { if (A && ATK(A.k)) P.buf = 'R'; return; }
  faceInput();
  if (w === 'db') startMove('dbD');
  else if (w === 'kt') startMove('ktD');
  else if (w === 'mg') startMove('mgF');
  else if (w === 'bw') startMove('bwB');
  else if (w === 'rp') startMove('rpD');
  else if (w === 'sp') { if (P.spOut) say('槍が戻るのを待とう'); else startMove('spT', { lv: 0 }); }
}
// 長押しになった
function wHold(id) {
  const A = P.act, w = P.wt; if (!free(A)) return;
  faceInput();
  if (id === 'L') {
    if (w === 'sp' && P.spOut) { say('槍が戻るのを待とう'); return; }
    const k = { gs: 'gsC', db: 'dbR', kt: 'ktU', ax: 'axC', mg: 'mgI', bw: 'bwC', rp: 'rpU', sp: 'spR' }[w];
    if (k === 'ktU' && P.stock < 1) { say('カウンターストックがない(構えから受け流してためる)'); return; }
    startMove(k, { lv: 0 }); return;
  }
  if (w === 'sp' && P.spOut) { say('槍が戻るのを待とう'); return; }
  if (w === 'bw' && P.stock < 1) { say('回避ストックがない(ジャスト回避でためる)'); return; }
  const k = { db: 'dbT', kt: 'ktK', mg: 'mgT', bw: 'bwL', rp: 'rpE', sp: 'spC' }[w];
  if (k) startMove(k, { lv: 0 });
}
// 長押しを離した
function wHoldEnd(id) {
  const A = P.act; if (!A) return;
  if (id === 'L') {
    if (A.k === 'gsC') { const perfect = A.lv === 3 && A.t - A.t3 < .3; if (perfect) { say('会心の溜め斬り!'); FX.flash = 0; } startMove('gsR', { lv: perfect ? 4 : A.lv }); }
    else if (A.k === 'axC') { const lv = A.lv, R = ACTS.axR; startMove('axR', { lv, dur: .95 + lv * .22, hit: .42 + lv * .06, lg: 20 + lv * 30, cost: 10 + lv * 4 }); if (lv >= 5) say('大地割り!'); void R; } // 段階が高いほど高く、前へ斜めに跳んで叩き割る
    else if (A.k === 'bwC') { if (A.lv > 0) { startMove('bwV', { lv: A.lv }); fxs('bw_triple', P.x + Math.cos(P.a) * 150, P.y + Math.sin(P.a) * 150, 46, 230, .4, { hold: .3, rot: Math.atan2(Math.sin(P.a) * YS, Math.cos(P.a)) }); } else { P.act = null; startMove('bw1'); } } // チャージを離すと3連射(チャージはここで使い切る)
    else if (A.k === 'mgI' || A.k === 'spR') P.act = null;
    return;
  }
  if (A.k === 'mgT') { P.act = null; if (A.full) startMove('mgB'); } // MPが足りなければ溜めをやめて普通に戻る
  else if (A.k === 'spC') startMove('spT', { lv: A.lv });
}
// 押した瞬間に始めた技のボタンを離した
function wUp(id) {
  const A = P.act; if (!A) return;
  if (id === 'R' && A.k === 'jg') { if (A.t < .4) { A.hold = 0; A.dur = .4; } else P.act = null; } // 短く押したガードも少しは続く
}

export function huntPress(k) {
  const A = P.act, v = inp(), mv = MOVES[P.wt];
  if (G.state !== 'play' || P.hp <= 0) return;
  if (k === 'interact') { const dr = downedNear(); if (dr && !P.act) startRevive(dr); else if (nearChest()) onCamp('chest'); return; }
  if (k === 'roll') {
    if (A && A.k === 'revive') { P.act = null; say('起こすのをやめた'); }
    else if (A && A.k === 'tele') { P.act = null; say('テレポートをやめた'); }
    else if (A && !free(A)) { if (ATK(A.k) || A.cut) P.buf = 'roll'; return; }
    if (A && A.ult) return;
    if (mv.blink && P.blinkCD > 0) return; // 瞬間移動は続けて使えない(使えないときはスタミナも減らさない: 2.23)
    const cost = mv.rollCost || 20; if (P.st < cost * .75) return; if (!P.buffs.stam) P.st -= stFix(cost);
    const a = v.l > .2 ? Math.atan2(v.y, v.x) : P.a; P.a = a; P.buf = null; sfx('roll');
    if (mv.blink) { // 魔法: 瞬間移動
      P.blinkCD = .75;
      burst(P.x, P.y, 40, 14, '#b48cff', 160); fxs('mg_out', P.x, P.y, 50, 120, .45, { hold: .3 }); P.x += Math.cos(a) * 150; P.y += Math.sin(a) * 150; pushOut(P, 40);
      burst(P.x, P.y, 40, 14, '#b48cff', 160); fxs('mg_in', P.x, P.y, 50, 120, .45, { pop: 1, hold: .3 }); act('blink', { dur: .38, a }); P.inv = Math.max(P.inv, .3); return;
    }
    act('roll', { dur: P.wt === 'db' ? .4 : .48, a, sx: P.x, sy: P.y }); return;
  }
  if (k === 'ult') { // 左右同時長押し: 奥義
    if (A && !free(A) && !A.hold) return;
    if (P.gauge < 100) { say('技ゲージがたまっていない(' + Math.floor(P.gauge) + '%)'); return; }
    P.gauge = 0; act('ult', { name: mv.ult, dur: UEND - .4 }); P.inv = Math.max(P.inv, UEND); ultStart();
    return;
  }
  if (k === 'itemNext' || k === 'itemPrev') { const L = itemList(), i = L.indexOf(P.sel); P.sel = L[((i < 0 ? 0 : i) + (k === 'itemNext' ? 1 : -1) + L.length) % L.length]; G.ibT = performance.now(); sfx('tick'); return; } // アイテムの切り替え(いつでも)
  if (A) return;
  const full = () => P.hp >= P.maxHp - .5 && !(P.pz > 0) && !(net && SL('wide')); // 体力が満タンのときは、まちがって飲んでもへらない(広域で仲間を回復するときは飲める)
  if ((k === 'drink' && P.pot > 0 || k === 'drinkG' && P.potG > 0) && full()) { say('体力は満タンです'); return; }
  if (k === 'drink') { if (P.pot <= 0) { say('ポーションがない!'); return; } P.pot--; act('drink', { dur: DRINK_T.pot, heal: 40, ic: 'potion' }); }
  else if (k === 'drinkG') { if (P.potG <= 0) { say('ハイポーションがない!'); return; } P.potG--; act('drink', { dur: DRINK_T.hi, heal: 75, ic: 'hipotion' }); }
  else if (k === 'item') { // 右下のアイテム欄で選んでいる物を使う
    const L = itemList(); if (!L.includes(P.sel)) P.sel = L[0]; const n = P.sel;
    if (n === 'ポーション') huntPress('drink'); else if (n === 'ハイポーション') huntPress('drinkG');
    else if (!(P.pouch[n] > 0)) say(n + 'がない!');
    else if (itemInfo(n).tele) { if (P.zone === 'camp') { say('キャンプでは使えない'); return; } if (A && !free(A)) return; P.act = { k: 'tele', t: 0, dur: 999, need: itemInfo(n).tele, item: n }; P.buf = null; sfx('cast'); say('テレポートの詠唱…(回避でやめる)'); }
    else { const it = itemInfo(n); if (it.heal && full()) { say('体力は満タンです'); return; } if (it.heal) act('drink', { dur: DRINK_T.full, heal: it.heal >= 999 ? 9999 : it.heal, item: n, ic: it.key }); else { act('drink', { dur: 1.1, item: n, ic: it.key }); sfx('drink'); } P.pouch[n]--; }
  }
}
// 技の名前を画面に大きく出す
function banner(name, big) {
  if (DEMO.on) return;
  const e = $('ultban'); if (!e) return;
  e.textContent = name; e.className = 'ultban' + (big ? ' big' : '') + ' on';
  clearTimeout(banner.t); banner.t = setTimeout(() => e.classList.remove('on'), big ? 1800 : 1100);
}
// 選んで使えるアイテム(ポーション以外の、手持ちの使う物)
const selList = () => Object.keys(P.pouch).filter(n => P.pouch[n] > 0 && n !== 'ポーション' && n !== 'ハイポーション' && itemInfo(n).cat === 'use');
// 右下のアイテム欄に並ぶ物(ポーション・ハイポーションはいつも、ほかは持っている物だけ)
document.addEventListener('pointerdown', e => { const u = e.target.closest && e.target.closest('[data-iu]'); if (!u || !P || !G || G.state !== 'play') return; e.preventDefault(); e.stopPropagation(); P.sel = u.dataset.iu; huntPress('item'); }, true); // スマホ: 下の真ん中の持ち物を押すと使う
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-ib]'); if (!b || !P || !G || G.state !== 'play') return; e.preventDefault(); e.stopPropagation(); huntPress(b.dataset.ib); }, true); // 右下のアイテム欄をタップ
const itemList = () => ['ポーション', 'ハイポーション', ...selList()];
const itemCount = n => n === 'ポーション' ? P.pot : n === 'ハイポーション' ? P.potG : P.pouch[n] || 0;
export function huntRelease() { /* 互換のため残す(離したときの処理は huntButton で) */ }

// ---------- 技の始まり(道筋のある大技の準備) ----------
// 狙う相手: 画面に見えている距離のモンスター。いなければ正面
function targetPoint(range) {
  if (M.mode !== 'dead' && !M.air && Math.hypot(M.x - P.x, M.y - P.y) < range) return { x: M.x, y: M.y, on: 1 };
  return { x: P.x + Math.cos(P.a) * 200, y: P.y + Math.sin(P.a) * 200, on: 0 };
}
function begin(A) {
  const k = A.k, a = P.a;
  if (A.cut) { if (A.back) P.a = a + Math.PI; A.sx = P.x; A.sy = P.y; A.hitDone = 0; }
  if (A.combo !== false && MOVES[P.wt].combo.includes(k)) { P.comboI = MOVES[P.wt].combo.indexOf(k); }
  if (k === 'rpE' || k === 'bwB') { A.sx = P.x; A.sy = P.y; }
  if (k === 'spX') fxs('sp_fan', P.x + Math.cos(P.a) * 110, P.y + Math.sin(P.a) * 110, 55, 200, .45, { pop: 1, hold: .4, rot: Math.atan2(Math.sin(P.a) * YS, Math.cos(P.a)) }); // 相殺の構えの光
  if (k === 'rpE') fxs('rp_flip', P.x - Math.cos(P.a) * 75, P.y - Math.sin(P.a) * 75, 70, 190, .45, { hold: .5, flip: Math.cos(P.a) > 0 ? 1 : 0 }); // バク転の弧
  if (k === 'bwB') fxs('bw_slide', P.x - Math.cos(P.a) * 60, P.y - Math.sin(P.a) * 60, 10, 200, .45, { hold: .3, alpha: .9, flip: Math.cos(P.a) > 0 ? 0 : 1 }); // 低く滑る跡
  if (!A.seq) return;
  const c = targetPoint(650), path = [{ t: 0, x: P.x, y: P.y }], hits = [];
  const ca = c.on ? Math.atan2(c.y - P.y, c.x - P.x) : a, cx = Math.cos(ca), cy = Math.sin(ca);
  const push = (t, x, y, hit, o) => { path.push(Object.assign({ t, x, y }, o)); if (hit) hits.push({ t, dmg: hit }); };
  if (k === 'dbR') { // 十連乱舞: 相手をはさんで前後に10回切り抜ける
    P.stock -= 2; let t = .1, s = -1; push(t, c.x - cx * 110, c.y - cy * 110); fxs('db_ran', c.x, c.y, 50, 300, 1.0, { pop: 1, hold: .7 }); // 十連乱舞の交差する斬線
    for (let i = 0; i < 10; i++) { t += .06; s = -s; const o = (Math.random() - .5) * 50; push(t, c.x + cx * 110 * s - cy * o, c.y + cy * 110 * s + cx * o, 12); }
    A.dur = t + .3; sfx('roll');
  } else if (k === 'dbT') { // 瞬影斬り: 相手の前に一瞬で移り、切り抜ける
    P.stock -= 1; ghostAt(P.x, P.y); fxs('db_shadow', P.x, P.y, 50, 150, .6, { hold: .2, flip: Math.cos(ca) < 0 }); fxs('db_line', c.x, c.y, 46, 360, .5, { rot: Math.atan2(cy * YS, cx), hold: .4 }); push(.05, c.x - cx * 95, c.y - cy * 95, 0, { jump: 1 }); push(.24, c.x + cx * 120, c.y + cy * 120, 42); A.dur = .55; sfx('roll');
  } else if (k === 'ktU') { // 納刀乱斬: 切り抜けを繰り返してから納刀し、遅れて斬撃がまとめて入る
    const n = P.stock; P.stock = 0; A.n = n; let t = .08, s = -1; push(t, c.x - cx * 120, c.y - cy * 120);
    for (let i = 0; i < 4; i++) { t += .1; s = -s; push(t, c.x + cx * 130 * s + (i % 2 ? 20 : -20) * cy, c.y + cy * 130 * s - (i % 2 ? 20 : -20) * cx); }
    fxs('kt_ran', c.x, c.y, 50, 300, t + .5, { pop: 1, hold: .6 }); // 納刀乱斬: 空間に走る斬線
    A.pose = t + .05; A.burstT = t + .05 + 1.3; A.cx = c.x; A.cy = c.y; A.dur = A.burstT + n * 2 * .09 + .35; A.end = s; sfx('roll');
  } else if (k === 'rpU') { // 四方切り抜け: ストック1つにつき1往復、向きを変えながら
    const n = P.stock; P.stock = 0; let t = .06; const D = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4, Math.PI / 8];
    for (let i = 0; i < n; i++) { const d = ca + D[i], dx = Math.cos(d), dy = Math.sin(d); push(t + .04, c.x - dx * 125, c.y - dy * 125, 0, { jump: i > 0 }); t += .14; push(t, c.x + dx * 125, c.y + dy * 125, 22); t += .12; push(t, c.x - dx * 125, c.y - dy * 125, 22); t += .02; }
    t += .16; push(t, path[0].x, path[0].y); A.dur = t + .2; sfx('roll');
  }
  A.path = path; A.hitList = hits; A.hi = 0;
}
function ghostAt(x, y) { FX.p.push(...Array.from({ length: 10 }, () => ({ x: x + (Math.random() - .5) * 20, y, z: 10 + Math.random() * 50, vx: 0, vy: 0, vz: 20, t: 0, l: .35, c: 'rgba(200,190,255,.8)' }))); }
// 通り道の軌跡
function trail(x1, y1, x2, y2, c) { FX.lines.push({ x1, y1, x2, y2, t: 0, l: .22, c: c || 'rgba(255,255,255,.75)', w: 7, z: 36 }); }

// ---------- 当たり判定・ダメージ ----------
const hitParts = () => M.air ? [] : MD().hit(M); // 跳んでいる間は当たらない
// 武器ごとの技のエフェクトの絵(assets/fx。持ち主の fx_katana・fx_gs・fx_db)。無い技は共通の slash_w/g/r
const WFX = { kt1: 'kt_men', kt2: 'kt_do', kt3: 'kt_tsuki', ktCs: 'kt_age', kt3s: 'kt_do', gs1: 'gs_down', gs2: 'gs_sweep', gsO: 'gs_parry', mg1: 'mg_hit', mg2: 'mg_hit', mg3: 'mg_hit', ax1: 'ax_down', axO: 'ax_up', db1: 'db_a', db2: 'db_b', db3: 'db_c', db4: 'db_spin' };
const fxOf = A => A.k === 'axR' ? 'ax_drop' : A.k === 'gsR' ? ['gs_c1', 'gs_c1', 'gs_c2', 'gs_c3', 'gs_crit'][Math.min(4, A.lv || 0)] : WFX[A.k];
const CUTFX = { kt4: 'kt_nuke', ktD: 'kt_nuke', dbD: 'db_dash', rpD: 'rp_line', spX: 'sp_line' }; // 切り抜けの通り道に残る一閃
const SPARK = { kt: 'kt_spark', db: 'db_spark', gs: 'gs_guard', ax: 'ax_guard', bw: 'bw_hit', rp: 'rp_star', sp: 'sp_star' }; // 当たった所の火花
const SWING_BIG = { gs1: 1, gs2: 1, gsR: 1, gsO: 1, ax1: 1, axR: 1, axO: 1, db4: 1, ktCs: 1, sp3: 1 };
const lvv = (v, lv) => Array.isArray(v) ? v[Math.min(lv, v.length - 1)] : v;
// 近接攻撃: 届く範囲の部位のうち、一番優先度の高い部位に当てる
function swing(A) {
  const lv = A.lv || 0, dmg = lvv(A.dmg, lv) * (A.boost || 1), rng = lvv(A.rng, lv), arc = lvv(A.arc, lv);
  const wf = fxOf(A);
  const RPF = { rp1: 'rp_thrust', rp2: 'rp_thrust', rp3: 'rp_big', rpE: 'rp_thrust2', sp1: 'sp_thrust', sp2: 'sp_thrust', sp3: 'sp_big', spR: 'sp_line', spX: 'sp_twist' }[A.k]; // 槍も同じく // レイピアの突きは持ち主の光の筋(弧は出さない)
  if (RPF) { const an = Math.atan2(Math.sin(P.a) * YS, Math.cos(P.a)), L = rng * (A.k === 'rp1' || A.k === 'rp2' || A.k === 'spR' ? 1.3 : 1.7); fxs(RPF, P.x + Math.cos(P.a) * L * .45, P.y + Math.sin(P.a) * L * .45, P.tip && (P.wt === 'rp' || P.wt === 'sp') ? cl(-P.tip.dy, 25, 80) : 50, L, .25, /* 突きの光は剣先の高さに(ずれていた) */ { pop: 1, hold: .35, rot: an, alpha: P.wt === 'sp' ? .75 : 1 }); if (A.k === 'rpE') fxs('rp_burst', P.x + Math.cos(P.a) * rng, P.y + Math.sin(P.a) * rng, 55, 160, .3, { pop: 1, hold: .3, rot: an }); if (A.k === 'spX') fxs('sp_shards', P.x + Math.cos(P.a) * rng, P.y + Math.sin(P.a) * rng, 60, 170, .4, { hold: .3, rot: an }); if (A.k === 'rp3') fxs('rp_petals', P.x + Math.cos(P.a) * rng * .8, P.y + Math.sin(P.a) * rng * .8, 60, 150, .6, { hold: .4, rot: an, vz: 20 }); }
  else if (arc < 6) FX.arcs.push({ x: P.x, y: P.y, a: P.a, arc, r: rng * (A.k === 'gsR' ? 1 + .12 * lv : 1), t: 0, big: !!SWING_BIG[A.k], gold: A.k === 'gsR' && lv >= 3 || A.boost > 1 || A.k === 'ktCs', img: wf });
  else if (wf) fxs(wf, P.x, P.y, 46, rng * 2.3, .32, { pop: 1, hold: .35 }); // 短剣の回転斬り
  else FX.rings.push({ x: P.x, y: P.y, t: 0, R: rng, l: .6, c: lv >= 5 ? '#ffb040' : '#fff0d0', w: lv >= 5 ? 12 : 7, fill: lv >= 5 ? 'rgba(255,150,40,.25)' : null });
  if (A.k === 'gsR' && lv >= 2) fxs('gs_ring', P.x + Math.cos(P.a) * rng * .6, P.y + Math.sin(P.a) * rng * .6, 0, 160 + lv * 50, .6, { g: 1, pop: 1, hold: .3 }); // 溜め斬りの衝撃波
  if (A.k === 'axR' || A.k === 'ax1') { const gx = P.x + Math.cos(P.a) * rng * .55, gy = P.y + Math.sin(P.a) * rng * .55; fxs('ax_crack', gx, gy, 0, 140 + lv * 40, .9, { g: 1, hold: .5 }); if (A.k === 'axR' && lv >= 3) fxs('ax_ring', gx, gy, 0, 200 + lv * 60, .6, { g: 1, pop: 1, hold: .3 }); if (A.k === 'axR' && lv >= 5) fxs('ax_quake', gx, gy, 40, 340, .9, { pop: 1, hold: .5 }); if (A.k === 'axR' && lv >= 2) fxs('ax_dust', gx, gy, 30, 160 + lv * 30, .8, { add: 0, grow: .4, hold: .3, alpha: .85 }); } // 斧: 叩き割った地割れ・衝撃波・大地割り・土煙
  if (A.k === 'axR' && lv >= 3) { FX.shake = Math.max(FX.shake, 8 + lv * 3); for (let i = 0; i < 6 + lv * 4; i++) { const a = Math.random() * TAU, r = Math.random() * rng; burst(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, 5, 3, '#a89878', 200); } sfx('crash'); }
  sfx(SWING_BIG[A.k] ? 'bigswing' : 'swing');
  if (M.mode === 'dead') return;
  let best = null;
  for (const q of hitParts()) {
    const dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy);
    if (d > rng + q.r) continue;
    if (arc < 6 && d > q.r && Math.abs(ad(Math.atan2(dy, dx), P.a)) > arc / 2 + Math.asin(Math.min(1, q.r / d))) continue;
    const pr = MD().parts[q.k].pr; if (!best || pr > best.pr) best = Object.assign({ pr }, q);
  }
  if (!best) return;
  if (A.mpGain) { P.mp = Math.min(100, P.mp + A.mpGain); fxs('mg_mp', P.x, P.y, 60, 46, .6, { hold: .3, vz: 40 }); if (A.k === 'mg3') fxs('mg_burst', best.x, best.y, 80, 150, .3, { pop: 1, hold: .3 }); } // 杖で殴るとMPが戻る(青い光の粒)
  hitPart(best, dmg, Math.min(3, lv), A.k, A.weak || 0, true);
}
// 一番優先度の高い部位に当てる(切り抜け・乱舞など、位置が決まっている当たり)
function hitAt(x, y, r, dmg, k, lv) { if (M.mode === 'dead') return false; const best = bestIn(x, y, r); if (!best) return false; hitPart(best, dmg, lv || 0, k, ACTS[k] && ACTS[k].weak || 0, true); return true; }
// 線分に当たる部位(切り抜けの通り道・光線)
function lineBest(x1, y1, x2, y2, w) {
  let best = null; const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1;
  for (const q of hitParts()) { const u = cl(((q.x - x1) * dx + (q.y - y1) * dy) / L2, 0, 1), d = Math.hypot(x1 + dx * u - q.x, y1 + dy * u - q.y); if (d < w + q.r) { const pr = MD().parts[q.k].pr; if (!best || pr > best.pr) best = Object.assign({ pr }, q); } }
  return best;
}
// 部位にダメージを与える(近接も弾も共通)
function hitPart(best, dmg, lv, k, weak, melee) {
  if (M.atk && ULT_NAME[M.atk.k]) { FX.nums.push({ x: best.x, y: best.y, z: 90, v: '無効', t: 0, w: 1 }); sfx('clang'); return; } // モンスターの大技(必殺)の間は無敵(持ち主の希望)
  const sm = (melee ? 1.1 : 1) * (melee && P.wt === 'mg' ? 1 / 3 : 1); // 近接はいつでも全力(鋭さの仕組みはなし)。杖で直接殴るのは1/3(持ち主の希望)
  const part = MON.parts[best.k];
  let mul = part.hz[DMG_OF[P.wt]] / 50 * (M.mode === 'stun' || M.mode === 'para' ? 1.15 : 1); // 通りやすさ(50が基準)
  if (P.jbuf > 0) mul *= 1 + .05 * (P.sk.just || 0);
  if (M.enr > 0) mul *= 1 + .03 * SL('rage'); // 激昂: 相手が怒っている間 攻撃+3%/Lv
  if (P.mot > 0) mul *= 1 + .01 * SL('motiv'); // モチベーション: 仲間の奥義から30秒 攻撃+1%/Lv // ジャスト強化: 成功から15秒 攻撃+5%/Lv
  if (best.k === 'head') mul += weak + .05 * (P.sk.weak || 0);
  if (!melee) mul *= 1 + .02 * (P.sk.range || 0);
  if (P.buffs.atk) mul *= 1.1; // アタックポーション
  if (MON.id === 'knight' && M.atk && M.atk.k === 'kguard' && M.atk.t > .25 && M.atk.t < 1.3) { mul *= .25; fxs('gs_guard', best.x, best.y, 80, 120, .25, { pop: 1, hold: .3 }); sfx('clang'); } // 盾構えの間はほとんど通らない
  const el = P.elem ? Math.round(P.elem[1] * (1 + .1 * (P.atk - 1) * 2) * (part.el[P.elem[0]] || 0) / 100 * EMOT[P.wt] * 5 * (1 + .05 * (P.sk.elem || 0)) / 3) : 0; // 属性ダメージ(持ち主の希望で前の1/3)
  const d = Math.round(dmg * P.atk * sm * mul * (.92 + Math.random() * .16)) + el;
  if (!P.gaugeLock) P.gauge = Math.min(100, P.gauge + d / 18 * gaugeW(k, lv) * (1 + .1 * (P.sk.gauge || 0))); // 技ゲージ(奥義に使う。前の半分、技ごとに重みを変える)
  num(best.x, best.y, 90, d, best.k === 'head' || el > 6, k === 'ultF');
  FX.hitstop = melee ? .045 + lv * .03 : .02; FX.shake = Math.max(FX.shake, (melee ? 3 : 1) + lv * 3);
  burst(best.x, best.y, 90, 6 + lv * 3, el > 0 ? (P.elem[0] === 'fire' ? '#ff7a3a' : '#ffe04a') : best.k === 'head' ? '#ffb347' : '#f4ead6', 220);
  { const big = lv >= 2 || SWING_BIG[k]; fxs(best.k === 'head' || el > 6 ? 'star' : 'hit', best.x + (Math.random() - .5) * 20, best.y, 90 + (Math.random() - .5) * 30, (big ? 150 : 95) + lv * 20, big ? .3 : .2, { pop: 1, rot: Math.random() * TAU, hold: .3 });
    if (SPARK[P.wt]) fxs(P.wt === 'bw' && lv >= 2 ? 'bw_spark' : P.wt === 'rp' && big ? 'rp_cross' : SPARK[P.wt], best.x, best.y, 90, (big ? 150 : 110) + lv * 15, .25, { pop: 1, rot: Math.random() * TAU, hold: .3 }); // 武器ごとの火花
    }
  M.hitT = .08; sfx(lv >= 2 || SWING_BIG[k] ? 'heavy' : 'hit');
  if (el > 0 && P.elem[0] === 'thunder' && performance.now() - (G.thT || 0) > 600) { G.thT = performance.now(); sfx('thunder'); }
  const sk = k === 'gsR' || k === 'axR' || k === 'mgB' || k === 'bwL' || k === 'ktU' ? 'chop' : k === 'gs1' || k === 'gs2' || k === 'ax1' || k === 'ktCs' || k === 'gsO' || k === 'axO' ? 's3' : k;
  const pd = Math.round(d * (1 + .1 * (P.sk.break || 0))); // 部位へのダメージ
  // 状態異常の蓄積(毎回たまる。1回の量は武器の手数で変える EMOT)。雷の武器は麻痺を1/10、氷の武器は凍結を1/5だけためる(持ち主の希望)
  const sv = {}, hv = EMOT[P.wt] * .5 * (lv ? 1.4 : 1);
  if (P.stat) sv[P.stat[0]] = Math.round(P.stat[1] * hv);
  if (P.elem && P.elem[0] === 'thunder') sv.para = (sv.para || 0) + P.elem[1] * hv / 10;
  if (P.elem && P.elem[0] === 'ice') sv.freeze = (sv.freeze || 0) + P.elem[1] * hv / 5;
  if (auth()) applyHit(best.k, d, lv, sk, null, pd, sv);
  else net.send({ t: 'hit', k: best.k, d, lv, sk, pd, sv });
}
// 弓矢・火球・投げ槍
const BWC = { mul: [1, 1.07, 1.14, 1.2], spd: [850, 1000, 1150, 1320] }; // チャージの火力は最大 1.2 倍
function shoot(A) {
  if (A.k === 'spT') { // 槍投げ: 溜めるほど速く強い。溜めた槍が当たると、そこへ飛んでいく
    const lv = A.lv || 0, c = Math.cos(P.a), s2 = Math.sin(P.a), spd = 900 + lv * 160;
    G.proj.push({ x: P.x + c * 24, y: P.y + s2 * 24, a: P.a, vx: c * spd, vy: s2 * spd, life: .5 + lv * .08, k: 'spear', dmg: [20, 34, 51, 72][lv], r: 10, aoe: 0, n: 1, hit: new Set(), lv, mk: 'spT', warp: lv >= 1 });
    P.spOut = 1; P.spT = 0; sfx('bigswing'); return;
  }
  const pj = A.proj, bl = P.wt === 'bw' ? Math.min(3, A.lv || 0) : 0, lv = bl;
  const dmg = A.k === 'bwV' && bl < 3 ? ACTS.bw1.proj.dmg : pj.dmg * (P.wt === 'bw' ? BWC.mul[bl] : 1), /* チャージが最大でないときの3連射は普通の矢と同じ火力 */ spd = P.wt === 'bw' ? BWC.spd[bl] : pj.spd, c = Math.cos(P.a), s2 = Math.sin(P.a);
  const off = P.wt === 'mg' ? 92 : 24, tp = staffTip(off, P.wt === 'mg' ? 78 : 40); // 魔法は杖の先から
  G.proj.push({ x: tp.x, y: tp.y, z: tp.z, a: P.a, vx: c * spd, vy: s2 * spd, life: P.wt === 'bw' ? 720 / spd : pj.life, k: pj.k, dmg, r: pj.r + bl * 2, aoe: pj.aoe || 0, n: 1, hit: new Set(), lv, mk: A.k });
  sfx(pj.k === 'arrow' ? 'swing' : pj.k === 'fb' ? 'cast' : 'bigswing'); // 矢・火球・投げ槍
  if (P.wt === 'bw') fxs('bw_shot', P.x + c * 70, P.y + s2 * 70, 46, 70 + bl * 16, .18, { pop: 1, hold: .2, rot: Math.atan2(s2 * YS, c) }); // 弦を離した光
  if (P.wt === 'mg') burst(tp.x, tp.y, tp.z, 8, '#ffb060', 120); // 杖の先に小さな火の粉(紫の光は杖で殴るときだけ: 持ち主の希望)
}
// 杖の先(絵から測った位置。まだ無いときは前の決め打ち)。x,y は地面の位置、z は高さ
function staffTip(off, z) { const t = P.tip; if (P.wt === 'mg' && t) return { x: P.x + t.dx, y: P.y, z: -t.dy + (P.z || 0) }; return { x: P.x + Math.cos(P.a) * off, y: P.y + Math.sin(P.a) * off, z }; }
// 光線(魔法の雷光・弓の光の一閃)。dmg が 0 なら見た目だけ
function beam(len, w, dmg, k, col, zig, life) {
  const off = P.wt === 'bw' ? 34 : 98, tp = staffTip(off, P.wt === 'bw' ? 48 : 68), z = tp.z; // 弓の先・杖の先から出す(杖は絵の先の位置から)
  const x1 = tp.x, y1 = tp.y, x2 = P.x + Math.cos(P.a) * len, y2 = P.y + Math.sin(P.a) * len;
  FX.lines.push({ x1, y1, x2, y2, t: 0, l: life || .35, c: col, w, z, z2: z, zig, core: 1, grow: 1, img: P.wt === 'bw' ? 'issen' : 'mg_bolt' }); // 魔法の雷光は持ち主の mg_bolt
  if (P.wt === 'mg') fxs('mg_boltroot', x1, y1, z, 150, life || .35, { pop: 1, hold: .4 });
  FX.shake = Math.max(FX.shake, 7);
  if (dmg) beamHit(len, w, dmg, k, col);
}
function beamHit(len, w, dmg, k, col) {
  if (M.mode === 'dead') return; const x2 = P.x + Math.cos(P.a) * len, y2 = P.y + Math.sin(P.a) * len, best = lineBest(P.x, P.y, x2, y2, w * .5);
  if (best) { burst(best.x, best.y, 80, 10, col, 260); hitPart(best, dmg, 2, k, 0, false); }
}
// 狙った場所(マウス → モンスター → 正面)
function aimPoint(range) {
  if (settings.mouseAim && mouse.on && !document.querySelector('.touch')) { const m = mouseWorld(), d = Math.hypot(m.x - P.x, m.y - P.y); if (d < range) return m; }
  if (M.mode !== 'dead' && Math.hypot(M.x - P.x, M.y - P.y) < range) return { x: M.x, y: M.y };
  return { x: P.x + Math.cos(P.a) * 260, y: P.y + Math.sin(P.a) * 260 };
}
// 範囲の中で一番優先度の高い部位
function bestIn(x, y, r) { let best = null; for (const q of hitParts()) if (Math.hypot(q.x - x, q.y - y) < r + q.r) { const pr = MD().parts[q.k].pr; if (!best || pr > best.pr) best = Object.assign({ pr }, q); } return best; }
// 魔法の雷撃: 狙った場所に雷を落とす
function strikeAt(A) {
  const p = aimPoint(560); G.bolts.push({ x: p.x, y: p.y, t: 0 }); FX.rings.push({ x: p.x, y: p.y, t: .55 }); burst(p.x, p.y, 20, 26, '#ffe04a', 300); FX.shake = Math.max(FX.shake, 8); sfx('thunder');
  const best = M.mode !== 'dead' && bestIn(p.x, p.y, A.strike.r); if (best) { P.gaugeLock = 1; hitPart(best, A.strike.dmg, 2, 'mgF', 0, false); P.gaugeLock = 0; }
}
// ---------- 奥義の演出 ----------
// 溜め(暗くなって寄る・光が集まる) → 解放(白い閃光と黒帯) → 武器ごとの連撃 → とどめ(大爆発・地割れ・大きな数字)
const UCOL = { gs: ['#ffd040', '#fff3b0'], db: ['#b06aff', '#f0d8ff'], kt: ['#ff3a4a', '#ffffff'], ax: ['#ff8a2a', '#ffe0a0'], mg: ['#9a6aff', '#ffb060'], bw: ['#4ad8ff', '#e0fbff'], rp: ['#ff6ab0', '#ffe0f0'], sp: ['#4a8aff', '#d8e8ff'] };
const UPLAN = { // 連撃の時刻(最後がとどめ)
  gs: [1.0, 1.3, 2.05], db: [.95, 1.07, 1.19, 1.31, 1.43, 1.55, 1.67, 2.0], kt: [2.05, 2.1, 2.15, 2.3], ax: [1.05, 1.33, 1.61, 1.89, 2.35],
  mg: [1.0, 1.2, 1.4, 2.15], bw: [.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 1.85, 1.95, 2.62], rp: [.95, 1.04, 1.13, 1.22, 1.31, 1.4, 1.49, 2.0], sp: [1.05, 1.75, 2.45] }; // 槍は3回跳んで上から突き刺さる(持ち主の希望)
const UEND = 2.9;
// 槍の奥義の3回のジャンプ: i=何回目, ph=rise/hold/fall/land, z=高さ。着地は 1.05・1.75・2.45 秒(UPLAN.sp と同じ)
export function spJump(t) { const S = [.55, 1.25, 1.95];
  for (let i = 2; i >= 0; i--) { const s = S[i], H = i === 2 ? 900 : 520, u = t - s; if (u < 0) continue;
    if (u < .18) return { i, ph: 'rise', z: H * Math.pow(u / .18, .7) }; if (u < .38) return { i, ph: 'hold', z: H }; if (u < .5) return { i, ph: 'fall', z: H * (1 - Math.pow((u - .38) / .12, 2)) }; return { i, ph: 'land', z: 0 }; }
  return { i: -1, ph: 'pre', z: 0 }; }
function ultStart() {
  if (net) { const m = { t: 'ultuse' }; if (net.isHost) net.broadcast(m); else net.send(m); } // 仲間に奥義を知らせる(モチベーション)
  const ranged = MOVES[P.wt].ranged, near = M.mode !== 'dead' && !M.air && (P.wt === 'sp' || Math.hypot(M.x - P.x, M.y - P.y) < (ranged ? 800 : 480)); // 槍はどこからでも跳んでいく
  const p = near ? { x: M.x, y: M.y } : aimPoint(ranged ? 700 : 240);
  P.a = Math.atan2(p.y - P.y, p.x - P.x); P.face = Math.cos(P.a) >= 0 ? 1 : -1;
  G.ult = { near, wt: P.wt, t: 0, x: p.x, y: p.y, sx: P.x, sy: P.y, n: 0, fx: [], plan: UPLAN[P.wt], col: UCOL[P.wt] };
  sfx('charge', 3);
}
const ufx = (k, o) => G.ult.fx.push(Object.assign({ k, t: 0, life: .5 }, o));
function ultStep(dt) {
  const U = G.ult; if (!U) return;
  const t0 = U.t; U.t += dt; const t = U.t, c = U.col;
  for (const f of U.fx) f.t += dt; U.fx = U.fx.filter(f => f.t < f.life);
  // カメラ: 溜めで寄って、とどめで少し引く
  const fin = U.plan[U.plan.length - 1];
  FX.zoom = t < .8 ? 1 + .22 * (t / .8) : t < fin ? 1.22 : t < fin + .15 ? 1.22 - .3 * ((t - fin) / .15) : Math.min(1, .92 + (t - fin - .15) * .2);
  if (t >= UEND) { FX.zoom = 1; G.ult = null; P.z = 0; return; }
  if (U.wt === 'ax') { const H = [.8, 1.05, 1.33, 1.61, 1.89, 2.35]; P.z = 0; for (let i = 1; i < H.length; i++) if (t >= H[i - 1] && t < H[i]) { const u = (t - H[i - 1]) / (H[i] - H[i - 1]); P.z = i === 5 ? 300 * Math.sin(Math.PI * Math.pow(u, .8)) : 0; } } // 斧: 大振り4回のあと、最後だけ高く跳んで叩きつける
  if (U.wt === 'bw') { // 弓: 敵を中心に1周しながら連射 → 敵を飛び越えながら3連射 → 着地して振り向き、真上に放って矢の雨
    if (U.R == null) { U.R = 230; U.th = Math.atan2(P.y - U.y, P.x - U.x); }
    if (t >= .8 && t < 1.55) { const th = U.th + TAU * (t - .8) / .75, px = P.x, py = P.y; P.x = U.x + Math.cos(th) * U.R; P.y = U.y + Math.sin(th) * U.R * .8; trail(px, py, P.x, P.y, 'rgba(160,230,255,.8)'); P.a = Math.atan2(U.y - P.y, U.x - P.x); }
    if (t0 < 1.6 && t >= 1.6) { U.jx = P.x; U.jy = P.y; U.ex = U.x - (P.x - U.x); U.ey = U.y - (P.y - U.y); sfx('roll'); }
    if (t >= 1.6 && t < 2.1) { const u = (t - 1.6) / .5; P.x = U.jx + (U.ex - U.jx) * u; P.y = U.jy + (U.ey - U.jy) * u; P.z = 230 * Math.sin(Math.PI * u); P.a = Math.atan2(U.y - P.y, U.x - P.x); }
    else P.z = 0;
    if (t >= 2.1 && t < 2.25) P.a = Math.atan2(P.y - U.y, P.x - U.x); // 着地したときは進んだ向き
    if (t >= 2.25) P.a = Math.atan2(U.y - P.y, U.x - P.x); // 振り向く
    if (t0 < 2.42 && t >= 2.42) { FX.lines.push({ x1: P.x, y1: P.y, x2: P.x, y2: P.y, t: 0, l: .3, c: '#bff4ff', w: 6, z: 60, z2: 1200, core: 1 }); sfx('swing'); }
  }
  if (U.wt === 'gs') { P.z = t >= 1.5 && t < 2.05 ? 170 * Math.sin(Math.PI * (t - 1.5) / .55) : 0; if (t0 < 1.5 && t >= 1.5) { sfx('roll'); sfx('bigswing'); } } // 大剣: 跳んで縦回転
  if (U.wt === 'sp') { // 槍: 3回跳び上がり、そのたびに敵の真上から落ちてくる(最後がいちばん高い)
    const J = spJump(t), J0 = spJump(t0);
    if (J.i >= 0 && J0.i !== J.i) { sfx('roll'); burst(P.x, P.y, 5, 20, '#a89878', 260); FX.rings.push({ x: P.x, y: P.y, t: 0, R: 120, l: .4 }); }
    P.z = J.z;
    if (J.ph === 'hold' && J0.ph !== 'hold') { const d = Math.hypot(U.x - P.x, U.y - P.y) || 1; P.x = U.x - (U.x - P.x) / d * 30; P.y = U.y - (U.y - P.y) / d * 30 + 1; }
    if (J.ph === 'hold' && Math.random() < .5) ufx('ring', { x: U.x, y: U.y, R: 120 + Math.random() * 50, life: .2, c: U.col[0] });
    if (J.ph === 'fall') FX.lines.push({ x1: P.x, y1: P.y, x2: P.x, y2: P.y, t: 0, l: .15, c: 'rgba(160,200,255,.8)', w: 14, z: P.z + 60, z2: P.z + 300 });
  }
  if (t < .8) { // 溜め: 光の粒が吸い込まれる
    for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, r = 160 + Math.random() * 140; FX.p.push({ x: P.x + Math.cos(a) * r, y: P.y + Math.sin(a) * r * .6, z: 40 + Math.random() * 80, vx: -Math.cos(a) * r * 2.2, vy: -Math.sin(a) * r * 1.3, vz: 120, t: 0, l: .4, c: Math.random() < .5 ? c[0] : c[1] }); }
  }
  if (t0 < .02 && t >= 0) { ufx('pillar', { x: P.x, y: P.y, w: 70, life: 1.0, c: c[0] }); ufx('ring', { x: P.x, y: P.y, R: 260, life: .8, c: c[1], inward: 1 }); }
  if (t0 < .8 && t >= .8) { // 解放
    FX.shake = 14; ufx('flash', { life: .18, c: '#fff' }); ufx('speed', { life: .45, x: P.x, y: P.y, c: c[1] }); ufx('ring', { x: P.x, y: P.y, R: 420, life: .5, c: c[0] }); sfx('roll'); sfx('bigswing');
    if (!MOVES[P.wt].ranged && U.wt !== 'sp') { // 近接は相手の目の前へ一気に詰める
      const d = Math.hypot(U.x - P.x, U.y - P.y), stop = P.wt === 'sp' || P.wt === 'rp' ? 120 : 95;
      if (d > stop) { ufx('ghostline', { x1: P.x, y1: P.y, x2: U.x - (U.x - P.x) / d * stop, y2: U.y - (U.y - P.y) / d * stop, life: .35, c: c[0] }); P.x = U.x - (U.x - P.x) / d * stop; P.y = U.y - (U.y - P.y) / d * stop; }
    }
    if (U.wt === 'mg') ufx('circle', { x: U.x, y: U.y, R: 210, life: fin - .8 + .4, c: c[0] });
    if (U.wt === 'gs') ufx('blade', { x: U.x, y: U.y, life: fin - .8, c: c[0] });
    if (U.wt === 'mg') ufx('meteor', { x: U.x, y: U.y, life: fin - .8, c: '#ff7a1a' });
    if (U.wt === 'kt') { ufx('ghostline', { x1: P.x, y1: P.y, x2: U.x + Math.cos(P.a) * 160, y2: U.y + Math.sin(P.a) * 160, life: .5, c: '#fff' }); P.x = U.x + Math.cos(P.a) * 150; P.y = U.y + Math.sin(P.a) * 150; ufx('dark', { life: 1.0 }); }
  }
  while (U.n < U.plan.length && t >= U.plan[U.n]) { U.n++; ultHit(U.n === U.plan.length); }
}
// 1発ごとの見た目と当たり
function ultHit(final) {
  const U = G.ult, c = U.col, x = U.x, y = U.y, w = U.wt, R = (a, b) => a + Math.random() * (b - a);
  if (!final) {
    if (w === 'gs') { const a = U.n === 1 ? -.6 : .6; ufx('slash', { x, y, a, L: 420, life: .3, c: c[1], wd: 34 }); FX.shake = 16; sfx('heavy'); }
    else if (w === 'db') { const a = R(0, TAU), d = 120; ufx('ghost', { x: P.x, y: P.y, life: .3 }); P.x = x + Math.cos(a) * d; P.y = y + Math.sin(a) * d * .7; P.face = x > P.x ? 1 : -1; ufx('slash', { x, y, a: a + Math.PI / 2 + R(-.4, .4), L: 300, life: .22, c: U.n % 2 ? c[0] : c[1], wd: 16 }); FX.shake = 7; sfx(U.n % 2 ? 'swing' : 'hit'); }
    else if (w === 'kt') { ufx('slash', { x, y, a: R(-.5, .5) + (U.n % 2 ? 0 : Math.PI / 2), L: 520, life: .35, c: '#fff', wd: 12 }); FX.shake = 10; sfx('heavy'); }
    else if (w === 'ax') { ufx('ring', { x, y, R: 330, life: .5, c: c[0] }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + U.n; ufx('spike', { x: x + Math.cos(a) * (120 + U.n * 40), y: y + Math.sin(a) * (120 + U.n * 40), h: R(70, 120), life: .8 }); } FX.shake = 18; sfx('crash'); }
    else if (w === 'mg') { for (let i = 0; i < 3; i++) G.bolts.push({ x: x + R(-130, 130), y: y + R(-80, 80), t: 0, c: i % 2 ? '#c8a0ff' : '#fff6a0' }); FX.shake = 10; sfx('thunder'); }
    else if (w === 'bw') { const tx = x + R(-40, 40), ty = y + R(-30, 30); FX.lines.push({ x1: P.x + Math.cos(P.a) * 30, y1: P.y + Math.sin(P.a) * 30, x2: tx, y2: ty, t: 0, l: .12, c: c[1], w: 4, z: 44 + (P.z || 0), z2: 60, core: 1 }); burst(tx, ty, 60, 6, c[1], 200); FX.shake = 3; sfx('swing'); }
    else if (w === 'rp') { const a = P.a + R(-.25, .25), sx = x + R(-50, 50), sy = y + R(-40, 40); ufx('thrust', { x1: P.x, y1: P.y, x2: sx, y2: sy, life: .14, c: c[1] }); ufx('star', { x: sx, y: sy, s: R(40, 70), life: .3, c: U.n % 2 ? c[0] : '#fff' }); FX.shake = 5; sfx('hit'); }
    else if (w === 'sp') { ufx('thrust', { x1: P.x, y1: P.y, x2: x + Math.cos(P.a) * 160, y2: y + Math.sin(P.a) * 160, life: .25, c: c[1], wd: 26 }); ufx('ring', { x, y, R: 200, life: .35, c: c[0] }); fxs('sp_star', x, y, 90, 150, .3, { pop: 1, hold: .3, rot: Math.random() * TAU }); FX.shake = 12; sfx('heavy'); }
    burst(x, y, 70, 16, c[1], 300);
  } else { // とどめ
    FX.shake = 34; ufx('flash', { life: .22, c: '#fff' }); ufx('crack', { x, y, life: 1.0, n: 9, seed: Math.random() * 99 });
    ufx('ring', { x, y, R: 700, life: .7, c: c[0], wd: 26 }); ufx('ring', { x, y, R: 480, life: .55, c: c[1], wd: 14 }); ufx('pillar', { x, y, w: 150, life: .7, c: c[1] }); ufx('speed', { life: .6, x, y, c: c[1] });
    if (w === 'gs' || w === 'kt' || w === 'db') for (let i = 0; i < (w === 'db' ? 8 : w === 'kt' ? 6 : 1); i++) ufx('slash', { x, y, a: w === 'gs' ? Math.PI / 2 : i / (w === 'db' ? 8 : 6) * Math.PI + R(-.1, .1), L: w === 'gs' ? 700 : 600, life: .45, c: i % 2 ? c[0] : '#fff', wd: w === 'gs' ? 60 : 22 });
    if (w === 'ax') { FX.shake = 48; ufx('ring', { x, y, R: 900, life: .9, c: '#ff7a1a', wd: 40 }); }
    if (w === 'ax') for (let i = 0; i < 22; i++) { const a = i / 14 * TAU; ufx('spike', { x: x + Math.cos(a) * R(60, 260), y: y + Math.sin(a) * R(40, 180), h: R(120, 220), life: 1.2 }); }
    if (w === 'bw') fxs('bw_rain', x, y, 60, 420, .7, { hold: .5 }); // 降りそそぐ光の矢
    if (w === 'bw') for (let i = 0; i < 40; i++) ufx('arrow', { x: x + R(-260, 260), y: y + R(-170, 170), life: .5, d: R(0, .3), c: i % 3 ? c[1] : '#fff' }); // 矢の雨
    if (w === 'sp') { fxs('sp_ground', x, y, 0, 420, .9, { pop: 1, hold: .5 }); fxs('sp_multi', x, y, 120, 360, .5, { hold: .4, rot: -Math.PI / 2 }); } // 奥義のしめ: 天から突き立つ槍
    if (w === 'rp') { // 最後は敵を貫いて向こう側まで駆け抜ける(持ち主の希望)
      const a = Math.atan2(y - P.y, x - P.x), ex = x + Math.cos(a) * 170, ey = y + Math.sin(a) * 170;
      ufx('ghostline', { x1: P.x, y1: P.y, x2: ex, y2: ey, life: .45, c: c[1] }); fxs('rp_line', (P.x + ex) / 2, (P.y + ey) / 2, 50, Math.hypot(ex - P.x, ey - P.y) * 1.1, .4, { pop: 1, hold: .3, rot: Math.atan2(Math.sin(a) * YS, Math.cos(a)) });
      ufx('ghost', { x: P.x, y: P.y, life: .3 }); P.x = ex; P.y = ey; P.a = a; P.face = Math.cos(a) >= 0 ? 1 : -1; sfx('swing');
      ufx('star', { x, y, s: 260, life: .6, c: c[0] }); fxs('rp_ring', x, y, 0, 360, .8, { g: 1, pop: 1, grow: .4, hold: .4 }); fxs('rp_land', x, y, 20, 330, .6, { pop: 1, hold: .4 }); } // 奥義のしめ
    for (let i = 0; i < 4; i++) burst(x + R(-60, 60), y + R(-40, 40), 80, 30, i % 2 ? c[0] : c[1], 620);
    for (let i = 0; i < 24; i++) FX.p.push({ x, y, z: 30, vx: R(-500, 500), vy: R(-300, 300), vz: R(300, 700), t: 0, l: R(.6, 1.1), c: '#8a7d68' }); // 飛び散る岩
    sfx('explode'); sfx('crash'); if (w === 'mg' || w === 'sp' || w === 'kt') sfx('thunder'); // モンスターを止めないので、スローはなし
  }
  const best = M.mode !== 'dead' && (U.near && !M.air ? bestIn(M.x, M.y, final ? 260 : 190) : bestIn(x, y, final ? 260 : 190)); // モンスターは止まらないので、狙った相手には動いていても当たる
  if (best) { P.gaugeLock = 1; const per = 150 / (U.plan.length - 1); hitPart(best, (final ? 130 + (U.plan.length === 1 ? 150 : 0) : per) * .5 /* 奥義のダメージは前の半分(持ち主の希望) */ * (1 + .03 * SL('ultdmg')), 3, final ? 'ultF' : 'ult', 0, false); P.gaugeLock = 0; }
}
// 描画(layer: 'ground' 地面に貼るもの / 'air' 上に重ねるもの)
// 色から絵の色を選ぶ(赤・金・青・緑・紫)
function hueOf(c) { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c || ''); if (!m) return 'w'; const [r, g, b] = [1, 2, 3].map(i => parseInt(m[i], 16));
  if (r > 200 && g > 200 && b > 200) return 'w'; if (r > g * 1.4 && r > b * 1.4) return 'r'; if (b > r && b > g * .9) return r > g ? 'p' : 'b'; if (g > r && g > b) return 'g'; return 'y'; }
function drawUlt(layer) { if (!G.ult || FXA.me <= 0) return; fxAlpha(FXA.me); try { drawUlt0(layer); } finally { fxAlpha(1); } }
function drawUlt0(layer) {
  const U = G.ult; if (!U) return;
  const now = performance.now();
  if (layer !== 'ground' && U.t < UEND - .3) { const au = { r: 'aura_r', b: 'aura_b', p: 'aura_b' }[hueOf(UCOL[U.wt][0])] || 'aura_y'; spr(au, P.x, P.y * YS - (P.z || 0) - 40, 130, { a: .55 * Math.min(1, U.t * 3) * (.85 + .15 * Math.sin(now / 80)), add: 1 }); } // 奥義の間、体を包むオーラ
  for (const f of U.fx) {
    const p = f.t / f.life, q = 1 - p;
    if (layer === 'ground') {
      if (f.k === 'ring') { const r = f.inward ? f.R * q : f.R * (1 - Math.pow(q, 3)); if (spr('ring', f.x, f.y * YS, Math.max(2, r) * 2.7, { sy: YS, a: q, add: 1 })) continue; ctx.strokeStyle = f.c; ctx.globalAlpha = q; ctx.lineWidth = (f.wd || 10) * q + 2; ctx.beginPath(); ctx.ellipse(f.x, f.y * YS, Math.max(1, r), Math.max(1, r) * YS, 0, 0, TAU); ctx.stroke(); }
      else if (f.k === 'circle') { // 魔法陣
        if (spr({ g: 'circle_g', y: 'circle_y', b: 'circle_b', w: 'circle_y', r: 'circle_p' }[hueOf(f.c)] || 'circle_p', f.x, f.y * YS, f.R * 2.5, { sy: YS, /* 魔法陣は回さない */ a: Math.min(1, f.t * 3) * Math.min(1, q * 4), add: 1 })) continue;
        ctx.save(); ctx.translate(f.x, f.y * YS); ctx.scale(1, YS); ctx.rotate(now / 600); ctx.globalAlpha = Math.min(1, f.t * 3) * Math.min(1, q * 4); ctx.strokeStyle = f.c; ctx.shadowColor = f.c; ctx.shadowBlur = 20; ctx.lineWidth = 4;
        for (const r of [f.R, f.R * .8, f.R * .45]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 2) / 6 * TAU; ctx.moveTo(Math.cos(a) * f.R * .8, Math.sin(a) * f.R * .8); ctx.lineTo(Math.cos(b) * f.R * .8, Math.sin(b) * f.R * .8); } ctx.stroke();
        ctx.font = '700 18px serif'; ctx.fillStyle = f.c; for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i / 12 * TAU); ctx.fillText('ᚱᚨᚾᛟᛞᛖ'[i % 6], 0, -f.R * .9); ctx.restore(); }
        ctx.restore();
      } else if (f.k === 'crack') { // 地割れ
        if (spr('crack', f.x, f.y * YS, 90 * f.n, { sy: YS, a: Math.min(1, q * 2), rot: f.seed })) continue;
        ctx.save(); ctx.globalAlpha = Math.min(1, q * 2); ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 7; let s = f.seed;
        const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
        for (let i = 0; i < f.n; i++) { let a = i / f.n * TAU + rnd() * .4, x = f.x, y = f.y; ctx.beginPath(); ctx.moveTo(x, y * YS); for (let j = 0; j < 6; j++) { a += (rnd() - .5) * .8; x += Math.cos(a) * 45; y += Math.sin(a) * 45; ctx.lineTo(x, y * YS); } ctx.stroke(); }
        ctx.globalAlpha *= .8; ctx.strokeStyle = '#ffb040'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      } else if (f.k === 'dark') { ctx.fillStyle = 'rgba(0,0,0,' + .5 * Math.min(1, f.t * 6) * Math.min(1, q * 5) + ')'; const v = view(); ctx.fillRect(v.x - 50, v.y - 50, v.w + 100, v.h + 100); }
    } else {
      ctx.globalAlpha = 1;
      if (f.k === 'pillar' && spr('pillar', f.x, f.y * YS + 20, f.w * 4.2 * (p < .2 ? p / .2 : 1) * (1 - p * .5), { h: 1400, ay: 1, a: q, add: 1 })) { /* 光の柱 */ }
      else if (f.k === 'pillar') { const w = f.w * (p < .2 ? p / .2 : 1) * (1 - p * .5); const g = ctx.createLinearGradient(f.x - w, 0, f.x + w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.35, f.c); g.addColorStop(.5, '#fff'); g.addColorStop(.65, f.c); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = q; ctx.fillStyle = g; ctx.fillRect(f.x - w, f.y * YS - 1400, w * 2, 1400); ctx.globalAlpha = q * .8; ctx.fillStyle = '#fff'; ell(f.x, f.y * YS, w * 1.4, w * .5); }
      else if (f.k === 'slash' && spr(f.wd < 20 ? 'slash_line' : 'slash_' + ({ r: 'r', y: 'g' }[hueOf(f.c)] || 'w'), f.x, f.y * YS - 70, f.L * (p < .25 ? p / .25 : 1) * (f.wd < 20 ? 1.3 : 1.1), { rot: f.a, h: f.wd < 20 ? f.wd * 3 : f.L * .55, a: Math.min(1, q * 1.6), add: 1 })) { /* 斬撃 */ }
      else if (f.k === 'slash') { // 太い三日月の斬撃
        const L = f.L * (p < .25 ? p / .25 : 1), wd = f.wd * (p < .25 ? 1 : q * 1.3), cx = f.x, cy = f.y * YS - 70, ca = Math.cos(f.a), sa = Math.sin(f.a);
        ctx.globalAlpha = Math.min(1, q * 1.6); ctx.fillStyle = f.c; ctx.shadowColor = f.c; ctx.shadowBlur = gfx.q === 'low' ? 0 : 24;
        ctx.beginPath(); ctx.moveTo(cx - ca * L / 2, cy - sa * L / 2); ctx.quadraticCurveTo(cx - sa * wd, cy + ca * wd, cx + ca * L / 2, cy + sa * L / 2); ctx.quadraticCurveTo(cx - sa * wd * .2, cy + ca * wd * .2, cx - ca * L / 2, cy - sa * L / 2); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.globalAlpha *= .9; ctx.beginPath(); ctx.moveTo(cx - ca * L * .45, cy - sa * L * .45); ctx.quadraticCurveTo(cx - sa * wd * .55, cy + ca * wd * .55, cx + ca * L * .45, cy + sa * L * .45); ctx.quadraticCurveTo(cx - sa * wd * .25, cy + ca * wd * .25, cx - ca * L * .45, cy - sa * L * .45); ctx.fill();
      } else if (f.k === 'blade') { // 空から落ちてくる巨大な剣/槍
        const e = Math.pow(p, 2), z = (1 - e) * 650 + 90, s = f.spear ? 1 : 1.4;
        ctx.save(); ctx.translate(f.x, f.y * YS - z); ctx.globalAlpha = Math.min(1, f.t * 4); ctx.shadowColor = f.c; ctx.shadowBlur = gfx.q === 'low' ? 0 : 30;
        const g = ctx.createLinearGradient(-30 * s, 0, 30 * s, 0); g.addColorStop(0, f.c); g.addColorStop(.5, '#fff'); g.addColorStop(1, f.c); ctx.fillStyle = g;
        ctx.beginPath(); if (f.spear) { ctx.moveTo(0, 0); ctx.lineTo(-38, -120); ctx.lineTo(-10, -110); ctx.lineTo(-10, -520); ctx.lineTo(10, -520); ctx.lineTo(10, -110); ctx.lineTo(38, -120); }
        else { ctx.moveTo(0, 0); ctx.lineTo(-34 * s, -70); ctx.lineTo(-34 * s, -420); ctx.lineTo(-90 * s, -430); ctx.lineTo(-90 * s, -460); ctx.lineTo(-16 * s, -455); ctx.lineTo(-16 * s, -560); ctx.lineTo(16 * s, -560); ctx.lineTo(16 * s, -455); ctx.lineTo(90 * s, -460); ctx.lineTo(90 * s, -430); ctx.lineTo(34 * s, -420); ctx.lineTo(34 * s, -70); }
        ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.globalAlpha = .25 + .5 * e; ctx.fillStyle = f.c; ell(f.x, f.y * YS, 60 + 80 * e, (60 + 80 * e) * YS);
      } else if (f.k === 'meteor') { // 隕石
        { const e = Math.pow(p, 1.6), sx = f.x - 600, sy = f.y * YS - 800, x = sx + (f.x - sx) * e, y = sy + (f.y * YS - 60 - sy) * e; if (spr('fireball', x, y, 220 + 120 * e, { rot: Math.atan2(f.y * YS - 60 - sy, f.x - sx), ax: .82, add: 1 })) continue; }
        const e = Math.pow(p, 1.6), sx = f.x - 600, sy = f.y * YS - 800, x = sx + (f.x - sx) * e, y = sy + (f.y * YS - 60 - sy) * e, r = 40 + 50 * e;
        ctx.globalAlpha = .6; ctx.strokeStyle = '#ff9a3a'; ctx.lineWidth = r * 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - (f.x - sx) * .18, y - (f.y * YS - sy) * .18); ctx.lineTo(x, y); ctx.stroke(); ctx.lineCap = 'butt';
        ctx.globalAlpha = 1; const g = ctx.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffd040'); g.addColorStop(.7, '#ff5a1a'); g.addColorStop(1, 'rgba(120,20,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, TAU); ctx.fill();
      } else if (f.k === 'spike' && fxImg('axs_1')) { // 地面から突き出る岩(持ち主の絵 axs_1〜6、根元のひび axs_crack、土ぼこり axs_dust)
        const x = f.x, y = f.y * YS, v = 1 + (Math.abs(Math.round(f.x * 7 + f.y * 13)) % 6), g = Math.min(1, f.t / .08), q2 = p > .7 ? (1 - p) / .3 : 1, w = f.h * 1.05;
        spr('axs_crack', x, y, w * .95, { sy: .5, a: q2 * .85 });
        spr('axs_' + v, x, y + 8, w, { ay: 1, sy: g * (p > .7 ? .4 + .6 * q2 : 1), a: q2 });
        if (p < .45) spr('axs_dust', x, y + 6, w * 1.15, { ay: .85, a: 1 - p / .45 });
      } else if (f.k === 'spike') { // 地面から突き出る岩
        const h = f.h * Math.min(1, f.t / .08) * (p > .7 ? (1 - p) / .3 : 1), x = f.x, y = f.y * YS; ctx.fillStyle = '#7d7262'; ctx.strokeStyle = '#2f2a22'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x - 4, y - h); ctx.lineTo(x + 6, y - h * .85); ctx.lineTo(x + 22, y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9a3a'; ctx.globalAlpha = .7; ctx.fillRect(x - 2, y - h * .7, 3, h * .6);
      } else if (f.k === 'arrow') { if (f.t < f.d) continue; const k = (f.t - f.d) / (f.life - f.d), y = f.y * YS - 600 * (1 - k); if (spr('arrow_c', f.x + 60 * (1 - k), y, 150, { rot: Math.PI / 2 + .25, ax: .85, a: 1 - k * .3, add: 1 })) { if (k > .9) fxs('hit', f.x, f.y, 10, 90, .2, { pop: 1 }); continue; } ctx.globalAlpha = 1 - k * .3; ctx.strokeStyle = f.c; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f.x + 60 * (1 - k) + 40, y - 90); ctx.lineTo(f.x + 60 * (1 - k), y); ctx.stroke(); if (k > .9) { ctx.fillStyle = '#fff'; ell(f.x, f.y * YS, 20, 8); } }
      else if ((f.k === 'thrust' || f.k === 'beam') && spr(f.k === 'beam' ? 'issen' : 'thrust', f.x1, f.y1 * YS - 50, Math.hypot(f.x2 - f.x1, (f.y2 - f.y1) * YS) * 1.1, { rot: Math.atan2((f.y2 - f.y1) * YS, f.x2 - f.x1), ax: .02, h: (f.wd || (f.k === 'beam' ? 46 : 10)) * 3.4 * q, a: q, add: 1 })) { /* 突き・光線 */ }
      else if (f.k === 'thrust' || f.k === 'beam' || f.k === 'ghostline') { const wd = (f.wd || (f.k === 'beam' ? 46 : f.k === 'ghostline' ? 30 : 10)) * q; ctx.globalAlpha = q; ctx.strokeStyle = f.c; ctx.shadowColor = f.c; ctx.shadowBlur = gfx.q === 'low' ? 0 : 20; ctx.lineCap = 'round'; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(f.x1, f.y1 * YS - 50); ctx.lineTo(f.x2, f.y2 * YS - 50); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = wd * .35; ctx.stroke(); ctx.lineCap = 'butt'; }
      else if (f.k === 'star' && spr('flash', f.x, f.y * YS - 70, f.s * 2.4 * (p < .3 ? p / .3 : 1), { rot: f.t * 3, a: q, add: 1 })) { /* 閃光 */ }
      else if (f.k === 'star') { const s = f.s * (p < .3 ? p / .3 : 1); ctx.globalAlpha = q; ctx.fillStyle = f.c; ctx.save(); ctx.translate(f.x, f.y * YS - 70); ctx.rotate(f.t * 3); ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .18 : s; ctx.lineTo(Math.cos(i / 8 * TAU) * r, Math.sin(i / 8 * TAU) * r); } ctx.closePath(); ctx.fill(); ctx.restore(); }
      else if (f.k === 'ghost') { ctx.globalAlpha = .45 * q; drawHunter(f.x, f.y * YS, { face: P.face, act: { k: 'gs2', t: .1, dur: 1 }, moving: false, walk: 0 }, P.look); }
      else if (f.k === 'speed') { // 集中線
        ctx.globalAlpha = q * .8; ctx.strokeStyle = f.c; ctx.lineWidth = 3; ctx.beginPath(); const cx = f.x, cy = f.y * YS - 60;
        for (let i = 0; i < 48; i++) { const a = i / 48 * TAU + Math.random() * .1, r1 = 230 + Math.random() * 120; ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * 1400, cy + Math.sin(a) * 1400); } ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
  }
  ctx.globalAlpha = 1;
}
// 画面全体: 暗転・黒帯・閃光
// ジャスト成功の演出(画面): 白い閃光、まわりの色、集中線
const JA = .82; // ジャスト系の演出の濃さ(持ち主の希望でほんの少し薄く)
function drawJustScreen() {
  const J = G.jfx; if (!J || J.t > .9) return; const t = J.t;
  if (t < .12) { ctx.fillStyle = 'rgba(255,255,255,' + (.55 * JA * (1 - t / .12)) + ')'; ctx.fillRect(0, 0, V.w, V.h); }
  const a = Math.max(0, 1 - t / .8), g = ctx.createRadialGradient(V.w / 2, V.h / 2, V.h * .25, V.w / 2, V.h / 2, V.h * .85);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, J.col); ctx.globalAlpha = a * .45 * JA; ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
  if (t < .45) { ctx.globalAlpha = (1 - t / .45) * .7 * JA; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; const cx = V.w / 2, cy = V.h / 2, R = Math.hypot(cx, cy);
    for (let i = 0; i < 36; i++) { const an = i / 36 * TAU + (i % 2) * .05, r0 = R * (.55 + .15 * ((i * 37) % 7) / 7); ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); ctx.lineTo(cx + Math.cos(an) * R, cy + Math.sin(an) * R); ctx.stroke(); } }
  ctx.globalAlpha = 1;
}
// ジャスト成功の演出(場面の中): 体から光の筋、頭の上に大きな文字
function fxI(n) { return cachedImg('assets/fx/' + n + '.png'); }
fxI('shield'); fxI('rage');
function drawRageWorld() { // 激昂した瞬間: 大きな怒りの印がモンスターの頭の上に弾ける
  const R = G.rage, im = fxI('rage'); if (!R || !im) return; const t = R.t, s = t < .15 ? 2.6 - t / .15 * 1.4 : 1.2 + .06 * Math.sin(t * 20), a = t < 1.2 ? 1 : 1 - (t - 1.2) / .4;
  ctx.save(); ctx.globalAlpha = Math.max(0, a); const S = 120 * s; ctx.drawImage(im, M.x - S / 2, M.y * YS - 320 - S / 2, S, S); ctx.restore();
}
function drawJustWorld() {
  drawRageWorld(); if (FXA.me <= 0) return; fxAlpha(FXA.me); try { drawJustWorld0(); } finally { fxAlpha(1); } }
function drawJustWorld0() {
  const J = G.jfx; if (!J || J.t > 1.1) return; const t = J.t, x = P.x, y = P.y * YS - 40;
  if (/ガード|相殺/.test(J.msg)) { const im = fxI('shield'); if (im) { const s = t < .12 ? .5 + t / .12 * .7 : 1.2 + t * .2, S = 120 * s; ctx.save(); ctx.globalAlpha = JA * Math.max(0, t < .5 ? 1 : 1 - (t - .5) / .4); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(im, x + Math.cos(P.a) * 26 - S / 2, y - S / 2, S, S); ctx.restore(); } } // ジャストガードの盾
  if (t < .35) { ctx.save(); ctx.globalAlpha = (1 - t / .35) * JA; ctx.strokeStyle = J.col; ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) { const an = i / 14 * TAU, r0 = 30 + t * 300, r1 = r0 + 60 + (i % 3) * 30; ctx.lineWidth = 5 - (i % 2) * 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0 * .7); ctx.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1 * .7); ctx.stroke(); }
    ctx.restore(); }
  const s = t < .1 ? 1.7 - t / .1 * .7 : 1, ty = y - 90 - Math.min(t, .3) * 40;
  ctx.save(); ctx.globalAlpha = Math.min(1, 1 - (t - .8) / .3); ctx.translate(x, ty); ctx.scale(s, s); ctx.textAlign = 'center';
  ctx.font = '400 26px "Dela Gothic One",sans-serif'; ctx.lineWidth = 7; ctx.strokeStyle = '#1a0a00'; ctx.strokeText(J.msg, 0, 0);
  const g = ctx.createLinearGradient(0, -26, 0, 4); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, J.col); g.addColorStop(1, J.ev ? '#2a7aff' : '#ff6a1a'); ctx.fillStyle = g; ctx.fillText(J.msg, 0, 0);
  ctx.restore();
}
function drawUltScreen() {
  const U = G.ult; if (!U) return;
  const t = U.t, fin = U.plan[U.plan.length - 1], a = t < .8 ? t / .8 * .45 : t < fin ? .3 : Math.max(0, .3 - (t - fin) * .6);
  ctx.fillStyle = 'rgba(10,5,20,' + a + ')'; ctx.fillRect(0, 0, V.w, V.h);
  const bar = V.h * .09 * (t < .8 ? t / .8 : t > UEND - .4 ? (UEND - t) / .4 : 1);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, V.w, bar); ctx.fillRect(0, V.h - bar, V.w, bar);
  for (const f of U.fx) if (f.k === 'flash') { ctx.fillStyle = 'rgba(255,255,255,' + (1 - f.t / f.life) * .75 + ')'; ctx.fillRect(0, 0, V.w, V.h); }
}
function stepProj(dt) {
  for (const p of G.proj) {
    if (p.k === 'spear' && p.ret) { // 戻ってくる槍
      const dx = P.x - p.x, dy = P.y - p.y, d = Math.hypot(dx, dy), v = 1300 * dt;
      p.a = Math.atan2(-dy, -dx); if (d < v + 20) { p.life = 0; P.spOut = 0; sfx('tick'); continue; }
      p.x += dx / d * v; p.y += dy / d * v; continue;
    }
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.k === 'spear' && p.life <= 0) { p.life = 9; p.ret = 1; continue; }
    if (p.k !== 'arrow' && p.k !== 'spear' && Math.random() < .6) FX.p.push({ x: p.x, y: p.y, z: p.z ?? 40, vx: 0, vy: 0, vz: 20, t: 0, l: .3, c: p.k === 'fb' ? '#ff9a3a' : '#c8a0ff' });
    if (p.k !== 'spear' && rocks.some(o => Math.hypot(o.x - p.x, o.y - p.y) < o.r)) { if (p.aoe) explode(p); p.life = 0; continue; }
    if (M.mode === 'dead') continue;
    const parts = hitParts().filter(q => !p.hit.has(q.k) && Math.hypot(q.x - p.x, q.y - p.y) < q.r + p.r);
    if (!parts.length) continue;
    if (p.aoe) { explode(p); p.life = 0; continue; }
    parts.sort((a, b) => MD().parts[b.k].pr - MD().parts[a.k].pr);
    p.hit.add(parts[0].k); hitPart(parts[0], p.dmg, p.lv, p.mk, 0, p.k === 'spear');
    if (p.k === 'fb') { burst(p.x, p.y, 40, 10, '#ff9a3a', 200); fxs('mg_fire', p.x, p.y, p.z ?? 40, 110, .4, { pop: 1, hold: .35 }); } // 火球の爆発
    if (p.k === 'spear') { // 当たった槍: 溜め投げなら持ち主がそこへ飛ぶ。そうでなければ戻ってくる
      if (p.warp && P.hp > 0 && (!P.act || free(P.act))) { const d = Math.hypot(p.x - P.x, p.y - P.y), st = Math.max(0, d - 70); act('spW', { sx: P.x, sy: P.y, tx: P.x + (p.x - P.x) / (d || 1) * st, ty: P.y + (p.y - P.y) / (d || 1) * st }); P.a = Math.atan2(p.y - P.y, p.x - P.x); trail(P.x, P.y, p.x, p.y, 'rgba(140,190,255,.8)'); sfx('roll'); p.life = 0; P.spCatch = 1; }
      else { p.ret = 1; p.life = 9; }
      continue;
    }
    if (--p.n <= 0) p.life = 0;
  }
  G.proj = G.proj.filter(p => p.life > 0);
}
function explode(p) {
  fxs('explode', p.x, p.y, 40, Math.max(180, (p.aoe || 80) * 2.4), .6, { pop: 1, add: 0, hold: .45 }); fxs('crack', p.x, p.y, 0, (p.aoe || 80) * 2.2, 1.2, { g: 1, hold: .5 });
  FX.rings.push({ x: p.x, y: p.y, t: .55 }); burst(p.x, p.y, 40, 30, '#ff9a3a', 320); FX.shake = Math.max(FX.shake, 8); sfx('explode');
  let best = null; for (const q of hitParts()) if (Math.hypot(q.x - p.x, q.y - p.y) < p.aoe + q.r) { const pr = MD().parts[q.k].pr; if (!best || pr > best.pr) best = Object.assign({ pr }, q); }
  if (best && M.mode !== 'dead') hitPart(best, p.dmg, 2, 'mgF', 0, false);
}
// 技ゲージの下の記録(拾った素材・部位破壊・激昂・ダウン・討伐など)。item を渡すと名前の後ろにその絵をつける
function hlog(msg, item) {
  if (DEMO.on) return;
  const box = $('hlog'); if (!box) { say(msg); return; }
  const d = document.createElement('div'); d.textContent = msg;
  if (item) { const im = document.createElement('img'); im.src = 'assets/items/' + itemInfo(item).key + '.png'; im.alt = ''; d.appendChild(im); }
  if (/激昂/.test(msg)) d.className = 'rage'; else if (/討伐/.test(msg)) d.className = 'win'; else if (/ダウン|倒れ/.test(msg)) d.className = 'down'; else if (/破壊/.test(msg)) d.className = 'brk';
  box.appendChild(d); while (box.children.length > 6) box.firstChild.remove();
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 600); }, 9000);
}
function announce(msg) { hlog(msg); if (/破壊/.test(msg)) sfx('break'); if (/激突/.test(msg)) sfx('crash'); if (net && net.isHost) net.broadcast({ t: 'say', msg }); }
// モンスターにダメージを与える(ホストのみ)
function applyHit(k, d, lv, sk, from, pd, sv) {
  if (M.mode === 'dead' || !MON.parts[k]) return;
  d = cl(d | 0, 0, 3000);
  if (M.mode === 'sleep' && M.drz <= 0) { d *= 2; M.mode = 'idle'; M.t = .5; announce(MD().name + 'が目を覚ました!(睡眠中の一撃は2倍)'); } // 眠り始めの3秒(drz)は起きない
  M.hp -= d; M.hitT = .08;
  if (G.cdmg) G.cdmg[from || (net ? net.myId : 'me')] = (G.cdmg[from || (net ? net.myId : 'me')] || 0) + d; // 貢献率(与えたダメージ)
  if (!M.seen) { M.seen = 1; matk('roar'); }
  const part = MON.parts[k], pl = MD().parts[k];
  if (part.brk && !M.broken[k]) {
    M.dmg[k] += cl((pd || d) | 0, 0, 3000);
    if (M.dmg[k] >= part.brk) {
      M.broken[k] = 1; announce(part.name + 'を破壊した!'); stagger(1.5);
      const dr = { x: M.x + (Math.random() - .5) * 120, y: M.y + 60 + Math.random() * 40, item: rollOne(part.reward) }; G.drops.push(dr); if (net) net.broadcast({ t: 'drop', ...dr });
    }
  }
  // 状態異常の蓄積
  if (sv && typeof sv === 'object') for (const [id, v0] of Object.entries(sv)) {
    if (!(id in M.sthr) || !M.sthr[id] || id === 'stun') continue;
    if ((M.imm[id] || 0) > 0) continue; // 同じ状態異常は、かかってから1分はかからない(持ち主の希望)
    if (id === 'poison' && M.poisonT > 0) continue; // 毒は重ねない(切れたらまたかかる)
    M.sb[id] = (M.sb[id] || 0) + cl(+v0 || 0, 0, 60);
    if (M.sb[id] >= M.sthr[id]) {
      M.sb[id] = 0; M.sthr[id] = Math.round(M.sthr[id] * 1.25);
      if (id === 'poison') { M.poisonT = 20; M.poisonD = M.max * .05 / 20; announce(MD().name + 'が毒状態になった!'); stPop('poison'); } // 毒: 体力の5%を20秒かけて
      else if (M.mode === 'dead') continue;
      else if (id === 'para') { M.mode = 'para'; M.t = 5; M.atk = null; M.jz = 0; M.air = 0; M.imm.para = 60; announce(MD().name + 'が麻痺した!'); stPop('para'); }
      else if (id === 'freeze') { M.mode = 'frz'; M.t = 3; M.atk = null; M.jz = 0; M.air = 0; M.imm.freeze = 60; announce(MD().name + 'が凍りついた!'); stPop('frz'); sfx('ice'); }
      else if (id === 'sleep') { M.mode = 'sleep'; M.drz = 3; M.t = 13; M.atk = null; M.jz = 0; M.air = 0; M.imm.sleep = 60; M.slpS = 0; announce(MD().name + 'が眠りに落ちていく…'); stPop('sleep'); sfx('sleep'); } // 眠りのしぐさ3秒(起きない)→ 10秒眠る(当たると起きる)
    }
  }
  if (k === 'head' && M.sthr.stun) { M.stun += sk === 'chop' ? lv * 12 : sk === 's3' ? 6 : 2; if (M.stun >= M.sthr.stun && M.mode !== 'stun') { M.stun = 0; M.sthr.stun = Math.round(M.sthr.stun * 1.4); M.mode = 'stun'; M.t = 5; M.atk = null; announce(MD().name + 'が気絶した!'); } }
  if (M.mode !== 'sleep' && M.mode !== 'frz' && sk !== 'ult' && sk !== 'ultF') { M.fl += d; if (M.fl >= 650) { M.fl = 0; if (M.mode !== 'stun' && M.mode !== 'para') stagger(1); } } // 奥義ではひるませない。ひるみにくく(前の300 → 650)
  if (M.enr <= 0) { M.calm += d; if (M.calm >= 750 && M.mode !== 'stun' && M.mode !== 'para') { M.calm = 0; M.enr = 28; matk('roar'); announce(MD().name + 'が激昂した!'); } }
  if (M.hp <= 0) { M.hp = 0; M.mode = 'dead'; M.atk = null; announce(MD().name + 'を討伐した!'); G.endT = 3.2; FX.shake = 12; G.stones = []; }
  else if (!M.limp && M.hp < M.max * .2) { M.limp = 1; announce(MD().name + 'が足を引きずっている…'); }
}
function stagger(t) { if (M.mode === 'dead' || M.flCD > 0) return; M.flCD = 20; /* ひるんだら20秒はひるまない(持ち主の希望) */ M.mode = 'flinch'; M.t = t; M.atk = null; M.jz = 0; M.air = 0; sfx('flinch'); }
// 倒したモンスター(ゴーレム以外)は倒れずに、灰色の粉になって崩れて消える(持ち主の希望)。0.25秒から2.2秒かけて
const dusting = () => M.mode === 'dead' && MON.id !== 'golem';
const DUST_T = [.25, 2.2], dustU = () => cl((M.deadT - DUST_T[0]) / (DUST_T[1] - DUST_T[0]), 0, 1);
function drawDust(now) {
  const u = dustU(); if (u >= 1) return;
  ctx.save(); ctx.globalAlpha = 1 - u * u; setTint('#6a625a', Math.min(.85, u * 1.6)); // だんだん灰色に、薄く
  MD().draw(M.x, M.y * YS - u * 18, { ...M, mode: 'idle', moving: false, atk: null, deadT: 0, t: 1 }, M.dustNow || (M.dustNow = now)); setTint(null); ctx.restore(); // 倒れた瞬間の姿のまま止める
}
function dustStep(dt) {
  if (!dusting()) return; const u = dustU(); if (u <= 0 || u >= 1) return;
  const n = Math.round(90 * dt * (1.2 - u)), r = M.r || 80;
  for (let i = 0; i < n; i++) { const c = ['#8a8178', '#b5aca0', '#5e564e', '#d8cfc2'][i % 4];
    FX.p.push({ x: M.x + (Math.random() - .5) * r * 2.2, y: M.y + (Math.random() - .5) * 30, z: 20 + Math.random() * 200 * (1 - u * .7), vx: 30 + Math.random() * 60, vy: (Math.random() - .5) * 20, vz: 40 + Math.random() * 90, g: -.12, t: 0, l: .9 + Math.random() * .8, c }); } // 風に流れる粉
  if (Math.random() < dt * 6) fxs('dust1', M.x + (Math.random() - .5) * r * 1.6, M.y, 30 + Math.random() * 120, 90 + Math.random() * 60, .9, { add: 0, alpha: .5, grow: .6 });
}
// 状態異常にかかった瞬間、姉妹作と同じ色で名前を大きく出す(麻痺=黄・氷結=水色・睡眠=薄紫・毒=黄緑)
const ST_NAME = { para: '麻痺', frz: '氷結', sleep: '睡眠', poison: '毒' };
function stPop(k) { FX.nums.push({ x: M.x, y: M.y, z: 190, v: ST_NAME[k], t: 0, w: 1, c: ST_COL[k], big: 1 }); if (net && net.isHost) net.broadcast({ t: 'stpop', k }); }
// モンスターの体に重ねる色(今かかっている状態異常)
function monTint() { return M.mode === 'para' ? ST_COL.para : M.mode === 'frz' ? ST_COL.frz : M.mode === 'sleep' ? ST_COL.sleep : M.pz ? ST_COL.poison : null; }
// 凍っている間は氷のかけら、眠り始めはうとうと(どのモンスターでも)
function monStatusFx(now) {
  if (M.mode === 'frz') { for (let i = 0; i < 3; i++) spr('ice', M.x + Math.sin(now / 300 + i * 2.1) * M.r * .7, M.y * YS - 60 - i * 40, 90, { a: .5, add: 1 }); }
  if (M.mode === 'sleep' && M.drz > 0) { const z = (now / 900) % 1; spr('st_sleep', M.x, M.y * YS - 170 - z * 30, 34 + z * 10, { a: (1 - z) * .8 }); }
}
// 貢献率: 与えたダメージの割合(マルチの最後に出す)。部屋主が数える
function contribList() {
  if (!net) return null; const sum = Object.values(G.cdmg).reduce((a, b) => a + b, 0) || 1, nm = id => id === net.myId ? P.name : (remotes.get(id) || {}).name || '仲間';
  return Object.entries(G.cdmg).map(([id, d]) => ({ n: nm(id), p: Math.round(d / sum * 100), d: Math.round(d) })).sort((a, b) => b.d - a.d);
}
function matk(k) { k = skUlt(k); M.mode = 'atk'; M.atk = { k, t: 0, done: 0 }; M.atkId++; monSound(k); }
const ULT_NAME = { meteor: 1, cata: 1, gavalanche: 1, gprism: 1, dsky: 1, dnova: 1, ospin: 1, oquake: 1, wmoon: 1, weclipse: 1, kdark: 1, kfall: 1, skdoom: 1, skjudge: 1, pnest: 1, prain: 1, mquake: 1, mstorm: 1, dmoon: 1, dslay: 1, bglacier: 1, bblizzard: 1, estorm: 1, ezenith: 1, qzero: 1, qprison: 1, tthunder: 1, tcage: 1 }; // 必殺技(名前はモンスターごと: MD().ult)
// 攻撃の始まりの声(ホストもほかの人も鳴らす)
// 必殺技は名前を出さず、声と赤い範囲で知らせる
function monSound(k) { if (ULT_NAME[k]) { sfx(MON.id === 'wolf' ? 'howl' : 'enrage'); return; } if (k === 'roar' && MON.id === 'wolf') sfx('howl'); else if (k === 'roar') { if (M.enr > 27) sfx('enrage'); } else if (k !== 'jab') sfx('grunt'); }

// 自分のハンターが攻撃を受ける
// スーパーアーマー: 受けるダメージ1/3・ひるまない・体力は1より下がらない(持ち主の希望)
// 刀の納刀乱斬、短剣の左長押し(十連乱舞)、斧の最大溜めを離してから着地まで
function superArmor(A) { return !!A && (A.k === 'ktU' || A.k === 'dbR' || A.k === 'axR' && A.lv >= 5 && A.t <= (A.hit || .7) + .05); }
function hurt(d, kb, sx, sy, tick) { // tick: 続けて当たるブレス(よろけず、少しずつ減る)
  const A = P.act;
  if (P.inv > 0 || P.hp <= 0 || G.state !== 'play' || M.mode === 'dead' || P.zone === 'camp') return; // キャンプでは攻撃を受けない
  // 足元に落ちてくる攻撃は中心がほぼ自分なので向きが決まらない。そのときはモンスターの方を向いていれば正面とみなす(2.23)
  const near0 = Math.hypot(sx - P.x, sy - P.y) < 60, front = Math.abs(ad(Math.atan2(sy - P.y, sx - P.x), P.a)) < 1.2 || near0 && Math.abs(ad(Math.atan2(M.y - P.y, M.x - P.x), P.a)) < 1.2;
  const stockUp = () => { if (MOVES[P.wt].stock === '回避') { P.stock = Math.min(STOCK_MAX, P.stock + (A && A.k === 'rpE' ? 2 : 1) + stB()); FX.nums.push({ x: P.x, y: P.y, z: 110, v: '回避ストック ' + P.stock, t: 0, w: 1 }); } }; // レイピアの右長押し(戻り突き)・弓の右(飛び退き撃ち)でのジャスト回避は2個
  // ジャスト回避: 回避の出始め(短剣・弓・レイピアは回避ストックが1つたまる)、飛び退き撃ち・戻り突きの出始め
  const justEv = A && !A.spam && (A.k === 'roll' && A.t < .12 * JWF && ['db', 'bw', 'rp', 'kt'].includes(P.wt) || jIn(A.t, A.just));
  if (justEv) { if (!A.ev) { A.ev = 1; G.dodge++; justOK('ジャスト回避!'); stockUp(); } return; }
  if (A && (A.k === 'roll' && A.t < (A.spam ? .08 : .18) + .03 * (P.sk.evade || 0) || A.k === 'ult' || A.iframe && A.t >= A.iframe[0] && A.t < A.iframe[1] || A.k === 'blink' || A.seq && !superArmor(A) || A.k === 'spW')) { if (!A.ev) { A.ev = 1; G.dodge++; } return; }
  // 相殺(大剣・斧): 振りかぶりの間に受けると、カキンと弾いてノーダメージ。そのまま強い一撃になる
  if (A && !A.spam && jIn(A.t, A.parry) && front) {
    if (!A.boost) { A.boost = 1.6; clang('相殺!'); }
    return;
  }
  // 受け流し(刀): 構えから右を合わせると、弾いてカウンター。カウンターストックが1つたまる
  if (A && !A.spam && jIn(A.t, A.counter)) {
    P.stock = Math.min(STOCK_MAX, P.stock + 1 + stB()); clang('カウンター! (ストック ' + P.stock + ')'); P.inv = Math.max(P.inv, JUST_INV); justBuf(); startMove('ktCs'); P.defT = G.time; return;
  }
  if (tick && A && A.k === 'jg' && front) { P.st = Math.max(0, P.st - stFix(2)); return; } // ブレスをガード: スタミナが少し減るだけ
  // ガード(大剣・斧): 押した直後に受けるとジャストガード(ノーダメージで強化)
  if (A && A.k === 'jg' && front) {
    if (A.t < .2 * JWF && !A.spam) { justOK('ジャストガード!'); clang(); A.t = .26; A.brace = .5; A.dur = Math.max(A.dur, A.t + .5); P.inv = Math.max(P.inv, JUST_INV); const a = Math.atan2(P.y - sy, P.x - sx); P.x += Math.cos(a) * 16; P.y += Math.sin(a) * 16; return; } // モンスターはのけぞらせない(止めない) // 踏ん張って受け止めた姿のまま
    A.brace = .4; A.dur = Math.max(A.dur, A.t + .4);
    P.st -= stFix(20); P.hp -= Math.round(d * .3 * (1 - P.def) * (1 - .05 * SL('guard'))); /* 鉄壁 */ P.st = Math.max(0, P.st); P.inv = .5; sfx('hit'); FX.shake = Math.max(FX.shake, 5); if (P.hp <= 0) { die(); return; } /* ガードの上から削られて0になったときも倒れる(2.23。前は倒れずに動けなくなっていた) */ const a = Math.atan2(P.y - sy, P.x - sx); P.x += Math.cos(a) * 40; P.y += Math.sin(a) * 40; return;
  }
  d = Math.round(d * (M.enr > 0 ? 1.15 : 1) * (G.quest.dmgMul || 1) * (1 + .08 * Math.max(0, (G.quest.stars || 1) - 1)) /* ★1つごとに8%痛く(2.02) */ * (1 - P.def) * (P.buffs.def ? .85 : 1) * (M.atk && ULT_NAME[M.atk.k] ? 1.5 : 1) * (P.mot > 0 ? 1 - .01 * SL('motiv') : 1) * (A && A.k === 'revive' ? 1 - .05 * SL('revarmor') : 1)); // 必殺は1.5倍。モチベーション・蘇生硬化で減る
  if (tick) { // 続けて当たるブレス: よろけ・吹き飛びなし、無敵時間もなし(浴びている間ずっと少しずつ減る)
    P.hp -= d; P.red = Math.min(P.red + d * .5, Math.max(0, P.maxHp - P.hp)); FX.flash = Math.max(FX.flash, .12); if (Math.random() < .35) sfx('hit');
    if (P.hp <= 0) die(); return;
  }
  if (A && A.k === 'revive' && SL('revarmor')) { P.hp -= d; P.inv = .5; sfx('hit'); FX.shake = Math.max(FX.shake, 5); if (P.hp <= 0) die(); return; } // 蘇生硬化: 起こしている間は吹き飛ばず、やめない
  if (superArmor(A)) { // スーパーアーマー(納刀乱斬・十連乱舞・斧の最大溜めの叩きつけ): 受けるダメージは1/3、ひるまず、体力は1より下がらない
    d = Math.max(1, Math.round(d / 3)); P.hp = Math.max(1, P.hp - d); P.inv = .35; sfx('hit'); FX.shake = Math.max(FX.shake, 5); FX.nums.push({ x: P.x, y: P.y, z: 110, v: 'スーパーアーマー', t: 0, w: 1 }); return;
  }
  P.hp -= d; P.red = Math.min(P.red + d * .5, Math.max(0, P.maxHp - P.hp)); P.inv = .9; sfx('hurt');
  FX.shake = Math.max(FX.shake, 9); FX.flash = .3; P.buf = null;
  const a = Math.atan2(P.y - sy, P.x - sx);
  if (P.hp <= 0) {
    die();
    return;
  }
  if (A && A.armor) return; // タックル中はひるまない
  // 軽い攻撃はのけぞるだけ、重い攻撃は吹き飛んで倒れ、起き上がる
  if (d < 22) P.act = { k: 'flinch', t: 0, dur: .45, vx: Math.cos(a) * kb * .5, vy: Math.sin(a) * kb * .5 };
  else { const kk = 1.3 + Math.min(.9, (d - 22) / 45); P.act = { k: 'down', t: 0, dur: 1.25, vx: Math.cos(a) * kb * kk, vy: Math.sin(a) * kb * kk }; P.inv = Math.max(P.inv, 1.3); } // 痛い攻撃ほど遠くへ吹き飛ぶ
  P.tired = 0;
}
// ジャスト成功の演出と強化(6秒間、攻撃 +25%)
const JUST_INV = 1;
const SL = id => P && P.sk && P.sk[id] || 0; // スキルのレベル
const stB = () => Math.floor(SL('stockup') / 5); // ストック増加: Lv5で+1・Lv10で+2
const stFix = c => c * (1 - .05 * SL('stamfix')); // スタミナ固定維持
const stCont = c => c * (1 - .05 * SL('stamcont')); // スタミナ維持
// ジャスト強化のスキル: ジャストガード・ジャスト回避・カウンターが決まると15秒 攻撃力 +5%/Lv
function justBuf() { const jh = SL('justheal'); if (jh && P.hp > 0) { const h = P.maxHp * .005 * jh; P.hp = Math.min(P.maxHp, P.hp + h); P.red = Math.max(0, P.red - h); } /* ジャスト回復 */
  const lv = P.sk && P.sk.just || 0; if (!lv) return; P.jbuf = 15; const e = $('jbuf'); if (e) e.textContent = 'ジャスト強化中 攻撃+' + 5 * lv + '%'; }
function justOK(msg) { P.inv = Math.max(P.inv, JUST_INV); justBuf(); // ジャストガード・ジャスト回避・カウンターが決まったら1秒無敵
  (G.jlog = G.jlog || []).push(msg);
  say(msg); sfx('clear'); // 攻撃力アップはなし(あとで宝石のスキルにする)
  // 派手な演出: 白い閃光・色の衝撃波・放射線・大きな文字・一瞬寄るカメラ
  const ev = /回避/.test(msg), col = ev ? '#6ae4ff' : /カウンター/.test(msg) ? '#ff5a5a' : '#ffc83a';
  G.jfx = { t: 0, msg: msg.replace(/[!!].*$/, '!'), ev, col, x: P.x, y: P.y };
  FX.rings.push({ x: P.x, y: P.y, t: 0, R: 260, l: .55, c: col, w: 16 }, { x: P.x, y: P.y, t: 0, R: 140, l: .35, c: '#fff', w: 9 });
  fxs('flash', P.x, P.y, 50, 260, .3, { pop: 1, hold: .2, alpha: JA }); if (ev) fxs('st_dodge', P.x - Math.cos(P.a) * 30, P.y - Math.sin(P.a) * 30, 50, 120, .55, { add: 1, alpha: .8 * JA, flip: P.face > 0 });
  burst(P.x, P.y, 50, 34, col, 420); burst(P.x, P.y, 60, 16, '#fff', 300); FX.shake = Math.max(FX.shake, ev ? 6 : 12); // ジャスト系ではモンスターを止めない(のけぞり・ヒットストップ・スローなし)
}
// 武器で弾いたときの火花と音
// 岩場が砕ける: かけらが飛び散り、土煙が上がって、岩はなくなる
function breakRock(id) {
  const i = rocks.findIndex(o => o.id === id); if (i < 0) return; const o = rocks[i]; rocks.splice(i, 1);
  for (let k = 0; k < 6; k++) { const a = Math.random() * TAU, v = 160 + Math.random() * 220; fxs(k % 2 ? 'r:frag1' : 'r:frag2', o.x, o.y, 30 + Math.random() * 40, o.r * (.9 + Math.random() * .6), .7, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vz: 160, add: 0, hold: .6, rot: Math.random() * TAU }); }
  fxs('dust1', o.x, o.y, 30, o.r * 4, 1, { add: 0, grow: .6, hold: .3, alpha: .9 }); fxs('crack', o.x, o.y, 0, o.r * 3, 1.4, { g: 1, add: 0, hold: .5 });
  FX.shake = Math.max(FX.shake, 12); sfx('break');
}
// 地面を叩いたときの地割れ・土煙・岩のかけら(k は大きさ)
function impact(x, y, k) {
  fxs('crack', x, y, 0, 170 * k, 1.4, { g: 1, add: 0, hold: .55, alpha: .9 });
  fxs(Math.random() < .5 ? 'dust1' : 'dust2', x, y, 20 * k, 190 * k, .9, { add: 0, grow: .5, hold: .25, alpha: .85, flip: Math.random() < .5 });
  fxs('debris', x, y, 40 * k, 120 * k, .45, { add: 0, grow: .8, hold: .3 });
}
function clang(msg) {
  sfx('clang'); FX.shake = Math.max(FX.shake, 6); P.inv = Math.max(P.inv, .35);
  const x = P.x + Math.cos(P.a) * 30, y = P.y + Math.sin(P.a) * 30; burst(x, y, 60, 22, '#fff2a0', 340); fxs({ gs: 'gs_flash', ax: 'ax_flash' }[P.wt] || 'clang', x, y, 50, 170, .35, { pop: 1, hold: .35 }); // 大剣・斧は持ち主の相殺の閃光
  if (msg) justOK(msg);
}
// 倒れた: ひとりはキャンプからやり直し(3回で失敗)。マルチはその場でダウンし、仲間に起こしてもらう(全滅で失敗)
function die() {
  P.hp = 0; P.red = 0; P.spOut = 0; G.proj = G.proj.filter(p => p.k !== 'spear'); P.act = { k: 'dead', t: 0, dur: 2.4 }; P.downs = (P.downs || 0) + 1;
  if (!net) { addCart(); if (G.state === 'play') announce('倒れてしまった… 残り ' + (3 - G.carts) + ' 回'); return; }
  hlog('ダウンした… 仲間に起こしてもらおう'); net.send({ t: 'faint' });
}
function addCart() {
  G.carts++;
  if (G.carts >= 3) endQuest(false, '3回倒れてしまった');
}
// マルチ: 全員ダウンしたら失敗(部屋主が調べる)
function wipeCheck() {
  if (!net || !net.isHost || G.state !== 'play' || P.hp > 0) return;
  if (G.reb != null && G.time - G.reb < 6) return; // 計算を引き継いだ直後は、仲間の様子が届くまで待つ(前はすぐ「全員ダウン」になっていた: 2.23)
  for (const r of remotes.values()) if (r.hp > 0) return;
  endQuest(false, '全員ダウンしてしまった');
}
// ダウンした仲間の目印と、起こしているときの進み具合
function reviveMarks() {
  if (!net) return; const tnow = performance.now(), A = P.act, near = downedNear();
  for (const r of remotes.values()) { if (r.hp > 0 || (r.zn || 0) !== (P.zone === 'camp' ? 1 : 0)) continue;
    const x = r.x, y = r.y * YS - 70, doing = A && A.k === 'revive' && A.id === r.id;
    ctx.save(); ctx.font = '700 14px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#2a1608';
    if (doing) { const u = Math.min(1, A.t / A.need); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#7fe07a'; ctx.beginPath(); ctx.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * u); ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = '#2a1608'; ctx.fillStyle = '#fff'; const sec = Math.max(0, A.need - A.t).toFixed(1); ctx.strokeText(sec, x, y + 5); ctx.fillText(sec, x, y + 5); }
    else { const lab = near === r ? '左クリック / 調べる で起こす(' + reviveTime(r.dn) + '秒)' : 'ダウン中'; ctx.fillStyle = near === r ? '#ffe7b0' : '#ff8a7a'; ctx.globalAlpha = .75 + .25 * Math.sin(tnow / 220); ctx.strokeText(lab, x, y); ctx.fillText(lab, x, y); }
    ctx.restore(); }
}
// テレポートの詠唱の進み具合(自分の頭の上)
function teleMark() { const A = P.act; if (!A || A.k !== 'tele') return; const u = Math.min(1, A.t / A.need), x = P.x, y = P.y * YS - 128;
  ctx.save(); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#7ad0ff'; ctx.beginPath(); ctx.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * u); ctx.stroke();
  ctx.font = '700 14px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#102030'; ctx.fillStyle = '#fff'; const sec = Math.max(0, A.need - A.t).toFixed(1); ctx.strokeText(sec, x, y + 5); ctx.fillText(sec, x, y + 5); ctx.restore(); }
// 起こす時間: 5秒、その人がダウンするたびに2秒ずつ長く
const reviveTime = dn => 5 + 2 * Math.max(0, (dn || 1) - 1);
// 近くでダウンしている仲間(同じ狩り場)
function downedNear() { if (!net || P.hp <= 0) return null; let best = null, bd = 80; for (const r of remotes.values()) { if (r.hp > 0 || (r.zn || 0) !== (P.zone === 'camp' ? 1 : 0)) continue; const d = Math.hypot(r.x - P.x, r.y - P.y); if (d < bd) { bd = d; best = r; } } return best; }
function startRevive(r) { P.act = { k: 'revive', t: 0, dur: 999, id: r.id, need: reviveTime(r.dn) / (1 + .05 * SL('revive')) }; P.buf = null; P.a = Math.atan2(r.y - P.y, r.x - P.x); P.face = r.x < P.x ? -1 : 1; say(r.name + ' を起こしている…(回避でやめる)'); }
// 広域: 回復を使ったら、画面内の仲間も最大体力の 5%/Lv 回復
function wideHeal() { const w = SL('wide'); if (!w || !net) return; const m = { t: 'wheal', x: Math.round(P.x), y: Math.round(P.y), p: .05 * w }; if (net.isHost) net.broadcast(m); else net.send(m); healFxAllies(P.x, P.y); }
function revived() { if (P.hp > 0) return; Object.assign(P, { hp: 1, red: 0, st: 100, inv: 2, act: null, buf: null }); fxs('mg_heal', P.x, P.y, 50, 150, 1.1, { fadeIn: 1, hold: .5 }); sfx('heal'); announce('仲間に起こしてもらった!'); }

// ホストから届いた攻撃(自分に当たるか確かめる)
// 大剣の溜めの光の色: 0・1段階目はそのまま、2段階目オレンジ、3段階目赤
const GS_TINT = [undefined, undefined, '#ff7a10', '#e8140a'];
// 斧の溜め(5段階): 1段階目そのまま、2・3段階目オレンジ、4・5段階目赤
const AX_TINT = [undefined, undefined, '#ff9a20', '#ff7a10', '#ff3a14', '#e8140a'];
const CH_TINT = (k, lv) => k === 'gsC' || k === 'bwC' || k === 'spC' ? GS_TINT[lv] : k === 'axC' ? AX_TINT[lv] : undefined; // 弓・槍も3段階で大剣と同じ色。魔法はそのまま(金色)
// ボスの攻撃範囲の倍率(約2倍)。当たり判定と赤い予告の範囲は必ずこれでそろえる
const AR = 1.8;
function checkStrike(m) {
  const hp0 = P.hp, grd = P.act && P.act.k === 'jg'; checkStrike0(m);
  // 氷のモンスターの攻撃は凍らせ、雷のモンスターの攻撃は麻痺させることがある(持ち主の希望)。同じものは15秒はかからない
  if (P.hp < hp0 && P.hp > 0 && !grd && m.kind !== 'roar' && m.kind !== 'cold' && m.kind !== 'gas' && m.kind !== 'breath' && m.kind !== 'freeze') {
    if (ICE_MON[MON.id] && Math.random() < .35) playerLock('frz', 3, '凍りついた!(3秒動けない)');
    else if (THUNDER_MON[MON.id] && Math.random() < .3) playerLock('para', 5, '麻痺した!(5秒動けない)');
  }
}
// ハンターが凍る・麻痺する: その場で動けない(凍結3秒・麻痺5秒)。回避中・奥義中・スーパーアーマー中はかからない
function playerLock(st, dur, msg) {
  const pa = P.act; if (P.hp <= 0 || (P.stImm || {})[st] > G.time || pa && (pa.k === 'roll' || pa.k === 'dead' || pa.k === 'down' || pa.ult || pa.k === 'ult' || superArmor(pa))) return;
  P.stImm = P.stImm || {}; P.stImm[st] = G.time + 15; P.act = { k: 'ears', t: 0, dur, st }; P.buf = null; say(msg); sfx(st === 'frz' ? 'ice' : 'thunder');
}
// 攻撃を受けて体力が減ったら true(よけた・ジャスト・弾いた・ガードしたときは false)。毒・糸・凍結はこのときだけ付く(2.23)
function hurtOK(...a) { const h = P.hp, g = P.act && P.act.k === 'jg'; hurt(...a); return P.hp < h && P.hp > 0 && !g; }
function checkStrike0(m) {
  crystalHit(m.kind === 'roar' ? 0 : m.r || 64 * AR, m.x, m.y, m.a, m.kind === 'tailsw' ? 1.35 : m.kind === 'breath' ? 1.35 : m.kind === 'gust' ? .65 : 0);
  // ジャスト回避の出始めなら、動き出す前の位置で当たったかを見る(避けた瞬間に届いていた攻撃をジャストにする)
  const A = P.act, jw = A && A.sx != null && (A.k === 'roll' && A.t < .16 || A.just && A.t < A.just[1]), px = jw ? A.sx : P.x, py = jw ? A.sy : P.y;
  const d = Math.hypot(px - m.x, py - m.y);
  if (m.kind === 'bite') { if (d < 64 * AR) hurt(24, 260, M.x, M.y); }
  else if (m.kind === 'tail') { if (Math.hypot(px - M.x, py - M.y) < m.r) hurt(26, 320, M.x, M.y); }
  else if (m.kind === 'slam') { if (d < m.r) hurt(45, 420, m.x, m.y); sfx('crash'); }
  else if (m.kind === 'cata') { if (d < m.r) hurt(70, 520, m.x, m.y); sfx('explode'); }
  else if (m.kind === 'claw') { if (d < m.r) hurt(36, 380, m.x, m.y); sfx('crash'); }
  else if (m.kind === 'breath') { const da = Math.abs(ad(Math.atan2(py - m.y, px - m.x), m.a)); if (d < m.r && d > 30 && da < .55) hurt(4, 0, m.x, m.y, 1); } // ブレスはよろけず、浴びている間ずっと少しずつ減る(持ち主の希望)
  else if (m.kind === 'tailsw') { const da = Math.abs(ad(Math.atan2(py - m.y, px - m.x), m.a)); if (d < m.r && da < 1.35) hurt(26, 360, m.x, m.y); }
  else if (m.kind === 'gust') { const da = Math.abs(ad(Math.atan2(py - m.y, px - m.x), m.a)); if (d < m.r && da < .65) hurt(6, 560, m.x, m.y); }
  else if (m.kind === 'venom') { if (d < m.r) { if (hurtOK(16, 220, m.x, m.y)) P.pz = Math.max(P.pz || 0, 6); } } // 毒(しばらく体力が減る)
  else if (m.kind === 'web') { if (d < m.r && P.hp > 0 && P.inv <= 0) { const ok = hurtOK(6, 0, m.x, m.y), pa = P.act; if (ok && !(pa && (pa.k === 'roll' || pa.k === 'dead' || pa.ult || pa.k === 'ult' || superArmor(pa)))) { P.act = { k: 'ears', t: 0, dur: 1.5 }; P.buf = null; say('糸にからまった!'); } } } // 蜘蛛の糸: 少しの間動けない
  else if (m.kind === 'cold') { if (d > m.r) hurt(2, 0, m.x, m.y, 1); } // 吹雪: 範囲の外側で浴びている間少しずつ
  else if (m.kind === 'freeze') { if (d < m.r && P.hp > 0 && P.inv <= 0) { const ok = hurtOK(14, 0, m.x, m.y), pa = P.act; if (ok && !(pa && (pa.k === 'roll' || pa.k === 'dead' || pa.ult || pa.k === 'ult' || superArmor(pa)))) { P.act = { k: 'ears', t: 0, dur: 3, st: 'frz' }; P.buf = null; say('凍りついた!(3秒動けない)'); } } } // 凍結: 少しの間動けない
  else if (m.kind === 'zero') { if (!(m.sp || []).some(q => Math.hypot(px - q.x, py - q.y) < m.r)) hurt(75, 300, M.x, M.y); } // 絶対零度: 雪の結晶の印の上だけ無事
  else if (m.kind === 'gas') { if (d < m.r) { if (hurtOK(3, 0, m.x, m.y, 1)) P.pz = Math.max(P.pz || 0, 4); } } // 毒の霧(浴びている間少しずつ)
  // 2.06〜: どのモンスターでも使える当たり(dm=ダメージ、kb=吹き飛ばし)。hit=円、seg=線(x,y→x2,y2、太さ r)、cone=扇(向き a、半分の開き arc)
  else if (m.kind === 'hit') { if (d < m.r) { if (hurtOK(m.dm || 30, m.kb ?? 380, m.x, m.y) && m.pz) P.pz = Math.max(P.pz || 0, m.pz); } } // pz: 当たると毒(秒)
  else if (m.kind === 'seg') { const vx = m.x2 - m.x, vy = m.y2 - m.y, L2 = vx * vx + vy * vy || 1, u0 = ((px - m.x) * vx + (py - m.y) * vy) / L2, u = cl(u0, 0, 1); if (!(m.flat && (u0 < 0 || u0 > 1)) && Math.hypot(px - m.x - vx * u, py - m.y - vy * u) < m.r) { if (hurtOK(m.dm || 30, m.kb ?? 380, m.x + vx * u, m.y + vy * u) && m.pz) P.pz = Math.max(P.pz || 0, m.pz); } }
  else if (m.kind === 'cone') { const da = Math.abs(ad(Math.atan2(py - m.y, px - m.x), m.a)); if (d < m.r && da < (m.arc || .6)) { if (hurtOK(m.dm || 30, m.kb ?? 380, m.x, m.y) && m.pz) P.pz = Math.max(P.pz || 0, m.pz); } }
  else if (m.kind === 'ring') { if (Math.abs(d - m.r) < 70) { if (hurtOK(m.dm || 40, m.kb ?? 420, m.x, m.y) && m.pz) P.pz = Math.max(P.pz || 0, m.pz); } }
  else if (m.kind === 'roar') { sfx('roar'); const pa = P.act; if (d < 430 * AR && P.hp > 0 && P.inv <= 0) {
      // 咆哮もジャストできる: 波紋が縁に届く瞬間に回避・ガード・カウンター
      if (pa && !pa.spam && (pa.k === 'roll' && pa.t < .2 * JWF && ['db', 'bw', 'rp', 'kt'].includes(P.wt) || pa.k === 'jg' && pa.t < .2 * JWF || jIn(pa.t, pa.just) || jIn(pa.t, pa.counter) || jIn(pa.t, pa.parry))) {
        G.dodge++; justOK(pa.k === 'jg' ? 'ジャストガード!' : pa.counter ? 'カウンター!' : pa.parry ? '相殺!' : 'ジャスト回避!'); P.inv = Math.max(P.inv, JUST_INV); // ジャスト回避はジャスト回避を持つ武器(短剣・弓・レイピア・刀)だけ
        if (!pa.k.startsWith('jg') && !pa.counter && !pa.parry && MOVES[P.wt].stock === '回避') P.stock = Math.min(STOCK_MAX, P.stock + (pa.k === 'rpE' ? 2 : 1) + stB());
      } else if (!(pa && (pa.k === 'roll' || pa.k === 'down' || pa.k === 'dead' || pa.seq || pa.ult || pa.k === 'ult' || superArmor(pa)))) { P.act = { k: 'ears', t: 0, dur: 1.3 }; P.buf = null; } } } // 技の途中(スーパーアーマー・乱舞・奥義)は咆哮で止まらない
}
function strike(kind, x, y, r, a, ex) {
  const m = { kind, x, y, r, a, ...ex }; checkStrike(m);
  if (net && net.isHost) net.broadcast({ t: 'strike', ...m });
  if (EXQ() && !m.echo && r && ECHO_K[kind] && (!net || net.isHost)) mfx('echo', { x, y, r: kind === 'bite' ? 64 * AR : r }); // 超級: 円の攻撃のあとに余波の輪
}
// 【超級】の余波: 円の形の攻撃が当たった所のまわりに、少しして輪がもう一度来る(輪の内側・外側どちらに逃げてもよい。予告つき)
const ECHO_K = { hit: 1, claw: 1, slam: 1, bite: 1, cata: 1, tail: 1 }, ECHO_T = .6;
function echoStep(dt) { for (const e of G.echoes) { e.t += dt; if (!e.f && e.t >= ECHO_T) { e.f = 1; if (!net || net.isHost) strike('ring', e.x, e.y, e.r, 0, { dm: 22, kb: 320, echo: 1 }); FX.rings.push({ x: e.x, y: e.y, t: 0, R: e.r + 70, l: .4, c: (G.quest && G.quest.tint) || '#ffffff', w: 14 }); } } G.echoes = G.echoes.filter(e => e.t < ECHO_T + .1); }
function drawEchoes() { for (const e of G.echoes) if (!e.f) { const r = e.r; ctx.save(); tele(q => { ctx.ellipse(e.x, e.y * YS, (r + 70) * q, (r + 70) * q * YS, 0, 0, TAU); if (q === 1) { const ri = Math.max(1, r - 70); ctx.moveTo(e.x + ri, e.y * YS); ctx.ellipse(e.x, e.y * YS, ri, ri * YS, 0, 0, TAU, true); } }, e.t / ECHO_T, .3); ctx.restore(); } }
function addStones(m) {
  for (const s of m.list) G.stones.push({ sx: s.sx ?? m.sx, sy: s.sy ?? m.sy, x: s.x, y: s.y, t: -s.d, land: m.land || (m.low ? .55 : m.fire ? .9 : 1.15), fire: m.fire, low: m.low, orb: m.orb, venom: m.venom });
}

// 決まった道筋を動く大技(乱舞・瞬影斬り・納刀乱斬・四方切り抜け)
function stepSeq(A) {
  const pa = A.path, t = A.t; let i = 1; while (i < pa.length - 1 && t > pa[i].t) i++;
  const a = pa[i - 1], b = pa[i], u = cl((t - a.t) / Math.max(.001, b.t - a.t), 0, 1), e = b.jump ? (u > .5 ? 1 : 0) : 1 - Math.pow(1 - u, 2);
  const px = P.x, py = P.y; P.x = a.x + (b.x - a.x) * e; P.y = a.y + (b.y - a.y) * e;
  A.moving = t < pa[pa.length - 1].t; A.ph = u;
  if (A.moving && Math.hypot(b.x - a.x, b.y - a.y) > 5) P.a = Math.atan2(b.y - a.y, b.x - a.x);
  if (b.jump && u > .5 && !b.done) { b.done = 1; ghostAt(px, py); if (P.wt === 'rp') fxs('rp_ghost', px, py, 55, 120, .35, { hold: .2, alpha: .7, flip: Math.cos(P.a) < 0 }); } // レイピアは残像の絵も
  else if (A.moving && !b.jump) trail(px, py, P.x, P.y, P.wt === 'rp' ? 'rgba(255,170,220,.85)' : P.wt === 'kt' ? 'rgba(255,90,100,.8)' : 'rgba(210,170,255,.85)');
  while (A.hi < A.hitList.length && t >= A.hitList[A.hi].t) { const h = A.hitList[A.hi++]; if (!hitAt(P.x, P.y, 150, h.dmg, A.k, 1)) sfx('swing'); }
  if (A.k === 'ktU') { // 納刀: 刀を収めてから、まとめて斬撃が入る
    if (A.pose && t >= A.pose && !A.posed) { A.posed = 1; } // 切り抜けた向きのまま止まる(残心)
    if (A.burstT && t >= A.burstT - .02 && !A.flick) { A.flick = 1; sfx('tick'); sfx('clang'); fxs('kt_cross', A.cx, A.cy, 60, 280, .5, { pop: 1, hold: .3 }); } // 鞘に納めた音と十字の閃光
    if (A.burstT && t >= A.burstT) { A.bn = A.bn || 0; const want = Math.min(A.n * 2, Math.floor((t - A.burstT) / .09) + 1); // ストック1つで2回
      while (A.bn < want) { A.bn++; const last = A.bn === A.n * 2; FX.lines.push({ x1: A.cx + (Math.random() - .5) * 220, y1: A.cy + (Math.random() - .5) * 140, x2: A.cx + (Math.random() - .5) * 220, y2: A.cy + (Math.random() - .5) * 140, t: 0, l: .18, c: last ? '#ff3a4a' : '#fff', w: last ? 16 : 6, z: 50 });
        if (!hitAt(A.cx, A.cy, 200, last ? 52 : 33, 'ktU', last ? 3 : 1)) sfx('swing'); if (last) { FX.shake = 16; FX.rings.push({ x: A.cx, y: A.cy, t: 0, R: 180, l: .4, c: '#ff5a5a', w: 8 }); } } }
  }
}
// 氷のブレス: 扇の範囲に何度も当たる
function cone(A) {
  const c = A.cone; sfx('ice'); if (M.mode === 'dead') return;
  let best = null; for (const q of hitParts()) { const dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy); if (d > c.rng + q.r) continue; if (d > q.r && Math.abs(ad(Math.atan2(dy, dx), P.a)) > c.arc / 2 + Math.asin(Math.min(1, q.r / d))) continue; const pr = MD().parts[q.k].pr; if (!best || pr > best.pr) best = Object.assign({ pr }, q); }
  if (best) { hitPart(best, c.dmg, 0, 'mgI', 0, false); if (Math.random() < .4) fxs('mg_iceflower', best.x, best.y, 70, 80, .45, { pop: 1, hold: .4, rot: Math.random() * TAU }); } // 凍りついた氷の花
}
// ヒール: 自分と、画面に見えている仲間の体力を30%回復
function healAll() {
  const hl = P.sk && P.sk.heal || 0; healMe(hl); FX.rings.push({ x: P.x, y: P.y, t: 0, R: 520, l: .8, c: '#8affb0', w: 8, fill: 'rgba(120,255,160,.12)' }); sfx('heal');
  if (net) { const m = { t: 'heal', x: Math.round(P.x), y: Math.round(P.y), hl }; if (net.isHost) net.broadcast(m); else net.send(m); }
  healFxAllies(P.x, P.y);
}
// ヒールを受けた仲間にも回復の光を一瞬出す(だれが回復したか見てわかるように: 持ち主の希望)
function healFxAllies(x, y) { if (!remotes) return; for (const r of remotes.values()) if (!(r.hp <= 0) && Math.hypot(r.x - x, r.y - y) < 1000) { fxs('mg_heal', r.x, r.y, 50, 120, .7, { fadeIn: 1, hold: .3 }); burst(r.x, r.y, 40, 12, '#8affb0', 120); } }
function healMe(lv) { if (P.hp <= 0) return; fxs('mg_heal', P.x, P.y, 50, 150, 1.1, { fadeIn: 1, hold: .5 }); const h = P.maxHp * .3 * (1 + .1 * (lv || 0)); /* 回復上手は魔法をかけた人のレベルで増える */ P.hp = Math.min(P.maxHp, P.hp + h); P.red = Math.max(0, P.red - h); burst(P.x, P.y, 40, 20, '#8affb0', 140); say('体力が回復した'); }

// ---------- 更新: 自分のハンター ----------
function upP(dt) {
  stepButtons();
  if (!P.act || P.act.k !== 'ult' && P.act.k !== 'axR' && P.act.k !== 'rpE') P.z = 0;
  const v = inp(), A = P.act, mv = MOVES[P.wt], spd = mv.speed || 1;
  if (P.comboT > 0) P.comboT -= dt;
  if (P.tired && !(P.act && P.act.k === 'tired')) P.tired = 0; // 息切れの途中で咆哮・凍結・ダウンなどになったら、息切れは終わり(前は走れないままになっていた: 2.23)
  if (P.blinkCD > 0) P.blinkCD -= dt;
  if (P.spOut) { P.spT += dt; if (P.spT > 3) { P.spOut = 0; G.proj = G.proj.filter(p => p.k !== 'spear'); } }
  if (P.inv > 0) P.inv -= dt;
  if (P.jbuf > 0) P.jbuf -= dt;
  if (P.mot > 0) P.mot -= dt;
  for (const k in P.buffs) { P.buffs[k] -= dt; if (P.buffs[k] <= 0) delete P.buffs[k]; }
  if (P.buffs.stam) P.st = 100; // スタミナポーション
  if (P.pz > 0) { P.pz -= dt; if (P.hp > 1) P.hp = Math.max(1, P.hp - 2.2 * dt); } // 毒: 少しずつ体力が減る(1より下がらない)
  if (P.red > 0 && P.hp > 0) { const g = Math.min(P.red, 3.5 * dt); P.red -= g; P.hp = Math.min(P.maxHp, P.hp + g); }
  if (P.wt === 'mg') { // MPを使ったら(魔法を撃ったら)1秒は自然回復しない。宝石「MP自然回復高速化」で 0.1秒/Lv 短く(Lv10で待ちなし)
    if (P.mpLast != null && P.mp < P.mpLast - 1e-6) P.mpWait = Math.max(0, 1 - .1 * SL('mpfast'));
    if (P.mpWait > 0) P.mpWait -= dt; else P.mp = Math.min(100, P.mp + 5 * dt * (1 + .05 * SL('mpregen'))); // 魔力回復(宝石): 自然回復 +5%/Lv
    P.mpLast = P.mp; }
  const turnTo = r => { const am = aimFrom(P.x, P.y), ta = am != null ? am : v.l > .2 ? Math.atan2(v.y, v.x) : null; if (ta != null) P.a += cl(ad(ta, P.a), -r * dt, r * dt); };
  P.moving = false;
  if (!A) {
    const run = running() && v.l > .1 && P.st > 1 && !P.tired, sp = (run ? 265 * (1 + .02 * SL('sprint')) : 175) * spd; // 少し速く
    P.x += v.x * sp * dt; P.y += v.y * sp * dt;
    P.run = run;
    if (v.l > .1) { const ph = Math.sin(P.walk * 6.3); P.a = Math.atan2(v.y, v.x); P.walk += dt * v.l * (run ? 1.5 : 1); P.moving = true;
      if (run && Math.sign(ph) !== Math.sign(Math.sin(P.walk * 6.3))) FX.p.push(...Array.from({ length: 4 }, () => ({ x: P.x + (Math.random() - .5) * 14, y: P.y + 2, z: 2, vx: -Math.cos(P.a) * (40 + Math.random() * 50) + (Math.random() - .5) * 30, vy: -Math.sin(P.a) * 30, vz: 30 + Math.random() * 40, t: 0, l: .35, c: 'rgba(200,185,150,.7)' }))); } // 走ると着地ごとに砂ぼこり
    P.st = run ? P.st - stCont(20) * dt : Math.min(100, P.st + 30 * (1 + .1 * (P.sk.stam || 0)) * dt);
    if (run && P.st <= 1 && !P.buffs.stam) { P.st = 0; P.tired = 1; act('tired', { dur: 99 }); say('息が切れた…'); } // 走り続けてスタミナが切れたら、息を整えるまで止まる
  } else {
    A.t += dt; const k = A.k;
    if (k !== 'roll' && !A.stam && k !== 'jg' && !A.cost) P.st = Math.min(100, P.st + 14 * dt);
    if (A.stam && !P.buffs.stam) { P.st -= stCont(A.stam) * dt; if (P.st <= 0) { P.st = 0; P.act = null; say('スタミナ切れ'); return; } } // 押している間スタミナを使う技
    if (k === 'roll') { const s = 520 * (1 + .07 * SL('rolldist')) * (1 - A.t / A.dur); P.x += Math.cos(A.a) * s * dt; P.y += Math.sin(A.a) * s * dt; }
    else if (A.seq) stepSeq(A);
    else if (A.cut) { // 切り抜け: 通り道の敵に1回当たる
      const c = A.cut, u = cl((A.t - c.t0) / (c.t1 - c.t0), 0, 1), e = 1 - Math.pow(1 - u, 2), px = P.x, py = P.y;
      P.x = A.sx + Math.cos(P.a) * c.d * e; P.y = A.sy + Math.sin(P.a) * c.d * e;
      if (u > 0 && u < 1) { trail(px, py, P.x, P.y, P.wt === 'rp' ? 'rgba(255,170,220,.8)' : 'rgba(255,255,255,.8)'); if (!A.hitDone && M.mode !== 'dead') { const b = lineBest(A.sx, A.sy, P.x, P.y, A.rng); if (b) { A.hitDone = 1; hitPart(b, A.dmg, 1, k, A.weak || 0, true); sfx('swing'); } } }
      if (u > 0 && !A.cfx && CUTFX[k]) { A.cfx = 1; const L = c.d, an = Math.atan2(Math.sin(P.a) * YS, Math.cos(P.a)); fxs(CUTFX[k], A.sx + Math.cos(P.a) * L * .5, A.sy + Math.sin(P.a) * L * .5, 46, L * 1.25, .4, { rot: an, hold: .4 }); } // 切り抜けた跡の一閃
      if (u >= 1 && !A.sw) { A.sw = 1; if (!A.hitDone) sfx('swing'); }
    }
    else if (k === 'rpE') { // 飛び退いて、元の位置まで突進して突く
      const back = A.t < .3 ? 1 - Math.pow(1 - A.t / .3, 2) : A.t < .48 ? 1 - Math.pow((A.t - .3) / .18, 2) : 0; // バク転で下がり、元の位置まで突進
      P.z = A.t < .3 ? 55 * Math.sin(Math.PI * A.t / .3) : 0;
      P.x = A.sx - Math.cos(P.a) * 150 * back; P.y = A.sy - Math.sin(P.a) * 150 * back;
      if (A.t >= .3 && !A.gh) { A.gh = 1; fxs('rp_ghost', P.x, P.y, 55, 120, .35, { hold: .2, alpha: .8, flip: Math.cos(P.a) > 0 ? 0 : 1 }); } // 突進の残像
      if (A.t >= .3 && A.t < .48) trail(P.x, P.y, P.x - Math.cos(P.a) * 30, P.y - Math.sin(P.a) * 30, 'rgba(255,170,220,.8)');
      if (A.t >= A.hit && !A.done) { A.done = 1; swing(A); }
    }
    else if (k === 'spW') { const u = cl(A.t / .2, 0, 1), e = u * (2 - u); P.x = A.sx + (A.tx - A.sx) * e; P.y = A.sy + (A.ty - A.sy) * e; if (!A.dfx) { A.dfx = 1; fxs('sp_dash', (A.sx + A.tx) / 2, (A.sy + A.ty) / 2, 50, Math.max(160, Math.hypot(A.tx - A.sx, A.ty - A.sy) * 1.1), .35, { hold: .3, rot: Math.atan2((A.ty - A.sy) * YS, A.tx - A.sx) }); } if (u >= 1 && !A.gfx) { A.gfx = 1; fxs('sp_ground', P.x + Math.cos(P.a) * 40, P.y + Math.sin(P.a) * 40, 0, 200, .6, { pop: 1, hold: .4 }); } if (u >= 1 && P.spCatch) { P.spCatch = 0; P.spOut = 0; G.proj = G.proj.filter(p => p.k !== 'spear'); } }
    else if (k === 'bwB') { // 飛び退きながら撃つ
      if (A.t < .38) { const s = A.back / .38 * 2 * (1 - A.t / .38); P.x -= Math.cos(P.a) * s * dt; P.y -= Math.sin(P.a) * s * dt; if (Math.random() < .7) FX.p.push({ x: P.x + (Math.random() - .5) * 16, y: P.y + 2, z: 2, vx: Math.cos(P.a) * (30 + Math.random() * 60), vy: (Math.random() - .5) * 30, vz: 20 + Math.random() * 40, t: 0, l: .4, c: 'rgba(200,185,150,.75)' }); } // 地面を滑る砂ぼこり
      if (A.t >= A.hit && !A.done) { A.done = 1; shoot(A); }
    }
    else if (k === 'bwL') { // その場で溜めて、光の一閃を回避ストックの数だけ
      turnTo(3);
      if (!A.orb && !A.one) { A.orb = 1; fxs('bw_orb', P.x + Math.cos(P.a) * 40, P.y + Math.sin(P.a) * 40, 48, 50, A.beamAt, { grow: 1, fadeIn: 1, hold: .92 }); } // 弓の前に集まる光の渦
      if (A.t < A.beamAt) { if (Math.random() < .5) { const a = Math.random() * TAU; FX.p.push({ x: P.x + Math.cos(a) * 80, y: P.y + Math.sin(a) * 50, z: 50, vx: -Math.cos(a) * 160, vy: -Math.sin(a) * 100, vz: 0, t: 0, l: .45, c: '#bff4ff' }); } }
      else { // 一瞬の閃光と同時に5連続で当たる
        if (!A.n0) { A.n0 = 1; A.n = 0; A.pw = 1; A.cnt = A.one ? 1 : Math.max(1, P.stock); if (!A.one) P.stock = 0; sfx('thunder'); sfx('bigswing'); G.wflash = .14; FX.shake = Math.max(FX.shake, 10); beam(760, 40, 0, 'bwL', '#bff4ff', 0, .16); fxs('bw_flash', P.x - Math.cos(P.a) * 30, P.y - Math.sin(P.a) * 30, 48, 260, .3, { pop: 1, hold: .25, rot: Math.atan2(Math.sin(P.a) * YS, Math.cos(P.a)) }); }
        while (A.n < A.cnt && A.t >= A.beamAt + A.n * .03) { A.n++; beamHit(760, 40, 60 * A.pw, 'bwL', '#bff4ff'); } } // 1発60(2.03)×回避ストックの数だけ当たる(チャージの3連射のあとは1回だけ。持ち主の希望)
      if (A.n0 && A.n >= A.cnt && A.t >= A.beamAt + .2) { const ba = P.a + Math.PI, fa = P.a; P.act = null; act('roll', { dur: .5, a: ba, sx: P.x, sy: P.y, back: 1 }); P.a = fa; P.inv = Math.max(P.inv, .3); sfx('roll'); return; } // 放った反動で後ろへ転がる
    }
    else if (k === 'bwV' && A.lv >= 3 && A.t >= A.dur - .04 && !A.chain) { A.chain = 1; startMove('bwL', { one: 1, beamAt: .16, dur: .7 }); return; } // チャージの3連射のあと、光の一閃を1回だけ撃って後ろへ転がる(持ち主の希望)
    else if (hitsOf(A).length) { // 当たる瞬間がある技(近接・弾・光線)
      const hs = hitsOf(A); A.hi = A.hi || 0;
      if (k === 'axR') P.z = A.t < A.hit ? (A.lv || 0) * 30 * Math.sin(Math.PI * Math.pow(A.t / A.hit, .7)) : 0; // 溜めた段階ぶん跳び上がって叩きつける
      if (A.t < hs[0] && A.lg) { P.x += Math.cos(P.a) * A.lg / hs[0] * dt; P.y += Math.sin(P.a) * A.lg / hs[0] * dt; }
      while (A.hi < hs.length && A.t >= hs[A.hi]) {
        A.hi++;
        if (A.proj || k === 'spT') shoot(A);
        else if (A.beam) beam(A.beam.len, A.beam.w, A.beam.dmg, k, '#fff27a', 26);
        else if (k === 'mgH') healAll();
        else swing(A);
      }
    } else if (A.every) { // 押している間何度も当たる(連続突き・氷のブレス)
      if (A.mpDrain) { P.mp -= A.mpDrain * dt; if (P.mp <= 0) { P.mp = 0; P.act = null; say('MPが足りない'); return; } }
      P.x += v.x * 165 * .3 * dt; P.y += v.y * 165 * .3 * dt; turnTo(5);
      A.nt = (A.nt || 0) - dt;
      if (A.cone) { // 氷のブレス: 杖の先から小さな冷気をたくさん出し、扇の形に広げる(薄く: 敵が見えるように)
        const tp = staffTip(92, 70), arc = A.cone.arc || 1, rng = A.cone.rng || 180;
        for (let j = 0; j < 4; j++) { const a = P.a + (Math.random() - .5) * arc, v = rng / .42 * (.75 + Math.random() * .35), fl = Math.random() < .45;
          fxs(fl ? 'mg_iceflower' : 'mg_frost', tp.x, tp.y, tp.z, fl ? 12 + Math.random() * 10 : 18 + Math.random() * 10, .42, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: -tp.z * .6, grow: fl ? .8 : 1.4, rot: fl ? Math.random() * TAU : Math.atan2(Math.sin(a) * YS, Math.cos(a)) + Math.PI, alpha: fl ? .55 : .3, hold: .3 }); } }
      if (A.cone) for (let i = 0; i < 1; i++) { const a = P.a + (Math.random() - .5) * A.cone.arc, sp = 300 + Math.random() * 200; FX.p.push({ x: P.x + Math.cos(P.a) * 100, y: P.y + Math.sin(P.a) * 100, z: 52, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 10, t: 0, l: .38, c: Math.random() < .5 ? '#d8f4ff' : '#8ad0ff' }); }
      if (A.nt <= 0) { A.nt = A.every; if (A.cone) cone(A); else swing(A); }
    } else if (k === 'gsC' || k === 'axC' || k === 'bwC' || k === 'spC' || k === 'mgT') { // 溜め
      const step = { gsC: .55, axC: .5, bwC: .45, spC: .5, mgT: 1.1 }[k] / (1 + .03 * SL('chgspd')), max = { gsC: 3, axC: 5, bwC: 3, spC: 3, mgT: 1 }[k], lv = Math.min(max, Math.floor(A.t / step));
      if (lv > A.lv) { fxs('charge', P.x, P.y, 50, (110 + lv * 15) * .5, .5, { pop: 1, hold: .3, tint: CH_TINT(k, lv) }); A.lv = lv; if (lv === max) A.t3 = A.t; if (k === 'mgT') A.full = 1; burst(P.x, P.y, 50, 8 + lv * 3, CH_TINT(k, lv) ? CH_TINT(k, lv) : k === 'mgT' ? '#fff27a' : k === 'axC' ? '#ffb070' : lv >= max ? '#ffd35a' : '#fff', 130); sfx('charge', Math.min(3, lv)); if (lv === max && k !== 'mgT') FX.rings.push({ x: P.x, y: P.y, t: 0, R: 60, l: .3, c: '#ff3a2a', w: 4 }); }
      turnTo(k === 'gsC' ? 3 : 8);
      const ms = k === 'axC' ? 90 : k === 'gsC' ? 0 : 55; P.x += v.x * ms * dt; P.y += v.y * ms * dt;
      if (k === 'axC' && v.l > .1) { P.walk += dt * .8; A.mv = 1; } else A.mv = 0;
      if (A.t > (k === 'gsC' ? 2.6 : k === 'axC' ? 5 : 6)) { const bi = k === 'mgT' || k === 'spC' ? 'R' : 'L'; BTN[bi].hold = 0; BTN[bi].used = 1; wHoldEnd(bi); }
    } else if (k === 'jg') { if (A.brace > 0) A.brace -= dt; else turnTo(6); P.st = Math.max(0, P.st - stCont(6) * dt); if (P.st <= 0) P.act = null; }
    else if (k === 'ktK') turnTo(6); // 構え: その場で待つ
    else if (k === 'ult') { /* 奥義の動きは ultStep で */ }
    else if (k === 'drink') {
      P.x += v.x * 55 * dt; P.y += v.y * 55 * dt;
      // 回復の飲み物は、飲んでいる間ごくっごくっと少しずつ回復する(持ち主の希望。途中で攻撃を受けて止まると、そこまでの分だけ)
      if (A.heal) { const a0 = .2, a1 = A.dur - .15, H = A.heal * (1 + .1 * (P.sk.heal || 0)), u0 = cl((A.t - dt - a0) / (a1 - a0), 0, 1), u1 = cl((A.t - a0) / (a1 - a0), 0, 1), h = H * (u1 - u0);
        if (h > 0) { P.hp = Math.min(P.maxHp, P.hp + h); P.red = Math.max(0, P.red - h); }
        A.ng = A.ng ?? a0; if (A.t >= A.ng && A.t < a1) { A.ng += DRINK_GULP; sfx('gulp'); for (let i = 0; i < 4; i++) FX.p.push({ x: P.x + (Math.random() - .5) * 30, y: P.y, z: 30 + Math.random() * 50, vx: 0, vy: 0, vz: 50 + Math.random() * 40, g: -.1, t: 0, l: .6, c: '#7fe07a' }); }
        if (A.t >= A.dur && !A.fin) { A.fin = 1; wideHeal(); burst(P.x, P.y, 40, 14, '#7fe07a', 90); sfx('heal'); } }
      else if (A.t >= A.dur && A.item) { const it = itemInfo(A.item); if (it.buff) { P.buffs[it.buff[0]] = it.buff[1]; say(A.item + ' の効果!'); } burst(P.x, P.y, 40, 14, '#ffd98a', 90); sfx(it.heal ? 'heal' : it.buff ? 'buff' : 'potion'); } // 強化系(アタック・ディフェンスなど)は姉妹作の能力アップの音
    } else if (k === 'tired') { P.st = Math.min(100, P.st + 34 * dt); if (P.st >= 100) { P.act = null; P.tired = 0; } } // 息切れ: 満タンまで止まる
    else if (k === 'down' || k === 'flinch') { const f = Math.pow(.02, dt); P.x += A.vx * dt; P.y += A.vy * dt; A.vx *= f; A.vy *= f; }
    else if (k === 'tele') { // テレポートクリスタル: 詠唱が終わるとキャンプへ
      if (Math.random() < dt * 14) FX.p.push({ x: P.x + (Math.random() - .5) * 50, y: P.y + (Math.random() - .5) * 20, z: 4, vx: 0, vy: 0, vz: 60 + Math.random() * 80, t: 0, l: .8, c: Math.random() < .5 ? '#9ad8ff' : '#ffffff' });
      if (A.t >= A.need) { P.pouch[A.item] = Math.max(0, (P.pouch[A.item] || 0) - 1); burst(P.x, P.y, 50, 24, '#9ad8ff', 220); fxs('mg_out', P.x, P.y, 50, 160, .5, { hold: .3 });
        Object.assign(P, { zone: 'camp', x: CAMP_SPAWN.x, y: CAMP_SPAWN.y, inv: 1, act: null, buf: null }); G.zf = .6; fxs('mg_in', P.x, P.y, 50, 160, .5, { pop: 1, hold: .3 }); sfx('heal'); say('ベースキャンプに戻った'); }
      return;
    }
    else if (k === 'revive') { // 仲間を起こす: 回避でやめる以外は何もできない
      const r = remotes.get(A.id);
      if (!r || r.hp > 0 || Math.hypot(r.x - P.x, r.y - P.y) > 110) { P.act = null; return; }
      if (A.t >= A.need) { P.act = null; net.send({ t: 'revive', id: r.id }); r.hp = 1; say(r.name + ' を起こした!'); sfx('heal'); }
      return;
    }
    else if (k === 'dead' && A.t >= A.dur) {
      if (G.state !== 'play') return;
      if (net) { A.t = A.dur; return; } // マルチ: その場でダウンしたまま、仲間を待つ
      Object.assign(P, { zone: 'camp', x: CAMP_SPAWN.x, y: CAMP_SPAWN.y, hp: P.maxHp, red: 0, st: 100, pz: 0, inv: 2, act: null, buf: null }); say('ベースキャンプから再出発');
    }
    if (P.act === A && A.t >= A.dur) {
      P.act = null; if (MOVES[P.wt].combo.includes(k)) P.comboT = .35;
      if (k === 'ktCt') { act('ktK', { dur: 3 }); return; } // 受け流しを外したら構えに戻る
      const b = P.buf; P.buf = null; if (b === 'roll') huntPress('roll'); else if (b === 'R') wTap('R'); else if (b) { faceInput(); startMove(b); }
    }
    else if (P.act === A && P.buf && ATK(k) && A.t > A.dur * .72) { const b = P.buf; P.buf = null; P.act = null; if (b === 'roll') huntPress('roll'); else if (b === 'R') wTap('R'); else { faceInput(); startMove(b); } }
  }
  const am = !P.act ? aimFrom(P.x, P.y) : null;
  if (am != null) { P.aim = am; if (P.moving) { if (Math.abs(Math.cos(P.a)) > .2) P.face = Math.cos(P.a) > 0 ? 1 : -1; } else if (Math.abs(Math.cos(am)) > .15) P.face = Math.cos(am) > 0 ? 1 : -1; } // 歩き・走りは進む向き、止まっているときはマウスの向き
  else { P.aim = null; if (Math.abs(Math.cos(P.a)) > .2) P.face = Math.cos(P.a) > 0 ? 1 : -1; }
  pushOut(P, 40);
}
const circOut = (e, x, y, r) => { const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy), mm = r + e.r; if (d < mm && d > 0) { e.x = x + dx / d * mm; e.y = y + dy / d * mm; } };
const CAMP_RECTS = [[170, 430, 175, 262]]; // テント(たき火ごと)
function pushOut(e, m) {
  let hit = false;
  if (e === P && P.zone === 'camp') { // キャンプの置物には全部当たり判定(テント・木箱・チェスト・看板・木・茂みなど)
    for (const r of CAMP_RECTS) if (e.x > r[0] - e.r && e.x < r[1] + e.r && e.y > r[2] - e.r && e.y < r[3] + e.r) { const dl = e.x - (r[0] - e.r), dr = r[1] + e.r - e.x, du = e.y - (r[2] - e.r), dd = r[3] + e.r - e.y, mm = Math.min(dl, dr, du, dd); if (mm === dl) e.x = r[0] - e.r; else if (mm === dr) e.x = r[1] + e.r; else if (mm === du) e.y = r[2] - e.r; else e.y = r[3] + e.r; }
    for (const c of campSolids) circOut(e, c.x, c.y, c.r);
    e.x = cl(e.x, m, CW - m); e.y = cl(e.y, 130, CAMP_BOTTOM); return false; }
  if (e === P) for (const o of fieldDeco) if (o.d.solid && !o.gone) circOut(e, o.x, o.y, o.d.solid * o.s); // 茂み・切り株・丸太(モンスターはなぎ倒すので止めない)
  for (const o of rocks) { const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy), mm = o.r * .95 + e.r; if (d < mm && d > 0) { e.x = o.x + dx / d * mm; e.y = o.y + dy / d * mm; hit = true; } }
  e.x = cl(e.x, m, W - m); e.y = cl(e.y, m, H - m); return hit;
}

// ---------- 更新: モンスター(ホストのみ) ----------
function endA() { M.mode = 'idle'; M.atk = null; M.t = M.enr > 0 ? .12 + Math.random() * .3 : .8 + Math.random() * .7; } // 激昂中は次の攻撃までが短い
function choose(d, toP) {
  if (MON.id !== 'golem' && skPick(d)) return;
  if (MON.id === 'dragon') return chooseDragon(d, toP);
  if (MON.id === 'orc') return chooseOrc(d, toP);
  if (MON.id === 'wolf') return chooseWolf(d, toP);
  if (MON.id === 'knight') return chooseKnight(d, toP);
  if (MON.id === 'skel') return chooseSkel(d, toP);
  if (MON.id === 'spider') return chooseSpider(d, toP);
  if (MON.id === 'worm') return chooseWorm(d, toP);
  if (MON.id === 'dknight') return chooseDknight(d, toP);
  if (MON.id === 'bear') return chooseBear(d, toP);
  if (MON.id === 'eagle') return chooseEagle(d, toP);
  if (MON.id === 'iceq') return chooseIceq(d, toP);
  if (MON.id === 'tbeast') return chooseTbeast(d, toP);
  return chooseGolem(d, toP);
}
// ---------- ゴーレム(2.06: 技を2倍、上級は3倍+必殺を2つ追加) ----------
// 上級クエストかどうか(クエスト名の【上級】。questHp と同じ見分け方)
const HARD = () => /【上級】|【超級】/.test(G.quest && G.quest.name || ''); // 超級も上級の技をぜんぶ使う
const EXQ = () => /【超級】/.test(G.quest && G.quest.name || '');
// 重みつきで1つ選ぶ(同じ技を2回続けにくくする)
function pickW(list) { const ls = list.filter(e => e[1] > 0).map(e => [e[0], e[0] === M.lastK ? e[1] * .35 : e[1]]), sum = ls.reduce((a, e) => a + e[1], 0); let x = Math.random() * sum; for (const e of ls) if ((x -= e[1]) < 0) return e[0]; return ls[0] ? ls[0][0] : null; }
function mPick(list) { const k = pickW(list); if (!k || k === 'move') { M.mode = 'move'; M.t = 1.1; return; } M.lastK = k; matk(k); }
function chooseGolem(d, toP) {
  const r = Math.random(), fac = Math.abs(ad(toP, M.a)) < .7, hard = HARD() ? 1 : 0;
  // 必殺技: 怒っていて体力が減ってきたら(45秒に1回まで。体力半分を切った最初は必ず)。上級は4つから
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) {
    M.ultT = G.time; M.ultDone = 1; const u = hard ? ['meteor', 'cata', 'gavalanche', 'gprism'] : ['meteor', 'cata']; matk(u[Math.floor(Math.random() * u.length)]); return;
  }
  if (d < 140 && M.enr > 0 && r < .3) { matk('jab'); return; } // 素早い攻撃(予告なし)
  if (d > 420) mPick([['rush', 3], ['stone', 2.5], ['move', 2], ['gpillar', 2.5], ['groll', 2.5], ['grocket', 2.5 * hard], ['ghop', 2.5 * hard], ['gbeam', 1.5 * hard]]);
  else if (d < 170) mPick([['tail', fac ? 2 : 5], ['bite', 3], ['stone', 1], ['rush', 1], ['gclap', 3], ['gstomp', 2.5], ['gscoop', 2], ['ghammer', 3 * hard], ['glariat', 2.5 * hard], ['gbeam', 1 * hard]]);
  else mPick([['move', 2.5], ['rush', 1.6], ['stone', 1.4], ['bite', 1], ['gstomp', 2], ['gpillar', 1.6], ['groll', 1.6], ['gscoop', 1.4], ['grocket', 2 * hard], ['gbeam', 2 * hard], ['ghop', 1.6 * hard], ['glariat', 1.4 * hard]]);
}
// 見た目だけのエフェクトを仲間の画面にも出す(ホストが出して 'mfx' で配る)
const MFX = {
  echo: d => { G.echoes.push({ x: d.x, y: d.y, r: d.r, t: 0 }); },
  spike: d => { G.spikes.push({ x: d.x, y: d.y, t: 0, l: 1.1, w: d.w || 150 }); impact(d.x, d.y, .9); sfx('break'); }, // 地面から突き出る岩の柱
  crack: d => { const n = 7; for (let i = 0; i <= n; i++) { const u = i / n; fxs('crack', d.x + (d.x2 - d.x) * u, d.y + (d.y2 - d.y) * u, 0, 120, 1.3, { g: 1, add: 0, hold: .55, alpha: .9, rot: Math.random() * TAU }); if (i % 2) fxs('dust2', d.x + (d.x2 - d.x) * u, d.y + (d.y2 - d.y) * u, 20, 120, .7, { add: 0, grow: .5, hold: .2, alpha: .7 }); } },
  scoop: d => { for (let i = 0; i < 12; i++) { const a = d.a + (Math.random() - .5) * 1.0, v = 500 + Math.random() * 380; fxs(i % 3 ? 'r:frag2' : 'r:frag1', d.x, d.y, 60, 30 + Math.random() * 26, .6, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 120, hold: .4 }); } for (let i = 0; i < 4; i++) fxs(i % 2 ? 'dust1' : 'dust2', d.x + Math.cos(d.a) * (90 + i * 80), d.y + Math.sin(d.a) * (90 + i * 80), 30, 150 + i * 30, .8, { add: 0, grow: .5, hold: .25, alpha: .75 }); },
};
function mfx(k, d) { MFX[k](d); if (net && net.isHost) net.broadcast({ t: 'mfx', k, d }); }
// ロケット拳の拳の位置(0 = 腕に付いている、1 = いちばん遠く)。ホストも仲間も攻撃の時刻から同じ計算
const G_ROCKET = { T: .9, L: 880 };
function rocketU(t, w) { const T = G_ROCKET.T * w; return t < T ? 0 : t < T + .3 ? 1 - Math.pow(1 - (t - T) / .3, 2) : t < T + .6 ? 1 : t < T + 1.0 ? 1 - Math.pow((t - T - .6) / .4, 2) : 0; }
// 結晶光線の向き(前を中心に左から右へ払う)と結晶光輪の回り方
const beamA = (t, w) => M.a - 1.0 + 2.0 * cl((t - 1.1 * w) / 1.1, 0, 1);
const prismA = (t, i) => M.a + i * Math.PI / 2 + Math.max(0, t - 1.8) * 1.0;
function golemStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r }), clX = x => cl(x, 90, W - 90), clY = y => cl(y, 90, H - 90);
  if (k === 'gclap') { // 挟み潰し: 両腕を高く広げ、目の前で叩き合わせる
    const T = .75 * w;
    if (t < T * .7) turn(toP, 3 * f);
    else if (t >= T && !A.done) { A.done = 1; const p = front(150); strike('hit', p.x, p.y, 80 * AR, 0, { dm: 34, kb: 400 }); FX.shake = 10; sfx('heavy'); fxs('debris', p.x, p.y, 90, 170, .45, { add: 0, grow: .8, hold: .3 }); FX.rings.push({ x: p.x, y: p.y, t: 0, R: 140, l: .35, c: '#e8d8b0', w: 6 }); }
    if (t > T + .75) endA(); return true;
  }
  if (k === 'gstomp') { // 地割れ踏み: 片足を高く上げて踏み鳴らすと、前へ3本の地割れが走る
    const T = .9 * w;
    if (t < T * .6) turn(toP, 2.4 * f);
    if (t >= T && !A.st) { A.st = 1; impact(M.x + Math.cos(M.a) * 30, M.y + Math.sin(M.a) * 30, 1.2); FX.shake = 12; sfx('crash'); }
    if (t >= T + .3 && !A.done) { A.done = 1; for (const o of [-.45, 0, .45]) { const a = M.a + o, x1 = M.x + Math.cos(a) * 60, y1 = M.y + Math.sin(a) * 60, x2 = M.x + Math.cos(a) * 580, y2 = M.y + Math.sin(a) * 580; strike('seg', x1, y1, 40 * AR, 0, { x2, y2, flat: 1, dm: 30, kb: 360 }); mfx('crack', { x: x1, y: y1, x2, y2 }); } FX.shake = 10; sfx('break'); }
    if (t > T + 1.0) endA(); return true;
  }
  if (k === 'gpillar') { // 岩柱: 両拳を地面に突き立て、相手の足元から岩の柱を3回突き上げる
    const T = .7 * w;
    if (t < T) turn(toP, 2.5 * f);
    else { const i = Math.min(2, Math.floor((t - T) / .7)); // 印をつけて .6秒後に突き上がる(次の印は .7秒ごと)
      if (A.i !== i) { A.i = i; A.lx = clX(tx); A.ly = clY(ty); A.hit = 0; if (!i) { impact(front(70).x, front(70).y, 1); FX.shake = 8; sfx('heavy'); } }
      if (!A.hit && t >= T + i * .7 + .6) { A.hit = 1; strike('hit', A.lx, A.ly, 75 * AR, 0, { dm: 32, kb: 440 }); mfx('spike', { x: A.lx, y: A.ly, w: 170 }); FX.shake = 9; }
      if (t > T + 2 * .7 + .6 + .5) endA(); }
    return true;
  }
  if (k === 'groll') { // 岩転がり: 体を丸めて岩の玉になり、追いかけながら転がる(壁ではね返る)
    const T = .8 * w, R = 1.7;
    if (t < T) turn(toP, 3 * f);
    else if (t < T + R) { turn(toP, 1.1); fwd(540 * (M.limp ? .8 : 1));
      if (M.x < 110 || M.x > W - 110) { M.a = Math.PI - M.a; M.x = cl(M.x, 111, W - 111); FX.shake = 8; sfx('crash'); }
      if (M.y < 110 || M.y > H - 110) { M.a = -M.a; M.y = cl(M.y, 111, H - 111); FX.shake = 8; sfx('crash'); }
      const hr = rocks.find(o => Math.hypot(o.x - M.x, o.y - M.y) < o.r + M.r * .8); if (hr) { breakRock(hr.id); if (net && net.isHost) net.broadcast({ t: 'rockbreak', id: hr.id }); } // 岩場はひいて砕く
      if (t - (A.lh || 0) > .1) { A.lh = t; strike('hit', M.x, M.y, 70 * AR, 0, { dm: 34, kb: 480 }); if (Math.random() < .3) fxs('dust2', M.x - Math.cos(M.a) * 60, M.y - Math.sin(M.a) * 60, 6, 80, .45, { add: 0, grow: .4, hold: .15, alpha: .45 }); } }
    else if (t < T + R + .3) fwd(200 * (T + R + .3 - t)); else if (t > T + R + .75) endA();
    return true;
  }
  if (k === 'gscoop') { // 土砂浴びせ: 地面に腕を突っ込み、前へ土砂と石をすくい上げて浴びせる
    const T = .85 * w;
    if (t < T * .7) turn(toP, 2.6 * f);
    if (t >= T + .05 && !A.done) { A.done = 1; strike('cone', M.x, M.y, 240 * AR, M.a, { arc: .5, dm: 28, kb: 320 }); mfx('scoop', { x: M.x + Math.cos(M.a) * 70, y: M.y + Math.sin(M.a) * 70, a: M.a }); FX.shake = 8; sfx('bigswing'); sfx('stone'); }
    if (t > T + .85) endA(); return true;
  }
  // ---- ここから上級だけの技 ----
  if (k === 'grocket') { // ロケット拳: 拳を引き絞り、前腕ごと撃ち出して、まっすぐ戻ってくる
    const T = G_ROCKET.T * w, sx = r => M.x + Math.cos(M.a) * r, sy = r => M.y + Math.sin(M.a) * r;
    if (t < T * .75) turn(toP, 2.8 * f);
    if (t >= T && !A.fire) { A.fire = 1; sfx('bigswing'); sfx('cast'); FX.shake = 8; }
    if (t >= T + .15 && !A.done) { A.done = 1; strike('seg', sx(60), sy(60), 50 * AR, 0, { x2: sx(60 + G_ROCKET.L), y2: sy(60 + G_ROCKET.L), flat: 1, dm: 38, kb: 480 }); }
    if (t >= T + .3 && !A.far) { A.far = 1; const p = front(60 + G_ROCKET.L); impact(p.x, p.y, .7); }
    if (t >= T + .8 && !A.back) { A.back = 1; strike('seg', sx(60), sy(60), 50 * AR, 0, { x2: sx(60 + G_ROCKET.L), y2: sy(60 + G_ROCKET.L), flat: 1, dm: 30, kb: 360 }); sfx('swing'); }
    if (t >= T + 1.0 && !A.cat) { A.cat = 1; sfx('heavy'); }
    if (t > T + 1.45) endA(); return true;
  }
  if (k === 'ghammer') { // 三連鉄槌: 左右の拳を交互に振り下ろしながら、3回前へ踏み込む
    const T = .7 * w, g = .5, i = t < T ? 0 : Math.min(2, Math.floor((t - T + .05) / g));
    const hitAt = T + i * g;
    if (t < hitAt - .18) turn(toP, 2.6 * f);
    if (t >= hitAt - .12 && t < hitAt) fwd(560);
    if ((A.n || 0) <= i && t >= hitAt) { A.n = i + 1; const p = front(150); strike('hit', p.x, p.y, 80 * AR, 0, { dm: 30, kb: 380 }); impact(p.x, p.y, 1.1 + i * .2); FX.shake = 9 + i * 3; sfx('heavy'); sfx('crash'); }
    if (t > T + 2 * g + .75) endA(); return true;
  }
  if (k === 'gbeam') { // 結晶光線: 前かがみになって背中の結晶を光らせ、光線で前を左から右へ払う
    const T = 1.1 * w;
    if (t < T * .6) turn(toP, 2.4 * f);
    if (t < T && Math.random() < .6) { const a = Math.random() * TAU; FX.p.push({ x: M.x + Math.cos(a) * 120, y: M.y + Math.sin(a) * 60, z: 150, vx: -Math.cos(a) * 150, vy: -Math.sin(a) * 80, vz: 0, t: 0, l: .5, c: '#e0a8ff' }); }
    if (t >= T && t < T + 1.1) { if (!A.snd) { A.snd = 1; sfx('thunder'); sfx('cast'); } if (t - (A.lh || 0) > .06) { A.lh = t; const a = beamA(t, w); strike('cone', M.x, M.y, 820, a, { arc: .08, dm: 30, kb: 380 }); crystalHit(60, M.x + Math.cos(a) * 500, M.y + Math.sin(a) * 500); } }
    if (t > T + 1.1 + .6) endA(); return true;
  }
  if (k === 'ghop') { // 跳ね回り: 丸い体で3回跳ねて追いかけ、着地ごとに地面を揺らす
    const T = .5 * w, g = .62;
    if (t < T) { turn(toP, 3 * f); return true; }
    const i = Math.min(2, Math.floor((t - T) / g)), u = cl((t - T - i * g) / g, 0, 1);
    if (A.i !== i) { A.i = i; A.ox = M.x; A.oy = M.y; const dd = Math.hypot(tx - M.x, ty - M.y), s = Math.min(1, 400 / Math.max(1, dd)); A.lx = clX(M.x + (tx - M.x) * s); A.ly = clY(M.y + (ty - M.y) * s); A.hit = 0; M.a = Math.atan2(A.ly - M.y, A.lx - M.x); sfx('swing'); }
    const e = u < .82 ? u / .82 : 1; M.x = A.ox + (A.lx - A.ox) * e; M.y = A.oy + (A.ly - A.oy) * e; M.jz = u < .82 ? Math.sin(Math.PI * u / .82) * 200 : 0; M.air = M.jz > 120 ? 1 : 0;
    if (!A.hit && u >= .82) { A.hit = 1; M.jz = 0; M.air = 0; strike('hit', A.lx, A.ly, 90 * AR, 0, { dm: 32, kb: 440 }); impact(A.lx, A.ly, 1.3); FX.shake = 12; sfx('crash'); }
    if (t > T + 3 * g + .55) { M.jz = 0; M.air = 0; endA(); } return true;
  }
  if (k === 'glariat') { // 大車輪: 両腕を広げたまま回り続け、追いかけてくる(最後は目を回してふらつく)
    const T = .8 * w, S = 2.4, R = MD().tailR[M.broken.arm ? 1 : 0] * AR * .75;
    if (t < T) turn(toP, 3 * f);
    else if (t < T + S) { const ta = Math.atan2(ty - M.y, tx - M.x); A.mv = (A.mv ?? M.a) + cl(ad(ta, A.mv ?? M.a), -1.4 * dt, 1.4 * dt); M.x += Math.cos(A.mv) * 165 * dt; M.y += Math.sin(A.mv) * 165 * dt; M.legT += dt * 4; M.moving = true;
      if ((A.n || 0) <= Math.floor((t - T) / .3)) { A.n = Math.floor((t - T) / .3) + 1; strike('hit', M.x, M.y, R, 0, { dm: 26, kb: 400 }); sfx('swing'); if (A.n % 2) fxs('dust1', M.x, M.y, 10, R * 1.4, .5, { add: 0, grow: .4, hold: .2, alpha: .55 }); } }
    else if (t > T + S + .9) endA();
    return true;
  }
  // ---- 上級の必殺技 ----
  if (k === 'gavalanche') { // 大崩落: 胸を叩いて吠え、地面を殴ると、周りの崖から岩が輪になって崩れ落ちてくる(輪ごとにすき間がある)
    if (t >= 1.8 && !A.done) { A.done = 1; strike('hit', M.x, M.y, 150 * AR, 0, { dm: 40, kb: 460 }); impact(M.x, M.y, 2.2); FX.shake = 18; FX.rings.push({ x: M.x, y: M.y, t: 0 }); sfx('explode');
      const list = []; for (let i = 0; i < 4; i++) { const R = 260 + i * 230, n = 10 + i * 4, gap = Math.random() * TAU;
        for (let j = 0; j < n; j++) { const a = gap + (j + .5) / n * TAU; if (j < 2) continue; /* 2つ分のすき間が逃げ道 */ const x = clX(M.x + Math.cos(a) * R), y = clY(M.y + Math.sin(a) * R); list.push({ x, y, sx: x, sy: y - 1, d: .3 + i * .7 + (j % 2) * .08 }); } }
      const m = { list, sx: M.x, sy: M.y }; addStones(m); if (net && net.isHost) net.broadcast({ t: 'stones', ...m }); }
    if (t > 1.8 + 3 * .7 + 1.9) endA(); return true;
  }
  if (k === 'gprism') { // 結晶光輪: 両拳を地面について結晶に力をため、4本の光線を出したまま、ゆっくり一回りさせる
    if (t < 1.8) { if (Math.random() < .8) { const a = Math.random() * TAU; FX.p.push({ x: M.x + Math.cos(a) * 200, y: M.y + Math.sin(a) * 110, z: 150, vx: -Math.cos(a) * 260, vy: -Math.sin(a) * 140, vz: 0, t: 0, l: .6, c: '#e0a8ff' }); } }
    else if (t < 5.0) { if (!A.snd) { A.snd = 1; sfx('thunder'); sfx('explode'); FX.shake = 14; FX.flash = .25; }
      if (t - (A.lh || 0) > .07) { A.lh = t; for (let i = 0; i < 4; i++) { const a = prismA(t, i); strike('cone', M.x, M.y, 900, a, { arc: .07, dm: 34, kb: 420 }); } } }
    else if (!A.done) { A.done = 1; strike('hit', M.x, M.y, 170 * AR, 0, { dm: 40, kb: 460 }); fxs('explode', M.x, M.y, 60, 420, .7, { pop: 1, add: 0, hold: .4 }); FX.shake = 18; sfx('explode'); }
    if (t > 5.8) endA(); return true;
  }
  return false;
}
// ---------- 追加の技のしくみ(2.08〜): 技を「データ」で書く ----------
// 1つの技 = SK[key] = { mon, hard(上級だけ), ult(上級の必殺), name, r:[近, 遠](選ぶ距離), T(ため秒、激昂で×.72), tr(ためる間の向き直しの速さ),
//   end(終わる秒。T からの秒), step(A, t, H)(動き。H = { w, f, dt, d, toP, tx, ty, turn, fwd, front }),
//   hits(A, w) → [{ at(技の始めからの秒), k:'hit'|'seg'|'cone'|'ring', x, y, r, x2, y2, a, R, arc, dm, kb, lead(予告の秒), fx, c, sn }] }
// 予告(赤い範囲)と当たりは同じ hits から作るので、形も大きさも必ず同じになる(当たりは赤い範囲からはみ出さない)。
// hits はホストと仲間の両方で、M の位置・向き・A.lx/ly と時刻だけから計算する(仲間の画面にも同じ予告が出る)。
export const SK = {};
const FH = H; // 狩り場の高さ(技の step では H が別の物なので)
function skDef(mon, list) { for (const [k, s] of Object.entries(list)) { SK[k] = { mon, ...s }; if (s.ult) { ULT_NAME[k] = 1; if (MDEF[mon]) (MDEF[mon].ult = MDEF[mon].ult || {})[k] = s.name; } } }
const skw = () => M.enr > 0 ? .72 : 1;
const skFront = (r, side = 0, a = M.a) => ({ x: M.x + Math.cos(a) * r - Math.sin(a) * side, y: M.y + Math.sin(a) * r + Math.cos(a) * side });
const skCl = (x, y) => ({ x: cl(x, 70, W - 70), y: cl(y, 70, H - 70) });
function skHits(A) { const s = SK[A.k]; if (!s.hits) return []; if (!A._hc || A._hc.t !== A.t) A._hc = { t: A.t, v: s.hits(A, skw()) }; return A._hc.v; }
// 上級の必殺: 今までの必殺を選ぶとき、上級ならこちらも同じくらいの割合で選ぶ
function skUlt(k) { if (!ULT_NAME[k] || SK[k] || !HARD()) return k; const u = Object.keys(SK).filter(q => SK[q].mon === MON.id && SK[q].ult); return u.length && Math.random() < u.length / (u.length + 2) ? u[Math.floor(Math.random() * u.length)] : k; }
// 新しい技をえらぶ(今までの技と合わせて、通常は約半分・上級は約3分の2が新しい技)
function skPick(d) {
  if (M.enr > 0 && M.hp < M.max * .5 && !M.ultDone) return false; // 体力半分を切った最初の必殺はいつもの選び方で
  const hard = HARD(), all = Object.keys(SK).filter(k => SK[k].mon === MON.id && !SK[k].ult && (hard || !SK[k].hard)); if (!all.length) return false;
  if (Math.random() > all.length / (all.length + (MDEF[MON.id].nOld || 7))) return false;
  const ok = all.filter(k => { const r = SK[k].r || [0, 9999]; return d >= r[0] && d <= r[1] && k !== M.lastK; }); if (!ok.length) return false;
  const k = ok[Math.floor(Math.random() * ok.length)]; M.lastK = k; matk(k); return true;
}
function skStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const s = SK[A.k], t = A.t, T = (s.T || .8) * w;
  if (t < T * .8 && s.tr !== 0) turn(toP, (s.tr || 2.5) * f);
  if (s.step) s.step(A, t, { w, f, dt, d, toP, tx, ty, turn, fwd, T });
  const hs = skHits(A); A.fired = A.fired || [];
  hs.forEach((h, i) => { if (A.fired[i] || t < h.at) return; A.fired[i] = 1;
    strike(h.as || h.k, h.x, h.y, h.k === 'cone' ? h.R : h.r, h.a || 0, { dm: h.dm || 30, kb: h.kb ?? 380, x2: h.x2, y2: h.y2, flat: 1, arc: h.arc, pz: h.pz }); // as: 円の形のまま別の当たり(web 糸・gas 霧・freeze 凍結)
    if (h.k === 'ring') { /* ring の当たりは checkStrike0 の 'ring'(帯の太さ ±70) */ }
    if (h.fx) mfx('skfx', { n: h.fx, x: h.x, y: h.y, x2: h.x2, y2: h.y2, a: h.a || M.a, r: h.k === 'cone' ? h.R : h.r, c: h.c });
    FX.shake = Math.max(FX.shake || 0, h.sh ?? 8); if (h.sn !== null) sfx(h.sn || 'heavy'); });
  if (t > T + (typeof s.end === 'function' ? s.end(w) : s.end ?? 1)) { M.jz = 0; M.air = 0; A.fade = 0; endA(); }
  return true;
}
// 赤い予告(drawTelegraph から)。まだ当たっていない物を、当たる lead 秒前から出す
function skTele(A, tele, ovl, segPath, sect) {
  const t = A.t; for (const h of skHits(A)) { if (t >= h.at) continue; const L = h.lead ?? Math.min(h.at, .9), p = 1 - (h.at - t) / L; if (p <= 0) continue;
    ctx.save();
    if (h.k === 'hit') tele(ovl(h.x, h.y, h.r), p, h.al);
    else if (h.k === 'seg') tele(segPath(h.x, h.y, h.x2, h.y2, h.r), p, h.al);
    else if (h.k === 'cone') { ctx.translate(h.x, h.y * YS); ctx.scale(1, YS); ctx.rotate(h.a); tele(sect(0, h.R, -h.arc, h.arc), p, h.al); }
    else if (h.k === 'ring') { const r = h.r; tele(q => { ctx.ellipse(h.x, h.y * YS, (r + 70) * q, (r + 70) * q * YS, 0, 0, TAU); if (q === 1) { const ri = Math.max(1, r - 70); ctx.moveTo(h.x + ri, h.y * YS); ctx.ellipse(h.x, h.y * YS, ri, ri * YS, 0, 0, TAU, true); } }, p, h.al ?? .3); }
    ctx.restore(); }
}
// 当たったときのエフェクト(仲間にも 'mfx' で出す)。c は色
const SKFX = {
  boom: d => { fxs('explode', d.x, d.y, 30, (d.r || 120) * 1.6, .6, { pop: 1, add: 0, hold: .35 }); impact(d.x, d.y, (d.r || 120) / 110); },
  fire: d => { fxs('pillar', d.x, d.y, 0, (d.r || 100) * 1.1, .7, { hold: .4, tint: d.c }); fxs('explode', d.x, d.y, 20, (d.r || 100) * 1.3, .5, { pop: 1, add: 0, tint: d.c }); },
  slash: d => { fxs('gs_sweep', d.x, d.y, 70, (d.r || 200) * 1.2, .35, { pop: 1, hold: .3, rot: Math.atan2(Math.sin(d.a) * YS, Math.cos(d.a)), tint: d.c }); },
  burst: d => { fxs('db_burst', d.x, d.y, 40, (d.r || 100) * 1.5, .4, { pop: 1, hold: .3, tint: d.c }); },
  dust: d => { fxs('dust2', d.x, d.y, 10, (d.r || 120) * 1.5, .7, { add: 0, grow: .5, hold: .25, alpha: .75, tint: d.c }); impact(d.x, d.y, (d.r || 120) / 130); },
  crack: d => { fxs('crack', d.x, d.y, 0, (d.r || 120) * 2, 1.2, { g: 1, add: 0, hold: .5, tint: d.c }); impact(d.x, d.y, (d.r || 120) / 120); },
  ice: d => { fxs('ice', d.x, d.y, 20, (d.r || 100) * 1.3, 1.2, { pop: 1, hold: .6, add: 0 }); fxs('mg_frost', d.x, d.y, 40, (d.r || 100) * 1.4, .5, { alpha: .7, grow: .5 }); },
  bolt: d => { skyBolt(d.x, d.y); fxs('bw_spark', d.x, d.y, 30, (d.r || 100) * 1.4, .35, { pop: 1, hold: .2, tint: d.c || '#ffe45a' }); },
  line: d => { const n = Math.max(2, Math.round(Math.hypot(d.x2 - d.x, d.y2 - d.y) / 110)); for (let i = 0; i <= n; i++) { const u = i / n, x = d.x + (d.x2 - d.x) * u, y = d.y + (d.y2 - d.y) * u; fxs(d.c === 'ice' ? 'ice' : 'db_burst', x, y, 30, (d.r || 60) * 1.8, .45, { pop: 1, hold: .25, tint: d.c === 'ice' ? undefined : d.c, add: d.c === 'ice' ? 0 : 1 }); } },
  ring: d => { FX.rings.push({ x: d.x, y: d.y, t: 0, R: d.r, l: .45, c: d.c || '#ffb070', w: 16 }); },
  cone: d => { for (let i = 0; i < 7; i++) { const a = d.a + (i / 6 - .5) * 1.4 * (d.arc || .6), q = (d.r || 300) * (.35 + .55 * Math.random()); fxs('db_burst', d.x + Math.cos(a) * q, d.y + Math.sin(a) * q, 40, 110, .4, { pop: 1, hold: .25, tint: d.c }); } },
};
MFX.skfx = d => { const f = SKFX[d.n]; if (f) f(d); };
function skStones(list, sx, sy, o = {}) { const msg = { list, sx, sy, ...o }; addStones(msg); if (net && net.isHost) net.broadcast({ t: 'stones', ...msg }); }
// ===== 紅蓮竜の追加の技(2.08) =====
const FIRE = '#ff8a3a';
skDef('dragon', {
  // --- 通常から出る ---
  dtspin: { r: [0, 280], T: .7, end: .8, hits: (A, w) => [{ at: .7 * w + .15, k: 'hit', x: M.x, y: M.y, r: 230 * AR, dm: 30, kb: 440, fx: 'ring', c: '#ffb070', sn: 'bigswing' }] }, // 尾の大回転: 体ごと一回転してまわりを尾で払う
  dglide: { r: [250, 900], T: .8, end: .9, // 低空突進: 翼を広げて地面すれすれを一直線に飛ぶ
    step: (A, t, H) => { const L = 770; if (t < H.T) { A.lx = M.x + Math.cos(M.a) * L; A.ly = M.y + Math.sin(M.a) * L; }
      else if (t < H.T + .7) { H.fwd(1100); M.jz = 50; } else M.jz = Math.max(0, M.jz - H.dt * 300); },
    hits: (A, w) => { if (A.lx == null) return []; const L = 770, c = Math.cos(M.a), s = Math.sin(M.a), sx = A.lx - c * L, sy = A.ly - s * L, T = .8 * w;
      return [0, 1, 2, 3].map(i => ({ at: T + (i + .5) / 4 * .7, lead: T + (i + .5) / 4 * .7, k: 'seg', x: sx + c * L * i / 4, y: sy + s * L * i / 4, x2: sx + c * L * (i + 1) / 4, y2: sy + s * L * (i + 1) / 4, r: 85 * AR, dm: 30, kb: 460, sh: 6, sn: 'swing' })); } },
  dlava: { r: [200, 900], T: .7, end: .8, step: (A, t, H) => { if (t >= H.T && !A.sp) { A.sp = 1; const dd = Math.min(620, Math.max(300, H.d)), mo = skFront(120);
      skStones([-.5, -.25, 0, .25, .5].map((o, i) => ({ ...skCl(M.x + Math.cos(M.a + o) * dd, M.y + Math.sin(M.a + o) * dd), d: i * .06 })), mo.x, mo.y, { fire: 1, low: 1 }); sfx('fire'); } } }, // 溶岩吐き: 扇の形に溶岩の玉を5つ
  dhorn: { r: [0, 330], T: .6, end: .75, step: (A, t, H) => { if (t >= H.T && t < H.T + .12) H.fwd(900); }, // 角突き上げ: 頭を低く突っ込み、角で上へはね上げる
    hits: (A, w) => [{ at: .6 * w + .1, k: 'hit', ...skFront(200), r: 95 * AR, dm: 34, kb: 580, fx: 'burst', c: FIRE }] },
  dfwall: { r: [150, 600], T: .9, end: .9, hits: (A, w) => { const c = skFront(300), px = -Math.sin(M.a) * 380, py = Math.cos(M.a) * 380; // 炎の壁: 前の地面に炎の線を吐き、横一列に燃え上がらせる
    return [{ at: .9 * w + .25, lead: .9 * w + .25, k: 'seg', x: c.x - px, y: c.y - py, x2: c.x + px, y2: c.y + py, r: 55 * AR, dm: 32, kb: 400, fx: 'line', c: FIRE, sn: 'fire' }]; } },
  dclaw2: { r: [0, 300], T: .55, end: 1.0, hits: (A, w) => [0, .4].map(o => ({ at: .55 * w + o, lead: o ? .4 : .55 * w, k: 'cone', x: M.x, y: M.y, a: M.a, R: 220 * AR, arc: .8, dm: 28, kb: 360, fx: 'slash', c: FIRE, sn: 'bigswing' })) }, // 爪の二連: 左右の前脚で2回引き裂く
  dtslam: { r: [0, 420], T: .75, tr: 1.5, end: .9, hits: (A, w) => [{ at: .75 * w + .1, k: 'hit', ...skFront(-260), r: 115 * AR, dm: 34, kb: 420, fx: 'crack', c: FIRE, sn: 'crash', sh: 12 }] }, // 尾の叩きつけ: しっぽを背中の上へ振り上げ、後ろへ叩きつける
  // --- 上級だけ ---
  dmeteor: { hard: 1, r: [250, 1200], T: 1.0, end: 1.6, step: (A, t, H) => { M.jz = t < H.T ? 120 * t / H.T : Math.max(0, 120 - (t - H.T) * 200); if (t < H.T) { A.lx = cl(H.tx, 200, W - 200); A.ly = cl(H.ty, 200, FH - 200); }
      if (t >= H.T && !A.sp) { A.sp = 1; const list = [{ x: A.lx, y: A.ly, d: 0 }]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; list.push({ ...skCl(A.lx + Math.cos(a) * 210, A.ly + Math.sin(a) * 210), d: .12 + i * .1 }); } skStones(list, M.x, M.y - 1, { fire: 1 }); sfx('fire'); } } }, // 火球の雨: 舞い上がって、相手のまわりに火球を7つ降らせる
  dsweepb: { hard: 1, r: [0, 700], T: 1.0, end: 1.5, hits: (A, w) => Array.from({ length: 12 }, (_, i) => ({ at: 1.0 * w + i * .1, lead: .5, k: 'cone', x: M.x, y: M.y, a: M.a - 1.1 + i * 2.2 / 11, R: 640, arc: .15, dm: 16, kb: 260, fx: 'cone', c: FIRE, sh: 3, sn: i % 3 ? 'swing' : 'fire' })) }, // 薙ぎ払いの息: 首を振って、前を右から左へ炎で払う
  dchain: { hard: 1, r: [200, 1000], T: .8, end: 1.3, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 80, W - 80); A.ly = cl(H.ty, 80, FH - 120); } }, // 火柱の連鎖: 地面を伝って、相手の方へ火柱が7本つぎつぎ立つ
    hits: (A, w) => { if (A.lx == null) return []; const dd = cl(Math.hypot(A.lx - M.x, A.ly - M.y), 350, 950), a = Math.atan2(A.ly - M.y, A.lx - M.x);
      return Array.from({ length: 7 }, (_, i) => ({ at: .8 * w + .2 + i * .12, lead: .6 + i * .12, k: 'hit', ...skFront(130 + i * (dd - 30) / 6, 0, a), r: 80 * AR, dm: 30, kb: 420, fx: 'fire', c: FIRE, sh: 6, sn: 'fire' })); } },
  ddive: { hard: 1, r: [150, 1100], T: 1.4, tr: 4, end: 1.3, step: (A, t, H) => { // 急降下: 高く舞い上がって狙いを定め、真上から爪で襲いかかる
      if (t < H.T) { M.jz = 320 * Math.min(1, t / (H.T * .6)); M.air = M.jz > 150 ? 1 : 0; if (t < H.T * .55) { A.lx = cl(H.tx, 120, W - 120); A.ly = cl(H.ty, 120, FH - 120); A.sx = M.x; A.sy = M.y; } }
      else if (t < H.T + .3) { const u = (t - H.T) / .3; if (A.sx == null) { A.sx = M.x; A.sy = M.y; } M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = 320 * (1 - u); M.air = 0; } else M.jz = 0; },
    hits: (A, w) => A.lx == null ? [] : [{ at: 1.4 * w + .3, lead: .75, k: 'hit', x: A.lx, y: A.ly, r: 140 * AR, dm: 40, kb: 520, fx: 'boom', sn: 'crash', sh: 16 }, { at: 1.4 * w + .75, lead: .45, k: 'ring', x: A.lx, y: A.ly, r: 330, dm: 26, kb: 380, fx: 'ring', c: FIRE, sn: 'fire' }] },
  dxblade: { hard: 1, r: [150, 800], T: .8, end: .9, hits: (A, w) => [-.28, .28].map((o, i) => { const a = M.a + o, p = skFront(80, 0, a), q = skFront(900, 0, a); return { at: .8 * w + .15 + i * .15, lead: .8 * w + .15, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 45 * AR, dm: 32, kb: 420, fx: 'line', c: FIRE, sn: 'bigswing' }; }) }, // 翼の刃: 両翼を振り下ろし、炎の刃を2本交差させて飛ばす
  dflip: { hard: 1, r: [0, 360], T: .6, end: .9, step: (A, t, H) => { if (t >= H.T && t < H.T + .32) H.fwd(-500); M.jz = t >= H.T && t < H.T + .45 ? Math.sin((t - H.T) / .45 * Math.PI) * 110 : 0; }, // 宙返り尾撃: 後ろへ宙返りしながら、しっぽを頭の上から前へ叩きつける
    hits: (A, w) => [{ at: .6 * w + .25, k: 'hit', ...skFront(230), r: 120 * AR, dm: 36, kb: 500, fx: 'crack', c: FIRE, sn: 'crash', sh: 12 }] },
  dgeyser: { hard: 1, r: [100, 900], T: 1.0, end: 1.9, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 120); } }, // 溶岩噴出: 前脚で地面を叩き割ると、相手のまわりから溶岩が9回噴き出す(渦の形に外へ)
    hits: (A, w) => A.lx == null ? [] : Array.from({ length: 9 }, (_, i) => ({ at: 1.0 * w + .3 + i * .15, lead: .7, k: 'hit', ...skCl(A.lx + Math.cos(i * 2.4) * (i ? 60 + 34 * i : 0), A.ly + Math.sin(i * 2.4) * (i ? 60 + 34 * i : 0)), r: 75 * AR, dm: 30, kb: 420, fx: 'fire', c: FIRE, sh: 6, sn: 'fire' })) },
  // --- 上級だけの必殺 ---
  dcage: { hard: 1, ult: 1, name: '必殺 紅蓮の檻', T: .5, tr: 1, end: 5.3, step: (A, t, H) => { if (t < .5) { A.lx = cl(H.tx, 300, W - 300); A.ly = cl(H.ty, 300, FH - 120); } }, // 紅蓮の檻: 相手を炎の輪で囲み、輪の中を半分ずつ焼き払う(反対側へ逃げる)
    hits: (A, w) => { if (A.lx == null) return []; const R = 430, b = Math.atan2(A.ly - M.y, A.lx - M.x), out = [];
      for (let i = 0; i < 6; i++) out.push({ at: 1.3 + i * .6, lead: i ? .6 : 1.0, k: 'ring', x: A.lx, y: A.ly, r: R, dm: 22, kb: 300, al: .25, fx: 'ring', c: FIRE, sn: 'fire', sh: 4 });
      for (let i = 0; i < 3; i++) out.push({ at: 2.4 + i * 1.0, lead: .9, k: 'cone', x: A.lx, y: A.ly, a: b + (i % 2 ? Math.PI : 0) + Math.PI / 2, R: R - 70, arc: Math.PI / 2, dm: 42, kb: 420, fx: 'cone', c: FIRE, sn: 'explode', sh: 14 });
      return out; } },
  dsun: { hard: 1, ult: 1, name: '必殺 紅蓮の太陽', T: .3, tr: 0, end: 4.6, step: (A, t) => { M.jz = t < 3 ? 160 * Math.min(1, t / 1) : Math.max(0, 160 - (t - 3) * 600); M.air = 0; }, // 紅蓮の太陽: 舞い上がって頭上に太陽をつくり、足元へ落として大爆発。熱の波が2回広がる
    hits: () => [{ at: 3.0, lead: 3.0, k: 'hit', x: M.x, y: M.y, r: 300 * AR, dm: 55, kb: 600, fx: 'boom', sn: 'explode', sh: 22 }, { at: 3.5, lead: .5, k: 'ring', x: M.x, y: M.y, r: 700, dm: 30, kb: 400, fx: 'ring', c: FIRE }, { at: 4.0, lead: .5, k: 'ring', x: M.x, y: M.y, r: 950, dm: 30, kb: 400, fx: 'ring', c: FIRE }],
    draw: (A, now) => { const t = A.t; if (t > 3.05) return; const R = 30 + 110 * Math.min(1, t / 2.6), x = M.x, y = M.y * YS - 230 - (M.jz || 0) + (t > 2.85 ? (t - 2.85) / .2 * 230 : 0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 2, x, y, R * 1.6); g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(.35, 'rgba(255,170,60,.9)'); g.addColorStop(.7, 'rgba(255,80,20,.45)'); g.addColorStop(1, 'rgba(255,40,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.6, 0, TAU); ctx.fill(); ctx.restore(); } },
});
MDEF.dragon.nOld = 7;
// ===== オーク族長の追加の技(2.09) =====
const ORC = '#d8b070';
skDef('orc', {
  ostomp2: { r: [0, 300], T: .8, end: 1.0, hits: (A, w) => [0, .5].map(o => ({ at: .8 * w + o, lead: o ? .45 : .8 * w, k: 'hit', x: M.x, y: M.y, r: 160 * AR, dm: 26, kb: 360, fx: 'dust', c: ORC, sn: 'crash', sh: 10 })) }, // 地団駄: 片足ずつ2回、地面を踏み鳴らす
  obone: { r: [150, 700], T: .75, end: .7, hits: (A, w) => [{ at: .75 * w + .05, k: 'cone', x: M.x, y: M.y, a: M.a, R: 300 * AR, arc: .35, dm: 28, kb: 340, fx: 'cone', c: '#f0e6c8', sn: 'stone' }] }, // 骨つぶて: 首飾りの骨を引きちぎって、前へばらまく
  oupper: { r: [0, 320], T: .9, end: .9, step: (A, t, H) => { if (t >= H.T - .05 && t < H.T + .08) H.fwd(700); }, // 振り上げ: 棍棒を地面すれすれから上へ一気にかち上げる
    hits: (A, w) => [{ at: .9 * w + .06, k: 'hit', ...skFront(170), r: 100 * AR, dm: 34, kb: 620, fx: 'slash', c: ORC, sn: 'bigswing', sh: 10 }] },
  ospinslam: { r: [0, 340], T: .85, end: 1.0, hits: (A, w) => [{ at: .85 * w, k: 'hit', x: M.x, y: M.y, r: 170 * AR, dm: 26, kb: 380, fx: 'ring', c: ORC, sn: 'bigswing' }, { at: .85 * w + .45, lead: .45, k: 'hit', ...skFront(180), r: 110 * AR, dm: 34, kb: 460, fx: 'crack', c: ORC, sn: 'crash', sh: 14 }] }, // 回転振り下ろし: 一回転して払い、その勢いで前へ叩きつける
  owar: { r: [0, 600], T: 1.0, tr: 1, end: 1.0, hits: (A, w) => [{ at: 1.0 * w + .3, lead: 1.0 * w + .3, k: 'ring', x: M.x, y: M.y, r: 300, dm: 26, kb: 380, fx: 'ring', c: ORC, sn: 'crash' }, { at: 1.0 * w + .65, lead: .6, k: 'ring', x: M.x, y: M.y, r: 520, dm: 26, kb: 380, fx: 'ring', c: ORC, sn: 'crash' }] }, // 戦太鼓: 胸を拳で叩いて、衝撃の輪を2つ広げる
  // --- 上級だけ ---
  orampage: { hard: 1, r: [0, 400], T: .6, end: 2.1, step: (A, t, H) => { const u = t - H.T; if (u > 0 && u < 1.75) { const ph = u % .35; if (ph < .08) H.fwd(700); else if (ph > .2) H.turn(H.toP, 2); } }, // 暴れ打ち: 踏み込みながら5回、めちゃくちゃに叩きつける
    hits: (A, w) => Array.from({ length: 5 }, (_, i) => ({ at: .6 * w + .08 + i * .35, lead: i ? .3 : .6 * w + .08, k: 'hit', ...skFront(150), r: 90 * AR, dm: 24, kb: 320, fx: 'dust', c: ORC, sn: 'heavy', sh: 7 })) },
  ocrackline: { hard: 1, r: [200, 900], T: 1.0, end: 1.0, hits: (A, w) => { const p = skFront(100), q = skFront(820); return [{ at: 1.0 * w + .25, lead: 1.0 * w + .25, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 60 * AR, dm: 34, kb: 460, fx: 'line', c: ORC, sn: 'crash', sh: 14 }]; } }, // 地割れ叩き: 棍棒で地面を割り、前へまっすぐ地割れを走らせる
  oleap2: { hard: 1, r: [250, 1000], T: .9, end: 1.6, step: (A, t, H) => { const J = .75; // 大跳躍の連撃: 大きく跳んで叩きつけ、着地したまま一回転して払う
      if (t < H.T) { A.lx = cl(H.tx, 120, W - 120); A.ly = cl(H.ty, 120, FH - 120); A.sx = M.x; A.sy = M.y; }
      else if (t < H.T + J) { const u = (t - H.T) / J; if (A.sx == null) { A.sx = M.x; A.sy = M.y; } M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 260; M.air = M.jz > 150 ? 1 : 0; } else { M.jz = 0; M.air = 0; } },
    hits: (A, w) => A.lx == null ? [] : [{ at: .9 * w + .75, lead: .9 * w + .75, k: 'hit', x: A.lx, y: A.ly, r: 130 * AR, dm: 36, kb: 480, fx: 'crack', c: ORC, sn: 'crash', sh: 16 }, { at: .9 * w + 1.2, lead: .45, k: 'hit', x: A.lx, y: A.ly, r: 200 * AR, dm: 28, kb: 420, fx: 'ring', c: ORC, sn: 'bigswing' }] },
  otackle3: { hard: 1, r: [200, 1000], T: .5, tr: 0, end: 2.6, step: (A, t, H) => { const u = t - H.T; if (u < 0) { H.turn(H.toP, 3 * H.f); return; } // 怒りの三連突進: 向きを変えながら3回まっすぐ突っ込む
      const i = Math.min(2, Math.floor(u / .8)), ph = u - i * .8; if (A.ci !== i) { A.ci = i; } if (ph < .35) { H.turn(H.toP, 6); A.lx = M.x + Math.cos(M.a) * 500; A.ly = M.y + Math.sin(M.a) * 500; } else if (ph < .7) H.fwd(500 / .35); },
    hits: (A, w) => { const T = .5 * w, c = Math.cos(M.a), s = Math.sin(M.a); return [0, 1, 2].map(i => { const ok = A.lx != null, sx = ok ? A.lx - c * 500 : M.x, sy = ok ? A.ly - s * 500 : M.y; return { at: T + i * .8 + .55, lead: .55, k: 'seg', x: sx, y: sy, x2: ok ? A.lx : M.x, y2: ok ? A.ly : M.y, r: 80 * AR, dm: 30, kb: 480, fx: 'dust', c: ORC, sn: 'heavy', sh: 9 }; }); } },
  osmash: { hard: 1, r: [100, 700], T: 1.1, end: 1.1, hits: (A, w) => { const out = []; for (let k = 0; k < 3; k++) for (const sd of [-140, 0, 140]) out.push({ at: 1.1 * w + .15 + k * .18, lead: 1.1 * w + .15 + k * .18, k: 'hit', ...skFront(180 + 150 * k, sd), r: 70 * AR, dm: 30, kb: 420, fx: 'dust', c: ORC, sn: k ? 'stone' : 'crash', sh: 9 }); return out; } }, // 大地返し: 叩きつけた所から、前へ3列の岩が順に跳ね上がる
  // --- 上級だけの必殺 ---
  obloodrage: { hard: 1, ult: 1, name: '必殺 血の狂乱', T: 1.2, tr: 1, end: 4.3, hits: (A, w) => { const out = Array.from({ length: 8 }, (_, i) => ({ at: 1.4 + i * .35, lead: .55, k: 'hit', ...skFront(230, 0, M.a + i * 1.9), r: 110 * AR, dm: 30, kb: 400, fx: 'crack', c: '#ff5040', sn: 'crash', sh: 10 })); // 血の狂乱: 真っ赤に怒り、まわりを8回叩き回り、最後に衝撃の大輪
      out.push({ at: 4.3, lead: .7, k: 'ring', x: M.x, y: M.y, r: 450, dm: 36, kb: 460, fx: 'ring', c: '#ff5040', sn: 'explode', sh: 18 }); return out; } },
  oboulder: { hard: 1, ult: 1, name: '必殺 族長の落石', T: 1.0, tr: 2, end: 5.0, step: (A, t, H) => { if (t < H.T) { A.lx = H.tx; A.ly = H.ty; } // 族長の落石: 雄叫びで崖を崩し、向こうからこちらへ岩の列が5回降ってくる(列ごとに逃げ道がある)
      if (t >= H.T && !A.sp) { A.sp = 1; const a = Math.atan2(A.ly - M.y, A.lx - M.x), c = Math.cos(a), s = Math.sin(a), list = [];
        for (let i = 0; i < 5; i++) { const D = 950 - i * 170, g = (i * 3 + 2) % 9; for (let j = 0; j < 9; j++) { if (j === g || j === g + 1) continue; const sd = (j - 4) * 140, x = M.x + c * D - s * sd, y = M.y + s * D + c * sd; if (x < 60 || x > W - 60 || y < 60 || y > FH - 60) continue; list.push({ x, y, sx: x, sy: y - 1, d: .3 + i * .6 }); } }
        skStones(list, M.x, M.y); } } },
});
MDEF.orc.nOld = 5;
// ===== 影狼の追加の技(2.10) =====
const SHD = '#a070ff';
skDef('wolf', {
  wsnap: { r: [0, 320], T: .5, end: 1.0, step: (A, t, H) => { const u = t - H.T; if (u >= 0 && u < .8 && u % .28 < .07) H.fwd(600); if (u > 0 && u % .28 > .15) H.turn(H.toP, 3); }, // 三連噛み: その場で向きを変えながら3回すばやく噛む
    hits: (A, w) => [0, 1, 2].map(i => ({ at: .5 * w + .06 + i * .28, lead: i ? .25 : .5 * w + .06, k: 'hit', ...skFront(170), r: 80 * AR, dm: 22, kb: 300, fx: 'burst', c: SHD, sn: 'heavy', sh: 5 })) },
  wkick: { r: [0, 360], T: .55, tr: 0, end: .8, step: (A, t, H) => { if (t < H.T * .8) H.turn(H.toP + Math.PI, 3 * H.f); }, // 後ろ蹴り: 背を向けて、後ろ脚で思いきり蹴り飛ばす
    hits: (A, w) => [{ at: .55 * w + .08, k: 'hit', ...skFront(-180), r: 110 * AR, dm: 32, kb: 580, fx: 'dust', c: SHD, sn: 'crash', sh: 10 }] },
  wcircle: { r: [150, 600], T: .3, tr: 0, end: .8, step: (A, t, H) => { const u = t - H.T; if (u < 0) return; if (u < .8) { const a = Math.atan2(M.y - H.ty, M.x - H.tx) + H.dt * 2.2 * (A.sd || (A.sd = Math.random() < .5 ? 1 : -1)), r = Math.max(190, Math.hypot(M.x - H.tx, M.y - H.ty) - H.dt * 260); M.x = cl(H.tx + Math.cos(a) * r, 80, W - 80); M.y = cl(H.ty + Math.sin(a) * r, 80, FH - 80); M.a = Math.atan2(H.ty - M.y, H.tx - M.x); M.legT += H.dt * 8; M.moving = true; } else if (u < .9) H.fwd(800); }, // 回り込み噛み: 横へ回り込んでから飛びつく
    hits: (A, w) => [{ at: .3 * w + .95, lead: .45, k: 'hit', ...skFront(180), r: 90 * AR, dm: 30, kb: 420, fx: 'burst', c: SHD, sn: 'heavy' }] },
  wclawline: { r: [100, 700], T: .7, end: .8, hits: (A, w) => [-110, 0, 110].map((sd, i) => { const p = skFront(80, sd), q = skFront(700, sd); return { at: .7 * w + .1 + i * .06, lead: .7 * w + .1, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 35 * AR, dm: 28, kb: 360, fx: 'line', c: SHD, sn: 'swing' }; }) }, // 影の爪痕: 前脚を振ると、地面を3本の影の爪が走る
  whowlw: { r: [0, 650], T: .8, end: .9, hits: (A, w) => [{ at: .8 * w + .05, k: 'cone', x: M.x, y: M.y, a: M.a, R: 420 * AR, arc: .5, dm: 24, kb: 520, fx: 'cone', c: SHD, sn: 'howl' }] }, // 咆哮波: 前へ吠えて、扇の形の衝撃を飛ばす
  wclone: { r: [200, 1000], T: .5, end: 1.2, step: (A, t, H) => { if (t < H.T) { A.lx = H.tx; A.ly = H.ty; } }, // 影分身: 影の分身2体が、相手の左右から交差して駆け抜ける
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(A.ly - M.y, A.lx - M.x); return [b + 1.2, b - 1.2].map((a, i) => ({ at: .5 * w + .55 + i * .3, lead: .5 * w + .55, k: 'seg', x: A.lx + Math.cos(a) * 600, y: A.ly + Math.sin(a) * 600, x2: A.lx - Math.cos(a) * 600, y2: A.ly - Math.sin(a) * 600, r: 60 * AR, dm: 30, kb: 420, fx: 'line', c: SHD, sn: 'swing' })); } },
  // --- 上級だけ ---
  wxclaw: { hard: 1, r: [100, 700], T: .8, end: .9, step: (A, t, H) => { M.jz = t > H.T - .3 && t < H.T + .15 ? Math.sin((t - H.T + .3) / .45 * Math.PI) * 130 : 0; }, // 月影の爪: 跳び上がって、前に大きな影の×を斬りつける
    hits: (A, w) => { const c = skFront(300); return [.8, -.8].map((o, i) => { const a = M.a + o; return { at: .8 * w + .1 + i * .12, lead: .8 * w + .1, k: 'seg', x: c.x - Math.cos(a) * 260, y: c.y - Math.sin(a) * 260, x2: c.x + Math.cos(a) * 260, y2: c.y + Math.sin(a) * 260, r: 45 * AR, dm: 34, kb: 440, fx: 'line', c: SHD, sn: 'bigswing' }; }); } },
  wcross: { hard: 1, r: [150, 1000], T: .8, end: 1.4, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }, // 影の十字: 相手の足元から十字の形に、影が中から外へ噴き出す
    hits: (A, w) => { if (A.lx == null) return []; const out = [{ at: .8 * w + .2, lead: .8 * w + .2, k: 'hit', x: A.lx, y: A.ly, r: 70 * AR, dm: 30, kb: 400, fx: 'burst', c: SHD, sn: 'heavy' }];
      for (let j = 1; j <= 2; j++) for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4; out.push({ at: .8 * w + .2 + j * .2, lead: .8 * w + .2, k: 'hit', ...skCl(A.lx + Math.cos(a) * 150 * j, A.ly + Math.sin(a) * 150 * j), r: 70 * AR, dm: 30, kb: 400, fx: 'burst', c: SHD, sn: 'heavy', sh: 5 }); } return out; } },
  wtornado: { hard: 1, r: [0, 500], T: .6, end: 1.4, step: (A, t, H) => { const u = t - H.T; if (u > 0 && u < 1.05) { const a = Math.atan2(H.ty - M.y, H.tx - M.x); M.x += Math.cos(a) * 200 * H.dt; M.y += Math.sin(a) * 200 * H.dt; M.legT += H.dt * 6; M.moving = true; } }, // 尾の竜巻: しっぽを伸ばして3回転しながら迫ってくる
    hits: (A, w) => [0, 1, 2].map(i => ({ at: .6 * w + .1 + i * .35, lead: i ? .3 : .6 * w + .1, k: 'hit', x: M.x, y: M.y, r: 150 * AR, dm: 24, kb: 380, fx: 'ring', c: SHD, sn: 'bigswing', sh: 5 })) },
  wpounce2: { hard: 1, r: [200, 900], T: .55, end: 1.6, step: (A, t, H) => { const u = t - H.T, J = .5; if (u < 0) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); A.sx = M.x; A.sy = M.y; return; } // 二段跳びかかり: 2回跳びかかってから、遠吠えの衝撃
      const i = u < .7 ? 0 : 1, v = u - i * .7; if (A.ci !== i) { A.ci = i; A.sx = M.x; A.sy = M.y; if (i) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }
      if (v < J) { const q = v / J; M.x = A.sx + (A.lx - A.sx) * q; M.y = A.sy + (A.ly - A.sy) * q; M.jz = Math.sin(q * Math.PI) * 150; M.a = Math.atan2(A.ly - A.sy, A.lx - A.sx); } else M.jz = 0; },
    hits: (A, w) => A.lx == null ? [] : [0, 1].map(i => ({ at: .55 * w + i * .7 + .5, lead: i ? .55 : .55 * w + .5, k: 'hit', x: A.lx, y: A.ly, r: 110 * AR, dm: 30, kb: 420, fx: 'dust', c: SHD, sn: 'crash', sh: 9 })).concat([{ at: .55 * w + 1.75, lead: .4, k: 'ring', x: M.x, y: M.y, r: 280, dm: 22, kb: 380, fx: 'ring', c: SHD, sn: 'howl' }]) },
  wfangrain: { hard: 1, r: [200, 1000], T: .9, end: 1.3, step: (A, t, H) => { if (t < H.T) { A.lx = H.tx; A.ly = H.ty; } }, // 影牙の雨: 影の牙が3列、こちらから向こうへ順に降ってくる
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(A.ly - M.y, A.lx - M.x), D = Math.hypot(A.lx - M.x, A.ly - M.y), out = [];
      for (let k = 0; k < 3; k++) for (let j = -2; j <= 2; j++) out.push({ at: .9 * w + .2 + k * .22, lead: .7, k: 'hit', ...skCl(M.x + Math.cos(b) * (D - 150 + k * 150) - Math.sin(b) * j * 150, M.y + Math.sin(b) * (D - 150 + k * 150) + Math.cos(b) * j * 150), r: 65 * AR, dm: 28, kb: 360, fx: 'burst', c: SHD, sn: 'stone', sh: 4 }); return out; } },
  wjaws: { hard: 1, r: [150, 1100], T: .4, end: 1.6, step: (A, t, H) => { if (t < H.T + .5) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }, // 大顎: 相手の足元に影の大きな顎が現れ、閉じる
    hits: (A, w) => A.lx == null ? [] : [{ at: .4 * w + 1.35, lead: .85, k: 'hit', x: A.lx, y: A.ly, r: 150 * AR, dm: 46, kb: 520, fx: 'burst', c: SHD, sn: 'crash', sh: 14 }] },
  // --- 上級だけの必殺 ---
  wmooneclipse: { hard: 1, ult: 1, name: '必殺 月蝕の輪', T: .6, tr: 1, end: 3.8, step: (A, t, H) => { if (t < .6) { A.lx = cl(H.tx, 200, W - 200); A.ly = cl(H.ty, 200, FH - 200); } A.fade = t > .6 && t < 3.4 ? 1 : 0; }, // 月蝕の輪: 影に消え、相手を囲む影の輪が4回、外から内へ縮んでくる。最後は真ん中が弾ける
    hits: (A, w) => { if (A.lx == null) return []; const out = [800, 620, 440, 260].map((r, i) => ({ at: 1.3 + i * .6, lead: .7, k: 'ring', x: A.lx, y: A.ly, r, dm: 28, kb: 360, fx: 'ring', c: SHD, sn: 'swing', sh: 5 }));
      out.push({ at: 3.6, lead: .7, k: 'hit', x: A.lx, y: A.ly, r: 120 * AR, dm: 46, kb: 520, fx: 'burst', c: SHD, sn: 'explode', sh: 16 }); return out; } },
  wpack: { hard: 1, ult: 1, name: '必殺 影の群れ', T: 1.0, tr: 1.5, end: 4.0, step: (A, t, H) => { if (t < H.T) { A.lx = H.tx; A.ly = H.ty; } }, // 影の群れ: 遠吠えで影の狼の群れを呼び、横一列の道を交互に駆け抜けさせる(道と道のすき間が安全)
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(A.ly - M.y, A.lx - M.x), c = Math.cos(b), s = Math.sin(b), out = [];
      for (let k = 0; k < 6; k++) for (let j = -3; j <= 3; j++) { if ((j + 3) % 2 !== k % 2) continue; const ox = A.lx + c * j * 260, oy = A.ly + s * j * 260; out.push({ at: 1.6 + k * .45, lead: k ? .42 : .8, k: 'seg', x: ox - s * 900, y: oy + c * 900, x2: ox + s * 900, y2: oy - c * 900, r: 70 * AR, dm: 30, kb: 380, fx: 'line', c: SHD, sn: 'swing', sh: 4 }); } return out; } },
});
MDEF.wolf.nOld = 6;
// ===== 堕ちた騎士の追加の技(2.11) =====
const DRK = '#9a5aff';
skDef('knight', {
  kupper: { r: [0, 320], T: .8, end: .9, step: (A, t, H) => { if (t >= H.T - .04 && t < H.T + .08) H.fwd(800); }, // 斬り上げ: 剣を地面すれすれに下げてため、下から上へ斬り上げる
    hits: (A, w) => [{ at: .8 * w + .06, k: 'hit', ...skFront(180), r: 100 * AR, dm: 32, kb: 600, fx: 'slash', c: DRK, sn: 'bigswing', sh: 9 }] },
  kscharge: { r: [200, 700], T: .8, end: .9, step: (A, t, H) => { if (t < H.T) { A.lx = M.x + Math.cos(M.a) * 450; A.ly = M.y + Math.sin(M.a) * 450; } else if (t < H.T + .35) H.fwd(450 / .35); }, // 盾突進: 盾を前に構えて、まっすぐ押し込む
    hits: (A, w) => A.lx == null ? [] : [{ at: .8 * w + .2, lead: .8 * w + .2, k: 'seg', x: A.lx - Math.cos(M.a) * 450, y: A.ly - Math.sin(M.a) * 450, x2: A.lx + Math.cos(M.a) * 60, y2: A.ly + Math.sin(M.a) * 60, r: 85 * AR, dm: 30, kb: 520, fx: 'dust', c: DRK, sn: 'clang', sh: 9 }] },
  kspin: { r: [0, 300], T: .75, end: .8, hits: (A, w) => [{ at: .75 * w + .15, k: 'hit', x: M.x, y: M.y, r: 190 * AR, dm: 30, kb: 420, fx: 'ring', c: DRK, sn: 'bigswing' }] }, // 回転斬り: 剣を水平に構え、一回転して周りを斬る
  kcrawl: { r: [150, 800], T: .9, end: 1.1, hits: (A, w) => { const p = skFront(80), q = skFront(750); return [{ at: .9 * w + .1, lead: .9 * w + .1, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 45 * AR, dm: 28, kb: 360, fx: 'line', c: DRK, sn: 'swing' }, { at: .9 * w + .5, lead: .9 * w + .5, k: 'hit', ...q, r: 100 * AR, dm: 30, kb: 440, fx: 'burst', c: DRK, sn: 'explode', sh: 10 }]; } }, // 地を這う斬撃: 地面を斬ると、黒い斬撃が這って進み、先で弾ける
  kstab: { r: [0, 380], T: .9, end: 1.1, hits: (A, w) => Array.from({ length: 8 }, (_, i) => ({ at: .9 * w + .2, lead: .9 * w + .2, k: 'hit', ...skFront(230, 0, M.a + i / 8 * TAU), r: 60 * AR, dm: 30, kb: 420, fx: 'burst', c: DRK, sn: i ? 'stone' : 'crash', sh: 8 })) }, // 剣を突き立てる: 地面に剣を刺すと、まわりの8か所から黒い棘が出る
  kstep2: { r: [0, 360], T: .6, end: 1.0, step: (A, t, H) => { const u = t - H.T; if ((u > -.06 && u < .06) || (u > .39 && u < .51)) H.fwd(700); }, // 踏み込み二段斬り: 踏み込みながら2回、前を大きく斬る
    hits: (A, w) => [0, .45].map(o => ({ at: .6 * w + .06 + o, lead: o ? .4 : .6 * w + .06, k: 'cone', x: M.x, y: M.y, a: M.a, R: 200 * AR, arc: 1.0, dm: 26, kb: 360, fx: 'slash', c: DRK, sn: 'bigswing' })) },
  // --- 上級だけ ---
  kcross: { hard: 1, r: [100, 600], T: .85, end: 1.0, hits: (A, w) => { const c = skFront(260), ca = Math.cos(M.a), sa = Math.sin(M.a); // 十字斬り: 縦と横に斬り、十字の黒い斬撃を残す
      return [[ca, sa], [-sa, ca]].map(([dx, dy], i) => ({ at: .85 * w + .08 + i * .2, lead: .85 * w + .08, k: 'seg', x: c.x - dx * 250, y: c.y - dy * 250, x2: c.x + dx * 250, y2: c.y + dy * 250, r: 45 * AR, dm: 32, kb: 420, fx: 'line', c: DRK, sn: 'bigswing' })); } },
  kshock: { hard: 1, r: [0, 650], T: .9, end: 1.1, hits: (A, w) => [0, .5].map(o => ({ at: .9 * w + o, lead: o ? .45 : .9 * w, k: 'cone', x: M.x, y: M.y, a: M.a, R: 380 * AR, arc: .7, dm: 26, kb: 520, fx: 'cone', c: DRK, sn: 'clang', sh: 8 })) }, // 盾の衝撃: 盾を地面に叩きつけ、前へ2回、衝撃の波を出す
  korbs: { hard: 1, r: [250, 1100], T: .8, end: 1.4, step: (A, t, H) => { const u = t - H.T; for (let i = 0; i < 3; i++) if (u >= i * .3 && (A.n || 0) === i) { A.n = i + 1; const p = skFront(110); skStones([{ ...skCl(H.tx + (i - 1) * 60, H.ty + (i - 1) * 40), d: 0 }], p.x, p.y, { orb: 1 }); sfx('cast'); } } }, // 闇の玉: 剣先から闇の玉を3つ、相手めがけて撃つ
  kjump2: { hard: 1, r: [200, 1000], T: .7, end: 1.9, step: (A, t, H) => { const u = t - H.T, J = .55; if (u < 0) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); A.sx = M.x; A.sy = M.y; return; } // 跳び突き二連: 2回跳んで真上から突き刺し、2回目は周りに黒い棘の輪
      const i = u < .8 ? 0 : 1, v = u - i * .8; if (A.ci !== i) { A.ci = i; A.sx = M.x; A.sy = M.y; if (i) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }
      if (v < J) { const q = v / J; M.x = A.sx + (A.lx - A.sx) * q; M.y = A.sy + (A.ly - A.sy) * q; M.jz = Math.sin(q * Math.PI) * 220; M.air = M.jz > 150 ? 1 : 0; M.a = Math.atan2(A.ly - A.sy, A.lx - A.sx); } else { M.jz = 0; M.air = 0; } },
    hits: (A, w) => A.lx == null ? [] : [{ at: .7 * w + .55, lead: .7 * w + .55, k: 'hit', x: A.lx, y: A.ly, r: 90 * AR, dm: 32, kb: 440, fx: 'crack', c: DRK, sn: 'crash', sh: 10 }, { at: .7 * w + 1.35, lead: .55, k: 'hit', x: A.lx, y: A.ly, r: 90 * AR, dm: 32, kb: 440, fx: 'crack', c: DRK, sn: 'crash', sh: 12 }, { at: .7 * w + 1.7, lead: .35, k: 'ring', x: A.lx, y: A.ly, r: 260, dm: 26, kb: 400, fx: 'ring', c: DRK, sn: 'stone' }] },
  kfive: { hard: 1, r: [0, 400], T: .55, end: 2.0, step: (A, t, H) => { const u = t - H.T; if (u > 0 && u < 1.75 && u % .35 < .07) H.fwd(600); if (u > 0 && u % .35 > .2) H.turn(H.toP, 2.5); }, // 五連斬り: 左右に斬り返しながら5回、前へ斬り進む
    hits: (A, w) => Array.from({ length: 5 }, (_, i) => ({ at: .55 * w + .06 + i * .35, lead: i ? .3 : .55 * w + .06, k: 'cone', x: M.x, y: M.y, a: M.a + (i % 2 ? .4 : -.4), R: 190 * AR, arc: .7, dm: 22, kb: 320, fx: 'slash', c: DRK, sn: 'swing', sh: 5 })) },
  kexec: { hard: 1, r: [100, 650], T: 1.5, tr: 1.5, end: 1.2, hits: (A, w) => { const p = skFront(40), q = skFront(650); return [{ at: 1.5 * w + .1, lead: 1.5 * w + .1, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 90 * AR, dm: 50, kb: 600, fx: 'line', c: DRK, sn: 'explode', sh: 20 }]; } }, // 処刑の一撃: 剣を天に掲げて黒い力をため、前へまっすぐ振り下ろす
  // --- 上級だけの必殺 ---
  kgrave: { hard: 1, ult: 1, name: '必殺 墓標の剣', T: 1.0, tr: 1, end: 3.4, step: (A, t, H) => { if (t < 1.0) { A.lx = cl(H.tx, 300, W - 300); A.ly = cl(H.ty, 300, FH - 300); } }, // 墓標の剣: 空から黒い剣が12本、相手を囲んで順に落ち、最後に真ん中へ大きな剣
    hits: (A, w) => { if (A.lx == null) return []; const out = Array.from({ length: 12 }, (_, i) => ({ at: 1.5 + i * .1, lead: .8, k: 'hit', ...skCl(A.lx + Math.cos(i / 12 * TAU) * 260, A.ly + Math.sin(i / 12 * TAU) * 260), r: 60 * AR, dm: 30, kb: 400, fx: 'burst', c: DRK, sn: 'stone', sh: 4 }));
      out.push({ at: 3.1, lead: .9, k: 'hit', x: A.lx, y: A.ly, r: 150 * AR, dm: 48, kb: 560, fx: 'crack', c: DRK, sn: 'explode', sh: 18 }); return out; } },
  kabyss: { hard: 1, ult: 1, name: '必殺 深淵の門', T: .4, tr: 0, end: 4.9, // 深淵の門: 足元に深淵の門を開き、二組の輪が交互に広がる(輪と輪のすき間へ動き続ける)。最後に門が閉じて弾ける
    hits: () => { const out = []; [[200, 500, 800], [350, 650, 950], [200, 500, 800], [350, 650, 950]].forEach((g, i) => g.forEach(r => out.push({ at: 1.6 + i * .8, lead: .7, k: 'ring', x: M.x, y: M.y, r, dm: 30, kb: 380, fx: 'ring', c: DRK, sn: 'swing', sh: 5 })));
      out.push({ at: 4.6, lead: .8, k: 'hit', x: M.x, y: M.y, r: 150 * AR, dm: 46, kb: 560, fx: 'burst', c: DRK, sn: 'explode', sh: 18 }); return out; } },
});
MDEF.knight.nOld = 6;
// ===== 骸骨王の追加の技(2.12) =====
const PUR = '#c8a0ff';
SKFX.bones = d => { const n = d.x2 != null ? Math.max(2, Math.round(Math.hypot(d.x2 - d.x, d.y2 - d.y) / 90)) : 0; if (!n) { boneSpike(d.x, d.y); return; } for (let i = 0; i <= n; i++) boneSpike(d.x + (d.x2 - d.x) * i / n, d.y + (d.y2 - d.y) * i / n); };
skDef('skel', {
  skbash: { r: [0, 320], T: .7, end: .8, hits: (A, w) => [{ at: .7 * w + .08, k: 'cone', x: M.x, y: M.y, a: M.a, R: 200 * AR, arc: 1.1, dm: 26, kb: 400, fx: 'slash', c: PUR, sn: 'bigswing' }] }, // 杖打ち払い: 杖を横に大きく振って払う
  skcurse: { r: [150, 900], T: .7, end: 1.2, step: (A, t, H) => { if (t < H.T + .3) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }, // 呪いの輪: 相手のまわりに紫の輪が浮かび、締まる(真ん中か外なら当たらない)
    hits: (A, w) => A.lx == null ? [] : [{ at: .7 * w + 1.0, lead: .7, k: 'ring', x: A.lx, y: A.ly, r: 170, dm: 32, kb: 380, fx: 'ring', c: PUR, sn: 'cast' }] },
  skskull: { r: [250, 1100], T: .8, end: 1.3, step: (A, t, H) => { const u = t - H.T; for (let i = 0; i < 3; i++) if (u >= i * .25 && (A.n || 0) === i) { A.n = i + 1; const p = skFront(90); skStones([{ ...skCl(H.tx + Math.cos(i * 2.1) * 90, H.ty + Math.sin(i * 2.1) * 60), d: 0 }], p.x, p.y, { orb: 1 }); sfx('cast'); } } }, // 髑髏の群れ: 紫に燃える髑髏を3つ飛ばす
  skwall: { r: [150, 600], T: .85, end: .9, hits: (A, w) => { const c = skFront(270), px = -Math.sin(M.a) * 360, py = Math.cos(M.a) * 360; return [{ at: .85 * w + .15, lead: .85 * w + .15, k: 'seg', x: c.x - px, y: c.y - py, x2: c.x + px, y2: c.y + py, r: 50 * AR, dm: 30, kb: 440, fx: 'bones', sn: 'crash', sh: 10 }]; } }, // 骨の壁: 杖を突くと、前に横一列の骨の壁が突き出る
  skdrain: { r: [100, 600], T: .8, end: 1.2, hits: (A, w) => [0, .3, .6].map((o, i) => ({ at: .8 * w + o, lead: i ? .3 : .8 * w, k: 'cone', x: M.x, y: M.y, a: M.a, R: 330 * AR, arc: .45, dm: 14, kb: 120, fx: 'cone', c: PUR, sn: 'cast', sh: 3 })) }, // 魂吸い: 杖を向けて、前の魂を3回吸い取る
  skcleave2: { r: [0, 360], T: .8, end: 1.0, step: (A, t, H) => { const u = t - H.T; if ((u > -.05 && u < .06) || (u > .5 && u < .61)) H.fwd(700); if (u > .15 && u < .4) H.turn(H.toP, 3); }, // 王剣二連: 剣を2回、踏み込みながら叩き斬る
    hits: (A, w) => [0, .55].map(o => ({ at: .8 * w + .06 + o, lead: o ? .45 : .8 * w + .06, k: 'hit', ...skFront(170), r: 110 * AR, dm: 30, kb: 440, fx: 'crack', c: PUR, sn: 'crash', sh: 10 })) },
  sktomb: { r: [200, 1000], T: .8, end: 1.4, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); } }, // 墓石落とし: 相手のまわりに墓石が3つ、順に落ちてくる
    hits: (A, w) => A.lx == null ? [] : [[0, 0], [140, -90], [-140, 90]].map(([ox, oy], i) => ({ at: .8 * w + .35 + i * .22, lead: .8 * w + .35, k: 'hit', ...skCl(A.lx + ox, A.ly + oy), r: 85 * AR, dm: 32, kb: 420, fx: 'crack', c: PUR, sn: 'crash', sh: 9 })) },
  // --- 上級だけ ---
  skstorm: { hard: 1, r: [0, 500], T: .7, end: 1.4, step: (A, t, H) => { const u = t - H.T; if (u > 0 && u < 1.05) { const a = Math.atan2(H.ty - M.y, H.tx - M.x); M.x += Math.cos(a) * 180 * H.dt; M.y += Math.sin(a) * 180 * H.dt; } }, // 骨の嵐: 剣と杖を広げて3回転しながら迫る
    hits: (A, w) => [0, 1, 2].map(i => ({ at: .7 * w + .15 + i * .35, lead: i ? .3 : .7 * w + .15, k: 'hit', x: M.x, y: M.y, r: 200 * AR, dm: 24, kb: 380, fx: 'ring', c: PUR, sn: 'bigswing', sh: 5 })) },
  skhandx: { hard: 1, r: [150, 1000], T: .8, end: 1.5, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }, // 亡者の手の列: 地面から亡者の手が、相手を通る十字の列で2回つき出る
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(A.ly - M.y, A.lx - M.x); return [b, b + Math.PI / 2].map((a, i) => ({ at: .8 * w + .45 + i * .4, lead: .8 * w + .45, k: 'seg', x: A.lx - Math.cos(a) * 500, y: A.ly - Math.sin(a) * 500, x2: A.lx + Math.cos(a) * 500, y2: A.ly + Math.sin(a) * 500, r: 60 * AR, dm: 30, kb: 420, fx: 'bones', sn: 'crash', sh: 9 })); } },
  skwalls3: { hard: 1, r: [100, 900], T: .9, end: 1.4, hits: (A, w) => [200, 420, 640].map((D, i) => { const c = skFront(D), px = -Math.sin(M.a) * 340, py = Math.cos(M.a) * 340; return { at: .9 * w + .1 + i * .3, lead: .9 * w + .1, k: 'seg', x: c.x - px, y: c.y - py, x2: c.x + px, y2: c.y + py, r: 45 * AR, dm: 28, kb: 400, fx: 'line', c: PUR, sn: 'cast', sh: 6 }; }) }, // 紫炎の三重壁: 紫の炎の壁が3枚、こちらから向こうへ順に立つ
  skgrasp: { hard: 1, r: [200, 1000], T: .8, end: 1.6, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }, // 冥界の握り: 亡霊の大きな手が相手を叩きつぶし、そのまま王の方へ地面をえぐって戻る
    hits: (A, w) => { if (A.lx == null) return []; const p = skFront(120); return [{ at: .8 * w + .5, lead: .8 * w + .5, k: 'hit', x: A.lx, y: A.ly, r: 140 * AR, dm: 38, kb: 480, fx: 'crack', c: PUR, sn: 'crash', sh: 14 }, { at: .8 * w + 1.0, lead: .5, k: 'seg', x: A.lx, y: A.ly, x2: p.x, y2: p.y, r: 60 * AR, dm: 28, kb: 360, fx: 'line', c: PUR, sn: 'swing' }]; } },
  sksouls: { hard: 1, r: [0, 900], T: .7, tr: 1, end: 1.5, hits: (A, w) => { const out = []; for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) out.push({ at: .7 * w + .4 + k * .35, lead: k ? .35 : .7 * w + .4, k: 'hit', ...skFront(260 + k * 230, 0, M.a + i * Math.PI / 3 + k * .3), r: 60 * AR, dm: 26, kb: 360, fx: 'burst', c: PUR, sn: 'cast', sh: 3 }); return out; } }, // 魂の環: 6つの魂が王のまわりを回りながら、外へ3回広がる
  skleap: { hard: 1, r: [250, 1000], T: .8, end: 1.3, step: (A, t, H) => { const J = .7; if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); A.sx = M.x; A.sy = M.y; } else if (t < H.T + J) { const u = (t - H.T) / J; M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 240; M.air = M.jz > 150 ? 1 : 0; } else { M.jz = 0; M.air = 0; } }, // 骨王の跳躍: 跳んで叩き斬り、着地のまわりに骨の棘が6本
    hits: (A, w) => A.lx == null ? [] : [{ at: .8 * w + .7, lead: .8 * w + .7, k: 'hit', x: A.lx, y: A.ly, r: 130 * AR, dm: 36, kb: 480, fx: 'crack', c: PUR, sn: 'crash', sh: 14 }].concat(Array.from({ length: 6 }, (_, i) => ({ at: .8 * w + 1.05, lead: .4, k: 'hit', ...skCl(A.lx + Math.cos(i / 6 * TAU) * 260, A.ly + Math.sin(i / 6 * TAU) * 260), r: 60 * AR, dm: 26, kb: 380, fx: 'bones', sn: 'stone', sh: 4 }))) },
  skrain: { hard: 1, r: [200, 1100], T: .9, end: 1.6, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 200, W - 200); A.ly = cl(H.ty, 200, FH - 200); } }, // 骨の雨: 相手のまわりに骨のかけらが10か所、ばらばらに降る
    hits: (A, w) => A.lx == null ? [] : Array.from({ length: 10 }, (_, i) => ({ at: .9 * w + .2 + i * .08, lead: .8, k: 'hit', ...skCl(A.lx + Math.cos(i * 2.4) * (40 + 32 * i), A.ly + Math.sin(i * 2.4) * (40 + 32 * i)), r: 65 * AR, dm: 26, kb: 360, fx: 'bones', sn: 'stone', sh: 3 })) },
  // --- 上級だけの必殺 ---
  skspokes: { hard: 1, ult: 1, name: '必殺 死者の軍勢', T: 1.0, tr: 0, end: 4.2, hits: () => { const out = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) { const a = M.a + i * Math.PI / 4 + k * Math.PI / 8; out.push({ at: 1.8 + k * .65, lead: .7, k: 'seg', x: M.x + Math.cos(a) * 100, y: M.y + Math.sin(a) * 100, x2: M.x + Math.cos(a) * 950, y2: M.y + Math.sin(a) * 950, r: 40 * AR, dm: 30, kb: 400, fx: 'bones', sn: i ? 'stone' : 'crash', sh: 4 }); } return out; } }, // 死者の軍勢: 王から8方向へ骨の列が4回つき出る(1回ごとに半分ずつ回る。列のすき間へ)
  skpyre: { hard: 1, ult: 1, name: '必殺 滅びの紫炎', T: .5, tr: 0, end: 4.8, step: (A, t, H) => { M.jz = t < 4.2 ? Math.min(1, t / .8) * 90 : Math.max(0, 90 - (t - 4.2) * 300); const i = Math.floor((t - .5) / .9); if (t > .5 && t < 4.1 && (t - .5) % .9 > .1 && (t - .5) % .9 < .38) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); } }, // 滅びの紫炎: 宙に浮かび、紫の炎の柱で4回相手を追い、最後に大きな炎の輪
    hits: (A, w) => { if (A.lx == null) return []; const out = [0, 1, 2, 3].map(i => ({ at: .5 + i * .9 + .9, lead: .5, k: 'hit', x: A.lx, y: A.ly, r: 120 * AR, dm: 36, kb: 440, fx: 'fire', c: PUR, sn: 'explode', sh: 12 }));
      out.push({ at: 4.5, lead: .6, k: 'ring', x: M.x, y: M.y, r: 600, dm: 32, kb: 420, fx: 'ring', c: PUR, sn: 'explode', sh: 14 }); return out; } },
});
MDEF.skel.nOld = 7;
// ===== 毒の大蜘蛛の追加の技(2.13)。pz = 当たると毒の秒数 =====
const VEN = '#9aff3a';
skDef('spider', {
  pfangs: { r: [0, 320], T: .6, end: .9, step: (A, t, H) => { const u = t - H.T; if ((u > -.05 && u < .05) || (u > .35 && u < .45)) H.fwd(700); }, // 毒牙二連: 2回すばやく噛みつく(毒)
    hits: (A, w) => [0, .4].map(o => ({ at: .6 * w + .05 + o, lead: o ? .35 : .6 * w + .05, k: 'hit', ...skFront(160), r: 85 * AR, dm: 22, kb: 280, pz: 5, fx: 'burst', c: VEN, sn: 'heavy', sh: 5 })) },
  pwebshot: { r: [150, 800], T: .75, end: 1.0, hits: (A, w) => [250, 450, 650].map((D, i) => ({ at: .75 * w + .1 + i * .12, lead: .75 * w + .1, k: 'hit', as: 'web', ...skFront(D), r: 70 * AR, fx: 'burst', c: '#f0f0f0', sn: 'swing', sh: 3 })) }, // 糸の弾: 前へまっすぐ糸の玉を3つ(当たると動けない)
  pbackspit: { r: [0, 450], T: .5, end: 1.0, step: (A, t, H) => { const u = t - H.T; if (u > 0 && u < .3) H.fwd(-800); }, // 跳び退き吐き: 後ろへ跳び退いて、毒を扇の形に吐く
    hits: (A, w) => [{ at: .5 * w + .4, lead: .5 * w + .4, k: 'cone', x: M.x, y: M.y, a: M.a, R: 300 * AR, arc: .4, dm: 22, kb: 300, pz: 6, fx: 'cone', c: VEN, sn: 'cast' }] },
  pstomp: { r: [0, 320], T: .8, end: .9, hits: (A, w) => [{ at: .8 * w + .08, k: 'hit', x: M.x, y: M.y, r: 180 * AR, dm: 30, kb: 420, fx: 'dust', c: '#a8a080', sn: 'crash', sh: 12 }] }, // 八脚の踏み鳴らし: 低くかがんで、8本の脚で一度に地面を叩く
  pspin: { r: [0, 420], T: .7, end: .8, hits: (A, w) => [{ at: .7 * w + .2, k: 'ring', x: M.x, y: M.y, r: 250, dm: 26, kb: 380, fx: 'ring', c: '#f0f0f0', sn: 'bigswing' }] }, // 糸車: その場で回って、まわりに糸の輪を張る(体のそばは当たらない)
  pspray: { r: [100, 500], T: .7, end: .9, hits: (A, w) => [{ at: .7 * w + .1, k: 'hit', as: 'gas', ...skFront(260), r: 120 * AR, fx: 'burst', c: VEN, sn: 'cast' }] }, // 毒霧吹き: 前へ毒の霧を吹きかける(浴びている間減る)
  ppierce: { r: [0, 450], T: .65, end: .8, hits: (A, w) => [-70, 70].map((sd, i) => { const p = skFront(60, sd), q = skFront(400, sd); return { at: .65 * w + .06 + i * .1, lead: .65 * w + .06, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 40 * AR, dm: 26, kb: 360, fx: 'line', c: VEN, sn: 'pierce' }; }) }, // 突き刺し: 前の2本の脚を、まっすぐ長く突き出す
  // --- 上級だけ ---
  ptrap: { hard: 1, r: [150, 1000], T: .7, end: 1.3, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); } }, // 糸の罠: 相手のまわり5か所に糸の網が落ちる
    hits: (A, w) => A.lx == null ? [] : [[0, 0], [170, 0], [-170, 0], [0, 130], [0, -130]].map(([ox, oy], i) => ({ at: .7 * w + .4 + i * .1, lead: .7 * w + .4, k: 'hit', as: 'web', ...skCl(A.lx + ox, A.ly + oy), r: 70 * AR, fx: 'burst', c: '#f0f0f0', sn: 'swing', sh: 2 })) },
  peggs: { hard: 1, r: [0, 600], T: .8, end: 2.2, hits: (A, w) => [1.6, 2.2, 2.8].map((a, i) => ({ at: .8 * w + 1.4, lead: 1.4, k: 'hit', ...skFront(240, 0, M.a + a), r: 100 * AR, dm: 30, kb: 400, pz: 6, fx: 'burst', c: VEN, sn: 'explode', sh: 8 })) }, // 卵爆弾: 後ろと横に卵を3つ産み、少しして毒をまき散らして弾ける
  pdash: { hard: 1, r: [250, 1000], T: .7, end: .9, step: (A, t, H) => { const L = 700; if (t < H.T) { A.lx = M.x + Math.cos(M.a) * L; A.ly = M.y + Math.sin(M.a) * L; } else if (t < H.T + .55) H.fwd(L / .55); }, // 毒の突進: 低く伏せて、まっすぐ駆け抜ける(毒)
    hits: (A, w) => { if (A.lx == null) return []; const L = 700, c = Math.cos(M.a), s = Math.sin(M.a), sx = A.lx - c * L, sy = A.ly - s * L, T = .7 * w;
      return [0, 1, 2].map(i => ({ at: T + (i + .5) / 3 * .55, lead: T + (i + .5) / 3 * .55, k: 'seg', x: sx + c * L * i / 3, y: sy + s * L * i / 3, x2: sx + c * L * (i + 1) / 3, y2: sy + s * L * (i + 1) / 3, r: 80 * AR, dm: 28, kb: 440, pz: 5, sn: 'swing', sh: 5 })); } },
  pacid: { hard: 1, r: [200, 1100], T: .8, end: 1.6, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 200, W - 200); A.ly = cl(H.ty, 200, FH - 200); } }, // 酸の雨: 空へ酸を噴き上げ、相手のまわりに8つ降らせる
    hits: (A, w) => A.lx == null ? [] : Array.from({ length: 8 }, (_, i) => ({ at: .8 * w + .4 + i * .1, lead: .8, k: 'hit', ...skCl(A.lx + Math.cos(i * 2.4) * (i ? 70 + 30 * i : 0), A.ly + Math.sin(i * 2.4) * (i ? 70 + 30 * i : 0)), r: 70 * AR, dm: 24, kb: 300, pz: 5, fx: 'burst', c: VEN, sn: 'cast', sh: 3 })) },
  pclaw4: { hard: 1, r: [0, 400], T: .55, end: 1.6, step: (A, t, H) => { const u = t - H.T; if (u > 0 && u < 1.2 && u % .3 < .06) H.fwd(500); if (u > 0 && u % .3 > .18) H.turn(H.toP, 2.5); }, // 四連脚撃: 左右の前脚で4回、交互に払う
    hits: (A, w) => [0, 1, 2, 3].map(i => ({ at: .55 * w + .06 + i * .3, lead: i ? .26 : .55 * w + .06, k: 'cone', x: M.x, y: M.y, a: M.a + (i % 2 ? .5 : -.5), R: 200 * AR, arc: .6, dm: 22, kb: 320, fx: 'slash', c: VEN, sn: 'swing', sh: 4 })) },
  plines: { hard: 1, r: [150, 900], T: .85, end: 1.0, hits: (A, w) => [-.3, 0, .3].map((o, i) => { const a = M.a + o, p = skFront(80, 0, a), q = skFront(780, 0, a); return { at: .85 * w + .1 + i * .1, lead: .85 * w + .1, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 40 * AR, dm: 24, kb: 340, pz: 5, fx: 'line', c: VEN, sn: 'cast' }; }) }, // 毒の線: 毒液を3本の線にして扇の形に吐く
  pnet: { hard: 1, r: [200, 1100], T: .6, end: 1.6, step: (A, t, H) => { if (t < H.T + .3) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); } }, // 大きな網: 相手の頭の上に大きな網を広げて落とし、少しして毒の牙で襲う
    hits: (A, w) => A.lx == null ? [] : [{ at: .6 * w + 1.0, lead: .7, k: 'hit', as: 'web', x: A.lx, y: A.ly, r: 160 * AR, fx: 'burst', c: '#f0f0f0', sn: 'swing' }, { at: .6 * w + 1.45, lead: .45, k: 'hit', x: A.lx, y: A.ly, r: 80 * AR, dm: 32, kb: 380, pz: 6, fx: 'burst', c: VEN, sn: 'heavy', sh: 8 }] },
  // --- 上級だけの必殺 ---
  pswarm: { hard: 1, ult: 1, name: '必殺 子蜘蛛の大群', T: 1.0, tr: 0, end: 3.6, step: (A, t, H) => { if (t < 1.0) { A.lx = cl(H.tx, 200, W - 200); A.ly = cl(H.ty, 200, FH - 200); } }, // 子蜘蛛の大群: 子蜘蛛の群れが4方向から、相手のいた所へ向かって押し寄せる
    hits: (A, w) => { if (A.lx == null) return []; const out = []; for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4; for (let k = 0; k < 4; k++) { const r = 650 - k * 170; out.push({ at: 1.5 + k * .4 + q * .05, lead: .45, k: 'hit', ...skCl(A.lx + Math.cos(a) * r, A.ly + Math.sin(a) * r), r: 80 * AR, dm: 24, kb: 300, pz: 5, fx: 'burst', c: VEN, sn: 'swing', sh: 2 }); } } return out; } },
  pplague: { hard: 1, ult: 1, name: '必殺 毒の大波', T: .8, tr: 0, end: 3.8, hits: () => [300, 550, 800].map((r, i) => ({ at: 1.6 + i * .6, lead: .6, k: 'ring', x: M.x, y: M.y, r, dm: 28, kb: 380, pz: 6, fx: 'ring', c: VEN, sn: 'cast', sh: 6 })).concat([{ at: 3.5, lead: .8, k: 'hit', as: 'gas', x: M.x, y: M.y, r: 150 * AR, fx: 'burst', c: VEN, sn: 'explode' }]) }, // 毒の大波: 毒の輪が3回広がり、最後に足元から毒の霧
});
MDEF.spider.nOld = 7;
// ===== 砂の大ワームの追加の技(2.14) =====
const SND = '#e8c88a';
SKFX.sand = d => { sandBurst(d.x, d.y, (d.r || 100) / 140); };
skDef('worm', {
  mgulp: { r: [100, 600], T: .8, end: 1.0, hits: (A, w) => [{ at: .8 * w, k: 'cone', x: M.x, y: M.y, a: M.a, R: 380 * AR, arc: .4, dm: 14, kb: 120, fx: 'cone', c: SND, sn: 'roll', sh: 4 }, { at: .8 * w + .5, lead: .5, k: 'hit', ...skFront(180), r: 100 * AR, dm: 34, kb: 440, fx: 'sand', sn: 'heavy', sh: 10 }] }, // 吸い込み: 砂ごと前を吸い込み、近くに来た相手に食らいつく
  mburrow: { r: [150, 800], T: .8, end: 1.3, hits: (A, w) => [250, 450, 650].map((D, i) => ({ at: .8 * w + .3 + i * .25, lead: .8 * w + .3, k: 'hit', ...skFront(D), r: 90 * AR, dm: 30, kb: 460, fx: 'sand', sn: 'crash', sh: 8 })) }, // 地中の三連突き: 潜った体の先が、前へ3回順に突き上がる
  mwide: { r: [0, 380], T: .75, end: .9, hits: (A, w) => [{ at: .75 * w + .12, k: 'cone', x: M.x, y: M.y, a: M.a, R: 260 * AR, arc: 1.4, dm: 26, kb: 420, fx: 'slash', c: SND, sn: 'bigswing' }] }, // 大うねり: 体を大きくうねらせて、前を広く薙ぐ
  mtailslam: { r: [0, 420], T: .8, tr: 1.5, end: .9, hits: (A, w) => [{ at: .8 * w + .1, k: 'hit', ...skFront(-220), r: 110 * AR, dm: 32, kb: 440, fx: 'sand', sn: 'crash', sh: 11 }] }, // しっぽ叩き: しっぽを高く持ち上げ、後ろへ叩きつける
  mpit: { r: [150, 900], T: .7, end: 1.3, step: (A, t, H) => { if (t < H.T + .2) { A.lx = cl(H.tx, 120, W - 120); A.ly = cl(H.ty, 120, FH - 120); } }, // 流砂: 相手の足元を流砂にして、足を取る
    hits: (A, w) => A.lx == null ? [] : [{ at: .7 * w + .9, lead: .7, k: 'hit', as: 'web', x: A.lx, y: A.ly, r: 130 * AR, fx: 'sand', sn: 'roll' }] },
  mslam2: { r: [100, 520], T: .9, end: 1.1, hits: (A, w) => [260, 400].map((D, i) => ({ at: .9 * w + .1 + i * .5, lead: i ? .45 : .9 * w + .1, k: 'hit', ...skFront(D), r: 110 * AR, dm: 32, kb: 440, fx: 'sand', sn: 'crash', sh: 12 })) }, // 叩きつけ二連: 体を振り上げて2回、だんだん遠くへ叩きつける
  // --- 上級だけ ---
  mwaves: { hard: 1, r: [0, 700], T: .8, end: 1.3, hits: (A, w) => [200, 400, 600].map((R, i) => ({ at: .8 * w + .1 + i * .3, lead: .8 * w + .1, k: 'cone', x: M.x, y: M.y, a: M.a, R: R * AR * .7 + 60, arc: .5, dm: 24, kb: 400, fx: 'cone', c: SND, sn: 'roll', sh: 5 })) }, // 砂津波: 前へ砂の波が3回、だんだん遠くまで押し寄せる(横へ逃げる)
  mgeysers: { hard: 1, r: [0, 800], T: .9, tr: 1, end: 1.6, hits: (A, w) => { const out = []; for (let k = 0; k < 2; k++) for (let i = 0; i < 6 + 6 * k; i++) out.push({ at: .9 * w + .3 + k * .45, lead: .9 * w + .3, k: 'hit', ...skFront(300 + 250 * k, 0, M.a + (i + k * .5) / (6 + 6 * k) * TAU), r: 70 * AR, dm: 28, kb: 420, fx: 'sand', sn: k ? 'stone' : 'crash', sh: 5 }); return out; } }, // 砂の間欠泉: まわりに砂の柱が2重の輪になって噴き出す
  mspit5: { hard: 1, r: [200, 1000], T: .7, end: 1.2, step: (A, t, H) => { if (t >= H.T && !A.sp) { A.sp = 1; const dd = Math.min(700, Math.max(300, H.d)), p = skFront(120); skStones([-.6, -.3, 0, .3, .6].map((o, i) => ({ ...skCl(M.x + Math.cos(M.a + o) * dd, M.y + Math.sin(M.a + o) * dd), d: i * .05 })), p.x, p.y, { low: 1 }); sfx('stone'); } } }, // 砂弾の扇: 口から砂のかたまりを扇の形に5つ吐く
  mswallow: { hard: 1, r: [200, 900], T: 1.2, tr: 3, end: 1.3, step: (A, t, H) => { if (t < H.T * .7) { A.lx = cl(H.tx, 120, W - 120); A.ly = cl(H.ty, 120, FH - 120); } if (t >= H.T && t < H.T + .3) { const u = (t - H.T) / .3; if (A.sx == null) { A.sx = M.x; A.sy = M.y; } M.x = A.sx + (A.lx - A.sx) * u * .7; M.y = A.sy + (A.ly - A.sy) * u * .7; } }, // 大口の丸のみ: 高く伸び上がり、口から相手めがけて倒れ込む
    hits: (A, w) => A.lx == null ? [] : [{ at: 1.2 * w + .3, lead: .8, k: 'hit', x: A.lx, y: A.ly, r: 150 * AR, dm: 46, kb: 520, fx: 'sand', sn: 'crash', sh: 16 }] },
  mtremor: { hard: 1, r: [150, 1100], T: 1.0, end: 1.8, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 200, W - 200); A.ly = cl(H.ty, 200, FH - 200); } }, // 地鳴り: 体で地面を揺らし、相手のまわりが格子の形に順に盛り上がる
    hits: (A, w) => { if (A.lx == null) return []; const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if ((i + j + 2) % 2) continue; out.push({ at: 1.0 * w + .3, lead: 1.0 * w + .3, k: 'hit', ...skCl(A.lx + i * 210, A.ly + j * 210), r: 85 * AR, dm: 28, kb: 420, fx: 'sand', sn: 'crash', sh: 6 }); }
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!((i + j + 2) % 2)) continue; out.push({ at: 1.0 * w + .85, lead: .5, k: 'hit', ...skCl(A.lx + i * 210, A.ly + j * 210), r: 85 * AR, dm: 28, kb: 420, fx: 'sand', sn: 'crash', sh: 6 }); } return out; } },
  mlash: { hard: 1, r: [0, 450], T: .7, tr: 1.5, end: 1.2, hits: (A, w) => [Math.PI, Math.PI + .8, Math.PI - .8].map((o, i) => ({ at: .7 * w + .1 + i * .3, lead: i ? .28 : .7 * w + .1, k: 'hit', ...skFront(230, 0, M.a + o), r: 100 * AR, dm: 26, kb: 400, fx: 'sand', sn: 'crash', sh: 7 })) }, // 尾の連打: しっぽで後ろと左右を3回叩く
  // --- 上級だけの必殺 ---
  mcircle: { hard: 1, ult: 1, name: '必殺 地中大回遊', T: .8, tr: 0, end: 4.4, step: (A, t, H) => { if (t < .8) { A.lx = cl(H.tx, 450, W - 450); A.ly = cl(H.ty, 450, FH - 450); } A.sink = t > .8 && t < 3.9 ? 1 : 0; // 地中大回遊: 砂に潜って相手のまわりを大きく一回りし、通った所から8回突き上げ、最後に真ん中から現れる
      if (t > .8 && t < 3.6 && A.lx != null) { const a = (t - .8) / 2.8 * TAU; M.x = A.lx + Math.cos(a) * 420; M.y = A.ly + Math.sin(a) * 420; } else if (t >= 3.6 && A.lx != null) { M.x = A.lx; M.y = A.ly; } },
    hits: (A, w) => { if (A.lx == null) return []; const out = Array.from({ length: 8 }, (_, i) => { const a = (i + 1) / 8 * TAU * .96; return { at: .8 + (i + 1) / 8 * 2.8 * .96, lead: .5, k: 'hit', ...skCl(A.lx + Math.cos(a) * 420, A.ly + Math.sin(a) * 420), r: 95 * AR, dm: 30, kb: 440, fx: 'sand', sn: 'crash', sh: 8 }; });
      out.push({ at: 4.0, lead: .7, k: 'hit', x: A.lx, y: A.ly, r: 150 * AR, dm: 46, kb: 560, fx: 'sand', sn: 'explode', sh: 18 }); return out; } },
  mtwister: { hard: 1, ult: 1, name: '必殺 砂の竜巻', T: 1.0, tr: 0, end: 3.6, hits: () => { const out = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) out.push({ at: 1.4 + k * .3, lead: .5, k: 'hit', ...skFront(150 + k * 140, 0, M.a + i * Math.PI / 2 + k * .38), r: 85 * AR, dm: 28, kb: 420, fx: 'sand', sn: k % 2 ? 'roll' : 'stone', sh: 4 }); return out; } }, // 砂の竜巻: 4本の砂の竜巻が、うずを巻きながら外へ広がる
});
MDEF.worm.nOld = 6;
// ===== 闇の騎士の追加の技(2.15)。紅い大剣 =====
skDef('dknight', {
  nkcleave: { r: [0, 360], T: .95, end: 1.0, step: (A, t, H) => { if (t >= H.T - .04 && t < H.T + .08) H.fwd(600); }, // 大剣の叩き割り: 紅い大剣を頭上から地面ごと叩き割る
    hits: (A, w) => [{ at: .95 * w + .06, k: 'hit', ...skFront(190), r: 120 * AR, dm: 36, kb: 480, fx: 'crack', c: RED, sn: 'crash', sh: 14 }] },
  nkspin: { r: [0, 340], T: .8, end: .9, hits: (A, w) => [{ at: .8 * w + .15, k: 'hit', x: M.x, y: M.y, r: 210 * AR, dm: 30, kb: 440, fx: 'ring', c: RED, sn: 'bigswing' }] }, // 紅の大回転: 大剣を水平に構えて一回転
  nkcrescent: { r: [150, 800], T: .85, end: 1.0, hits: (A, w) => [260, 520].map((D, i) => { const c = skFront(D), px = -Math.sin(M.a) * (200 + i * 60), py = Math.cos(M.a) * (200 + i * 60); return { at: .85 * w + .1 + i * .18, lead: .85 * w + .1, k: 'seg', x: c.x - px, y: c.y - py, x2: c.x + px, y2: c.y + py, r: 50 * AR, dm: 30, kb: 420, fx: 'line', c: RED, sn: 'bigswing' }; }) }, // 紅の三日月: 斬撃が三日月になって前へ飛ぶ(2つ目は遠く広い)
  nkstep: { r: [150, 800], T: .5, tr: 0, end: 1.0, step: (A, t, H) => { if (t < H.T) { H.turn(H.toP, 3 * H.f); A.lx = cl(H.tx, 120, W - 120); A.ly = cl(H.ty, 120, FH - 120); } // 影踏み斬り: 闇に消え、相手の横に現れて斬る
      A.fade = t > H.T && t < H.T + .45; if (t >= H.T + .4 && !A.mv) { A.mv = 1; const b = Math.atan2(A.ly - M.y, A.lx - M.x) + (Math.random() < .5 ? 1.57 : -1.57); M.x = cl(A.lx + Math.cos(b) * 240, 80, W - 80); M.y = cl(A.ly + Math.sin(b) * 240, 80, FH - 80); M.a = Math.atan2(A.ly - M.y, A.lx - M.x); } },
    hits: (A, w) => A.t > .5 * w + .42 ? [{ at: .5 * w + .8, lead: .38, k: 'cone', x: M.x, y: M.y, a: M.a, R: 230 * AR, arc: .9, dm: 32, kb: 420, fx: 'slash', c: RED, sn: 'bigswing' }] : [] },
  nkgrip: { r: [200, 900], T: .7, end: 1.2, step: (A, t, H) => { if (t < H.T + .2) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }, // 闇の手: 足元から闇の手がつかみ(動けない)、そこへ大剣を突き出す
    hits: (A, w) => { if (A.lx == null) return []; const p = skFront(80), a = Math.atan2(A.ly - M.y, A.lx - M.x), L = Math.hypot(A.lx - M.x, A.ly - M.y) + 60; return [{ at: .7 * w + .7, lead: .5, k: 'hit', as: 'web', x: A.lx, y: A.ly, r: 90 * AR, fx: 'burst', c: '#602030', sn: 'cast' }, { at: .7 * w + 1.15, lead: .4, k: 'seg', x: p.x, y: p.y, x2: M.x + Math.cos(a) * L, y2: M.y + Math.sin(a) * L, r: 45 * AR, dm: 34, kb: 460, fx: 'line', c: RED, sn: 'pierce' }]; } },
  nkback: { r: [0, 420], T: .55, tr: 0, end: .8, hits: (A, w) => [{ at: .55 * w + .08, k: 'cone', x: M.x, y: M.y, a: M.a + Math.PI, R: 230 * AR, arc: 1.2, dm: 30, kb: 440, fx: 'slash', c: RED, sn: 'bigswing' }] }, // 振り返り斬り: 振り向きざまに後ろを大きく斬る
  // --- 上級だけ ---
  nkfour: { hard: 1, r: [0, 400], T: .6, end: 2.0, step: (A, t, H) => { const u = t - H.T; if ((u > -.05 && u < .05) || (u > .4 && u < .5)) H.fwd(700); if (u > .2 && u < .35 || u > .6 && u < .75) H.turn(H.toP, 3); }, // 紅蓮四段: 斬る・突く・回る・叩き割る の4段
    hits: (A, w) => { const T = .6 * w, p = skFront(60), q = skFront(430); return [{ at: T + .06, lead: T + .06, k: 'cone', x: M.x, y: M.y, a: M.a, R: 210 * AR, arc: .9, dm: 24, kb: 300, fx: 'slash', c: RED, sn: 'bigswing' }, { at: T + .5, lead: .4, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 45 * AR, dm: 26, kb: 340, fx: 'line', c: RED, sn: 'pierce' },
      { at: T + .95, lead: .4, k: 'hit', x: M.x, y: M.y, r: 190 * AR, dm: 26, kb: 360, fx: 'ring', c: RED, sn: 'bigswing' }, { at: T + 1.5, lead: .5, k: 'hit', ...skFront(180), r: 130 * AR, dm: 36, kb: 500, fx: 'crack', c: RED, sn: 'crash', sh: 14 }]; } },
  nkrift: { hard: 1, r: [200, 1000], T: .8, end: 1.3, step: (A, t, H) => { if (t < H.T) { A.lx = H.tx; A.ly = H.ty; } }, // 次元の裂け目: 相手のまわりを横切る紅い裂け目が3本、順に開く
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(A.ly - M.y, A.lx - M.x), c = Math.cos(b), s = Math.sin(b); return [-180, 0, 180].map((o, i) => { const ox = A.lx + c * o, oy = A.ly + s * o; return { at: .8 * w + .3 + i * .2, lead: .8 * w + .3, k: 'seg', x: ox - s * 450, y: oy + c * 450, x2: ox + s * 450, y2: oy - c * 450, r: 40 * AR, dm: 28, kb: 380, fx: 'line', c: RED, sn: 'swing' }; }); } },
  nkclones: { hard: 1, r: [150, 1000], T: .7, end: 1.3, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } A.fade = t > H.T && t < H.T + .9; }, // 闇の分身斬り: 闇の分身3体が、三方から相手を斬り抜ける
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(M.y - A.ly, M.x - A.lx); return [0, 1, 2].map(i => { const a = b + i * TAU / 3; return { at: .7 * w + .45 + i * .2, lead: .7 * w + .45, k: 'seg', x: A.lx + Math.cos(a) * 450, y: A.ly + Math.sin(a) * 450, x2: A.lx - Math.cos(a) * 200, y2: A.ly - Math.sin(a) * 200, r: 55 * AR, dm: 30, kb: 420, fx: 'line', c: RED, sn: 'bigswing' }; }); } },
  nkblood: { hard: 1, r: [200, 1000], T: .8, end: 1.5, step: (A, t, H) => { if (t < H.T) { A.lx = H.tx; A.ly = H.ty; } }, // 血の柱の列: 相手の足元から、左右へ血の柱が広がる
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(A.ly - M.y, A.lx - M.x), s = Math.sin(b), c = Math.cos(b); return [0, 1, -1, 2, -2].map((k, i) => ({ at: .8 * w + .35 + Math.abs(k) * .2, lead: .8 * w + .35, k: 'hit', ...skCl(A.lx - s * k * 180, A.ly + c * k * 180), r: 90 * AR, dm: 30, kb: 420, fx: 'fire', c: RED, sn: 'explode', sh: 7 })); } },
  nkvoid: { hard: 1, r: [100, 700], T: .8, end: 1.3, hits: (A, w) => { const p = skFront(320); return [{ at: .8 * w + .4, lead: .8 * w + .4, k: 'hit', ...p, r: 80 * AR, dm: 30, kb: 360, fx: 'burst', c: '#602030', sn: 'cast' }, { at: .8 * w + .95, lead: .5, k: 'ring', ...p, r: 230, dm: 32, kb: 460, fx: 'ring', c: RED, sn: 'explode', sh: 10 }]; } }, // 虚無の球: 前に闇の球を置き、縮んでから輪になって弾ける
  nkjudge: { hard: 1, r: [250, 1000], T: .8, end: 1.6, step: (A, t, H) => { const J = .7; if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); A.sx = M.x; A.sy = M.y; } else if (t < H.T + J) { const u = (t - H.T) / J; M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 260; M.air = M.jz > 150 ? 1 : 0; } else { M.jz = 0; M.air = 0; } }, // 紅月の断罪: 跳んで叩き割り、着地から4方向へ紅い斬撃が走る
    hits: (A, w) => A.lx == null ? [] : [{ at: .8 * w + .7, lead: .8 * w + .7, k: 'hit', x: A.lx, y: A.ly, r: 140 * AR, dm: 38, kb: 500, fx: 'crack', c: RED, sn: 'crash', sh: 16 }].concat([0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4; return { at: .8 * w + 1.05, lead: .4, k: 'seg', x: A.lx + Math.cos(a) * 120, y: A.ly + Math.sin(a) * 120, x2: A.lx + Math.cos(a) * 520, y2: A.ly + Math.sin(a) * 520, r: 40 * AR, dm: 26, kb: 380, fx: 'line', c: RED, sn: 'swing' }; })) },
  // --- 上級だけの必殺 ---
  nkredmoon: { hard: 1, ult: 1, name: '必殺 紅い月蝕', T: 1.0, tr: 1, end: 4.2, step: (A, t, H) => { if (t < 1.0) { A.lx = cl(H.tx, 300, W - 300); A.ly = cl(H.ty, 300, FH - 300); } }, // 紅い月蝕: 紅い月が昇り、相手のまわりを10本の紅い斬撃が次々と横切る
    hits: (A, w) => { if (A.lx == null) return []; return Array.from({ length: 10 }, (_, i) => { const a = i * .63, o = (i % 3 - 1) * 150, ox = A.lx - Math.sin(a) * o, oy = A.ly + Math.cos(a) * o; return { at: 1.4 + i * .25, lead: .6, k: 'seg', x: ox - Math.cos(a) * 600, y: oy - Math.sin(a) * 600, x2: ox + Math.cos(a) * 600, y2: oy + Math.sin(a) * 600, r: 45 * AR, dm: 30, kb: 400, fx: 'line', c: RED, sn: 'bigswing', sh: 5 }; }); } },
  nkblades: { hard: 1, ult: 1, name: '必殺 千の紅刃', T: 1.0, tr: 1, end: 4.4, step: (A, t, H) => { if (t < 1.0) { A.lx = cl(H.tx, 300, W - 300); A.ly = cl(H.ty, 300, FH - 300); } }, // 千の紅刃: 紅い刃の列が横から順に降ってくる。列ごとに1か所だけすき間があり、すき間は斜めに動く
    hits: (A, w) => { if (A.lx == null) return []; const out = []; for (let k = 0; k < 7; k++) { const g = (k + 1) % 5; for (let j = 0; j < 5; j++) { if (j === g) continue; out.push({ at: 1.4 + k * .4, lead: .55, k: 'hit', ...skCl(A.lx - 540 + 180 * k, A.ly - 360 + 180 * j), r: 70 * AR, dm: 30, kb: 380, fx: 'burst', c: RED, sn: 'stone', sh: 3 }); } } return out; } },
});
MDEF.dknight.nOld = 6;
// ===== 氷の巨大熊の追加の技(2.16)。as:'freeze' は当たると凍る =====
const ICE = '#9ae8ff';
SKFX.iceb = d => { iceBurst(d.x, d.y, (d.r || 100) / 120); };
skDef('bear', {
  broll: { r: [250, 900], T: .8, end: 1.0, step: (A, t, H) => { const L = 650; if (t < H.T) { A.lx = M.x + Math.cos(M.a) * L; A.ly = M.y + Math.sin(M.a) * L; } else if (t < H.T + .6) H.fwd(L / .6); }, // 丸まり転がり: 体を丸めて、まっすぐ転がってくる
    hits: (A, w) => { if (A.lx == null) return []; const L = 650, c = Math.cos(M.a), s = Math.sin(M.a), sx = A.lx - c * L, sy = A.ly - s * L, T = .8 * w; return [0, 1, 2].map(i => ({ at: T + (i + .5) / 3 * .6, lead: T + (i + .5) / 3 * .6, k: 'seg', x: sx + c * L * i / 3, y: sy + s * L * i / 3, x2: sx + c * L * (i + 1) / 3, y2: sy + s * L * (i + 1) / 3, r: 90 * AR, dm: 30, kb: 460, sn: 'roll', sh: 6 })); } },
  bclap: { r: [0, 340], T: .8, end: .9, hits: (A, w) => [{ at: .8 * w + .08, k: 'hit', ...skFront(200), r: 100 * AR, dm: 34, kb: 440, fx: 'iceb', sn: 'crash', sh: 10 }] }, // 両腕挟み: 立ち上がって、両方の前脚で前を挟み潰す
  bfan: { r: [150, 650], T: .85, end: 1.0, hits: (A, w) => [-.6, -.3, 0, .3, .6].map((o, i) => ({ at: .85 * w + .15 + Math.abs(i - 2) * .08, lead: .85 * w + .15, k: 'hit', ...skFront(320, 0, M.a + o), r: 65 * AR, dm: 28, kb: 380, fx: 'iceb', sn: 'stone', sh: 5 })) }, // 氷柱の扇: 地面を叩くと、前に扇の形で氷柱が5本突き出る
  bswipe2: { r: [0, 360], T: .65, end: 1.0, hits: (A, w) => [-.3, .3].map((o, i) => ({ at: .65 * w + .06 + i * .4, lead: i ? .35 : .65 * w + .06, k: 'cone', x: M.x, y: M.y, a: M.a + o, R: 230 * AR, arc: .9, dm: 26, kb: 380, fx: 'slash', c: ICE, sn: 'bigswing' })) }, // 往復なぎ払い: 前脚で左から右、右から左へ2回払う
  bbelly: { r: [100, 380], T: .9, end: 1.2, hits: (A, w) => [{ at: .9 * w + .12, k: 'hit', ...skFront(160), r: 150 * AR, dm: 36, kb: 500, fx: 'dust', c: '#e8f6ff', sn: 'crash', sh: 16 }] }, // 腹打ち: 立ち上がって、前へ腹から倒れ込む
  bfrostball: { r: [200, 900], T: .75, end: 1.1, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }, // 凍てつく吐息弾: 冷気の玉を吐きつける(当たると凍る)
    hits: (A, w) => A.lx == null ? [] : [{ at: .75 * w + .35, lead: .75 * w + .35, k: 'hit', as: 'freeze', x: A.lx, y: A.ly, r: 90 * AR, fx: 'ice', sn: 'cast' }] },
  bshake: { r: [0, 500], T: .9, tr: 0, end: 1.0, hits: (A, w) => Array.from({ length: 8 }, (_, i) => ({ at: .9 * w + .1, lead: .9 * w + .1, k: 'hit', ...skFront(280, 0, M.a + i / 8 * TAU), r: 60 * AR, dm: 24, kb: 360, fx: 'iceb', sn: i ? 'stone' : 'crash', sh: 6 })) }, // 体震い: 体をぶるぶる震わせ、背中の氷のかけらを8方向へ飛ばす
  // --- 上級だけ ---
  bavalanche: { hard: 1, r: [100, 800], T: 1.3, end: 1.1, hits: (A, w) => [{ at: 1.3 * w + .1, lead: 1.3 * w + .1, k: 'cone', x: M.x, y: M.y, a: M.a, R: 420 * AR, arc: .6, dm: 42, kb: 560, fx: 'cone', c: '#e8f6ff', sn: 'explode', sh: 16 }] }, // 雪崩: 立ち上がって吠え、前に雪崩を起こす
  bleap: { hard: 1, r: [250, 1000], T: .8, end: 1.3, step: (A, t, H) => { const J = .7; if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); A.sx = M.x; A.sy = M.y; } else if (t < H.T + J) { const u = (t - H.T) / J; M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 220; M.air = M.jz > 150 ? 1 : 0; } else { M.jz = 0; M.air = 0; } }, // 跳び叩き: 跳んで両腕で叩きつけ、氷の輪が広がる
    hits: (A, w) => A.lx == null ? [] : [{ at: .8 * w + .7, lead: .8 * w + .7, k: 'hit', x: A.lx, y: A.ly, r: 140 * AR, dm: 38, kb: 500, fx: 'iceb', sn: 'crash', sh: 16 }, { at: .8 * w + 1.05, lead: .4, k: 'ring', x: A.lx, y: A.ly, r: 320, dm: 24, kb: 380, fx: 'ring', c: ICE, sn: 'stone' }] },
  bzigzag: { hard: 1, r: [200, 1000], T: .8, end: 1.4, step: (A, t, H) => { if (t < H.T) { A.lx = H.tx; A.ly = H.ty; } }, // 氷柱の道: ジグザグに氷柱が相手の方へ走る
    hits: (A, w) => { if (A.lx == null) return []; const D = cl(Math.hypot(A.lx - M.x, A.ly - M.y), 350, 950), a = Math.atan2(A.ly - M.y, A.lx - M.x); return Array.from({ length: 8 }, (_, i) => ({ at: .8 * w + .2 + i * .1, lead: .6 + i * .1, k: 'hit', ...skFront(140 + i * (D - 40) / 7, (i % 2 ? 1 : -1) * 110, a), r: 70 * AR, dm: 28, kb: 400, fx: 'iceb', sn: 'stone', sh: 4 })); } },
  bclaws: { hard: 1, r: [150, 800], T: .8, end: 1.3, hits: (A, w) => [[150, -1], [300, 1], [450, -1], [220, 1], [380, -1], [520, 1]].map(([D, s], i) => { const c = skFront(D), a = M.a + s * .9, ca = Math.cos(a), sa = Math.sin(a); return { at: .8 * w + .1 + i * .1, lead: .8 * w + .1, k: 'seg', x: c.x - ca * 160, y: c.y - sa * 160, x2: c.x + ca * 160, y2: c.y + sa * 160, r: 30 * AR, dm: 24, kb: 340, fx: 'line', c: ICE, sn: 'swing', sh: 3 }; }) }, // 氷の爪の嵐: 前の地面に、氷の爪あとが6本、次々と刻まれる
  bfreezer: { hard: 1, r: [200, 1000], T: .8, end: 1.6, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 220, W - 220); A.ly = cl(H.ty, 220, FH - 220); } }, // 凍結の輪: 相手を囲む8つの冷気が凍らせ、最後に真ん中を叩く
    hits: (A, w) => A.lx == null ? [] : Array.from({ length: 8 }, (_, i) => ({ at: .8 * w + .4, lead: .8 * w + .4, k: 'hit', as: 'freeze', ...skCl(A.lx + Math.cos(i / 8 * TAU) * 210, A.ly + Math.sin(i / 8 * TAU) * 210), r: 60 * AR, fx: 'ice', sn: 'cast' })).concat([{ at: .8 * w + 1.0, lead: .55, k: 'hit', x: A.lx, y: A.ly, r: 100 * AR, dm: 36, kb: 460, fx: 'iceb', sn: 'crash', sh: 12 }]) },
  bsnowball: { hard: 1, r: [150, 1000], T: .9, end: 1.5, hits: (A, w) => Array.from({ length: 8 }, (_, i) => ({ at: .9 * w + .1 + i * .1, lead: .9 * w + .1 + i * .1, k: 'hit', ...skFront(140 + i * 110), r: 100 * AR, dm: 30, kb: 460, sn: i ? 'roll' : 'heavy', sh: 4, fx: i % 2 ? 'dust' : null, c: '#e8f6ff' })) }, // 大雪玉: 大きな雪玉を作って、前へ転がす
  bquake3: { hard: 1, r: [0, 750], T: .7, tr: 1, end: 1.4, hits: (A, w) => [250, 450, 650].map((r, i) => ({ at: .7 * w + .1 + i * .45, lead: i ? .45 : .7 * w + .1, k: 'ring', x: M.x, y: M.y, r, dm: 26, kb: 400, fx: 'ring', c: ICE, sn: 'crash', sh: 10 })) }, // 地響き: 立ち上がって3回踏み鳴らし、だんだん大きな揺れの輪
  // --- 上級だけの必殺 ---
  biceberg: { hard: 1, ult: 1, name: '必殺 氷山落とし', T: 1.0, tr: 1, end: 4.0, step: (A, t, H) => { if (t < 1.0) { A.lx = cl(H.tx, 400, W - 400); A.ly = cl(H.ty, 400, FH - 400); } }, // 氷山落とし: 空から大きな氷山が、相手のまわりの4か所に落ち、最後に真ん中へ
    hits: (A, w) => A.lx == null ? [] : [[-1, -1], [1, 1], [1, -1], [-1, 1], [0, 0]].map(([i, j], k) => ({ at: 1.6 + k * .5, lead: .8, k: 'hit', ...skCl(A.lx + i * 300, A.ly + j * 300), r: 150 * AR, dm: 42, kb: 520, fx: 'iceb', sn: 'explode', sh: 14 })) },
  bsilver: { hard: 1, ult: 1, name: '必殺 白銀の嵐', T: 1.0, tr: 0, end: 4.4, step: (A, t, H) => { if (t < 1.0) { A.lx = H.tx; A.ly = H.ty; } }, // 白銀の嵐: 横一直線の吹雪の帯が5回、ずれながら吹き抜ける(帯のすき間へ)
    hits: (A, w) => { if (A.lx == null) return []; const out = []; for (let k = 0; k < 5; k++) for (let j = -3; j <= 3; j++) { const y = A.ly + j * 300 + (k % 2) * 150; if (y < 40 || y > FH - 40) continue; out.push({ at: 1.6 + k * .55, lead: .5, k: 'seg', x: A.lx - 1000, y, x2: A.lx + 1000, y2: y, r: 55 * AR, dm: 26, kb: 340, fx: 'line', c: 'ice', sn: 'swing', sh: 3 }); } return out; } },
});
MDEF.bear.nOld = 7;
// ===== 雷の大鷲の追加の技(2.17) =====
const YEL = '#ffe45a';
skDef('eagle', {
  etalon: { r: [0, 340], T: .6, end: 1.0, step: (A, t, H) => { M.jz = t < H.T + .8 ? 40 : Math.max(0, 40 - (t - H.T - .8) * 200); const u = t - H.T; if ((u > -.05 && u < .05) || (u > .4 && u < .5)) H.fwd(700); }, // 爪の連撃: 低く飛びながら、両脚の爪で2回つかみかかる
    hits: (A, w) => [0, .45].map(o => ({ at: .6 * w + .05 + o, lead: o ? .4 : .6 * w + .05, k: 'hit', ...skFront(170), r: 85 * AR, dm: 26, kb: 340, fx: 'burst', c: YEL, sn: 'heavy', sh: 5 })) },
  ewingcut: { r: [0, 380], T: .7, end: .9, hits: (A, w) => [{ at: .7 * w + .1, k: 'cone', x: M.x, y: M.y, a: M.a, R: 240 * AR, arc: 1.2, dm: 28, kb: 400, fx: 'slash', c: YEL, sn: 'bigswing' }] }, // 翼の刃: 片方の翼を刃のように前へ大きく振る
  eline: { r: [150, 900], T: .8, end: .9, hits: (A, w) => { const p = skFront(80), q = skFront(950); return [{ at: .8 * w + .12, lead: .8 * w + .12, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 45 * AR, dm: 30, kb: 380, fx: 'line', c: YEL, sn: 'thunder', sh: 8 }]; } }, // 雷の線: 前へまっすぐ地面を雷が走る
  efeather: { r: [150, 700], T: .75, end: 1.0, hits: (A, w) => [-.6, -.3, 0, .3, .6, 0].map((o, i) => ({ at: .75 * w + .1 + i * .07, lead: .75 * w + .1, k: 'hit', ...skFront(i === 5 ? 560 : 350, 0, M.a + o), r: 60 * AR, dm: 22, kb: 300, fx: 'burst', c: YEL, sn: 'swing', sh: 3 })) }, // 羽根の雨: 雷をまとった羽根を扇の形に飛ばす
  eswoop: { r: [200, 900], T: .8, end: 1.0, step: (A, t, H) => { if (t < H.T) { const L = cl(H.d + 220, 450, 1000); A.lx = M.x + Math.cos(M.a) * L; A.ly = M.y + Math.sin(M.a) * L; M.jz = 120 * t / H.T; } else if (t < H.T + .5) { if (A.L == null) A.L = Math.hypot(A.lx - M.x, A.ly - M.y); H.fwd(A.L / .5); M.jz = 30; } else M.jz = Math.max(0, M.jz - H.dt * 200); }, // 急降下かすめ: 舞い上がり、相手をかすめて地面すれすれを駆け抜ける
    hits: (A, w) => { if (A.lx == null) return []; const L = A.L ?? Math.hypot(A.lx - M.x, A.ly - M.y), c = Math.cos(M.a), s = Math.sin(M.a), sx = A.lx - c * L, sy = A.ly - s * L, T = .8 * w; return [0, 1].map(i => ({ at: T + (i + .5) / 2 * .5, lead: T + (i + .5) / 2 * .5, k: 'seg', x: sx + c * L * i / 2, y: sy + s * L * i / 2, x2: sx + c * L * (i + 1) / 2, y2: sy + s * L * (i + 1) / 2, r: 80 * AR, dm: 30, kb: 440, sn: 'swing', sh: 5 })); } },
  eclap: { r: [0, 330], T: .8, end: .9, hits: (A, w) => [{ at: .8 * w + .08, k: 'hit', x: M.x, y: M.y, r: 200 * AR, dm: 30, kb: 420, fx: 'bolt', sn: 'thunder', sh: 10 }] }, // 雷鳴: 頭の上で翼を打ち合わせ、まわりに雷を鳴らす
  etwin: { r: [150, 1000], T: .7, end: 1.2, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 120, W - 120); A.ly = cl(H.ty, 120, FH - 120); } }, // 双雷: 相手の左右に雷が落ち、少しして真ん中にも落ちる
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(A.ly - M.y, A.lx - M.x); return [1, -1].map(sg => ({ at: .7 * w + .5, lead: .7 * w + .5, k: 'hit', ...skCl(A.lx - Math.sin(b) * 170 * sg, A.ly + Math.cos(b) * 170 * sg), r: 85 * AR, dm: 30, kb: 400, fx: 'bolt', sn: 'thunder', sh: 6 })).concat([{ at: .7 * w + .85, lead: .35, k: 'hit', x: A.lx, y: A.ly, r: 85 * AR, dm: 30, kb: 400, fx: 'bolt', sn: 'thunder', sh: 8 }]); } },
  // --- 上級だけ ---
  ecross: { hard: 1, r: [150, 1000], T: .8, end: 1.4, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 120, W - 120); A.ly = cl(H.ty, 120, FH - 120); } }, // 雷の十字: 相手の足元から十字の形に雷が広がる
    hits: (A, w) => { if (A.lx == null) return []; const out = [{ at: .8 * w + .3, lead: .8 * w + .3, k: 'hit', x: A.lx, y: A.ly, r: 75 * AR, dm: 30, kb: 400, fx: 'bolt', sn: 'thunder', sh: 6 }];
      for (let j = 1; j <= 2; j++) for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2; out.push({ at: .8 * w + .3 + j * .18, lead: .8 * w + .3, k: 'hit', ...skCl(A.lx + Math.cos(a) * 170 * j, A.ly + Math.sin(a) * 170 * j), r: 70 * AR, dm: 28, kb: 380, fx: 'bolt', sn: 'thunder', sh: 4 }); } return out; } },
  edive3: { hard: 1, r: [200, 1000], T: .6, tr: 0, end: 2.3, step: (A, t, H) => { const u = t - H.T; if (u < 0) { H.turn(H.toP, 4); M.jz = 200 * t / H.T; return; } // 三連急降下: 3回、真上から急降下して爪で襲う
      const i = Math.min(2, Math.floor(u / .65)), v = u - i * .65; if (A.ci !== i) { A.ci = i; A.sx = M.x; A.sy = M.y; } if (v < .3) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); M.jz = 200; A.sx = M.x; A.sy = M.y; } else if (v < .5) { const q = (v - .3) / .2; M.x = A.sx + (A.lx - A.sx) * q; M.y = A.sy + (A.ly - A.sy) * q; M.jz = 200 * (1 - q); } else M.jz = Math.min(200, (v - .5) * 1400); M.air = M.jz > 150 ? 1 : 0; },
    hits: (A, w) => A.lx == null ? [] : [0, 1, 2].map(i => ({ at: .6 * w + i * .65 + .5, lead: .2, k: 'hit', x: A.lx, y: A.ly, r: 100 * AR, dm: 30, kb: 420, fx: 'bolt', sn: 'crash', sh: 9 })) },
  estatic: { hard: 1, r: [0, 650], T: .8, end: 1.0, hits: (A, w) => [0, .45].map(o => ({ at: .8 * w + o, lead: o ? .4 : .8 * w, k: 'cone', x: M.x, y: M.y, a: M.a, R: 400 * AR, arc: .55, dm: 26, kb: 480, fx: 'cone', c: YEL, sn: 'thunder', sh: 6 })) }, // 帯電の羽ばたき: 雷をまとった翼で2回、前へ突風を送る
  echain: { hard: 1, r: [200, 1000], T: .7, end: 1.2, step: (A, t, H) => { if (t < H.T) { A.lx = H.tx; A.ly = H.ty; } }, // 連鎖雷: 大鷲から相手まで、ジグザグに雷がつながる
    hits: (A, w) => { if (A.lx == null) return []; const D = cl(Math.hypot(A.lx - M.x, A.ly - M.y), 300, 950), a = Math.atan2(A.ly - M.y, A.lx - M.x); return Array.from({ length: 7 }, (_, i) => ({ at: .7 * w + .3 + i * .07, lead: .7 * w + .3, k: 'hit', ...skFront(120 + i * (D - 20) / 6, (i % 2 ? 1 : -1) * 80, a), r: 65 * AR, dm: 26, kb: 360, fx: 'bolt', sn: i % 2 ? 'thunder' : null, sh: 3 })); } },
  ering: { hard: 1, r: [0, 600], T: .7, tr: 1, end: 1.4, hits: (A, w) => Array.from({ length: 8 }, (_, i) => ({ at: .7 * w + .2 + i * .1, lead: .7 * w + .2, k: 'hit', ...skFront(300, 0, M.a + i / 8 * TAU), r: 75 * AR, dm: 28, kb: 400, fx: 'bolt', sn: 'thunder', sh: 4 })) }, // 雷の円陣: 大鷲のまわりを一回りするように、8か所へ順に雷が落ちる
  etornado: { hard: 1, r: [150, 900], T: .8, end: 1.8, hits: (A, w) => Array.from({ length: 6 }, (_, i) => ({ at: .8 * w + .2 + i * .18, lead: .8 * w + .2 + i * .18, k: 'hit', ...skFront(160 + i * 130, Math.sin(i * 1.3) * 60), r: 100 * AR, dm: 24, kb: 420, fx: 'dust', c: '#fff6c0', sn: 'roll', sh: 3 })) }, // 竜巻: 羽ばたきで竜巻を起こし、前へうねりながら進ませる
  estorm2: { hard: 1, r: [200, 1100], T: .9, end: 1.6, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 200, W - 200); A.ly = cl(H.ty, 200, FH - 200); } }, // 雷雲: 相手の上に雷雲を呼び、まわりへ5回雷を落とす
    hits: (A, w) => A.lx == null ? [] : [[0, 0], [200, 60], [-150, 170], [-120, -190], [180, -160]].map(([ox, oy], i) => ({ at: .9 * w + .35 + i * .15, lead: .7, k: 'hit', ...skCl(A.lx + ox, A.ly + oy), r: 80 * AR, dm: 28, kb: 400, fx: 'bolt', sn: 'thunder', sh: 5 })) },
  // --- 上級だけの必殺 ---
  ediag: { hard: 1, ult: 1, name: '必殺 天の雷網', T: 1.0, tr: 0, end: 4.4, step: (A, t, H) => { M.jz = t < 4 ? Math.min(1, t) * 160 : Math.max(0, 160 - (t - 4) * 400); if (t < 1.0) { A.lx = cl(H.tx, 450, W - 450); A.ly = cl(H.ty, 450, FH - 450); } }, // 天の雷網: 斜めの列になった雷が、端から端へ波のように落ちていく
    hits: (A, w) => { if (A.lx == null) return []; const out = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) out.push({ at: 1.5 + (i + j) * .3, lead: .5, k: 'hit', ...skCl(A.lx + (i - 2) * 200, A.ly + (j - 2) * 200), r: 80 * AR, dm: 28, kb: 380, fx: 'bolt', sn: j ? null : 'thunder', sh: 3 }); return out; } },
  ejudge: { hard: 1, ult: 1, name: '必殺 天空の裁き', T: 1.0, tr: 0, end: 4.4, step: (A, t, H) => { M.jz = t < 4 ? Math.min(1, t) * 200 : Math.max(0, 200 - (t - 4) * 500); const c = (t - 1.0) % 1.0; if (t > 1.0 && t < 3.8 && c > .15 && c < .4) { A.lx = cl(H.tx, 300, W - 300); A.ly = cl(H.ty, 300, FH - 300); } }, // 天空の裁き: 大きな雷が3回、相手を追って落ち、落ちるたびにまわりへ小さな雷が4つ
    hits: (A, w) => { if (A.lx == null) return []; const out = []; for (let i = 0; i < 3; i++) { const at = 2.0 + i; out.push({ at, lead: .55, k: 'hit', x: A.lx, y: A.ly, r: 150 * AR, dm: 42, kb: 500, fx: 'bolt', sn: 'explode', sh: 16 }); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + i * .4; out.push({ at: at + .12, lead: .3, k: 'hit', ...skCl(A.lx + Math.cos(a) * 330, A.ly + Math.sin(a) * 330), r: 70 * AR, dm: 26, kb: 360, fx: 'bolt', sn: 'thunder', sh: 4 }); } } return out; } },
});
MDEF.eagle.nOld = 7;
// ===== 氷の女王の追加の技(2.18) =====
const QIC = '#9adfff';
skDef('iceq', {
  qshards: { r: [150, 750], T: .7, end: .9, hits: (A, w) => [-.35, 0, .35].map((o, i) => { const a = M.a + o, p = skFront(80, 0, a), q = skFront(700, 0, a); return { at: .7 * w + .1 + i * .06, lead: .7 * w + .1, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 30 * AR, dm: 24, kb: 320, fx: 'line', c: 'ice', sn: 'stone', sh: 3 }; }) }, // 氷の礫: 杖を振って、氷のかけらを3本の線にして飛ばす
  qflower: { r: [150, 1000], T: .6, end: 1.2, step: (A, t, H) => { if (t < H.T + .1) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }, // 氷の花: 相手の足元に大きな氷の花が咲き、凍らせる
    hits: (A, w) => A.lx == null ? [] : [{ at: .6 * w + 1.0, lead: .9, k: 'hit', as: 'freeze', x: A.lx, y: A.ly, r: 110 * AR, fx: 'ice', sn: 'cast' }] },
  qspin: { r: [0, 320], T: .6, end: .8, hits: (A, w) => [{ at: .6 * w + .15, k: 'hit', x: M.x, y: M.y, r: 180 * AR, dm: 28, kb: 420, fx: 'ice', sn: 'bigswing' }] }, // 氷の舞い: くるりと回って、まわりを氷で払う
  qlance: { r: [0, 480], T: .7, end: .8, step: (A, t, H) => { if (t >= H.T - .04 && t < H.T + .08) H.fwd(600); }, hits: (A, w) => { const p = skFront(60), q = skFront(460); return [{ at: .7 * w + .06, lead: .7 * w + .06, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 45 * AR, dm: 30, kb: 420, fx: 'line', c: 'ice', sn: 'pierce' }]; } }, // 氷槍の突き: 杖の先に氷の槍をつくり、まっすぐ突く
  qmist: { r: [0, 600], T: .8, end: 1.0, hits: (A, w) => [{ at: .8 * w + .1, k: 'cone', x: M.x, y: M.y, a: M.a, R: 330 * AR, arc: .5, dm: 22, kb: 260, fx: 'cone', c: QIC, sn: 'cast' }] }, // 冷気の霧: 前へ冷たい霧を吹きつける
  qicicles: { r: [150, 1000], T: .8, end: 1.3, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); } }, // 氷柱の雨: 相手のまわりに氷柱が6本降る
    hits: (A, w) => A.lx == null ? [] : Array.from({ length: 6 }, (_, i) => ({ at: .8 * w + .3 + i * .09, lead: .7, k: 'hit', ...skCl(A.lx + Math.cos(i * 2.4) * (i ? 80 + 30 * i : 0), A.ly + Math.sin(i * 2.4) * (i ? 80 + 30 * i : 0)), r: 60 * AR, dm: 26, kb: 360, fx: 'ice', sn: 'stone', sh: 3 })) },
  qflake: { r: [150, 900], T: .7, end: 1.1, hits: (A, w) => [200, 480, 760].map((D, i) => ({ at: .7 * w + .1 + i * .18, lead: .7 * w + .1, k: 'hit', ...skFront(D), r: 80 * AR, dm: 26, kb: 380, fx: 'ice', sn: 'swing', sh: 4 })) }, // 雪の結晶の刃: 回る大きな雪の結晶を前へ飛ばす
  // --- 上級だけ ---
  qcrossf: { hard: 1, r: [150, 1000], T: .8, end: 1.3, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 100, W - 100); A.ly = cl(H.ty, 100, FH - 100); } }, // 凍結の十字線: 相手を通る十字の氷の線が走る
    hits: (A, w) => A.lx == null ? [] : [[1, 0], [0, 1]].map(([dx, dy], i) => ({ at: .8 * w + .4 + i * .25, lead: .8 * w + .4, k: 'seg', x: A.lx - dx * 520, y: A.ly - dy * 520, x2: A.lx + dx * 520, y2: A.ly + dy * 520, r: 45 * AR, dm: 30, kb: 400, fx: 'line', c: 'ice', sn: 'stone', sh: 6 })) },
  qhail: { hard: 1, r: [150, 1100], T: .9, end: 1.6, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 200, W - 200); A.ly = cl(H.ty, 200, FH - 200); } }, // 雹の嵐: 相手のまわりに大粒の雹が10回降る
    hits: (A, w) => A.lx == null ? [] : Array.from({ length: 10 }, (_, i) => ({ at: .9 * w + .3 + i * .08, lead: .7, k: 'hit', ...skCl(A.lx + Math.cos(i * 2.4 + 1) * (50 + 30 * i), A.ly + Math.sin(i * 2.4 + 1) * (50 + 30 * i)), r: 60 * AR, dm: 24, kb: 340, fx: 'ice', sn: 'stone', sh: 2 })) },
  qstatues: { hard: 1, r: [150, 1000], T: .7, end: 1.7, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 220, W - 220); A.ly = cl(H.ty, 220, FH - 220); } }, // 氷像の兵: 相手を囲んで氷の兵が3体立ち、少しして砕け散る
    hits: (A, w) => A.lx == null ? [] : [0, 1, 2].map(i => ({ at: .7 * w + 1.3, lead: 1.2, k: 'hit', ...skCl(A.lx + Math.cos(i * TAU / 3 + .5) * 220, A.ly + Math.sin(i * TAU / 3 + .5) * 220), r: 100 * AR, dm: 32, kb: 440, fx: 'iceb', sn: 'explode', sh: 8 })) },
  qspiral: { hard: 1, r: [0, 800], T: .8, tr: 1, end: 1.4, hits: (A, w) => { const out = []; for (let s = 0; s < 2; s++) for (let k = 0; k < 6; k++) out.push({ at: .8 * w + .1 + k * .1, lead: .8 * w + .1, k: 'hit', ...skFront(150 + k * 110, 0, M.a + s * Math.PI + k * .45), r: 65 * AR, dm: 26, kb: 360, fx: 'ice', sn: k % 2 ? 'stone' : null, sh: 3 }); return out; } }, // 氷の渦: 2本の氷の腕がうずを巻いて広がる
  qcomet: { hard: 1, r: [200, 1100], T: 1.0, end: 1.5, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); } }, // 氷の彗星: 空から大きな氷の塊を落とし、氷の輪が広がる
    hits: (A, w) => A.lx == null ? [] : [{ at: 1.0 * w + .45, lead: 1.0 * w + .45, k: 'hit', x: A.lx, y: A.ly, r: 140 * AR, dm: 42, kb: 520, fx: 'iceb', sn: 'explode', sh: 16 }, { at: 1.0 * w + .85, lead: .4, k: 'ring', x: A.lx, y: A.ly, r: 330, dm: 24, kb: 380, fx: 'ring', c: QIC, sn: 'stone' }] },
  qwave3: { hard: 1, r: [0, 800], T: .8, tr: 1, end: 1.6, hits: (A, w) => [280, 500, 720].map((r, i) => ({ at: .8 * w + .1 + i * .35, lead: i ? .35 : .8 * w + .1, k: 'ring', x: M.x, y: M.y, r, dm: 24, kb: 360, fx: 'ring', c: QIC, sn: 'cast', sh: 5 })) }, // 凍てつく波: 杖を突き立て、冷気の輪を3回広げる
  qtriangle: { hard: 1, r: [150, 1000], T: .6, tr: 0, end: 2.2, step: (A, t, H) => { if (t < H.T) { H.turn(H.toP, 3); A.lx = cl(H.tx, 350, W - 350); A.ly = cl(H.ty, 350, FH - 350); return; } A.fade = 0; // 吹雪の舞踏: 相手を囲む三角形をなぞって3回すべり抜ける
      const i = Math.min(2, Math.floor((t - H.T) / .5)), u = cl((t - H.T - i * .5) / .3, 0, 1), P0 = q => ({ x: A.lx + Math.cos(q * TAU / 3 + 1.57) * 320, y: A.ly + Math.sin(q * TAU / 3 + 1.57) * 320 }), a = P0(i), b = P0(i + 1); M.x = a.x + (b.x - a.x) * u; M.y = a.y + (b.y - a.y) * u; M.a = Math.atan2(b.y - a.y, b.x - a.x); },
    hits: (A, w) => { if (A.lx == null) return []; const P0 = q => ({ x: A.lx + Math.cos(q * TAU / 3 + 1.57) * 320, y: A.ly + Math.sin(q * TAU / 3 + 1.57) * 320 }); return [0, 1, 2].map(i => { const a = P0(i), b = P0(i + 1); return { at: .6 * w + i * .5 + .2, lead: .6 * w + .2, k: 'seg', x: a.x, y: a.y, x2: b.x, y2: b.y, r: 55 * AR, dm: 28, kb: 400, fx: 'line', c: 'ice', sn: 'swing', sh: 4 }; }); } },
  // --- 上級だけの必殺 ---
  qaurora: { hard: 1, ult: 1, name: '必殺 オーロラの扇', T: 1.0, tr: 0, end: 4.2, hits: () => { const out = []; for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) out.push({ at: 1.8 + k * .8, lead: .75, k: 'cone', x: M.x, y: M.y, a: M.a + i * Math.PI / 2 + k * Math.PI / 4, R: 950, arc: .5, dm: 32, kb: 400, fx: 'cone', c: QIC, sn: i ? null : 'cast', sh: 6 }); return out; } }, // オーロラの扇: オーロラが4方向の扇になって3回降りる(1回ごとに少し回る。扇のすき間へ)
  qheart: { hard: 1, ult: 1, name: '必殺 氷河の心臓', T: 1.0, tr: 0, end: 4.4, hits: () => { const out = []; [[350, 650, 950], [500, 800], [350, 650, 950]].forEach((g, i) => g.forEach(r => out.push({ at: 1.6 + i * .8, lead: .65, k: 'ring', x: M.x, y: M.y, r, dm: 28, kb: 380, fx: 'ring', c: QIC, sn: 'cast', sh: 5 }))); out.push({ at: 4.0, lead: .7, k: 'hit', as: 'freeze', x: M.x, y: M.y, r: 160 * AR, fx: 'iceb', sn: 'explode' }); return out; } }, // 氷河の心臓: 胸の前に氷の心臓をつくり、鼓動のたびに冷気の輪が広がる。最後に足元が凍る
});
MDEF.iceq.nOld = 7;
// ===== 雷獣の追加の技(2.19) =====
const TB = '#d8a0ff', TY = '#ffe45a';
skDef('tbeast', {
  tclaw2: { r: [0, 340], T: .5, end: .9, hits: (A, w) => [-.3, .3].map((o, i) => ({ at: .5 * w + .05 + i * .3, lead: i ? .28 : .5 * w + .05, k: 'cone', x: M.x, y: M.y, a: M.a + o, R: 210 * AR, arc: .8, dm: 24, kb: 340, fx: 'slash', c: TY, sn: 'swing' })) }, // 雷爪: 雷をまとった前脚で2回引き裂く
  tblitz: { r: [200, 1000], T: .7, end: .9, step: (A, t, H) => { if (t < H.T) { const L = cl(H.d + 250, 450, 1000); A.lx = M.x + Math.cos(M.a) * L; A.ly = M.y + Math.sin(M.a) * L; } else if (t < H.T + .25) { if (A.L == null) A.L = Math.hypot(A.lx - M.x, A.ly - M.y); H.fwd(A.L / .25); } A.fade = t > H.T && t < H.T + .3; }, // 稲妻の突き抜け: 稲妻になって一瞬で駆け抜ける
    hits: (A, w) => { if (A.lx == null) return []; const L = A.L ?? Math.hypot(A.lx - M.x, A.ly - M.y), c = Math.cos(M.a), s = Math.sin(M.a); return [{ at: .7 * w + .12, lead: .7 * w + .12, k: 'seg', x: A.lx - c * L, y: A.ly - s * L, x2: A.lx, y2: A.ly, r: 70 * AR, dm: 30, kb: 440, fx: 'line', c: TY, sn: 'thunder', sh: 6 }]; } },
  tringc: { r: [0, 450], T: .7, end: .9, hits: (A, w) => [{ at: .7 * w + .1, k: 'ring', x: M.x, y: M.y, r: 260, dm: 28, kb: 400, fx: 'ring', c: TB, sn: 'thunder', sh: 7 }] }, // 放電の輪: 体から雷の輪を放つ(体のすぐそばは当たらない)
  tbolt3: { r: [200, 1000], T: .7, end: 1.2, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 200, W - 200); A.ly = cl(H.ty, 200, FH - 200); } }, // 三連落雷: 相手のいる列に、手前・真ん中・奥と3回雷が落ちる
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(A.ly - M.y, A.lx - M.x); return [-200, 0, 200].map((o, i) => ({ at: .7 * w + .35 + i * .18, lead: .7 * w + .35, k: 'hit', ...skCl(A.lx + Math.cos(b) * o, A.ly + Math.sin(b) * o), r: 80 * AR, dm: 28, kb: 400, fx: 'bolt', sn: 'thunder', sh: 5 })); } },
  tback: { r: [0, 380], T: .45, end: 1.0, step: (A, t, H) => { if (t < H.T) { A.lx = M.x; A.ly = M.y; } else if (t < H.T + .3) { H.fwd(-850); M.jz = Math.sin((t - H.T) / .3 * Math.PI) * 90; } else M.jz = 0; }, // 跳び退き落雷: 後ろへ跳び退き、さっきまでいた所へ雷を落とす
    hits: (A, w) => A.lx == null ? [] : [{ at: .45 * w + .5, lead: .45 * w + .5, k: 'hit', x: A.lx, y: A.ly, r: 130 * AR, dm: 32, kb: 460, fx: 'bolt', sn: 'thunder', sh: 10 }] },
  thorn: { r: [0, 340], T: .6, end: .8, step: (A, t, H) => { if (t >= H.T - .04 && t < H.T + .08) H.fwd(900); }, hits: (A, w) => [{ at: .6 * w + .06, k: 'hit', ...skFront(190), r: 95 * AR, dm: 30, kb: 600, fx: 'burst', c: TY, sn: 'heavy', sh: 8 }] }, // 角の突き上げ: 頭を下げて踏み込み、角で上へはね上げる
  tsparks: { r: [100, 600], T: .7, end: .9, hits: (A, w) => [{ at: .7 * w + .08, k: 'cone', x: M.x, y: M.y, a: M.a, R: 320 * AR, arc: .45, dm: 24, kb: 340, fx: 'cone', c: TY, sn: 'thunder' }] }, // 火花の扇: 口から雷の火花を扇の形に吐く
  // --- 上級だけ ---
  tzig: { hard: 1, r: [200, 1000], T: .75, end: 1.0, step: (A, t, H) => { if (t < H.T) { A.lx = H.tx; A.ly = H.ty; } }, // ジグザグ稲妻: 雷獣から相手まで、地面をジグザグの稲妻が走る
    hits: (A, w) => { if (A.lx == null) return []; const D = cl(Math.hypot(A.lx - M.x, A.ly - M.y) + 150, 400, 1000), a = Math.atan2(A.ly - M.y, A.lx - M.x), P = i => skFront(80 + i * (D - 80) / 6, i % 2 ? 120 : -120, a); return Array.from({ length: 6 }, (_, i) => { const p = P(i), q = P(i + 1); return { at: .75 * w + .1 + i * .05, lead: .75 * w + .1, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 40 * AR, dm: 28, kb: 380, fx: 'line', c: TY, sn: i ? null : 'thunder', sh: 4 }; }); } },
  thowl2: { hard: 1, r: [0, 800], T: .8, end: 1.0, hits: (A, w) => [{ at: .8 * w + .08, k: 'cone', x: M.x, y: M.y, a: M.a, R: 450 * AR, arc: .3, dm: 30, kb: 480, fx: 'cone', c: TB, sn: 'howl', sh: 6 }, { at: .8 * w + .08, k: 'hit', x: M.x, y: M.y, r: 120 * AR, dm: 24, kb: 400, fx: 'bolt', sn: null }] }, // 雷吠え: 前へ細長く雷を吠え、足元にも雷
  tdouble: { hard: 1, r: [200, 1000], T: .6, end: 1.2, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); } A.fade = t > H.T && t < H.T + .7; }, // 分身突進: 2つの稲妻に分かれ、相手のところで×の字に交差する
    hits: (A, w) => { if (A.lx == null) return []; const b = Math.atan2(A.ly - M.y, A.lx - M.x); return [b + .7, b - .7].map((a, i) => ({ at: .6 * w + .45 + i * .12, lead: .6 * w + .45, k: 'seg', x: A.lx - Math.cos(a) * 550, y: A.ly - Math.sin(a) * 550, x2: A.lx + Math.cos(a) * 450, y2: A.ly + Math.sin(a) * 450, r: 55 * AR, dm: 30, kb: 420, fx: 'line', c: TY, sn: 'thunder', sh: 5 })); } },
  tmines: { hard: 1, r: [0, 600], T: .7, tr: 1, end: 1.8, hits: (A, w) => Array.from({ length: 5 }, (_, i) => ({ at: .7 * w + 1.4, lead: 1.4, k: 'hit', ...skFront(260, 0, M.a + i / 5 * TAU + .6), r: 80 * AR, dm: 30, kb: 420, fx: 'bolt', sn: i ? null : 'explode', sh: 10 })) }, // 雷の地雷: まわりに雷の玉を5つ置き、少しして一斉に弾ける
  trings2: { hard: 1, r: [200, 1000], T: .7, end: 1.4, step: (A, t, H) => { if (t < H.T) { A.lx = cl(H.tx, 150, W - 150); A.ly = cl(H.ty, 150, FH - 150); } }, // 雷の波紋: 相手の足元に雷が落ち、そこから雷の輪が2回広がる
    hits: (A, w) => A.lx == null ? [] : [{ at: .7 * w + .4, lead: .7 * w + .4, k: 'hit', x: A.lx, y: A.ly, r: 80 * AR, dm: 30, kb: 400, fx: 'bolt', sn: 'thunder', sh: 6 }, { at: .7 * w + .75, lead: .35, k: 'ring', x: A.lx, y: A.ly, r: 230, dm: 24, kb: 360, fx: 'ring', c: TY, sn: null }, { at: .7 * w + 1.1, lead: .35, k: 'ring', x: A.lx, y: A.ly, r: 420, dm: 24, kb: 360, fx: 'ring', c: TY, sn: null }] },
  tfield: { hard: 1, r: [0, 600], T: .8, tr: 1, end: 1.5, hits: (A, w) => { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; out.push({ at: .8 * w + .2 + ((i + j + 2) % 2) * .4, lead: .8 * w + .2, k: 'hit', ...skCl(M.x + i * 230, M.y + j * 230), r: 85 * AR, dm: 28, kb: 400, fx: 'bolt', sn: (i === 1 && j === 1) ? 'thunder' : null, sh: 4 }); } return out; } }, // 帯電地帯: 雷獣のまわり8か所に、2回に分けて雷が落ちる
  tspears: { hard: 1, r: [100, 900], T: .8, end: 1.0, hits: (A, w) => [0, -160, 160].map((sd, i) => { const p = skFront(80, sd), q = skFront(820, sd); return { at: .8 * w + .1 + (i ? .2 : 0), lead: .8 * w + .1, k: 'seg', x: p.x, y: p.y, x2: q.x, y2: q.y, r: 40 * AR, dm: 30, kb: 420, fx: 'line', c: TB, sn: 'thunder', sh: 5 }; }) }, // 雷槍: 真ん中、次に左右と、3本の雷の槍をまっすぐ放つ
  // --- 上級だけの必殺 ---
  tdownpour: { hard: 1, ult: 1, name: '必殺 雷の豪雨', T: 1.0, tr: 0, end: 4.0, step: (A, t, H) => { if (t < 1.0) { A.lx = cl(H.tx, 300, W - 300); A.ly = cl(H.ty, 300, FH - 300); } }, // 雷の豪雨: 相手のまわりに雷が4回、5本ずつ降る(降る場所は毎回ずれる)
    hits: (A, w) => { if (A.lx == null) return []; const out = []; for (let k = 0; k < 4; k++) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + k * .63, r = i ? 220 + (k % 2) * 120 : 0; out.push({ at: 1.5 + k * .6, lead: .55, k: 'hit', ...skCl(A.lx + Math.cos(a) * r, A.ly + Math.sin(a) * r), r: 85 * AR, dm: 30, kb: 400, fx: 'bolt', sn: i ? null : 'thunder', sh: 6 }); } return out; } },
  tgod: { hard: 1, ult: 1, name: '必殺 雷神降臨', T: 1.0, tr: 0, end: 4.2, step: (A, t, H) => { if (t < 1.0) { A.lx = cl(H.tx, 300, W - 300); A.ly = cl(H.ty, 300, FH - 300); } A.fade = t > 1.0 && t < 3.6 ? 1 : 0; }, // 雷神降臨: 雷そのものになり、四方から相手へ雷が集まって大きな雷が落ち、8方向へ散る
    hits: (A, w) => { if (A.lx == null) return []; const out = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4; return { at: 1.6 + i * .15, lead: .7, k: 'seg', x: A.lx + Math.cos(a) * 900, y: A.ly + Math.sin(a) * 900, x2: A.lx + Math.cos(a) * 140, y2: A.ly + Math.sin(a) * 140, r: 55 * AR, dm: 28, kb: 380, fx: 'line', c: TY, sn: 'thunder', sh: 5 }; });
      out.push({ at: 2.7, lead: .8, k: 'hit', x: A.lx, y: A.ly, r: 160 * AR, dm: 46, kb: 540, fx: 'bolt', sn: 'explode', sh: 18 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; out.push({ at: 3.3, lead: .5, k: 'seg', x: A.lx + Math.cos(a) * 200, y: A.ly + Math.sin(a) * 200, x2: A.lx + Math.cos(a) * 900, y2: A.ly + Math.sin(a) * 900, r: 40 * AR, dm: 26, kb: 360, fx: 'line', c: TB, sn: i ? null : 'thunder', sh: 4 }); } return out; } },
});
MDEF.tbeast.nOld = 7;
// オーク族長の攻撃の選び方: 近くは振り下ろし・なぎ払い・三連打ち、中くらいは肩当て突進と跳躍叩きつけ、遠くは跳躍で一気に迫る。後ろは向き直る
function chooseOrc(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'ospin' : 'oquake'); return; }
  if (back && d < 260) { M.mode = 'move'; M.t = .5; return; }
  if (d < 230) { if (r < .35) matk('oslam'); else if (r < .65) matk('osweep'); else if (r < .87) matk('ocombo'); else matk('otackle'); }
  else if (d < 520) { if (r < .35) matk('otackle'); else if (r < .6) matk('oleap'); else if (r < .75) matk('ocombo'); else { M.mode = 'move'; M.t = 1; } }
  else { if (r < .5) matk('oleap'); else if (r < .8) matk('otackle'); else { M.mode = 'move'; M.t = 1.6; } }
}
// オーク族長だけの技の進み方(ホストが計算)。扱った技なら true
function orcStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r });
  if (k === 'oslam') { // 振り下ろし: 前の地面を叩き割る
    const T = 1.15 * w;
    if (t < T) turn(toP, 2.6 * f);
    else { if (t < T + .1) fwd(260); if (!A.done) { A.done = 1; const p = front(140); strike('claw', p.x, p.y, 110 * AR); impact(p.x, p.y, 1.8); FX.shake = 16; sfx('heavy'); sfx('crash'); } if (t > T + 1.1) endA(); }
    return true;
  }
  if (k === 'osweep') { // なぎ払い: 前を横一文字に払う
    const T = 1.0 * w;
    if (t < T) turn(toP, 3 * f);
    else { if (!A.done) { A.done = 1; strike('tailsw', M.x, M.y, 200 * AR, M.a); FX.shake = 8; sfx('bigswing'); for (let j = 0; j < 3; j++) fxs(j % 2 ? 'dust1' : 'dust2', M.x + Math.cos(M.a + (j - 1) * .7) * 160, M.y + Math.sin(M.a + (j - 1) * .7) * 160, 20, 160, .6, { add: 0, grow: .5, hold: .2, alpha: .7 }); } if (t > T + 1.0) endA(); }
    return true;
  }
  if (k === 'ocombo') { // 三連打ち: 踏み込みながら3回叩きつける
    const T = .6 * w;
    if (t < T) turn(toP, 3 * f);
    else { const i = Math.floor((t - T) / .5), u = (t - T) % .5; A.n = A.n || 0;
      if (i < 3) { if (u < .1) { fwd(230); turn(toP, 1.5); } if (A.n <= i && u >= .08) { A.n = i + 1; const p = front(130); strike('claw', p.x, p.y, (i === 2 ? 105 : 85) * AR); impact(p.x, p.y, i === 2 ? 1.4 : .9); FX.shake = i === 2 ? 12 : 7; sfx('heavy'); } }
      else if (t > T + 1.8) endA(); }
    return true;
  }
  if (k === 'otackle') { // 肩当て突進: まっすぐ突っ込む(当たると吹き飛ぶ)
    const T = 1.0 * w;
    if (t < T) { turn(toP, 3.2 * f); A.dir = M.a; }
    else if (t < T + .9) { M.a = A.dir; fwd(600); A.ct = (A.ct || 0) - dt; if (A.ct <= 0) { A.ct = .15; const p = front(50); strike('claw', p.x, p.y, 80 * AR); } if (Math.random() < .5) burst(M.x, M.y, 10, 3, '#a8977c', 140); }
    else if (t > T + 1.4) endA();
    return true;
  }
  if (k === 'oleap') { // 跳躍叩きつけ: ハンターのいた所へ跳び、落ちながら叩きつけて衝撃波
    const T = .85 * w, J = .7;
    if (t < T) { turn(toP, 3 * f); A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); A.sx = M.x; A.sy = M.y; }
    else if (t < T + J) { const u = (t - T) / J; M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 180; }
    else { M.jz = 0; if (!A.done) { A.done = 1; strike('slam', A.lx, A.ly, 150 * AR); impact(A.lx, A.ly, 2); FX.rings.push({ x: A.lx, y: A.ly, t: 0 }); FX.shake = 20; sfx('crash'); } if (t > T + J + .8) endA(); }
    return true;
  }
  if (k === 'ospin') { // 必殺 大旋風: 棍棒を構えて回り続け、ハンターへ迫る(.4秒ごとに周りを打つ)
    const T = 1.3;
    if (t < T) turn(toP, 2.5);
    else if (t < T + 2.2) { turn(toP, 1.6); fwd(170); A.bt = (A.bt ?? 0) - dt; if (A.bt <= 0) { A.bt = .4; strike('tail', M.x, M.y, 190 * AR); sfx('bigswing'); FX.shake = 6; burst(M.x, M.y, 20, 10, '#a8977c', 220); } }
    else if (t > T + 2.9) endA();
    return true;
  }
  if (k === 'oquake') { // 必殺 大地砕き: 叩きつけて、衝撃波が2回外へ広がる
    const T = 2.0;
    if (t < T) turn(toP, 2);
    else { const p = front(80);
      if (!A.done) { A.done = 1; strike('slam', p.x, p.y, 200 * AR); impact(p.x, p.y, 3); FX.shake = 22; FX.flash = .3; fxs('explode', p.x, p.y, 40, 380, .7, { pop: 1, add: 0, hold: .45 }); }
      A.n = A.n || 0; for (const [i, at, r] of [[1, .45, 360], [2, .9, 540]]) if (A.n < i && t >= T + at) { A.n = i; strike('ring', M.x, M.y, r * AR * .6); FX.rings.push({ x: M.x, y: M.y, t: 0, R: r * AR * .6, l: .5, c: '#c8a070', w: 18 }); FX.shake = 12; sfx('crash'); }
      if (t > T + 1.6) endA(); }
    return true;
  }
  return false;
}
// 堕ちた騎士の攻撃の選び方: 近くは横斬り・三連斬り・盾打ち・盾構え、中くらいは突きと跳び斬り、遠くは跳び斬りで迫る
function chooseKnight(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'kdark' : 'kfall'); return; }
  if (back && d < 260) { if (r < .5) matk('kbash'); else { M.mode = 'move'; M.t = .5; } return; }
  if (d < 240) { if (r < .3) matk('kslash'); else if (r < .55) matk('kcombo'); else if (r < .75) matk('kbash'); else matk('kguard'); }
  else if (d < 520) { if (r < .4) matk('kthrust'); else if (r < .65) matk('kleap'); else if (r < .8) matk('kslash'); else { M.mode = 'move'; M.t = 1; } }
  else { if (r < .5) matk('kleap'); else if (r < .7) matk('kthrust'); else { M.mode = 'move'; M.t = 1.6; } }
}
// 堕ちた騎士だけの技の進み方(ホストが計算)。扱った技なら true
function knightStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r }), ang = Math.atan2(Math.sin(M.a) * YS, Math.cos(M.a));
  const sweep = (r, i) => { strike('tailsw', M.x, M.y, r * AR, M.a); FX.shake = 8; sfx('bigswing'); const p = front(r * .6); fxs('gs_sweep', p.x, p.y, 70, r * 1.3, .35, { pop: 1, hold: .3, rot: ang + (i ? .5 : -.5), tint: '#8a3aff' }); };
  const line = (r0, r1) => { for (let q = r0; q <= r1; q += 90) { const p = front(q); strike('claw', p.x, p.y, 62 * AR); } };
  if (k === 'kslash') { const T = .95 * w; if (t < T) turn(toP, 2.8 * f); else { if (!A.done) { A.done = 1; fwd(1500); sweep(210, 0); } if (t > T + .95) endA(); } return true; }
  if (k === 'kthrust') { // 突き: 踏み込みながらまっすぐ長く突く
    const T = .9 * w;
    if (t < T) turn(toP, 3 * f);
    else { if (t < T + .12) fwd(1600); if (!A.done && t >= T + .08) { A.done = 1; line(120, 440); FX.shake = 10; sfx('pierce'); const p = front(300); fxs('kt_tsuki', p.x, p.y, 60, 420, .3, { pop: 1, hold: .3, rot: ang, alpha: .9 }); } if (t > T + .95) endA(); }
    return true;
  }
  if (k === 'kbash') { // 盾打ち: 盾で押し出す(素早い)
    const T = .55 * w;
    if (t < T) turn(toP, 4 * f);
    else { if (t < T + .1) fwd(900); if (!A.done && t >= T + .08) { A.done = 1; const p = front(120); strike('claw', p.x, p.y, 85 * AR); FX.shake = 9; sfx('clang'); fxs('gs_guard', p.x, p.y, 60, 140, .3, { pop: 1, hold: .3 }); } if (t > T + .8) endA(); }
    return true;
  }
  if (k === 'kcombo') { // 三連斬り: 斬り下ろし・斬り上げ・頭上からの振り下ろし
    const T = .6 * w;
    if (t < T) turn(toP, 3 * f);
    else { A.n = A.n || 0;
      if (A.n < 1 && t >= T + .08) { A.n = 1; fwd(1400); sweep(190, 0); }
      if (A.n < 2 && t >= T + .5) { A.n = 2; turn(toP, 30); fwd(1400); sweep(190, 1); }
      if (A.n < 3 && t >= T + .92) { A.n = 3; fwd(1400); const p = front(150); strike('claw', p.x, p.y, 115 * AR); impact(p.x, p.y, 1.4); FX.shake = 14; sfx('heavy'); }
      if (t > T + 1.8) endA(); }
    return true;
  }
  if (k === 'kleap') { // 跳び斬り: ハンターのいた所へ跳んで叩き斬る
    const T = .8 * w, J = .65;
    if (t < T) { turn(toP, 3 * f); A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); A.sx = M.x; A.sy = M.y; }
    else if (t < T + J) { const u = (t - T) / J; M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 170; }
    else { M.jz = 0; if (!A.done) { A.done = 1; strike('slam', A.lx, A.ly, 140 * AR); impact(A.lx, A.ly, 1.8); FX.shake = 18; sfx('crash'); } if (t > T + J + .8) endA(); }
    return true;
  }
  if (k === 'kguard') { // 盾構え: 盾で受けている間はほとんど通らない。最後に大きく斬り返す
    const T = 1.3;
    if (t < T) turn(toP, 2);
    else { if (!A.done) { A.done = 1; fwd(1200); sweep(230, 1); } if (t > T + .9) endA(); }
    return true;
  }
  if (k === 'kdark') { // 必殺 堕剣・黒月: 剣に黒い力をため、前へ3回、斬撃の波を飛ばす(だんだん遠くまで)
    const T = 1.8;
    if (t < T) turn(toP, 2);
    else { A.n = A.n || 0; for (let i = 0; i < 3; i++) if (A.n === i && t >= T + .1 + i * .55) { A.n = i + 1; turn(toP, 40); line(100, 420 + i * 140); FX.shake = 14; FX.flash = .15; sfx('explode');
        for (let q = 150; q <= 420 + i * 140; q += 130) { const p = front(q); fxs('db_c', p.x, p.y, 60, 220, .4, { pop: 1, hold: .35, rot: ang + Math.PI / 2 }); } }
      if (t > T + 2.15) endA(); }
    return true;
  }
  if (k === 'kfall') { // 必殺 堕天墜撃: 高く跳んでハンターの所へ落ち、剣を突き立てる。少しして周りに黒い柱が6本立つ
    const T = 1.2, J = 1.0;
    if (t < T) { turn(toP, 2.5); A.lx = cl(tx, 160, W - 160); A.ly = cl(ty, 160, H - 160); A.sx = M.x; A.sy = M.y; }
    else if (t < T + J) { const u = (t - T) / J; if (u < .7) { A.lx += (cl(tx, 160, W - 160) - A.lx) * Math.min(1, dt * 2); A.ly += (cl(ty, 160, H - 160) - A.ly) * Math.min(1, dt * 2); } M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 420; }
    else { M.jz = 0; if (!A.done) { A.done = 1; strike('slam', A.lx, A.ly, 160 * AR); impact(A.lx, A.ly, 2.4); FX.shake = 22; FX.flash = .3; sfx('crash'); }
      if (A.done === 1 && t >= T + J + .6) { A.done = 2; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = A.lx + Math.cos(a) * 300, y = A.ly + Math.sin(a) * 300; strike('claw', x, y, 75 * AR); fxs('db_burst', x, y, 60, 190, .45, { pop: 1, hold: .35 }); fxs('db_smoke', x, y, 40, 150, .7, { add: 0, alpha: .7, grow: .4 }); } FX.shake = 14; sfx('explode'); }
      if (t > T + J + 1.7) endA(); }
    return true;
  }
  return false;
}
// 骸骨王の攻撃の選び方: 近くは振り下ろし・骨旋風・杖突き、中くらいは骨の槍・亡者の手・踏み込み、遠くは紫炎と亡者の手
function chooseSkel(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'skdoom' : 'skjudge'); return; }
  if (back && d < 260) { matk(r < .6 ? 'skspin' : 'skstep'); return; }
  if (d < 230) { if (r < .3) matk('skcleave'); else if (r < .55) matk('skspin'); else if (r < .8) matk('skjab'); else matk('skbone'); }
  else if (d < 520) { if (r < .3) matk('skbone'); else if (r < .5) matk('skhands'); else if (r < .75) matk('skstep'); else if (r < .9) matk('skorb'); else { M.mode = 'move'; M.t = .9; } }
  else { if (r < .4) matk('skorb'); else if (r < .7) matk('skhands'); else if (r < .85) matk('skbone'); else { M.mode = 'move'; M.t = 1.4; } }
}
// 地面から生える骨の槍(見た目)
const boneSpike = (x, y, k = 1, dl = 0) => { fxs('axs_' + (1 + Math.floor(Math.random() * 6)), x, y, 52 * k, 76 * k, .9, { tint: '#efe6ff', hold: .55, pop: 1, add: 0, t: -dl }); fxs('crack', x, y, 0, 90 * k, 1.1, { g: 1, add: 0, hold: .5, t: -dl }); };
// 骸骨王だけの技の進み方(ホストが計算)。扱った技なら true
function skelStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r }), ang = Math.atan2(Math.sin(M.a) * YS, Math.cos(M.a));
  if (k === 'skcleave') { const T = 1.0 * w; if (t < T) turn(toP, 2.6 * f); else { if (t < T + .1) fwd(1000); if (!A.done && t >= T + .09) { A.done = 1; const p = front(170); strike('claw', p.x, p.y, 120 * AR); impact(p.x, p.y, 1.3); FX.shake = 14; sfx('heavy'); fxs('gs_down', p.x, p.y, 60, 230, .35, { pop: 1, hold: .3, rot: ang, tint: '#b47aff' }); } if (t > T + .95) endA(); } return true; }
  if (k === 'skspin') { // 骨旋風: 2回まわって周りを薙ぎ払う(回るたびに1回当たる)
    const T = .8 * w; if (t < T) turn(toP, 2 * f);
    else { A.n = A.n || 0; for (let i = 0; i < 2; i++) if (A.n === i && t >= T + .25 + i * .5) { A.n = i + 1; strike('tail', M.x, M.y, 230 * AR); FX.shake = 9; sfx('bigswing'); fxs('gs_sweep', M.x, M.y, 70, 420, .35, { pop: 1, hold: .3, rot: i * Math.PI, tint: '#c8a0ff' }); }
      if (t > T + 1.5) endA(); }
    return true;
  }
  if (k === 'skbone') { // 骨の槍: 杖を突き立てると、ハンターの方へ一列に骨の槍が生える
    const T = .9 * w; if (t < T) { turn(toP, 2.6 * f); A.a0 = M.a; }
    else { A.n = A.n || 0; for (let i = 0; i < 6; i++) if (A.n === i && t >= T + .12 + i * .1) { A.n = i + 1; const r = 130 + i * 95, x = M.x + Math.cos(A.a0) * r, y = M.y + Math.sin(A.a0) * r; strike('claw', x, y, 62 * AR); boneSpike(x, y); FX.shake = 6; sfx(i ? 'stone' : 'crash'); }
      if (t > T + 1.5) endA(); }
    return true;
  }
  if (k === 'skorb') { // 冥府の紫炎: 紫の魂の玉を3つ、ハンターの足元めがけて撃つ
    const T = .7 * w; if (t < T) turn(toP, 3 * f);
    else { const i = Math.floor((t - T) / .38); A.n = A.n || 0;
      if (i < 3 && A.n <= i) { A.n = i + 1; turn(toP, 99); const tip = skelStaffTip(M, performance.now()), sx = M.x + tip.x * (M.face > 0 ? -1 : 1), sy = M.y, list = [{ x: cl(tx + (Math.random() - .5) * 60, 60, W - 60), y: cl(ty + (Math.random() - .5) * 40, 60, H - 60), d: 0 }];
        const msg = { list, sx, sy, fire: 1, low: 1, orb: 1, land: .75 }; addStones(msg); if (net && net.isHost) net.broadcast({ t: 'stones', ...msg }); sfx('cast'); }
      if (t > T + 1.6) endA(); }
    return true;
  }
  if (k === 'skhands') { // 亡者の手: ハンターの足元に3回、亡者の手がつかみかかる(印のあと .6 秒で出る)
    const T = .9 * w; if (t < T) turn(toP, 2);
    else { A.hs = A.hs || []; for (let i = 0; i < 3; i++) { if (A.hs.length === i && t >= T + i * .65) A.hs.push({ x: cl(tx, 80, W - 80), y: cl(ty, 80, H - 80), at: T + i * .65 + .6, done: 0 }); }
      for (const h of A.hs) if (!h.done && t >= h.at) { h.done = 1; strike('claw', h.x, h.y, 80 * AR); fxs('db_burst', h.x, h.y, 50, 170, .45, { pop: 1, hold: .3 }); fxs('db_smoke', h.x, h.y, 30, 160, .8, { add: 0, alpha: .75, grow: .4 }); boneSpike(h.x - 30, h.y, .8); boneSpike(h.x + 30, h.y + 6, .7, .05); FX.shake = 7; sfx('crash'); }
      if (t > T + 2.4) endA(); }
    return true;
  }
  if (k === 'skjab') { const T = .5 * w; if (t < T) turn(toP, 4 * f); else { if (t < T + .1) fwd(800); if (!A.done && t >= T + .08) { A.done = 1; const p = front(190); strike('claw', p.x, p.y, 70 * AR); FX.shake = 6; sfx('pierce'); fxs('mg_hit', p.x, p.y, 60, 120, .3, { pop: 1, hold: .3 }); } if (t > T + .7) endA(); } return true; }
  if (k === 'skstep') { // 王の踏み込み: 少し跳び退いてから、滑るように前へ斬り抜ける
    const T = .55 * w; if (t < T) { turn(toP, 3 * f); if (t > T * .3) fwd(-420); }
    else { if (t < T + .3) fwd(1700); if (!A.done && t >= T + .2) { A.done = 1; strike('tailsw', M.x, M.y, 210 * AR, M.a); FX.shake = 9; sfx('bigswing'); const p = front(120); fxs('gs_sweep', p.x, p.y, 70, 300, .35, { pop: 1, hold: .3, rot: ang, tint: '#c8a0ff' }); } if (t > T + 1.15) endA(); }
    return true;
  }
  if (k === 'skdoom') { // 必殺 死者の王国: 杖を突き立てると、骨の槍の輪が3重に広がる
    const T = 1.9; if (t < T) turn(toP, 1.5);
    else { if (!A.done) { A.done = 1; impact(M.x, M.y, 1.8); FX.shake = 16; FX.flash = .2; sfx('explode'); }
      A.n = A.n || 0; for (let i = 0; i < 3; i++) if (A.n === i && t >= T + .3 + i * .45) { A.n = i + 1; const r = (170 + i * 170) * AR * .6; strike('ring', M.x, M.y, r); FX.shake = 12; sfx('crash');
        for (let j = 0; j < 10 + i * 4; j++) { const a = j / (10 + i * 4) * TAU; boneSpike(M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, 1.1, Math.random() * .06); } }
      if (t > T + 2.2) endA(); }
    return true;
  }
  if (k === 'skjudge') { // 必殺 冥王の裁き: 宙に浮かび、ハンターをねらって紫の光の柱を5本落とす(最後は大きい)
    const T = 1.3; M.jz = t < T ? 90 * cl(t / T, 0, 1) : t < T + 3 ? 90 : Math.max(0, 90 * (1 - (t - T - 3) / .4));
    if (t < T) turn(toP, 2);
    else { A.ps = A.ps || []; for (let i = 0; i < 5; i++) if (A.ps.length === i && t >= T + i * .55) A.ps.push({ x: cl(tx + (i < 4 ? (Math.random() - .5) * 120 : 0), 80, W - 80), y: cl(ty + (i < 4 ? (Math.random() - .5) * 80 : 0), 80, H - 80), at: T + i * .55 + .6, big: i === 4, done: 0 });
      for (const q of A.ps) if (!q.done && t >= q.at) { q.done = 1; const R = q.big ? 160 : 105; strike(q.big ? 'cata' : 'slam', q.x, q.y, R * AR); skyBolt(q.x, q.y, (q.big ? 260 : 170) / 180); fxs('db_burst', q.x, q.y, 30, R * 2, .45, { pop: 1, hold: .3 }); FX.shake = q.big ? 20 : 11; FX.flash = q.big ? .25 : .1; sfx('thunder'); }
      if (t > T + 3.4) { M.jz = 0; endA(); } }
    return true;
  }
  return false;
}
// 毒の大蜘蛛の攻撃の選び方: 近くは毒牙・前脚なぎ・腹振り(後ろ)、中くらいは糸・毒液・跳びかかり、遠くは天井落としと毒液
function chooseSpider(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'pnest' : 'prain'); return; }
  if (back && d < 300) { matk('pswing'); return; }
  if (d < 250) { if (r < .35) matk('pbite'); else if (r < .65) matk('pslash'); else if (r < .8) matk('pweb'); else matk('pspit'); }
  else if (d < 560) { if (r < .25) matk('pweb'); else if (r < .5) matk('pspit'); else if (r < .75) matk('pleap'); else if (r < .9) matk('pdrop'); else { M.mode = 'move'; M.t = .7; } }
  else { if (r < .35) matk('pdrop'); else if (r < .65) matk('pspit'); else if (r < .85) matk('pleap'); else { M.mode = 'move'; M.t = 1.2; } }
}
// 毒の大蜘蛛だけの技の進み方(ホストが計算)
function spiderStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r }), ang = Math.atan2(Math.sin(M.a) * YS, Math.cos(M.a));
  const shoot = (x, y, land, venom) => { const mo = spiderMouth(M, performance.now()), msg = { list: [{ x: cl(x, 60, W - 60), y: cl(y, 60, H - 60), d: 0 }], sx: M.x + mo.x * (M.face > 0 ? -1 : 1), sy: M.y, fire: 1, low: 1, venom, land }; addStones(msg); if (net && net.isHost) net.broadcast({ t: 'stones', ...msg }); };
  if (k === 'pbite') { const T = .8 * w; if (t < T) turn(toP, 3 * f); else { if (t < T + .12) fwd(1500); if (!A.done && t >= T + .09) { A.done = 1; const p = front(180); strike('venom', p.x, p.y, 95 * AR); FX.shake = 8; sfx('hit'); fxs('db_burst', p.x, p.y, 40, 140, .35, { pop: 1, hold: .3, tint: '#9aff3a' }); } if (t > T + .85) endA(); } return true; }
  if (k === 'pspit') { // 毒液弾: ハンターのまわりに3つ(真ん中・左右)
    const T = .7 * w; if (t < T) turn(toP, 3 * f);
    else { const i = Math.floor((t - T) / .32); A.n = A.n || 0;
      if (i < 3 && A.n <= i) { A.n = i + 1; turn(toP, 99); const sd = (i - 1) * .35, dd = Math.min(650, Math.max(220, d)); shoot(M.x + Math.cos(M.a + sd) * dd, M.y + Math.sin(M.a + sd) * dd, .7, 1); sfx('cast'); }
      if (t > T + 1.4) endA(); }
    return true;
  }
  if (k === 'pweb') { // 蜘蛛の糸: ハンターの足元へ糸のかたまり。当たると少し動けない
    const T = .85 * w; if (t < T) { turn(toP, 3 * f); A.lx = cl(tx, 80, W - 80); A.ly = cl(ty, 80, H - 80); }
    else { if (!A.done && t >= T + .45) { A.done = 1; strike('web', A.lx, A.ly, 110 * AR); fxs('t:s_cave_web', A.lx, A.ly, 40, 230, 2.4, { add: 0, hold: .8, pop: 1 }); FX.shake = 4; sfx('stone'); } if (t > T + .95) endA(); }
    return true;
  }
  if (k === 'pleap') { const T = .75 * w, J = .6;
    if (t < T) { turn(toP, 3 * f); A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); A.sx = M.x; A.sy = M.y; }
    else if (t < T + J) { const u = (t - T) / J; M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 190; }
    else { M.jz = 0; if (!A.done) { A.done = 1; strike('slam', A.lx, A.ly, 140 * AR); impact(A.lx, A.ly, 1.6); FX.shake = 16; sfx('crash'); } if (t > T + J + .8) endA(); }
    return true;
  }
  if (k === 'pslash') { const T = .75 * w; if (t < T) turn(toP, 3 * f); else { if (t < T + .1) fwd(900); if (!A.done && t >= T + .1) { A.done = 1; strike('tailsw', M.x, M.y, 230 * AR, M.a); FX.shake = 10; sfx('bigswing'); const p = front(150); fxs('gs_sweep', p.x, p.y, 50, 300, .35, { pop: 1, hold: .3, rot: ang, tint: '#c070ff' }); } if (t > T + .85) endA(); } return true; }
  if (k === 'pswing') { const T = .7 * w; if (t < T) turn(toP + Math.PI, 2 * f); else { if (!A.done && t >= T + .1) { A.done = 1; strike('tailsw', M.x, M.y, 250 * AR, M.a + Math.PI); FX.shake = 10; sfx('bigswing'); const p = front(-170); impact(p.x, p.y, 1.1); } if (t > T + .85) endA(); } return true; }
  if (k === 'pdrop') { // 天井落とし: 上へ消えて、ハンターの真上から落ちる(落ちる前に影で知らせる)
    const T = .6 * w; if (t < T) turn(toP, 2);
    else if (t < T + .5) { M.jz = (t - T) / .5 * 900; }
    else if (t < T + 1.6) { M.jz = 900; A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); if (t > T + .9) { M.x += (A.lx - M.x) * Math.min(1, dt * 6); M.y += (A.ly - M.y) * Math.min(1, dt * 6); } }
    else if (t < T + 1.75) { M.x = A.lx; M.y = A.ly; M.jz = 900 * (1 - (t - T - 1.6) / .15); }
    else { M.jz = 0; if (!A.done) { A.done = 1; strike('slam', M.x, M.y, 150 * AR); impact(M.x, M.y, 1.9); FX.shake = 18; sfx('crash'); } if (t > T + 2.5) endA(); }
    return true;
  }
  if (k === 'pnest') { // 必殺 毒霧の巣: まわりに毒の霧の柱を8つ、順に立てる(しばらく残る)
    const T = 1.6; if (t < T) turn(toP, 1.5);
    else { A.ps = A.ps || []; for (let i = 0; i < 8; i++) if (A.ps.length === i && t >= T + i * .3) { const a = i / 8 * TAU + .3, r = 260 + (i % 2) * 160; A.ps.push({ x: cl(M.x + Math.cos(a) * r, 80, W - 80), y: cl(M.y + Math.sin(a) * r, 80, H - 80), at: T + i * .3 + .6 }); }
      for (const q of A.ps) if (!q.hit && t >= q.at) { q.hit = 1; fxs('db_smoke', q.x, q.y, 30, 260, 2.4, { add: 0, alpha: .85, grow: .4, tint: '#8adf3a', hold: .7 }); sfx('explode'); FX.shake = 6; }
      for (const q of A.ps) if (q.hit && t < q.at + 2.0) strike('gas', q.x, q.y, 120 * AR);
      if (t > T + 3.0) endA(); }
    return true;
  }
  if (k === 'prain') { // 必殺 毒の雨: 空へ毒を噴き上げ、ハンターのまわりに14粒降らせる
    const T = 1.4; if (t < T) turn(toP, 1.5);
    else { A.n = A.n || 0; while (A.n < 14 && t >= T + A.n * .14) { const a = Math.random() * TAU, r = A.n % 4 === 0 ? 0 : 60 + Math.random() * 300; shoot(tx + Math.cos(a) * r, ty + Math.sin(a) * r, 1.0, 1); A.n++; } if (t > T + 2.6) endA(); }
    return true;
  }
  return false;
}
// 闇の騎士の攻撃の選び方: 近くは血の連斬・紅月斬・踏み鳴らし、中くらいは貫き・紅の剣波・闇渡り、遠くは闇渡りと剣波
function chooseDknight(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'dmoon' : 'dslay'); return; }
  if (back && d < 260) { matk(r < .6 ? 'dstomp' : 'dblink'); return; }
  if (d < 250) { if (r < .35) matk('drend'); else if (r < .65) matk('dvslash'); else if (r < .82) matk('dstomp'); else matk('dblink'); }
  else if (d < 600) { if (r < .3) matk('dpierce'); else if (r < .55) matk('dwave'); else if (r < .8) matk('dblink'); else { M.mode = 'move'; M.t = .7; } }
  else { if (r < .4) matk('dblink'); else if (r < .7) matk('dwave'); else if (r < .9) matk('dpierce'); else { M.mode = 'move'; M.t = 1.1; } }
}
const RED = '#ff2a3a', redCut = (x, y, w, a) => fxs('gs_sweep', x, y, 60, w, .35, { pop: 1, hold: .3, rot: a, tint: RED });
// 闇の騎士だけの技の進み方(ホストが計算)
function dknightStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r }), ang = a => Math.atan2(Math.sin(a) * YS, Math.cos(a));
  if (k === 'dvslash') { const T = .85 * w; if (t < T) turn(toP, 2.5 * f); else { if (t < T + .1) fwd(700); if (!A.done && t >= T + .1) { A.done = 1; strike('tailsw', M.x, M.y, 230 * AR, M.a); FX.shake = 12; sfx('bigswing'); const p = front(150); redCut(p.x, p.y, 320, ang(M.a) - .6); fxs('kt_age', p.x, p.y, 90, 220, .4, { pop: 1, hold: .3, tint: RED }); } if (t > T + .9) endA(); } return true; }
  if (k === 'drend') { const T = .5 * w, g = .32; if (t < T - .1) turn(toP, 3 * f);
    A.n = A.n || 0; for (let i = 0; i < 4; i++) if (A.n === i && t >= T + i * g) { A.n = i + 1; turn(toP, 99); fwd(0); M.x += Math.cos(M.a) * 40; M.y += Math.sin(M.a) * 40; const big = i === 3, p = front(big ? 180 : 165); strike(big ? 'slam' : 'claw', p.x, p.y, (big ? 130 : 100) * AR); FX.shake = big ? 15 : 7; sfx(big ? 'crash' : 'swing'); redCut(p.x, p.y, big ? 300 : 230, ang(M.a) + (i % 2 ? .7 : -.7)); if (big) impact(p.x, p.y, 1.3); }
    if (t > T + 3 * g + .85) endA(); return true; }
  if (k === 'dwave') { // 紅の剣波: 振り下ろした所から紅い剣の波がまっすぐ進む
    const T = 1.0 * w; if (t < T) { turn(toP, 2.5 * f); A.a0 = M.a; }
    else { const L = cl((t - T - .1) / .55, 0, 1) * 820; A.q = A.q ?? 140; while (A.q < L) { const x = M.x + Math.cos(A.a0) * A.q, y = M.y + Math.sin(A.a0) * A.q; strike('claw', x, y, 80 * AR); fxs('slash_r', x, y, 60, 190, .35, { pop: 1, hold: .2, rot: ang(A.a0) + Math.PI / 2 }); A.q += 90; }
      if (!A.done && t >= T + .1) { A.done = 1; FX.shake = 12; sfx('bigswing'); } if (t > T + 1.0) endA(); }
    return true; }
  if (k === 'dblink') { // 闇渡り: 消えて、ハンターの向こう側に現れて斬る
    const T = .6 * w; if (t < T) turn(toP, 2);
    else { A.fade = t > T + .15 && t < T + .85;
      if (t < T + .45) { A.px = cl(tx, 80, W - 80); A.py = cl(ty, 80, H - 80); }
      else if (!A.mv && t >= T + .7) { A.mv = 1; const a = Math.atan2(A.py - M.y, A.px - M.x); M.x = cl(A.px + Math.cos(a) * 170, 80, W - 80); M.y = cl(A.py + Math.sin(a) * 170, 80, H - 80); M.a = a + Math.PI; }
      if (!A.done && t >= T + .95) { A.done = 1; strike('claw', A.px, A.py, 130 * AR); FX.shake = 10; sfx('bigswing'); redCut(A.px, A.py, 300, ang(M.a)); }
      if (t > T + 1.7) endA(); }
    return true; }
  if (k === 'dpierce') { const T = .8 * w; if (t < T) turn(toP, 2.8 * f); else if (t < T + .6) { fwd(1600); if (t - (A.lh || 0) > .12) { A.lh = t; const p = front(140); strike('claw', p.x, p.y, 90 * AR); fxs('thrust', p.x, p.y, 80, 200, .25, { rot: ang(M.a), tint: RED, hold: .2 }); } } else if (t > T + 1.05) endA(); return true; }
  if (k === 'dstomp') { const T = .7 * w; if (t < T) turn(toP, 2 * f); else { if (!A.done && t >= T + .08) { A.done = 1; strike('slam', M.x, M.y, 170 * AR); impact(M.x, M.y, 1.4); fxs('crack', M.x, M.y, 0, 330, 1.4, { g: 1, add: 0, hold: .5, tint: RED }); FX.shake = 14; sfx('crash'); } if (t > T + .8) endA(); } return true; }
  if (k === 'dmoon') { // 必殺 血月落とし: 跳んでハンターの所へ叩き落とし、少しして紅い柱が8本
    const T = 1.3, J = 1.1; if (t < T) { turn(toP, 2); A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); A.sx = M.x; A.sy = M.y; }
    else if (t < T + J) { const u = (t - T) / J; M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 420; }
    else { M.jz = 0; if (!A.done) { A.done = 1; strike('cata', A.lx, A.ly, 200 * AR); impact(A.lx, A.ly, 2.3); fxs('kt_nuke', A.lx, A.ly, 60, 420, .6, { pop: 1, hold: .3, tint: RED }); FX.shake = 22; FX.flash = .25; sfx('explode'); }
      A.n = A.n || 0; if (A.n === 0 && t >= T + J + .6) { A.n = 1; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = A.lx + Math.cos(a) * 330, y = A.ly + Math.sin(a) * 330; strike('claw', x, y, 85 * AR); fxs('pillar', x, y, 120, 150, .8, { pop: 1, hold: .4, tint: RED }); } FX.shake = 12; sfx('crash'); }
      if (t > T + J + 1.7) endA(); }
    return true; }
  if (k === 'dslay') { // 必殺 千刃の嵐: 6回、ハンターのまわりの闇から現れて斬り抜ける
    const T = 1.2, per = .55, aim = .35; if (t < T) { turn(toP, 1.5); A.fade = t > 1.0; }
    else if (t < T + 6 * per) { const i = Math.floor((t - T) / per), u = t - T - i * per;
      if (A.i !== i) { A.i = i; A.lx = cl(tx, 80, W - 80); A.ly = cl(ty, 80, H - 80); const a = i * 2.4 + Math.random() * .4; M.x = cl(A.lx + Math.cos(a) * 320, 80, W - 80); M.y = cl(A.ly + Math.sin(a) * 320, 80, H - 80); M.a = Math.atan2(A.ly - M.y, A.lx - M.x); A.sx = M.x; A.sy = M.y; A.hit = 0; }
      A.fade = u < .14;
      if (u >= aim) { const v = cl((u - aim) / .15, 0, 1), L = 640; M.x = cl(A.sx + Math.cos(M.a) * L * v, 60, W - 60); M.y = cl(A.sy + Math.sin(M.a) * L * v, 60, H - 60);
        if (!A.hit && v > .45) { A.hit = 1; strike('claw', A.lx, A.ly, 110 * AR); redCut(A.lx, A.ly, 280, ang(M.a)); FX.shake = 9; sfx('bigswing'); } } }
    else { A.fade = 0; if (t > T + 6 * per + .5) endA(); }
    return true; }
  return false;
}
// 氷の巨大熊の攻撃の選び方: 近くは氷爪・噛みつき・叩きつけ・尻もち(後ろ)、中くらいは腹すべり・凍てつく息・氷柱呼び、遠くは腹すべりと氷柱
function chooseBear(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'bglacier' : 'bblizzard'); return; }
  if (back && d < 300) { matk('bhip'); return; }
  if (d < 270) { if (r < .35) matk('bswipe'); else if (r < .6) matk('bbite'); else if (r < .85) matk('bslam'); else matk('bbreath'); }
  else if (d < 600) { if (r < .3) matk('bslide'); else if (r < .6) matk('bbreath'); else if (r < .82) matk('bicicle'); else { M.mode = 'move'; M.t = .9; } }
  else { if (r < .45) matk('bslide'); else if (r < .8) matk('bicicle'); else { M.mode = 'move'; M.t = 1.3; } }
}
const iceBurst = (x, y, k = 1) => { fxs('ice', x, y, 40 * k, 150 * k, .8, { pop: 1, hold: .4, add: 0 }); fxs('mg_iceflower', x, y, 20 * k, 130 * k, .7, { pop: 1, hold: .3 }); fxs('crack', x, y, 0, 140 * k, 1.2, { g: 1, add: 0, hold: .5, tint: '#9ad8ff' }); };
// 氷の巨大熊だけの技の進み方(ホストが計算)
function bearStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r }), ang = Math.atan2(Math.sin(M.a) * YS, Math.cos(M.a));
  if (k === 'bswipe') { const T = .8 * w; if (t < T) turn(toP, 2.6 * f); else { if (t < T + .12) fwd(600); if (!A.done && t >= T + .1) { A.done = 1; strike('tailsw', M.x, M.y, 250 * AR, M.a); FX.shake = 11; sfx('bigswing'); const p = front(170); fxs('gs_sweep', p.x, p.y, 60, 330, .35, { pop: 1, hold: .3, rot: ang, tint: '#9ad8ff' }); } if (t > T + .9) endA(); } return true; }
  if (k === 'bslam') { const T = 1.15 * w; if (t < T) turn(toP, 2 * f); else { if (t < T + .15) fwd(500); if (!A.done && t >= T + .15) { A.done = 1; const p = front(210); strike('slam', p.x, p.y, 140 * AR); impact(p.x, p.y, 1.8); iceBurst(p.x, p.y, 1.2); FX.shake = 20; sfx('crash'); }
      A.n = A.n || 0; for (let i = 0; i < 3; i++) if (A.n === i && t >= T + .4 + i * .18) { A.n = i + 1; const p = front(380 + i * 150); strike('claw', p.x, p.y, 80 * AR); iceBurst(p.x, p.y, .9); sfx('stone'); }
      if (t > T + 1.2) endA(); } return true; }
  if (k === 'bbite') { const T = .7 * w; if (t < T) turn(toP, 3 * f); else { if (t < T + .12) fwd(1400); if (!A.done && t >= T + .1) { A.done = 1; const p = front(220); strike('claw', p.x, p.y, 100 * AR); FX.shake = 9; sfx('heavy'); fxs('hit', p.x, p.y, 60, 140, .3, { pop: 1, hold: .2 }); } if (t > T + .9) endA(); } return true; }
  if (k === 'bslide') { // 腹すべり: 1.1秒まっすぐすべる。通った所に氷の粒
    const T = .6 * w; if (t < T) turn(toP, 3 * f);
    else if (t < T + 1.1) { fwd(1300 * (1 - (t - T) / 1.6)); if (t - (A.lh || 0) > .16) { A.lh = t; const p = front(150); strike('claw', p.x, p.y, 105 * AR); fxs('frost', M.x, M.y, 10, 170, .8, { add: 0, alpha: .7, grow: .4 }); } }
    else if (t > T + 1.45) endA();
    return true; }
  if (k === 'bbreath') { // 凍てつく息: 首を振りながら扇の形に冷気(浴びている間少しずつ減る)
    const T = .9 * w; if (t < T) { turn(toP, 2.5 * f); A.a0 = M.a; }
    else if (t < T + 1.4) { const u = (t - T) / 1.4, a = A.a0 - .6 + u * 1.2; M.a = a; strike('breath', M.x, M.y, 420 * AR, a); if (t - (A.lh || 0) > .07) { A.lh = t; const q = 120 + Math.random() * 300; fxs('mg_frost', M.x + Math.cos(a) * q, M.y + Math.sin(a) * q, 70, 90 + q * .3, .5, { alpha: .7, grow: .5 }); } }
    else if (t > T + 1.7) endA();
    return true; }
  if (k === 'bicicle') { // 氷柱呼び: ハンターのまわりに氷柱が5本落ちる(最後はハンターの真上)
    const T = .9 * w; if (t < T) turn(toP, 2);
    else { A.ps = A.ps || []; for (let i = 0; i < 5; i++) if (A.ps.length === i && t >= T + i * .22) { const a = Math.random() * TAU, r = i === 4 ? 0 : 110 + Math.random() * 160; A.ps.push({ x: cl(tx + Math.cos(a) * r, 80, W - 80), y: cl(ty + Math.sin(a) * r, 80, H - 80), at: T + i * .22 + .7 }); }
      for (const q of A.ps) if (!q.done && t >= q.at) { q.done = 1; strike('slam', q.x, q.y, 90 * AR); fxs('ice', q.x, q.y, 140, 120, .9, { pop: 1, hold: .5, add: 0 }); iceBurst(q.x, q.y, .7); FX.shake = 7; sfx('stone'); }
      if (t > T + 2.0) endA(); }
    return true; }
  if (k === 'bhip') { const T = .6 * w; if (t < T) turn(toP + Math.PI, 2 * f); else { if (t < T + .32) fwd(-500); if (!A.done && t >= T + .32) { A.done = 1; const p = front(-230); strike('slam', p.x, p.y, 150 * AR); impact(p.x, p.y, 1.6); FX.shake = 16; sfx('crash'); } if (t > T + 1.3) endA(); } return true; }
  if (k === 'bglacier') { // 必殺 氷河割り: 叩きつけた所から5方向へ氷の割れ目が順に伸びる
    const T = 1.7; if (t < T) turn(toP, 1.5);
    else { const c = front(200); if (!A.done && t >= T + .15) { A.done = 1; strike('cata', c.x, c.y, 180 * AR); impact(c.x, c.y, 2.2); iceBurst(c.x, c.y, 1.6); FX.shake = 22; FX.flash = .2; sfx('explode'); A.cx = c.x; A.cy = c.y; }
      A.n = A.n || 0; while (A.done && A.n < 6 && t >= T + .45 + A.n * .16) { const r = 260 + A.n * 120; for (let j = 0; j < 5; j++) { const a = M.a + (j - 2) * .62, x = A.cx + Math.cos(a) * r, y = A.cy + Math.sin(a) * r; if (x < 40 || x > W - 40 || y < 40 || y > H - 40) continue; strike('claw', x, y, 75 * AR); iceBurst(x, y, .8); } A.n++; FX.shake = 9; sfx('stone'); }
      if (t > T + 2.1) endA(); }
    return true; }
  if (k === 'bblizzard') { // 必殺 大吹雪: 熊から 260 より外がずっと吹雪(近くに入れば安全)
    const T = 1.2; if (t < T) turn(toP, 1.5);
    else { if (t < T + 3.2) { strike('cold', M.x, M.y, 260 * AR); if (t - (A.lh || 0) > .05) { A.lh = t; for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, r = 320 + Math.random() * 700; fxs('frost', cl(M.x + Math.cos(a) * r, 0, W), cl(M.y + Math.sin(a) * r, 0, H), 60, 140, .7, { alpha: .35, grow: .5 }); } } if (!A.done) { A.done = 1; FX.flash = .15; sfx('roar'); } }
      if (t > T + 3.7) endA(); }
    return true; }
  return false;
}
// 雷の大鷲の攻撃の選び方: 近くはくちばし・雷風・尾羽ばらい(後ろ)、中くらいは急降下・低空かすめ・雷球、遠くは雷呼びと雷球
function chooseEagle(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'estorm' : 'ezenith'); return; }
  if (back && d < 280) { matk('etail'); return; }
  if (d < 240) { if (r < .35) matk('epeck'); else if (r < .65) matk('egust'); else if (r < .85) matk('etail'); else matk('ebolt'); }
  else if (d < 620) { if (r < .3) matk('edive'); else if (r < .55) matk('erake'); else if (r < .8) matk('eorb'); else matk('ebolt'); }
  else { if (r < .4) matk('ebolt'); else if (r < .7) matk('eorb'); else matk('edive'); }
}
const skyBolt = (x, y, s, net0) => { G.bolts.push({ x, y, t: 0, s, tint: '#ffe45a' }); if (!net0 && net && net.isHost) net.broadcast({ t: 'sbolt', x, y, s }); }; // 空から1本の雷が落ちる(雷の絵 bolt を1枚で。持ち主の希望)
const zap = (x, y, R, big) => { strike(big ? 'cata' : 'slam', x, y, R * AR); skyBolt(x, y, big ? 1.4 : 1); fxs('bw_spark', x, y, 20, R * 1.6, .4, { pop: 1, hold: .3, tint: '#ffe45a' }); FX.shake = big ? 18 : 9; FX.flash = big ? .2 : .06; sfx('thunder'); };
// 雷の大鷲だけの技の進み方(ホストが計算)
function eagleStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r }), ang = Math.atan2(Math.sin(M.a) * YS, Math.cos(M.a));
  if (k === 'epeck') { const T = .6 * w; if (t < T) turn(toP, 3 * f); else { if (t < T + .08) fwd(1500); if (!A.done && t >= T + .07) { A.done = 1; const p = front(190); strike('claw', p.x, p.y, 75 * AR); FX.shake = 7; sfx('pierce'); fxs('thrust', p.x, p.y, 90, 160, .25, { rot: ang, hold: .2, tint: '#ffe45a' }); } if (t > T + .8) endA(); } return true; }
  if (k === 'edive') { // 急降下: 0.9秒で舞い上がりながらねらい、ねらった所へ突っ込む
    const T = .5 * w, U = .9; if (t < T) turn(toP, 3 * f);
    else if (t < T + U) { const u = (t - T) / U; M.jz = Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * 320 * (u < .65 ? 1 : 1 - (u - .65) / .35); if (u < .6) { A.lx = cl(tx, 100, W - 100); A.ly = cl(ty, 100, H - 100); A.sx = M.x; A.sy = M.y; turn(toP, 6); } else { const v = (u - .6) / .4; M.x = A.sx + (A.lx - A.sx) * v; M.y = A.sy + (A.ly - A.sy) * v; } }
    else { M.jz = 0; if (!A.done) { A.done = 1; strike('slam', A.lx, A.ly, 120 * AR); impact(A.lx, A.ly, 1.3); FX.shake = 14; sfx('crash'); } if (t > T + U + .7) endA(); }
    return true; }
  if (k === 'egust') { const T = .9 * w; if (t < T) turn(toP, 2.5 * f); else { if (!A.done && t >= T + .12) { A.done = 1; strike('gust', M.x, M.y, 480 * AR, M.a); strike('claw', front(160).x, front(160).y, 110 * AR); FX.shake = 10; sfx('bigswing'); for (let i = 1; i <= 4; i++) { const p = front(100 + i * 90); fxs('dust1', p.x, p.y, 30, 120 + i * 30, .6, { add: 0, alpha: .6, grow: .6 }); } const p = front(220); fxs('bw_spark', p.x, p.y, 40, 220, .4, { pop: 1, hold: .2, tint: '#ffe45a' }); } if (t > T + 1.0) endA(); } return true; }
  if (k === 'ebolt') { // 雷呼び: ハンターの所へ3回、少しずつ遅れて雷が落ちる
    const T = .7 * w; if (t < T) turn(toP, 2);
    else { A.ps = A.ps || []; for (let i = 0; i < 3; i++) if (A.ps.length === i && t >= T + i * .45) A.ps.push({ x: cl(tx, 80, W - 80), y: cl(ty, 80, H - 80), at: T + i * .45 + .75 });
      for (const q of A.ps) if (!q.done && t >= q.at) { q.done = 1; zap(q.x, q.y, 105); }
      if (t > T + 2.0) endA(); }
    return true; }
  if (k === 'erake') { const T = .6 * w; if (t < T) turn(toP, 3 * f); else if (t < T + .8) { fwd(1500); M.jz = 60; if (t - (A.lh || 0) > .14) { A.lh = t; const p = front(110); strike('claw', p.x, p.y, 95 * AR); } } else { M.jz = 0; if (t > T + 1.15) endA(); } return true; }
  if (k === 'eorb') { // 雷球: 雷の球を3つ(真ん中・左右)
    const T = .8 * w; if (t < T) turn(toP, 3 * f);
    else { if (!A.done && t >= T + .1) { A.done = 1; const dd = Math.min(650, Math.max(260, d)), list = [-.4, 0, .4].map((sd, i) => ({ x: cl(M.x + Math.cos(M.a + sd) * dd, 60, W - 60), y: cl(M.y + Math.sin(M.a + sd) * dd, 60, H - 60), d: i * .08 })), msg = { list, sx: front(60).x, sy: M.y, orb: 1, fire: 1 }; addStones(msg); if (net && net.isHost) net.broadcast({ t: 'stones', ...msg }); sfx('cast'); }
      if (t > T + 1.3) endA(); }
    return true; }
  if (k === 'etail') { const T = .55 * w; if (t < T) turn(toP + Math.PI, 2 * f); else { if (!A.done && t >= T + .12) { A.done = 1; strike('tailsw', M.x, M.y, 240 * AR, M.a + Math.PI); FX.shake = 9; sfx('bigswing'); } if (t > T + .8) endA(); } return true; }
  if (k === 'estorm') { // 必殺 雷霆の嵐: 高く舞い、ハンターの所を通る雷の帯を4本(縦横交互)
    const T = 1.2; M.jz = t < T ? 260 * t / T : t < T + 3.4 ? 260 : 260 * Math.max(0, 1 - (t - T - 3.4) / .5);
    if (t < T) turn(toP, 2);
    else { A.ps = A.ps || []; for (let i = 0; i < 4; i++) if (A.ps.length === i && t >= T + i * .75) A.ps.push({ x: cl(tx, 80, W - 80), y: cl(ty, 80, H - 80), v: i % 2, at: T + i * .75 + .8 });
      for (const q of A.ps) if (!q.done && t >= q.at) { q.done = 1; for (let j = -5; j <= 5; j++) { const x = q.v ? q.x : q.x + j * 140, y = q.v ? q.y + j * 110 : q.y; if (x < 40 || x > W - 40 || y < 40 || y > H - 40) continue; strike('claw', x, y, 85 * AR); skyBolt(x, y, .8); } FX.shake = 12; FX.flash = .1; sfx('thunder'); }
      if (t > T + 3.9) { M.jz = 0; endA(); } }
    return true; }
  if (k === 'ezenith') { // 必殺 天雷墜とし: 見えないほど高く昇り、ハンターの所へ落ちて雷の輪を2重に広げる
    const T = 1.0, U = 1.6;
    if (t < T) { turn(toP, 2); M.jz = 1200 * (t / T) * (t / T); }
    else if (t < T + U) { M.jz = t < T + U - .2 ? 1400 : 1400 * (T + U - t) / .2; if (t < T + U - .5) { A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); } else { M.x = A.lx; M.y = A.ly; } }
    else { M.jz = 0; if (!A.done) { A.done = 1; zap(A.lx, A.ly, 190, 1); impact(A.lx, A.ly, 2.2); }
      A.n = A.n || 0; for (let i = 0; i < 2; i++) if (A.n === i && t >= T + U + .4 + i * .45) { A.n = i + 1; const r = (260 + i * 220) * AR * .6; strike('ring', A.lx, A.ly, r); for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; skyBolt(A.lx + Math.cos(a) * r, A.ly + Math.sin(a) * r, .7); } FX.shake = 12; sfx('thunder'); }
      if (t > T + U + 1.5) endA(); }
    return true; }
  return false;
}
// 氷の女王の攻撃の選び方: 近くは杖打ち・凍気の舞・雪の舞(離れる)、中くらいは天氷槍・凍結の道・氷鏡の牢・氷晶の衛星、遠くは天氷槍と凍結の道
function chooseIceq(d, toP) {
  const r = Math.random();
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'qzero' : 'qprison'); return; }
  if (d < 230) { if (r < .3) matk('qstaff'); else if (r < .6) matk('qwhirl'); else if (r < .8) matk('qblink'); else matk('qorbit'); }
  else if (d < 650) { if (r < .25) matk('qspear'); else if (r < .45) matk('qpath'); else if (r < .65) matk('qmirror'); else if (r < .85) matk('qorbit'); else { M.mode = 'move'; M.t = .8; } }
  else { if (r < .45) matk('qspear'); else if (r < .8) matk('qpath'); else matk('qmirror'); }
}
const frostBurst = (x, y, k = 1) => { fxs('mg_iceflower', x, y, 20 * k, 140 * k, .7, { pop: 1, hold: .3 }); fxs('mg_frost', x, y, 40 * k, 160 * k, .6, { grow: .5, alpha: .8 }); };
// 氷の女王だけの技の進み方(ホストが計算)
function iceqStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r }), ang = Math.atan2(Math.sin(M.a) * YS, Math.cos(M.a));
  if (k === 'qstaff') { const T = .6 * w; if (t < T) turn(toP, 3 * f); else { if (t < T + .1) fwd(500); if (!A.done && t >= T + .1) { A.done = 1; strike('tailsw', M.x, M.y, 200 * AR, M.a); FX.shake = 7; sfx('swing'); const p = front(130); fxs('gs_sweep', p.x, p.y, 70, 260, .35, { pop: 1, hold: .3, rot: ang, tint: '#8ad8ff' }); } if (t > T + .8) endA(); } return true; }
  if (k === 'qwhirl') { const T = .7 * w; if (t < T) turn(toP, 2 * f); else { if (!A.done && t >= T + .3) { A.done = 1; strike('slam', M.x, M.y, 200 * AR); FX.shake = 9; sfx('bigswing'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; frostBurst(M.x + Math.cos(a) * 140, M.y + Math.sin(a) * 140, .8); } } if (t > T + 1.1) endA(); } return true; }
  if (k === 'qspear') { // 天氷槍: ねらった所(ハンター)に大きな氷の槍が落ちる。刺さった所から少しして冷気が広がる
    const T = .8 * w; if (t < T) { turn(toP, 2); A.lx = cl(tx, 80, W - 80); A.ly = cl(ty, 80, H - 80); }
    else { if (t < T + .35) { A.lx += (cl(tx, 80, W - 80) - A.lx) * Math.min(1, dt * 3); A.ly += (cl(ty, 80, H - 80) - A.ly) * Math.min(1, dt * 3); }
      if (!A.done && t >= T + .75) { A.done = 1; strike('slam', A.lx, A.ly, 120 * AR); fxs('ice', A.lx, A.ly, 120, 170, 1.4, { pop: 1, hold: .6, add: 0 }); impact(A.lx, A.ly, 1.5); FX.shake = 14; sfx('crash'); }
      if (A.done === 1 && t >= T + 1.15) { A.done = 2; strike('ring', A.lx, A.ly, 200 * AR * .6); frostBurst(A.lx, A.ly, 1.6); sfx('stone'); }
      if (t > T + 1.5) endA(); }
    return true; }
  if (k === 'qmirror') { // 氷鏡の牢: ハンターの四方に氷の鏡。しばらくして鏡が砕け、その間(真ん中)に冷気が集まる
    const T = .7 * w; if (t < T) { turn(toP, 2); A.lx = cl(tx, 160, W - 160); A.ly = cl(ty, 160, H - 160); }
    else { if (!A.m) { A.m = 1; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; fxs('ice', A.lx + Math.cos(a) * 180, A.ly + Math.sin(a) * 180, 90, 120, 1.5, { pop: 1, hold: .8, add: 0 }); } sfx('stone'); }
      if (!A.done && t >= T + 1.4) { A.done = 1; strike('slam', A.lx, A.ly, 165 * AR); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; frostBurst(A.lx + Math.cos(a) * 180, A.ly + Math.sin(a) * 180, 1); } frostBurst(A.lx, A.ly, 1.5); FX.shake = 12; sfx('crash'); }
      if (t > T + 1.9) endA(); }
    return true; }
  if (k === 'qpath') { // 凍結の道: 前へまっすぐ氷が走る。当たると少しの間凍りついて動けない
    const T = .65 * w; if (t < T) { turn(toP, 2.5 * f); A.a0 = M.a; }
    else { const L = cl((t - T - .15) / .45, 0, 1) * 900; A.q = A.q ?? 90; while (A.q < L) { const x = M.x + Math.cos(A.a0) * A.q, y = M.y + Math.sin(A.a0) * A.q; if (x > 30 && x < W - 30 && y > 30 && y < H - 30) { strike('freeze', x, y, 75 * AR); fxs('ice', x, y, 30, 80, 1.6, { pop: 1, hold: .7, add: 0 }); } A.q += 75; }
      if (!A.done && t >= T + .15) { A.done = 1; sfx('stone'); } if (t > T + 1.2) endA(); }
    return true; }
  if (k === 'qblink') { // 雪の舞: 消えて、ハンターから離れた所に現れる。消えた所に冷気が残って弾ける
    const T = .5 * w; if (t < T) turn(toP, 2);
    else { A.fade = t > T + .2 && t < T + .9; if (!A.mv && t >= T + .5) { A.mv = 1; A.ox = M.x; A.oy = M.y; const a = Math.atan2(M.y - ty, M.x - tx) + (Math.random() - .5) * 1.2; M.x = cl(tx + Math.cos(a) * 520, 120, W - 120); M.y = cl(ty + Math.sin(a) * 520, 120, H - 120); M.a = Math.atan2(ty - M.y, tx - M.x); }
      if (!A.done && t >= T + .85) { A.done = 1; strike('slam', A.ox, A.oy, 150 * AR); frostBurst(A.ox, A.oy, 1.3); FX.shake = 8; sfx('stone'); }
      if (t > T + 1.3) endA(); }
    return true; }
  if (k === 'qorbit') { // 氷晶の衛星: 3つの氷晶が女王のまわりを回る(2.4秒)
    const T = .7 * w; if (t < T) turn(toP, 2);
    else if (t < T + 2.4) { turn(toP, .6); fwd(140); const u = t - T, r = 150 + Math.min(1, u / .5) * 90; A.os = []; for (let i = 0; i < 3; i++) { const a = u * 3.2 + i / 3 * TAU; A.os.push({ x: M.x + Math.cos(a) * r, y: M.y + Math.sin(a) * r }); }
      if (t - (A.lh || 0) > .08) { A.lh = t; for (const o of A.os) { strike('claw', o.x, o.y, 55 * AR); fxs('mg_iceflower', o.x, o.y, 70, 80, .25, { hold: .2, alpha: .9 }); } } }
    else { A.os = null; if (t > T + 2.7) endA(); }
    return true; }
  if (k === 'qzero') { // 必殺 絶対零度: 雪の結晶の印を4つ置き、2.7秒後に印の外すべてが凍る
    const T = 1.0; if (t < T) turn(toP, 1.5);
    else { if (!A.sp) { A.sp = []; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.random() * .8; A.sp.push({ x: cl(tx + Math.cos(a) * 330, 120, W - 120), y: cl(ty + Math.sin(a) * 330, 120, H - 120) }); } }
      if (!A.done && t >= T + 2.7) { A.done = 1; strike('zero', M.x, M.y, 95 * AR, 0, { sp: A.sp }); FX.flash = .35; FX.shake = 22; sfx('explode'); for (let i = 0; i < 26; i++) fxs('ice', Math.random() * W, Math.random() * H, 60, 110, 1.2, { pop: 1, hold: .5, add: 0 }); }
      if (t > T + 3.6) endA(); }
    return true; }
  if (k === 'qprison') { // 必殺 永久氷獄: ハンターのまわりに氷の輪が3回、外から内へ狭まり、最後は真ん中に氷の柱
    const T = 1.1; if (t < T) { turn(toP, 1.5); A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); }
    else { A.n = A.n || 0; const RR = [560, 380, 200];
      for (let i = 0; i < 3; i++) if (A.n === i && t >= T + .7 + i * .55) { A.n = i + 1; const r = RR[i] * AR * .6; strike('ring', A.lx, A.ly, r); for (let j = 0; j < 14; j++) { const a = j / 14 * TAU; fxs('ice', A.lx + Math.cos(a) * r, A.ly + Math.sin(a) * r, 40, 90, .9, { pop: 1, hold: .4, add: 0 }); } FX.shake = 10; sfx('stone'); }
      if (A.n === 3 && t >= T + 2.3) { A.n = 4; strike('cata', A.lx, A.ly, 110 * AR); fxs('ice', A.lx, A.ly, 120, 200, 1.4, { pop: 1, hold: .6, add: 0 }); frostBurst(A.lx, A.ly, 1.8); FX.shake = 18; FX.flash = .2; sfx('explode'); }
      if (t > T + 2.8) endA(); }
    return true; }
  return false;
}
// 線の形の予告(太さ w、波紋は真ん中の線から外へ)
const segPath = (x1, y1, x2, y2, w) => q => { const L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L * w * q, ny = (x2 - x1) / L * w * q; ctx.moveTo(x1 + nx, (y1 + ny) * YS); ctx.lineTo(x2 + nx, (y2 + ny) * YS); ctx.lineTo(x2 - nx, (y2 - ny) * YS); ctx.lineTo(x1 - nx, (y1 - ny) * YS); ctx.closePath(); };
// 雷獣の攻撃の選び方: 近くは雷牙・放電・稲妻回転、中くらいは雷鳴の体当たり・雷跳び・雷球、遠くは雷柱と体当たり
function chooseTbeast(d, toP) {
  const r = Math.random();
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'tthunder' : 'tcage'); return; }
  if (d < 250) { if (r < .35) matk('tbite'); else if (r < .6) matk('tspin'); else if (r < .85) matk('tdischarge'); else matk('tleap'); }
  else if (d < 650) { if (r < .3) matk('tcharge'); else if (r < .55) matk('tleap'); else if (r < .8) matk('tball'); else matk('tpylon'); }
  else { if (r < .4) matk('tcharge'); else if (r < .75) matk('tpylon'); else matk('tball'); }
}
const tZap = (x, y, R, big) => { strike(big ? 'cata' : 'slam', x, y, R * AR); skyBolt(x, y, (big ? 260 : 170) / 180); fxs('bw_spark', x, y, 20, R * 1.5, .4, { pop: 1, hold: .3, tint: '#ffe45a' }); FX.shake = big ? 16 : 8; sfx('thunder'); };
// 線にそって当たりを並べる(雷柱のあいだを走る雷)
const lineStrike = (x1, y1, x2, y2, r) => { const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L / 70)); strike('seg', x1, y1, r, 0, { x2, y2, flat: 1, dm: 36, kb: 380 }); for (let i = 0; i <= n; i++) { const u = i / n, x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u; if (i % 2 === 0) fxs('bw_spark', x, y, 40, 110, .35, { pop: 1, hold: .2, tint: '#ffe45a' }); } };
// 雷獣だけの技の進み方(ホストが計算)
function tbeastStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r });
  if (k === 'tbite') { const T = .55 * w; if (t < T) turn(toP, 3.5 * f); else { if (t < T + .1) fwd(1600); if (!A.done && t >= T + .08) { A.done = 1; const p = front(200); strike('claw', p.x, p.y, 95 * AR); fxs('bw_spark', p.x, p.y, 60, 160, .3, { pop: 1, hold: .2, tint: '#ffe45a' }); FX.shake = 8; sfx('heavy'); } if (t > T + .85) endA(); } return true; }
  if (k === 'tcharge') { // 体当たり: 0.4秒で駆け抜け、通った跡に雷が残って少しして弾ける
    const T = .9 * w; if (t < T) { turn(toP, 3 * f); A.sx = M.x; A.sy = M.y; }
    else { A.fade = t > T + .03 && t < T + .45;
      if (t < T + .4) { fwd(2600); if (t - (A.lh || 0) > .06) { A.lh = t; const p = front(120); strike('claw', p.x, p.y, 100 * AR); } A.ex = M.x; A.ey = M.y; }
      if (!A.done && t >= T + .9) { A.done = 1; lineStrike(A.sx, A.sy, A.ex, A.ey, 80 * AR); FX.shake = 10; sfx('thunder'); }
      if (t > T + 1.0) endA(); }
    return true; }
  if (k === 'tdischarge') { const T = 1.0 * w; if (t < T) turn(toP, 1.5); else { if (!A.done && t >= T + .1) { A.done = 1; strike('slam', M.x, M.y, 230 * AR); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; fxs('mg_bolt', M.x + Math.cos(a) * 170, M.y + Math.sin(a) * 170, 120, 130, .4, { pop: 1, hold: .25, tint: i % 2 ? '#ffe45a' : '#d8a0ff' }); } FX.shake = 14; FX.flash = .12; sfx('thunder'); } if (t > T + .95) endA(); } return true; }
  if (k === 'tleap') { // 雷跳び: 左右に振れながら3回跳び、着地ごとに足元へ雷
    const T = .45 * w, g = .42; if (t < T) turn(toP, 3);
    else { const i = Math.min(2, Math.floor((t - T) / g)), u = t - T - i * g;
      if (A.i !== i) { A.i = i; const side = (i % 2 ? 1 : -1) * .7, a = Math.atan2(ty - M.y, tx - M.x) + side; A.vx = Math.cos(a); A.vy = Math.sin(a); A.hit = 0; M.a = Math.atan2(ty - M.y, tx - M.x); }
      if (u > .2 && u < .38) { M.x = cl(M.x + A.vx * 1400 * dt, 80, W - 80); M.y = cl(M.y + A.vy * 1400 * dt, 80, H - 80); M.jz = Math.sin((u - .2) / .18 * Math.PI) * 90; } else M.jz = 0;
      if (!A.hit && u >= .38) { A.hit = 1; tZap(M.x, M.y, 120); }
      if (t > T + 3 * g + .45) { M.jz = 0; endA(); } }
    return true; }
  if (k === 'tspin') { const T = .6 * w; if (t < T) turn(toP, 2 * f); else { if (!A.done && t >= T + .2) { A.done = 1; strike('slam', M.x, M.y, 250 * AR); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fxs('gs_sweep', M.x + Math.cos(a) * 160, M.y + Math.sin(a) * 160, 60, 200, .35, { pop: 1, hold: .25, rot: a + Math.PI / 2, tint: '#d8a0ff' }); } FX.shake = 11; sfx('bigswing'); } if (t > T + 1.0) endA(); } return true; }
  if (k === 'tball') { // 雷球: ゆっくり進む雷の球。通った所がしびれる
    const T = .8 * w; if (t < T) { turn(toP, 3 * f); A.a0 = M.a; }
    else { const L = cl((t - T - .1) / 1.1, 0, 1) * 900; A.q = A.q ?? 140; while (A.q < L) { const x = M.x + Math.cos(A.a0) * A.q, y = M.y + Math.sin(A.a0) * A.q; strike('claw', x, y, 85 * AR); fxs('orb_p', x, y, 80, 120, .3, { hold: .2, tint: '#ffe45a', add: 1 }); fxs('bw_spark', x, y, 80, 160, .3, { pop: 1, hold: .2, tint: '#ffe45a' }); A.q += 60; }
      if (!A.done && t >= T + .1) { A.done = 1; sfx('cast'); } if (t > T + 1.3) endA(); }
    return true; }
  if (k === 'tpylon') { // 雷柱: ハンターを囲む3本の柱。少しして柱と柱の間を雷が走り、最後に柱に雷が落ちる
    const T = .8 * w; if (t < T) { turn(toP, 2); A.lx = cl(tx, 200, W - 200); A.ly = cl(ty, 200, H - 200); }
    else { if (!A.ps) { const a0 = Math.random() * TAU; A.ps = [0, 1, 2].map(i => ({ x: cl(A.lx + Math.cos(a0 + i * TAU / 3) * 280, 60, W - 60), y: cl(A.ly + Math.sin(a0 + i * TAU / 3) * 280, 60, H - 60) })); for (const q of A.ps) fxs('mg_bolt', q.x, q.y, 120, 110, 1.4, { hold: .9, tint: '#d8a0ff', alpha: .7 }); sfx('cast'); }
      if (!A.done && t >= T + 1.2) { A.done = 1; for (let i = 0; i < 3; i++) { const a = A.ps[i], b = A.ps[(i + 1) % 3]; lineStrike(a.x, a.y, b.x, b.y, 50 * AR); } FX.shake = 12; FX.flash = .1; sfx('thunder'); }
      if (A.done === 1 && t >= T + 1.6) { A.done = 2; for (const q of A.ps) tZap(q.x, q.y, 110); }
      if (t > T + 2.0) endA(); }
    return true; }
  if (k === 'tthunder') { // 必殺 万雷: 3秒のあいだ雷が18回降る(半分はハンターをねらう)
    const T = 1.0; if (t < T) turn(toP, 1.5);
    else { A.ps = A.ps || []; while (A.ps.length < 18 && t >= T + A.ps.length * .17) { const aim = A.ps.length % 2 === 0; A.ps.push({ x: aim ? cl(tx + (Math.random() - .5) * 120, 80, W - 80) : 120 + Math.random() * (W - 240), y: aim ? cl(ty + (Math.random() - .5) * 120, 80, H - 80) : 120 + Math.random() * (H - 240), at: T + A.ps.length * .17 + .8, big: A.ps.length === 17 }); }
      for (const q of A.ps) if (!q.done && t >= q.at) { q.done = 1; tZap(q.x, q.y, q.big ? 170 : 105, q.big); }
      if (t > T + 3.6 + .4) endA(); }
    return true; }
  if (k === 'tcage') { // 必殺 雷の檻: ハンターのまわりを1.6秒で一周。閉じたら輪の中すべてに雷
    const T = .8, U = 1.6, RC = 380; if (t < T) { turn(toP, 2); A.lx = cl(tx, RC + 40, W - RC - 40); A.ly = cl(ty, RC * .8, H - RC * .8); A.a0 = Math.atan2(M.y - A.ly, M.x - A.lx); }
    else if (t < T + U) { A.fade = 1; const u = (t - T) / U, a = A.a0 + u * TAU; M.x = A.lx + Math.cos(a) * RC; M.y = A.ly + Math.sin(a) * RC; M.a = a + Math.PI / 2; if (t - (A.lh || 0) > .05) { A.lh = t; fxs('bw_spark', M.x, M.y, 40, 130, .9, { hold: .7, tint: '#ffe45a' }); } }
    else { A.fade = 0; if (!A.done) { A.done = 1; strike('cata', A.lx, A.ly, (RC - 30)); for (let i = 0; i < 9; i++) { const a = Math.random() * TAU, r = Math.random() * (RC - 80); skyBolt(A.lx + Math.cos(a) * r, A.ly + Math.sin(a) * r, (200) / 180); } FX.shake = 22; FX.flash = .3; sfx('explode'); }
      if (t > T + U + 1.6) endA(); }
    return true; }
  return false;
}
// 砂の大ワームの攻撃の選び方: 近くは丸のみ・叩きつけ・尾払い(後ろ)、中くらいは砂の弾・砂走り・潜航、遠くは潜航と砂の弾
function chooseWorm(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'mquake' : 'mstorm'); return; }
  if (back && d < 320) { matk('msweep'); return; }
  if (d < 260) { if (r < .4) matk('mbite'); else if (r < .7) matk('mslam'); else if (r < .85) matk('msand'); else matk('mdive'); }
  else if (d < 600) { if (r < .3) matk('msand'); else if (r < .55) matk('mcharge'); else if (r < .8) matk('mdive'); else if (r < .92) matk('mslam'); else { M.mode = 'move'; M.t = .8; } }
  else { if (r < .45) matk('mdive'); else if (r < .75) matk('mcharge'); else matk('msand'); }
}
const sandBurst = (x, y, k = 1) => { fxs('dust1', x, y, 30 * k, 230 * k, 1.1, { add: 0, grow: .6, hold: .3, alpha: .9, tint: '#e8c88a' }); fxs('debris', x, y, 50 * k, 160 * k, .6, { add: 0, grow: .8, hold: .3 }); fxs('crack', x, y, 0, 150 * k, 1.3, { g: 1, add: 0, hold: .5 }); };
// 砂の大ワームだけの技の進み方(ホストが計算)
function wormStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r });
  if (k === 'mbite') { const T = .85 * w; if (t < T) turn(toP, 2.8 * f); else { if (t < T + .12) fwd(1600); if (!A.done && t >= T + .1) { A.done = 1; const p = front(200); strike('claw', p.x, p.y, 110 * AR); FX.shake = 12; sfx('heavy'); sandBurst(p.x, p.y, .6); } if (t > T + .9) endA(); } return true; }
  if (k === 'msweep') { const T = .7 * w; if (t < T) turn(toP + Math.PI, 2 * f); else { if (!A.done && t >= T + .1) { A.done = 1; strike('tailsw', M.x, M.y, 260 * AR, M.a + Math.PI); FX.shake = 10; sfx('bigswing'); const p = front(-200); sandBurst(p.x, p.y, .8); } if (t > T + .85) endA(); } return true; }
  if (k === 'msand') { // 砂の弾: 口から砂のかたまりを3つ(ハンターとその左右)
    const T = .6 * w; if (t < T) turn(toP, 3 * f);
    else { const i = Math.floor((t - T) / .35); A.n = A.n || 0;
      if (i < 3 && A.n <= i) { A.n = i + 1; turn(toP, 99); const mo = wormMouth(M, performance.now()), sd = (i - 1) * .3, dd = Math.min(700, Math.max(240, d)), msg = { list: [{ x: cl(M.x + Math.cos(M.a + sd) * dd, 60, W - 60), y: cl(M.y + Math.sin(M.a + sd) * dd, 60, H - 60), d: 0 }], sx: M.x + mo.x * (M.face > 0 ? -1 : 1), sy: M.y };
        addStones(msg); if (net && net.isHost) net.broadcast({ t: 'stones', ...msg }); sfx('stone'); }
      if (t > T + 1.45) endA(); }
    return true;
  }
  if (k === 'mslam') { const T = 1.1 * w; if (t < T) turn(toP, 2.5 * f); else { if (!A.done && t >= T + .14) { A.done = 1; for (let q = 140; q <= 520; q += 95) { const p = front(q); strike('claw', p.x, p.y, 70 * AR); } const p = front(320); impact(p.x, p.y, 1.6); sandBurst(front(200).x, front(200).y, 1); FX.shake = 18; sfx('crash'); } if (t > T + 1.2) endA(); } return true; }
  if (k === 'mcharge') { // 砂走り: うねりながら1秒突進(当たると吹き飛ぶ)
    const T = .7 * w; if (t < T) turn(toP, 3 * f);
    else if (t < T + 1.0) { fwd(1250); if (t - (A.lh || 0) > .22) { A.lh = t; const p = front(120); strike('claw', p.x, p.y, 95 * AR); if (Math.random() < .5) fxs('dust1', M.x, M.y, 10, 160, .8, { add: 0, grow: .5, alpha: .7, tint: '#e8c88a' }); } }
    else if (t > T + 1.5) endA();
    return true;
  }
  if (k === 'mdive') { // 潜航: 砂に潜ってハンターの下へ。止まった所(赤い範囲)から突き上げる
    const T = .6 * w;
    if (t < T) turn(toP, 2);
    else if (t < T + 1.75) { A.sink = t > T + .3 ? 1 : 0; if (t < T + 1.3) { const a = Math.atan2(ty - M.y, tx - M.x), sp = Math.min(900, Math.hypot(tx - M.x, ty - M.y) * 3); M.x += Math.cos(a) * sp * dt; M.y += Math.sin(a) * sp * dt; A.lx = M.x; A.ly = M.y; if (Math.random() < .3) fxs('dust1', M.x, M.y, 0, 120, .6, { add: 0, alpha: .6, tint: '#e8c88a' }); } }
    else { A.sink = 0; if (!A.done) { A.done = 1; strike('slam', M.x, M.y, 150 * AR); impact(M.x, M.y, 1.8); sandBurst(M.x, M.y, 1.3); FX.shake = 18; sfx('crash'); } if (t > T + 2.8) endA(); }
    return true;
  }
  if (k === 'mquake') { // 必殺 地中大噴出: 潜って3回、ハンターの下から突き上げる(最後がいちばん大きい)
    const T = .8, E = [1.6, 2.7, 3.75];
    if (t < T) turn(toP, 2);
    else { A.sink = t < T + 3.75 ? 1 : 0; A.ps = A.ps || [];
      for (let i = 0; i < 3; i++) if (A.ps.length === i && t >= T + E[i] - .8) A.ps.push({ x: cl(tx, 100, W - 100), y: cl(ty, 100, H - 100), at: T + E[i], big: i === 2 });
      for (const q of A.ps) if (!q.done && t >= q.at) { q.done = 1; M.x = q.x; M.y = q.y; strike(q.big ? 'cata' : 'slam', q.x, q.y, (q.big ? 210 : 140) * AR); impact(q.x, q.y, q.big ? 2.4 : 1.6); sandBurst(q.x, q.y, q.big ? 1.8 : 1.2); FX.shake = q.big ? 24 : 14; FX.flash = q.big ? .2 : 0; sfx('crash'); }
      if (t > T + 4.8) endA(); }
    return true;
  }
  if (k === 'mstorm') { // 必殺 大砂嵐: まわりにうずまきの形で砂の柱を12本立てる
    const T = 1.2; if (t < T) turn(toP, 1.5);
    else { A.ps = A.ps || []; for (let i = 0; i < 12; i++) if (A.ps.length === i && t >= T + i * .2) { const a = i * .9 + M.a, r = 180 + i * 35; A.ps.push({ x: cl(M.x + Math.cos(a) * r, 80, W - 80), y: cl(M.y + Math.sin(a) * r, 80, H - 80), at: T + i * .2 + .65 }); }
      for (const q of A.ps) if (!q.done && t >= q.at) { q.done = 1; strike('claw', q.x, q.y, 95 * AR); sandBurst(q.x, q.y, 1); FX.shake = 7; sfx('stone'); }
      if (t > T + 3.2) endA(); }
    return true;
  }
  return false;
}
// 影狼の攻撃の選び方: 近くは噛みつき突進・爪の二連撃・尾払い(後ろ)、中くらいは跳びかかりと影の牙、遠くは影走りと跳びかかり
function chooseWolf(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'wmoon' : 'weclipse'); return; }
  if (back && d < 280) { matk('wtail'); return; }
  if (d < 240) { if (r < .35) matk('wbite'); else if (r < .7) matk('wclaw'); else if (r < .85) matk('wtail'); else { M.mode = 'move'; M.t = .4; } }
  else if (d < 560) { if (r < .35) matk('wpounce'); else if (r < .55) matk('wfang'); else if (r < .75) matk('wbite'); else if (r < .9) matk('wdash'); else { M.mode = 'move'; M.t = .8; } }
  else { if (r < .45) matk('wdash'); else if (r < .75) matk('wpounce'); else if (r < .88) matk('wfang'); else { M.mode = 'move'; M.t = 1.2; } }
}
// 影走り・影月連牙の1回分: ねらいを定めて(aim 秒)、まっすぐ駆け抜ける(当たると吹き飛ぶ)。A.dir / A.lx,ly は予告に使う
function wolfRun(A, t, dt, per, aim, spd, toP, tx, ty, turn) {
  const i = Math.floor(t / per), u = t - i * per;
  if (A.ri !== i) { A.ri = i; A.ct = 0; }
  if (u < aim) { // ねらう: 少し回り込んでから向き直る。2回目からは今いる所からハンターへ
    turn(toP, 9); A.dir = M.a; const L = Math.max(380, Math.hypot(tx - M.x, ty - M.y) + 220); A.lx = M.x + Math.cos(M.a) * L; A.ly = M.y + Math.sin(M.a) * L; A.len = L;
  } else { M.a = A.dir; M.x = cl(M.x + Math.cos(M.a) * spd * dt, 80, W - 80); M.y = cl(M.y + Math.sin(M.a) * spd * dt, 80, H - 80); M.legT += dt * spd / 40; M.moving = true;
    A.ct -= dt; if (A.ct <= 0) { A.ct = .07; strike('claw', M.x + Math.cos(M.a) * 60, M.y + Math.sin(M.a) * 60, 70 * AR); }
    if (Math.random() < dt * 30) fxs('db_smoke', M.x, M.y, 40, 140, .5, { add: 0, alpha: .6, grow: .4 }); }
}
// 影狼だけの技の進み方(ホストが計算)。扱った技なら true
function wolfStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, front = r => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r });
  if (k === 'wbite') { // 噛みつき突進: 身を引いてから一気に踏み込んで噛む
    const T = .55 * w;
    if (t < T) turn(toP, 4 * f);
    else { if (t < T + .2) fwd(1100); if (!A.done && t >= T + .15) { A.done = 1; const p = front(180); strike('claw', p.x, p.y, 90 * AR); sfx('heavy'); fxs('db_burst', p.x, p.y, 70, 150, .3, { pop: 1, hold: .3 }); } if (t > T + .8) endA(); }
    return true;
  }
  if (k === 'wclaw') { // 爪の二連撃: 立ち上がって前を2回引き裂く
    const T = .7 * w;
    if (t < T) turn(toP, 3.5 * f);
    else { A.n = A.n || 0; for (const [i, at] of [[1, 0], [2, .4]]) if (A.n < i && t >= T + at) { A.n = i; fwd(1600); strike('tailsw', M.x, M.y, 190 * AR, M.a); FX.shake = 8; sfx('bigswing'); const p = front(150); fxs('db_c', p.x, p.y, 70, 220, .3, { pop: 1, hold: .3, rot: Math.atan2(Math.sin(M.a) * YS, Math.cos(M.a)) + (i === 1 ? .6 : -.6) }); }
      if (t > T + 1.0) endA(); }
    return true;
  }
  if (k === 'wtail') { // 尾払い: 体ごと一回転して周りをなぎ払う
    const T = .5 * w;
    if (t < T) turn(toP, 1.5);
    else { if (!A.done && t >= T + .2) { A.done = 1; strike('tail', M.x, M.y, MD().tailR[M.broken.tail ? 1 : 0] * AR); FX.shake = 7; sfx('bigswing'); for (let j = 0; j < 4; j++) fxs('dust' + (1 + j % 2), M.x + Math.cos(j * 1.57) * 170, M.y + Math.sin(j * 1.57) * 170, 20, 150, .6, { add: 0, grow: .5, hold: .2, alpha: .7 }); }
      if (t > T + .9) endA(); }
    return true;
  }
  if (k === 'wpounce') { // 跳びかかり: ハンターのいた所へ大きく跳んで落ちかかる
    const T = .6 * w, J = .55;
    if (t < T) { turn(toP, 4 * f); A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); A.sx = M.x; A.sy = M.y; }
    else if (t < T + J) { const u = (t - T) / J; M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 150; }
    else { M.jz = 0; if (!A.done) { A.done = 1; strike('slam', A.lx, A.ly, 120 * AR); impact(A.lx, A.ly, 1.4); FX.shake = 14; } if (t > T + J + .6) endA(); }
    return true;
  }
  if (k === 'wdash') { // 影走り: 影に沈んで、ハンターを3回駆け抜ける
    const T = .8 * w;
    if (t < T) turn(toP, 3);
    else if (t < T + 2.4) wolfRun(A, t - T, dt, .8, .42, 1150, toP, tx, ty, turn);
    else if (t > T + 2.9) endA();
    return true;
  }
  if (k === 'wfang') { // 影の牙: 吠えて、ハンターの足元から影の牙を3回突き出す(.6秒の予告のあと)
    const T = .7 * w;
    if (t < T) turn(toP, 3);
    else { A.n = A.n || 0;
      for (let i = 0; i < 3; i++) { const at = T + .1 + i * .6; if (A.n === i && t >= at) { A.n = i + .5; A.lx = cl(tx, 80, W - 80); A.ly = cl(ty, 80, H - 80); fxs('db_smoke', A.lx, A.ly, 10, 160, .6, { add: 0, alpha: .5, g: 1 }); }
        if (A.n === i + .5 && t >= at + .6) { A.n = i + 1; strike('claw', A.lx, A.ly, 95 * AR); FX.shake = 9; sfx('pierce'); fxs('db_burst', A.lx, A.ly, 60, 200, .4, { pop: 1, hold: .35 }); fxs('db_shadow', A.lx, A.ly, 70, 170, .5, { pop: 1, hold: .4 }); } }
      if (t > T + 2.3) endA(); }
    return true;
  }
  if (k === 'wmoon') { // 必殺 影月連牙: 影に溶け、ハンターを5回、四方から駆け抜ける
    const T = 1.4;
    if (t < T) { turn(toP, 2); if (t > .9 && !A.done) { A.done = 1; FX.flash = .25; FX.shake = 10; } }
    else if (t < T + 3.75) wolfRun(A, t - T, dt, .75, .4, 1350, toP, tx, ty, turn);
    else if (t > T + 4.3) endA();
    return true;
  }
  if (k === 'weclipse') { // 必殺 黒月墜とし: 高く跳んで姿を消し、ハンターの真上から3回落ちてくる(最後は衝撃波)
    const T = 1.2, per = 1.0;
    if (t < T) turn(toP, 2);
    else if (t < T + per * 3) { const i = Math.floor((t - T) / per), u = (t - T) - i * per;
      if (A.ri !== i) { A.ri = i; A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); A.sx = M.x; A.sy = M.y; }
      if (u < .6) { M.jz = Math.min(600, u / .2 * 600); if (u > .2) { A.lx += (cl(tx, 120, W - 120) - A.lx) * Math.min(1, dt * 2.5); A.ly += (cl(ty, 120, H - 120) - A.ly) * Math.min(1, dt * 2.5); M.x = A.lx; M.y = A.ly; turn(toP, 4); } }
      else if (u < .75) { M.x = A.lx; M.y = A.ly; M.jz = 600 * (1 - (u - .6) / .15); }
      else { M.jz = 0; if (A.hi !== i) { A.hi = i; const big = i === 2; strike('slam', A.lx, A.ly, (big ? 170 : 130) * AR); impact(A.lx, A.ly, big ? 2.4 : 1.6); FX.shake = big ? 22 : 14; sfx('crash');
          if (big) { strike('ring', A.lx, A.ly, 300 * AR * .6); FX.rings.push({ x: A.lx, y: A.ly, t: 0, R: 300 * AR * .6, l: .5, c: '#a060ff', w: 18 }); FX.flash = .3; } } } }
    else { M.jz = 0; if (t > T + per * 3 + .6) endA(); }
    return true;
  }
  return false;
}
// 紅蓮竜の攻撃の選び方: 近くは噛みつき三連・踏みつけ・しっぽなぎ払い(後ろ)、中くらいはブレスと突風、遠くは火球と飛びかかり
function chooseDragon(d, toP) {
  const r = Math.random(), back = Math.abs(ad(toP, M.a)) > 1.9;
  if (M.enr > 0 && M.hp < M.max * .7 && G.time - (M.ultT ?? -99) > 45 && (M.hp < M.max * .5 && !M.ultDone || Math.random() < .25)) { M.ultT = G.time; M.ultDone = 1; matk(Math.random() < .5 ? 'dsky' : 'dnova'); return; }
  if (back && d < 320) { matk('dsweep'); return; }
  if (d < 220) { if (r < .4) matk('dbite3'); else if (r < .7) matk('claw'); else if (r < .85) matk('dwing'); else matk('dsweep'); }
  else if (d < 520) { if (r < .4) matk('breath'); else if (r < .6) matk('dwing'); else if (r < .8) matk('dpounce'); else { M.mode = 'move'; M.t = 1; } }
  else { if (r < .45) matk('dfball'); else if (r < .85) matk('dpounce'); else { M.mode = 'move'; M.t = 1.6; } }
}
// 紅蓮竜だけの技の進み方(ホストが計算)。扱った技なら true
function dragonStep(A, dt, w, f, d, toP, tx, ty, turn, fwd) {
  const k = A.k, t = A.t, mouth = (r = 120) => ({ x: M.x + Math.cos(M.a) * r, y: M.y + Math.sin(M.a) * r });
  if (k === 'dbite3') { // 噛みつき三連: 首を引いてから、前へ3回食らいつきながら進む
    const T = .45 * w;
    if (t < T) turn(toP, 3 * f);
    else { const i = Math.floor((t - T) / .32), u = (t - T) % .32; A.n = A.n || 0;
      if (i < 3) { if (u < .12) { fwd(420); turn(toP, 2); } if (A.n <= i && u >= .1) { A.n = i + 1; const m = mouth(130); strike('bite', m.x, m.y, 0); sfx('heavy'); } }
      else if (t > T + 1.15) endA(); }
    return true;
  }
  if (k === 'dsweep') { // しっぽなぎ払い: 体をひねって、後ろ側をしっぽで大きく払う
    const T = .55 * w;
    if (t >= T && !A.done) { A.done = 1; strike('tailsw', M.x, M.y, 250 * AR, M.a + Math.PI); FX.shake = 8; }
    if (t > T + .7) endA();
    return true;
  }
  if (k === 'dwing') { // 翼の突風: 翼を大きく振り上げ、2回羽ばたいて前を吹き飛ばす
    const T = .7 * w;
    if (t < T) turn(toP, 2.5 * f);
    else { const i = Math.floor((t - T) / .4); A.n = A.n || 0;
      if (i < 2 && A.n <= i) { A.n = i + 1; strike('gust', M.x, M.y, 380 * AR, M.a); FX.shake = 6; sfx('roll');
        for (let j = 0; j < 4; j++) { const a = M.a + (Math.random() - .5) * 1, v = 500 + Math.random() * 200; fxs(j % 2 ? 'dust1' : 'dust2', M.x + Math.cos(a) * 140, M.y + Math.sin(a) * 140, 20, 220, .8, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, add: 0, alpha: .75, grow: .6, hold: .2 }); } }
      if (t > T + 1.1) endA(); }
    return true;
  }
  if (k === 'breath') { // 炎のブレス: ためてから、横に首を振りながら炎を吐く(片側から反対側へなぎ払う)
    const T = .9 * w;
    if (t < T) { turn(toP, 2.5 * f); A.a0 = M.a; A.dir = Math.random() < .5 ? 1 : -1; }
    else if (t < T + 1.4) { M.a = A.a0; A.bt = (A.bt || 0) - dt; if (A.bt <= 0) { A.bt = .15; strike('breath', M.x, M.y, 470 * 1.5, M.a); } }
    else if (t > T + 1.8) endA();
    return true;
  }
  if (k === 'dfball') { // 火球三連: 低く速い火の玉を、ハンターめがけて3つ吐く
    const T = .6 * w;
    if (t < T) turn(toP, 3 * f);
    else { const i = Math.floor((t - T) / .35); A.n = A.n || 0;
      if (i < 3 && A.n <= i) { A.n = i + 1; turn(toP, 99); const m = mouth(110), dd = Math.min(700, Math.max(250, d + 40)), list = [{ x: cl(M.x + Math.cos(M.a) * dd, 60, W - 60), y: cl(M.y + Math.sin(M.a) * dd, 60, H - 60), d: 0 }];
        const msg = { list, sx: m.x, sy: m.y, fire: 1, low: 1 }; addStones(msg); if (net && net.isHost) net.broadcast({ t: 'stones', ...msg }); sfx('fire'); }
      if (t > T + 1.3) endA(); }
    return true;
  }
  if (k === 'dpounce') { // 飛びかかり: 身を低くして、ハンターのいた場所へ跳びかかり、前脚で押しつぶす
    const T = .7 * w, J = .55;
    if (t < T) { turn(toP, 3 * f); A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); A.sx = M.x; A.sy = M.y; }
    else if (t < T + J) { const u = (t - T) / J; M.x = A.sx + (A.lx - A.sx) * u; M.y = A.sy + (A.ly - A.sy) * u; M.jz = Math.sin(u * Math.PI) * 160; }
    else { M.jz = 0; if (!A.done) { A.done = 1; const m = mouth(60); strike('claw', m.x, m.y, 130 * AR); impact(m.x, m.y, 1.6); FX.shake = 14; } if (t > T + J + .6) endA(); }
    return true;
  }
  if (k === 'dsky') { // 必殺 紅蓮流星: 飛び上がり、空から地面を焼く火の列を何本も走らせ、最後に急降下
    if (t >= .65 && !M.air) M.air = 1;
    if (t >= .8 && !A.done) { A.done = 1; const list = [], ts = [P, ...remotes.values()].filter(inField);
      for (let n = 0; n < 3; n++) { const h = ts[n % Math.max(1, ts.length)] || M, a = Math.random() * TAU, ox = h.x - Math.cos(a) * 520, oy = h.y - Math.sin(a) * 520;
        for (let i = 0; i < 9; i++) { const x = cl(ox + Math.cos(a) * i * 130, 60, W - 60), y = cl(oy + Math.sin(a) * i * 130, 60, H - 60); list.push({ x, y, sx: x, sy: y - 1, d: n * .9 + i * .09 }); } }
      const msg = { list, sx: M.x, sy: M.y, fire: 1 }; addStones(msg); if (net && net.isHost) net.broadcast({ t: 'stones', ...msg }); }
    if (t >= 3.4 && A.lx == null) { A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); }
    if (t >= 4.8 && !A.slam) { A.slam = 1; M.x = A.lx; M.y = A.ly; M.air = 0; strike('slam', M.x, M.y, 230 * AR); fxs('explode', M.x, M.y, 40, 420, .7, { pop: 1, add: 0, hold: .45 }); impact(M.x, M.y, 2.4); FX.shake = 18; }
    if (t > 5.6) { M.air = 0; endA(); }
    return true;
  }
  if (k === 'dnova') { // 必殺 紅蓮爆炎: 立ち上がって翼を広げ、炎の柱の輪が3重に広がる
    for (let i = 0; i < 3; i++) { const at = 2.0 + i * .45, r = (170 + i * 170) * AR * .6;
      if (t >= at && !(A['r' + i])) { A['r' + i] = 1; strike('ring', M.x, M.y, r); FX.shake = 14; sfx('explode');
        for (let j = 0; j < 10 + i * 4; j++) { const a = j / (10 + i * 4) * TAU; fxs('pillar', M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, 0, 90, .7, { hold: .4 }); fxs('explode', M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, 20, 120, .55, { pop: 1, add: 0 }); } } }
    if (t < 2 && Math.random() < .4) burst(M.x + (Math.random() - .5) * 200, M.y + (Math.random() - .5) * 120, 10, 2, '#ff7a2a', 120);
    if (t > 3.4) endA();
    return true;
  }
  return false;
}
// 一番近い、生きているハンターを狙う
function target() {
  let best = inField(P) ? P : null, bd = best ? Math.hypot(P.x - M.x, P.y - M.y) : 1e9;
  for (const r of remotes.values()) { if (!inField(r)) continue; const d = Math.hypot(r.x - M.x, r.y - M.y); if (d < bd) { bd = d; best = r; } }
  return best;
}
function upM(dt) {
  if (M.hitT > 0) M.hitT -= dt;
  if (!M.air) fieldDeco.forEach((o, i) => { if (!o.gone && BREAKS[o.d.n] && Math.hypot(o.x - M.x, o.y - M.y) < M.r + 24) { breakCrystal(i); if (net && net.isHost) net.broadcast({ t: 'cbreak', i }); } }); // モンスターの体が当たった結晶も砕ける
  if (M.mode === 'dead') { M.deadT += dt; dustStep(dt); return; }
  if (M.enr > 0) M.enr -= dt;
  const f = M.enr > 0 ? 1.3 : 1, sp = f * (M.limp ? .8 : 1), w = M.enr > 0 ? .72 : 1;
  const T = target(), tx = T ? T.x : M.x + Math.cos(M.wa) * 100, ty = T ? T.y : M.y + Math.sin(M.wa) * 100;
  const dx = tx - M.x, dy = ty - M.y, d = Math.hypot(dx, dy), toP = Math.atan2(dy, dx);
  const turn = (t, r) => { M.a += cl(ad(t, M.a), -r * dt, r * dt); };
  const fwd = s => { M.x += Math.cos(M.a) * s * dt; M.y += Math.sin(M.a) * s * dt; M.legT += dt * s / 40; M.moving = true; };
  M.moving = false;
  M.pz = M.poisonT > 0 ? 1 : 0;
  if (M.flCD > 0) M.flCD -= dt; for (const k in M.imm) if (M.imm[k] > 0) M.imm[k] -= dt;
  if (M.poisonT > 0 && M.mode !== 'dead') { M.poisonT -= dt; M.hp -= (M.poisonD || 15) * dt; if (Math.random() < dt * 6) FX.p.push({ x: M.x + (Math.random() - .5) * 80, y: M.y, z: 150 + Math.random() * 40, vx: 0, vy: 0, vz: 40, t: 0, l: .8, c: '#b45aff' }); if (M.hp <= 0) applyHit('body', 1, 0, ''); }
  if (M.mode === 'flinch' || M.mode === 'stun' || M.mode === 'para' || M.mode === 'sleep' || M.mode === 'frz') { M.jz = 0; M.air = 0; /* 跳んでいる途中でひるんだら地面に下ろす */ M.t -= dt;
    if (M.mode === 'sleep') { if (M.drz > 0) { M.drz -= dt; if (M.drz <= 0) announce(MD().name + 'が眠った!'); } else { M.slpS -= dt; if (M.slpS <= 0) { M.slpS = 2.2; sfx('sleep'); } } } // 眠っている間も寝息の音
    if (M.t <= 0) { if (M.mode === 'sleep') announce(MD().name + 'が目を覚ました'); M.mode = 'idle'; M.t = .3; M.drz = 0; } }
  else if (M.mode === 'idle') {
    if (!M.seen || !T) { M.t -= dt; if (M.t <= 0) { M.wa = Math.random() * TAU; M.t = 2 + Math.random() * 2; } turn(M.wa, 1); fwd(45); if (!M.seen && T && d < 460) { M.seen = 1; matk('roar'); } }
    else { turn(toP, 2 * f); M.t -= dt; if (M.t <= 0) choose(d, toP); }
  } else if (M.mode === 'move') { turn(toP, 2.4 * f * (MON.id === 'wolf' ? 1.5 : 1)); fwd((MON.id === 'wolf' ? 240 : 140) * sp); M.t -= dt; if (d < 160 || M.t <= 0) choose(d, toP); } // 影狼は速く走る
  else if (M.mode === 'atk') {
    const A = M.atk; A.t += dt;
    if (A.k === 'roar') { if (A.t > .8 && !A.done) { A.done = 1; FX.rings.push({ x: M.x, y: M.y, t: 0 }); FX.shake = 8; strike('roar', M.x, M.y, 0); } if (A.t > 2.1) endA(); }
    else if (MON.id === 'dragon' && dragonStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 竜だけの技 */ }
    else if (MON.id === 'orc' && orcStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* オーク族長だけの技 */ }
    else if (MON.id === 'knight' && knightStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 堕ちた騎士だけの技 */ }
    else if (MON.id === 'tbeast' && tbeastStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 雷獣だけの技 */ }
    else if (MON.id === 'iceq' && iceqStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 氷の女王だけの技 */ }
    else if (MON.id === 'eagle' && eagleStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 雷の大鷲だけの技 */ }
    else if (MON.id === 'bear' && bearStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 氷の巨大熊だけの技 */ }
    else if (MON.id === 'dknight' && dknightStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 闇の騎士だけの技 */ }
    else if (MON.id === 'worm' && wormStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 砂の大ワームだけの技 */ }
    else if (MON.id === 'spider' && spiderStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 毒の大蜘蛛だけの技 */ }
    else if (MON.id === 'skel' && skelStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 骸骨王だけの技 */ }
    else if (MON.id === 'wolf' && wolfStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 影狼だけの技 */ }
    else if (SK[A.k] && skStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* 追加の技(2.08〜) */ }
    else if (MON.id === 'golem' && golemStep(A, dt, w, f, d, toP, tx, ty, turn, fwd)) { /* ゴーレムの新しい技(2.06) */ }
    else if (A.k === 'bite') {
      const t0 = .6 * w;
      if (A.t < t0) turn(toP, 3 * f);
      else { if (A.t < t0 + .2) fwd(260); if (!A.done) { A.done = 1; strike('bite', M.x + Math.cos(M.a) * 110, M.y + Math.sin(M.a) * 110, 0); impact(M.x + Math.cos(M.a) * 90, M.y + Math.sin(M.a) * 90, 1); burst(M.x + Math.cos(M.a) * 90, M.y + Math.sin(M.a) * 90, 20, 12, '#a8977c', 180); } if (A.t > t0 + .55) endA(); }
    } else if (A.k === 'tail') {
      const t0 = .55 * w, S = .55;
      if (A.t >= t0 && A.t < t0 + S) { M.a += TAU / S * dt; if (!A.done) { A.done = 1; strike('tail', M.x, M.y, MD().tailR[M.broken.arm || M.broken.tail ? 1 : 0] * AR); } }
      else if (A.t > t0 + S + .45) endA();
    } else if (A.k === 'rush') {
      const t0 = .85 * w;
      if (A.t < t0) { turn(toP, 3.5 * f); A.dir = M.a; }
      else if (A.t < t0 + 1.15) {
        M.a = A.dir; fwd(620 * sp);
        const hitRock = rocks.find(o => Math.hypot(o.x - M.x, o.y - M.y) < o.r + M.r * .8);
        if (hitRock) {
          breakRock(hitRock.id); if (net && net.isHost) net.broadcast({ t: 'rockbreak', id: hitRock.id }); // ぶつかった岩は砕けて消える
          M.x -= Math.cos(M.a) * 30; M.y -= Math.sin(M.a) * 30; FX.shake = 10; burst(M.x + Math.cos(M.a) * 60, M.y + Math.sin(M.a) * 60, 40, 18, '#b9a98f', 260);
          impact(M.x + Math.cos(M.a) * 70, M.y + Math.sin(M.a) * 70, 1.4); announce(MD().name + 'が岩に激突した!'); stagger(1.8); return;
        }
        if (M.x < 80 || M.x > W - 80 || M.y < 80 || M.y > H - 80) A.t = Math.max(A.t, t0 + 1.15);
      } else if (A.t < t0 + 1.5) fwd(200 * (t0 + 1.5 - A.t)); else endA();
    } else if (A.k === 'claw') { // 踏みつけ(竜): 立ち上がって前脚で叩き割る
      const t0 = .8 * w;
      if (A.t < t0) turn(toP, 2.5 * f);
      else { if (A.t < t0 + .1) fwd(240); if (!A.done) { A.done = 1; const x = M.x + Math.cos(M.a) * 160, y = M.y + Math.sin(M.a) * 160; strike('claw', x, y, 130 * AR); impact(x, y, 1.6); FX.shake = 12; } if (A.t > t0 + .75) endA(); }
    } else if (A.k === 'breath') { // 炎のブレス(竜): ためてから、前へ炎を吐き続ける(少しずつ向きを変える)
      const t0 = .9 * w;
      if (A.t < t0) turn(toP, 2.5 * f);
      else if (A.t < t0 + 1.3) { A.bt = (A.bt || 0) - dt; if (A.bt <= 0) { A.bt = .2; strike('breath', M.x, M.y, 470 * 1.5, M.a); } }
      else if (A.t > t0 + 1.7) endA();
    } else if (A.k === 'jab') { // 素早い殴り(予告なし)
      if (A.t < .22) turn(toP, 5); else { if (A.t < .32) fwd(300); if (!A.done) { A.done = 1; strike('bite', M.x + Math.cos(M.a) * 110, M.y + Math.sin(M.a) * 110, 0); } if (A.t > .7) endA(); }
    } else if (A.k === 'meteor') { // 必殺: 岩石大噴火(跳び上がり、岩の雨のあと落ちてくる)
      if (A.t < .8) M.air = 1;
      if (A.t >= .8 && !A.done) {
        A.done = 1; const list = [], ts = [P, ...remotes.values()].filter(inField);
        for (let i = 0; i < 16; i++) { const h = ts[i % Math.max(1, ts.length)] || M, a = Math.random() * TAU, r = 40 + Math.random() * 300; list.push({ x: cl(h.x + Math.cos(a) * r, 60, W - 60), y: cl(h.y + Math.sin(a) * r, 60, H - 60), d: i * .16 }); }
        const m = { list, sx: M.x, sy: M.y - 1, fire: MD().fire }; addStones(m); if (net && net.isHost) net.broadcast({ t: 'stones', ...m });
      }
      if (A.t >= 3.4 && A.lx == null) { A.lx = cl(tx, 120, W - 120); A.ly = cl(ty, 120, H - 120); } // 落ちる場所(赤い円で予告)
      if (A.t >= 4.8 && !A.slam) { A.slam = 1; M.x = A.lx; M.y = A.ly; M.air = 0; strike('slam', M.x, M.y, 230 * AR); impact(M.x, M.y, 2.4); FX.shake = 18; FX.rings.push({ x: M.x, y: M.y, t: 0 }); burst(M.x, M.y, 10, 40, '#a8977c', 380); }
      if (A.t > 5.6) { M.air = 0; endA(); }
    } else if (A.k === 'cata') { // 必殺: 地脈崩壊(力をためて、周りを大爆発)
      if (A.t < 2.6 && Math.random() < .5) burst(M.x + (Math.random() - .5) * 200, M.y + (Math.random() - .5) * 120, 10, 2, '#ff7a2a', 120);
      if (A.t >= 2.6 && !A.done) { A.done = 1; strike('cata', M.x, M.y, 420 * AR); impact(M.x, M.y, 3.6); fxs('explode', M.x, M.y, 60, 520, .8, { pop: 1, add: 0, hold: .45 }); FX.shake = 22; FX.flash = .4; for (let i = 0; i < 3; i++) FX.rings.push({ x: M.x, y: M.y, t: i * .12 }); burst(M.x, M.y, 40, 60, '#ff9a3a', 520); }
      if (A.t > 3.4) endA();
    } else if (A.k === 'stone') {
      const t0 = .7 * w;
      if (A.t < t0) turn(toP, 2.5);
      else if (!A.done) {
        A.done = 1; const n = M.enr > 0 ? 5 : 3, list = [];
        for (let i = 0; i < n; i++) { const r = i ? 80 + Math.random() * 150 : 0, a = Math.random() * TAU; list.push({ x: cl(tx + Math.cos(a) * r, 60, W - 60), y: cl(ty + Math.sin(a) * r, 60, H - 60), d: i * .12 }); }
        const m = { list, sx: M.x, sy: M.y, fire: MD().fire }; addStones(m); if (net && net.isHost) net.broadcast({ t: 'stones', ...m });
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
  if (A.t >= t0 && A.t < t0 + 1.15 && G.struck !== M.atkId && Math.hypot(P.x - M.x, P.y - M.y) < (M.r + P.r + 14) * 1.5) { G.struck = M.atkId; hurt(32, 480, M.x, M.y); }
}

// ---------- マルチ: 同期 ----------
function myState() { const A = P.act; return { x: Math.round(P.x), y: Math.round(P.y), a: +P.a.toFixed(2), f: P.face, k: A ? A.k : '', at: A ? +A.t.toFixed(2) : 0, lv: A && A.lv || 0, hp: Math.round(P.hp / P.maxHp * 100), mv: P.moving ? (P.run ? 2 : 1) : 0, so: P.spOut ? 1 : 0, zn: P.zone === 'camp' ? 1 : 0, lk: G.lookV || 0, dn: P.downs || 0 }; }
function upRemote(id, m) {
  let r = remotes.get(id);
  if (!r) { const pl = net.players.get(id) || {}; r = { id, x: m.x, y: m.y, walk: 0, name: pl.name || 'ハンター', look: lookOf(pl.ap, pl.gear) }; remotes.set(id, r); }
  if ((m.lk || 0) !== (r.lk || 0)) { const pl = net.players.get(id); if (pl) r.look = lookOf(pl.ap, pl.gear); r.lk = m.lk; } // キャンプで装備を変えた
  Object.assign(r, { dn: m.dn || 0, zn: m.zn || 0, tx: m.x, ty: m.y, a: m.a, face: m.f, hp: m.hp, spOut: m.so, moving: !!m.mv, run: m.mv === 2, act: m.k ? Object.assign({}, ACTS[m.k] || {}, { k: m.k, t: m.at, lv: m.lv, dur: 1 }) : null });
}
function snapshot() {
  const A = M.atk;
  const ps = [{ id: net.myId, ...myState() }];
  for (const r of remotes.values()) ps.push({ id: r.id, x: Math.round(r.tx), y: Math.round(r.ty), a: r.a, f: r.face, k: r.act ? r.act.k : '', at: r.act ? r.act.t : 0, lv: r.act ? r.act.lv : 0, hp: r.hp, mv: r.moving ? (r.run ? 2 : 1) : 0, so: r.spOut ? 1 : 0, zn: r.zn || 0, lk: r.lk || 0, dn: r.dn || 0 });
  return { t: 'snap', time: +G.time.toFixed(1), carts: G.carts, ps,
    m: { x: Math.round(M.x), y: Math.round(M.y), a: +M.a.toFixed(2), f: M.face, mode: M.mode, ak: A ? A.k : '', at: A ? +A.t.toFixed(2) : 0, id: M.atkId, air: M.air ? 1 : 0, jz: Math.round(M.jz || 0), lx: A && A.lx != null ? Math.round(A.lx) : null, ly: A && A.ly != null ? Math.round(A.ly) : null,
      enr: +M.enr.toFixed(1), br: M.broken, pz: M.poisonT > 0 ? 1 : 0, dz: M.drz > 0 ? +M.drz.toFixed(1) : 0, hr: +(M.hp / M.max).toFixed(3), mv: M.moving ? 1 : 0, hp: M.hp > 0 ? 1 : 0, dt: +M.deadT.toFixed(1) } };
}
function applySnap(s) {
  G.time = s.time; G.carts = s.carts;
  const m = s.m;
  if (m.mode === 'flinch' && M.mode !== 'flinch') sfx('flinch'); // 仲間の画面でもひるみの声を出す(前は順番がまちがっていて鳴らなかった)
  M.tx = m.x; M.ty = m.y; M.ta = m.a; M.face = m.f; M.mode = m.mode; M.enr = m.enr; M.broken = m.br; M.pz = m.pz; M.drz = m.dz || 0; M.moving = !!m.mv; M.deadT = m.dt;
  M.air = m.air; M.jz = m.jz || 0; M.hpR = m.hr;
  if (m.ak) { if (!M.atk || M.atkId !== m.id) { M.atk = { k: m.ak, t: m.at }; monSound(m.ak); } else M.atk.t = Math.max(M.atk.t, m.at); M.atkId = m.id; if (m.lx != null) { M.atk.lx = m.lx; M.atk.ly = m.ly; } } else M.atk = null;
  if (!m.hp && M.mode !== 'dead') M.mode = 'dead';
  const seen = new Set();
  for (const p of s.ps) { if (p.id === net.myId) continue; seen.add(p.id); upRemote(p.id, p); }
  for (const id of [...remotes.keys()]) if (!seen.has(id)) remotes.delete(id);
}
// 仲間の振りのエフェクト(仲間の技が当たる瞬間に、その人の位置に振りの絵を出す。濃さは設定の「仲間のエフェクト」)
function allyFx(r) {
  const A = r.act; if (!A || (r.zn || 0) !== (P.zone === 'camp' ? 1 : 0)) { r.fk = null; return; }
  if (r.fk !== A.k || A.t < (r.ft || 0) - .05) { r.fk = A.k; r.fd = 0; } r.ft = A.t;
  const d = ACTS[A.k], at = d && (d.hit ?? (d.hits && d.hits[0])); if (!d || r.fd || at == null || A.t < at || d.proj) return;
  r.fd = 1; const lv = A.lv || 0, rng = lvv(d.rng, lv), arc = lvv(d.arc, lv), wf = fxOf(A); if (!rng) return;
  if (arc && arc < 6) FX.arcs.push({ x: r.x, y: r.y, a: r.a || 0, arc, r: rng, t: 0, big: !!SWING_BIG[A.k], img: wf, o: 'ally' });
  else if (wf) fxs(wf, r.x, r.y, 46, rng * 2.3, .32, { pop: 1, hold: .35, o: 'ally' });
}
function syncStep(dt) {
  if (!net) return;
  G.sendT -= dt;
  if (G.sendT <= 0) {
    G.sendT = 1 / 12;
    if (net.isHost) net.broadcast(snapshot()); else net.send({ t: 'pst', ...myState() });
  }
  wipeCheck();
  // 見た目のなめらか補間
  for (const r of remotes.values()) {
    const d = Math.hypot(r.tx - r.x, r.ty - r.y);
    if (d > 300) { r.x = r.tx; r.y = r.ty; } else { r.x += (r.tx - r.x) * Math.min(1, dt * 12); r.y += (r.ty - r.y) * Math.min(1, dt * 12); }
    if (r.moving) r.walk += dt; if (r.act) r.act.t += dt;
    allyFx(r);
  }
  if (!net.isHost && M.tx != null) {
    const d = Math.hypot(M.tx - M.x, M.ty - M.y);
    if (d > 400) { M.x = M.tx; M.y = M.ty; } else { M.x += (M.tx - M.x) * Math.min(1, dt * 10); M.y += (M.ty - M.y) * Math.min(1, dt * 10); }
    M.a += ad(M.ta, M.a) * Math.min(1, dt * 10);
    if (M.moving) M.legT += dt * 3.5; if (M.atk) M.atk.t += dt; if (M.mode === 'dead') { M.deadT += dt; dustStep(dt); }
    if (M.hitT > 0) M.hitT -= dt;
  }
}

// ---------- 終了 ----------
function endQuest(clear, why) {
  if (G.result) return;
  const m = { t: 'end', clear, why: why || '', time: +G.time.toFixed(1), br: M.broken, carts: G.carts, cb: contribList() };
  if (net && net.isHost) net.broadcast(m);
  finish(m);
}
function finish(m) {
  if (G.result) return;
  G.state = 'over'; P.act = P.hp > 0 && m.clear ? { k: 'win', t: 0, dur: 99 } : P.act; if (m.clear) { sfx('clear'); playBgm('clear'); } else playBgm('gameover', true, true); // 失敗: 姉妹作(ローグアセント)のゲームオーバーの曲
  const rw = [];
  if (m.clear) {
    rw.push(...rollRewards(MON.rewards));
    for (let i = 0, ex = Math.floor(SL('reward') / 5); i < ex; i++) { const tb = MON.rewards, sum = tb.reduce((a, r) => a + r.p, 0); let x = Math.random() * sum; const r = tb.find(r => (x -= r.p) < 0) || tb[0]; rw.push([r.item, 1]); } // 報酬強化: Lv5で1つ・Lv10で2つ多く
    for (const it of G.carved) rw.push([it, 1]);
    const q = G.quest; if (q.gems && Math.random() < (q.gemP || 0)) rw.push([UNKNOWN, q.gems[0] + Math.floor(Math.random() * (q.gems[1] - q.gems[0] + 1))]);
  }
  G.result = { mon: MON.id, clear: m.clear, why: m.why, time: m.time, broken: m.br, carts: m.carts, dodge: G.dodge, contrib: m.cb || null,
    items: rw.filter(r => r[1] > 0), zenny: m.clear ? G.quest.reward : 0, pouch: { ...P.pouch, 'ポーション': P.pot, 'ハイポーション': P.potG }, sel: P.sel };
  setTimeout(() => onEnd(G.result), m.clear ? 1500 : 600);
}

// ---------- 1フレーム ----------
export function stepHunt(dt) {
  if (FX.hitstop > 0) { FX.hitstop -= dt; if (!net) return; } // マルチでは止めない(ほかの人の画面やモンスターがずれるため)
  if (G.jfx) { G.jfx.t += dt; if (!G.ult) FX.zoom = G.jfx.t < .5 ? 1 + .1 * Math.pow(1 - G.jfx.t / .5, 2) : 1; if (G.jfx.t > 1.2) G.jfx = null; } // ジャストの演出: 一瞬寄る
  if (G.wflash > 0) G.wflash -= dt;
  if (M.enr > 0 && !G.wasEnr && M.mode !== 'dead') { G.rage = { t: 0 }; banner('激昂', true); sfx('enrage'); playBgm('boss'); FX.shake = Math.max(FX.shake, 14); } // 激昂: 怒りの印と曲の切り替え
  G.wasEnr = M.enr > 0; if (G.rage) { G.rage.t += dt; if (G.rage.t > 1.6) G.rage = null; }
  if (G.slow > 0) { G.slow -= dt; dt *= .35; }
  if (G.state === 'play') G.time += dt;
  tagFX('foe'); // ここまでに届いた知らせ(モンスターの攻撃など)の分
  upP(dt); ultStep(dt); zoneStep(dt); lavaStep(dt); tagFX('me');
  if (auth()) upM(dt); else rushContact(); // 奥義中もモンスターは止まらない
  if (auth()) rushContact();
  // 竜の炎のブレス: 口から炎が流れ出る(ホストもほかの人も同じ見た目)
  if (M.atk && M.mode === 'atk' && M.atk.k === 'breath' && MON.id === 'dragon') { const w = M.enr > 0 ? .72 : 1, t0 = .9 * w, t = M.atk.t;
    if (t > t0 && t < t0 + 1.4) { G.brT = (G.brT || 0) - dt; if (G.brT <= 0) { G.brT = .07; const mo = dragonMouth(M, performance.now()), mx = M.x + mo.x * (M.face > 0 ? -1 : 1), z = -mo.y, a = M.a + (Math.random() - .5) * .25, v = 700;
      fxs('fireball', mx, M.y + 2, z, 120, .55, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: -z / .55, rot: Math.atan2(Math.sin(a) * YS, Math.cos(a)), grow: 1.2, hold: .5 }); if (Math.random() < .25) sfx('fire'); } } }
  for (const s of G.stones) {
    s.t += dt;
    if (s.t >= s.land && !s.hit) { s.hit = 1; crystalHit(54 * AR, s.x, s.y); if (s.venom) { fxs('db_smoke', s.x, s.y, 20, 150, 1.2, { add: 0, alpha: .8, grow: .5, tint: '#8adf3a' }); fxs('crack', s.x, s.y, 0, 90, 1, { g: 1, add: 0, hold: .5 }); sfx('stone'); } else if (s.orb) { fxs('db_burst', s.x, s.y, 30, 150, .45, { pop: 1, hold: .35 }); fxs('db_smoke', s.x, s.y, 20, 130, .7, { add: 0, alpha: .7, grow: .4 }); sfx('explode'); } else if (s.fire) { fxs('explode', s.x, s.y, 30, 150, .5, { pop: 1, add: 0, hold: .4 }); fxs('crack', s.x, s.y, 0, 110, 1, { g: 1, add: 0, hold: .5 }); sfx('explode'); } else impact(s.x, s.y, .55); burst(s.x, s.y, 0, 14, '#a8977c', 200); const d = Math.hypot(P.x - s.x, P.y - s.y); if (d < 700) sfx('stone'); if (d < 54 * AR) { hurt(s.venom ? 18 : 26, 300, s.x, s.y); if (s.venom) P.pz = Math.max(P.pz || 0, 6); } if (d < 320) FX.shake = Math.max(FX.shake, 5); }
  }
  G.stones = G.stones.filter(s => s.t < s.land + .35);
  tagFX('foe');
  stepProj(dt);
  for (const b of G.bolts) b.t += dt; G.bolts = G.bolts.filter(b => b.t < .35);
  for (const k of G.spikes) k.t += dt; G.spikes = G.spikes.filter(k => k.t < k.l);
  echoStep(dt);
  for (const d of G.drops) if (!d.got && P.hp > 0 && P.zone !== 'camp' && Math.hypot(P.x - d.x, P.y - d.y) < 45) { d.got = 1; G.carved.push(d.item); hlog('回収: ' + d.item, d.item); burst(d.x, d.y, 10, 12, '#ffd35a', 90); }
  tagFX('me');
  stepFX(dt);
  syncStep(dt); tagFX('ally');
  if (auth() && G.state === 'play') {
    if (G.endT > 0) { G.endT -= dt; if (G.endT <= 0) endQuest(true); }
    else if (G.time >= G.limit) endQuest(false, '時間切れです');
  }
  follow(P.x, P.y, P.zone === 'camp' ? CW : W, P.zone === 'camp' ? CH : H, false, dt);
}
// 火山の結晶と枯れ木: ぶつかる。モンスターの攻撃(当たる範囲・落ちてくる岩や火の玉・体当たり)で砕けてなくなる
const WOODC = ['#4a3220', '#9a6a3a', '#6a4a2a'], BREAKS = { vc: ['#ff5a4a', '#ffb0a0', '#ff6a5a'], vt: ['#3a2a20', '#8a5a3a', '#5a4030'], of_pine1: ['#2e4a22', '#6a4a2a', '#3e5a2a'], of_pine2: ['#2e4a22', '#6a4a2a', '#3e5a2a'], of_stump: WOODC, of_totem: WOODC, of_tower: WOODC, kn_pillar1: ['#8a8a8c', '#c8c8c8', '#6a6a6c'], kn_pillar2: ['#8a8a8c', '#c8c8c8', '#6a6a6c'], kn_brazier: ['#7a8aff', '#c8d0ff', '#5a5a5c'], kn_banner: ['#2a2a2c', '#6a6a6c', '#4a4a4c'], kn_grave: ['#8a8a8c', '#c8c8c8', '#6a5a4a'], kn_rubble: ['#8a8a8c', '#c8c8c8', '#6a6a6c'], kn_statue: ['#9a9a9c', '#d8d8d8', '#6a6a6c'], knight_bricks: ['#a85a3a', '#d88a6a', '#7a3a2a'], knight_grave: ['#8a8a8c', '#c8c8c8', '#6a6a6c'], wf_tree1: WOODC, wf_tree2: WOODC, wf_bluetree: ['#3a4a8a', '#6a7ac8', '#4a3a3a'], of_fire: ['#ff8a2a', '#ffd060', '#8a8478'], volcano_obsidian: ['#2a2230', '#6a5a7a', '#3a3040'], volcano_sulfur: ['#e8d020', '#fff27a', '#c8b010'], volcano_glowrock: ['#3a2a24', '#ff7a2a', '#5a3a2a'] }; // 鉱石(結晶・黒曜石・硫黄・溶岩石)はぶつからないが、攻撃で壊れる
for (const set of Object.values(DECO_SETS)) for (const d of set) if (d.brk) BREAKS[d.n] = d.brk; // 新しい土地の大物も壊れる(deco.js の brk)
const ORES = { vc: 1, volcano_obsidian: 1, volcano_sulfur: 1, volcano_glowrock: 1 }; // 壊れる飾り: 結晶・枯れ木(かけらの色)
function crystalHit(r, x, y, a, half) {
  if (!r) return;
  fieldDeco.forEach((o, i) => { if (o.gone || !BREAKS[o.d.n]) return; const dx = o.x - x, dy = o.y - y; if (Math.hypot(dx, dy) > r + 20) return; if (half && Math.abs(ad(Math.atan2(dy, dx), a)) > half) return; breakCrystal(i); });
}
function breakCrystal(i) {
  const o = fieldDeco[i]; if (!o || o.gone) return; o.gone = 1; const C = BREAKS[o.d.n] || BREAKS.vc, tree = !ORES[o.d.n]; // 鉱石以外は大きく砕ける
  for (let k = 0; k < (tree ? 10 : 6); k++) { const a = Math.random() * TAU, v = 120 + Math.random() * 180; FX.p.push({ x: o.x, y: o.y, z: tree ? 40 + Math.random() * 60 : 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, vz: 120 + Math.random() * 160, t: 0, l: .6 + Math.random() * .3, c: k % 2 ? C[0] : C[1] }); }
  burst(o.x, o.y, tree ? 50 : 20, 14, C[2], 200); if (tree) fxs('dust1', o.x, o.y, 20, 140, .8, { add: 0, grow: .5, hold: .3, alpha: .7 }); sfx(tree ? 'crash' : 'break');
}
// 火山の溶岩だまり: 上に立っているあいだ、少しずつダメージ(のけぞらない。跳んでいる間と奥義の間は受けない)
function lavaStep(dt) {
  if (!lavas.length || P.zone === 'camp' || P.hp <= 0 || G.state !== 'play' || (P.z || 0) > 5 || P.act && (P.act.ult || P.act.k === 'dead')) { P.lavaT = 0; return; }
  const on = lavas.some(l => ((P.x - l.x) / (l.rx * .9)) ** 2 + ((P.y - l.y) / l.ry) ** 2 < 1); // 溶岩の絵の内側だけ
  if (!on || P.inv > 0) { P.lavaT = 0; return; } // 溶岩の外・無敵のあいだはなし
  if (!P.lavaT) say('溶岩の上は熱い! 早く出よう'); P.lavaT = (P.lavaT || 0) + dt;
  const d = .7 * dt * (1 - P.def * .5); P.hp -= d; P.red = Math.max(0, P.red - d); // 1秒に約0.7(前の1/20。持ち主の希望)
  if (Math.random() < dt * 8) FX.p.push({ x: P.x + (Math.random() - .5) * 20, y: P.y, z: 10, vx: 0, vy: 0, vz: 80 + Math.random() * 60, t: 0, l: .5, c: Math.random() < .5 ? '#ffb040' : '#ff5a1a' });
  if ((P.lavaS = (P.lavaS || 0) - dt) <= 0) { P.lavaS = .6; sfx('fire'); FX.flash = Math.max(FX.flash, .12); }
  if (P.hp <= 0) die();
}
// キャンプ⇔狩り場の行き来(道の端まで歩く)
function zoneStep(dt) {
  if (G.zf > 0) G.zf -= dt;
  if (P.hp <= 0 || P.act && (P.act.ult || P.act.k === 'dead')) return;
  if (P.zone === 'camp' && P.x > CW - 75 && Math.abs(P.y - CAMP_EXIT.y) < 110) goZone('field');
  // 狩り場からキャンプへは歩いて戻れない(ダウンしたらキャンプから再出発)
}
function goZone(z) {
  P.zone = z; P.act = null; P.buf = null; G.zf = .5; sfx('roll');
  if (z === 'camp') { P.x = CW - 130; P.y = CAMP_EXIT.y; follow(P.x, P.y, CW, CH, true); say('ベースキャンプに戻った'); }
  else { P.x = FIELD_IN.x + 20; P.y = FIELD_IN.y; follow(P.x, P.y, W, H, true); say('狩り場に出た(ダウンするまでキャンプには戻れない)'); }
}
const nearChest = () => P && P.zone === 'camp' && Math.hypot(P.x - CAMP_CHEST.x, P.y - CAMP_CHEST.y - 40) < 95;
// キャンプで装備やアイテムを入れ替えたあと、今のハンターに反映する
export function huntReload(s) {
  if (!P) return; const wpn = gear(s.equip.w), sk = skillsOf(s), L = id => sk[id] || 0, wt = typeOf(wpn.id);
  if (wt !== P.wt) { P.act = null; P.buf = null; P.stock = 0; P.comboI = -1; P.comboT = 0; P.spOut = 0; G.proj = G.proj.filter(p => p.k !== 'spear'); }
  Object.assign(P, { atk: atkOf(wpn, s.lv[wpn.id]) * (1 + .02 * L('atk')), def: Math.min(.75, totalDef(s) + .01 * L('def')), sk, maxHp: 100 + 10 * L('hp'), look: lookOf(s.ap, gearOf(s)),
    wt, elem: wpn.elem, stat: wpn.stat, pouch: { ...s.pouch }, pot: s.pouch['ポーション'] || 0, potG: s.pouch['ハイポーション'] || 0 });
  P.hp = Math.min(P.hp, P.maxHp); G.lookV = (G.lookV || 0) + 1;
}
// スマホ: なぞった向きに回避(スティックを倒していればそちらが優先)
export function huntRollTo(a) { if (!P || G.state !== 'play') return; if (inp().l <= .2) P.a = a; huntPress('roll'); }
export const inCamp = () => !!P && P.zone === 'camp';
// その位置にいる(同じ場所の)ほかのプレイヤー
export function remoteAt(wx, wy) { if (!P) return null; const z = P.zone === 'camp' ? 1 : 0; let best = null, bd = 1e9; for (const r of remotes.values()) { if ((r.zn || 0) !== z) continue; const dx = Math.abs(wx - r.x), dy = r.y - wy; if (dx < 38 && dy > -20 && dy < 170) { const d = dx + Math.abs(dy - 70) * .3; if (d < bd) { bd = d; best = r; } } } return best && { name: best.name, look: best.look }; }

// ---------- 描画 ----------
function rockPath(o, cx, cy, s) { ctx.beginPath(); o.v.forEach((m, i) => { const a = i / o.v.length * TAU, x = cx + Math.cos(a) * o.r * m * s, y = cy + Math.sin(a) * o.r * m * s * .8; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); }
// 岩場・投げる岩・岩のかけらの絵(assets/rocks。持ち主の絵)
function rockImg(n) { return cachedImg('assets/rocks/' + n + '.png'); }
for (const n of ['hold1', 'fall1', 'fall2', 'small', 'crag1', 'crag2', 'crag3', 'frag1', 'frag2', 'shadow']) rockImg(n);
function rockAt(n, x, y, w, rot, a) { const im = rockImg(n); if (!im) return false; const h = w * im.height / im.width; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (a != null) ctx.globalAlpha *= a; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); return true; }
function drawRock(o) {
  const y = o.y * YS, n = ['crag1', 'crag2', 'crag3'][o.c || 0], im = rockImg(n);
  if (im) { const w = o.r * (o.c === 2 ? 3 : 2.6), hh = w * im.height / im.width; soft(o.x + 6, y + 4, o.r * 1.1, o.r * .45, '0,0,0', .22); ctx.drawImage(im, o.x - w / 2, y + o.r * .35 - hh, w, hh); return; }
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ell(o.x + 6, y + 4, o.r * 1.05, o.r * .45);
  const cy = y - o.r * .55, g = ctx.createLinearGradient(0, cy - o.r, 0, cy + o.r);
  g.addColorStop(0, '#b4ab9a'); g.addColorStop(1, '#5f584c');
  ctx.fillStyle = g; ctx.strokeStyle = '#3e382f'; ctx.lineWidth = 2; rockPath(o, o.x, cy, 1); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.14)'; rockPath(o, o.x - o.r * .2, cy - o.r * .25, .45); ctx.fill();
}
function drawTree(t) {
  const y = t.y * YS;
  const ti = treeImg(); if (ti) { const w = t.r * 3.2, hh = w * ti.height / ti.width; ctx.drawImage(ti, t.x - w / 2, y + 8 - hh, w, hh); return; } // 持ち主の木の絵
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ell(t.x + 6, y + 2, t.r * .8, t.r * .3);
  ctx.fillStyle = '#4a3420'; ctx.fillRect(t.x - 6, y - 30, 12, 30);
  ctx.fillStyle = '#24361a'; ell(t.x, y - 40 - t.r * .5, t.r, t.r * .85);
  ctx.fillStyle = '#35501f'; ell(t.x - 4, y - 46 - t.r * .5, t.r * .85, t.r * .7);
  ctx.fillStyle = '#4b6c2a'; ell(t.x - t.r * .3, y - 54 - t.r * .55, t.r * .45, t.r * .35);
}
// 敵の攻撃の予告(赤い範囲)。素早い攻撃(jab)には出さない
// 赤い範囲の内側から波紋が広がり、波紋が縁に届いた瞬間に攻撃が当たる(ジャストのタイミングがわかる)
function redArea(alpha, fill) { ctx.fillStyle = 'rgba(230,30,20,' + (alpha * .35) + ')'; ctx.strokeStyle = 'rgba(255,60,40,' + Math.min(1, alpha + .2) + ')'; ctx.lineWidth = 3; if (fill !== false) ctx.fill(); ctx.stroke(); }
// path(k): k=1 で範囲全体、k<1 で内側の波紋の形。p: 0→1 で攻撃が当たる
function tele(path, p, alpha = .35) {
  ctx.beginPath(); path(1); ctx.fillStyle = 'rgba(230,30,20,' + alpha * .3 + ')'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,70,40,.95)'; ctx.lineWidth = 4; ctx.stroke(); // 縁(ここに届いたら攻撃)
  if (p >= 1) return;
  const k = Math.max(.02, p);
  ctx.beginPath(); path(k); ctx.fillStyle = 'rgba(255,60,30,' + (.18 + .22 * p) + ')'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,236,170,' + (.6 + .4 * p) + ')'; ctx.lineWidth = 3 + 3 * p; ctx.stroke(); // 広がる波紋
}
const ovl = (x, y, R) => k => ctx.ellipse(x, y * YS, R * k, R * k * YS, 0, 0, TAU);
// 角の丸い帯(x0 から長さ D、太さの半分 R)。まっすぐ進みながら円で当たる技の予告(2.07)
const capP = (x0, D, R) => k => { const r = R * k, e = x0 + D * k; ctx.moveTo(x0, -r); ctx.lineTo(e, -r); ctx.arc(e, 0, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x0, r); ctx.arc(x0, 0, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); };
const sect = (r0, R, a0, a1) => k => { ctx.moveTo(r0 * k, 0); ctx.arc(0, 0, Math.max(r0 * k + 1, R * k), a0, a1); ctx.closePath(); };
function drawTelegraph(now) {
  const A = M.atk; if (!A || M.mode !== 'atk') return;
  const w = M.enr > 0 ? .72 : 1, c = Math.cos(M.a), s = Math.sin(M.a), t = A.t;
  const rot = a => { ctx.translate(M.x, M.y * YS); ctx.scale(1, YS); ctx.rotate(a); };
  ctx.save();
  if (SK[A.k]) skTele(A, tele, ovl, segPath, sect);
  else if (A.k === 'roar' && t < .8) tele(ovl(M.x, M.y, 430 * AR), t / .8, .2);
  else if (A.k === 'bite' && t < .6 * w) tele(ovl(M.x + c * 110, M.y + s * 110, 64 * AR), t / (.6 * w));
  else if (A.k === 'tail' && t < .55 * w) tele(ovl(M.x, M.y, MD().tailR[M.broken.arm || M.broken.tail ? 1 : 0] * AR), t / (.55 * w));
  else if (A.k === 'rush' && t < .85 * w) { rot(M.a); tele(capP(0, 725, (M.r + 15 + 14) * 1.5), t / (.85 * w)); } // 体当たりの当たり(rushContact)は体のまわり。走る距離 620×1.15+止まるまで
  else if (A.k === 'dbite3' && t < .45 * w + .9) { rot(M.a); tele(capP(130, 100, 64 * AR), t / (.45 * w + .1)); }
  else if (A.k === 'dsweep' && t < .55 * w) { rot(M.a + Math.PI); tele(sect(0, 250 * AR, -1.35, 1.35), t / (.55 * w)); }
  else if (A.k === 'dwing' && t < .7 * w + .8) { rot(M.a); tele(sect(30, 380 * AR, -.65, .65), t / (.7 * w)); }
  else if (A.k === 'dpounce' && A.lx != null && t < .7 * w + .55) tele(ovl(A.lx, A.ly, 130 * AR), t / (.7 * w + .55));
  else if ((A.k === 'dsky' || A.k === 'meteor') && A.lx != null && t < 4.8) tele(ovl(A.lx, A.ly, 230 * AR), (t - 3.4) / 1.4);
  else if (A.k === 'dnova' && t < 2.9) { for (let i = 0; i < 3; i++) { const r = (170 + i * 170) * AR * .6, at = 2.0 + i * .45; if (t > at) continue;
      tele(k => { ctx.ellipse(M.x, M.y * YS, (r + 70) * k, (r + 70) * k * YS, 0, 0, TAU); if (k === 1) ctx.ellipse(M.x, M.y * YS, Math.max(1, r - 70), Math.max(1, r - 70) * YS, 0, 0, TAU, true); }, t / at, .3); } }
  else if (A.k === 'claw' && t < .8 * w) tele(ovl(M.x + c * 160, M.y + s * 160, 130 * AR), t / (.8 * w));
  else if (A.k === 'breath' && t < .9 * w + 1.4) { rot(A.a0 ?? M.a); tele(sect(30, 470 * 1.5, -1.35, 1.35), t / (.9 * w)); }
  else if (A.k === 'cata' && t < 2.6) tele(ovl(M.x, M.y, 420 * AR), t / 2.6, .3);
  // ゴーレム(2.06〜)
  else if (A.k === 'gclap' && t < .75 * w) tele(ovl(M.x + c * 150, M.y + s * 150, 80 * AR), t / (.75 * w));
  else if (A.k === 'gstomp' && t < .9 * w + .3) { for (const o of [-.45, 0, .45]) { const a = M.a + o; tele(segPath(M.x + Math.cos(a) * 60, M.y + Math.sin(a) * 60, M.x + Math.cos(a) * 580, M.y + Math.sin(a) * 580, 40 * AR), t / (.9 * w + .3)); } }
  else if (A.k === 'gpillar' && A.lx != null && t >= .7 * w) { const i = Math.min(2, Math.floor((t - .7 * w) / .7)), u = (t - .7 * w - i * .7) / .6; if (u < 1) tele(ovl(A.lx, A.ly, 75 * AR), u); }
  else if (A.k === 'groll') { if (t < .8 * w) { rot(M.a); tele(k => ctx.rect(30, -70 * AR, 720 * k, 140 * AR), t / (.8 * w)); } else if (t < .8 * w + 1.7) tele(ovl(M.x, M.y, 70 * AR), 1, .22); }
  else if (A.k === 'gscoop' && t < .85 * w + .05) { rot(M.a); tele(sect(0, 240 * AR, -.5, .5), t / (.85 * w + .05)); }
  else if (A.k === 'grocket') { const T = G_ROCKET.T * w; if (t < T + .15) { rot(M.a); tele(k => ctx.rect(60, -50 * AR, G_ROCKET.L * k, 100 * AR), t / (T + .15)); } else if (t > T + .5 && t < T + .8) { rot(M.a); tele(k => ctx.rect(60, -50 * AR, G_ROCKET.L * k, 100 * AR), (t - T - .5) / .3, .3); } }
  else if (A.k === 'ghammer') { const T = .7 * w, i = t < T ? 0 : Math.min(2, Math.floor((t - T + .05) / .5)), at = T + i * .5, st = i ? at - .45 : 0; if (t < at) tele(ovl(M.x + c * 150, M.y + s * 150, 80 * AR), (t - st) / (at - st)); }
  else if (A.k === 'gbeam' && t < 1.1 * w + 1.1) { rot(M.a); if (t < 1.1 * w) tele(sect(0, 820, -1.08, 1.08), t / (1.1 * w), .3); else { const r = beamA(t, w) - M.a; tele(sect(0, 820, r - .08, Math.min(1.08, r + .38)), .99, .2); } }
  else if (A.k === 'ghop' && A.lx != null && t >= .5 * w) { const u = ((t - .5 * w) % .62) / (.62 * .82); if (t < .5 * w + 3 * .62 && u < 1) tele(ovl(A.lx, A.ly, 90 * AR), u); }
  else if (A.k === 'glariat') { const T = .8 * w, R = MD().tailR[M.broken.arm ? 1 : 0] * AR * .75; if (t < T) tele(ovl(M.x, M.y, R), t / T); else if (t < T + 2.4) tele(ovl(M.x, M.y, R), ((t - T) % .3) / .3, .22); }
  else if (A.k === 'gavalanche' && t < 1.8) tele(ovl(M.x, M.y, 150 * AR), t / 1.8, .3);
  else if (A.k === 'gprism' && t < 5.0) { rot(M.a); for (let i = 0; i < 4; i++) { const r = prismA(Math.max(1.8, t), i) - M.a; if (t < 1.8) tele(sect(0, 900, r - .07, r + .07), t / 1.8, .3); else tele(sect(0, 900, r - .07, r + .42), .99, .2); } }
  // オーク族長
  else if (A.k === 'oslam' && t < 1.15 * w) tele(ovl(M.x + c * 140, M.y + s * 140, 110 * AR), t / (1.15 * w));
  else if (A.k === 'osweep' && t < 1.0 * w) { rot(M.a); tele(sect(0, 200 * AR, -1.35, 1.35), t / (1.0 * w)); }
  else if (A.k === 'ocombo' && t < .6 * w + 1.1) { rot(M.a); tele(capP(130, 46, 105 * AR), t < .6 * w + .08 ? t / (.6 * w + .08) : ((t - .6 * w - .08) % .5) / .5); }
  else if (A.k === 'otackle' && t < 1.0 * w) { rot(M.a); tele(capP(50, 540, 80 * AR), t / (1.0 * w)); }
  else if (A.k === 'oleap' && A.lx != null && t < .85 * w + .7) tele(ovl(A.lx, A.ly, 150 * AR), t / (.85 * w + .7));
  else if (A.k === 'ospin' && t < 3.5) tele(ovl(M.x, M.y, 190 * AR), t < 1.3 ? t / 1.3 : ((t - 1.3) % .4) / .4, .25);
  else if (A.k === 'oquake' && t < 2.9) { if (t < 2.0) tele(ovl(M.x + c * 80, M.y + s * 80, 200 * AR), t / 2.0, .3);
    for (const [at, r] of [[2.45, 360], [2.9, 540]]) { if (t > at) continue; const R2 = r * AR * .6; tele(k => { ctx.ellipse(M.x, M.y * YS, (R2 + 70) * k, (R2 + 70) * k * YS, 0, 0, TAU); if (k === 1) ctx.ellipse(M.x, M.y * YS, Math.max(1, R2 - 70), Math.max(1, R2 - 70) * YS, 0, 0, TAU, true); }, t / at, .25); } }
  // 堕ちた騎士
  else if (A.k === 'kslash' && t < .95 * w) { rot(M.a); tele(sect(0, 210 * AR + 30, -1.35, 1.35), t / (.95 * w)); } // 斬る瞬間に少し踏み込む分
  else if (A.k === 'kthrust' && t < .9 * w + .08) { rot(M.a); tele(capP(120, 270, 62 * AR), t / (.9 * w + .08)); }
  else if (A.k === 'kbash' && t < .55 * w + .08) tele(ovl(M.x + c * 120, M.y + s * 120, 85 * AR), t / (.55 * w + .08));
  else if (A.k === 'kcombo' && t < .6 * w + .92) { if (t < .6 * w + .5) { rot(M.a); tele(sect(0, 190 * AR + 30, -1.35, 1.35), t < .6 * w + .08 ? t / (.6 * w + .08) : (t - .6 * w - .08) / .42); } else tele(ovl(M.x + c * 175, M.y + s * 175, 115 * AR), (t - .6 * w - .5) / .42); }
  else if (A.k === 'kleap' && A.lx != null && t < .8 * w + .65) tele(ovl(A.lx, A.ly, 140 * AR), t / (.8 * w + .65));
  else if (A.k === 'kguard' && t > .4 && t < 1.3) { rot(M.a); tele(sect(0, 230 * AR, -1.35, 1.35), (t - .4) / .9, .25); }
  else if (A.k === 'kdark' && t < 2.95) { const i = t < 1.9 ? 0 : t < 2.45 ? 1 : 2, at = 1.9 + i * .55; rot(M.a); tele(capP(100, [270, 450, 540][i], 62 * AR), cl(1 - (at - t) / (i ? .55 : 1.9), 0, 1), .3); }
  else if (A.k === 'kfall' && A.lx != null && t < 2.8) { if (t < 2.2) tele(ovl(A.lx, A.ly, 160 * AR), t / 2.2, .3); else for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; tele(ovl(A.lx + Math.cos(a) * 300, A.ly + Math.sin(a) * 300, 75 * AR), (t - 2.2) / .6, .3); } }
  // 雷獣
  else if (A.k === 'tbite' && t < .55 * w + .08) tele(ovl(M.x + c * 200, M.y + s * 200, 95 * AR), t / (.55 * w + .08));
  else if (A.k === 'tcharge' && t < .9 * w + .9) { if (t < .9 * w) { rot(M.a); tele(capP(120, 1040, 100 * AR), t / (.9 * w)); } else if (A.ex != null) tele(segPath(A.sx, A.sy, A.ex, A.ey, 80 * AR), cl((t - .9 * w - .4) / .5, 0, 1), .3); }
  else if (A.k === 'tdischarge' && t < 1.0 * w + .1) tele(ovl(M.x, M.y, 230 * AR), t / (1.0 * w + .1));
  else if (A.k === 'tleap' && t > .45 * w && t < .45 * w + 1.26) { const i = Math.min(2, Math.floor((t - .45 * w) / .42)), u = t - .45 * w - i * .42; if (A.vx != null) { const lx = M.x + A.vx * 1400 * Math.max(0, .38 - Math.max(.2, u)), ly = M.y + A.vy * 1400 * Math.max(0, .38 - Math.max(.2, u)); tele(ovl(lx, ly, 120 * AR), u / .38, .3); } }
  else if (A.k === 'tspin' && t < .6 * w + .2) tele(ovl(M.x, M.y, 250 * AR), t / (.6 * w + .2));
  else if (A.k === 'tball' && t < .8 * w + .4) { rot(A.a0 ?? M.a); tele(capP(140, 720, 85 * AR), cl(t / (.8 * w + .3), 0, 1)); }
  else if (A.k === 'tpylon' && A.ps && t < .8 * w + 1.6) { if (t < .8 * w + 1.2) for (let i = 0; i < 3; i++) { const a = A.ps[i], b = A.ps[(i + 1) % 3]; tele(segPath(a.x, a.y, b.x, b.y, 50 * AR), (t - .8 * w) / 1.2, .3); } else for (const q of A.ps) tele(ovl(q.x, q.y, 110 * AR), (t - .8 * w - 1.2) / .4, .3); }
  else if (A.k === 'tthunder' && A.ps) { for (const q of A.ps) if (!q.done) tele(ovl(q.x, q.y, (q.big ? 170 : 105) * AR), 1 - (q.at - t) / .8, .3); }
  else if (A.k === 'tcage' && A.lx != null && t < .8 + 1.6) tele(ovl(A.lx, A.ly, 350), cl((t - .3) / 2.1, 0, 1), .3);
  // 氷の女王
  else if (A.k === 'qstaff' && t < .6 * w + .1) { rot(M.a); tele(sect(0, 200 * AR, -1.35, 1.35), t / (.6 * w + .1)); }
  else if (A.k === 'qwhirl' && t < .7 * w + .3) tele(ovl(M.x, M.y, 200 * AR), t / (.7 * w + .3));
  else if (A.k === 'qspear' && A.lx != null && t < .8 * w + 1.15) { if (t < .8 * w + .75) tele(ovl(A.lx, A.ly, 120 * AR), t / (.8 * w + .75)); else { const r = 200 * AR * .6; tele(q => { ctx.ellipse(A.lx, A.ly * YS, (r + 70) * q, (r + 70) * q * YS, 0, 0, TAU); if (q === 1) { ctx.moveTo(A.lx + Math.max(1, r - 70), A.ly * YS); ctx.ellipse(A.lx, A.ly * YS, Math.max(1, r - 70), Math.max(1, r - 70) * YS, 0, 0, TAU, true); } }, (t - .8 * w - .75) / .4); } }
  else if (A.k === 'qmirror' && A.lx != null && t < .7 * w + 1.4) tele(ovl(A.lx, A.ly, 165 * AR), t / (.7 * w + 1.4));
  else if (A.k === 'qpath' && t < .65 * w + .6) { rot(A.a0 ?? M.a); tele(capP(90, 750, 75 * AR), cl(t / (.65 * w + .25), 0, 1)); }
  else if (A.k === 'qblink' && A.mv && t < .5 * w + .85) tele(ovl(A.ox, A.oy, 150 * AR), (t - .5 * w - .5) / .35);
  else if (A.k === 'qorbit' && t > .5 * w && t < .7 * w + 2.4) tele(q => { const r = 240 + 55 * AR; ctx.ellipse(M.x, M.y * YS, r * q, r * q * YS, 0, 0, TAU); if (q === 1) { ctx.moveTo(M.x + 95, M.y * YS); ctx.ellipse(M.x, M.y * YS, 95, 95 * YS, 0, 0, TAU, true); } }, cl((t - .5 * w) / (.2 * w), 0, 1), .2);
  else if (A.k === 'qzero' && A.sp && t < 3.7) { tele(q => { ctx.rect(-99999, -99999, 199998, 199998); for (const p of A.sp) { ctx.moveTo(p.x + 95 * AR, p.y * YS); ctx.ellipse(p.x, p.y * YS, 95 * AR, 95 * AR * YS, 0, 0, TAU, true); } }, cl((t - 1.0) / 2.7, 0, 1), .25); for (const p of A.sp) spr('mg_iceflower', p.x, p.y * YS, 120, { a: .9 }); }
  else if (A.k === 'qprison' && A.lx != null && t < 3.4) { const RR = [560, 380, 200]; for (let i = 0; i < 3; i++) { const r = RR[i] * AR * .6, at = 1.8 + i * .55; if (t > at) continue; tele(q => { ctx.ellipse(A.lx, A.ly * YS, (r + 70) * q, (r + 70) * q * YS, 0, 0, TAU); if (q === 1) { ctx.moveTo(A.lx + Math.max(1, r - 70), A.ly * YS); ctx.ellipse(A.lx, A.ly * YS, Math.max(1, r - 70), Math.max(1, r - 70) * YS, 0, 0, TAU, true); } }, cl(1 - (at - t) / .8, 0, 1), .3); } if (t < 3.4) tele(ovl(A.lx, A.ly, 110 * AR), cl((t - 1.1) / 2.3, 0, 1), .25); }
  // 雷の大鷲
  else if (A.k === 'epeck' && t < .6 * w + .07) tele(ovl(M.x + c * 190, M.y + s * 190, 75 * AR), t / (.6 * w + .07));
  else if (A.k === 'edive' && A.lx != null && t < .5 * w + .9) tele(ovl(A.lx, A.ly, 120 * AR), t / (.5 * w + .9));
  else if (A.k === 'egust' && t < .9 * w + .12) { tele(ovl(M.x + c * 160, M.y + s * 160, 110 * AR), t / (.9 * w + .12)); rot(M.a); tele(sect(0, 480 * AR, -.65, .65), t / (.9 * w + .12)); }
  else if (A.k === 'ebolt' && A.ps) { for (const q of A.ps) if (!q.done) tele(ovl(q.x, q.y, 105 * AR), 1 - (q.at - t) / .75, .3); }
  else if (A.k === 'erake' && t < .6 * w) { rot(M.a); tele(capP(110, 1200, 95 * AR), t / (.6 * w)); }
  else if (A.k === 'etail' && t < .55 * w + .12) { rot(M.a + Math.PI); tele(sect(0, 240 * AR, -1.35, 1.35), t / (.55 * w + .12)); }
  else if (A.k === 'estorm' && A.ps) { for (const q of A.ps) if (!q.done) { const u = 1 - (q.at - t) / .8; if (q.v) tele(k => ctx.rect(q.x - 85 * AR * k, (q.y - 640) * YS, 170 * AR * k, 1280 * YS), u, .3); else tele(k => ctx.rect(q.x - 800, (q.y - 85 * AR * k) * YS, 1600, 170 * AR * k * YS), u, .3); } }
  else if (A.k === 'ezenith' && A.lx != null && t < 3.5) { if (t < 2.6) tele(ovl(A.lx, A.ly, 190 * AR), cl((t - 1.0) / 1.6, 0, 1), .3); else for (let i = 0; i < 2; i++) { const r = (260 + i * 220) * AR * .6, at = 3.0 + i * .45; if (t > at) continue; tele(q => { ctx.ellipse(A.lx, A.ly * YS, (r + 70) * q, (r + 70) * q * YS, 0, 0, TAU); if (q === 1) { ctx.moveTo(A.lx + Math.max(1, r - 70), A.ly * YS); ctx.ellipse(A.lx, A.ly * YS, Math.max(1, r - 70), Math.max(1, r - 70) * YS, 0, 0, TAU, true); } }, (t - 2.6) / (at - 2.6), .3); } }
  // 氷の巨大熊
  else if (A.k === 'bswipe' && t < .8 * w + .1) { rot(M.a); tele(sect(0, 250 * AR, -1.35, 1.35), t / (.8 * w + .1)); }
  else if (A.k === 'bslam' && t < 1.15 * w + .76) { if (t < 1.15 * w + .15) tele(ovl(M.x + c * 210, M.y + s * 210, 140 * AR), t / (1.15 * w + .15)); for (let i = 0; i < 3; i++) { const at = 1.15 * w + .4 + i * .18; if (t < at) tele(ovl(M.x + c * (380 + i * 150), M.y + s * (380 + i * 150), 80 * AR), t / at); } }
  else if (A.k === 'bbite' && t < .7 * w + .1) tele(ovl(M.x + c * 220, M.y + s * 220, 100 * AR), t / (.7 * w + .1));
  else if (A.k === 'bslide' && t < .6 * w) { rot(M.a); tele(capP(150, 940, 105 * AR), t / (.6 * w)); }
  else if (A.k === 'bbreath' && t < .9 * w + 1.4) { rot((A.a0 ?? M.a)); tele(sect(0, 420 * AR, -.6 - .55, .6 + .55), t < .9 * w ? t / (.9 * w) : 1, .25); }
  else if (A.k === 'bicicle' && A.ps) { for (const q of A.ps) if (!q.done) tele(ovl(q.x, q.y, 90 * AR), 1 - (q.at - t) / .7, .3); }
  else if (A.k === 'bhip' && t < .6 * w + .32) tele(ovl(M.x - c * 230, M.y - s * 230, 150 * AR), t / (.6 * w + .32));
  else if (A.k === 'bglacier' && t < 1.7 + 1.3) { if (t < 1.85) tele(ovl(M.x + c * 200, M.y + s * 200, 180 * AR), t / 1.85, .3); else for (let n = 0; n < 6; n++) { const at = 1.7 + .45 + n * .16, r = 260 + n * 120; if (t > at) continue; for (let j = 0; j < 5; j++) { const a = M.a + (j - 2) * .62; tele(ovl((A.cx ?? M.x) + Math.cos(a) * r, (A.cy ?? M.y) + Math.sin(a) * r, 75 * AR), cl(1 - (at - t) / .5, 0, 1), .3); } } }
  else if (A.k === 'bblizzard' && t < 4.4) { const R2 = 260 * AR, O = R2 + 1400; tele(k => { ctx.ellipse(M.x, M.y * YS, O, O * YS, 0, 0, TAU); const h = R2 + 1400 * (1 - k); ctx.moveTo(M.x + h, M.y * YS); ctx.ellipse(M.x, M.y * YS, h, h * YS, 0, 0, TAU, true); }, cl(t / 1.2, 0, 1), .22); }
  // 闇の騎士
  else if (A.k === 'dvslash' && t < .85 * w + .1) { rot(M.a); tele(sect(0, 230 * AR, -1.35, 1.35), t / (.85 * w + .1)); }
  else if (A.k === 'drend' && t < .5 * w + 1.0) { const i = t < .5 * w ? 0 : Math.min(3, Math.floor((t - .5 * w) / .32) + 1), at = .5 * w + Math.min(i, 3) * .32, st = i ? at - .32 : 0, R2 = (i === 3 ? 130 : 100) * AR, q = (i === 3 ? 180 : 165) + 40 * (i + 1);
    if (i <= 3) tele(ovl(M.x + c * (i === 3 ? 220 : 205), M.y + s * (i === 3 ? 220 : 205), R2), cl((t - st) / (at - st), 0, 1)); }
  else if (A.k === 'dwave' && t < 1.0 * w + .3) { rot(A.a0 ?? M.a); tele(capP(140, 630, 80 * AR), t / (1.0 * w + .3)); }
  else if (A.k === 'dblink' && A.px != null && t > .6 * w + .3 && t < .6 * w + .95) tele(ovl(A.px, A.py, 130 * AR), (t - .6 * w - .3) / .65);
  else if (A.k === 'dpierce' && t < .8 * w) { rot(M.a); tele(capP(140, 960, 90 * AR), t / (.8 * w)); }
  else if (A.k === 'dstomp' && t < .7 * w + .08) tele(ovl(M.x, M.y, 170 * AR), t / (.7 * w + .08));
  else if (A.k === 'dmoon' && A.lx != null && t < 3.0) { if (t < 2.4) tele(ovl(A.lx, A.ly, 200 * AR), t / 2.4, .3); else for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; tele(ovl(A.lx + Math.cos(a) * 330, A.ly + Math.sin(a) * 330, 85 * AR), (t - 2.4) / .6, .3); } }
  else if (A.k === 'dslay' && A.lx != null && t > 1.2 && t < 1.2 + 6 * .55) { const u = (t - 1.2) % .55; if (u < .35 + .07) tele(ovl(A.lx, A.ly, 110 * AR), u / .42, .3); }
  // 砂の大ワーム
  else if (A.k === 'mbite' && t < .85 * w + .1) tele(ovl(M.x + c * 200, M.y + s * 200, 110 * AR), t / (.85 * w + .1));
  else if (A.k === 'msweep' && t < .7 * w + .1) { rot(M.a + Math.PI); tele(sect(0, 260 * AR, -1.35, 1.35), t / (.7 * w + .1)); }
  else if (A.k === 'mslam' && t < 1.1 * w + .14) { rot(M.a); tele(capP(140, 380, 70 * AR), t / (1.1 * w + .14)); }
  else if (A.k === 'mcharge' && t < .7 * w) { rot(M.a); tele(capP(120, 1250, 95 * AR), t / (.7 * w)); }
  else if (A.k === 'mdive' && A.lx != null && t > .6 * w + 1.3 && t < .6 * w + 1.75) tele(ovl(A.lx, A.ly, 150 * AR), (t - .6 * w - 1.3) / .45);
  else if ((A.k === 'mquake' || A.k === 'mstorm') && A.ps) { for (const q of A.ps) if (!q.done) tele(ovl(q.x, q.y, (A.k === 'mstorm' ? 95 : q.big ? 210 : 140) * AR), 1 - (q.at - t) / (A.k === 'mstorm' ? .65 : .8), .3); }
  // 毒の大蜘蛛
  else if (A.k === 'pbite' && t < .8 * w + .09) tele(ovl(M.x + c * 180, M.y + s * 180, 95 * AR), t / (.8 * w + .09));
  else if (A.k === 'pweb' && A.lx != null && t < .85 * w + .45) tele(ovl(A.lx, A.ly, 110 * AR), t / (.85 * w + .45));
  else if (A.k === 'pleap' && A.lx != null && t < .75 * w + .6) tele(ovl(A.lx, A.ly, 140 * AR), t / (.75 * w + .6));
  else if (A.k === 'pslash' && t < .75 * w + .1) { rot(M.a); tele(sect(0, 230 * AR, -1.35, 1.35), t / (.75 * w + .1)); }
  else if (A.k === 'pswing' && t < .7 * w + .1) { rot(M.a + Math.PI); tele(sect(0, 250 * AR, -1.35, 1.35), t / (.7 * w + .1)); }
  else if (A.k === 'pdrop' && A.lx != null && t > .6 * w + .5 && t < .6 * w + 1.75) tele(ovl(A.lx, A.ly, 150 * AR), (t - .6 * w - .5) / 1.25);
  else if (A.k === 'pnest' && A.ps) { for (const q of A.ps) if (!q.hit) tele(ovl(q.x, q.y, 120 * AR), 1 - (q.at - t) / .6, .3); }
  // 骸骨王
  else if (A.k === 'skcleave' && t < 1.0 * w + .09) tele(ovl(M.x + c * 170, M.y + s * 170, 120 * AR), t / (1.0 * w + .09));
  else if (A.k === 'skspin' && t < .8 * w + .75) tele(ovl(M.x, M.y, 230 * AR), t < .8 * w + .25 ? t / (.8 * w + .25) : (t - .8 * w - .25) / .5);
  else if (A.k === 'skbone' && t < .9 * w + .7) { rot(A.a0 ?? M.a); tele(capP(130, 475, 62 * AR), t / (.9 * w + .12)); }
  else if (A.k === 'skhands' && A.hs) { for (const h of A.hs) if (!h.done) tele(ovl(h.x, h.y, 80 * AR), 1 - (h.at - t) / .6); }
  else if (A.k === 'skjab' && t < .5 * w + .08) tele(ovl(M.x + c * 190, M.y + s * 190, 70 * AR), t / (.5 * w + .08));
  else if (A.k === 'skstep' && t < .55 * w + .2) { rot(M.a); tele(sect(0, 210 * AR, -1.35, 1.35), t / (.55 * w + .2)); }
  else if (A.k === 'skdoom' && t < 3.25) { for (let i = 0; i < 3; i++) { const r = (170 + i * 170) * AR * .6, at = 2.2 + i * .45; if (t > at) continue;
      tele(k => { ctx.ellipse(M.x, M.y * YS, (r + 70) * k, (r + 70) * k * YS, 0, 0, TAU); if (k === 1) ctx.ellipse(M.x, M.y * YS, Math.max(1, r - 70), Math.max(1, r - 70) * YS, 0, 0, TAU, true); }, t / at, .3); } }
  else if (A.k === 'skjudge' && A.ps) { for (const q of A.ps) if (!q.done) tele(ovl(q.x, q.y, (q.big ? 160 : 105) * AR), 1 - (q.at - t) / .6, .3); }
  // 影狼
  else if (A.k === 'wbite' && t < .55 * w + .15) tele(ovl(M.x + c * (A.t < .55 * w ? 180 + 165 : 180), M.y + s * (A.t < .55 * w ? 180 + 165 : 180), 90 * AR), t / (.55 * w + .15));
  else if (A.k === 'wclaw' && t < .7 * w + .4) { rot(M.a); tele(sect(0, 190 * AR + 30, -1.35, 1.35), t < .7 * w ? t / (.7 * w) : (t - .7 * w) / .4); }
  else if (A.k === 'wtail' && t < .5 * w + .2) tele(ovl(M.x, M.y, MD().tailR[M.broken.tail ? 1 : 0] * AR), t / (.5 * w + .2));
  else if (A.k === 'wpounce' && A.lx != null && t < .6 * w + .55) tele(ovl(A.lx, A.ly, 120 * AR), t / (.6 * w + .55));
  else if ((A.k === 'wdash' || A.k === 'wmoon') && A.lx != null) { const T = A.k === 'wmoon' ? 1.4 : .8 * w, per = A.k === 'wmoon' ? .75 : .8, n = A.k === 'wmoon' ? 5 : 3, aim = A.k === 'wmoon' ? .4 : .42, u = (t - T) % per;
    if (t > T && t < T + per * n && u < aim) { const L = Math.hypot(A.lx - M.x, A.ly - M.y), an = Math.atan2(A.ly - M.y, A.lx - M.x); rot(an); tele(k => ctx.rect(0, -70, L * k, 140), u / aim, .3); } }
  else if (A.k === 'wfang' && A.lx != null && t > .7 * w + .1 && t < .7 * w + 1.9) tele(ovl(A.lx, A.ly, 95 * AR), ((t - .7 * w - .1) % .6) / .6); // 3回とも .6秒の予告
  else if (A.k === 'weclipse' && A.lx != null && t > 1.2 && t < 4.2) { const i = Math.floor((t - 1.2) / 1), u = (t - 1.2) - i; if (u < .75) tele(ovl(A.lx, A.ly, (i === 2 ? 170 : 130) * AR), u / .75, .3); }
  ctx.restore();
  // 「!」マーク(予備動作が始まったとき)
  if (A.k !== 'jab' && A.k !== 'roar' && A.t < .5) { const y = M.y * YS - 230 - (M.air ? 999 : 0); ctx.font = '400 34px "Dela Gothic One",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#5a0a04'; ctx.fillStyle = ULT_NAME[A.k] ? '#ffd35a' : '#ff4a2a'; ctx.strokeText('!', M.x, y); ctx.fillText('!', M.x, y); }
}
// 手前にある背の高い物(木・柱・岩など)に、ハンターやモンスターが隠れるときは、その物を透けさせる(2.25)
// o: 物(透け具合 o.fa を覚えておく) / sy: 並べる順 / 四角は画面の座標で x 中心・下 y・幅 w・高さ h
let thruT = 0, thruDt = 0, bodies = [];
function thruSet(now) { thruDt = Math.min(.1, (now - thruT) / 1000); thruT = now; bodies = [];
  if (P.zone === 'camp') return;
  bodies.push([P.y, P.x - 20, P.y * YS - 100 - (P.z || 0), 40, 100]);
  for (const r of remotes.values()) if (!r.zn) bodies.push([r.y, r.x - 20, r.y * YS - 100, 40, 100]);
  if (M.mode !== 'dead' && !M.air) { const r = M.r || 80; bodies.push([M.y, M.x - r, M.y * YS - r * 1.9 - (M.jz || 0), r * 2, r * 1.9]); } }
function thru(o, sy, x, y, w, h, fn) {
  let to = 1; if (h > 62) for (const [by, bx, bt, bw, bh] of bodies) { if (sy <= by) continue;
    const ox = Math.min(x + w * .42, bx + bw) - Math.max(x - w * .42, bx), oy = Math.min(y, bt + bh) - Math.max(y - h * .95, bt); if (ox > 0 && oy > 0 && ox * oy > .16 * Math.min(bw * bh, w * h * .8)) { to = .38; break; } }
  o.fa = o.fa == null ? to : o.fa + (to - o.fa) * Math.min(1, thruDt * 9);
  if (o.fa > .985) { fn(); return; } ctx.save(); ctx.globalAlpha *= o.fa; fn(); ctx.restore();
}
export function drawHunt() {
  const now = performance.now(); const fa = settings.fxa || {}; FXA.me = DEMO.on ? 1 : (fa.me ?? 100) / 100; FXA.ally = DEMO.on ? 1 : (fa.ally ?? 100) / 100; // エフェクトの濃さ(設定)
  beginWorld('#1f2b16');
  const vw = view();
  const camp = P.zone === 'camp';
  drawGround(vw, now, camp);
  // 落石の予告
  if (!camp) for (const s of G.stones) {
    if (s.t < 0) continue; const p = cl(s.t / s.land, 0, 1);
    tele(ovl(s.x, s.y, 54 * AR), p, .5); // 波紋が縁に届いたら落ちてくる
  }
  drawFXGround(); drawUlt('ground');
  if (!camp) { drawTelegraph(now); drawEchoes(); }
  if (P.aim != null && P.hp > 0) { // 向きの目印
    const ax = P.x + Math.cos(P.aim) * 46, ay = (P.y + Math.sin(P.aim) * 46) * YS;
    ctx.save(); ctx.translate(ax, ay); ctx.scale(1, YS); ctx.rotate(P.aim); ctx.fillStyle = 'rgba(255,230,160,.55)';
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // 奥から手前へ並べて描く
  const list = []; thruSet(now);
  if (camp) { campProps(list, now); for (const o of campDeco) list.push({ y: o.d.flat ? -1e5 : o.y - 30, d: () => drawDeco(o) }); }
  else {
  for (const o of fieldDeco) if (!o.gone && o.x > vw.x - 80 && o.x < vw.x + vw.w + 80) list.push({ y: o.d.flat ? -1e5 : o.y - 30, d: () => { if (o.d.flat) { drawDeco(o); return; } const [w, h] = decoSize(o); thru(o, o.y - 30, o.x, o.y * YS + 4, w, h, () => drawDeco(o)); } }); // 花や草は足元より奥に描く(人が上に重なる)
  for (const o of rocks) list.push({ y: o.y, d: () => thru(o, o.y, o.x, o.y * YS + o.r * .35, o.r * 2.6, o.r * 2.4, () => drawRock(o)) });
  for (const t of trees) if (t.x > vw.x - 120 && t.x < vw.x + vw.w + 120) list.push({ y: t.y, d: () => thru(t, t.y, t.x, t.y * YS + 8, t.r * 2.6, t.r * (t.y > H - 160 ? 2 : 3.6), () => t.fence ? drawFence(t) : STG.border === 'gen' ? drawGenBorder(t) : STG.border === 'crag' ? drawCrag(t) : STG.border === 'pine' ? drawPine(t) : STG.border === 'wolfwood' ? drawWolfTree(t) : STG.border === 'ruin' ? drawRuin(t) : drawTree(t)) }); // 火山は黒い岩山
  for (const d of G.drops) if (!d.got) list.push({ y: d.y, d: () => { const b = Math.sin(now / 250) * 3, y = d.y * YS;
    { const ic = cachedImg('assets/items/' + itemInfo(d.item).key + '.png'); if (ic) { // 壊した部位の素材の絵が光りながら落ちている
      ctx.fillStyle = 'rgba(255,220,90,' + (.25 + .2 * Math.sin(now / 200)) + ')'; ell(d.x, y, 30, 12); const w = 46, hh = w * ic.height / ic.width; ctx.drawImage(ic, d.x - w / 2, y - 14 - hh / 2 + b - 10, w, hh); return; } } ctx.fillStyle = '#8d8473'; ctx.strokeStyle = '#2f2a22'; ctx.lineWidth = 2; ell(d.x, y - 10 + b, 18, 11); ctx.stroke(); ctx.fillStyle = 'rgba(255,220,90,' + (.5 + .5 * Math.sin(now / 160)) + ')'; ell(d.x + 10, y - 24 + b, 3, 3); } });
  for (const s of G.stones) if (s.t >= 0 && s.t < s.land) {
    const p = s.t / s.land, x = s.sx + (s.x - s.sx) * p, y = s.sy + (s.y - s.sy) * p;
    if (s.fire) { list.push({ y, d: () => { const z = s.low ? 60 * (1 - p) + 20 * Math.sin(p * Math.PI) : Math.sin(p * Math.PI) * 220 + 60 * (1 - p), vy = (Math.cos(p * Math.PI) * 220 * Math.PI) / s.land, vx = (s.x - s.sx) / s.land, vyy = (s.y - s.sy) / s.land * YS; if (s.venom) spr('orb_p', x, y * YS - z, 62, { add: 0, tint: '#9aff3a' }); else if (s.orb) spr('orb_p', x, y * YS - z, 70, { add: 1 }); else spr('fireball', x, y * YS - z, 110, { rot: Math.atan2(vyy, vx), ax: .82, add: 1 }); } }); continue; } // 紫の魂の玉(骸骨王)は丸いので向きなし // 火の玉(向きは飛ぶ方向で固定。くるくる回さない: 持ち主の希望)
    list.push({ y, d: () => { const z = Math.sin(p * Math.PI) * 220 + 20 * (1 - p), r = 14 + Math.sin(p * Math.PI) * 6; if (rockAt(s.big ? 'fall1' : 'fall2', x, y * YS - z, 64 + r, 0)) return; /* 投げる岩も回さない */ ctx.fillStyle = '#8a7d68'; ctx.strokeStyle = '#3c342b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y * YS - z, r, 0, TAU); ctx.fill(); ctx.stroke(); } });
  }
  for (const k of G.spikes) list.push({ y: k.y, d: () => { // 地面から突き出る岩の柱(持ち主の岩の絵を伸ばして使う)
    const u = k.t / k.l, h = u < .12 ? u / .12 : u < .7 ? 1 : 1 - (u - .7) / .3, im = rockImg('crag3'); if (!im) return;
    const w = k.w * .75, hh = w * im.height / im.width * 2.8 * h; ctx.save(); ctx.globalAlpha *= u > .7 ? 1 - (u - .7) / .3 : 1; ctx.drawImage(im, k.x - w / 2, k.y * YS + 10 - hh, w, hh); ctx.restore(); } });
  if (M.atk && M.mode === 'atk' && SK[M.atk.k] && SK[M.atk.k].draw) { const A = M.atk; list.push({ y: M.y + 2, d: () => SK[A.k].draw(A, now) }); }
  if (MON.id === 'golem' && M.atk && M.mode === 'atk') { const A = M.atk, w = M.enr > 0 ? .72 : 1;
    if (A.k === 'grocket') { const u = rocketU(A.t, w); if (u > 0) { const r = 60 + G_ROCKET.L * u, x = M.x + Math.cos(M.a) * r, y = M.y + Math.sin(M.a) * r; // 飛んでいく前腕(回さない。向きは飛ぶ方向で固定)
      list.push({ y, d: () => { soft(x, y * YS, 40, 12, '0,0,0', .22); setEdge(settings.edge.foe); drawGolemFist(x, y * YS - 95, Math.atan2(Math.sin(M.a) * YS, Math.cos(M.a)), A.t); } }); } }
    const beams = A.k === 'gbeam' && A.t >= 1.1 * w && A.t < 1.1 * w + 1.1 ? [beamA(A.t, w)] : A.k === 'gprism' && A.t >= 1.8 && A.t < 5.0 ? [0, 1, 2, 3].map(i => prismA(A.t, i)) : null;
    if (beams) list.push({ y: M.y + 1, d: () => { for (const a of beams) { const L = A.k === 'gprism' ? 900 : 820, ex = M.x + Math.cos(a) * L, ey = (M.y + Math.sin(a) * L) * YS, ox = M.x, oy = M.y * YS - 130, an = Math.atan2(ey - oy, ex - ox), Ls = Math.hypot(ex - ox, ey - oy), fl = .85 + .15 * Math.sin(now / 30); // 結晶の光線: 背中の結晶から斜めに地面へ(杖の雷光の絵を紫にして使う)
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(210,140,255,.22)'; ctx.lineWidth = 34 * AR * YS; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(M.x + Math.cos(a) * 60, (M.y + Math.sin(a) * 60) * YS); ctx.lineTo(ex, ey); ctx.stroke(); ctx.restore(); // 地面の焼け跡(当たる所)
      spr('mg_bolt', ox, oy, Ls, { rot: an, ax: 0, h: 70 * fl, tint: '#d28cff', add: 1, a: .9 }); spr('mg_bolt', ox, oy, Ls, { rot: an, ax: 0, h: 24, add: 1, a: .75 }); } } }); }
  for (const p of G.proj) list.push({ y: p.y, d: () => {
    const y = p.y * YS - (p.z ?? 40);
    if (p.k === 'spear') { // 投げた槍は武器の絵をそのまま使う(穂先が飛ぶ向き)
      const an = Math.atan2(Math.sin(p.a) * YS, Math.cos(p.a)); ctx.save(); ctx.translate(p.x, y); ctx.rotate(an);
      if (!p.ret) spr(p.lv >= 2 ? 'sp_big' : 'sp_throw', 30, 0, p.lv >= 2 ? 230 : 170, { ax: .97, add: 1, a: .85 }); // 飛ぶ槍の光の尾(持ち主の絵)
      ctx.translate(-70, 0); drawWeapon(P.look.w, P.look.wl || 0); ctx.restore(); }
    else { const an = Math.atan2(Math.sin(p.a) * YS, Math.cos(p.a)); // 矢・火球・魔法弾(絵は右向き)
      if (p.k === 'arrow') { const tr = ['bw_a1', 'bw_a2', 'bw_a3', 'bw_a3'][p.lv || 0]; spr(tr, p.x, y, [110, 160, 190, 210][p.lv || 0], { rot: an, ax: .97, add: 1, a: .9 }); } // 光の尾(持ち主の絵)
      if (p.k === 'arrow') spr(p.lv >= 2 ? 'arrow_c' : 'arrow', p.x, y, p.lv >= 2 ? 120 : 84, { rot: an, ax: .8, add: p.lv >= 2 ? 1 : 0 });
      else spr(p.k === 'fire' || p.k === 'fb' ? 'fireball' : 'orb_p', p.x, y, p.k === 'fire' ? 230 : p.k === 'fb' ? 52 : 110, { rot: an, ax: .82, add: 1 }); }
  } });
  if (M.air && M.atk && (M.atk.k === 'meteor' || M.atk.k === 'dsky')) { // 跳び上がっている間は、上へ消えていく/落ちてくる
    const t = M.atk.t, z = t < .8 ? (t / .8) * 700 : t < 4.6 ? 9999 : Math.max(0, (4.8 - t) / .2 * 700), x = t >= 4.6 && M.atk.lx != null ? M.atk.lx : M.x, y = t >= 4.6 && M.atk.ly != null ? M.atk.ly : M.y;
    if (z < 2000) list.push({ y, d: () => { setEdge(settings.edge.foe); ctx.save(); ctx.translate(0, -z); MD().draw(x, y * YS, M, now); ctx.restore(); } });
  } else list.push({ y: M.y, d: () => { setEdge(settings.edge.foe); if (M.jz) { soft(M.x, M.y * YS, 110, 26, '0,0,0', .25); } if (dusting()) { drawDust(now); return; } setTint(monTint()); setVar(G.quest && G.quest.tint); MD().draw(M.x, M.y * YS - (M.jz || 0), M, M.mode === 'frz' ? (M.fzNow || (M.fzNow = now)) : (M.fzNow = 0, now)); /* 凍っている間は動きを止める */ setVar(null); setTint(null); monStatusFx(now); } }); // jz: 飛びかかりの高さ。状態異常は体に色を重ねる
  for (const b of G.bolts) list.push({ y: b.y + 1, d: () => { // 雷・流星
    const y = b.y * YS, a = 1 - b.t / .35;
    if (spr('bolt', b.x, y + 20, 230 * (b.s || 1), { h: 460 * (b.s || 1), ay: 1, a, add: 1, tint: b.tint })) return; ctx.strokeStyle = b.c || '#fff6a0'; ctx.globalAlpha = a; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(b.x + 30, y - 420);
    for (let i = 1; i <= 6; i++) ctx.lineTo(b.x + (Math.random() - .5) * 30 * (1 - i / 6), y - 420 + i * 70); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.globalAlpha = 1; } });
  }
  for (const r of remotes.values()) if ((r.zn || 0) === (camp ? 1 : 0)) list.push({ y: r.y, d: () => { setEdge(settings.edge.ally); drawHunter(r.x, r.y * YS, { ...r, alpha: r.hp <= 0 ? .5 : 1 }, r.look); nameTag(r.x, r.y * YS - 104, r.name); drawBubble(r.id, r.x, r.y * YS - 122); } });
  if (P.pz > 0 && P.hp > 0) list.push({ y: P.y + .1, d: () => { const t = (performance.now() / 900) % 1; spr('st_poison', P.x, P.y * YS - 120 - (P.z || 0) - t * 30, 30, { a: 1 - t * t }); } }); // 毒を受けている印
  list.push({ y: P.y, d: () => { setEdge(settings.edge.me); if (P.z > 0) { soft(P.x, P.y * YS, 18 * Math.max(.3, 1 - P.z / 900), 7 * Math.max(.3, 1 - P.z / 900), '0,0,0', .3); } { const hh = { ...P, alpha: P.inv > 0 && P.act?.k !== 'dead' && Math.floor(P.inv * 16) % 2 ? .6 : 1, tip: null }; const st = P.act && P.act.k === 'ears' && P.act.st; if (st) setTint(ST_COL[st], .5); drawHunter(P.x, P.y * YS - (P.z || 0), hh, P.look); setTint(null); P.tip = hh.tip; if (st === 'frz') spr('ice', P.x, P.y * YS - 50, 70, { a: .55, add: 1 }); if (st === 'para' && Math.random() < .5) spr('st_para', P.x + (Math.random() - .5) * 50, P.y * YS - 40 - Math.random() * 60, 46, { a: .9, add: 1 }); }{ const A = P.act; if (A && ['gsC', 'axC', 'bwC', 'spC', 'mgT'].includes(A.k)) { const mx = { gsC: 1.65, axC: 2.5, bwC: 1.35, spC: 1.5, mgT: 1.1 }[A.k], q = Math.min(1, A.t / mx); spr('charge', P.x, P.y * YS - 45, 25 + 95 * q * q, { a: .5 + .45 * q, add: 1, tint: CH_TINT(A.k, A.lv || 0) }); // 溜めは全部: 回さず、小さい光がどんどん大きくなる。段階で色が変わる
      } } // 溜めの光(だんだん大きく)
 if (P.act && P.act.k === 'tired') spr('st_tired', P.x + (P.face > 0 ? 18 : -18), P.y * YS - 108 + Math.sin(performance.now() / 200) * 3, 46, { flip: P.face < 0 }); if (net) { nameTag(P.x, P.y * YS - 104, P.name, '#ffd98a'); drawBubble(net.myId, P.x, P.y * YS - 122); } reviveMarks(); teleMark(); } });
  list.sort((a, b) => a.y - b.y); for (const o of list) o.d();
  if (G.toss && G.toss.t >= 0 && G.toss.t < G.toss.land) { const s = G.toss, p = s.t / s.land, x = s.sx + (s.tx - s.sx) * p, y = (s.sy + (s.ty - s.sy) * p) * YS - Math.sin(p * Math.PI) * 120 - 30, im = cachedImg('assets/town/barrel.png'); // 投げてきた小さな樽(操作方法の映像)
    if (im) { ctx.save(); ctx.translate(x, y); ctx.drawImage(im, -20, -24, 40, 40 * im.height / im.width); ctx.restore(); } }
  if (!DEMO.on) drawAmbient(camp ? 'field' : STG.k, vw, now); // 雪・火の粉・木の葉など(2.25)
  drawFXLines(); drawFXAir(); drawUlt('air'); drawJustWorld();
  ctx.restore();
  drawUltScreen(); drawJustScreen();
  if (G.wflash > 0) { ctx.fillStyle = 'rgba(235,252,255,' + Math.min(.8, G.wflash / .14 * .8) + ')'; ctx.fillRect(0, 0, V.w, V.h); } // 弓の一閃の白い閃光
  if (FX.flash > 0) { ctx.fillStyle = 'rgba(200,30,20,' + FX.flash * .5 + ')'; ctx.fillRect(0, 0, V.w, V.h); }
  if (G.zf > 0) { ctx.fillStyle = 'rgba(0,0,0,' + Math.min(1, G.zf / .5) + ')'; ctx.fillRect(0, 0, V.w, V.h); } // 場所を移ったときの暗転
  if (camp || G.demo) return; // キャンプと操作方法の映像ではミニマップを出さない
  // ミニマップ
  const mw = V.w < 600 ? 96 : V.h < 480 ? 100 : 130, mh = mw * H / W, mx = V.w - mw - 16, my = V.w < 600 ? 150 : 162, s = mw / W; // 時間の枠とダウン数の下
  { const k = V.zoom, sx = (M.x - cam.x) * k, sy = (M.y * YS - cam.y) * k, r = M.r * k, hit = M.hp > 0 && sx + r * 2.6 > mx && sx - r * 2.6 < mx + mw && sy + r * .8 > my && sy - r * 4.4 < my + mh;
    G.mapA = (G.mapA ?? 1) + ((hit ? .45 : 1) - (G.mapA ?? 1)) * .2; } // モンスターと重なったら地図を薄く
  ctx.save(); ctx.globalAlpha = G.mapA;
  ctx.fillStyle = STG.map; ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#c8501a'; for (const l of lavas) ctx.fillRect(mx + (l.x - l.rx) * s, my + (l.y - l.ry) * s, l.rx * 2 * s, l.ry * 2 * s);
  ctx.fillStyle = '#9a9182'; for (const o of rocks) ctx.fillRect(mx + o.x * s - 2, my + o.y * s - 2, 4, 4);
  ctx.fillStyle = '#c9a76a'; ctx.fillRect(mx + FIELD_IN.x * s - 3, my + FIELD_IN.y * s - 3, 6, 6); // キャンプへの道
  ctx.strokeStyle = 'rgba(20,12,6,.85)'; ctx.lineWidth = 1.6; // 点は少し大きく、黒いふちつきで(明るい土地でも見えるように: 2.25)
  if (M.seen || !auth()) { ctx.fillStyle = M.enr > 0 ? '#ff4a2a' : '#ff9a2a'; ctx.beginPath(); ctx.arc(mx + M.x * s, my + M.y * s, 5, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#9ad0ff'; for (const r of remotes.values()) { ctx.beginPath(); ctx.arc(mx + r.x * s, my + r.y * s, 3.4, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + P.x * s, my + P.y * s, 3.8, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2; ctx.strokeRect(mx - 1, my - 1, mw + 2, mh + 2); ctx.strokeStyle = 'rgba(255,240,210,.22)'; ctx.lineWidth = 1; ctx.strokeRect(mx - .5, my - .5, mw + 1, mh + 1); // ミニマップの縁(控えめに。持ち主の希望)
  ctx.restore();
}
// ---- 地面(キャンプ / 狩り場はモンスターごと) ----
const TPAT = {};
function tpat(n, sc, filt) { const k = n + sc; if (TPAT[k]) return TPAT[k]; let im = cachedImg('assets/town/' + n + '.png'); if (!im) return null;
  if (filt) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.filter = filt; g.drawImage(im, 0, 0); im = c; }
  const p = ctx.createPattern(im, 'repeat'); p.setTransform(new DOMMatrix().scale(sc)); return TPAT[k] = p; }
function drawGround(vw, now, camp) {
  ctx.save(); ctx.scale(1, YS);
  if (camp) {
    ctx.fillStyle = tpat('floor_grass', .28, 'brightness(.8) saturate(.85)') || '#6c8a3c'; ctx.fillRect(-200, -200, CW + 400, CH + 400);
    ctx.fillStyle = tpat('floor_field', .3, 'brightness(.85)') || '#8a7650'; ctx.beginPath(); ctx.ellipse(560, 430, 330, 210, 0, 0, TAU); ctx.fill(); // 踏み固められた広場
    ctx.beginPath(); for (let x = 800; x <= CW + 160; x += 46) { const w = Math.sin(x * .021) * 10; ctx.ellipse(x, CAMP_EXIT.y + w, 64, 58 + Math.sin(x * .05) * 8, 0, 0, TAU); } ctx.fill(); // 狩り場へ続く道: 広場と同じ土で、ゆるく曲がった踏み跡
    ctx.restore(); return;
  }
  ctx.fillStyle = (STG.tile && tpat(STG.tile, STG.tsc || .3, STG.flt ? STG.flt : STG.k === 'knight' ? 'brightness(.78)' : STG.k === 'volcano' || STG.k === 'wolf' ? 'brightness(.95)' : 'brightness(.82) saturate(.85)')) || STG.base; ctx.fillRect(0, 0, W, H);
  if (STG.k === 'knight') { const mp = tpat('floor_knight2', .42, 'brightness(.78)'); if (mp) { ctx.fillStyle = mp; for (const [x, y, r] of [[W * .25, H * .7, 260], [W * .7, H * .35, 280], [W * .5, H * .8, 200]]) for (let i = 0; i < 4; i++) { ctx.globalAlpha = .28; ctx.beginPath(); ctx.ellipse(x, y, r * (1 - i * .18), r * .75 * (1 - i * .18), 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; } } // 草の生えた石畳(ふちをぼかす)
  if (STG.tile2) { const mp = tpat(STG.tile2, STG.tsc || .45, STG.flt); if (mp) { ctx.fillStyle = mp; for (const [x, y, r] of [[W * .25, H * .7, 260], [W * .7, H * .35, 280], [W * .5, H * .8, 200], [W * .82, H * .78, 180]]) for (let i = 0; i < 4; i++) { ctx.globalAlpha = .28; ctx.beginPath(); ctx.ellipse(x, y, r * (1 - i * .18), r * .75 * (1 - i * .18), 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; } } // 地面の2枚目の絵をところどころに(ふちをぼかす)
  if (STG.k === 'wolf') { const mp = tpat('floor_wolf2', .5); if (mp) { ctx.fillStyle = mp; for (const [x, y, r] of [[W * .32, H * .42, 300], [W * .66, H * .62, 260], [W * .55, H * .22, 200]]) for (let i = 0; i < 4; i++) { ctx.globalAlpha = .28; ctx.beginPath(); ctx.ellipse(x, y, r * (1 - i * .18), r * .75 * (1 - i * .18), 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; } } // 月明かりの差す所(ふちをぼかす)
  if (STG.k === 'volcano') {
    if (!STG.tile) { ctx.fillStyle = 'rgba(70,52,44,.5)'; for (const p of patches) ell(p.x, p.y, p.rx, p.ry); } // 灰の積もった所(地面の絵が無いとき)
    ctx.restore();
    for (const l of lavas) { // 溶岩だまり(ゆっくり明るさが脈打つ)
      const f = .85 + .15 * Math.sin(now / 600 + l.x), y = l.y * YS, li = cachedImg('assets/town/' + (l.big ? 'v_lava1' : 'v_lava2') + '.png');
      if (li) { const w = l.rx * 2.4, h = w * li.height / li.width; ctx.drawImage(li, l.x - w / 2, y - h / 2, w, h);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .12 + .1 * f; ctx.fillStyle = '#ff7a1a'; ell(l.x, y, l.rx * .9, l.ry * YS * .9); ctx.restore(); // 明るさが脈打つ
        // 陽炎の絵(v_haze)は白い霧が四角く見えるので今は使わない
        const hz = null && cachedImg('assets/town/v_haze.png'); if (hz) { const hw = l.rx * 2.2, hh = hw * hz.height / hz.width; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .18 + .08 * Math.sin(now / 900 + l.y); ctx.drawImage(hz, l.x - hw / 2, y - hh * .85, hw, hh); ctx.restore(); } // 陽炎
        continue; }
      ctx.fillStyle = 'rgba(255,110,30,' + .18 * f + ')'; ell(l.x, y, l.rx * 1.35, l.ry * 1.35 * YS);
      ctx.fillStyle = '#1a100c'; ell(l.x, y, l.rx * 1.08, l.ry * 1.08 * YS);
      const g = ctx.createRadialGradient(l.x, y, 4, l.x, y, l.rx); g.addColorStop(0, 'rgba(255,224,138,' + f + ')'); g.addColorStop(.2, '#ffc040'); g.addColorStop(.5, '#ff7a1a'); g.addColorStop(1, '#a8280c');
      ctx.save(); ctx.translate(l.x, y); ctx.scale(1, l.ry * YS / l.rx); ctx.translate(-l.x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, y, l.rx, 0, TAU); ctx.fill(); ctx.restore();
    }
    if (Math.random() < .25) { const l = lavas[Math.floor(Math.random() * lavas.length)]; if (l) FX.p.push({ x: l.x + (Math.random() - .5) * l.rx, y: l.y + (Math.random() - .5) * l.ry, z: 5, vx: (Math.random() - .5) * 30, vy: 0, vz: 60 + Math.random() * 90, t: 0, l: 1 + Math.random(), c: Math.random() < .5 ? '#ffb040' : '#ff5a1a' }); } // 火の粉
    return;
  }
  if (!STG.tile) { ctx.fillStyle = 'rgba(150,128,80,.35)'; for (const p of patches) ell(p.x, p.y, p.rx, p.ry); }
  ctx.restore();
  if (STG.tile) return; // 持ち主の地面の絵があれば草の線は描かない
  ctx.strokeStyle = '#4f6c2a'; ctx.lineWidth = 2; ctx.beginPath();
  for (const t of tufts) {
    const y = t.y * YS; if (t.x < vw.x - 20 || t.x > vw.x + vw.w + 20 || y < vw.y - 20 || y > vw.y + vw.h + 20) continue;
    ctx.moveTo(t.x - t.s, y); ctx.lineTo(t.x - t.s * .6, y - t.s); ctx.moveTo(t.x, y); ctx.lineTo(t.x, y - t.s * 1.3); ctx.moveTo(t.x + t.s, y); ctx.lineTo(t.x + t.s * .6, y - t.s);
  }
  ctx.stroke();
}
// 土の道(村の道の絵を横に並べる)
function roadBand(x0, x1, y, w) {
  const im = cachedImg('assets/town/road.png'); if (!im) return; const k = 'road' + w;
  if (!TPAT[k]) { TPAT[k] = ctx.createPattern(im, 'repeat-x'); TPAT[k].setTransform(new DOMMatrix().scale(w / im.height)); }
  ctx.save(); ctx.translate(x0, y * YS - w / 2); ctx.fillStyle = TPAT[k]; ctx.fillRect(0, 0, x1 - x0, w); ctx.restore();
}
// 火山のまわりの黒い岩山(仮の絵。発注リストの stage_volcano が届いたら入れ替える)
// オークのとりでのまわり: 針葉樹と木の柵・門(持ち主の stage_orc)
function drawRuin(t) { const n = ['kn_wall1', 'kn_pillar1', 'kn_wall2', 'kn_pillar2'][Math.floor(Math.abs(t.x * 7 + t.y * 13)) % 4], im = cachedImg('assets/town/' + n + '.png'); if (!im) return drawTree(t); const w = t.r * (n.includes('wall') ? 3.6 : 2), h = w * im.height / im.width; ctx.save(); ctx.translate(t.x, t.y * YS + 8); if ((t.x + t.y) % 2 < 1) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); } // 城跡のまわりの崩れた城壁と柱
function drawWolfTree(t) { const n = ['wf_tree1', 'wf_bluetree', 'wf_tree2'][Math.floor(Math.abs(t.x * 7 + t.y * 13)) % 3], im = cachedImg('assets/town/' + n + '.png'); if (!im) return drawTree(t); const w = t.r * 3.4, h = w * im.height / im.width; ctx.save(); ctx.translate(t.x, t.y * YS + 8); if ((t.x + t.y) % 2 < 1) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); } // 月夜の森のまわりの木
function drawGenBorder(t) { const B = STG.bimgs, n = B[Math.floor(Math.abs(t.x * 7 + t.y * 13)) % B.length], im = cachedImg('assets/town/' + n + '.png'); if (!im) return drawTree(t); let w = t.r * 3, h = w * im.height / im.width; { const mh = t.y > H - 160 ? t.r * 2 : t.r * 4.2; if (h > mh) { w *= mh / h; h = mh; } } /* 背の高い絵(柱など)は低く。下のふちは特に低くして、狩り場が隠れないように(持ち主の希望) */ ctx.save(); ctx.translate(t.x, t.y * YS + 8); if ((t.x + t.y) % 2 < 1) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); } // 新しい土地のまわり(STAGES の bimgs)
function drawPine(t) { const n = Math.floor(Math.abs(t.x * 7 + t.y * 13)) % 3 ? 'of_pine1' : 'of_pine2', im = cachedImg('assets/town/' + n + '.png'); if (!im) return drawTree(t); let w = t.r * 3, h = w * im.height / im.width; { const mh = t.y > H - 160 ? t.r * 2 : t.r * 4.2; if (h > mh) { w *= mh / h; h = mh; } } /* 背の高い絵(柱など)は低く。下のふちは特に低くして、狩り場が隠れないように(持ち主の希望) */ ctx.save(); ctx.translate(t.x, t.y * YS + 8); if ((t.x + t.y) % 2 < 1) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }
function drawFence(t) { const im = cachedImg('assets/town/' + t.fence + '.png'); if (!im) return; const w = t.fence === 'of_gate' ? 190 : 175, h = w * im.height / im.width; ctx.drawImage(im, t.x - w / 2, t.y * YS + 10 - h, w, h); }
const CRAGS = ['v_crag1', 'v_crag2', 'v_wall'];
function drawCrag(t) {
  const y = t.y * YS, r = t.r, n = CRAGS[Math.floor(Math.abs(t.x * 7 + t.y * 13)) % 3], im = cachedImg('assets/town/' + n + '.png');
  if (im) { const w = r * (n === 'v_wall' ? 3.6 : 2.4), h = w * im.height / im.width; ctx.save(); ctx.translate(t.x, y + 8); if ((t.x + t.y) % 2 < 1) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); return; }
  soft(t.x + 6, y + 2, r, r * .3, '0,0,0', .3);
  ctx.fillStyle = '#1e1714'; ctx.beginPath(); ctx.moveTo(t.x - r, y); ctx.lineTo(t.x - r * .35, y - r * 1.9); ctx.lineTo(t.x + r * .1, y - r * 1.3); ctx.lineTo(t.x + r * .45, y - r * 2.2); ctx.lineTo(t.x + r, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2c26'; ctx.beginPath(); ctx.moveTo(t.x - r * .35, y - r * 1.9); ctx.lineTo(t.x - r * .1, y); ctx.lineTo(t.x - r * .6, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,110,30,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(t.x + r * .45, y - r * 1.6); ctx.lineTo(t.x + r * .3, y - r * .9); ctx.lineTo(t.x + r * .5, y - r * .3); ctx.stroke();
}
// 道しるべの看板と文字
function signTo(x, y, label, flip) {
  const im = uiImg('town/signpost'); if (im) { const w = 90, h = w * im.height / im.width; ctx.save(); ctx.translate(x, y * YS); if (flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }
  ctx.font = '700 17px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#2a1608'; ctx.fillStyle = '#ffe7b0'; ctx.strokeText(label, x, y * YS - 96); ctx.fillText(label, x, y * YS - 96);
}
// ベースキャンプの置物: テント・チェスト・木箱・まわりの木・狩り場への看板
function campProps(list, now) {
  for (const t of campTrees) list.push({ y: t.y, d: () => drawTree(t) });
  const ci = uiImg('town/camp'); list.push({ y: 250, d: () => { if (ci) { const w = 300, hh = w * ci.height / ci.width; ctx.drawImage(ci, 300 - w / 2, 250 * YS + 10 - hh, w, hh); } } });
  const cr = uiImg('town/crates'); if (cr) list.push({ y: 300, d: () => { const w = 90, hh = w * cr.height / cr.width; ctx.drawImage(cr, 150 - w / 2, 300 * YS - hh, w, hh); } });
  const near = nearChest(), ch = uiImg(near ? 'town/chest_open' : 'town/chest');
  list.push({ y: CAMP_CHEST.y, d: () => {
    if (ch) { const w = 86, hh = w * ch.height / ch.width; setEdge('white'); outlined(() => ctx.drawImage(ch, CAMP_CHEST.x - w / 2, CAMP_CHEST.y * YS + 6 - hh, w, hh), CAMP_CHEST.x - 60, CAMP_CHEST.y * YS - 100, CAMP_CHEST.x + 60, CAMP_CHEST.y * YS + 20, 1.1); } // 調べられる物は細い白いふち
    const lab = near ? 'アイテムチェスト(左クリック / 調べる)' : 'アイテムチェスト'; ctx.font = '700 15px "Zen Kaku Gothic New",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#2a1608'; ctx.fillStyle = near ? '#ffe27a' : '#e6d3a8';
    ctx.strokeText(lab, CAMP_CHEST.x, CAMP_CHEST.y * YS - 76); ctx.fillText(lab, CAMP_CHEST.x, CAMP_CHEST.y * YS - 76);
    if (near) { ctx.strokeStyle = 'rgba(255,220,140,' + (.5 + .3 * Math.sin(now / 200)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(CAMP_CHEST.x, CAMP_CHEST.y * YS + 6, 50, 16, 0, 0, TAU); ctx.stroke(); }
  } });
  list.push({ y: CAMP_EXIT.y - 70, d: () => signTo(CW - 160, CAMP_EXIT.y - 70, '狩り場へ') });
  list.push({ y: CAMP_EXIT.y - 1, d: () => warpFx(CW - 45, CAMP_EXIT.y * YS, 44) }); // 狩り場への出口にうっすらワープの光
}
function uiImg(n) { return cachedImg('assets/' + (n.includes('/') ? n : 'ui/' + n) + '.png'); }
for (const n of ['s_cave_web']) cachedImg('assets/town/' + n + '.png'); // モンスターの技で使う土地の絵
for (const S of Object.values(STAGES)) for (const n of [S.tile, S.tile2, ...(S.bimgs || [])]) if (n) cachedImg('assets/town/' + n + '.png');
for (const n of ['floor_knight', 'floor_knight2', 'kn_wall1', 'kn_wall2', 'kn_pillar1', 'kn_pillar2', 'kn_statue', 'kn_brazier', 'floor_wolf', 'floor_wolf2', 'wf_tree1', 'wf_tree2', 'wf_bluetree', 'wf_shrine', 'floor_orc', 'of_fence', 'of_gate', 'of_hut', 'of_tower', 'of_bonepile', 'of_pine1', 'of_pine2', 'floor_volcano', 'v_lava1', 'v_lava2', 'v_crag1', 'v_crag2', 'v_wall', 'v_haze']) cachedImg('assets/town/' + n + '.png');
uiImg('map_frame'); uiImg('town/tree'); uiImg('town/camp'); uiImg('town/signpost'); uiImg('town/chest'); uiImg('town/chest_open'); uiImg('town/crates');
const treeImg = () => uiImg('town/tree');

// ---------- HUD ----------
const el = {};
export function huntHud() {
  for (const k of ['hp', 'red', 'st', 'tm', 'ct', 'pot', 'party']) el[k] = el[k] || $(k);
  const hp = P.hp / P.maxHp * 100, rd = P.red / P.maxHp * 100;
  el.hp.style.clipPath = 'inset(0 ' + (100 - hp) + '% 0 0)'; { const lv = hp < 25 ? 'r' : hp < 50 ? 'y' : ''; el.hpw = el.hpw || $('hpw'); if (el.hpw.dataset.lv !== lv) { el.hpw.dataset.lv = lv; el.hpw.classList.toggle('hpY', lv === 'y'); el.hpw.classList.toggle('hpR', lv === 'r'); } } el.red.style.clipPath = 'inset(0 ' + Math.max(0, 100 - hp - rd) + '% 0 ' + hp + '%)'; el.st.style.width = Math.max(0, P.st) + '%'; el.st.classList.toggle('tired', !!P.tired);
  // MP は HP とスタミナの間のゲージに(魔法のときだけ)
  el.mpw = el.mpw || $('mpw'); el.mpf = el.mpf || $('mpf'); const isMg = P.wt === 'mg';
  if (el.mpw.hidden === isMg) { el.mpw.hidden = !isMg; document.documentElement.style.setProperty('--hpn', isMg ? 3 : 2); }
  if (isMg) el.mpf.style.width = Math.max(0, P.mp) + '%';
  el.tm.textContent = fmt(G.limit - G.time); el.ct.textContent = '';
  el.pot.textContent = ''; el.potb = el.potb || document.querySelector('.potb.pot'); el.hipb = el.hipb || document.querySelector('.potb.hip'); for (const [b, n] of [[el.potb, P.pot], [el.hipb, P.potG]]) if (b && b.dataset.n !== '' + n) { b.dataset.n = n; b.lastElementChild.textContent = n; } if (el.potb) el.potb.classList.toggle('none', !(P.pot > 0)); if (el.hipb) el.hipb.classList.toggle('none', !(P.potG > 0));
  // 右下のアイテム欄: 真ん中が今のアイテム、左右に前と次
  el.ibar = el.ibar || $('ibar');
  if (document.querySelector('.touch')) { // スマホ: ポーション以外の持っている物(強化の飲み物・テレポートなど)を画面の下の真ん中に並べる。ポーションは右下のボタン
    const L = selList(), v = 'T|' + L.map(n => n + ':' + itemCount(n)).join(',');
    if (el.ibar.dataset.v !== v) { el.ibar.dataset.v = v; el.ibar.classList.add('row');
      el.ibar.innerHTML = L.map(n => '<button class="ib cur" data-iu="' + escName(n) + '" aria-label="' + escName(n) + 'を使う"><img src="assets/items/' + itemInfo(n).key + '.png" alt=""><b>' + itemCount(n) + '</b></button>').join(''); }
  } else { el.ibar.classList.remove('row'); }
  if (!document.querySelector('.touch')) { const L = itemList(); if (!L.includes(P.sel)) P.sel = L[0]; const i = L.indexOf(P.sel), pv = L[(i - 1 + L.length) % L.length], nx = L[(i + 1) % L.length];
    const ic = n => '<img src="assets/items/' + itemInfo(n).key + '.png" alt="">', v = [P.sel, itemCount(P.sel), pv, itemCount(pv), nx, itemCount(nx), L.length].join('|');
    if (el.ibar.dataset.v !== v) { el.ibar.dataset.v = v;
      el.ibar.innerHTML = (L.length > 1 ? '<button class="ib side" data-ib="itemPrev" aria-label="前のアイテム">' + ic(pv) + '<b>' + itemCount(pv) + '</b></button>' : '') +
        '<button class="ib cur' + (itemCount(P.sel) ? '' : ' none') + '" data-ib="item" aria-label="' + P.sel + 'を使う">' + ic(P.sel) + '<b>' + itemCount(P.sel) + '</b></button>' +
        (L.length > 1 ? '<button class="ib side" data-ib="itemNext" aria-label="次のアイテム">' + ic(nx) + '<b>' + itemCount(nx) + '</b></button>' : '') +
        '<span class="iname">' + P.sel + '</span>'; }
    el.ibar.classList.toggle('flip', performance.now() - (G.ibT || 0) < 160); }
  el.bf = el.bf || $('bf'); const bfs = Object.keys(P.buffs).map(k => '<img src="assets/fx/st_' + k + '.png" alt="' + ({ stam: 'スタミナ', atk: '攻撃UP', def: '防御UP' })[k] + '" title="' + ({ stam: 'スタミナ', atk: '攻撃UP', def: '防御UP' })[k] + '">').join(''); if (el.bf.dataset.v !== bfs) { el.bf.innerHTML = bfs; el.bf.dataset.v = bfs; } // 強化中のアイコン
  // 武器ごとの追加ゲージ(刀: 剣気 / 魔法: MP)
  el.exw = el.exw || $('exw'); el.ex = el.ex || $('ex'); el.exl = el.exl || $('exl');
  const sn = MOVES[P.wt].stock, orb = sn === '回避' ? 'stock_ev' : 'stock_ct', ex = sn ? [sn + '<span class="orbs">' + Array.from({ length: STOCK_MAX }, (_, i) => '<img src="assets/fx/' + (i < P.stock ? orb : 'stock_empty') + '.png" alt="">').join('') + '</span>', P.stock / STOCK_MAX * 100, sn === '回避' ? '#7ad8ff' : '#ff6a6a'] : null; // MP は上のゲージへ
  el.exw.hidden = !ex; el.exw.classList.toggle('mp', P.wt === 'mg'); if (ex) { if (el.exl.dataset.v !== ex[0]) { el.exl.innerHTML = ex[0]; el.exl.dataset.v = ex[0]; } el.ex.style.width = ex[1] + '%'; el.ex.style.background = ex[2]; }
  el.buf = el.buf || $('jbuf'); el.buf.hidden = !(P.jbuf > 0);
  el.ug = el.ug || $('ug'); el.ug.style.width = P.gauge + '%'; const ugFull = P.gauge >= 100; el.ug.parentNode.parentNode.classList.toggle('full', ugFull); el.ultb = el.ultb || document.querySelector('.ultb'); if (el.ultb) el.ultb.classList.toggle('full', ugFull);
  if (ugFull && !G.ugWas) { sfx('rare'); say('技ゲージが満タン! 奥義が使える'); } G.ugWas = ugFull; // 満タンになった瞬間に音
  const party = (net || G.dbgParty) ? [...remotes.values()].slice(0, 7).map(r => '<div class="pm' + (r.hp <= 0 ? ' down' : r.hp < 25 ? ' hpR' : r.hp < 50 ? ' hpY' : '') + '"><div class="pn"><span>' + escName(r.name) + '</span><em>▶</em><img src="assets/ui/wi_' + String(r.look && r.look.w || 'gs').slice(0, 2) + '.png" alt=""></div><i><b style="width:' + Math.max(0, Math.min(100, r.hp | 0)) + '%"></b></i>' + (r.hp <= 0 ? '<span class="pdown">ダウン中</span>' : '') + partyBub(r.id) + '</div>').join('') : '';
  if (el.party.dataset.v !== party) { el.party.innerHTML = party; el.party.dataset.v = party; }
  uiFade();
}
// 下の方の表示(仲間の一覧・アイテム欄・チャット)がモンスターと重なったら、モンスターが見えるくらいに薄くする(上のHPなどはそのまま)
const FADE_IDS = ['party', 'ibar', 'chatbar'];
function uiFade() {
  G.fadeN = (G.fadeN || 0) + 1; if (G.fadeN % 4) return;
  const cv = $('cv'); if (!cv) return;
  let box = null;
  if (M && P.zone !== 'camp' && M.hp > 0) {
    const rc = cv.getBoundingClientRect(), k = V.zoom * rc.width / V.w, sx = rc.left + (M.x - cam.x) * k, sy = rc.top + (M.y * YS - cam.y) * k, r = M.r * k;
    box = { l: sx - r * 2.6, r: sx + r * 2.6, t: sy - r * 4.4, b: sy + r * .8 };
  }
  for (const id of FADE_IDS) { const e = el['f_' + id] || (el['f_' + id] = $(id)); if (!e) continue;
    let hit = false; if (box && e.offsetParent) { const b = e.getBoundingClientRect(); hit = b.width > 0 && b.right > box.l && b.left < box.r && b.bottom > box.t && b.top < box.b; }
    if (e.classList.contains('uifade') !== hit) e.classList.toggle('uifade', hit); }
}
// 仲間の一覧: その人がしゃべったら、HPゲージの右に吹き出し(6秒)
const partyBub = id => { const b = bubbles.get(id); return b && performance.now() < b.until + 2000 ? '<span class="pbub">' + escName(b.text) + '</span>' : ''; };
const escName = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const huntState = () => G && G.state;
// 試験用: 状態の確認
export const debugHunt = () => ({ hp: M && Math.round(M.hp), mx: M && Math.round(M.x), my: M && Math.round(M.y), br: M && M.broken, mode: M && M.mode, remotes: remotes.size, state: G && G.state, me: P && { x: Math.round(P.x), y: Math.round(P.y) } });
// 今の手持ち(リタイアしたときに、使った分を記録する)
// ボタンの状態を消す(狩りの始まりなど)
export function resetButtons() { for (const b of [BTN.L, BTN.R]) Object.assign(b, { down: 0, used: 0, hold: 0 }); BTN.both = null; }
export const huntSel = () => P && P.sel;
export const pouchNow = () => P && { ...P.pouch, 'ポーション': P.pot, 'ハイポーション': P.potG };
export const debugP = () => P && { pot: P.pot, potG: P.potG, act: P.act && P.act.k, wt: P.wt };
export const debugSetGauge = () => { if (P) P.gauge = 100; };
export const debugAtk = k => { M.seen = 1; M.enr = 1; matk(k); };
export const debugAI = () => { M.t = 0; M.mode = 'idle'; M.enr = 30; M.hp = M.max * .45; M.ultT = -99; }; // 確認用: すぐに技を選ばせる(激昂・体力半分)
export const debugK = () => M.atk ? M.atk.k : '';
// テスト用: モンスターの正面に立たせ、モンスターを少しの間止める
export const debugStage = (d = 190) => { if (!P || !M) return; P.zone = 'field'; P.x = M.x - d; P.y = M.y; P.a = 0; P.face = 1; P.act = null; M.mode = 'idle'; M.t = 99; M.atk = null; M.seen = 1; M.a = Math.PI; M.face = -1; M.x = 1400; M.y = 800; P.x = M.x - d; P.y = M.y; };
export const debugBot = () => P && M && { px: P.x, py: P.y, mx: M.x, my: M.y, atk: M.atk && M.atk.k, at: M.atk && M.atk.t, act: P.act && P.act.k, hp: M.hp, ph: P.hp };
// 確認用(スキルのテスト): 狩りの中身をそのまま渡す
export const debugLive = () => ({ P, M, G, act, hurt, checkStrike, hitPart, justOK, finish, startRevive, wideHeal, ultStart, setNet: n => { net = n; } });
export const debugFill = () => { if (P) { P.mp = 100; P.stock = 5; P.spOut = 0; G.proj = []; P.st = 100; P.hp = P.maxHp || 100; } if (M) { M.hp = M.max; M.enr = 0; } if (G) G.carts = 0; };
export const debugMe = () => P && { act: P.act && P.act.k, at: P.act && +P.act.t.toFixed(2), stock: P.stock, mp: Math.round(P.mp), st: Math.round(P.st), spOut: P.spOut, x: Math.round(P.x), y: Math.round(P.y), hp: Math.round(P.hp), bwc: P.bwc, mhp: M && Math.round(M.hp) };
export const debugSet = o => { if (P) Object.assign(P, o); };
export const debugMon = () => M && { at: M.atk ? M.atk.t : -1, k: M.atk && M.atk.k };
export const debugJ = () => G && (G.jlog || []);
// 試験用: 岩場の位置と、モンスターを置く
export const debugRocks = () => rocks.map(o => ({ id: o.id, x: Math.round(o.x), y: Math.round(o.y), r: Math.round(o.r) }));
export const debugM = o => { if (M) Object.assign(M, o); };
export const debugParty = rs => { for (const r of rs) { remotes.set(r.id, r); if (r.say) bubbles.set(r.id, { text: r.say, until: performance.now() + 60000 }); } G.dbgParty = 1; }; // 試験用: 仮の仲間
export const debugG = o => { if (G) Object.assign(G, o); };
export const debugDie = () => { if (P && P.hp > 0) die(); }; // 試験用
export const debugA = () => P && { a: +P.a.toFixed(2), act: P.act && P.act.k }; // 試験用
export const debugTap = id => wTap(id); // 試験用
export const debugDrop = item => { if (G && P) G.drops.push({ x: P.x + 10, y: P.y, item }); }; // 試験用

// ---------- 操作方法の映像: 本物の狩りの仕組みで動かす(持ち主の希望「実際の動きにしてほしい」) ----------
// 技の動き・移動・当たり・エフェクト・ジャスト・奥義は、狩りと同じ関数(startMove / upP / ultStep / drawHunt …)をそのまま使う。
// 的は動かない樽。ジャスト系の技は、樽が小さな樽を投げてきて、本物の当たり判定で受ける。
// 狩りの途中(一時停止中)に開いても狩りの状態を壊さないよう、毎フレーム状態を入れ替えてから動かす。
const BARREL_PARTS = { body: { label: '樽', mult: 1, pr: 1 } };
MDEF.barrel = { draw: (x, y, m) => { const im = cachedImg('assets/town/barrel.png'), sh = m.hitT > 0 ? (Math.random() - .5) * 8 : 0; soft(x, y, 40, 12, '0,0,0', .3);
    if (im) { const w = 92, h = w * im.height / im.width; ctx.drawImage(im, x - w / 2 + sh, y - h + 6, w, h); } else { ctx.fillStyle = '#8a5a30'; ctx.fillRect(x - 36 + sh, y - 96, 72, 96); } },
  hit: m => [{ x: m.x, y: m.y, r: 46, k: 'body' }], parts: BARREL_PARTS, name: '樽', r: 40, tailR: [0, 0], ult: {} };
const DEMO = { on: false, st: null, sv: null };
const demoKeys = () => ({ P, M, G, MON, net, rocks, tufts, patches, trees, remotes, STG, lavas, campTrees, campDeco, fieldDeco, campSolids });
function demoSet(o) { ({ P, M, G, MON, net, rocks, tufts, patches, trees, remotes, STG, lavas, campTrees, campDeco, fieldDeco, campSolids } = o); }
const FXK = ['p', 'arcs', 'rings', 'nums', 'lines', 'spr', 'shake', 'flash', 'hitstop', 'zoom'];
function demoIn(cvs) {
  DEMO.sv = { ...demoKeys(), fx: Object.fromEntries(FXK.map(k => [k, FX[k]])), cam: { x: cam.x, y: cam.y }, V: { w: V.w, h: V.h, dpr: V.dpr, zoom: V.zoom }, se: settings.se, back: useCtxH(cvs.getContext('2d')) };
  const d = DEMO.st; demoSet(d); for (const k of FXK) FX[k] = d.fx[k]; cam.x = d.cam.x; cam.y = d.cam.y; Object.assign(V, { w: cvs.width, h: cvs.height, dpr: 1, zoom: d.zoom }); settings.se = 0; DEMO.on = true;
}
function demoOut() {
  const d = DEMO.st, s = DEMO.sv; Object.assign(d, demoKeys()); d.fx = Object.fromEntries(FXK.map(k => [k, FX[k]])); d.cam = { x: cam.x, y: cam.y };
  demoSet(s); for (const k of FXK) FX[k] = s.fx[k]; cam.x = s.cam.x; cam.y = s.cam.y; Object.assign(V, s.V); settings.se = s.se; s.back(); DEMO.on = false; DEMO.sv = null;
}
const useCtxH = useCtx;
// 見せる技の流れ: parts = [[技, 長さ(溜め・構え), 追加], …]、just = ジャストで受ける技の番号(樽を投げてくる)
const BX = 1260, BY = 820;
export function demoStart(look, wt, parts, just, bare) { // bare: 装備画面の小さな絵(地面と樽なし、ハンターだけ)
  const st = { P: null, M: null, G: null, MON: { ...MONSTERS.golem, id: 'barrel', parts: { body: { name: '樽', hz: { cut: 100, pierce: 100, shot: 100, magic: 100 }, el: {} } }, status: {} },
    net: null, rocks: [], tufts: [], patches: [], trees: [], remotes: new Map(), STG: { ...STAGES.golem, rocks: 0 }, lavas: [], campTrees: [], campDeco: [], fieldDeco: [], campSolids: [],
    fx: { p: [], arcs: [], rings: [], nums: [], lines: [], spr: [], shake: 0, flash: 0, hitstop: 0, zoom: 1 }, cam: { x: 0, y: 0 }, zoom: 1, parts, just, wt, look, i: -1, t: 0, loopT: 0, bare };
  // 樽までの距離: 近接は技が届く所、飛び道具・魔法は少し遠く
  let reach = 0; for (const [k] of parts) { const a = ACTS[k] || {}; reach = Math.max(reach, a.proj || a.beam || a.cone ? 230 : k === 'ult' ? 150 : (a.rng || 0) * .8 + (a.lg || 0) * .5); }
  st.px = BX - Math.max(80, Math.min(260, reach || 100));
  DEMO.st = st; demoReset(st);
}
function demoReset(st) {
  st.P = { zone: 'field', x: st.px, y: BY, r: 15, a: 0, face: 1, hp: 999, maxHp: 999, red: 0, st: 100, pot: 0, potG: 0, pouch: {}, act: null, inv: 0, buf: null, walk: 0, moving: false, atk: 1, def: 0, sk: {}, name: '', look: st.look,
    wt: st.wt, gauge: 0, skillCD: 0, buffs: {}, sel: '', elem: null, stat: null, mp: 100, stock: 3, bwc: 0, bwcT: 0, comboI: -1, comboT: 0, spOut: 0, spT: 0, jbuf: 0 };
  st.M = { x: BX, y: BY, r: 40, a: Math.PI, face: -1, hp: 1e9, max: 1e9, mode: 'idle', t: 1, atk: null, atkId: 0, fl: 0, stun: 0, enr: 0, calm: 0, limp: 0, seen: 1, legT: 0, wa: Math.PI, moving: false, hitT: 0, deadT: 0, dmg: {}, broken: {}, sb: {}, sthr: {}, poisonT: 0, demo: 1 };
  st.G = { proj: [], bolts: [], spikes: [], echoes: [], state: 'play', time: 0, limit: 1e9, quest: { dmgMul: 0 }, carts: 0, stones: [], drops: [], dodge: 0, carved: [], endT: 0, ult: null, sendT: 0, mTarget: null, struck: -1, result: null, demo: 1, toss: null };
  st.i = -1; st.t = 0; st.thrown = 0; st.wait = .35; st.fx = { p: [], arcs: [], rings: [], nums: [], lines: [], spr: [], shake: 0, flash: 0, hitstop: 0, zoom: 1 };
}
export function demoStop() { DEMO.st = null; }
// 1コマ進めて描く
export function demoFrame(cvs, dt) {
  const st = DEMO.st; if (!st || !useCtxH) return;
  st.zoom = st.bare ? cvs.height / 235 : Math.min(cvs.width / 400, cvs.height / 300); demoIn(cvs);
  try {
    dt = Math.min(dt, 1 / 30);
    P.hp = P.maxHp; P.st = 100; P.mp = 100; M.hp = M.max; M.x = st.bare ? BX + 5000 : BX; M.y = BY; // 体力などは減らさない(ハンターだけのときは的を遠くへ)
    if (FX.hitstop > 0) FX.hitstop -= dt;
    else { G.time += dt; demoScript(st, dt); upP(dt); ultStep(dt); stepProj(dt); if (M.hitT > 0) M.hitT -= dt; demoToss(dt); }
    stepFX(dt); if (G.jfx) { G.jfx.t += dt; if (!G.ult) FX.zoom = G.jfx.t < .5 ? 1 + .1 * Math.pow(1 - G.jfx.t / .5, 2) : 1; if (G.jfx.t > 1.2) G.jfx = null; } if (G.wflash > 0) G.wflash -= dt;
    if (st.bare) { // ハンターだけ(装備画面): 地面も樽も描かず、ハンターと技のエフェクトだけ
      cam.x = P.x - V.w / V.zoom / 2; cam.y = BY * YS - V.h / V.zoom * .72; // ハンターを真ん中に
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, V.w, V.h); ctx.save(); ctx.scale(V.zoom, V.zoom); ctx.translate(-cam.x, -cam.y);
      drawFXGround(); setEdge(settings.edge.me); drawHunter(P.x, P.y * YS - (P.z || 0), { ...P }, P.look);
      for (const p of G.proj) { const an = Math.atan2(Math.sin(p.a) * YS, Math.cos(p.a)); spr(p.k === 'arrow' ? 'arrow' : p.k === 'fb' ? 'fireball' : 'orb_p', p.x, p.y * YS - (p.z ?? 40), p.k === 'fb' ? 52 : 84, { rot: an, ax: .82, add: p.k === 'arrow' ? 0 : 1 }); }
      drawFXLines(); drawFXAir(); ctx.restore(); return; }
    const cx = G.ult ? (P.x + BX) / 2 : (st.px + BX) / 2; cam.x = cx - V.w / V.zoom / 2; cam.y = Math.max(0, BY * YS - V.h / V.zoom * .62 - (P.z || 0) * .5); // 跳んだときは上も見せる(狩り場の外は見せない)
    drawHunt();
  } finally { demoOut(); }
}
// 台本: 技を順に出す。溜め・構えは長さぶん押し続けて離す。全部終わったら少し待って最初から(元の位置に戻る)
function demoScript(st, dt) {
  if (st.wait > 0) { st.wait -= dt; if (st.wait <= 0 && st.i >= st.parts.length) { const z = st.zoom; demoReset(st); demoSet(st); st.zoom = z; } return; }
  const A = P.act, cur = st.parts[st.i];
  if (cur && A && A.k === cur[0]) { st.t += dt; const d = ACTS[cur[0]]; if (d && d.dur >= 99 || cur[0] === 'ktK' || cur[0] === 'jg') { if (st.t >= (cur[1] || 1)) demoRelease(cur[0]); } return; }
  if (A && cur && A.k !== cur[0] && st.parts[st.i + 1] && A.k === st.parts[st.i + 1][0]) { st.i++; st.t = 0; return; } // 離したら次の技が自動で出た(溜め斬りなど)
  if (A && !free(A)) return;
  if (A && A.k === 'ult') return;
  if (G.ult) return;
  if (st.just === st.i + 1 && !st.thrown) { st.thrown = 1; st.wait = demoThrow(st.parts[st.i + 1][0]); return; } // 先に投げて、ちょうどジャストの瞬間に届くように技を出す
  st.i++; st.t = 0;
  if (st.i >= st.parts.length) { st.wait = 1.1; return; }
  const [k, , o] = st.parts[st.i]; P.stock = Math.max(P.stock, 3); P.a = 0; P.face = 1;
  if (k === 'ult') { P.gauge = 100; act('ult', { name: MOVES[P.wt].ult, dur: UEND - .4 }); P.inv = Math.max(P.inv, UEND); ultStart(); return; }
  if (k === 'roll') { huntPress('roll'); return; }
  if (k === 'ktCt' && !(P.act && P.act.k === 'ktK')) { startMove('ktK', { lv: 0 }); }
  startMove(k, Object.assign({ lv: 0 }, o || {}));
}
function demoRelease(k) {
  if (k === 'gsC' || k === 'axC' || k === 'bwC' || k === 'mgI' || k === 'spR') wHoldEnd('L');
  else if (k === 'mgT' || k === 'spC') wHoldEnd('R');
  else P.act = null;
}
// 樽が小さな樽を投げてくる: 技のジャストの瞬間に届くように投げ、本物の当たり判定で受ける
function demoThrow(k) {
  const d = ACTS[k] || {}, w = d.just || d.parry || d.counter || (k === 'jg' ? [0, .2] : k === 'roll' ? [0, .12] : k === 'ktCt' ? [0, .2] : [0, .15]), hitAt = (w[0] + w[1]) / 2;
  const land = .7; G.toss = { t: 0, land, sx: BX - 30, sy: BY, tx: P.x + (k === 'roll' || k === 'dbD' || k === 'rpE' || k === 'bwB' ? 10 : 0), ty: P.y, done: 0 };
  return Math.max(0, land - hitAt); // この秒数あとに技を出すと、ちょうどジャストの瞬間に届く
}
function demoToss(dt) {
  const s = G.toss; if (!s) return; s.t += dt;
  if (s.t >= s.land && !s.done) { s.done = 1; checkStrike({ kind: 'slam', x: P.x, y: P.y, r: 70 }); }
  if (s.t > s.land + .2) G.toss = null;
}
