// キャラと敵の描画。
// プレイヤー: ポーズ画像(assets/hunters/<見た目ID>/<ポーズ>.png)があればそれを使い、無ければ仮の絵で描く。
// 敵: パーツごとに関節で動かす。部位破壊したパーツは壊れた絵に差し替える。
import { GRIP, FIT } from './fit.js';
import { ctx, TAU, ell, cl, gfx, spr, cachedImg, hasImg, outlined } from './core.js';

// ---------- プレイヤー: パーツ組み立て式 ----------
// 頭(キャラ)・鎧のパーツ・武器を別々に描き、関節の角度で動かす。
// 画像を置けば自動で差し替わる(無いものは仮の絵):
//   顔     assets/head/face_m.png / face_f.png、髪 assets/hair/<髪型>.png(と後ろ髪 <髪型>_back.png)
//   防具   assets/armor/<部位ID>/<パーツ>.png
//          手(g0〜) upper, fore / 体(b0〜) torso, cape / 腰(k0〜) waist / 足(f0〜) thigh, shin
//   武器   assets/gear/<武器ID>.png(刃を右、柄を左に向けた横長の画像)
import { WEAPONS, ARMORS } from './data.js';
import { ACTS } from './weapons.js';
import { poseKF, shake, sleepPose } from './mpose.js';
function img(path) { return cachedImg(path); } // 画像は core.js の置き場から(最初に全部読み込み済み)
export function loadFrames() { /* 互換のため残す(画像は必要になったときに読む) */ }
const LEN = { thigh: 17, shin: 17, upper: 13, fore: 13 };
const HIP = -34, SHOULDER = -58;
const lookW = id => (WEAPONS.find(w => w.id === id) || WEAPONS[0]);
const lookA = id => (ARMORS.find(a => a.id === id) || ARMORS[0]).look;
// 刃の向き w(キャンバスの角度)から、腕の角度(下向きが0、前が正)を出す
const armTo = w => Math.atan2(-Math.cos(w), Math.sin(w));

// ---- 技のキーフレーム ----
// 各キーは [進み具合 u(0〜1。当たる瞬間が 0.5), ポーズ]。書いていない値は1つ前のキー(最初は構え)を引き継ぐ。
// w: 武器の向き(π=前、-π/2=上、0=後ろ、π/2=下) / ao: 腕を武器の向きからずらす量 / nU,nF: 手前の腕(上腕・前腕) / fU,fF: 奥の腕
// nT,nS,fT,fS: 手前・奥の脚(もも・すね) / hip: 腰の沈み / lean: 前傾 / chest: 胸のひねり(+で反る) / head: 顔の上下 / wx: 体の前後移動
// one: 片手で持つ(奥の腕は自由に動かす)。abs: 何回も当たる技は時間の割合 t/dur で進める
const KBASE = { w: -1.7, ao: 0, gd: -2.0, spin: 0, nT: .45, nS: -.35, fT: -.4, fS: -.3, hip: 3, lean: .1, chest: 0, head: 0, wx: 0 };
const LUNGE = { nT: .85, nS: -.6, fT: -.6, fS: -.05 }; // 前の足を大きく踏み込む
const KFS = {};
function defKF(name, keys, o = {}) {
  let prev = { ...KBASE, ...(o.base || {}) }, pn = null, pf = null;
  KFS[name] = { abs: !!o.abs, keys: keys.map(([u, k]) => {
    const c = { ...prev, ...k, u }; prev = { ...c }; delete prev.nU; delete prev.nF; delete prev.fU; delete prev.fF;
    if (k.nU == null) c.nU = o.one && pn ? pn.nU : armTo(c.w) + (c.ao || 0); if (k.nF == null) c.nF = o.one && pn ? pn.nF : -.25;
    if (o.one) { c.fU = k.fU ?? (pf ? pf.fU : .1); c.fF = k.fF ?? (pf ? pf.fF : .5); } else { if (k.fU == null) c.fU = c.nU + .06; if (k.fF == null) c.fF = c.nF + .12; }
    if (pn) { while (c.nU - pn.nU > Math.PI) c.nU -= TAU; while (pn.nU - c.nU > Math.PI) c.nU += TAU; if (!o.one) { while (c.fU - pn.fU > Math.PI) c.fU -= TAU; while (pn.fU - c.fU > Math.PI) c.fU += TAU; } }
    pn = c; pf = c; return c;
  }) };
}
const KEYS = ['spin', 'gd', 'w', 'nU', 'nF', 'fU', 'fF', 'nT', 'nS', 'fT', 'fS', 'hip', 'lean', 'chest', 'head', 'wx'];
function sampleKF(name, u) {
  const K = KFS[name].keys; let i = 0; while (i < K.length - 2 && u > K[i + 1].u) i++;
  const a = K[i], b = K[i + 1] || a, f0 = b === a ? 0 : cl((u - a.u) / (b.u - a.u), 0, 1), f = f0 * f0 * (3 - 2 * f0), o = { pelvis: 0 };
  for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * f;
  o.pelvis = o.chest * -.4; return o;
}
// 大剣: 肩に担ぐほど振りかぶり、体重を乗せて振り下ろす。振り抜いたあと刃先は地面近くで止まる
defKF('gsChop', [[0, { w: -1.9, lean: .05, hip: 2 }], [.3, { w: .75, nU: -2.85, nF: .45, lean: -.14, chest: .16, hip: 1, nT: .25, nS: -.2, fT: -.35, fS: -.15, head: .1 }],
  [.5, { w: -3.75, ao: 0, lean: .42, chest: -.12, hip: 7, ...LUNGE, head: -.1 }], [.72, { w: -4.1, lean: .46, hip: 8 }], [1, { w: -3.6, lean: .22, hip: 4, nT: .6, nS: -.45, fT: -.45, fS: -.2, head: 0 }]]);
KFS.gsChop.keys[1].fU = KFS.gsChop.keys[1].nU + .1; KFS.gsChop.keys[1].fF = .6; // 振りかぶり: 両手は頭の後ろ
defKF('gsUp', [[0, { w: -3.8, lean: .3, hip: 5 }], [.3, { w: -5.2, ao: -.4, lean: .3, chest: -.18, hip: 6, nT: .7, nS: -.55, fT: -.5 }],
  [.5, { w: -2.45, ao: .2, lean: -.06, chest: .14, hip: 1, head: .15, nT: .45, nS: -.25, fT: -.55, fS: -.1 }], [.72, { w: -1.75, ao: .1, lean: -.12, hip: 0 }], [1, { w: -2.35, ao: -.2, lean: .06, hip: 3, head: 0 }]]);
defKF('gsCharge', [[0, { w: -.55, nU: .35, nF: 2.25, lean: -.06, chest: .1, hip: 6, nT: .55, nS: -.75, fT: -.45, fS: -.45, head: .05 }], [1, {}]]);
defKF('axCharge', [[0, { w: -.45, nU: .4, nF: 2.2, lean: -.08, chest: .14, hip: 3, nT: .3, nS: -.25, fT: -.3, fS: -.15, head: .05 }], [1, {}]]);
// ガード: 武器を体の前に立てて受ける(片手で柄、もう片手で刃・斧の頭の近くを押さえ、足を開いて踏ん張る)
defKF('guardGs', [[0, { w: -1.45, nU: .55, nF: .25, brace: 40, lean: .3, chest: -.04, hip: 18, nT: 1.25, nS: -1.55, fT: -.95, fS: -.45, head: -.05 }], [1, {}]]); // 柄を低く持ち、奥の手で刃の上の方を押さえて踏ん張る
defKF('guardAx', [[0, { w: -1.5, nU: .5, nF: .3, brace: 38, lean: .3, chest: -.04, hip: 18, nT: 1.25, nS: -1.55, fT: -.95, fS: -.45, head: -.05 }], [1, {}]]); // 柄を低く持ち、奥の手で斧の頭の近くを押さえて踏ん張る
// 相殺: 受けの構えから刃を突き出して弾き、そのまま斬り下ろす
defKF('parry', [[0, { w: -1.45, nU: .55, nF: .25, lean: .3, hip: 18 }], [.3, { w: -4.35, lean: .38, chest: .1, hip: 16, nT: .9, nS: -1.2, fT: -.8, fS: -.4, head: .05 }], // 刃を下へ落として低く溜める
  [.5, { w: -2.35, lean: -.05, chest: -.12, hip: 4, ...LUNGE, wx: 6, head: -.1 }], [.72, { w: -1.15, lean: -.15, chest: -.16, hip: 1, wx: 4 }], [1, { w: -1.55, lean: .05, hip: 3, wx: 2 }]]); // 下から上へ一気に薙ぎ払う
// 斧: 大きく後ろへ振りかぶって反り、全体重で地面に叩きつけ、少し止まる
defKF('axSlam', [[0, { w: -2.0, lean: .05 }], [.36, { w: 1.0, nU: -2.85, nF: .45, lean: -.26, chest: .22, hip: 1, head: .12, nT: .2, nS: -.15, fT: -.35, fS: -.2 }],
  [.5, { w: -3.45, ao: -.1, lean: .48, chest: -.12, hip: 8, nT: .95, nS: -.75, fT: -.62, fS: 0, head: -.1 }], [.8, { w: -3.5, lean: .46, hip: 8 }], [1, { w: -3.0, ao: 0, lean: .2, hip: 4, nT: .55, nS: -.4, fT: -.45, fS: -.2, head: 0 }]]);
// 斧の打ち上げ(相殺): 受けた刃を下へ払い、そのまま前下から上へかち上げる
defKF('axUp', [[0, { w: TAU - 1.62, nU: .9, nF: 1.1, fU: .7, fF: 1.2, lean: -.1, hip: 5 }], [.3, { w: 2.35, ao: -.2, lean: .3, chest: -.12, hip: 7, nT: .7, nS: -.6, fT: -.55, fS: -.2 }],
  [.5, { w: 3.95, ao: .25, lean: -.08, chest: .16, hip: 2, head: .15, nT: .55, nS: -.25, fT: -.6, fS: -.1, wx: 4 }], [.72, { w: 4.2, ao: .3, lean: -.12, hip: 1 }], [1, { w: 3.7, ao: 0, lean: .05, hip: 3, head: 0, chest: 0, wx: 0 }]]);
// 短剣(盗賊): 片手の逆手持ち。刃は腕の向きから自動で決まるので、腕の角度だけ書く。空いた手は前に出して構える
const DBH = { fU: .85, fF: 1.0 };
// 1: 後ろ下から前へ振り上げ、拳の下の刃で斬り上げる / 2: 頭上から振り下ろして突き刺す(アイスピック) / 3: 胸の前から拳ごと突き出す / 4: その場で一回転して斬る
defKF('dbA', [[0, { w: 0, gd: -1.9, nU: -.6, nF: .4, ...DBH, lean: .2, hip: 6, nT: .6, nS: -.6, fT: -.5, fS: -.4 }], [.5, { nU: 1.7, nF: -.15, fU: .3, fF: 1.4, lean: .32, hip: 5, nT: .8, nS: -.55, fT: -.6, fS: -.1, wx: 5, chest: -.1 }], [1, { nU: 1.5, nF: .2, ...DBH, lean: .22, wx: 2, chest: 0 }]], { one: 1 });
defKF('dbB', [[0, { w: 0, gd: -1.9, nU: 2.95, nF: .25, fU: .5, fF: 1.3, lean: .02, chest: .14, hip: 3, head: .1 }], [.5, { nU: .95, nF: .15, fU: -.5, fF: -.3, lean: .45, chest: -.1, hip: 8, nT: .85, nS: -.7, fT: -.6, fS: -.1, wx: 5, head: -.1 }], [1, { nU: .8, nF: .5, ...DBH, lean: .3, hip: 6, wx: 2, head: 0, chest: 0 }]], { one: 1 });
defKF('dbS', [[0, { w: 0, gd: -.63, nU: .3, nF: 1.9, ...DBH, lean: .15, hip: 5, chest: .12 }], [.5, { nU: 1.62, nF: 0, fU: .2, fF: 1.5, lean: .38, hip: 6, ...LUNGE, wx: 8, chest: -.1 }], [1, { nU: 1.35, nF: .3, ...DBH, lean: .22, wx: 3, chest: 0 }]], { one: 1 });
defKF('dbC', [[0, { w: 0, gd: -1.9, nU: 1.2, nF: .6, ...DBH, lean: .15, hip: 5, spin: 0 }], [.3, { spin: Math.PI, nU: .3, nF: 1.8, hip: 7, lean: .2 }], [.5, { spin: TAU, nU: 1.8, nF: -.1, lean: .5, hip: 8, ...LUNGE, wx: 8 }], [1, { nU: 1.4, nF: .3, ...DBH, lean: .3, hip: 5, wx: 3 }]], { one: 1 });
// 短剣の切り抜け: 低く飛び込み、すれ違いざまに腕を後ろへ振り抜く
defKF('dbCut', [[0, { w: 0, nU: .3, nF: 1.8, ...DBH, lean: .35, hip: 8, nT: .75, nS: -.9, fT: -.55, fS: -.5 }], [.3, { lean: .5, hip: 9 }],
  [.45, { nU: -1.25, nF: .05, gd: 1.5, fU: .9, fF: .6, lean: .65, hip: 7, nT: 1.0, nS: -1.1, fT: -.95, fS: -.3, head: .45 }], [.7, { nU: -1.3, nF: .1, lean: .55 }],
  [1, { nU: -.4, nF: .8, gd: 1.2, ...DBH, lean: .28, hip: 5, nT: .6, nS: -.5, fT: -.5, fS: -.2, head: .1 }]], { one: 1 });
// 切り抜け: 低く構えて飛び出し、刃を後ろへ流したまま駆け抜ける
defKF('cut', [[0, { w: -3.2, lean: .3, hip: 7, nT: .7, nS: -.8, fT: -.5, fS: -.45 }], [.3, { w: -3.4, lean: .5, hip: 8 }],
  [.45, { w: .45, ao: -.5, lean: .62, hip: 6, nT: 1.0, nS: -1.1, fT: -.95, fS: -.3, head: .45 }], [.7, { w: .55, lean: .55, hip: 6 }],
  [1, { w: .3, ao: -.3, lean: .25, hip: 4, nT: .6, nS: -.5, fT: -.5, fS: -.2, head: .1 }]]);
// 刀(通常): 剣道の打ち方。中段から両手で大きく振りかぶり(刀を頭の上へ、切っ先は後ろ)、腕を伸ばして打ち込みながら前足で強く踏み込む。打ったら中段に戻る
// 一の型: 面(真っ向から)→ 胴(振りかぶって斜めに) / 二の型: 突き → 面
const KT_CHU = { w: -2.75, nU: .7, nF: .95, lean: .08, hip: 3, chest: 0, wx: 0, nT: .45, nS: -.3, fT: -.45, fS: -.25, head: 0 };
const KT_UP = { w: .3, nU: 2.95, nF: .25, lean: -.05, chest: .1, hip: 1, head: .05, nT: .4, nS: -.25, fT: -.5, fS: -.3 }; // 振りかぶり
const KT_IN = { nT: .95, nS: -.45, fT: -.78, fS: 0, hip: 4, lean: .22, chest: -.06, head: 0 }; // 踏み込み
defKF('kt2a', [[0, KT_CHU], [.14, KT_UP], [.25, { w: -3.0, nU: 1.75, nF: 0, wx: 10, ...KT_IN }], [.36, { w: -3.1, wx: 9 }],
  [.46, { w: -1.0, nU: 2.7, nF: .3, wx: 4, lean: .05, chest: .1, hip: 2 }], [.6, { w: -3.45, nU: 1.3, nF: .1, wx: 12, ...KT_IN, hip: 6, lean: .26 }], [.74, { w: -3.6, wx: 11 }], [1, KT_CHU]], { abs: 1 });
// 刀の連撃(1打ずつ): 面(上から振り下ろす)→ 胴(横に払う)→ 突き → 切り抜け(cut)。打ったら中段に戻る
defKF('ktMen', [[0, KT_CHU], [.3, KT_UP], [.38, { ...KT_UP, nU: 3.05 }], [.5, { w: -3.0, nU: 1.75, nF: 0, wx: 12, ...KT_IN }], [.7, { w: -3.15, wx: 12, ...KT_IN }], [1, KT_CHU]]);
defKF('ktDo', [[0, KT_CHU], [.3, { w: -1.5, nU: 1.95, nF: .95, wx: -8, lean: -.02, chest: .14, hip: 2, nT: .4, nS: -.25, fT: -.5, fS: -.3 }], [.38, { w: -1.4, nU: 2.0, nF: 1.0, wx: -9, chest: .16 }],
  [.5, { w: -3.45, nU: 1.35, nF: .05, wx: 16, ...KT_IN, chest: -.14 }], [.7, { w: -3.8, nU: 1.05, nF: .1, wx: 16, ...KT_IN }], [1, KT_CHU]]);
