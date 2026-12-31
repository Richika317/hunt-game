// 宝石: 上級の敵から「未鑑定の宝石」が落ちる → 鑑定するとスキル付きの宝石になる(ガチャ)。
// 装備にはスロットがあり、1つのスロットに宝石を1つはめられる。スロットの数は装備ごとに違う。
import { WEAPONS, ARMORS } from './data.js';

export const UNKNOWN = '未鑑定の宝石';
export const APPRAISE_COST = 100;
// スキル。lv はスキルの合計レベル(最大10)。効果は狩りの中で使う
export const SKILLS = [
  { id: 'atk', name: '攻撃', desc: '攻撃力 +2%/Lv', color: '#ff6a4a' },
  { id: 'weak', name: '弱点看破', desc: '頭へのダメージ +5%/Lv', color: '#ffb347' },
  { id: 'hp', name: '体力アップ', desc: '最大体力 +10/Lv', color: '#7ee06a' },
  { id: 'def', name: '防御', desc: '受けるダメージ -1%/Lv', color: '#9aa6b4' },
  { id: 'evade', name: '身のこなし', desc: '回避の無敵時間 +0.03秒/Lv', color: '#5ab4ff' },
  { id: 'stam', name: '息切れ知らず', desc: 'スタミナの回復 +10%/Lv', color: '#ffe266' },
  { id: 'gauge', name: '奥義の心得', desc: '技ゲージのたまり +10%/Lv', color: '#ffcf4a' },
  { id: 'heal', name: '回復上手', desc: 'ポーションとヒール魔法の回復 +10%/Lv', color: '#6fd36a' },
  { id: 'just', name: 'ジャスト強化', desc: 'ジャスト成功から15秒 攻撃力 +5%/Lv', color: '#ffd98a' },
  { id: 'break', name: '破壊者', desc: '部位へのダメージ +10%/Lv', color: '#c87a3a' },
  { id: 'range', name: '遠距離強化', desc: '弓矢と魔法の威力 +2%/Lv', color: '#b48cff' },
  { id: 'elem', name: '属性強化', desc: '属性ダメージ +5%/Lv', color: '#ff8a5a' },
  { id: 'chgspd', name: '溜め高速化', desc: '溜め攻撃の溜めが速くなる +3%/Lv', color: '#ffa04a' },
  { id: 'stockup', name: 'ストック増加', desc: 'ジャスト回避・カウンターでたまるストックが増える(Lv5で+1・Lv10で+2)', color: '#8ad0ff' },
  { id: 'rolldist', name: '回避距離増加', desc: '回避の距離 +7%/Lv', color: '#7ac8ff' },
  { id: 'stamcont', name: 'スタミナ維持', desc: '少しずつ減るスタミナ(走る・溜め・ガードなど)の消費 -5%/Lv', color: '#f0e070' },
  { id: 'stamfix', name: 'スタミナ固定維持', desc: '一度に減るスタミナ(回避・技など)の消費 -5%/Lv', color: '#e8d060' },
  { id: 'ultdmg', name: '必殺強化', desc: '奥義のダメージ +3%/Lv', color: '#ff7ad0' },
  { id: 'justheal', name: 'ジャスト回復', desc: 'ジャスト成功で体力を回復 +0.5%/Lv', color: '#9af0a0' },
  { id: 'rage', name: '激昂', desc: '相手が激昂している間 攻撃力 +3%/Lv', color: '#ff4a4a' },
  { id: 'guard', name: '鉄壁', desc: 'ガードしたときに受けるダメージ -5%/Lv', color: '#a0b0c0' },
  { id: 'reward', name: '報酬強化', desc: 'クリアの報酬が増える(Lv5で1つ・Lv10で2つ)', color: '#ffd84a' },
  { id: 'wide', name: '広域', desc: '回復を使うと画面内の仲間も回復 +5%/Lv', color: '#7af0c0' },
  { id: 'sprint', name: '俊足', desc: 'ダッシュの速さ +2%/Lv', color: '#7ae0ff' },
  { id: 'revive', name: '蘇生術', desc: '仲間を起こす速さ +5%/Lv', color: '#a0ffb0' },
  { id: 'revarmor', name: '蘇生硬化', desc: '起こしている間に受けるダメージ -5%/Lv、吹き飛ばず起こすのを続ける', color: '#c0e0a0' },
  { id: 'mpregen', name: '魔力回復', desc: '魔力(MP)の自然回復の速さ +5%/Lv', color: '#6ab4ff' },
  { id: 'mpfast', name: 'MP自然回復高速化', desc: '魔法を撃ったあと、MPが自然回復しはじめるまでの時間 -0.1秒/Lv(ふだん1秒。Lv10で待ちなし)', color: '#8ac8ff' },
  { id: 'motiv', name: 'モチベーション', desc: '仲間が奥義を使うと30秒 攻撃と防御 +1%/Lv', color: '#ffb0e0' },
];
export const skill = id => SKILLS.find(s => s.id === id);
// スキルの合計の上がり方(説明の吹き出し用): 「攻撃力 +5%/Lv」で Lv3 なら「攻撃力 +15%」
export function skillTotal(id, lv) { const d = (skill(id) || {}).desc || '', m = d.match(/^(.*?)([+-])([\d.]+)(.*?)\/Lv$/);
  if (!m) return ''; const v = +(parseFloat(m[3]) * lv).toFixed(2); return m[1] + m[2] + v + m[4]; }
