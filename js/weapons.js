// 武器の種類と、それぞれの技(コンボ・特殊操作)。
// 技の値: dur 長さ / hit 当たる瞬間 / dmg 威力 / rng 届く距離 / arc 当たる角度の幅 / lg 踏み込み / anim 見た目の動き
//   every: 押している間、この間隔で何度も当たる / proj: 弾を撃つ / stam: 1秒あたりのスタミナ消費
export const TYPES = [
  { id: 'gs', name: '大剣', spec: '左長押しで溜め斬り / 右長押しでガード', tip: '一撃が重い。溜めるほど強い' },
  { id: 'db', name: '短剣', spec: '左長押しで乱舞 / 右長押しで見極め', tip: '手数が多く、回避が軽い' },
  { id: 'kt', name: '刀', spec: '左長押しで剣気斬り / 右クリックで受け流し斬り', tip: '当てるほどゲージがたまり、剣気斬りで刃が強くなる' },
  { id: 'ax', name: '斧', spec: '左長押しで大回転 / 右長押しでガード', tip: '遅いが重い。回転で周りをまとめて斬る' },
  { id: 'mg', name: '魔法', spec: '左長押しで大魔法 / 右長押しで障壁', tip: '離れて魔弾を撃つ。回避は瞬間移動' },
  { id: 'bw', name: '弓', spec: '左長押しで溜め撃ち / 右クリックで拡散矢', tip: '離れて矢を射る。溜めると貫く強い矢' },
  { id: 'rp', name: 'レイピア', spec: '左長押しで突進突き / 右長押しで見極め', tip: '素早い突き。弱点に当てると威力が上がる' },
  { id: 'sp', name: '槍', spec: '左長押しで突撃 / 右長押しでガード(中に左でカウンター)', tip: '長い間合いの突き。ガード中に攻撃でカウンター' },
];
export const typeOf = wid => (wid || 'gs0').slice(0, 2);
export const typeName = t => (TYPES.find(x => x.id === t) || TYPES[0]).name;