defKF('ktTsuki', [[0, KT_CHU], [.3, { w: -2.95, nU: .4, nF: 1.45, wx: -10, lean: -.04, hip: 3, nT: .35, nS: -.25, fT: -.45, fS: -.3 }], [.38, { w: -2.95, nU: .35, nF: 1.5, wx: -12 }],
  [.5, { w: -3.05, nU: 1.5, nF: .02, wx: 24, ...KT_IN, lean: .32, hip: 6 }], [.7, { w: -3.05, nU: 1.45, nF: .05, wx: 22, ...KT_IN, lean: .3 }], [1, KT_CHU]]);
defKF('kt2b', [[0, KT_CHU], [.1, { w: -2.9, nU: .6, nF: 1.1, wx: -4 }], [.24, { w: -3.1, nU: 1.65, nF: 0, wx: 16, ...KT_IN }], [.42, { ...KT_UP, wx: 6 }],
  [.58, { w: -3.0, nU: 1.75, nF: 0, wx: 16, ...KT_IN }], [.74, { w: -3.1, wx: 15 }], [1, KT_CHU]], { abs: 1 });
defKF('kt3s', [[0, { w: .32, nU: .35, nF: 1.55, lean: .32, hip: 9, nT: .75, nS: -1.05, fT: -.65, fS: -.55, head: .3 }], [.15, { w: 3.9, ao: .1, lean: .3, hip: 6, ...LUNGE, head: .1 }],
  [.27, { w: 5.0, ao: .5, lean: -.02, chest: .12, hip: 3 }], [.39, { w: 2.4, ao: 0, lean: .42, chest: -.1, hip: 6, ...LUNGE }], [.5, { w: 2.1, lean: .4 }],
  [.64, { w: Math.PI, wx: 9, lean: .4, hip: 6 }], [1, { w: 3.63, ao: 0, lean: .08, hip: 3, chest: 0, wx: 0, nT: .45, nS: -.35, fT: -.4, fS: -.3 }]], { abs: 1 });
// 構え(居合): 低く沈み、刀は腰に。手は柄に添える
defKF('stance', [[0, { w: .32, nU: .35, nF: 1.55, fU: .15, fF: 1.3, lean: .32, hip: 9, nT: .75, nS: -1.05, fT: -.65, fS: -.55, head: .3 }], [1, {}]], { one: 1 });
defKF('stanceCt', [[0, { w: .32, nU: .35, nF: 1.55, fU: .15, fF: 1.3, lean: .32, hip: 9, nT: .75, nS: -1.05, fT: -.65, fS: -.55, head: .3 }],
  [.3, { w: -1.35, nU: 1.6, nF: .9, fU: 1.3, fF: 1.0, lean: .15, hip: 7 }], [1, { w: -1.4, nU: 1.55, nF: .9, fU: 1.25, fF: 1.0 }]], { one: 1 });
defKF('iai', [[0, { w: .32, nU: .35, nF: 1.55, fU: .15, fF: 1.3, lean: .32, hip: 9, nT: .75, nS: -1.05, fT: -.65, fS: -.55, head: .3 }],
  [.5, { w: -3.25, nU: 1.75, nF: -.05, fU: -1.1, fF: -.4, lean: .55, hip: 8, nT: 1.0, nS: -.7, fT: -.75, fS: 0, wx: 8, head: .35 }], [1, { w: -2.5, nU: 2.3, nF: -.1, fU: -.9, fF: -.3, lean: .35, hip: 5, wx: 4 }]], { one: 1 });
// 残心と納刀: 切り抜けた低い姿勢のまま止まり、ゆっくり立ち上がりながら刀を腰へ運び、静かに鞘へ納める(納めた瞬間に斬撃が入る)
defKF('zanshin', [[0, { w: .55, nU: -.85, nF: .2, fU: .6, fF: 1.0, lean: .5, chest: -.08, hip: 9, nT: 1.0, nS: -1.05, fT: -.85, fS: -.2, head: .3 }], [.3, { lean: .48, hip: 9.5 }],
  [.55, { w: .15, nU: 1.2, nF: .5, fU: .3, fF: 1.3, lean: .15, chest: 0, hip: 4, nT: .5, nS: -.4, fT: -.45, fS: -.25, head: .1 }],
  [.8, { w: .08, nU: .3, nF: 1.55, fU: .12, fF: 1.35, lean: .02, hip: 1.5, nT: .2, nS: -.1, fT: -.2, fS: -.08, head: 0 }], [1, { nU: .15, nF: .35, fU: .05, fF: .3, hip: 1, lean: 0, head: -.05 }]], { one: 1 });
// 残心の進み具合: d は切り抜けてからの秒数、f は納め終わる瞬間(最後の 0.25 秒でゆっくり刀を鞘へ滑らせる)
const zU = (d, f) => d < .35 ? .3 * d / .35 : d < f - .25 ? .3 + .25 * (d - .35) / (f - .6) : d < f ? .55 + .25 * (d - f + .25) / .25 : .8 + .2 * Math.min(1, (d - f) / .3);
// 受け流しからのカウンター: 低い構えから、下から上へ斬り上げて払う
defKF('kiriage', [[0, { w: .32, nU: .35, nF: 1.55, fU: .15, fF: 1.3, lean: .32, hip: 9, nT: .75, nS: -1.05, fT: -.65, fS: -.55, head: .3 }], [.2, { w: 1.3, nU: -.2, nF: .4, hip: 9, lean: .35 }],
  [.5, { w: 4.15, nU: 2.35, nF: -.05, fU: -1.0, fF: -.4, lean: .05, chest: .15, hip: 3, nT: .8, nS: -.45, fT: -.6, fS: -.05, wx: 8, head: .25 }], [.75, { w: 4.6, nU: 2.8, nF: -.1, lean: -.04, hip: 2 }], [1, { w: 4.1, nU: 2.2, nF: .2, lean: .05, hip: 3, wx: 4, head: .05 }]], { one: 1 });
defKF('sheathe', [[0, { w: .55, nU: .6, nF: 1.2, fU: -.4, fF: .3, lean: .25, hip: 6, nT: .6, nS: -.7, fT: -.5, fS: -.4, head: .2 }],
  [1, { w: .3, nU: .3, nF: 1.6, fU: .1, fF: 1.35, lean: -.04, hip: 1, nT: .15, nS: -.08, fT: -.15, fS: -.05, head: .05 }]], { one: 1 });
// 杖: 両手で振る3連撃(最後は突き)
defKF('staff1', [[0, { w: -1.4, ao: .3, lean: .05 }], [.5, { w: -3.7, ao: 0, lean: .32, hip: 5, nT: .7, nS: -.5, fT: -.5 }], [1, { w: -3.4, lean: .2 }]]);
defKF('staff2', [[0, { w: -3.8, lean: .3, hip: 5 }], [.5, { w: -2.05, ao: .2, lean: .04, chest: .15, hip: 2 }], [1, { w: -2.2, lean: .1, chest: 0 }]]);
defKF('staff3', [[0, { w: Math.PI, nU: 1.1, nF: .35, wx: -6, lean: 0, hip: 3 }], [.5, { w: Math.PI, nU: 1.55, nF: .02, wx: 11, lean: .36, hip: 6, ...LUNGE }], [1, { w: Math.PI, nU: 1.4, nF: .1, wx: 4, lean: .2 }]]);
// 魔法を放つ: 片手で杖を前に突き出し、もう片方の手は胸の前
defKF('cast', [[0, { w: -1.9, nU: .6, nF: .4, fU: .5, fF: 1.2, lean: .05 }], [.5, { w: -2.75, nU: 1.6, nF: -.08, fU: .3, fF: 1.5, lean: .2, hip: 4, nT: .6, nS: -.45 }], [1, { w: -2.45, nU: 1.4, nF: .05, lean: .12 }]], { one: 1 });
defKF('castF', [[0, { w: -1.55, nU: 2.8, nF: -.15, fU: 2.3, fF: .3, lean: -.08, head: .3 }], [.5, { w: -2.95, nU: 1.65, nF: -.05, fU: 1.4, fF: .1, lean: .28, hip: 5, ...LUNGE, wx: 5, head: .1 }], [1, { w: -2.8, nU: 1.5, nF: .05, lean: .18, wx: 3 }]], { one: 1 });
defKF('castUp', [[0, { w: -1.9, nU: 1.2, nF: .3, fU: .6, fF: 1.0, lean: .05 }], [1, { w: -1.52, nU: 2.85, nF: -.15, fU: 2.3, fF: .35, lean: -.1, chest: .12, hip: 2, head: .32, nT: .3, nS: -.15, fT: -.3, fS: -.1 }]], { one: 1 });
defKF('breath', [[0, { w: Math.PI, nU: 1.45, nF: -.1, fU: 1.15, fF: .25, lean: .22, hip: 4, nT: .6, nS: -.45, fT: -.5, fS: -.25 }], [1, {}]], { one: 1 });
// 弓: 弓手はまっすぐ前、引き手は顔の横まで引いて離す
defKF('shoot', [[0, { w: Math.PI, nU: 1.25, nF: .25, fU: 1.15, fF: -.6, hip: 3, lean: .05, nT: .5, nS: -.4, fT: -.45, fS: -.3 }],
  [.28, { nU: 1.57, nF: 0, fU: -1.35, fF: 2.95, hip: 10, nT: .8, nS: -1.05, fT: -.62, fS: -.65, chest: .14, lean: -.02, head: .06 }], // 膝を曲げて沈み、胸を開いて耳まで引く
  [.5, { fU: -1.4, fF: 2.95 }], [.6, { fU: -1.75, fF: 1.2, wx: -4, hip: 11, chest: .2 }], // 放った反動で引き手が後ろへ抜け、体が少し押し戻される
  [.82, { fU: -.9, fF: 1.0, wx: -1, hip: 6, chest: .06 }], [1, { nU: 1.4, nF: .1, fU: 1.0, fF: -.5, wx: 0, hip: 3, nT: .5, nS: -.4, fT: -.45, fS: -.3, chest: 0, lean: .04, head: 0 }]], { one: 1 });
defKF('shootUp', [[0, { w: -2.0, nU: 2.5, nF: 0, fU: 2.3, fF: -1.4, lean: -.2, chest: .15, hip: 4, head: .45, nT: .5, nS: -.5, fT: -.4, fS: -.3 }], [.4, { fF: -2.4, hip: 7 }], [.55, { fU: 1.6, fF: -.5, wx: -3 }], [1, { wx: 0 }]], { one: 1 });
defKF('backshot', [[0, { w: Math.PI, nU: 1.5, nF: 0, fU: -1.35, fF: 2.95, lean: .05, hip: 5, nT: .6, nS: -.6, fT: -.5, fS: -.3 }], // 低く構えたまま後ろへ滑りながら(ずさーっ)撃つ
  [.3, { lean: .14, hip: 11, nT: .95, nS: -1.25, fT: -1.0, fS: -.05, chest: .1, head: .05 }], [.5, { fU: -1.75, fF: 1.2, wx: -3 }], [.75, { fU: -.9, fF: 1.0, hip: 9, wx: 0 }],
  [1, { hip: 4, lean: .04, nT: .5, nS: -.4, fT: -.45, fS: -.3, chest: 0, head: 0 }]], { one: 1 });
defKF('beamC', [[0, { w: Math.PI, nU: 1.5, nF: 0, fU: 1.45, fF: -1.3, hip: 4 }], [.3, { fF: -2.4, hip: 12, nT: 1.25, nS: -2.0, fT: -.35, fS: -1.7, lean: .08 }],
  [.55, { fU: 1.0, fF: -.4, wx: -6, lean: -.05 }], [1, { wx: -3 }]], { one: 1 });
// レイピア: 半身で構え、腕を伸ばして深く踏み込む。空いた手は後ろに上げて釣り合いをとる
defKF('lunge', [[0, { w: Math.PI, nU: 1.05, nF: .45, fU: -1.7, fF: -1.1, wx: -4, lean: .06, hip: 3 }], [.5, { w: Math.PI, nU: 1.62, nF: 0, fU: -1.2, fF: -.3, wx: 9, lean: .3, hip: 7, nT: 1.05, nS: -.5, fT: -.85, fS: 0 }],
  [1, { w: Math.PI, nU: 1.35, nF: .2, fU: -1.5, fF: -.8, wx: 3, lean: .15, hip: 4, nT: .6, nS: -.4, fT: -.5, fS: -.2 }]], { one: 1 });
defKF('rpE', [[0, { w: Math.PI, nU: 1.05, nF: .45, fU: -1.7, fF: -1.1, lean: .06 }], [.3, { lean: -.22, hip: -5, nT: .55, nS: -1.25, fT: .2, fS: -1.0, wx: -3 }],
  [.5, { w: Math.PI, nU: 1.62, nF: 0, fU: -1.2, fF: -.3, wx: 9, lean: .32, hip: 7, nT: 1.05, nS: -.5, fT: -.85, fS: 0 }], [1, { nU: 1.35, nF: .2, wx: 3, lean: .15, hip: 4, nT: .6, nS: -.4, fT: -.5, fS: -.2 }]], { one: 1 });
// 槍: 前の手で穂先を導き、後ろの手で石突きを押し出す
defKF('spThrust', [[0, { w: Math.PI, nU: 1.15, nF: .25, fU: .55, fF: 1.1, wx: -4, lean: .06, hip: 4 }], // 後ろ足に体重を乗せて腰をひねり、槍を引き込む → 後ろ足で蹴って腰から前へ、前の膝を深く曲げて全身で突き出す
  [.3, { nU: .75, nF: .7, fU: .25, fF: 1.3, wx: -16, lean: -.12, chest: .24, hip: 6, nT: .3, nS: -.2, fT: -.3, fS: -.75 }],
  [.5, { nU: 1.55, nF: 0, fU: 1.15, fF: .45, wx: 22, lean: .48, chest: -.22, hip: 10, nT: 1.15, nS: -.95, fT: -.95, fS: 0, head: -.05 }], [.7, { wx: 20, lean: .45 }],
  [1, { nU: 1.3, nF: .15, fU: .7, fF: .95, wx: 4, lean: .15, chest: 0, hip: 4, nT: .55, nS: -.4, fT: -.5, fS: -.2, head: 0 }]], { one: 1 });
// 槍投げ: 肩の上に担いで反り、前の手で狙って、全身で投げる
defKF('throw', [[0, { w: -2.95, nU: -2.35, nF: .75, fU: 1.45, fF: -.1, lean: -.18, chest: .15, hip: 2, nT: .55, nS: -.3, fT: -.55, fS: -.15, head: .1 }],
  [.5, { w: -3.0, nU: 1.25, nF: .15, fU: -.6, fF: .3, lean: .38, chest: -.15, hip: 5, ...LUNGE, head: 0 }], [1, { nU: .6, nF: .4, fU: -.3, fF: .4, lean: .2, hip: 4 }]], { one: 1 });

