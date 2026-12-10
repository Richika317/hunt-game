// モンスターの動きの共通部品(どのモンスターでも使う)。作り方は docs/monster_motion.md
// ポーズ p は「項目名 → 数値」。キーフレーム [時刻, 姿, 動き方] を順につなぐ。
//   姿: 変える項目だけ書く(書かない項目は前の姿のまま)。'base' と書くと構えに戻る。
//   動き方: 's' なめらか(既定) / 'o' 一気に(振り下ろし・突き) / 'i' ためてから(振りかぶりの最後)
import { cl } from './core.js';
export const EASE = { s: x => x * x * (3 - 2 * x), o: x => 1 - (1 - x) ** 3, i: x => x * x * x };
// p の今の値(=構え)から始めて、時刻 t の姿を p に書き込む。keys に使う項目名は KEYS で渡す
export function poseKF(p, t, keys, KEYS) {
  let prev = { ...p }, pt = 0; const base = { ...p };
  for (const [kt, pose, e] of keys) {
    const nx = { ...prev, ...(pose === 'base' ? base : pose) };
    if (t < kt) { const u = EASE[e || 's'](cl((t - pt) / Math.max(1e-6, kt - pt), 0, 1)); for (const k of KEYS) p[k] = prev[k] + (nx[k] - prev[k]) * u; return p; }
    prev = nx; pt = kt;
  }
  for (const k of KEYS) p[k] = prev[k];
  return p;
}
// 小刻みな震え(ため・咆哮)
export const shake = k => (Math.random() - .5) * k;