// レア度は6段階(持ち主の希望)。色は 白・青・紫・黄・緑・赤、略は R・E・U・L・∞。宝石の名前もレア度ごと(安い石 → 高い石)
// 確率: コモン35 レア30 エピック20 ユニーク10 レジェンド4 インフィニティ1(%)
export const RARITY = [
  { r: 1, p: .35, lv: 1, color: '#eeeeee', name: 'コモン', ab: '', gem: 'クォーツ' },
  { r: 2, p: .30, lv: 2, color: '#5aa8ff', name: 'レア', ab: 'R', gem: 'アクアマリン' },
  { r: 3, p: .20, lv: 3, color: '#b07cff', name: 'エピック', ab: 'E', gem: 'アメジスト' },
  { r: 4, p: .10, lv: 5, color: '#ffd84a', name: 'ユニーク', ab: 'U', gem: 'トパーズ' },
  { r: 5, p: .04, lv: 7, color: '#4ee08a', name: 'レジェンド', ab: 'L', gem: 'エメラルド' },
  { r: 6, p: .01, lv: 10, color: '#ff4a4a', name: 'インフィニティ', ab: '∞', gem: 'ルビー' },
];
export const SKILL_MAX = 10; // 1つのスキルの合計レベルの上限
// 鑑定(ランダム)
export function appraise() {
  let x = Math.random(), ra = RARITY[0];
  for (const r of RARITY) { if (x < r.p) { ra = r; break; } x -= r.p; }
  const sk = SKILLS[Math.floor(Math.random() * SKILLS.length)];
  return { u: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), s: sk.id, r: ra.r, v: 2 };
}
export const gemLv = g => RARITY[g.r - 1].lv;
export const gemName = g => RARITY[g.r - 1].gem + '【' + skill(g.s).name + '】';
export const GEM_MAX = 1000; // 持てる宝石の数(前は300で、こえると開き直したときに新しい宝石から消えていた: 2.22で直した)
export const MERGE_N = 5; // いらない宝石5個 → 未鑑定の宝石1個

// スロットの数(武器は段階、防具はシリーズと部位で違う)
export function slotsOf(id) {
  const w = WEAPONS.find(x => x.id === id);
  // スロットは最大5。強い装備ほど多い(前より減らないように前の数とくらべて多い方)
  if (w) return Math.min(5, Math.max([1, 1, 2, 3, 3][w.tier] ?? 1, 1 + Math.floor(w.tier / 2)));
  const a = ARMORS.find(x => x.id === id);
  if (a) return Math.min(5, Math.max(([0, 1, 1, 2, 2][a.series] ?? 1), Math.floor((a.series + 1) / 2)) + (a.slot === 'b' && a.series >= 2 ? 1 : 0) + (a.slot === 'g' && a.series === 1 ? 1 : 0));
  return 0;
}
// 今の装備にはまっている宝石から、スキルの合計レベルを出す(各スキル最大 SKILL_MAX)
export function skillsOf(st) {
  const out = {};
  for (const k of ['g', 'b', 'k', 'f']) { const a = ARMORS.find(x => x.id === st.equip[k]); for (const [id, lv] of (a && a.skills) || []) out[id] = Math.min(SKILL_MAX, (out[id] || 0) + lv); } // 防具のスキル(各Lv1)
  for (const id of Object.values(st.equip)) for (const u of (st.sock[id] || [])) {
    const g = st.gems.find(x => x.u === u); if (!g) continue;
    out[g.s] = Math.min(SKILL_MAX, (out[g.s] || 0) + gemLv(g));
  }
  return out;
}
export function cleanGems(st) {
  const OLD = { whet: 'gauge', sharp: 'elem' }; // なくなったスキルは別のスキルに置きかえる
  if (Array.isArray(st.gems)) for (const g of st.gems) if (g && OLD[g.s]) g.s = OLD[g.s];
  // 前の4段階(★4=レジェンド)を6段階に直す: 古い★4 → レジェンド(5)
  if (Array.isArray(st.gems)) for (const g of st.gems) if (g && !g.v) { if (g.r === 4) g.r = 5; g.v = 2; }
  const gems = Array.isArray(st.gems) ? st.gems.filter(g => g && typeof g.u === 'string' && g.u.length < 20 && skill(g.s) && g.r >= 1 && g.r <= 6).slice(0, GEM_MAX) : [];
  const sock = {}, used = new Set();
  if (st.sock && typeof st.sock === 'object') for (const [id, arr] of Object.entries(st.sock)) {
    const n = slotsOf(id); if (!n || !Array.isArray(arr)) continue;
    sock[id] = Array.from({ length: n }, (_, i) => { const u = arr[i]; if (typeof u === 'string' && gems.some(g => g.u === u) && !used.has(u)) { used.add(u); return u; } return null; });
  }
  return { gems, sock };
}