// 足先の通り道: [時刻(0〜1), 前への位置, 地面からの高さ]。着地 → 体の真下 → 蹴り出し → かかとを高く上げて(後ろが高い) → ももを前へ → 前に伸ばして着地
const FOOT_RUN = [[0, 13, 0], [.16, 0, 0], [.34, -15, 0], [.44, -19, 8], [.58, -11, 18], [.74, 3, 14], [.88, 14, 7], [1, 13, 0]];
const FOOT_WALK = [[0, 13, 0], [.3, 0, 0], [.6, -14, 0], [.72, -15, 4], [.86, -1, 8], [1, 13, 0]];
function footAt(L, u) { // なめらかにつなぐ(カトマル-ロム曲線)
  let i = 0; while (i < L.length - 2 && u > L[i + 1][0]) i++;
  const n = L.length - 1, P = j => L[((j % n) + n) % n], a = P(i - 1), b = L[i], c = L[i + 1], d = P(i + 2 === n ? 1 : i + 2), f = (u - b[0]) / (c[0] - b[0]);
  const cr = (k) => .5 * ((2 * b[k]) + (-a[k] + c[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * f * f * f);
  return [cr(1), Math.max(0, cr(2))];
}
// 足先(前への位置 f, 地面からの高さ z)から、もも・すねの角度を出す(ひざは前に曲がる)
function legIK([f, z], dg) {
  const L1 = LEN.thigh, L2 = LEN.shin, dx = f, dy = dg - z, D = Math.min(L1 + L2 - .01, Math.hypot(dx, dy));
  const al = Math.atan2(dx, dy), be = Math.acos(cl((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), ga = Math.acos(cl((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
  return [al + be, -(Math.PI - ga)];
}
// ---- 奥義の動き(hunt.js の UPLAN と同じ時刻に合わせる) ----
// 溜め(〜0.8秒)は武器ごとの力をためる構え、そのあとは連撃の時刻ごとに技の動きを1回ずつ振る
const ULT_HITS = {
  gs: [[1.0, 'gsChop'], [1.3, 'gsUp'], [2.05, 'gsChop']], // 1、2と斬って、跳んで回転してから叩き割る
  db: [[.95, 'dbA'], [1.07, 'dbB'], [1.19, 'dbA'], [1.31, 'dbB'], [1.43, 'dbA'], [1.55, 'dbB'], [1.67, 'dbA'], [2.0, 'dbC']],
  ax: [[1.05, 'axSlam'], [1.33, 'axUp'], [1.61, 'axSlam'], [1.89, 'axUp'], [2.35, 'axSlam']], // 大振り4回、最後だけ高く跳んで渾身の一撃
  mg: [[1.0, 'cast'], [1.2, 'cast'], [1.4, 'cast'], [2.15, 'castF']],
  bw: [[.9, 'shoot'], [1.0, 'shoot'], [1.1, 'shoot'], [1.2, 'shoot'], [1.3, 'shoot'], [1.4, 'shoot'], [1.5, 'shoot'], [1.75, 'shoot'], [1.85, 'shoot'], [1.95, 'shoot'], [2.42, 'shootUp']], // 回りながら連射 → 飛び越えながら3連射 → 振り向いて真上へ放ち矢の雨
  rp: [[.95, 'lunge'], [1.04, 'lunge'], [1.13, 'lunge'], [1.22, 'lunge'], [1.31, 'lunge'], [1.4, 'lunge'], [1.49, 'lunge'], [2.0, 'lunge']],
};
const ULT_CH = { gs: ['gsCharge', 0], ax: ['axCharge', 0], kt: ['stance', 0], mg: ['castUp', 1], bw: ['shoot', .28], db: ['dbCut', 0], rp: ['lunge', 0], sp: ['cut', 0] };
const SPW = -1.75, SPU = 3.05, SPLIFT = 40; // 槍の奥義の逆さまの姿勢(槍の角度・腕・持ち上げ)
function ultPose(p, A, wt, h) {
  const t = A.t, tr = Math.sin(t * 60) * .015;
  if (wt === 'sp') { // 跳び上がって、上から敵に突き刺さる
    // 3回跳ぶ(hunt.js の spJump と同じ時刻): 跳ぶ前はしゃがむ、空中は槍を構える、落ちるときは突き下ろす、着地は突き刺した姿勢
    const S = [.55, 1.25, 1.95]; let i = -1; for (let j = 2; j >= 0; j--) if (t >= S[j]) { i = j; break; }
    const u = i < 0 ? t : t - S[i], nextIn = i < 2 ? S[i + 1] - t : 9;
    // 持ち主の希望: 跳ぶときは跳び上がる動き、てっぺんで逆さまになり、槍を真下に向けて落ち、着地は地面に刺した槍を持って足が上(逆立ち)
    const sm = v => v * v * (3 - 2 * v), DOWN = { w: SPW, nU: SPU, nF: .05, fU: SPU - .1, fF: .1, nT: .05, nS: -.15, fT: -.15, fS: -.1, hip: 0, lean: 0, head: .1, chest: 0, pelvis: 0, wx: 0 };
    if (i < 0 || u >= .5 && nextIn < .11) { Object.assign(p, sampleKF('cut', Math.min(.3, i < 0 ? t : .3))); p.hip = 4 + 8 * Math.min(1, (i < 0 ? t : .11 - nextIn + .3) / .5); p.w = -1.75; if (i >= 0) p.rot = Math.PI * sm(nextIn / .11); return; } // しゃがんで次の跳び(逆さまから起き上がる)
    if (u < .18) { const e = u / .18; Object.assign(p, { w: -1.75, nU: 2.9, nF: .1, fU: 2.8, fF: .2, nT: -.25 + .2 * e, nS: -.1 - .3 * e, fT: -.55 + .1 * e, fS: -.2 - .4 * e, hip: -6, lean: -.12, head: -.35, chest: 0, pelvis: 0, wx: 0 }); return; } // 地面をけって跳び上がる(体を伸ばし、槍を頭の上に)
    if (u < .38) { const e = sm((u - .18) / .2); Object.assign(p, { w: -1.75, nU: 2.9 + (SPU - 2.9) * e, nF: .1, fU: 2.8 + (SPU - 2.9) * e, fF: .2, nT: 1.3 * (1 - e) + .05 * e, nS: -1.9 * (1 - e) - .15 * e, fT: 1.0 * (1 - e) - .15 * e, fS: -1.7 * (1 - e) - .1 * e, hip: 0, lean: 0, head: 0, chest: 0, pelvis: 0, wx: 0 }); p.rot = Math.PI * e; return; } // てっぺんで体を丸めて逆さまに
    if (u < .5) { Object.assign(p, DOWN); p.rot = Math.PI; return; } // 逆さまで槍を真下に向けて落ちる
    { const fin = i === 2 && u > .72 ? sm(Math.min(1, (u - .72) / .16)) : 0; Object.assign(p, DOWN, { nT: .35, nS: -.6, fT: -.5, fS: -.5, head: .25 + .05 * Math.sin(t * 30) }); p.rot = Math.PI * (1 - fin); p.by = -SPLIFT * (1 - fin); return; } // 地面に刺した槍を持って逆立ち(足が上)。最後は起き上がる
  }
  if (t < .8) { const c = ULT_CH[wt] || ULT_CH.gs; Object.assign(p, sampleKF(c[0], c[1] * Math.min(1, t / .4))); p.nU += tr; p.hip += 1; return; }
  if (wt === 'kt') { // 居合で駆け抜け、刀を収めると斬撃が入る
    if (t < .95) { Object.assign(p, sampleKF('iai', .3 + .7 * (t - .8) / .15)); return; }
    Object.assign(p, sampleKF('zanshin', zU(t - .95, 1.1))); if (t - .95 >= 1.1) p.w = null; return;
  }
  if (wt === 'gs' && t >= 1.5 && t < 2.05) { // 大剣のとどめ: 跳んで縦に一回転し、真上から叩き割る
    const u = (t - 1.5) / .55; Object.assign(p, sampleKF('gsChop', .3)); p.rot = -u * TAU; p.nT = 1.2; p.nS = -1.9; p.fT = .9; p.fS = -1.8; p.hip = 2; p.lean = .1; return;
  }
  ultSeq(p, t, wt);
  if (wt === 'bw' && t >= 1.6 && t < 2.1) { const u = (t - 1.6) / .5; p.rot = -u * TAU; p.nT = 1.1; p.nS = -1.7; p.fT = .7; p.fS = -1.5; } // 敵を飛び越えながら宙返りして撃つ
  if (wt === 'bw' && t >= 1.55 && t < 1.65) { p.hip += 8; p.nS -= .5; p.fS -= .5; } // 跳ぶ前に沈む
}
function ultSeq(p, t, wt) {
  const L = ULT_HITS[wt] || ULT_HITS.gs; let prev = .8;
  for (let i = 0; i < L.length; i++) {
    const [hT, an] = L[i], nx = L[i + 1] ? L[i + 1][0] : hT + 1, bef = Math.min(.25, (hT - prev) * .6), aft = Math.min(.3, (nx - hT) * .4);
    if (t < hT + aft || i === L.length - 1) {
      if (t < hT - bef) { if (i) Object.assign(p, sampleKF(L[i - 1][1], 1)); else { const c = ULT_CH[wt]; Object.assign(p, sampleKF(c[0], c[1])); } return; }
      Object.assign(p, sampleKF(an, t < hT ? .5 * (t - hT + bef) / bef : .5 + .5 * Math.min(1, (t - hT) / (i === L.length - 1 ? .35 : aft)))); return;
    }
    prev = hT;
  }
}
// 刃の向きを裏返す技(持ち主の指摘: 刀のカウンターの斬り上げ・三連の斬り上げ・斧の叩きつけは刃が逆だった)
function bladeFlip(A, k) {
  if (!A) return false;
  if (k === 'ktCs') return true;
  if (k === 'kt3s') return A.t > .15 && A.t < .46;
  if (k === 'ax1' || k === 'axR') return true;
  return false;
}
// 行動から関節の角度を決める(武器の種類ごとの動きは anim で分ける)
function hunterPose(h, look) {
  const A = h.act, k = A && A.k, t = performance.now();
  const p = { rot: 0, hip: 0, lean: 0, head: 0, nT: 0, nS: -.08, fT: .05, fS: -.08, nU: .12, nF: .35, fU: .02, fF: .3, w: null, spin: 0, wx: 0 };
  if (!A) {
    if (h.moving) { // 歩き・走り: 足先の通り道(走りは自転車のサドルのような形)をなぞり、ももとすねの角度は逆算する
      const run = !!h.run, c = (h.walk || 0) * (run ? 6.3 : 6.8), ph = (c / TAU % 1 + 1) % 1;
      p.hip = run ? 1.3 + 1.4 * Math.cos(2 * TAU * (ph - .16)) : .8 * Math.abs(Math.sin(c)) - .3; // 着地の直後に沈み、蹴り出したあと浮く
      const dg = -HIP - p.hip; // 腰から地面まで
      const L = run ? FOOT_RUN : FOOT_WALK;
      [p.nT, p.nS] = legIK(footAt(L, ph), dg); [p.fT, p.fS] = legIK(footAt(L, (ph + .5) % 1), dg);
      const sw = Math.cos(TAU * (ph + .05)); // 手前の足が前にあるほど +1
      if (run) { p.nU = -1.15 * sw + .1; p.fU = 1.15 * sw + .1; p.nF = 1.6 - .2 * sw; p.fF = 1.6 + .2 * sw; p.lean = .5 + .02 * Math.sin(2 * TAU * ph); p.bodyX = 5; p.head = -.25; p.run = 1; p.pelvis = .12 * sw; p.chest = .06 - .05 * sw; /* 前かがみで走る(頭は前を見る) */ }
      else { p.nU = -.4 * sw + .08; p.fU = .4 * sw + .08; p.nF = p.fF = .35; p.lean = .07; p.pelvis = .08 * sw; p.chest = -.03 * sw; }
    } else { p.hip = Math.sin(t / 400) * .8; p.nU += Math.sin(t / 400) * .03; }
    return p;
  }
  const an = A.anim || (ACTS[k] && ACTS[k].anim) || k;
  const hold = w => { p.w = w; p.nU = p.fU = armTo(w); p.nF = p.fF = -.25; };
  const stance = () => { p.nT = .5; p.fT = -.45; p.nS = -.3; p.fS = -.25; p.hip = 3; };
  if (h.spOut && an !== 'throw' && an !== 'throwC') { if (an === 'cut') { Object.assign(p, sampleKF('cut', .5)); p.w = null; } return p; } // 槍を投げている間は素手
  // キーフレームで動く技: 進み具合 u(0〜1、当たる瞬間が 0.5)を出して、ポーズを補間する
  if (KFS[an]) {
    let u;
    if (A.cut) { const c = A.cut; u = A.t < c.t0 ? .3 * A.t / c.t0 : A.t < c.t1 ? .3 + .4 * (A.t - c.t0) / (c.t1 - c.t0) : .7 + .3 * Math.min(1, (A.t - c.t1) / Math.max(.05, A.dur - c.t1)); }
    else if (A.seq) u = A.moving === false ? .85 : .5;
    else if (A.hits && KFS[an].abs) u = A.t / A.dur;
    else { // 溜めて(振りかぶりで少し止まり)から一気に振る: 当たる瞬間までの7割で振りかぶり、残り3割で振り抜く
      const hi = A.hits ? A.hits[0] : A.hit, x = hi ? Math.min(1, A.t / hi) : 0, f = x < .7 ? .6 * (1 - Math.pow(1 - x / .7, 2)) : .6 + .4 * Math.pow((x - .7) / .3, 2);
      u = hi == null ? Math.min(1, A.t / A.dur) : A.t < hi ? .5 * f : .5 + .5 * Math.min(1, (A.t - hi) / Math.max(.05, A.dur - hi)); }
    if (k === 'ktU' && A.pose != null && A.t >= A.pose) { Object.assign(p, sampleKF('zanshin', zU(A.t - A.pose, 1.3))); if (A.t - A.pose >= 1.3) p.w = null; return p; } // 納めたら刀は背に戻る
    if (k === 'rpE') u = A.t < .3 ? .3 * A.t / .3 : A.t < .48 ? .3 + .2 * (A.t - .3) / .18 : .5 + .5 * Math.min(1, (A.t - .48) / .22);
    Object.assign(p, sampleKF(an, u));
    if (k === 'rpE' && A.t < .3) { const r = A.t / .3; p.rot = r * TAU; p.nT = p.fT = 1.3; p.nS = p.fS = -1.9; p.hip = 6; p.fU = 2.4; p.fF = .4; } // 後ろへバク転
    if (A.crouch) { const c = A.crouch; p.hip *= c; p.nS = Math.max(-2.2, p.nS * (.6 + .4 * c)); p.fS = Math.max(-2.2, p.fS * (.6 + .4 * c)); p.nT *= .8 + .2 * c; } // 弓: 弱・中・強の順に深く腰を落とす
    if (k === 'spT' && A.t >= A.hit) p.w = null; // 投げたあとは素手
    return p;
  }
  if (an === 'gsCharge' || an === 'axCharge') { // 溜め: 担いで力をためる(斧は歩ける)。段階が上がるほど震える
    Object.assign(p, sampleKF(an, 0)); const lv = A.lv || 0, j = lv ? Math.sin(t / 25) * .02 * lv : 0; p.w += j; p.nU += j;
    if (an === 'gsCharge') { const r0 = Math.min(1, A.t / 1.65), r = r0 * r0 * (3 - 2 * r0), w = -2.75 + 1.5 * r; p.w = w + j; p.nU = p.fU = armTo(w) + j; p.nF = -.35; p.fF = -.2; } // 大剣の溜め: 前に構えた剣をだんだん頭の上へ上げていく
    { // 段階が上がるたびに、後ろへ「ぐっ」と引き込む(少し行きすぎて戻る)。斧は5段階なので1段の量を小さく
      const ax = an === 'axCharge', ts = A.t - lv * (ax ? .5 : .55), e = lv ? Math.min(1, ts / .14) : 0, Lf = Math.max(0, lv - 1) + (lv ? e * e * (3 - 2 * e) + .35 * Math.sin(Math.PI * Math.min(1, ts / .3)) * (ts < .3 ? 1 : 0) : 0);
      const K = ax ? .65 : 1; p.w += .22 * Lf * K; p.nU -= .12 * Lf * K; p.lean -= .07 * Lf * K; p.chest += .05 * Lf * K; p.wx -= 2.2 * Lf * K; p.hip += 1.3 * Lf * K; if (!(ax && A.mv)) { p.nT += .06 * Lf * K; p.fT -= .1 * Lf * K; p.fS -= .08 * Lf * K; } p.head -= .03 * Lf * K;
    }
    if (an === 'axCharge' && A.mv) { const c = (h.walk || 0) * 8, s = Math.sin(c), co = Math.cos(c); p.nT = .45 * s + .1; p.fT = -.45 * s + .05; p.nS = -.15 - .6 * Math.max(0, co); p.fS = -.15 - .6 * Math.max(0, -co); p.hip = 2 + .8 * Math.abs(s); }
    return p;
  }
  // ガード: 奥の手を武器の上に(キーフレームは角度しか持てないので brace はここで入れる)
  if (an === 'guard') { const gAx = (look && look.w || '').startsWith('ax'); Object.assign(p, sampleKF(gAx ? 'guardAx' : 'guardGs', 0)); p.brace = gAx ? 30 : 30; p.braceO = 0; p.hideFar = gAx; p.wFlip = gAx; if (A.brace > 0) { const b = Math.min(1, A.brace / .25), j = Math.sin(t / 18) * .03 * b; p.hip += 5 * b; p.lean += .18 * b; p.nT += .2 * b; p.nS -= .35 * b; p.fT -= .35 * b; p.fS = p.fS * (1 - b); p.wx -= 3 * b; p.w += j; p.head -= .1 * b; } return p; } // 受け止めたら腰を落として踏ん張る
  if (an === 'stance') { Object.assign(p, sampleKF('stance', 0)); p.hip += Math.sin(t / 300) * .4; return p; }
  if (an === 'castUp') { Object.assign(p, sampleKF('castUp', Math.min(1, A.t / .3))); return p; }
  if (an === 'breath') { Object.assign(p, sampleKF('breath', 0)); p.wx = Math.sin(t / 30) * 1.2; return p; }
  if (an === 'draw') { Object.assign(p, sampleKF('shoot', .28)); const d = Math.min(1, A.t / .5); p.fU = -.6 - .75 * d; p.fF = 1.6 + 1.35 * d; p.hip = 6 + 4 * d + (A.lv || 0) * 1.2; p.nS = -.6 - .5 * d; p.fS = -.4 - .3 * d; p.chest = .08 + .08 * d; return p; } // 弓を引き絞る: 溜めるほど深く沈む
  if (an === 'beamC') { Object.assign(p, sampleKF('beamC', A.t < (A.beamAt || 1) ? .3 * A.t / (A.beamAt || 1) : .5 + .5 * Math.min(1, (A.t - (A.beamAt || 1)) / .6))); return p; }
  if (an === 'rapid') { Object.assign(p, sampleKF('spThrust', .5)); const s = Math.sin(A.t * 62); p.wx = 4 + 9 * s; p.lean = .28 + .04 * s; p.w = Math.PI + Math.sin(A.t * 23) * .08; return p; }
  if (an === 'throwC') { Object.assign(p, sampleKF('throw', 0)); p.wx = -(A.lv || 0) * 1.5; return p; }
  if (k === 'ult') { ultPose(p, A, (look && look.w || 'gs').slice(0, 2), h); return p; }
  if (an === 'charge') { hold(-1.75); stance(); p.hip = 5; p.nS = -.6; p.fS = -.5; p.lean = -.1; return p; }
  if (an === 'blink') { p.rot = 0; return p; }
  if (k === 'roll') { const r = A.t / A.dur; p.rot = (A.back ? 1 : -1) * r * TAU; p.nT = p.fT = 1.7; p.nS = p.fS = -2.3; p.nU = p.fU = 1.3; p.nF = p.fF = 1.4; p.hip = 10; return p; }
  if (k === 'flinch') { // のけぞり: 上体と頭が後ろへ跳ね、腕で顔をかばって一歩下がる
    const e = Math.sin(Math.PI * Math.min(1, A.t / A.dur)), q = Math.min(1, A.t / .08);
    Object.assign(p, { lean: -.35 * e * q, chest: .25 * e, head: .35 * e, hip: 3 * e, nU: 1.9 * e + .1, nF: 1.6 * e, fU: 1.6 * e, fF: 1.5 * e, nT: .35 - .1 * e, nS: -.3, fT: -.55 * e - .2, fS: -.4 * e - .1, wx: -4 * e }); return p;
  }
  if (k === 'down') { // 吹き飛ばされ → 背中から倒れて少し寝る → 手をついて起き上がる
    const t2 = A.t;
    if (t2 < .5) { const u = Math.min(1, t2 / .4); p.rot = 1.5 * Math.min(1, u * 1.2); p.hip = 27 * u * u; p.bx = 18 * u; p.by = 30 * u * u; p.nT = .9 * (1 - u) + .3; p.nS = -1.2 * (1 - u) - .2; p.fT = .5; p.fS = -.6; p.nU = 2.4; p.nF = .5; p.fU = 2.1; p.fF = .6; p.head = .3; return p; }
    if (t2 < .8) { p.rot = 1.5; p.hip = 27; p.bx = 18; p.by = 30; p.nT = .35; p.nS = -.3; p.fT = .15; p.fS = -.2; p.nU = 1.0; p.nF = .3; p.fU = .8; p.fF = .4; p.head = .15 + .05 * Math.sin(t2 * 20); return p; }
    const u = Math.min(1, (t2 - .8) / .4), e = u * u * (3 - 2 * u); p.rot = 1.5 * (1 - e); p.hip = 27 * (1 - e) + 8 * Math.sin(Math.PI * e); p.bx = 18 * (1 - e); p.by = 30 * (1 - e); p.nT = 1.3 * (1 - e) + .4 * e; p.nS = -2.0 * (1 - e) - .35 * e; p.fT = .4 * (1 - e) - .4 * e; p.fS = -1.6 * (1 - e) - .3 * e; p.nU = -.6 * (1 - e) + .1 * e; p.nF = .2; p.fU = -.5 * (1 - e); p.lean = .4 * Math.sin(Math.PI * e); return p;
  }
  if (k === 'tired') { const b = Math.sin(t / 170); Object.assign(p, { lean: .6 + .04 * b, hip: 7 + 1.2 * b, nT: .55, nS: -.7, fT: -.15, fS: -.6, nU: .75, nF: -.4, fU: .6, fF: -.3, head: .35 + .05 * b, chest: -.05 * b }); return p; } // 膝に手をついて肩で息をする
  if (k === 'revive') { const b = Math.sin(t / 140); Object.assign(p, { hip: 14, nT: 1.25, nS: -2, fT: .2, fS: -1.2, lean: .45, nU: 1.3 + .15 * b, nF: .5, fU: 1.1 - .15 * b, fF: .6, head: .35 }); return p; } // しゃがんで仲間を起こす
  if (k === 'dead') { p.rot = 1.5; p.hip = 27; p.bx = 18; p.by = 30; p.nU = -1; p.fU = -.7; return p; } // 地面にぴったり寝る
  if (k === 'tele') { const b = Math.sin(t / 160) * .05; Object.assign(p, { nU: 2.9 + b, nF: .25, fU: 2.6 - b, fF: .35, head: -.35, hip: 3 }); return p; } // クリスタルを掲げて詠唱
  if (k === 'drink') { const g = A.t > .2 ? Math.max(0, Math.sin((A.t - .2) / .42 * Math.PI * 2)) : 0; p.nU = 2.3 + g * .12; p.nF = 1.4; p.head = -.25 - g * .14; return p; } // ごくっと飲むたびに頭と腕が少し上がる
  if (k === 'whet') { p.hip = 12; p.nT = p.fT = 1.3; p.nS = p.fS = -2; p.w = Math.PI; p.nU = .9; p.nF = .6; p.fU = .7; p.fF = .9; p.lean = .25; return p; }
  if (k === 'ears') { p.nU = 2.7; p.nF = 1.9; p.fU = 2.5; p.fF = 1.9; p.head = .15; return p; }
  if (k === 'win') { hold(-1.57); p.nF = p.fF = -.1; return p; }
  return p;
}

// 防具の部品の位置合わせ(tools/fit_calc.py が作る js/fit.js)。基準の点が段階0の絵と同じ所に来るよう、動かして大きさをそろえる
// H は描く高さ、y0 は絵の上の端の位置。点は「高さ=1、横の中心=0」の割合
function fitT(key, H, y0) { const f = FIT[key]; if (!f) return null; const [ax, ay, rx, ry, sc] = f;
  ctx.translate(rx * H, y0 + ry * H); ctx.scale(sc, sc); ctx.translate(-ax * H, -(y0 + ay * H)); return f; }
const fitPt = (key, H, y0, x, y) => { const f = FIT[key]; if (!f) return [x, y]; const [ax, ay, rx, ry, sc] = f; return [rx * H + (x - ax * H) * sc, y0 + ry * H + (y - (y0 + ay * H)) * sc]; };
// ---- 仮の絵の各パーツ(関節の位置が原点、下向きに伸びる) ----
function segPart(part, aid, len, wid, col) {
  const im = img('assets/armor/' + aid + '/' + part + '.png');
  if (im) { const up = part === 'upper', H = len * (up ? 1.45 : 1.3), W = im.width * H / im.height, y0 = -len * (up ? .3 : .12); ctx.save(); fitT(aid + '/' + part, H, y0); ctx.drawImage(im, -W / 2, y0, W, H); ctx.restore(); return true; } // 上腕は肩の付け根を覆うよう少し上から
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-wid / 2, -2, wid, len + 4, wid / 2); ctx.fill(); ctx.stroke();
  return false;
}
const darkCache = new Map();
function darkLook(l) { let d = darkCache.get(l); if (!d) { d = { ...l }; for (const k of ['main', 'sub', 'boot', 'trim']) if (l[k]) d[k] = shade(l[k], .78); darkCache.set(l, d); } return d; }
function drawLimb(near, upper, fore, a, isArm, look, aid) {
  const dark = near ? 1 : .78;
  ctx.save(); if (!near) look = darkLook(look); // 奥の手足は少し暗く(filter は重いので色で)
  ctx.rotate(upper);
  const u = segPart(isArm ? 'upper' : 'thigh', aid, isArm ? LEN.upper : LEN.thigh, isArm ? 7 : 9.5, isArm ? look.main : look.sub);
  if (!u && look.style === 'heavy' && isArm) { ctx.fillStyle = look.main; ell(0, 1, 7, 6); ctx.stroke(); }
  if (!u && look.style === 'ornate' && !isArm) { ctx.fillStyle = look.trim; ctx.fillRect(-4.5, 6, 9, 2); }
  ctx.translate(0, isArm ? LEN.upper : LEN.thigh); ctx.rotate(fore);
  const f = segPart(isArm ? 'fore' : 'shin', aid, isArm ? LEN.fore : LEN.shin, isArm ? 6.5 : 8.5, look.main);
  if (f) { /* 画像に手や靴まで描いてある */ }
  else if (isArm) {
    if (look.style === 'heavy') { ctx.fillStyle = look.sub; ctx.beginPath(); ctx.roundRect(-7, 4, 14, 12, 3); ctx.fill(); ctx.stroke(); }
    if (look.style === 'stone' || look.style === 'ornate') { ctx.fillStyle = look.trim; ctx.fillRect(-3.5, 8, 7, 2); }
    ctx.fillStyle = '#f2d6b8'; ell(0, LEN.fore + 2, 3.6, 3.6);
  } else {
    ctx.fillStyle = look.boot; ctx.beginPath(); ctx.roundRect(-8, LEN.shin - 3, 13, 8, 3); ctx.fill(); ctx.stroke();
    if (look.style === 'stone' || look.style === 'ornate') { ctx.fillStyle = look.trim; ctx.fillRect(-4, 4, 8, 2); }
  }
  ctx.restore();
}
// 体防具の画像があれば、腕は鎧の穴(袖ぐり)の位置から生やす。穴は画像の横 74%・縦 27% あたり
function shoulderOf(aid) {
  const im = img('assets/armor/' + aid + '/torso.png');
  if (!im) return { nx: -2, ny: SHOULDER + 2, fx: 4, fy: SHOULDER + 2 };
  const W = im.width * 34 / im.height, [x, y] = fitPt(aid + '/torso', 34, SHOULDER - 4, -W / 2 + W * .74, SHOULDER - 4 + 34 * .27);
  return { nx: x, ny: y, fx: x + 2.5, fy: y - 1 };
}
// 胴は「後ろ側(背中と襟の奥)」と「前側(胸と襟の手前)」の2枚があれば、首をはさんで描く(首が襟の中に入る)
function drawTorsoPart(aid, part) { const im = img('assets/armor/' + aid + '/' + part + '.png'); if (!im) return false; const H = 34, W = im.width * H / im.height; ctx.drawImage(im, -W / 2, SHOULDER - 4, W, H); return true; }
const hasSplit = aid => hasImg('assets/armor/' + aid + '/torso_back.png') && !!img('assets/armor/' + aid + '/torso_back.png') && !!img('assets/armor/' + aid + '/torso_front.png');
function drawTorso(look, aid) {
  const im = img('assets/armor/' + aid + '/torso.png');
  if (im) { const H = 34, W = im.width * H / im.height; ctx.save(); fitT(aid + '/torso', H, SHOULDER - 4); ctx.drawImage(im, -W / 2, SHOULDER - 4, W, H); ctx.restore(); return; }
  ctx.fillStyle = look.main; ctx.beginPath(); ctx.roundRect(-10, SHOULDER - 2, 20, HIP - SHOULDER + 2, 7); ctx.fill(); ctx.stroke();
  if (look.style === 'stone') { ctx.fillStyle = '#a09888'; ctx.beginPath(); ctx.moveTo(-7, -54); ctx.lineTo(4, -55); ctx.lineTo(6, -45); ctx.lineTo(-6, -43); ctx.closePath(); ctx.fill(); ctx.strokeStyle = look.trim; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-8, -40); ctx.lineTo(0, -37); ctx.lineTo(8, -41); ctx.stroke(); ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2; }
  if (look.style === 'heavy') { ctx.fillStyle = look.sub; ell(2, SHOULDER + 2, 10, 7); ctx.stroke(); ctx.fillStyle = look.trim; ctx.fillRect(-3, -48, 6, 3); }
  if (look.style === 'ornate') { ctx.strokeStyle = look.trim; ctx.lineWidth = 2; ctx.strokeRect(-7, -54, 14, 16); ctx.fillStyle = '#5aff8a'; ell(0, -47, 3, 3); ctx.strokeStyle = '#2a1c10'; }
}
function drawWaist(look, aid) {
  const im = img('assets/armor/' + aid + '/waist.png');
  if (im) { const H = 16, W = im.width * H / im.height; ctx.save(); fitT(aid + '/waist', H, HIP - 6); ctx.drawImage(im, -W / 2, HIP - 6, W, H); ctx.restore(); return; }
  ctx.fillStyle = look.trim; ctx.fillRect(-10.5, HIP - 6, 21, 4.5); ctx.strokeRect(-10.5, HIP - 6, 21, 4.5);
  ctx.fillStyle = look.main;
  if (look.style === 'leather') { ctx.beginPath(); ctx.moveTo(-10, HIP - 2); ctx.lineTo(10, HIP - 2); ctx.lineTo(8, HIP + 7); ctx.lineTo(-9, HIP + 7); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else { for (const x of [-9, -1, 7]) { ctx.beginPath(); ctx.roundRect(x - 1, HIP - 2, 8, look.style === 'heavy' ? 12 : 10, 2); ctx.fill(); ctx.stroke(); } }
  if (look.style === 'ornate') { ctx.fillStyle = '#5aff8a'; ell(0, HIP - 4, 2.2, 2.2); }
}
function drawCape(look, aid, sway, run, im0) {
  const im = im0 || img('assets/armor/' + aid + '/cape.png');
  if (im) { const H = 34, W = im.width * H / im.height, tf = FIT[aid + '/torso']; if (tf) { ctx.save(); ctx.translate(0, SHOULDER); ctx.scale(tf[4], tf[4]); ctx.translate(0, -SHOULDER); const r = drawCape(look, '_' + aid, sway, run, im); ctx.restore(); return r; } // 胴を小さくした防具はマントも同じだけ小さく
    if (run) { ctx.save(); ctx.translate(1, SHOULDER + 1); ctx.rotate(-.55 - .06 * Math.sin(performance.now() / 70)); ctx.scale(1.08, .92); ctx.drawImage(im, -1, -1, W, H); ctx.restore(); return; } ctx.drawImage(im, 0, SHOULDER, W, H); return; }
  ctx.fillStyle = look.cape; ctx.beginPath(); ctx.moveTo(3, SHOULDER + 1); ctx.quadraticCurveTo(20 + sway, -40, 15 + sway, HIP + 8); ctx.lineTo(4, HIP + 6); ctx.closePath(); ctx.fill();
}
// 頭まわりの画像(顔・髪・後ろ髪)はどれも同じ大きさのキャンバス(560px角を半分に縮小)で、位置がそろえてある。
// 首の付け根が (275, 404) の位置。HK は画像1pxあたりの大きさ
const HK = .045, HS = 560 * HK;
const headRect = im => ctx.drawImage(im, -275 * HK, 4 - 404 * HK, HS, HS);
// 髪は頭のてっぺん付近を中心に少し大きく、ほんの少し前へ(地肌が見えないように)
const HAIR_S = 1.03, HAIR_DX = -.15, HPX = (178 - 275) * HK, HPY = 4 + (195 - 404) * HK; // 額の前を中心に広げる(顔の形に合わせた切り抜きはそのまま、後ろだけ広がる)
const HAIR_FWD = { short: -.6, bob: -.6 }; // 髪型ごとに前へずらす量(持ち主の希望: ショートとボブをほんの少し前へ)
let hairStyle = '';
const hairRect = im => { ctx.save(); ctx.translate(HPX + HAIR_DX + (HAIR_FWD[hairStyle] || 0), HPY); ctx.scale(HAIR_S * 1.07, HAIR_S); /* 横幅を少し広げる */ ctx.translate(-HPX, -HPY); headRect(im); ctx.restore(); };
// 髪の画像に色を付ける(明るい灰色で描いた髪に、選んだ色を掛け合わせる)
const tinted = {};
// 髪は4枚: <髪型>_back(後ろ髪・体の奥) / _far(奥のもみあげ・顔の奥) / _side(手前のもみあげ) / <髪型>(前髪)。
// part: true=後ろ髪、'far' / 'side'、なし=前髪
function hairImg(h, c, back) {
  const suf = back === true ? '_back' : back ? '_' + back : '';
  const im = img('assets/hair/' + h + suf + '.png'); if (!im) return null;
  const key = h + c + suf;
  if (!tinted[key]) {
    const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; const g = t.getContext('2d');
    g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = c; g.fillRect(0, 0, t.width, t.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); tinted[key] = t;
  }
  return tinted[key];
}
const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); };
// 髪の後ろ側(体より奥に描く): ロング・ポニー・ツイン
function drawHairBack(ap, tilt) {
  hairStyle = ap.h; ctx.save(); ctx.translate(0, SHOULDER - 2); ctx.rotate(tilt);
  const im = hairImg(ap.h, ap.c, true);
  if (im) { hairRect(im); ctx.restore(); return; }
  const sw = Math.sin(performance.now() / 300) * 2;
  ctx.fillStyle = shade(ap.c, .82); ctx.strokeStyle = '#2a1c10';
  if (ap.h === 'long') { ctx.beginPath(); ctx.moveTo(-2, -20); ctx.quadraticCurveTo(16, -18, 14 + sw, 16); ctx.lineTo(2, 14); ctx.quadraticCurveTo(6, -2, -2, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (ap.h === 'pony') { ctx.beginPath(); ctx.moveTo(8, -20); ctx.quadraticCurveTo(24 + sw, -16, 18 + sw, 6); ctx.quadraticCurveTo(14, -8, 6, -12); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (ap.h === 'twin') for (const dy of [-2, 2]) { ctx.beginPath(); ctx.moveTo(6, -18 + dy); ctx.quadraticCurveTo(20 + sw, -10, 16 + sw + dy, 10); ctx.quadraticCurveTo(12, 0, 4, -10 + dy); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function drawHead(ap, tilt) {
  hairStyle = ap.h; ctx.save(); ctx.translate(0, SHOULDER - 2); ctx.rotate(tilt);
  const face = img('assets/head/face_' + ap.s + '.png'), hair = hairImg(ap.h, ap.c, false), far = face && hairImg(ap.h, ap.c, 'far'), side = face && hairImg(ap.h, ap.c, 'side');
  if (far) hairRect(far); // 奥のもみあげ(顔に隠れる)
  if (face) { headRect(face); const top = hairImg(ap.h, ap.c, 'top'); if (top) hairRect(top); if (side) hairRect(side); } // 後ろ髪のうち頭にかぶる部分と手前のもみあげは顔の上
  else {
    ctx.fillStyle = '#f2d6b8'; ctx.beginPath(); ctx.arc(0, -12, 10, 0, TAU); ctx.fill(); ctx.stroke();
    if (ap.s === 'm') { ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(-9, -4); ctx.lineTo(-3, -2); ctx.stroke(); }
    ctx.fillStyle = '#2a1c10';
    if (ap.s === 'f') { ell(-6.5, -11, 1.8, 2.6); ctx.fillStyle = '#c84a4a'; ell(-6.6, -10.4, 1, 1.2); ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-9, -14); ctx.lineTo(-4.5, -14.5); ctx.stroke(); }
    else { ell(-6.5, -11, 1.5, 2); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9.5, -15); ctx.lineTo(-4, -14.5); ctx.stroke(); }
    ctx.lineWidth = 1.6; ctx.fillStyle = '#e8b898'; ell(3, -11, 2.5, 3.2);
  }
  if (hair) { hairRect(hair); ctx.restore(); return; }
  if (face) { ctx.restore(); return; }
  // 仮の絵の髪(前側)
  ctx.fillStyle = ap.c; ctx.strokeStyle = '#2a1c10';
  ctx.beginPath(); ctx.arc(1, -14, 10.5, Math.PI * .95, Math.PI * 2.15); ctx.lineTo(10, -8); ctx.quadraticCurveTo(4, -12, 0, -14); ctx.closePath(); ctx.fill(); ctx.stroke(); // 頭頂
  ctx.beginPath(); ctx.moveTo(-10, -16); ctx.quadraticCurveTo(-8, -9, -11, -6); ctx.lineTo(-5, -14); ctx.closePath(); ctx.fill(); // 前髪
  if (ap.h === 'spiky') { ctx.beginPath(); for (const [x, y] of [[-8, -22], [-2, -28], [4, -26], [10, -24], [13, -16]]) { ctx.moveTo(x - 4, y + 6); ctx.lineTo(x, y); ctx.lineTo(x + 4, y + 7); } ctx.fill(); ctx.stroke(); }
  if (ap.h === 'bob') { ctx.beginPath(); ctx.moveTo(-1, -20); ctx.quadraticCurveTo(14, -18, 11, -2); ctx.lineTo(3, -3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (ap.h === 'short') { ctx.beginPath(); ctx.moveTo(2, -22); ctx.quadraticCurveTo(13, -18, 10, -9); ctx.lineTo(4, -10); ctx.closePath(); ctx.fill(); }
  if (ap.h === 'pony') { ctx.fillStyle = '#c84a4a'; ell(9, -18, 2.4, 2.4); }
  if (ap.h === 'twin') { ctx.fillStyle = '#c84a4a'; ell(6, -20, 2.2, 2.2); ell(8, -14, 2.2, 2.2); }
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-1, -20, 5, 1.6, -.3, 0, TAU); ctx.fill();
  ctx.restore();
}
// 武器(握る所が原点、先端は +x 方向)。種類ごとに形が違う。lv は強化段階で、光り方が変わる
let TIPB = null, TIPH = null, WGND = false;
// 武器を地面に埋めない(持ち主の希望): 手に持った武器の先が足元の線より下に出るときは、持ち手を中心に上へ回して地面すれすれで止める
function keepAboveGround(Wd, H, gp) {
  if (!WGND || !TIPB) return;
  const M = ctx.getTransform(), gy = TIPB.transformPoint(new DOMPoint(0, 4)).y, det = M.a * M.d - M.b * M.c;
  const low = a => { const c = Math.cos(a), sn = Math.sin(a); let y = -1e9; for (const [px, py] of [[Wd * (1 - gp[0]), -H * gp[1]], [Wd * (1 - gp[0]), H * (1 - gp[1])], [Wd * (1 - gp[0]), 0]]) { const q = M.transformPoint(new DOMPoint(px * c - py * sn, px * sn + py * c)); if (q.y > y) y = q.y; } return y; };
  if (low(0) <= gy) return;
  const g = M.transformPoint(new DOMPoint(0, 0)), t = M.transformPoint(new DOMPoint(Wd * (1 - gp[0]), 0)), dir = (t.x - g.x >= 0 ? -1 : 1) * (det >= 0 ? 1 : -1); // 先を上げる向き
  let lo = 0, hi = Math.PI; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (low(dir * m) <= gy) hi = m; else lo = m; }
  ctx.rotate(dir * hi);
}
export function drawWeapon(wid, lv, scale = 1, onBack = false) {
  const W = lookW(wid), L = W.look, t = L.type || 'gs', im = img('assets/gear/' + wid + '.png');
  const LEN = { gs: 58, db: 24, kt: 62, ax: 56, mg: 66, bw: 0, rp: 62, sp: 92 }[t];
  ctx.save(); ctx.scale(scale, scale);
  if (lv > 0 && gfx.q !== 'low') { ctx.shadowColor = L.glow; ctx.shadowBlur = 3 + lv * 3.5; }
  ctx.strokeStyle = L.edge; ctx.lineWidth = 1.5;
  if (im) {
    const Wd = (t === 'bw' ? 92 : t === 'gs' ? (LEN + 26) * 1.3 : LEN + 26), H = im.height * Wd / im.width * ({ kt: .68, sp: .8, rp: .8, bw: .78 }[t] || 1); // 大剣は大きく、槍とレイピアは細め、弓は縦長 // 刀は細身に
    const gp = GRIP[wid] || (t === 'bw' ? [.5, .7] : [.14, .5]); // 持ち手の位置(画像から計算: js/fit.js)。武器ごとに絵の余白がちがっても手の位置がそろう
    if (t === 'bw') { ctx.rotate(-Math.PI / 2); ctx.drawImage(im, -Wd * gp[0], -H * gp[1], Wd, H); } else { if (t === 'kt' && !onBack) ctx.scale(1, -1); if (!onBack) keepAboveGround(Wd, H, gp); /* 手に持った刀は刃(反りの外側)を前に */ ctx.drawImage(im, -Wd * gp[0], -H * gp[1], Wd, H); }
    if ((t === 'mg' || t === 'rp' || t === 'sp') && !onBack && TIPH) { const q = ctx.getTransform().transformPoint(new DOMPoint(Wd * (1 - gp[0]) - 2, 0)), r = TIPB.inverse().transformPoint(q); TIPH.tip = { dx: r.x, dy: r.y }; } // 杖の先の位置(魔法を杖の先から出す。足元からのずれ)
  } else if (t === 'bw') { // 弓: 握りの上下に弓幹、後ろに弦
    ctx.strokeStyle = L.blade; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-6, -32); ctx.quadraticCurveTo(14, 0, -6, 32); ctx.stroke();
    ctx.strokeStyle = L.edge; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#e8e0d0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, -32); ctx.lineTo(-10, 0); ctx.lineTo(-6, 32); ctx.stroke();
    ctx.fillStyle = L.grip; ctx.fillRect(-1, -5, 7, 10);
    if (L.gem) { ctx.fillStyle = L.gem; ell(3, 0, 2.5, 2.5); }
  } else if (t === 'mg' || t === 'sp' || t === 'ax') { // 長柄: 杖・槍・斧
    ctx.fillStyle = t === 'mg' ? '#6a4a2a' : L.grip; ctx.fillRect(-14, -2.5, LEN + 14, 5); ctx.strokeStyle = '#2a1c10'; ctx.strokeRect(-14, -2.5, LEN + 14, 5);
    ctx.strokeStyle = L.edge; ctx.fillStyle = L.blade;
    if (t === 'mg') { // 杖の先の宝玉
      ctx.fillStyle = L.guard; ctx.beginPath(); ctx.moveTo(LEN - 4, -7); ctx.lineTo(LEN + 4, -4); ctx.lineTo(LEN + 4, 4); ctx.lineTo(LEN - 4, 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = L.gem || (L.shape === 'magma' ? '#ff8a2a' : '#b48cff'); ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8 + lv * 3; ell(LEN + 10, 0, 7, 7);
    } else if (t === 'sp') { // 槍の穂先
      ctx.beginPath(); ctx.moveTo(LEN, -5); ctx.lineTo(LEN + 22, 0); ctx.lineTo(LEN, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = L.guard; ctx.fillRect(LEN - 4, -5, 4, 10);
    } else { // 斧の刃(三日月)
      ctx.beginPath(); ctx.moveTo(LEN - 8, -4); ctx.quadraticCurveTo(LEN + 2, -26, LEN + 14, -24); ctx.quadraticCurveTo(LEN + 22, 0, LEN + 14, 24); ctx.quadraticCurveTo(LEN + 2, 26, LEN - 8, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (L.shape === 'magma') { ctx.strokeStyle = '#ff9a3a'; ctx.beginPath(); ctx.moveTo(LEN + 2, -14); ctx.lineTo(LEN + 12, 0); ctx.lineTo(LEN + 4, 14); ctx.stroke(); }
    }
  } else { // 刃物: 大剣・短剣・刀・レイピア
    const len = LEN, w = { gs: 5, db: 3.5, kt: 2.6, rp: 1.8 }[t];
    ctx.fillStyle = L.grip; ctx.fillRect(-4, -2.5, t === 'kt' ? 20 : 16, 5);
    const g0 = t === 'kt' ? 18 : 14;
    ctx.fillStyle = L.guard;
    if (t === 'rp') { ctx.beginPath(); ctx.arc(g0 + 2, 0, 6, -Math.PI / 2, Math.PI / 2); ctx.fill(); }
    else if (t === 'kt') ell(g0 + 1, 0, 2.5, 5.5); else ctx.fillRect(g0 - 1, -w - 3, 5, w * 2 + 6);
    ctx.fillStyle = L.blade; ctx.beginPath();
    const b0 = g0 + 4;
    if (t === 'kt') { ctx.moveTo(b0, -w); ctx.quadraticCurveTo(b0 + len * .6, -w - 4, b0 + len, -5); ctx.lineTo(b0 + len - 2, -2); ctx.quadraticCurveTo(b0 + len * .6, w - 2, b0, w); }
    else if (L.shape === 'rock' && t !== 'rp') { ctx.moveTo(b0, -w); ctx.lineTo(b0 + len * .3, -w - 2); ctx.lineTo(b0 + len * .5, -w + 1); ctx.lineTo(b0 + len * .8, -w - 1); ctx.lineTo(b0 + len + 6, 0); ctx.lineTo(b0 + len * .75, w + 1); ctx.lineTo(b0 + len * .45, w - 1); ctx.lineTo(b0, w); }
    else { ctx.moveTo(b0, -w); ctx.lineTo(b0 + len, -w + (t === 'rp' ? .8 : 1)); ctx.lineTo(b0 + len + (t === 'rp' ? 10 : 7), 0); ctx.lineTo(b0 + len, w - 1); ctx.lineTo(b0, w); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (L.shape === 'magma') { ctx.strokeStyle = '#ff9a3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b0 + 3, 0); ctx.lineTo(b0 + len * .4, -1); ctx.lineTo(b0 + len * .7, 1); ctx.lineTo(b0 + len, 0); ctx.stroke(); }
    if (L.shape === 'gold') { ctx.strokeStyle = L.edge; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b0, -w); ctx.lineTo(b0 + len, -w + 1); ctx.stroke(); if (L.gem) { ctx.fillStyle = L.gem; ell(g0 + 1, 0, 2.5, 2.5); } }
    if (L.shape === 'plain') { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(b0 + 2, -.5, len - 6, 1.2); }
  }
  if (lv >= 5) { ctx.shadowBlur = 0; ctx.fillStyle = L.glow; const tm = performance.now() / 120, span = Math.max(20, LEN); for (let i = 0; i < 3; i++) { const x = 14 + ((tm * 9 + i * 23) % span); ell(x, Math.sin(tm + i) * 4, 1.6, 1.6); } }
  ctx.restore();
}

// 足元の小さな魔法陣(地面に貼り付く楕円。外の輪・内の輪・回る六芒星・まわりの点)
function magicCircle(x, y, c, t) {
  const R = 30 * Math.min(1, t / .15), a = performance.now() / 900;
  if (spr({ '#7aff9a': 'circle_g', '#ffe46a': 'circle_y', '#8ad8ff': 'circle_b' }[c] || 'circle_p', x, y, R * 2.9, { sy: .38, a: .95, add: 1 })) return; // 持ち主の魔法陣の絵(回さない。魔法を使っている間だけ足元に)
  ctx.save(); ctx.translate(x, y); ctx.scale(1, .38); ctx.strokeStyle = c; ctx.shadowColor = c; ctx.shadowBlur = gfx.q === 'low' ? 0 : 10; ctx.globalAlpha = .85;
  ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R * .78, 0, TAU); ctx.stroke();
  for (const o of [0, Math.PI / 3]) { ctx.beginPath(); for (let i = 0; i <= 3; i++) { const q = a + o + i * TAU / 3; i ? ctx.lineTo(Math.cos(q) * R * .78, Math.sin(q) * R * .78) : ctx.moveTo(Math.cos(q) * R * .78, Math.sin(q) * R * .78); } ctx.stroke(); }
  ctx.fillStyle = c; for (let i = 0; i < 12; i++) { const q = -a * 1.5 + i * TAU / 12; ctx.fillRect(Math.cos(q) * R * .89 - 1.5, Math.sin(q) * R * .89 - 1.5, 3, 3); }
  ctx.restore();
}
// ハンターを描く。x,y は足元(投影後の座標)。h は状態、look は { ap, w, wl, g, b, k, f }
export function drawHunter(x, y, h, look) {
  const A = h.act, k = A && A.k, p = hunterPose(h, look);
  const ap = look.ap, wl = look.wl || 0;
  const G = look.g || 'g0', B = look.b || 'b0', Kw = look.k || 'k0', F = look.f || 'f0';
  const lg = lookA(G), lb = lookA(B), lk = lookA(Kw), lf = lookA(F), sh = shoulderOf(B);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 18, 7);
  const anM = A && (A.anim || (ACTS[k] && ACTS[k].anim));
  if ((look.w || '').startsWith('mg') && ['cast', 'castF', 'castUp', 'breath'].includes(anM)) magicCircle(x, y, k === 'mgH' ? '#7aff9a' : k === 'mgT' || k === 'mgB' ? '#ffe46a' : k === 'mgI' ? '#8ad8ff' : '#c89aff', A.t); // 魔法を使っている間は足元に魔法陣
  outlined(() => hunterBody(x, y, h, look, A, k, p, ap, wl, G, B, Kw, F, lg, lb, lk, lf, sh, anM), x - 230, y - 260, x + 230, y + 40, 1.3, h.inv > 0 && !(h.hp <= 0) ? .3 + .08 * Math.sin(performance.now() / 60) : 0); // 細い白いふち(持ち主の希望)。無敵のあいだは少し白く
  ctx.restore();
}
function hunterBody(x, y, h, look, A, k, p, ap, wl, G, B, Kw, F, lg, lb, lk, lf, sh, anM) {
  ctx.save();
  ctx.translate(x, y); TIPB = ctx.getTransform(); TIPH = h; WGND = !p.rot && !p.by; // 回転・逆さま(槍の奥義など)・倒れているときは除く // 杖の先の位置を測る基準
  if (h.face > 0) ctx.scale(-1, 1); // 左向きが基準
  if (h.alpha != null) ctx.globalAlpha = h.alpha;
  if (p.bx || p.by) ctx.translate(p.bx || 0, p.by || 0); // 倒れた体を地面(影の上)へ下ろす
  if (p.rot) { ctx.translate(0, HIP); ctx.rotate(p.rot); ctx.translate(0, -HIP); }
  if (p.spin) ctx.scale(Math.cos(p.spin) >= 0 ? Math.max(.25, Math.cos(p.spin)) : Math.min(-.25, Math.cos(p.spin)), 1); // 回転は左右反転で見せる
  if (p.wx) ctx.translate(-p.wx, 0);
  ctx.translate(0, p.hip);
  ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
  const sway = Math.sin(performance.now() / 160 + (h.walk || 0) * 14) * 3;
  const upper = () => { ctx.translate(0, HIP); ctx.rotate(-p.lean); if (p.bodyX) ctx.translate(-p.bodyX, 0); ctx.translate(0, -HIP); if (p.chest) { ctx.translate(0, HIP - 8); ctx.rotate(p.chest); ctx.translate(0, -(HIP - 8)); } };
  // 攻撃していないとき(立ち・走り・回避)は武器を背中に斜めに背負う。一番奥に描く
  if (p.w == null && look.w && !h.spOut) { ctx.save(); ctx.translate(0, HIP); ctx.rotate(-p.lean); ctx.translate(0, -HIP); const wt = look.w.slice(0, 2);
    if (wt === 'kt') { ctx.translate(7, SHOULDER + 2); ctx.rotate(1.15); drawWeapon(look.w, wl, .9, true); } // 刀は肩口から背中に沿って斜め下へ
    else if (wt === 'db') { ctx.translate(6, HIP - 3); ctx.rotate(2.0); drawWeapon(look.w, wl, .9, true); } // 短剣は腰の後ろに差す
    else if (wt === 'bw') { ctx.translate(-8, SHOULDER + 14); ctx.rotate(.32); ctx.scale(-1, 1); drawWeapon(look.w, wl, .8, true); } // 弓は背中に縦に斜め掛け(弦は背中側、ふくらみは外側へ。前後逆だったので裏返す)
    else { ctx.translate(3, SHOULDER - 9); ctx.rotate(1.22); drawWeapon(look.w, wl, .85, true); } ctx.restore(); }
  // 奥の脚
  ctx.save(); ctx.translate(3, HIP); drawLimb(false, p.fT, p.fS, 0, false, lf, F); ctx.restore();
  // 上半身(傾き込み)
  ctx.save(); upper();
  const an0 = A && (A.anim || (ACTS[k] && ACTS[k].anim)), farFront = ['shoot', 'backshot', 'beamC', 'draw'].includes(an0); // 弓を引く手は体の前に見せる
  if (p.brace && p.w != null && look.w) { // ガード: 奥の手で刃(斧は頭の近く)を押さえる。手の位置から腕の角度を逆に求める
    const ex = sh.nx - Math.sin(p.nU) * LEN.upper, ey = sh.ny + Math.cos(p.nU) * LEN.upper, hx = ex - Math.sin(p.nU + p.nF) * (LEN.fore + 2), hy = ey + Math.cos(p.nU + p.nF) * (LEN.fore + 2);
    const wa = p.w + ((look.w || '').startsWith('ax') ? p.lean - (p.chest || 0) : 0), tx = hx + Math.cos(wa) * p.brace - Math.sin(wa) * (p.braceO || 0), ty = hy + Math.sin(wa) * p.brace + Math.cos(wa) * (p.braceO || 0);
    const L1 = LEN.upper, L2 = LEN.fore + 2, dx = tx - sh.fx, dy = ty - sh.fy, D = Math.min(L1 + L2 - .5, Math.max(2, Math.hypot(dx, dy)));
    const base = Math.atan2(-dx, dy), al = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))), U = base + (p.bendS || 1) * al;
    const exf = sh.fx - Math.sin(U) * L1, eyf = sh.fy + Math.cos(U) * L1; p.fU = U; p.fF = Math.atan2(-(tx - exf), ty - eyf) - U; }
  if (!farFront && !p.hideFar) { ctx.save(); ctx.translate(sh.fx, sh.fy); drawLimb(false, p.fU, p.fF, 0, true, lg, G); ctx.restore(); }
  drawCape(lb, B, sway, p.run);
  drawHairBack(ap, p.head);
  const split = hasSplit(B);
  if (split) drawTorsoPart(B, 'torso_back'); // 襟の奥は首より後ろ
  drawHead(ap, p.head); // 顔と髪は防具より奥(襟や肩が前に重なる)
  if (split) drawTorsoPart(B, 'torso_front'); else drawTorso(lb, B);
  if (farFront) { ctx.save(); ctx.translate(sh.fx, sh.fy); drawLimb(false, p.fU, p.fF, 0, true, lg, G); ctx.restore(); }
  ctx.restore();
  // 手前の脚
  ctx.save(); ctx.translate(-3, HIP); drawLimb(true, p.nT, p.nS, 0, false, lf, F); ctx.restore();
  ctx.save(); upper();
  if (p.pelvis) { ctx.translate(0, HIP); ctx.rotate(p.pelvis - (p.chest || 0)); ctx.translate(0, -HIP); } // 腰は脚の振りに合わせて回る(胸のひねりは戻す)
  drawWaist(lk, Kw); // 腰は脚と体より手前
  if (p.pelvis) { ctx.translate(0, HIP); ctx.rotate(-(p.pelvis - (p.chest || 0))); ctx.translate(0, -HIP); }
  // 手に持った武器(手の位置を計算)
  if (p.w != null && look.w) {
    const ex = sh.nx - Math.sin(p.nU) * LEN.upper, ey = sh.ny + Math.cos(p.nU) * LEN.upper;
    const hx = ex - Math.sin(p.nU + p.nF) * (LEN.fore + 2), hy = ey + Math.cos(p.nU + p.nF) * (LEN.fore + 2);
    // 短剣は逆手持ち: 刃は前腕に対して小指側(直角より少し後ろ)へ出る
    const wa = (look.w || '').startsWith('db') && !p.wFix ? Math.atan2(Math.cos(p.nU + p.nF), -Math.sin(p.nU + p.nF)) + (p.gd ?? -2.0) : p.w
    const wt0 = (look.w || '').slice(0, 2), wfix = wt0 === 'rp' || wt0 === 'sp' || wt0 === 'bw' || wt0 === 'ax' || wt0 === 'mg' && ['breath', 'cast', 'castF'].includes(A && (A.anim || (ACTS[k] && ACTS[k].anim))) ? p.lean - (p.chest || 0) : 0; // 突く武器と弓は上体の傾きを打ち消して、狙った向きのまま(先端が真横)
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa + wfix); if (p.wFlip || bladeFlip(A, k)) ctx.scale(1, -1); drawWeapon(look.w, wl, (look.w || '').startsWith('db') ? .72 : 1); ctx.restore();
  }
  ctx.save(); ctx.translate(sh.nx, sh.ny); drawLimb(true, p.nU, p.nF, 0, true, lg, G); ctx.restore();
  if (k === 'drink') { const ex = sh.nx - Math.sin(p.nU) * LEN.upper, ey = sh.ny + Math.cos(p.nU) * LEN.upper, hx = ex - Math.sin(p.nU + p.nF) * 15, hy = ey + Math.cos(p.nU + p.nF) * 15, im = cachedImg('assets/items/' + (A.ic || 'potion') + '.png'); // 飲んでいる物のアイコンの絵を手に持つ
    if (im && im.complete && im.naturalWidth) { const sz = 14, w2 = sz * im.naturalWidth / Math.max(im.naturalWidth, im.naturalHeight), h2 = sz * im.naturalHeight / Math.max(im.naturalWidth, im.naturalHeight); ctx.drawImage(im, hx - w2 / 2, hy - h2 / 2, w2, h2); } else { ctx.fillStyle = '#6fd36a'; ell(hx, hy, 3.5, 5); } }
  ctx.restore();
  if (k === 'barrier') { ctx.strokeStyle = 'rgba(200,160,255,' + (1 - A.t / A.dur) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -36, 34, 46, 0, 0, TAU); ctx.stroke(); }
  // 溜めの段階の円(初期の仮の表示)は出さない。溜めの光は hunt.js の charge の絵
  ctx.restore(); WGND = false;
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
// ゴーレムの画像パーツ(assets/golem/*.png)。[画像の中の関節の位置(割合), 横幅(ゲーム内の大きさ)]
const GIMG = { head: [.74, .82, 78], head_b: [.74, .82, 78], torso: [.5, .5, 128], crystal: [.5, .92, 92], crystal_b: [.5, .92, 120],
  crystal_x: [.5, .62, 140], arm_n: [.8, .14, 112], arm_f: [.8, .14, 104], arm_b: [.82, .16, 100], leg_n: [.68, .08, 58], leg_f: [.66, .08, 54] };
const dimCache = {};
function dim(im, key) { // 奥のパーツは少し暗く(1回だけ作って使い回す)
  if (!dimCache[key]) { const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; const g = t.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8a8a96'; g.fillRect(0, 0, t.width, t.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); dimCache[key] = t; }
  return dimCache[key];
}
function gpart(name, dark) {
  const im = img('assets/golem/' + name + '.png'); if (!im) return false;
  const [px, py, w] = GIMG[name], h = w * im.height / im.width;
  ctx.drawImage(dark ? dim(im, name) : im, -px * w, -py * h, w, h); return true;
}
const golemImg = () => img('assets/golem/torso.png');
for (const n in GIMG) img('assets/golem/' + n + '.png'); // 先に読み込んでおく
const GOLEM = {
  leg(near, a) {
    ctx.save(); ctx.translate(near ? -16 : 20, -62); ctx.rotate(a);
    if (gpart(near ? 'leg_n' : 'leg_f', !near)) { ctx.restore(); return; }
    rock([[-18, -6], [16, -8], [20, 34], [12, 58], [-16, 58], [-20, 30]], near ? STONE : STONE_D);
    rock([[-24, 50], [22, 50], [26, 66], [-26, 66]], near ? '#7a7262' : '#524c42');
    ctx.restore();
  },
  arm(near, a, broken, glow) {
    if (golemImg()) { ctx.save(); ctx.translate(near ? 44 : 26, near ? -78 : -84); ctx.rotate(a); gpart(near ? (broken ? 'arm_b' : 'arm_n') : 'arm_f', !near); ctx.restore(); return; }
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
    if (golemImg()) { ctx.save(); ctx.translate(0, -56); gpart('torso'); ctx.restore(); return; }
    rock([[-58, -10], [-50, -90], [-20, -118], [30, -116], [58, -84], [60, -6], [20, 8], [-30, 8]], STONE);
    rock([[-36, -70], [-14, -96], [18, -90], [22, -58], [-6, -44]], '#a0978a');
    cracks([[[-44, -30], [-24, -44], [-8, -30], [16, -46], [40, -34]], [[-30, -10], [-10, -18], [14, -8]], [[24, -80], [38, -66], [46, -48]]], glow);
  },
  crystal(broken, enr) {
    if (golemImg()) { ctx.save(); if (broken) { ctx.translate(26, -90); ctx.rotate(.04); } else { ctx.translate(22, -104); ctx.rotate(.15); } if (enr) { ctx.shadowColor = '#ff4a2a'; ctx.shadowBlur = 18; } gpart(broken ? 'crystal_x' : 'crystal_b'); ctx.restore(); return; }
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
    if (golemImg()) {
      ctx.save(); ctx.translate(-34, -90); ctx.rotate(a); gpart(broken ? 'head_b' : 'head');
      const w = GIMG.head[2], h = w * 1.02; // 目の光(怒ると赤、倒れると消える)
      if (!dead) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(-.42 * w, -.36 * h, 1, -.42 * w, -.36 * h, 14); g.addColorStop(0, enr ? 'rgba(255,80,30,.95)' : 'rgba(255,220,90,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-.42 * w - 14, -.36 * h - 14, 28, 28); ctx.globalCompositeOperation = 'source-over'; }
      ctx.restore(); return;
    }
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

// ゴーレムの動き。角度の向き: 腕・脚は + が前、torso は + が前かがみ、head は + がうつむき。
// nElb/fElb = ひじ(+ で前腕が前へ曲がる)、dx は + が後ろ、dy は + が下(腰を落とす)。
// ふだんは腰を落として拳を構える。攻撃はキーフレーム [時刻, 姿, 動き方] で、
// 動き方 's'=なめらか 'o'=一気に(振り下ろし) 'i'=ためてから。省いた項目は前の姿のまま。
const GSTANCE = { torso: .2, head: -.14, nArm: .5, nElb: 1, fArm: .32, fElb: .9, nLeg: .38, fLeg: -.22, dy: 5, dx: 0 };
const GKEYS = ['dx', 'dy', 'torso', 'head', 'nArm', 'fArm', 'nElb', 'fElb', 'nLeg', 'fLeg'];
const gKF = (p, t, keys) => poseKF(p, t, keys, GKEYS);
function golemPose(m, now) {
  const p = { ...GSTANCE, rot: 0, flipX: 1 };
  const A = m.atk, w = m.enr > 0 ? .72 : 1, br = Math.sin(now / 500);
  p.dy += br * 2.5; p.torso += br * .03; p.nArm += br * .05; p.fArm -= br * .04; // 構えたまま肩で息をする
  if (m.moving) { // のしのし歩く: 構えたまま、体を左右に揺らして踏みしめる
    const s = Math.sin(m.legT * .5), c = Math.cos(m.legT * .5);
    p.nLeg = .25 + s * .55; p.fLeg = -.1 - s * .55; p.nArm = .45 - s * .4; p.fArm = .3 + s * .4; p.torso = .25 + Math.abs(c) * .06; p.dy = 4 + Math.abs(c) * 6; p.head = -.16;
  }
  if (m.mode === 'flinch') Object.assign(p, { torso: -.35, head: -.4, nArm: -.6, nElb: .3, fArm: .9, fElb: .3, nLeg: .1, fLeg: -.45, dx: 14, dy: 2 }); // のけぞる
  if (m.mode === 'stun') { p.head = .25 + Math.sin(now / 150) * .3; p.torso = .35 + Math.sin(now / 300) * .12; p.nArm = .1; p.fArm = -.1; p.nElb = .3; p.fElb = .3; p.dy = 10; p.dx = Math.sin(now / 300) * 6; } // ふらふら
  if (m.mode === 'para') { Object.assign(p, { torso: .1, head: .15, nArm: .8, nElb: .2, fArm: -.4, fElb: .2 }); p.dx = shake(4); }
  if (m.mode === 'sleep') sleepPose(p, m, { torso: .45, head: .6, nArm: .2, nElb: .4, fArm: .1, fElb: .4, nLeg: .6, fLeg: .1, dy: 16 + Math.sin(now / 700) * 2 });
  if (m.mode === 'dead') { Object.assign(p, { head: .4, nArm: .8, nElb: .3, torso: 0 }); p.rot = cl(m.deadT / 1, 0, 1) * 1.45; }
  if (A) {
    const t = A.t;
    if (A.k === 'bite') { // 殴りつけ: 腕を頭の上まで振りかぶり、体ごと前の地面へ叩きつける
      const T = .6 * w;
      gKF(p, t, [[T * .55, { nArm: 2.95, nElb: .5, fArm: -.6, fElb: .7, torso: -.3, head: -.25, dx: 12, nLeg: -.05, fLeg: -.35, dy: 2 }],
        [T, { nArm: 3.15, torso: -.36, dx: 15 }, 'i'],
        [T + .1, { nArm: .35, nElb: .05, fArm: -.75, torso: .8, head: .25, dx: -34, nLeg: .85, fLeg: -.55, dy: 24 }, 'o'],
        [T + .38, { torso: .74, dy: 22 }], [T + .55, 'base']]);
    } else if (A.k === 'jab') { // 素早い殴り: 拳を引き絞って、体重を乗せてまっすぐ突く
      gKF(p, t, [[.2, { nArm: -.55, nElb: 1.5, fArm: .75, fElb: .9, torso: .05, dx: 6, nLeg: .2, fLeg: -.2 }],
        [.28, { nArm: 1.6, nElb: .02, fArm: -.35, torso: .5, head: -.2, dx: -26, nLeg: .75, fLeg: -.5, dy: 12 }, 'o'],
        [.45, { torso: .45 }], [.7, 'base']]);
    } else if (A.k === 'tail') { // ぶん回し: 体をひねって腕を広げ、その場で一回転
      const T = .55 * w, S = .55;
      gKF(p, t, [[T * .8, { nArm: -1.6, nElb: .25, fArm: 1.5, fElb: .3, torso: -.15, head: -.1, dx: 10, nLeg: .55, fLeg: -.4, dy: 14 }],
        [T, { nArm: -1.75, fArm: 1.65 }, 'i'], [T + S, { nArm: -1.5, nElb: .05, fArm: 1.5, fElb: .05, torso: .1, dx: 0, dy: 10 }],
        [T + S + .15, { nArm: -1.3, fArm: 1.2 }], [T + S + .45, 'base']]);
      if (t >= T && t < T + S) { const c = Math.cos((t - T) / S * TAU); p.flipX = (c < 0 ? -1 : 1) * Math.max(.5, Math.abs(c)); } // 横を向く瞬間も細くなりすぎない
    } else if (A.k === 'rush') { // 体当たり: 低く構えて、肩から突っ込む
      const T = .85 * w;
      if (t < T + .05) gKF(p, t, [[.4, { torso: .6, head: -.4, nArm: -.7, nElb: 1.2, fArm: .9, fElb: .7, nLeg: .7, fLeg: -.55, dy: 16, dx: 14 }], [T, { dx: 18, dy: 18 }]]);
      else if (t < T + 1.15) { const s = Math.sin(t * 22); Object.assign(p, { torso: .7, head: -.45, nArm: -.5 - s * .35, nElb: 1.1, fArm: .95 + s * .3, fElb: .6, nLeg: .25 + s * .85, fLeg: -.2 - s * .85, dy: 8 - Math.abs(s) * 8, dx: -6 }); }
      else gKF(p, t - T - 1.15, [[.1, { torso: .5, nLeg: .8, fLeg: -.6, dy: 16, dx: -10 }, 'o'], [.35, 'base']]); // 踏ん張って止まる
    } else if (A.k === 'stone') { // 岩投げ: かがんで地面から岩を引き抜き、頭の上に掲げて投げ下ろす
      const T = .7 * w;
      gKF(p, t, [[T * .35, { torso: .7, head: .1, nArm: 1.05, nElb: .2, fArm: 1.05, fElb: .2, nLeg: .75, fLeg: -.35, dy: 20 }],
        [T * .85, { torso: -.3, head: -.3, nArm: 3.05, nElb: .35, fArm: 2.95, fElb: .35, nLeg: .05, fLeg: -.3, dy: 0, dx: 10 }],
        [T, { torso: -.38, nArm: 3.2, fArm: 3.1, dx: 14 }, 'i'],
        [T + .12, { torso: .7, head: .2, nArm: .6, nElb: .05, fArm: .7, fElb: .05, nLeg: .8, fLeg: -.55, dy: 16, dx: -24 }, 'o'],
        [T + .35, { torso: .62 }], [T + .7, 'base']]);
      p.rock = t > T * .25 && t < T ? 1 : 0;
    } else if (A.k === 'roar') { // 咆哮: 身を縮めて力をため、胸を反らして天に吠える
      gKF(p, t, [[.7, { torso: .5, head: .35, nArm: .7, nElb: 1.6, fArm: .6, fElb: 1.6, nLeg: .6, fLeg: -.3, dy: 16, dx: 4 }],
        [.84, { torso: -.4, head: -.7, nArm: -.85, nElb: 1.1, fArm: -1.05, fElb: 1.1, nLeg: .35, fLeg: -.45, dy: 6, dx: 10 }, 'o'],
        [1.8, { torso: -.36, head: -.62 }], [2.1, 'base']]); // 波紋が縁に届く(.8秒)と同時に吠える
      if (t > .84 && t < 1.8) { p.dx += shake(6); p.head += shake(.06); }
    } else if (A.k === 'cata') { // 地脈崩壊: 両腕を天に掲げて力をため、地面に叩きつけて大爆発
      gKF(p, t, [[1, { nArm: 2.95, nElb: .4, fArm: 2.85, fElb: .4, torso: -.3, head: -.45, nLeg: .35, fLeg: -.4, dy: 6, dx: 8 }],
        [2.5, { nArm: 3.2, fArm: 3.1, torso: -.42, head: -.55, dx: 14 }], [2.6, {}],
        [2.7, { nArm: .3, nElb: .05, fArm: .4, fElb: .05, torso: .95, head: .35, nLeg: .95, fLeg: -.6, dy: 30, dx: -16 }, 'o'],
        [3.05, { torso: .88 }], [3.4, 'base']]);
      if (t < 2.6) p.dx += shake(8 * cl(t / 2.6, 0, 1));
    } else if (A.k === 'meteor') { // 岩石大噴火: 深くかがんで跳び上がり、落ちてきて両拳で叩きつける
      gKF(p, t, [[.5, { torso: .6, head: .1, nArm: -1, nElb: .3, fArm: -1.1, fElb: .3, nLeg: 1, fLeg: -.25, dy: 26 }],
        [.65, { torso: -.2, head: -.4, nArm: 3.1, nElb: .2, fArm: 3, fElb: .2, nLeg: -.25, fLeg: .3, dy: -8 }, 'o'],
        [4.6, {}], [4.7, { nArm: 3.2, fArm: 3.1, nLeg: .8, fLeg: .35, torso: -.1 }], [4.8, {}],
        [4.9, { nArm: .3, nElb: .05, fArm: .4, fElb: .05, torso: .95, head: .35, nLeg: .95, fLeg: -.6, dy: 30 }, 'o'],
        [5.25, { torso: .88 }], [5.6, 'base']]);
    }
    // ---- 2.06 の新しい技 ----
    else if (A.k === 'gclap') { // 挟み潰し: 両腕を高く広げ、体ごと前へ倒れ込んで目の前で叩き合わせる
      const T = .75 * w;
      gKF(p, t, [[T * .7, { nArm: 2.6, nElb: .9, fArm: 2.4, fElb: .9, torso: -.3, head: -.3, dx: 12, dy: 4, nLeg: .1, fLeg: -.35 }],
        [T, { nArm: 2.85, fArm: 2.65, torso: -.36, dx: 15 }, 'i'],
        [T + .08, { nArm: 1.55, nElb: .05, fArm: 1.45, fElb: .05, torso: .55, head: .1, dx: -26, dy: 18, nLeg: .7, fLeg: -.5 }, 'o'],
        [T + .4, { torso: .5 }], [T + .75, 'base']]);
    } else if (A.k === 'gstomp') { // 地割れ踏み: 手前の脚を高く上げ、両腕で釣り合いを取ってから踏み鳴らす
      const T = .9 * w;
      gKF(p, t, [[T * .7, { nLeg: 1.35, fLeg: -.15, torso: -.25, head: -.2, nArm: 1.2, nElb: .8, fArm: -.7, fElb: .6, dy: -6, dx: 8 }],
        [T, { nLeg: 1.5, torso: -.3, dy: -10 }, 'i'],
        [T + .08, { nLeg: .25, fLeg: -.4, torso: .45, head: .15, nArm: .4, fArm: .3, dy: 22, dx: -8 }, 'o'],
        [T + .6, { torso: .4, dy: 20 }], [T + 1.0, 'base']]);
      if (t > T + .08 && t < T + .4) p.dx += shake(4);
    } else if (A.k === 'gpillar') { // 岩柱: 両腕を天に掲げ、両拳を地面に突き立てたまま力を送り込む
      const T = .7 * w;
      gKF(p, t, [[T * .6, { nArm: 3, fArm: 2.9, nElb: .3, fElb: .3, torso: -.3, head: -.3, dy: 4, dx: 10 }],
        [T, { nArm: 3.15, fArm: 3.05 }, 'i'],
        [T + .1, { nArm: .2, nElb: 0, fArm: .25, fElb: 0, torso: 1, head: .3, dy: 30, dx: -12, nLeg: .9, fLeg: -.55 }, 'o'],
        [T + 2.1, { torso: .95, dy: 28 }], [T + 2.5, 'base']]);
      if (t > T + .1 && t < T + 2.1) { const u = ((t - T) % .7) / .7; if (u > .8) { p.dx += shake(4); p.head += shake(.05); } }
    } else if (A.k === 'groll') { // 岩転がり: 腕と脚を抱え込んで丸くなり、岩の玉になって転がる
      const T = .8 * w, R = 1.7, ball = { torso: 1.05, head: .5, nArm: .9, nElb: 2.2, fArm: .9, fElb: 2.2, nLeg: 1.1, fLeg: .9, dy: 34, dx: 0 };
      if (t < T) gKF(p, t, [[T * .8, ball], [T, { dy: 36 }]]);
      else if (t < T + R + .3) { Object.assign(p, ball); p.spin = -(t - T) * 13 * (t < T + R ? 1 : 1 - (t - T - R) / .6); }
      else gKF(p, t - T - R - .3, [[0, ball], [.45, 'base']]);
    } else if (A.k === 'gscoop') { // 土砂浴びせ: 深くかがんで腕を地面へ突っ込み、下から上へ一気にすくい上げる
      const T = .85 * w;
      gKF(p, t, [[T * .7, { torso: .95, head: .35, nArm: -1.1, nElb: .3, fArm: .6, fElb: .8, nLeg: .9, fLeg: -.5, dy: 28, dx: 6 }],
        [T, { nArm: -1.25, torso: 1 }, 'i'],
        [T + .1, { nArm: 2.7, nElb: .2, torso: -.15, head: -.25, dy: 8, dx: -18, nLeg: .5, fLeg: -.4 }, 'o'],
        [T + .45, { nArm: 2.6 }], [T + .85, 'base']]);
    } else if (A.k === 'grocket') { // ロケット拳: 拳を後ろへ引き絞り、突き出した瞬間に前腕が飛んでいく(戻るまで腕は肘まで)
      const T = .9 * w;
      gKF(p, t, [[T * .7, { nArm: -.9, nElb: 1.7, fArm: .9, fElb: .8, torso: -.05, head: -.15, dx: 12, nLeg: .1, fLeg: -.35, dy: 8 }],
        [T, { nArm: -1.05, dx: 15 }, 'i'],
        [T + .07, { nArm: 1.55, nElb: 0, fArm: -.3, torso: .4, head: -.1, dx: -22, nLeg: .7, fLeg: -.5, dy: 14 }, 'o'],
        [T + 1.0, { nArm: 1.5, torso: .38 }], [T + 1.1, { torso: .5, dx: -10 }], [T + 1.45, 'base']]);
      p.noFore = t >= T + .04 && t < T + 1.0 ? 1 : 0;
    } else if (A.k === 'ghammer') { // 三連鉄槌: 手前・奥・両腕の順に、踏み込みながら3回振り下ろす
      const T = .7 * w;
      gKF(p, t, [[T * .6, { nArm: 2.9, nElb: .5, fArm: .2, torso: -.3, head: -.25, dx: 12, dy: 4 }], [T - .02, { nArm: 3.1 }, 'i'],
        [T + .08, { nArm: .35, nElb: .05, torso: .8, head: .25, dx: -30, dy: 24, nLeg: .85, fLeg: -.5 }, 'o'],
        [T + .3, { fArm: 2.9, fElb: .5, torso: -.1, dy: 10, dx: 0, nArm: .6, nElb: .8, nLeg: .4, fLeg: -.3 }], [T + .48, { fArm: 3.1, torso: -.2 }, 'i'],
        [T + .58, { fArm: .4, fElb: .05, torso: .8, head: .25, dx: -30, dy: 24, nLeg: .85, fLeg: -.5 }, 'o'],
        [T + .8, { nArm: 3, nElb: .4, fArm: 2.9, fElb: .4, torso: -.3, head: -.3, dy: 6, dx: 6, nLeg: .4, fLeg: -.3 }], [T + .98, { nArm: 3.2, fArm: 3.1 }, 'i'],
        [T + 1.08, { nArm: .3, fArm: .4, nElb: .05, fElb: .05, torso: .95, head: .35, dy: 30, dx: -34, nLeg: .95, fLeg: -.6 }, 'o'],
        [T + 1.45, { torso: .9 }], [T + 1.75, 'base']]);
    } else if (A.k === 'gbeam') { // 結晶光線: 前かがみに身を沈め、背中の結晶を前へ向けて光線を放つ
      const T = 1.1 * w;
      gKF(p, t, [[T * .6, { torso: .85, head: .4, nArm: .6, nElb: 1.2, fArm: .5, fElb: 1.2, nLeg: .7, fLeg: -.45, dy: 24 }], [T, { torso: .95, dy: 28 }, 'i'],
        [T + 1.1, { torso: .9 }], [T + 1.7, 'base']]);
      p.glow = t < T ? t / T : t < T + 1.1 ? 1 : Math.max(0, 1 - (t - T - 1.1) / .4);
      if (t > T && t < T + 1.1) p.dx += shake(3);
    } else if (A.k === 'ghop') { // 跳ね回り: かがんで跳び上がり、空中で両腕を上げ、着地で深く沈む(3回)
      const T = .5 * w, g = .62, crouch = { torso: .5, head: .1, dy: 26, nLeg: .8, fLeg: -.3, nArm: -.6, fArm: -.6, nElb: .4, fElb: .4 };
      const air = { torso: .05, head: -.3, nArm: 2.6, nElb: .3, fArm: 2.5, fElb: .3, nLeg: .9, fLeg: .7, dy: -4, dx: 0 }, land = { torso: .65, head: .2, nArm: .5, nElb: .1, fArm: .6, fElb: .1, nLeg: .9, fLeg: -.55, dy: 30, dx: -10 };
      if (t < T) gKF(p, t, [[T, crouch]]);
      else if (t < T + 3 * g) { const lu = (t - T) % g; Object.assign(p, crouch); gKF(p, lu, [[.1, air, 'o'], [g * .82 - .1, air], [g * .82, land, 'o'], [g, crouch]]); }
      else gKF(p, t - T - 3 * g, [[0, land], [.55, 'base']]);
    } else if (A.k === 'glariat') { // 大車輪: 両腕を真横に広げて回り続け、終わると目を回してふらつく
      const T = .8 * w, S = 2.4;
      if (t < T) gKF(p, t, [[T * .8, { nArm: -1.6, nElb: .25, fArm: 1.5, fElb: .3, torso: -.15, head: -.1, dx: 10, nLeg: .55, fLeg: -.4, dy: 14 }], [T, { nArm: -1.75, fArm: 1.65 }, 'i']]);
      else if (t < T + S) { const s = Math.sin(t * 9); Object.assign(p, { nArm: -1.5, nElb: .05, fArm: 1.5, fElb: .05, torso: .1, head: -.1, dx: 0, dy: 8 + Math.abs(s) * 4, nLeg: .3 + s * .45, fLeg: -.2 - s * .45 });
        const c = Math.cos((t - T) * 2.2 * TAU); p.flipX = (c < 0 ? -1 : 1) * Math.max(.5, Math.abs(c)); }
      else { gKF(p, t - T - S, [[0, { nArm: -1.3, fArm: 1.2, torso: .1 }], [.3, { nArm: .2, fArm: .1, nElb: .6, fElb: .6, torso: .3, head: .35 }], [.9, 'base']]); if (t < T + S + .8) { p.head += Math.sin(t * 14) * .25; p.torso += Math.sin(t * 7) * .12; p.dx += Math.sin(t * 7) * 8; } }
    } else if (A.k === 'gavalanche') { // 大崩落: 両拳で胸を叩き、両腕を振り上げて地面を殴り、天に吠える
      if (t < 1.4) { const s = Math.sin(t * 16); Object.assign(p, { torso: -.15, head: -.3, nArm: 1 + s * .35, nElb: 2.3, fArm: 1 - s * .35, fElb: 2.3, dy: 8, dx: 4, nLeg: .4, fLeg: -.35 }); }
      else gKF(p, t - 1.4, [[0, { torso: -.15, head: -.3, nArm: 1, nElb: 2.3, fArm: 1, fElb: 2.3, dy: 8, dx: 4, nLeg: .4, fLeg: -.35 }],
        [.25, { nArm: 3, fArm: 2.9, nElb: .4, fElb: .4, torso: -.35, head: -.5 }], [.4, { nArm: 3.2, fArm: 3.1 }, 'i'],
        [.48, { nArm: .3, nElb: .05, fArm: .4, fElb: .05, torso: .95, head: .35, nLeg: .95, fLeg: -.6, dy: 30, dx: -16 }, 'o'],
        [1.0, { torso: .9 }], [1.25, { torso: -.4, head: -.7, nArm: -.85, nElb: 1.1, fArm: -1.05, fElb: 1.1, nLeg: .35, fLeg: -.45, dy: 6, dx: 10 }, 'o'],
        [3.8, { torso: -.36, head: -.62 }], [4.4, 'base']]);
      if (t < 1.4 && Math.sin(t * 16) > .9) p.dx += shake(3);
      if (t > 2.65 && t < 5.2) { p.dx += shake(4); p.head += shake(.05); }
    } else if (A.k === 'gprism') { // 結晶光輪: 両拳を地面について低く構え、背中の結晶から4本の光線を出し続け、最後に起き上がって弾けさせる
      gKF(p, t, [[.5, { torso: .9, head: .35, nArm: .4, nElb: .1, fArm: .45, fElb: .1, nLeg: .8, fLeg: -.5, dy: 28 }], [4.95, { torso: .92, dy: 29 }],
        [5.08, { torso: -.3, head: -.5, nArm: 2.6, nElb: .4, fArm: 2.5, fElb: .4, nLeg: .3, fLeg: -.4, dy: 4, dx: 8 }, 'o'], [5.45, { torso: -.28 }], [5.8, 'base']]);
      p.glow = t < 1.8 ? t / 1.8 : t < 5.0 ? 1 : Math.max(0, 1 - (t - 5.0) / .5);
      if (t < 1.8) p.dx += shake(5 * t / 1.8); else if (t < 5) p.dx += shake(2);
    }
  }
  return p;
}

// ゴーレムを描く。x,y は足元(投影後の座標)
// 部品(分解図)を関節でつないだゴーレム。g_*.png はどれも 300×580 の同じ枠に、立ち姿の位置で描いてある
// GJ = 関節の位置(枠の中の px)、足元の中心が (118, 547)
const GK = .5, GX0 = 125, GY0 = 524, GW = 300 * GK, GH = 580 * GK;
const GJ = { naU: [174, 181.5], naL: [172.5, 261.5], faU: [183, 176], faL: [184.5, 253.5], nlU: [153.5, 310], nlL: [138, 372.5], flU: [165, 306], flL: [154, 369.5], head: [129, 155], narm: [174, 181], farm: [183, 176], nleg: [153, 310], fleg: [165, 306], crystal: [191, 197], hip: [150, 330], eye: [65, 96] };
for (const n of ['body', 'head', 'head_b', 'crystal', 'crystal_b', 'naU', 'naL', 'faU', 'faL', 'nlU', 'nlL', 'flU', 'flL']) img('assets/golem/g_' + n + '.png');
// 上と下の2つに分かれた腕・脚。a = 肩/ももの角度、b = ひじ/ひざの曲げ。下の部品を先に描き、関節の丸みを上の部品でかぶせる
const GHEAD = .74; // 頭は首の付け根を中心に小さめに
function glimb(n, a, b, noLower) {
  const [ux, uy] = GJ[n + 'U'], [lx, ly] = GJ[n + 'L'], lo = img('assets/golem/g_' + n + 'L.png');
  if (lo && !noLower) { ctx.save(); ctx.translate((ux - GX0) * GK, (uy - GY0) * GK); ctx.rotate(a); ctx.translate((lx - ux) * GK, (ly - uy) * GK); ctx.rotate(b); ctx.drawImage(lo, -lx * GK, -ly * GK, GW, GH); ctx.restore(); }
  glayer(n + 'U', n + 'U', a);
  if (noLower) { ctx.save(); ctx.translate((ux - GX0) * GK, (uy - GY0) * GK); ctx.rotate(a); ctx.translate((lx - ux) * GK, (ly - uy) * GK); const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 16); g.addColorStop(0, 'rgba(255,200,80,.95)'); g.addColorStop(.6, 'rgba(255,90,20,.6)'); g.addColorStop(1, 'rgba(255,60,0,0)'); ctx.fillStyle = g; ctx.fillRect(-16, -16, 32, 32); ctx.restore(); } // 折れたひじの断面が光る
}
// ひざの曲げ方(ももの角度から決める)
const knee = a => -.08 - 1.1 * Math.max(0, a) - .25 * Math.max(0, -a);
function glayer(name, joint, ang, sc) {
  const im = img('assets/golem/g_' + name + '.png'); if (!im) return;
  const [jx, jy] = GJ[joint] || [GX0, GY0];
  ctx.save(); ctx.translate((jx - GX0) * GK, (jy - GY0) * GK); if (ang) ctx.rotate(ang); if (sc) ctx.scale(sc, sc);
  ctx.drawImage(im, -jx * GK, -jy * GK, GW, GH); ctx.restore();
}
function drawGolemCut(p, m, enr, dead, now) {
  const [hx, hy] = GJ.hip, hip = [(hx - GX0) * GK, (hy - GY0) * GK];
  const lean = fn => { ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(-p.torso); ctx.translate(-hip[0], -hip[1]); fn(); ctx.restore(); };
  glimb('fl', p.fLeg, p.fKnee ?? knee(p.fLeg));
  lean(() => {
    if (enr && !dead) { ctx.shadowColor = '#ff4a2a'; ctx.shadowBlur = 22; }
    glayer(m.broken.crystal ? 'crystal_b' : 'crystal', 'crystal', 0);
    ctx.shadowBlur = 0;
    if (p.glow > .02) { const [cx, cy] = GJ.crystal, x = (cx - GX0) * GK + 6, y = (cy - GY0) * GK - 10, R = 24 + 34 * p.glow; ctx.save(); ctx.globalCompositeOperation = 'lighter'; // 結晶光線・結晶光輪で背中の結晶が光る
      const g = ctx.createRadialGradient(x, y, 2, x, y, R); g.addColorStop(0, 'rgba(255,235,255,' + .95 * p.glow + ')'); g.addColorStop(.35, 'rgba(210,120,255,' + .6 * p.glow + ')'); g.addColorStop(1, 'rgba(150,60,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2); ctx.restore(); }
    glayer('body', 'hip', 0);
    glayer(m.broken.head ? 'head_b' : 'head', 'head', -p.head, GHEAD);
    if (!dead) { // 目の光
      ctx.save(); const [jx, jy] = GJ.head; ctx.translate((jx - GX0) * GK, (jy - GY0) * GK); ctx.rotate(-p.head); ctx.scale(GHEAD, GHEAD); ctx.translate(-jx * GK, -jy * GK);
      ctx.globalCompositeOperation = 'lighter'; const gx = GJ.eye[0] * GK, ey = GJ.eye[1] * GK;
      const g = ctx.createRadialGradient(gx, ey, 1, gx, ey, 12); g.addColorStop(0, enr ? 'rgba(255,80,30,.95)' : 'rgba(255,220,90,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(gx - 12, ey - 12, 24, 24); ctx.restore();
    }
    glimb('fa', p.fArm, p.fElb);
  });
  glimb('nl', p.nLeg, p.nKnee ?? knee(p.nLeg)); // 手前の脚は胴体より手前
  lean(() => { glimb('na', p.nArm, p.nElb, m.broken.arm || p.noFore); if (p.rock > .05) heldRock(p); });
}
// 岩投げで頭の上に持ち上げている岩(手前の手の先に描く)
function heldRock(p) {
  const [ux, uy] = GJ.naU, [lx, ly] = GJ.naL, a = p.nArm, b = p.nElb;
  let x = (ux - GX0) * GK, y = (uy - GY0) * GK; const ex = (lx - ux) * GK, ey = (ly - uy) * GK;
  x += ex * Math.cos(a) - ey * Math.sin(a); y += ex * Math.sin(a) + ey * Math.cos(a);
  const c = a + b, hx = -5 * GK, hy = 150 * GK; x += hx * Math.cos(c) - hy * Math.sin(c); y += hx * Math.sin(c) + hy * Math.cos(c);
  const r = 34 * Math.min(1, p.rock * 1.5);
  const hi = img('assets/rocks/hold1.png'); if (hi) { const w = r * 2.6; ctx.save(); ctx.translate(x, y); ctx.rotate(c); ctx.drawImage(hi, -w / 2, -w * .55, w, w * hi.height / hi.width); ctx.restore(); return; } // 持ち主の岩の絵
  ctx.save(); ctx.translate(x, y); ctx.rotate(c);
  ctx.beginPath(); [1, .85, 1.05, .9, 1, .8, .95, 1.1].forEach((k, i) => { const t = i / 8 * TAU; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r * k, Math.sin(t) * r * k * .85); }); ctx.closePath();
  ctx.fillStyle = '#6f655a'; ctx.fill(); ctx.strokeStyle = '#2a231c'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(-r * .3, -r * .3, r * .45, r * .22, -.4, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(110,140,60,.6)'; ctx.beginPath(); ctx.ellipse(r * .2, -r * .55, r * .4, r * .15, .2, 0, TAU); ctx.fill(); // 苔
  ctx.restore();
}
// ロケット拳で飛んでいく前腕(x,y は拳の位置、an は画面での飛ぶ向き。回さない)
export function drawGolemFist(x, y, an, t) {
  const lo = img('assets/golem/g_naL.png'); if (!lo) return; const [lx, ly] = GJ.naL;
  ctx.save(); ctx.translate(x, y); ctx.rotate(an - Math.PI / 2); if (Math.cos(an) < 0) ctx.scale(-1, 1);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const fl = 22 + 8 * Math.sin(t * 60), g = ctx.createRadialGradient(0, -48, 1, 0, -48 - fl, 34); g.addColorStop(0, 'rgba(255,230,140,.95)'); g.addColorStop(.5, 'rgba(255,120,30,.6)'); g.addColorStop(1, 'rgba(255,60,0,0)'); ctx.fillStyle = g; ctx.fillRect(-36, -110, 72, 80); ctx.restore(); // 肘から噴き出す火
  outlined(() => { ctx.translate(0, -45); ctx.drawImage(lo, -lx * GK, -ly * GK, GW, GH); }, -110, -130, 110, 110);
  ctx.restore();
}
export function drawGolem(x, y, m, now) {
  const p = golemPose(m, now), enr = m.enr > 0, dead = m.mode === 'dead';
  const glow = dead ? 0 : enr ? .6 + .3 * Math.sin(now / 120) : .3;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x, y, 80, 20);
  if (enr && !dead) { ctx.fillStyle = 'rgba(255,60,20,' + (.12 + .06 * Math.sin(now / 100)) + ')'; ell(x, y, 110, 30); }
  ctx.translate(x, y);
  ctx.scale((m.face > 0 ? -1 : 1) * p.flipX, 1);
  ctx.translate(p.dx, p.dy); ctx.rotate(p.rot);
  if (p.spin) { ctx.translate(0, -95); ctx.rotate(p.spin); ctx.translate(0, 95); } // 岩転がり: 体の真ん中で回る
  if (dead) ctx.globalAlpha = Math.max(0, .9 - Math.max(0, (m.deadT || 0) - .45) * 2.2); // 倒れながら崩れて消え、岩の山が残る
  if (m.hitT > 0) ctx.translate((Math.random() - .5) * 4, 0); // 当たったときの揺れ
  if (img('assets/golem/g_body.png')) {
    outlined(() => drawGolemCut(p, m, enr, dead, now), -320, -460, 320, 90); // 白いふち
  } else {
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
  }
  // 状態異常の印(持ち主の絵)。頭の上あたりに出す
  const st = (n, x, y, w, o) => { ctx.save(); ctx.scale(m.face > 0 ? -1 : 1, 1); spr(n, x, y, w, o); ctx.restore(); };
  if (m.mode === 'para') { for (let i = 0; i < 2; i++) st('st_para', (Math.random() - .5) * 90, -60 - Math.random() * 120, 70 + Math.random() * 30, { a: .9, add: 1, rot: (Math.random() - .5) * .6 }); }
  if (m.mode === 'sleep') { const z = (now / 1100) % 1; st('st_sleep', -50 + z * 10, -200 - z * 50, 46 + z * 14, { a: 1 - z }); st('st_sleep', -30, -180 - ((z + .5) % 1) * 50, 30, { a: 1 - (z + .5) % 1 }); }
  if (m.pz) { for (let i = 0; i < 2; i++) { const t = (now / 900 + i / 2) % 1; st('st_poison', -20 + i * 30, -150 - t * 70, 34 + t * 10, { a: 1 - t * t }); } }
  if (m.mode === 'stun') st('st_stun', -50, -196, 110, { rot: Math.sin(now / 200) * .15 });
  ctx.restore();
  if (enr && !dead) { const im = img('assets/fx/rage.png'); if (im) { const pu = 1 + .12 * Math.abs(Math.sin(now / 160)), S = 46 * pu; ctx.save(); ctx.globalAlpha = .95; ctx.drawImage(im, x + (m.face > 0 ? 40 : -40) - S / 2, y - 300 - S / 2, S, S); ctx.restore(); } } // 激昂の印
  if (dead) drawRubble(x, y, m.deadT || 0);
}
// 倒したゴーレムは崩れて岩の山になる。岩は体の高さから落ちてきて積もる
const RUBBLE = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 26 }, (_, i) => ({ x: (r() - .5) * 170 * (1 - i / 40), y: (r() - .5) * 40, h: 30 + r() * 200, s: 10 + r() * 20 * (1 - i / 50), d: r() * .35, v: Array.from({ length: 7 }, () => .7 + r() * .45), rot: r() * 6, c: r() < .2 ? 1 : r() < .35 ? 2 : 0 })).sort((a, b) => a.y - b.y); })();
function drawRubble(x, y, t) {
  const g = Math.min(1, Math.max(0, (t - .35) / .8));
  const pile = img('assets/rocks/rubble.png'), PCS = ['small', 'fall1', 'fall2', 'frag1', 'frag2'].map(n => img('assets/rocks/' + n + '.png'));
  if (pile && PCS.every(Boolean)) { // 持ち主の絵: 岩が体の高さから落ちてきて、最後に岩の山が残る
    ctx.save(); ctx.translate(x, y);
    const pa = Math.min(1, Math.max(0, (t - .9) / .6)); if (pa > 0) { ctx.globalAlpha = pa; const w = 260, h = w * pile.height / pile.width; ctx.drawImage(pile, -w / 2, 10 - h, w, h); ctx.globalAlpha = 1; }
    for (const k of RUBBLE) { const tt = t - .35 - k.d; if (tt < 0 || tt > 1.6) continue; const u = Math.min(1, tt / .35), z = k.h * (1 - u * u), im = PCS[(k.c + Math.round(k.s)) % PCS.length], w = k.s * 3.2;
      ctx.save(); ctx.globalAlpha = tt > 1 ? 1 - (tt - 1) / .6 : 1; ctx.translate(k.x, k.y - z - 8); ctx.rotate(k.rot + (1 - u) * 2); ctx.drawImage(im, -w / 2, -w / 2, w, w * im.height / im.width); ctx.restore(); }
    ctx.restore(); return;
  }
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(60,48,36,' + (.5 * g) + ')'; ell(0, 2, 100 * g, 22 * g);
  for (const k of RUBBLE) {
    const tt = t - .35 - k.d; if (tt < 0) continue;
    const u = Math.min(1, tt / .35), z = k.h * (1 - u * u) + (u >= 1 ? 0 : 0), b = tt > .35 && tt < .5 ? Math.sin((tt - .35) / .15 * Math.PI) * 6 : 0, stack = Math.max(0, 26 - Math.abs(k.x) * .25) * .8;
    const cx = k.x, cy = k.y - z - b - stack * (k.s > 18 ? .3 : .8);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(k.rot + (1 - u) * 2);
    ctx.beginPath(); k.v.forEach((m, i) => { const a = i / 7 * TAU, px = Math.cos(a) * k.s * m, py = Math.sin(a) * k.s * m * .8; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath();
    ctx.fillStyle = k.c === 1 ? '#5f6a3a' : k.c === 2 ? '#7a6a58' : '#8d8170'; ctx.fill(); ctx.strokeStyle = '#2e261c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(-k.s * .25, -k.s * .3, k.s * .4, k.s * .2, -.4, 0, TAU); ctx.fill();
    if (k.c === 2 && t < 4) { ctx.strokeStyle = 'rgba(255,140,40,' + Math.max(0, 1 - t / 4) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-k.s * .4, 0); ctx.lineTo(0, k.s * .2); ctx.lineTo(k.s * .4, -k.s * .1); ctx.stroke(); } // 冷えていく溶岩のひび
    ctx.restore();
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

// ほかのモンスター
export { drawDragon, dragonHitParts, DRAGON_PARTS, dragonMouth } from './dragon.js';
export { drawOrc, orcHitParts, ORC_PARTS, orcClubTip } from './orc.js';
export { drawWolf, wolfHitParts, WOLF_PARTS, wolfMouth } from './wolf.js';
export { drawKnight, knightHitParts, KNIGHT_PARTS, knightSwordTip } from './knight.js';
export const ultHitsOf = wt => (ULT_HITS[wt] || ULT_HITS.gs).map(h => h[0]); // 操作方法の映像で使う
export { drawSkel, skelHitParts, SKEL_PARTS, skelStaffTip } from './skel.js';
export { drawSpider, spiderHitParts, SPIDER_PARTS, spiderMouth } from './spider.js';
export { drawWorm, wormHitParts, WORM_PARTS, wormMouth } from './worm.js';
export { drawTbeast, tbeastHitParts, TBEAST_PARTS } from './tbeast.js';
export { drawIceq, iceqHitParts, ICEQ_PARTS } from './iceq.js';
export { drawEagle, eagleHitParts, EAGLE_PARTS } from './eagle.js';
export { drawBear, bearHitParts, BEAR_PARTS } from './bear.js';
export { drawDknight, dknightHitParts, DKNIGHT_PARTS } from './dknight.js';