export const ACTS = {
  // 大剣
  gs1: { dur: .4, hit: .14, dmg: 16, rng: 74, arc: 2.1, lg: 55, anim: 'swing' },
  gs2: { dur: .4, hit: .14, dmg: 18, rng: 74, arc: 2.1, lg: 55, anim: 'swingUp' },
  gs3: { dur: .62, hit: .25, dmg: 32, rng: 84, arc: 2.7, lg: 85, anim: 'swingWide' },
  gsC: { dur: 99, anim: 'charge', hold: 1 },
  gsChop: { dur: .7, hit: .27, dmg: [36, 58, 84, 118], rng: 92, arc: 1.7, lg: 45, anim: 'chop' },
  // 短剣
  db1: { dur: .22, hit: .08, dmg: 7, rng: 58, arc: 1.8, lg: 30, anim: 'swing' },
  db2: { dur: .22, hit: .08, dmg: 7, rng: 58, arc: 1.8, lg: 30, anim: 'swingUp' },
  db3: { dur: .22, hit: .08, dmg: 8, rng: 58, arc: 1.8, lg: 30, anim: 'swing' },
  db4: { dur: .36, hit: .13, dmg: 14, rng: 64, arc: 2.4, lg: 50, anim: 'swingWide' },
  dbF: { dur: 99, every: .11, dmg: 6, rng: 62, arc: 2.6, anim: 'spin', hold: 1, stam: 26, slow: .45 },
  // 刀
  kt1: { dur: .32, hit: .11, dmg: 13, rng: 80, arc: 1.9, lg: 40, anim: 'swing' },
  kt2: { dur: .32, hit: .11, dmg: 15, rng: 80, arc: 1.9, lg: 40, anim: 'swingUp' },
  kt3: { dur: .5, hit: .2, dmg: 24, rng: 86, arc: 2.6, lg: 60, anim: 'swingWide' },
  ktS: { dur: .62, hit: .26, dmg: 40, rng: 96, arc: 3.0, lg: 70, anim: 'swingWide', spirit: 1 },
  // 斧
  ax1: { dur: .6, hit: .3, dmg: 28, rng: 82, arc: 2.2, lg: 40, anim: 'chopLight' },
  ax2: { dur: .72, hit: .32, dmg: 36, rng: 86, arc: 2.4, lg: 50, anim: 'swingWide' },
  axS: { dur: 99, every: .3, dmg: 20, rng: 92, arc: 6.3, anim: 'spin', hold: 1, stam: 30, slow: .35 },
  // 魔法(杖)
  mg1: { dur: .34, hit: .12, anim: 'cast', proj: { k: 'bolt', spd: 560, life: .95, dmg: 13, r: 12 }, mp: 8 },
  mgC: { dur: 99, anim: 'castC', hold: 1 },
  mgF: { dur: .5, hit: .1, anim: 'cast', proj: { k: 'fire', spd: 420, life: 1.3, dmg: 75, r: 22, aoe: 120 }, mp: 40 },
  // 弓
  bw1: { dur: .3, hit: .1, anim: 'shoot', proj: { k: 'arrow', spd: 900, life: .7, dmg: 11, r: 6 } },
  bwC: { dur: 99, anim: 'draw', hold: 1 },
  bwS: { dur: .36, hit: .06, anim: 'shoot', proj: { k: 'arrow', spd: 1100, life: .75, dmg: [11, 18, 28, 42], r: 8, pierce: 1 }, cost: 15 },
  // レイピア
  rp1: { dur: .24, hit: .09, dmg: 11, rng: 96, arc: .7, lg: 25, anim: 'thrust', weak: .25 },
  rp2: { dur: .24, hit: .09, dmg: 11, rng: 96, arc: .7, lg: 25, anim: 'thrust', weak: .25 },
  rp3: { dur: .4, hit: .16, dmg: 20, rng: 104, arc: .7, lg: 60, anim: 'thrust', weak: .25 },
  rpL: { dur: .45, hit: .22, dmg: 34, rng: 104, arc: .8, lg: 220, anim: 'thrust', weak: .25, iframe: [.0, .22], cost: 18 },
  // 槍
  sp1: { dur: .32, hit: .12, dmg: 15, rng: 116, arc: .8, lg: 20, anim: 'thrust' },
  sp2: { dur: .32, hit: .12, dmg: 15, rng: 116, arc: .8, lg: 20, anim: 'thrust' },
  sp3: { dur: .46, hit: .18, dmg: 24, rng: 124, arc: .9, lg: 40, anim: 'thrust' },
  spG: { dur: 99, anim: 'guard', hold: 1 },
  spK: { dur: .42, hit: .14, dmg: 32, rng: 124, arc: 1.0, lg: 50, anim: 'thrust' },
  // ジャスト行動(右長押し)
  jg: { dur: 99, anim: 'guard', hold: 1 },
  mgB: { dur: 99, anim: 'cast', hold: 1 },
  mk: { dur: 99, anim: 'guard', hold: 1 },
  barrier: { dur: .5, anim: 'cast' },
  blink: { dur: .25, anim: 'blink' },
  // サブ攻撃(右クリック)
  gsT: { dur: .5, hit: .2, dmg: 12, rng: 62, arc: 1.6, lg: 90, anim: 'thrust', armor: 1 },
  dbS: { dur: .35, hit: .15, dmg: 11, rng: 64, arc: 2.0, lg: 110, anim: 'swing', iframe: [0, .15] },
  ktM: { dur: .5, hit: .3, dmg: 20, rng: 84, arc: 2.2, lg: -50, anim: 'swingWide', iframe: [0, .25] },
  axT: { dur: .8, hit: .4, dmg: 44, rng: 82, arc: 1.4, lg: 20, anim: 'chop' },
  mgI: { dur: .36, hit: .12, anim: 'cast', proj: { k: 'ice', spd: 400, life: 1.2, dmg: 20, r: 14 }, mp: 12 },
  bwX: { dur: .4, hit: .1, anim: 'shoot', proj: { k: 'arrow', spd: 850, life: .6, dmg: 9, r: 6, spread: 3 }, cost: 10 },
  rpW: { dur: .32, hit: .12, dmg: 14, rng: 82, arc: 2.4, lg: 20, anim: 'swingWide' },
  spW: { dur: .46, hit: .2, dmg: 20, rng: 122, arc: 2.6, lg: 10, anim: 'swingWide' },
  spD: { dur: .9, every: .18, dmg: 12, rng: 100, arc: 1.0, anim: 'thrust', dash: 330, cost: 20 },
  // 武器技(左右同時押し)
  gsX: { dur: 1.0, hit: .48, dmg: 130, rng: 104, arc: 1.9, lg: 40, anim: 'chop', cost: 30, skill: '剛・断頭斬り' },
  dbX: { dur: 1.2, every: .08, dmg: 7, rng: 72, arc: 6.3, anim: 'spin', dash: 160, cost: 30, skill: '旋風乱舞' },
  ktX: { dur: .6, hit: .3, dmg: 72, rng: 110, arc: 1.2, lg: 240, anim: 'swingWide', iframe: [0, .35], cost: 30, skill: '居合・一閃' },
  axX: { dur: 1.1, every: .24, dmg: 26, rng: 96, arc: 6.3, anim: 'spin', cost: 30, skill: '大車輪' },
  mgX: { dur: .6, hit: .3, anim: 'cast', strike: { dmg: 62, r: 140 }, mp: 30, skill: '雷撃' },
  bwP: { dur: .6, hit: .25, anim: 'shoot', proj: { k: 'arrow', spd: 1300, life: .8, dmg: 60, r: 12, pierce: 1 }, lv: 3, cost: 30, skill: '剛射' },
  rpX: { dur: .95, every: .07, dmg: 6, rng: 102, arc: .8, anim: 'thrust', cost: 30, weak: .25, skill: '百烈突き' },
  spX: { dur: .85, every: .15, dmg: 14, rng: 110, arc: 1.0, anim: 'thrust', dash: 420, cost: 30, skill: '突撃' },
  // 奥義(左右同時長押し。技ゲージを全部使う)
  ult: { dur: 1.8, anim: 'charge', ult: 1 },
};
// 種類ごとの操作
//   combo: 左クリック / hold: 左長押し(release: 離したとき) / sub: 右クリック / guard: 右長押し / skill: 左右同時 / ult: 奥義の名前
export const MOVES = {
  gs: { combo: ['gs1', 'gs2', 'gs3'], hold: 'gsC', release: 'gsChop', sub: 'gsT', guard: 'jg', skill: 'gsX', ult: '覇王断' },
  db: { combo: ['db1', 'db2', 'db3', 'db4'], hold: 'dbF', sub: 'dbS', guard: 'mk', skill: 'dbX', ult: '影縫い・千鳥', speed: 1.15, rollCost: 12 },
  kt: { combo: ['kt1', 'kt2', 'kt3'], hold: 'ktS', sub: 'ktM', guard: 'mk', skill: 'ktX', ult: '天昇一閃' },
  ax: { combo: ['ax1', 'ax2'], hold: 'axS', sub: 'axT', guard: 'jg', skill: 'axX', ult: '大地砕き', speed: .9 },
  mg: { combo: ['mg1'], hold: 'mgC', release: 'mgF', sub: 'mgI', guard: 'mgB', skill: 'mgX', ult: 'メテオ', blink: 1, ranged: 1 },
  bw: { combo: ['bw1'], hold: 'bwC', release: 'bwS', sub: 'bwX', guard: 'mk', skill: 'bwP', ult: '流星群', ranged: 1 },
  rp: { combo: ['rp1', 'rp2', 'rp3'], hold: 'rpL', sub: 'rpW', guard: 'mk', skill: 'rpX', ult: 'グランフェイト', speed: 1.05 },
  sp: { combo: ['sp1', 'sp2', 'sp3'], hold: 'spD', sub: 'spW', guard: 'spG', counter: 'spK', skill: 'spX', ult: '神槍ガイアスパイア' },
};
export const isHold = k => !!(ACTS[k] && ACTS[k].hold);
