// デバッグ(タイトル画面の右下のボタン): データ初期化・全部入手など、確かめるときに便利なもの
import * as S from './save.js';
import { WEAPONS, ARMORS, ITEMS, MAX_LV } from './data.js';
import { MONSTERS } from './monsters.js';
import { SKILLS, UNKNOWN } from './gems.js';
import { $ } from './core.js';

const gem = (s, r) => ({ u: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), s, r, v: 2 });
// ボタン: [見出し, 説明, する事(d = セーブデータ)。文字を返すと終わったときに出す]
const ACTS = [
  ['武器と防具を全部', '全部の武器・防具を持っている状態にする', d => { d.stats.owned = [...new Set([...d.stats.owned, ...WEAPONS.map(w => w.id), ...ARMORS.map(a => a.id)])]; }],
  ['全部 強化MAX', '持っている武器・防具の強化を全部いちばん上に', d => { for (const id of d.stats.owned) d.stats.lv[id] = MAX_LV; }],
  ['素材とアイテム 99個', 'アイテム・素材を全部ボックスに99個', d => { for (const k of Object.keys(ITEMS)) d.items[k] = 99; }],
  ['お金 +100万G', '', d => { d.stats.zenny += 1000000; }],
  ['HR +1', 'ハンターランクを1上げる(最大10)', d => { d.stats.hr = Math.min(10, (d.stats.hr || 1) + 1); d.stats.hn = 0; return 'HR ' + d.stats.hr; }],
  ['HR 最大', 'ハンターランクを10に(全部のクエストを受けられる)', d => { d.stats.hr = 10; }],
  ['HR 1 に戻す', '', d => { d.stats.hr = 1; d.stats.hn = 0; }],
  ['緊急クエストを出す', '今のランクのクリア回数を5回にする', d => { d.stats.hn = 5; }],
  ['未鑑定の宝石 +50', '', d => { d.items[UNKNOWN] = (d.items[UNKNOWN] || 0) + 50; }],
  ['全スキルの宝石', '全部のスキルのインフィニティ宝石を1個ずつ', d => { for (const s of SKILLS) d.stats.gems.push(gem(s.id, 6)); d.stats.gems = d.stats.gems.slice(-1000); }],
  ['宝石を全部消す', 'はめている物も外して消す', d => { d.stats.gems = []; d.stats.sock = {}; }],
  ['図鑑を全部開く', '全部のモンスターを見て1回倒したことにする', d => { for (const id of Object.keys(MONSTERS)) { const b = d.stats.book[id] = d.stats.book[id] || { seen: 1, hunts: 0, fails: 0, br: {}, best: null }; b.seen = 1; b.hunts = Math.max(1, b.hunts); } }],
];

export function setupDebug() {
  const box = $('titlebox'); if (!box || $('dbgbtn')) return;
  const btn = document.createElement('button'); btn.id = 'dbgbtn'; btn.className = 'dbgbtn'; btn.textContent = '🔧 デバッグ'; box.appendChild(btn);
  const pn = document.createElement('div'); pn.id = 'dbgpan'; pn.className = 'dbgpan'; pn.hidden = true; document.body.appendChild(pn);
  const draw = msg => {
    const st = S.state ? S.state() : null, d = st && st.data || null;
    pn.innerHTML = '<div class="dbghd"><b>🔧 デバッグ</b><button data-x="close">閉じる</button></div>' +
      '<div class="dbgnow">' + (msg ? '<span class="ok">' + msg + '</span>' : '押すとすぐセーブされます') + '</div><div class="dbggrid">' +
      ACTS.map((a, i) => '<button data-i="' + i + '"><b>' + a[0] + '</b>' + (a[1] ? '<small>' + a[1] + '</small>' : '') + '</button>').join('') +
      '<button data-x="reset" class="danger"><b>データ初期化</b><small>最初からやり直す(元に戻せません)</small></button></div>';
  };
  btn.onclick = e => { e.stopPropagation(); draw(); pn.hidden = false; };
  pn.onclick = async e => {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x === 'close') { pn.hidden = true; return; }
    if (b.dataset.x === 'reset') { if (!confirm('データを全部消して最初からにします。元に戻せません。いいですか?')) return; await S.resetAll(); draw('初期化しました'); return; }
    const a = ACTS[+b.dataset.i]; if (!a) return; let r;
    await S.update(d => { r = a[2](d); });
    draw((r || a[0]) + ' できました');
  };
  for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'keydown']) { pn.addEventListener(ev, e => e.stopPropagation()); btn.addEventListener(ev, e => e.stopPropagation()); }
}
