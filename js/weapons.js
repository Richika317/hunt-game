// 武器の種類と、それぞれの技。操作の細かい分岐は hunt.js(weaponDown など)にある。
// 共通: 左右同時長押しで奥義(技ゲージが満タンのとき)。スペースで回避。
export const TYPES = [
  { id: 'gs', name: '大剣', spec: '左:大振り / 左長押し:溜め斬り(3段階・溜まった瞬間に離すと強い) / 右:ガード(合わせるとジャストガード) / 右を押したまま左:相殺斬り', tip: '一撃が重い。相殺で敵の攻撃を弾いて斬る' },
  { id: 'db', name: '短剣', spec: '左:連続斬り / 右:踏み込み斬り / 左長押し:十連乱舞(回避ストック2) / 右長押し:瞬影斬り(回避ストック1)', tip: 'ジャスト回避で回避ストックがたまる(最大5)' },
  { id: 'kt', name: '刀', spec: '左:二連・二連・切り抜け・切り返し / 右:踏み込み切り抜け / 右長押し:構え(右で受け流し、左で三連) / 左長押し:納刀乱斬(カウンターストックを全部)', tip: '構えから受け流すとカウンターストックがたまる(最大5)' },
  { id: 'ax', name: '斧', spec: '左:重い一撃 / 左長押し:溜め(歩ける・5段階で範囲が広がる) / 右:ガード(合わせるとジャストガード) / 右を押したまま左:相殺', tip: '遅いが重い。5段階溜めは超広範囲' },
  { id: 'mg', name: '魔法', spec: '左:杖で3連撃(MP回復) / 右:火球 / 左長押し:氷のブレス / 右長押し:雷光 / 右の最大溜め中に左:ヒール(MP満タンのとき)', tip: '殴ってMPを回復しながら魔法を撃つ。回避は瞬間移動' },
  { id: 'bw', name: '弓', spec: '左:射撃(連打で弱・中・強) / 左長押し:チャージ(3段階)→離すと3連射(最大なら強い3連射+光の一閃1回+後ろへ転がる) / 右:飛び退き撃ち(ジャスト回避で回避ストック1個) / 右長押し:光の一閃(回避ストックの数だけ当たる)', tip: 'ジャスト回避で回避ストックがたまる(最大5)' },
  { id: 'rp', name: 'レイピア', spec: '左:突き / 右:突進突き / 右長押し:飛び退いて戻り突き / 左長押し:四方切り抜け(回避ストックの数だけ)', tip: 'ジャスト回避で回避ストックがたまる(最大5)' },
  { id: 'sp', name: '槍', spec: '左:突き / 右:槍投げ(戻るまで投げられない) / 左長押し:連続突き / 右長押し:溜め投げ(当たると敵のもとへ飛ぶ) / 右の最大溜め中に左:貫きの高速突進', tip: '長い間合い。投げた槍は自動で手元に戻る' },
];
export const typeOf = wid => (wid || 'gs0').slice(0, 2);
export const typeName = t => (TYPES.find(x => x.id === t) || TYPES[0]).name;

