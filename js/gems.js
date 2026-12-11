// 宝石: 上級の敵から「未鑑定の宝石」が落ちる → 鑑定するとスキル付きの宝石になる(ガチャ)。
// 装備にはスロットがあり、1つのスロットに宝石を1つはめられる。スロットの数は装備ごとに違う。
import { WEAPONS, ARMORS } from './data.js';

export const UNKNOWN = '未鑑定の宝石';
export const APPRAISE_COST = 100;
// スキル。lv はスキルの合計レベル(最大5)。効果は狩りの中で使う
export const SKILLS = [
  { id: 'atk', name: '攻撃', desc: '攻撃力 +5%/Lv', color: '#ff6a4a' },
  { id: 'weak', name: '弱点看破', desc: '頭へのダメージ +10%/Lv', color: '#ffb347' },
  { id: 'hp', name: '体力アップ', desc: '最大体力 +10/Lv', color: '#7ee06a' },
  { id: 'def', name: '防御', desc: '受けるダメージ -3%/Lv', color: '#9aa6b4' },
  { id: 'evade', name: '身のこなし', desc: '回避の無敵時間がのびる', color: '#5ab4ff' },
  { id: 'stam', name: '息切れ知らず', desc: 'スタミナの回復 +20%/Lv', color: '#ffe266' },
  { id: 'gauge', name: '奥義の心得', desc: '技ゲージのたまり +15%/Lv', color: '#ffcf4a' },
  { id: 'heal', name: '回復上手', desc: 'ポーションの回復 +15%/Lv', color: '#6fd36a' },
  { id: 'just', name: 'ジャスト強化', desc: 'ジャスト成功後の強化 +2秒/Lv', color: '#ffd98a' },
  { id: 'break', name: '破壊者', desc: '部位へのダメージ +15%/Lv', color: '#c87a3a' },
  { id: 'range', name: '遠距離強化', desc: '弓矢と魔法の威力 +8%/Lv', color: '#b48cff' },
  { id: 'elem', name: '属性強化', desc: '属性ダメージ +12%/Lv', color: '#ff8a5a' },
];
export const skill = id => SKILLS.find(s => s.id === id);
// レア度: ★1〜★4。★が高いほどスキルのレベルが高い
export const RARITY = [
  { r: 1, p: .58, lv: 1, color: '#9ad0ff', name: 'コモン' },
  { r: 2, p: .29, lv: 2, color: '#7ee06a', name: 'レア' },
  { r: 3, p: .11, lv: 3, color: '#b48cff', name: 'エピック' },
  { r: 4, p: .02, lv: 4, color: '#ffcf4a', name: 'レジェンド' },
];
// 鑑定(ランダム)
export function appraise() {
  let x = Math.random(), ra = RARITY[0];
  for (const r of RARITY) { if (x < r.p) { ra = r; break; } x -= r.p; }
  const sk = SKILLS[Math.floor(Math.random() * SKILLS.length)];
  return { u: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), s: sk.id, r: ra.r };
}
export const gemLv = g => RARITY[g.r - 1].lv;
export const gemName = g => skill(g.s).name + '珠 ' + '★'.repeat(g.r);

// スロットの数(武器は段階、防具はシリーズと部位で違う)
export function slotsOf(id) {
  const w = WEAPONS.find(x => x.id === id);
  if (w) return [1, 1, 2, 3, 3][w.tier] ?? 1;
  const a = ARMORS.find(x => x.id === id);
  if (a) return ([0, 1, 1, 2, 2][a.series] ?? 1) + (a.slot === 'b' && a.series >= 2 ? 1 : 0) + (a.slot === 'g' && a.series === 1 ? 1 : 0);
  return 0;
}
// 今の装備にはまっている宝石から、スキルの合計レベルを出す(各スキル最大5)
export function skillsOf(st) {
  const out = {};
  for (const id of Object.values(st.equip)) for (const u of (st.sock[id] || [])) {
    const g = st.gems.find(x => x.u === u); if (!g) continue;
    out[g.s] = Math.min(5, (out[g.s] || 0) + gemLv(g));
  }
  return out;
}
export function cleanGems(st) {
  const OLD = { whet: 'gauge', sharp: 'elem' }; // なくなったスキルは別のスキルに置きかえる
  if (Array.isArray(st.gems)) for (const g of st.gems) if (g && OLD[g.s]) g.s = OLD[g.s];
  const gems = Array.isArray(st.gems) ? st.gems.filter(g => g && typeof g.u === 'string' && g.u.length < 20 && skill(g.s) && g.r >= 1 && g.r <= 4).slice(0, 300) : [];
  const sock = {}, used = new Set();
  if (st.sock && typeof st.sock === 'object') for (const [id, arr] of Object.entries(st.sock)) {
    const n = slotsOf(id); if (!n || !Array.isArray(arr)) continue;
    sock[id] = Array.from({ length: n }, (_, i) => { const u = arr[i]; if (typeof u === 'string' && gems.some(g => g.u === u) && !used.has(u)) { used.add(u); return u; } return null; });
  }
  return { gems, sock };
}