// 技の値: dur 長さ / hit 当たる瞬間(hits なら複数回) / dmg 威力 / rng 届く距離 / arc 当たる角度の幅 / lg 踏み込み / anim 見た目の動き
//   cut: 切り抜け(t0〜t1 の間に d だけ進み、通り道の敵に当たる。back なら振り返って戻る) / proj: 弾 / beam: 光線
//   every: 押している間、この間隔で当たる / stam: 1秒あたりのスタミナ / cost: 使うときのスタミナ / mp: MP
//   iframe: 無敵 / just: この間に攻撃を受けるとジャスト回避 / parry: 相殺 / counter: 受け流し / hold: ボタンを押している間続く
//   seq: 決まった道筋を動く大技 / stock: 使うのに必要なストック
export const ACTS = {
  // 大剣
  gs1: { dur: .95, hit: .46, dmg: 38, rng: 86, arc: 2.3, lg: 34, anim: 'gsChop' },
  gs2: { dur: .95, hit: .44, dmg: 38, rng: 86, arc: 2.6, lg: 34, anim: 'gsUp' },
  gsC: { dur: 99, anim: 'gsCharge', hold: 1 },
  gsR: { dur: .9, hit: .26, dmg: [40, 62, 90, 125, 170], rng: 98, arc: 1.9, lg: 46, anim: 'gsChop' },
  gsO: { dur: .8, hit: .4, dmg: 46, rng: 90, arc: 2.3, lg: 24, anim: 'parry', parry: [0, .34] },
  // 短剣(片手・逆手持ち)
  db1: { dur: .2, hit: .07, dmg: 9, rng: 60, arc: 1.9, lg: 26, anim: 'dbA' },
  db2: { dur: .2, hit: .07, dmg: 9, rng: 60, arc: 1.9, lg: 26, anim: 'dbB' },
  db3: { dur: .22, hit: .08, dmg: 10, rng: 64, arc: 1.4, lg: 30, anim: 'dbS' },
  db4: { dur: .44, hit: .2, dmg: 17, rng: 70, arc: 6.3, lg: 44, anim: 'dbC' },
  dbD: { dur: .3, cut: { d: 170, t0: .04, t1: .16 }, dmg: 15, rng: 46, anim: 'dbCut', cost: 14, just: [0, .14] }, // 出始めに受けるとジャスト回避
  dbR: { dur: 1.5, anim: 'dbCut', seq: 1, cost: 26, stock: 2 },
  dbT: { dur: .55, anim: 'dbCut', seq: 1, cost: 14, stock: 1 },
  // 刀
  kt1: { dur: .56, hit: .28, dmg: 20, rng: 92, arc: 1.7, lg: 30, anim: 'ktMen' }, // 1撃目: 面
  kt2: { dur: .56, hit: .27, dmg: 20, rng: 94, arc: 2.5, lg: 28, anim: 'ktDo' }, // 2撃目: 胴
  kt3: { dur: .52, hit: .25, dmg: 22, rng: 116, arc: .8, lg: 44, anim: 'ktTsuki' }, // 3撃目: 突き
  kt4: { dur: .5, cut: { d: 220, t0: .06, t1: .24 }, dmg: 28, rng: 50, anim: 'cut' }, // 4撃目: 切り抜け
  ktD: { dur: .52, cut: { d: 180, t0: .1, t1: .32 }, dmg: 18, rng: 50, anim: 'cut', cost: 14 },
  ktK: { dur: 4, anim: 'stance' },
  ktCt: { dur: .5, anim: 'stanceCt', counter: [0, .3] },
  ktCs: { dur: .62, hit: .14, dmg: 58, rng: 104, arc: 2.6, lg: 50, anim: 'kiriage' },
  kt3s: { dur: .9, hits: [.14, .35, .57], dmg: 20, rng: 88, arc: 2.3, lg: 36, anim: 'kt3s' },
  ktU: { dur: 2, anim: 'cut', seq: 1, stock: 1 },
  // 斧
  ax1: { dur: 1.15, hit: .6, dmg: 52, rng: 88, arc: 2.0, lg: 30, anim: 'axSlam' },
  axC: { dur: 99, anim: 'axCharge', hold: 1, stam: 8 },
  axR: { dur: 1, hit: .42, dmg: [45, 70, 100, 140, 190, 300], rng: [92, 95, 98, 102, 106, 112], arc: [2.1, 2.2, 2.3, 2.4, 2.5, 2.7], anim: 'axSlam' }, // 溜めた段階が高いほど高く跳んで叩きつける
  axO: { dur: .9, hit: .44, dmg: 60, rng: 90, arc: 2.3, lg: 20, anim: 'axUp', parry: [.12, .4] }, // 相殺は振り上げに合わせて少し遅れて始まる
  // ガード(大剣・斧)。押した瞬間から .25 秒はジャストガード
  jg: { dur: 99, anim: 'guard', hold: 1 },
  // 魔法(杖)
  mg1: { dur: .4, hit: .15, dmg: 9, rng: 66, arc: 2.0, lg: 18, anim: 'staff1', mpGain: 12 },
  mg2: { dur: .4, hit: .15, dmg: 9, rng: 66, arc: 2.0, lg: 18, anim: 'staff2', mpGain: 12 },
  mg3: { dur: .52, hit: .2, dmg: 13, rng: 76, arc: 1.2, lg: 30, anim: 'staff3', mpGain: 16 },
  mgF: { dur: .4, hit: .14, anim: 'cast', proj: { k: 'fb', spd: 600, life: 1.0, dmg: 16, r: 10 }, mp: 5 },
  mgI: { dur: 99, anim: 'breath', hold: 1, every: .12, mpDrain: 22, cone: { rng: 180, arc: 1.0, dmg: 7 } }, // 氷のブレス: 強すぎたので前の6割(2.02)
  mgT: { dur: 99, anim: 'castUp', hold: 1 },
  mgB: { dur: .7, hit: .12, anim: 'castF', beam: { len: 640, w: 44, dmg: 90 }, mp: 35 },
  mgH: { dur: 1.0, hit: .35, anim: 'castUp' },
  // 弓
  bw1: { dur: .36, hit: .12, crouch: .55, anim: 'shoot', proj: { k: 'arrow', spd: 850, life: .75, dmg: 15, r: 6 } }, // 弓は弱すぎたので矢の威力を前の1.6倍(2.02)
  bw2: { dur: .48, hit: .2, crouch: 1.0, anim: 'shoot', proj: { k: 'arrow', spd: 850, life: .75, dmg: 22, r: 6 } },
  bw3: { dur: .66, hit: .3, crouch: 1.5, anim: 'shoot', proj: { k: 'arrow', spd: 850, life: .8, dmg: 34, r: 7 } },
  bwB: { dur: .5, hit: .2, anim: 'backshot', proj: { k: 'arrow', spd: 900, life: .75, dmg: 22, r: 6 }, back: 190, iframe: [0, .3], just: [0, .22], cost: 20 }, // スタミナは前の1.3倍(持ち主の希望)
  bwC: { dur: 99, anim: 'draw', hold: 1 },
  bwV: { dur: .62, hits: [.06, .16, .26], anim: 'shoot', crouch: 1.3, proj: { k: 'arrow', spd: 850, life: .8, dmg: 25, r: 7 } }, // チャージを離したときの3連射
  bwL: { dur: 1.45, anim: 'beamC', beamAt: 1.0 },
  // レイピア
  rp1: { dur: .26, hit: .09, dmg: 11, rng: 102, arc: .7, lg: 22, anim: 'lunge', weak: .25 },
  rp2: { dur: .26, hit: .09, dmg: 11, rng: 102, arc: .7, lg: 22, anim: 'lunge', weak: .25 },
  rp3: { dur: .42, hit: .16, dmg: 19, rng: 108, arc: .7, lg: 56, anim: 'lunge', weak: .25 },
  rpD: { dur: .42, cut: { d: 240, t0: .05, t1: .2 }, dmg: 20, rng: 46, anim: 'lunge', weak: .25, cost: 12 },
  rpE: { dur: .7, anim: 'rpE', iframe: [0, .34], just: [0, .22], cost: 12, hit: .48, dmg: 26, rng: 70, arc: 1.2, weak: .25 },
  rpU: { dur: 2, anim: 'lunge', seq: 1, stock: 1 },
  // 槍
  sp1: { dur: .34, hit: .13, dmg: 15, rng: 122, arc: .8, lg: 20, anim: 'spThrust' },
  sp2: { dur: .34, hit: .13, dmg: 15, rng: 122, arc: .8, lg: 20, anim: 'spThrust' },
  sp3: { dur: .5, hit: .2, dmg: 25, rng: 132, arc: .9, lg: 44, anim: 'spThrust' },
  spR: { dur: 99, anim: 'rapid', hold: 1, every: .1, dmg: 4.2, /* 強すぎたので前の6割(2.02) */ rng: 120, arc: .8, stam: 22 },
  spC: { dur: 99, anim: 'throwC', hold: 1, stam: 9 },
  spX: { dur: .62, cut: { d: 340, t0: .1, t1: .32 }, dmg: 141, rng: 70, anim: 'spThrust', parry: [0, .12] }, // 溜め最大+左: 出始めは相殺、そのまま相手を貫く高速突進(前の3連突き合計の2/3)
  spT: { dur: .42, hit: .16, anim: 'throw' },
  spW: { dur: .3, anim: 'cut' }, // 投げた槍のもとへ飛ぶ
  // 奥義(左右同時長押し。技ゲージを全部使う)
  ult: { dur: 1.8, anim: 'charge', ult: 1 },
};
// 2.03: 武器の当てやすさを入れてそろえた(大剣・刀は当てやすい、短剣は間合いが短い、レイピア・槍は細い、弓・魔法の弾は狙いが要る)。
// 種類ごとの基本(左クリックの連撃・移動の速さ・回避の軽さ・ストックの種類)
export const MOVES = {
  gs: { combo: ['gs1', 'gs2'], ult: '覇王断' },
  db: { combo: ['db1', 'db2', 'db3', 'db4'], ult: '影縫い・千鳥', speed: 1.15, rollCost: 12, stock: '回避' },
  kt: { combo: ['kt1', 'kt2', 'kt3', 'kt4'], ult: '天昇一閃', stock: 'カウンター' },
  ax: { combo: ['ax1'], ult: '大地砕き', speed: .9 },
  mg: { combo: ['mg1', 'mg2', 'mg3'], ult: 'メテオ', blink: 1, ranged: 1 },
  bw: { combo: ['bw1', 'bw2', 'bw3'], ult: '流星群', ranged: 1, stock: '回避' },
  rp: { combo: ['rp1', 'rp2', 'rp3'], ult: 'グランフェイト', speed: 1.05, stock: '回避' },
  sp: { combo: ['sp1', 'sp2', 'sp3'], ult: '神槍ガイアスパイア' },
};
export const isHold = k => !!(ACTS[k] && ACTS[k].hold);
