// 全体の進行: タイトル → 村 ⇄ ギルド酒場 → 狩り → 結果
import * as S from './save.js';
import { preloadImages } from './core.js';
import { preloadAudio } from './audio.js';
import { setEdge, setTint, setVar, EDGE_COLORS } from './core.js';
import { cachedImg, spr } from './core.js';
import { $, stage, cv, useCtx, gfx, resize, input, keys, vdown, vup, joy, say, tickLog, clearLog, esc, fmt, V, cam, YS } from './core.js';
import { VERSION } from './version.js';
import { ultHitsOf } from './sprites.js';
import { demoStart, demoFrame, demoStop } from './hunt.js';
import { drawHunter, drawGolem, drawDragon, drawOrc, drawWolf, drawKnight, drawSkel, drawSpider, drawWorm, drawDknight, drawBear, drawEagle, drawIceq, drawTbeast } from './sprites.js';
import { MONSTERS, ELEMS, STATUS, DMG, elemStars } from './monsters.js';
import { drawTitle } from './title.js';
import { startUpdateCheck } from './update.js';
import { setupDebug } from './debug.js';
import { TYPES, typeOf, ACTS } from './weapons.js';
import { UNKNOWN, APPRAISE_COST, MERGE_N, GEM_MAX, SKILLS, RARITY, skillTotal, appraise, gemName, gemLv, skill, slotsOf, skillsOf } from './gems.js';
import { ACTIONS, settings, saveSettings, resetBinds, actionsOf, codeName, waitInput, isWaiting, mouse, mouseWorld, pollPad, pad, DEF_PHRASES } from './controls.js';
import { sfx, playBgm, applyVolume } from './audio.js';
import { huntSel, startHunt, stepHunt, drawHunt, huntHud, huntPress, huntRelease, huntButton, resetButtons, pouchNow, huntRebind, huntChat, huntReload, inCamp, huntState, remoteAt as huntRemoteAt, huntRollTo } from './hunt.js';
import { enterTown, leaveTown, stepTown, drawTown, townPress, townClick, spotAt, town, nearSpot, sendChat, setTownLook, showBubble, remoteAt as townRemoteAt } from './town.js';
import { Net, MAX_PLAYERS, QuestNet, bindRelay } from './net.js';
import { CROPS, RECIPES, PLOTS, ITEMS, itemInfo, POUCH_SLOTS, SEXES, HAIRS, HAIR_COLORS, WEAPONS, ARMORS, SLOTS, SHOP, QUESTS, URGENT_NEED, RANK_BOSS, MAX_LV, MAT, quest, gear, upgradeCost, atkOf, defOf, totalDef, gearOf, lookOf } from './data.js';

const isTown = () => scene === 'village' || scene === 'hall' || scene === 'farm';
let scene = 'title', net = null, paused = false, last = performance.now(), result = null, smithTab = 'w', smithType = 'gs';
const ov = $('ov'), ovc = $('ovc');
const data = () => S.state().data;
const hname = () => data().stats.hname || (S.state().user ? S.state().user.name.split(/\s/)[0].slice(0, 12) : '') || 'ハンター';

// ---------- 画面の切り替え ----------
function setScene(s) {
  if (s !== 'hall' && s !== 'hunt' && net && LOBBY.q && LOBBY.mem[net.myId] != null) lobbySend('ll'); // 酒場から出たら、受けていたクエストから抜ける(注文した人ならクエストを取り下げる)
  scene = s; stage.dataset.scene = s === 'hall' ? 'hall town' : s === 'village' || s === 'farm' ? 'town' : s;
  $('bigbtn').textContent = s === 'hunt' ? '攻撃' : '調べる';
  $('mapbtn').textContent = s === 'hall' ? '村へ' : 'メニュー';
  last = performance.now();
  playBgm(s === 'farm' ? 'village' : s);
}
// 同じ画面を描き直したときは、スクロールの位置と選んでいるボタンをそのまま残す(2.22)
const SCRS = '.smlist,.pvbot,.glist,.list,.eqlist,.skbox';
const btnKey = e => e && e.dataset ? e.tagName + JSON.stringify(e.dataset) + (e.id || '') : '';
const panelKey = () => { const h = ovc.querySelector('h2'); return ov.hidden || !h ? '' : h.textContent + '|' + [...ovc.querySelectorAll('.tab.on')].filter(t => !t.closest('.pvbtns')).map(t => t.textContent).join(','); };
function show(h) {
  const was = panelKey(), fk = ovc.contains(document.activeElement) ? btnKey(document.activeElement) : '', pos = [ovc, ...ovc.querySelectorAll(SCRS)].map(e => e.scrollTop);
  ov.classList.remove('fail'); ovc.innerHTML = h; ov.hidden = false; const same = was && panelKey() === was;
  const all = [...ovc.querySelectorAll('button:not([disabled]),input')], b = all.find(e => fk && btnKey(e) === fk) || (was && ovc.querySelector('.scard.sel')) || ovc.querySelector('.tab.on') || all[0];
  if (b) b.focus({ preventScroll: true }); fitNames();
  if (same) [ovc, ...ovc.querySelectorAll(SCRS)].forEach((e, i) => { if (pos[i]) e.scrollTop = pos[i]; }); else ovc.scrollTop = 0;
}
// 武器・防具の名前は必ず1行(改行しない: 持ち主の希望)。入りきらないときは字を小さくする
function fitNames() { for (const e of ovc.querySelectorAll('.ghead .gtx>b, .scard .eqtx>b, .eqhead>b, .gcard b, .eqtx>b')) { e.style.whiteSpace = 'nowrap'; let f = parseFloat(getComputedStyle(e).fontSize) || 14; while (e.scrollWidth > e.clientWidth + 1 && f > 8) { f -= .5; e.style.fontSize = f + 'px'; } } }
function hide() { ov.hidden = true; closeCamp(); }
keys.block = () => !ov.hidden;

// ---------- タイトル ----------
// 操作方法(今の割り当てから作る)
const isTouch = () => stage.classList.contains('touch');
function helpHTML() {
  const more = '<div class="row"><button class="btn sub2" data-act="ctrl">武器ごとの技を見る</button></div>';
  if (isTouch()) return '<dl class="keys">' + [['移動', '画面の左側をなぞる'], ['ダッシュ', '大きくなぞる'], ['回避', '画面の右側をすばやくなぞる'], ['攻撃 / サブ攻撃', '右下のボタン(長押しで武器ごとの大技)'], ['奥義', '奥義ボタン(技ゲージが満タンのとき光る)'], ['ポーション', '攻撃ボタンの左'], ['ほかのアイテム', '画面の下の真ん中'], ['村・ギルド酒場', '行きたい所を押すと歩く/人や建物を押すと話しかける'], ['説明を見る', '装備のスキルや宝石を長押し']].map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>' + more;
  const row = (name, ids) => '<dt>' + name + '</dt><dd>' + ids.map(id => { const b = settings.bind[id]; return [b.key, b.alt].filter(Boolean).map(codeName).join(' / '); }).join(' ') + '</dd>';
  return '<dl class="keys">' + row('移動', ['up', 'left', 'down', 'right']) + row('ダッシュ', ['run']) + row('攻撃', ['attack']) + row('サブ攻撃', ['sub']) + row('回避', ['roll']) +
    row('ポーション', ['potion']) + row('ハイポーション', ['hipotion']) + row('アイテム使用/切替', ['item', 'itemNext', 'itemPrev']) + row('話す・調べる', ['interact']) + row('メニュー', ['menu']) +
    '<dt>左長押し / 右長押し</dt><dd>武器ごとの大技(下のボタンで動きを見られます)</dd><dt>左右同時長押し</dt><dd>奥義(技ゲージが満タンのとき)</dd>' +
    '<dt>マウス</dt><dd>' + (settings.mouseAim ? 'キャラがマウスの方を向く' : '向きは移動の方向') + '</dd><dt>村・ギルド酒場</dt><dd>クリックした場所へ歩く/人や建物をクリックで話しかける</dd></dl>' +
    '<p class="note">割り当ては「設定」で変えられます。コントローラーも使えます</p>' + more;
}
function renderTitle() {
  const st = S.state(), d = st.data;
  $('tacct').textContent = !st.ready ? '読み込み中…' : !st.cloud ? 'オフラインモード(この端末に保存)' : st.user ? st.user.name + ' でログイン中' : 'ゲストで遊んでいます(ログインでクラウド保存)';
  const ab = $('acctbtn'); ab.hidden = !st.cloud; ab.textContent = st.user ? 'ログアウト' : 'Googleでログイン';
  $('press').disabled = !st.ready;
}
function openMenu() { $('press').hidden = true; $('tmenu').hidden = false; setTimeout(() => { const b = $('tmenu').querySelector('button'); if (b && scene === 'title') b.focus(); }, 250); } // すぐにフォーカスすると押したキーで決定されてしまう
function recordsPanel() {
  const d = data();
  const bk = d.stats.book, rows = MON_ORDER.filter(id => bk[id] && bk[id].seen).map(id => '<li><img src="' + monPic(id) + '" alt=""><b>' + esc(MONSTERS[id].name) + '</b><span>討伐 ' + bk[id].hunts + '</span><span>失敗 ' + bk[id].fails + '</span><span>最速 ' + (bk[id].best != null ? fmt(bk[id].best) : '—') + '</span></li>').join('');
  show('<h2>ハンター記録</h2><p class="sub">' + esc(hname()) + ' / 所持金 ' + d.stats.zenny + ' G</p><dl><dt>討伐数</dt><dd>' + d.stats.clears + '</dd><dt>失敗</dt><dd>' + d.stats.fails + '</dd><dt>最速タイム</dt><dd>' + (d.stats.best != null ? fmt(d.stats.best) : '—') + '</dd><dt>ハンターランク</dt><dd>' + (d.stats.hr || 1) + '</dd><dt>持っている装備</dt><dd>' + d.stats.owned.length + ' / ' + (WEAPONS.length + ARMORS.length) + '</dd></dl>' + (rows ? '<ul class="recl">' + rows + '</ul>' : '') + '<button class="btn" data-act="close">閉じる</button>');
}
function goVillage(from) {
  leaveTown(); setScene('village');
  enterTown('village', { ap: data().stats.ap, gear: gearOf(data().stats), name: hname(), from });
  $('place').textContent = 'ナギの村'; hide(); clearLog(); renderMembers();
}

// ---------- 村の施設 ----------
const have = (k) => data().items[k] || 0;
function costHTML(it) {
  const parts = Object.entries(it.cost).map(([k, n]) => '<span class="' + (have(k) >= n ? 'ok' : 'ng') + '">' + esc(k) + ' ' + have(k) + '/' + n + '</span>');
  parts.push('<span class="' + (data().stats.zenny >= it.z ? 'ok' : 'ng') + '">' + it.z + ' G</span>');
  return parts.join('');
}
const canPay = c => Object.entries(c.cost).every(([k, n]) => have(k) >= n) && data().stats.zenny >= c.z;
const canMake = canPay;
const refreshLook = () => { setTownLook(data().stats.ap, gearOf(data().stats), hname()); if (net) net.setLook({ name: hname(), ap: data().stats.ap, gear: gearOf(data().stats), hr: data().stats.hr }); };
const isW = it => WEAPONS.includes(it);
// 鍛冶屋: 左に自分(選んだ装備を試しに着せる)と選んだ装備のくわしい情報、右に装備の一覧(絵つき)
let smithSel = null;
// 装備カードの数値: 武器は「攻撃 ×〇」の右に属性・状態異常、防具は「防御 +〇%」の横にスキル名。スロットの数はカードの右下
const cardStat = (it, lv) => isW(it) ? '攻撃 ×' + atkOf(it, lv).toFixed(2) + (it.elem ? ' <span class="cel">' + ELN[it.elem[0]] + ' ' + it.elem[1] + '</span>' : '') + (it.stat ? ' <span class="cel">' + ELN[it.stat[0]] + ' ' + it.stat[1] + '</span>' : '')
  : '防御 +' + (defOf(it, lv) * 100).toFixed(1) + '%' + (it.skills || []).map(([id, l]) => ' <span class="csk" style="--c:' + skill(id).color + '">' + esc(skill(id).name) + (l > 1 ? l : '') + '</span>').join('');
// 防具のスキルの欄(2.20: 1つの防具にスキルが2つ・レベルつき)
const armorSkHTML = it => (it.skills || []).length ? '<dt>スキル</dt><dd>' + it.skills.map(([id, l]) => '<span data-tip="' + esc(skill(id).name + ' Lv' + l + '\n' + skill(id).desc + '\n合計: ' + skillTotal(id, l)) + '" class="skv"><b>' + esc(skill(id).name) + '</b><small>Lv' + l + '</small></span>').join(' ') + '</dd>' : '';
const cardSlot = it => { const n = slotsOf(it.id); return n ? '<span class="cslot">' + '◇'.repeat(n) + '</span>' : ''; };
const ELN = { fire: '火', water: '水', thunder: '雷', ice: '氷', dragon: '龍', poison: '毒', para: '麻痺', sleep: '睡眠' };
// 鍛冶屋に出る装備: 作るのに使うボスの素材を1つでも持っている(または、もう持っている・ボスの素材がいらない)物だけ(持ち主の希望)
const BOSS_MAT = new Set(Object.values(MAT));
function gearOpen(it, st) { if (st.owned.includes(it.id)) return true; const ks = Object.keys(it.cost || {}).filter(k => BOSS_MAT.has(k)); return !ks.length || ks.some(k => have(k) > 0); }
function smithPanel() {
  const st = data().stats, tabs = [{ k: 'w', name: '武器' }, ...SLOTS];
  const list = (smithTab === 'w' ? WEAPONS.filter(w => w.type === smithType) : ARMORS.filter(a => a.slot === smithTab)).filter(it => gearOpen(it, st));
  const ty = TYPES.find(x => x.id === smithType);
  const slotK = it => isW(it) ? 'w' : it.slot;
  if (smithSel && !list.some(x => x.id === smithSel)) smithSel = null; // 初めは何も選ばない(左下に今の装備は出さない)
  const state = it => { const own = st.owned.includes(it.id); return st.equip[slotK(it)] === it.id ? ['eq', '装備中'] : own ? ['own', '持っている'] : canPay(it) ? ['can', '作れる'] : ['ng', '素材が足りない']; };
  const card = it => { const lv = st.lv[it.id] || 0, [k, t] = state(it);
    return '<li><button class="scard ' + k + (it.id === smithSel ? ' sel' : '') + '" data-try="' + it.id + '">' + gearIcon(it) + '<span class="eqtx"><b>' + esc(it.name) + (lv ? ' <span class="lv">+' + lv + '</span>' : '') + '</b><small>' + cardStat(it, lv) + '</small><span class="st">' + (it.id === smithSel && k === 'own' ? 'もう一度押すと装備' : t) + '</span></span>' + cardSlot(it) + '</button></li>'; };
  // くわしい情報: 今の装備とくらべる
  if (!smithSel) return smithShow(st, tabs, list, card, '<div class="sinfo"><p class="note">右の装備を押すと、くわしい情報が見られます<br>(試しに着られます)</p><p class="note">所持金 ' + st.zenny + ' G</p></div>', false);
  const it = gear(smithSel), lv = st.lv[it.id] || 0, own = st.owned.includes(it.id), cur = gear(st.equip[slotK(it)]), clv = st.lv[cur.id] || 0;
  const cmp = (a, b, f) => { const d = a - b; return f(a) + (it.id === cur.id ? '' : d > 1e-6 ? ' <span class="upv">▲' + f(d) + '</span>' : d < -1e-6 ? ' <span class="dnv">▼' + f(-d) + '</span>' : ''); };
  const stat = isW(it) ? '<dt>攻撃</dt><dd>×' + cmp(atkOf(it, lv), atkOf(cur, clv), v => v.toFixed(2)) + '</dd>' + (it.elem ? '<dt>属性</dt><dd>' + ELN[it.elem[0]] + ' ' + it.elem[1] + '</dd>' : '') + (it.stat ? '<dt>状態異常</dt><dd>' + ELN[it.stat[0]] + ' ' + it.stat[1] + '</dd>' : '')
    : '<dt>防御</dt><dd>+' + cmp(defOf(it, lv) * 100, defOf(cur, clv) * 100, v => v.toFixed(1) + '%') + '</dd>' + armorSkHTML(it);
  const sl = slotsOf(it.id);
  // 必要な物: 見出しの横にお金、下に素材(最大6種類。スクロールしない)
  const need = (title, c) => '<h4 class="needh">' + title + '<span class="' + (st.zenny >= c.z ? 'ok' : 'ng') + '">' + c.z + ' G</span></h4><ul class="need">' + Object.entries(c.cost).slice(0, 6).map(([k, n]) => '<li class="' + (have(k) >= n ? 'ok' : 'ng') + '" data-tip="' + esc(k + (matFrom(k) ? '\n' + matFrom(k) : '')) + '">' + iconHTML(k) + '<span>' + esc(k) + '</span><b>' + have(k) + ' / ' + n + '</b></li>').join('') + '</ul>';
  const eqd = st.equip[slotK(it)] === it.id, up = own && lv < MAX_LV ? upgradeCost(it, lv) : null;
  let btns, below;
  if (smithMade === it.id) { btns = '<button class="sbtn key" data-equip="' + it.id + '">装備する</button><button class="sbtn" data-tobox="1">ボックスに送る</button>'; below = '<p class="note">できあがり! 装備しますか? ボックスに送ると、あとでチェストの「装備」から使えます</p>'; }
  else if (!own) { btns = '<button class="sbtn key" data-craft="' + it.id + '"' + (canPay(it) ? '' : ' disabled') + '>作る</button>'; below = need('作るのに必要な物', it); }
  else { btns = (eqd ? '' : '<button class="sbtn key" data-equip="' + it.id + '">装備</button>') + (up ? '<button class="sbtn up" data-up="' + it.id + '"' + (canPay(up) ? '' : ' disabled') + '>強化</button>' : '<span class="tag">最大</span>');
    below = (up ? need('強化 +' + lv + ' → +' + (lv + 1) + ' に必要な物', up) : '<p class="note">最大まで強化済み</p>'); }
  const info = '<div class="sinfo">' + gearHead(st, it, lv, 'sm', stat, btns) + below + '</div>'; // 宝石のはめ外しはチェストの「装備」の宝石タブで
  smithShow(st, tabs, list, card, info, it.id !== cur.id);
  const g = gearOf(st); g[slotK(it)] = it.id; if (isW(it)) g.wl = lv;
  drawPreview(g);
}
let smithMade = null; // 作ったばかりの装備(装備する/ボックスに送る を聞く)
function smithShow(st, tabs, list, card, info, trial) {
  show('<div class="shd"><h2>鍛冶屋</h2><p class="sub">「素材を持ってきな。作るのも鍛えるのも任せとけ」 所持金 ' + st.zenny + ' G</p><button class="btn sub2" data-act="close">閉じる</button></div>' + // 見出しと閉じるを1行にまとめて、下の欄を上下いっぱいに
    '<div class="smwrap">' + pvCol(info, trial) +
    '<div class="smlist"><div class="tabs">' + tabs.map(t => '<button class="tab' + (t.k === smithTab ? ' on' : '') + '" data-tab="' + t.k + '">' + t.name + '</button>').join('') + '</div>' +
    (smithTab === 'w' ? '<div class="tabs sub wt">' + TYPES.map(t => '<button class="tab' + (t.id === smithType ? ' on' : '') + '" data-wtype="' + t.id + '">' + wti(t.id) + t.name + '</button>').join('') + '</div>' : '') +
    '<p class="note">押すと左のハンターに試しに着せられます。持っている装備は、もう一度押すと装備します。新しい装備は、そのボスの素材を1つ手に入れると出てきます</p><ul class="sgrid">' + list.map(card).join('') + '</ul></div></div>');
  if (!trial) drawPreview();
}
let shopTab = 'buy';
// 売値: 店の品は半額、素材は種類ごとの目安
// いちばん珍しい素材(討伐報酬の確率が6%以下: 宝玉・竜玉・金勲章・紋章)と、金色で見せる素材(2.24。前は名前で見分けていて、竜玉・金勲章・紋章がもれていた)
const TOPMAT = new Set(Object.values(MONSTERS).flatMap(m => m.rewards.filter(r => r.p <= 6).map(r => r.item)));
const isRare = n => TOPMAT.has(n) || /宝玉|魔晶石|の核|未鑑定/.test(n);
// 素材が手に入る所(吹き出しで見せる): 「影狼: 討伐報酬 6% / 部位破壊(尾) 100%」
const matFrom = n => Object.values(MONSTERS).map(m => { const a = m.rewards.filter(r => r.item === n).map(r => '討伐報酬 ' + r.p + '%'), b = Object.values(m.parts).flatMap(p => (p.reward || []).filter(r => r.item === n).map(r => esc(p.name) + 'の破壊 ' + r.p + '%')); return a.length + b.length ? m.name + ': ' + [...a, ...b].join(' / ') : ''; }).filter(Boolean).join('\n');
const sellPrice = n => { const sh = SHOP.find(x => x.id === n); if (sh) return Math.floor(sh.z / 2); const c = itemInfo(n).cat; return c === 'mat' ? (isRare(n) ? 120 : 40) : c === 'farm' ? 15 : c === 'seed' ? 8 : c === 'use' ? 20 : 0; };
function shopPanel() {
  const st = data().stats, items = data().items;
  const tabs = '<div class="tabs sub">' + [['buy', '買う'], ['sell', '売る']].map(([k, n]) => '<button class="tab' + (shopTab === k ? ' on' : '') + '" data-stab="' + k + '">' + n + '</button>').join('') + '</div>';
  let body;
  if (shopTab === 'buy') body = '<ul class="list">' + SHOP.map(it => '<li class="gear"><div class="irow">' + iconHTML(it.id) + '<div><b>' + esc(it.name) + '</b> <small>' + it.z + ' G</small><div class="cost"><span>' + esc(it.desc) + '</span><span>チェスト ' + have(it.id) + ' / 手持ち ' + (st.pouch[it.id] || 0) + '</span></div></div></div>' +
      '<div class="bcol"><button class="sbtn" data-buy="' + it.id + '" data-n="1"' + (st.zenny >= it.z ? '' : ' disabled') + '>1個</button><button class="sbtn" data-buy="' + it.id + '" data-n="5"' + (st.zenny >= it.z * 5 ? '' : ' disabled') + '>5個</button></div></li>').join('') + '</ul>';
  else { const ks = Object.keys(items).filter(n => items[n] > 0 && sellPrice(n) > 0);
    body = '<ul class="list">' + (ks.length ? ks.map(n => '<li class="gear"><div class="irow">' + iconHTML(n) + '<div><b>' + esc(n) + '</b> <small>1個 ' + sellPrice(n) + ' G</small><div class="cost"><span>チェスト ' + items[n] + '</span></div></div></div>' +
      '<div class="bcol"><button class="sbtn" data-sell="' + esc(n) + '" data-n="1">1個</button><button class="sbtn" data-sell="' + esc(n) + '" data-n="' + items[n] + '">全部</button></div></li>').join('') : '<li class="note">売れる物がチェストにありません</li>') + '</ul>'; }
  show('<div class="shd"><h2 class="wide">アイテム屋</h2>' + tabs.replace('class="tabs sub"', 'class="tabs hub"') + '<p class="sub">「いらっしゃい! 買った物はチェストに届けておくよ」 所持金 ' + st.zenny + ' G</p><button class="btn sub2" data-act="close">閉じる</button></div>' + body +
    '<div class="row shopft"><p class="note">狩りに持っていくには、チェストから手持ちに移してください</p><button class="btn sub2" data-act="chest">チェストを開く</button></div>'); // ほかの画面と同じ見出しの形(2.23)
}
// ---------- アイテムチェストと手持ち ----------
// 説明の吹き出し(data-tip): パソコンはマウスを乗せると出る。スマホは長押しで出る(そのときは押した扱いにしない)
const tipEl = document.createElement('div'); tipEl.id = 'tip'; document.body.appendChild(tipEl);
let tipT = 0, tipLong = 0;
const tipHide = () => { tipEl.style.display = 'none'; };
const tipShow = (el, x, y, touch) => { tipEl.textContent = el.dataset.tip; tipEl.style.display = 'block'; const r = tipEl.getBoundingClientRect(), up = touch ? 70 : 12; // スマホは指で隠れないよう、指の上に大きく離して出す
  tipEl.style.left = Math.max(6, Math.min(innerWidth - r.width - 6, x - (touch ? r.width / 2 : -14))) + 'px'; tipEl.style.top = (y - r.height - up < 6 ? Math.min(innerHeight - r.height - 6, y + (touch ? 60 : 18)) : y - r.height - up) + 'px'; };
document.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const el = e.target.closest && e.target.closest('[data-tip]'); if (el) tipShow(el, e.clientX, e.clientY); else tipHide(); });
document.addEventListener('pointerdown', e => { tipHide(); clearTimeout(tipT); tipLong = 0; if (e.pointerType !== 'touch') return; const el = e.target.closest && e.target.closest('[data-tip]'); if (el) tipT = setTimeout(() => { tipLong = 1; tipShow(el, e.clientX, e.clientY, 1); }, 450); });
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => clearTimeout(tipT));
document.addEventListener('click', e => { if (tipLong) { tipLong = 0; e.stopPropagation(); e.preventDefault(); setTimeout(tipHide, 1500); } }, true);
const iconOK = {}; // 画像があるアイコン
for (const [n, it] of Object.entries(ITEMS)) { const im = new Image(); im.onload = () => { iconOK[n] = im.src; }; im.src = 'assets/items/' + it.key + '.png'; }
function iconHTML(name) {
  if (iconOK[name]) return '<img class="ico" src="' + iconOK[name] + '" alt="">';
  const [sh, c1, c2] = itemInfo(name).icon, c = c2 || '#fff';
  const g = { bottle: '<rect x="13" y="4" width="6" height="5" fill="#8a5a2a"/><path d="M12 9h8v4l4 5v8a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3v-8l4-5z" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.5"/><rect x="11" y="17" width="3" height="7" rx="1.5" fill="#fff8"/>' + (c2 ? '<rect x="12" y="8" width="8" height="2" fill="' + c2 + '"/>' : ''),
    rock: '<path d="M7 12l7-6 10 3 4 9-5 9H11l-6-6z" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.5"/><path d="M12 14l5 3 2 6" stroke="' + c + '" stroke-width="1.6" fill="none"/>',
    plate: '<path d="M6 10l10-5 10 5v12l-10 5-10-5z" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.5"/><path d="M6 10l10 5 10-5M16 15v12" stroke="#0004" fill="none"/>',
    orb: '<circle cx="16" cy="16" r="10" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.5"/><circle cx="16" cy="16" r="5" fill="' + c + '" opacity=".7"/><circle cx="12" cy="12" r="3" fill="#fff8"/>',
    leaf: '<path d="M16 28V14M16 16c-8 0-10-8-10-10 6 0 10 3 10 10zM16 14c0-7 5-10 11-10 0 4-3 11-11 10z" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.5"/>',
    shroom: '<path d="M5 16a11 9 0 0 1 22 0z" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.5"/><rect x="13" y="16" width="6" height="10" rx="2" fill="#efe4c8" stroke="#1a120a" stroke-width="1.5"/><circle cx="11" cy="12" r="2" fill="#fff8"/>',
    seed: '<ellipse cx="11" cy="18" rx="4" ry="6" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.3"/><ellipse cx="20" cy="14" rx="4" ry="6" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.3"/><ellipse cx="18" cy="24" rx="4" ry="5" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.3"/>',
    gem: '<path d="M16 4l9 8-9 16-9-16z" fill="' + c1 + '" stroke="#1a120a" stroke-width="1.5"/><path d="M7 12h18M16 4l-4 8 4 16 4-16z" stroke="#fff6" fill="none"/>' }[sh] || '';
  return '<svg class="ico" viewBox="0 0 32 32" aria-hidden="true">' + g + '</svg>';
}
let chestSel = null, chestTab = 'use';
// チェストから開ける画面の切り替え(アイテム・装備・宝石・見た目・錬金)
// チェスト・装備・見た目・錬金の見出し: どの画面も同じ形(見出し・タブ・閉じる を1行に)にして、タブの位置がずれないように
// チェストのタブは アイテム・装備・重ね着 だけ(錬金は錬金台、見た目は自宅で。持ち主の希望)
const soloHead = title => '<div class="shd"><h2 class="wide">' + title + '</h2><div class="tabs hub"></div><button class="btn sub2" data-act="close">閉じる</button></div>';
// 武器の種類を変えたら武器の重ね着は消える(持ち主の希望)
const dropLayerW = st => { if (st.layer && st.layer.w && typeOf(st.layer.w) !== typeOf(st.equip.w)) delete st.layer.w; };
const hubHead = (title, cur) => '<div class="shd"><h2>' + title + '</h2>' + hubTabs(cur) + '<button class="btn sub2" data-act="close">閉じる</button></div>';
const hubTabs = cur => '<div class="tabs hub">' + [['chest', 'アイテム'], ['equipp', '装備'], ['layer', '重ね着']].map(([a, n]) => '<button class="tab' + (cur === a ? ' on' : '') + '" data-act="' + a + '">' + n + '</button>').join('') + '</div>';
// 装備画面: 左にキャラの絵、真ん中に部位ごとの今の装備(武器・手・体・腰・足・宝石)、右に選んだ部位の持ち物一覧。クリックで付け替え
// 宝石: 右の一覧で宝石を選ぶと、はめられる空きスロットが光る。光ったスロットを押すとはまる。はまっている宝石を押すと外れる
let eqTab = 'w', gemPick = null, eqWType = null;
// 装備のアイコン(武器は武器の絵、防具は部位の絵)
const gearIcon = it => { const src = isW(it) ? 'assets/gear/' + it.id + '.png' : 'assets/armor/' + it.id + '/' + ({ g: 'fore', b: 'torso', k: 'waist', f: 'shin' }[it.slot]) + '.png'; return '<span class="gico' + (isW(it) ? ' w' : '') + '"><img src="' + src + '" alt="" onerror="this.remove()">' + (isW(it) ? '<img class="wbadge" src="assets/ui/wi_' + typeOf(it.id) + '.png" alt="">' : '') + '</span>'; };
const wti = id => '<img class="wti" src="assets/ui/wi_' + id + '.png" alt="">'; // 武器の種類のアイコン
// 装備の宝石スロット(◇空き / ◆はまっている)と、はめられる宝石の一覧。鍛冶屋(from='sm')と装備(from='eq')で同じ物を使う
function socksHTML(st, id, from) { const n = slotsOf(id), arr = st.sock[id] || []; return n ? Array.from({ length: n }, (_, i) => { const g = st.gems.find(x => x.u === arr[i]);
  return '<button class="sock' + (g ? ' full' : '') + (gemPick && !g ? ' glow' : '') + '" data-sock="' + id + '" data-i="' + i + '" data-from="' + from + '" data-tip="' + (g ? gemTip(g) + '\n(押すと外す)' : '空きスロット') + '"' + (g ? ' style="--c:' + RARITY[g.r - 1].color + '"' : '') + '>' + (g ? (RARITY[g.r - 1].ab || '◆') : '◇') + '</button>'; }).join('') : '<small class="nos">スロットなし</small>'; }
// 左の列: 上半分にハンター(左上の「立ち」「攻撃」で動きをくり返す)、下半分にくわしい情報。高さは半分ずつで固定
const pvCol = (info, trial) => '<div class="pvcol split"><div class="pvtop"><div class="pvbtns">' + [['idle', '立ち'], ['atk', '攻撃']].map(([k, n]) => '<button class="tab' + (pvAnim === k ? ' on' : '') + '" data-pva="' + k + '">' + n + '</button>').join('') + '</div><canvas id="pv" class="pv" width="300" height="300" aria-label="見た目のプレビュー"></canvas>' + (trial ? '<p class="trial">試しに着ています</p>' : '') + '</div><div class="pvbot">' + info + '</div></div>';
// 装備の頭: 絵の下に宝石スロット(絵の幅の中。持っていない物も同じ形)と「空きスロット」、右に名前と数値、いちばん右にボタン
const gearHead = (st, it, lv, from, statHTML, btns) => { const own = st.owned.includes(it.id), n = slotsOf(it.id), arr = st.sock[it.id] || [], empty = n - arr.slice(0, n).filter(Boolean).length;
  // ここでは見るだけ(はめ外しはチェストの「装備」の宝石タブ: 持ち主の希望)
  const socks = Array.from({ length: n }, (_, i) => { const g = own && arr[i] ? st.gems.find(x => x.u === arr[i]) : null; return g ? '<span class="sock full" style="--c:' + RARITY[g.r - 1].color + '" data-tip="' + gemTip(g) + '">' + (RARITY[g.r - 1].ab || '◆') + '</span>' : '<span class="sock">◇</span>'; }).join('');
  return '<div class="ghead"><div class="gimg">' + gearIcon(it) + (n ? '<div class="socks big">' + socks + '</div><small class="free">空きスロット ' + (own ? empty : n) + '</small>' : '<small class="free">スロットなし</small>') + '</div>' +
    '<div class="gtx"><b>' + esc(it.name) + (lv ? ' <span class="lv">+' + lv + '</span>' : '') + '</b><small>' + (isW(it) ? TYPES.find(t => t.id === it.type).name : SLOTS.find(x => x.k === it.slot).name) + '</small><dl class="sdl">' + statHTML + '</dl></div>' +
    '<div class="gact">' + btns + '</div></div>'; };
function gemPickHTML(st, from) {
  const used = new Set(Object.values(st.sock).flat().filter(Boolean)), gs = st.gems.filter(g => !used.has(g.u)).sort((a, b) => b.r - a.r || a.s.localeCompare(b.s));
  return '<h4>はめる宝石' + (gemPick ? '(光ったスロットを押す)' : '(選んでからスロットを押す。◆を押すと外れる)') + '</h4>' +
    (gs.length ? rTabs(gs, 'pk', from) + gemGrid(gs, g => gemBtn(g, (gemPick === g.u ? 'on' : '') + ' mini', 'data-gpick="' + g.u + '" data-from="' + from + '"')) : '<p class="note">はめられる宝石がありません(宝石鑑定士で鑑定しよう)</p>');
}
// 装備(チェストの中): 鍛冶屋と同じ見た目。左に自分(押した装備を試しに着る)と選んだ装備のくわしい情報、右に持っている装備のカード
let eqSel = null, eqSkPop = false;
function equipPanel() {
  const st = data().stats;
  const used = new Set(Object.values(st.sock).flat().filter(Boolean)), sk = skillsOf(st);
  const NAMES = { w: '武器', g: '手', b: '体', k: '腰', f: '足' };
  const statOf = (it, lv) => isW(it) ? TYPES.find(t => t.id === it.type).name + ' / 攻撃 ×' + atkOf(it, lv).toFixed(2) + (it.elem ? ' / ' + ELN[it.elem[0]] + ' ' + it.elem[1] : '') + (it.stat ? ' / ' + ELN[it.stat[0]] + ' ' + it.stat[1] : '') : '防御 +' + (defOf(it, lv) * 100).toFixed(1) + '%';
  const socksOf = id => socksHTML(st, id, 'eq');
  const slotRow = k => { const id = st.equip[k], it = gear(id), lv = st.lv[id] || 0;
    return '<div class="eqslot"><div class="eqhead"><span class="lab">' + NAMES[k] + gearIcon(it) + '</span><b>' + esc(it.name) + (lv ? ' <span class="lv">+' + lv + '</span>' : '') + '</b><small>' + statOf(it, lv) + '</small></div><div class="socks">' + socksOf(id) + '</div></div>'; };
  const skills = Object.entries(sk).map(([id, lv]) => '<li style="border-color:' + skill(id).color + '" data-tip="' + esc(skill(id).name + ' Lv' + lv + '\n' + skill(id).desc + '\n合計: ' + skillTotal(id, lv)) + '">' + esc(skill(id).name) + ' Lv' + lv + '</li>').join(''); // マウスを乗せる(スマホは長押し)と説明
  const tabs = [['w', '武器'], ['g', '手'], ['b', '体'], ['k', '腰'], ['f', '足'], ['gem', '宝石'], ['preset', 'プリセット']];
  const isGear = !['gem', 'preset'].includes(eqTab);
  let right, it = null;
  if (eqTab === 'preset') { // 装備のプリセット: 今の装備(宝石も)を名前をつけて保存し、ワンタッチで呼び出す
    const ps = st.presets;
    right = '<div class="cin"><input id="pname" maxlength="16" placeholder="プリセットの名前" aria-label="プリセットの名前"><button class="sbtn" data-pre="save">今の装備を保存</button></div>' +
      '<p class="note">保存は最大100件(今 ' + ps.filter(Boolean).length + ' 件)。名前の欄に入れてから「名前を変える」を押すと付け直せます</p><ul class="list one">' +
      (ps.some(Boolean) ? ps.map((p, i) => p ? '<li class="gear"><div class="eqtx"><b>' + esc(p.n || 'プリセット' + (i + 1)) + '</b><small>' + ['w', 'g', 'b', 'k', 'f'].map(k => p.e[k] ? esc(gear(p.e[k]).name) : '—').join(' / ') + '</small></div><div class="bcol"><button class="sbtn" data-pre="load" data-i="' + i + '">呼び出す</button><button class="sbtn" data-pre="over" data-i="' + i + '">上書き</button><button class="sbtn" data-pre="name" data-i="' + i + '">名前を変える</button><button class="sbtn" data-pre="del" data-i="' + i + '">消す</button></div></li>' : '').join('') : '<li class="note">まだありません</li>') + '</ul>';
  } else if (eqTab === 'gem') {
    const cur = u => { const o = gemOn(st, u); return o ? (o.cur ? 0 : 1) : 2; }; // 今の装備にはまっている宝石 → ほかの装備 → はまっていない宝石 の順
    const gs = st.gems.slice().sort((a, b) => cur(a.u) - cur(b.u) || b.r - a.r || a.s.localeCompare(b.s));
    right = '<p class="note">' + (gemPick ? '光っているスロット(◇)を押すと、はめられます' : '下の宝石を選んでから、光ったスロットを押してはめます。はまっている宝石(◆)を押すと外れます') + '</p>' +
      '<div class="eqgems">' + ['w', 'g', 'b', 'k', 'f'].map(slotRow).join('') + '</div>' +
      (gs.length ? rTabs(gs, 'eq') + gemGrid(gs, g => gemBtn(g, (gemPick === g.u ? 'on' : '') + (used.has(g.u) ? ' used' : '') + (cur(g.u) === 0 ? ' curg' : ''), 'data-gpick="' + g.u + '"', false, gemOnTail(st, g.u))) : '<p class="note">宝石を持っていません。宝石鑑定士で鑑定しよう</p>');
  } else {
    const wt = eqWType || gear(st.equip.w).type;
    const list = (eqTab === 'w' ? WEAPONS.filter(w => w.type === wt) : ARMORS.filter(a => a.slot === eqTab)).filter(x => st.owned.includes(x.id));
    if (eqSel && !list.some(x => x.id === eqSel)) eqSel = null; // 初めは何も選ばない(左下に今の装備は出さない)
    it = eqSel ? gear(eqSel) : null;
    const card = x => { const lv = st.lv[x.id] || 0, eq = st.equip[eqTab] === x.id;
      return '<li><button class="scard ' + (eq ? 'eq' : 'own') + (x.id === eqSel ? ' sel' : '') + '" data-eqtry="' + x.id + '">' + gearIcon(x) + '<span class="eqtx"><b>' + esc(x.name) + (lv ? ' <span class="lv">+' + lv + '</span>' : '') + '</b><small>' + cardStat(x, lv) + '</small><span class="st">' + (eq ? '装備中' : x.id === eqSel ? 'もう一度押すと装備' : '持っている') + '</span></span>' + cardSlot(x) + '</button></li>'; };
    right = (eqTab === 'w' ? '<div class="tabs sub wt">' + TYPES.map(t => '<button class="tab' + (t.id === wt ? ' on' : '') + '" data-ewt="' + t.id + '">' + wti(t.id) + t.name + '</button>').join('') + '</div>' : '') +
      '<p class="note">押すと左のハンターに試しに着せられます。もう一度押すと装備します</p>' + (list.length ? '<ul class="sgrid">' + list.map(card).join('') + '</ul>' : '<p class="note">この種類の装備を持っていません</p>');
  }
  // 左: 選んだ装備のくわしい情報(今の装備とくらべた差・宝石スロット・装備する)。宝石とプリセットのときは今の合計
  let info;
  if (it) {
    const slot = isW(it) ? 'w' : it.slot, lv = st.lv[it.id] || 0, cur = gear(st.equip[slot]), clv = st.lv[cur.id] || 0, eq = cur.id === it.id;
    const cmp = (a, b, f) => { const d = a - b; return f(a) + (eq ? '' : d > 1e-6 ? ' <span class="upv">▲' + f(d) + '</span>' : d < -1e-6 ? ' <span class="dnv">▼' + f(-d) + '</span>' : ''); };
    const stat = isW(it) ? '<dt>攻撃</dt><dd>×' + cmp(atkOf(it, lv), atkOf(cur, clv), v => v.toFixed(2)) + '</dd>' + (it.elem ? '<dt>属性</dt><dd>' + ELN[it.elem[0]] + ' ' + it.elem[1] + '</dd>' : '') + (it.stat ? '<dt>状態異常</dt><dd>' + ELN[it.stat[0]] + ' ' + it.stat[1] + '</dd>' : '')
      : '<dt>防御</dt><dd>+' + cmp(defOf(it, lv) * 100, defOf(cur, clv) * 100, v => v.toFixed(1) + '%') + '</dd>' + armorSkHTML(it);
    info = '<div class="sinfo">' + gearHead(st, it, lv, 'eq', stat, eq ? '<span class="tag">装備中</span>' : '<button class="sbtn key" data-equip="' + it.id + '" data-from="eq">装備</button>') +
      '</div>';
  } else if (eqTab === 'gem') info = '<div class="sinfo"><h4 class="lh">発動中のスキル</h4>' + (skills ? '<ul class="chips">' + skills + '</ul>' : '<p class="note">まだありません</p>') + '</div>'; // 宝石タブ: 左下にスキルの一覧
  else info = '<div class="sinfo"><dl class="sdl"><dt>攻撃</dt><dd>×' + atkOf(gear(st.equip.w), st.lv[st.equip.w]).toFixed(2) + '</dd><dt>防御</dt><dd>' + Math.round(totalDef(st) * 100) + '%</dd></dl>' +
    '<p class="note">右の装備を押すと、くわしい情報が見られます。もう一度押すと装備します</p></div>';
  info = '<button class="sbtn skbtn" data-skpop="1">スキル</button>' + info; // スキルボタンは左下の欄の左上
  // スキルのボタン: 発動中のスキルと、今の武器の技を一覧で見せる
  const mv = (CTRL[gear(st.equip.w).type] || []).map(([k, d]) => '<li><b>' + esc(cname(k)) + '</b><span>' + esc(d) + '</span></li>').join('');
  const pop = eqSkPop ? '<div class="skpop"><div class="skbox"><div class="shd"><h3>スキルと技</h3><button class="btn sub2" data-skpop="0">閉じる</button></div><h4>発動中のスキル</h4>' + (skills ? '<ul class="chips">' + skills + '</ul>' : '<p class="note">まだありません(宝石をはめると発動します)</p>') +
    '<h4>装備している技(' + esc(TYPES.find(t => t.id === gear(st.equip.w).type).name) + ')</h4><ul class="mvlist">' + mv + '</ul></div></div>' : '';
  const trial = it && st.equip[isW(it) ? 'w' : it.slot] !== it.id;
  show(hubHead('装備', 'equipp') + '<div class="smwrap">' + pvCol(info, trial) +
    '<div class="smlist"><div class="tabs">' + tabs.map(([k, n]) => '<button class="tab' + (eqTab === k ? ' on' : '') + '" data-eqtab="' + k + '">' + n + '</button>').join('') + '</div>' + right + '</div></div>' + pop);
  if (trial) { const g = gearOf(st); g[isW(it) ? 'w' : it.slot] = it.id; if (isW(it)) g.wl = st.lv[it.id] || 0; drawPreview(g); } else drawPreview();
}
function chestPanel() {
  const st = data().stats, items = data().items, pk = Object.keys(st.pouch).filter(k => st.pouch[k] > 0);
  const cell = (n, c, where) => '<button class="cell' + (chestSel && chestSel.n === n && chestSel.w === where ? ' on' : '') + '" data-cell="' + esc(n) + '" data-w="' + where + '" title="' + esc(n) + '">' + iconHTML(n) + '<b>' + c + '</b></button>';
  const pouch = pk.map(n => cell(n, st.pouch[n], 'pouch')).join('') + '<span class="cell empty"></span>'.repeat(Math.max(0, POUCH_SLOTS - pk.length));
  const order = n => ({ use: 0, farm: 1, seed: 2, gem: 3, mat: 4 }[itemInfo(n).cat] ?? 5);
  const ck = Object.keys(items).filter(n => items[n] > 0 && (chestTab === 'farm' ? ['farm', 'seed'].includes(itemInfo(n).cat) : itemInfo(n).cat === chestTab)).sort((a, b) => order(a) - order(b));
  let info = '<p class="note">マスを選ぶと、くわしく見たり移したりできます</p>';
  if (chestSel) {
    const n = chestSel.n, it = itemInfo(n), inC = items[n] || 0, inP = st.pouch[n] || 0, room = it.cat === 'use' ? Math.max(0, it.max - inP) : 0;
    const full = !inP && pk.length >= POUCH_SLOTS;
    info = '<div class="irow">' + iconHTML(n) + '<div><b>' + esc(n) + '</b><br><small>' + esc(it.desc || '') + '</small><br><small>チェスト ' + inC + (it.cat === 'mat' ? (matFrom(n) ? ' ・ ' + matFrom(n).replace(/\n/g, ' ・ ') : '') : ' / 手持ち ' + inP) + (it.cat === 'use' ? '(上限 ' + it.max + ')' : '') + '</small></div></div>' +
      (it.cat !== 'use' ? '<p class="note">' + (it.cat === 'seed' ? '農場の畑に植えて使います' : it.cat === 'farm' ? '錬金の材料です(チェストから直接使います)' : '素材は手持ちに入れられません(チェストから直接使います)') + '</p>' :
        chestSel.w === 'chest' ? '<div class="row"><button class="sbtn" data-mv="in" data-n="1"' + (inC && room && !full ? '' : ' disabled') + '>手持ちへ1個</button><button class="sbtn" data-mv="in" data-n="99"' + (inC && room && !full ? '' : ' disabled') + '>上限まで</button></div>'
          : '<div class="row"><button class="sbtn" data-mv="out" data-n="1">チェストへ1個</button><button class="sbtn" data-mv="out" data-n="99">全部チェストへ</button></div>');
  }
  // 上の段: 左に手持ち(5マス×2段)、右の空いた所に持ち物のプリセット
  // 画面の中にぴったり収める(スクロールしない): 上=手持ちとプリセット、真ん中=チェスト(入るだけのマス数で1ページ)、下=説明
  show(hubHead('アイテム', 'chest') + '<div class="chestp"><div class="ptop"><div class="pleft"><h3 class="lh">手持ち ' + pk.length + '/' + POUCH_SLOTS + '</h3><div class="grid g5">' + pouch + '</div></div><div class="pright">' + itemPresetHTML(st) + '</div></div>' +
    '<div class="chd"><h3>チェスト</h3><div class="tabs sub">' + [['use', '消耗品'], ['mat', '素材'], ['farm', '農場'], ['gem', '宝石']].map(([k, n]) => '<button class="tab' + (chestTab === k ? ' on' : '') + '" data-ctab="' + k + '">' + n + '</button>').join('') + '</div></div>' +
    '<div class="cwrap">' + chestGrid(ck, n => cell(n, items[n], 'chest')) + '</div>' +
    '<div class="iinfo">' + info + '</div></div>');
  // 真ん中の欄に入るマス数を測って、違っていたら描き直す
  const w = document.querySelector('.cwrap'), c0 = document.querySelector('.cgrid .cell');
  if (w && !chestPanel.fit) { const r = w.getBoundingClientRect(), z = r.width / (w.clientWidth || 1) || 1, cs = (c0 ? c0.getBoundingClientRect().width : 52 * z) + 6 * z; // 画面の拡大率(zoom)もそろえて測る
    const cols = Math.max(4, Math.floor((r.width - 80 * z) / cs)), rows = Math.max(1, Math.floor((r.height + 6 * z) / cs)), per = cols * rows;
    if (per !== CHEST_PER || cols !== chestCols) { CHEST_PER = per; chestCols = cols; chestPanel.fit = 1; try { chestPanel(); } finally { chestPanel.fit = 0; } } }
}
// チェストの中身は1ページ 12×3 マスで固定(スクロールしない)。多いときは ◀ ▶ でページを変える
let chestPage = 0, CHEST_PER = 36, chestCols = 12; // 1ページのマス数は画面に合わせて決める(chestPanel)
function chestGrid(ck, cellFn) { const pages = Math.max(1, Math.ceil(ck.length / CHEST_PER)); chestPage = Math.min(chestPage, pages - 1);
  return '<div class="cgrid"><div class="grid g12" style="grid-template-columns:repeat(' + chestCols + ',var(--cs))">' + (ck.length ? ck.slice(chestPage * CHEST_PER, (chestPage + 1) * CHEST_PER).map(cellFn).join('') : '<p class="note">空っぽです</p>') + '</div>' +
    (pages > 1 ? '<div class="cpage"><button class="sbtn" data-cpage="-1"' + (chestPage ? '' : ' disabled') + '>◀</button><span>' + (chestPage + 1) + ' / ' + pages + '</span><button class="sbtn" data-cpage="1"' + (chestPage < pages - 1 ? '' : ' disabled') + '>▶</button></div>' : '') + '</div>'; }
// 持ち物のプリセット(10件): 今の手持ちを保存 / 呼び出すと手持ちを全部チェストに戻してから、そろえ直す
function itemPresetHTML(st) {
  return '<h3>持ち物のプリセット</h3><div class="cin"><input id="ipname" maxlength="16" placeholder="プリセットの名前" aria-label="持ち物のプリセットの名前"></div><div class="ipre">' +
    Array.from({ length: 10 }, (_, i) => { const p = st.ipresets[i];
      return '<div class="ipslot">' + (p ? '<b>' + esc(p.n || '持ち物' + (i + 1)) + '</b><small>' + esc(Object.entries(p.it).map(([n, c]) => n + '×' + c).join(' ')) + '</small><div class="row"><button class="sbtn" data-ipre="load" data-i="' + i + '">呼び出す</button><button class="sbtn" data-ipre="save" data-i="' + i + '">上書き</button><button class="sbtn" data-ipre="del" data-i="' + i + '">消す</button></div>'
        : '<b>空き ' + (i + 1) + '</b><div class="row"><button class="sbtn" data-ipre="save" data-i="' + i + '">今の手持ちを保存</button></div>') + '</div>'; }).join('') + '</div>';
}
function homePanel() {
  const st = data().stats, it = Object.entries(data().items);
  show(soloHead('自宅(見た目)') + '<div class="cols"><div class="pvcol homepv"><canvas id="pv" class="pv big" width="360" height="600" aria-label="見た目のプレビュー"></canvas></div><div><h3>ハンターの名前</h3><div class="cin"><input id="hn" maxlength="12" value="' + esc(hname()) + '" aria-label="名前"><button class="sbtn" data-act="savename">変更</button></div>' +
    '<h3>見た目</h3>' +
    '<div class="seg">' + SEXES.map(x => '<button class="tab' + (st.ap.s === x.id ? ' on' : '') + '" data-sex="' + x.id + '">' + x.name + '</button>').join('') + '</div>' +
    '<div class="seg">' + HAIRS.map(x => '<button class="tab' + (st.ap.h === x.id ? ' on' : '') + '" data-hair="' + x.id + '">' + x.name + '</button>').join('') + '</div>' +
    '<div class="seg">' + HAIR_COLORS.map(c => '<button class="sw' + (st.ap.c === c ? ' on' : '') + '" data-hc="' + c + '" style="--c:' + c + '" aria-label="髪の色 ' + c + '"></button>').join('') + '</div>' +
    '<h3>装備</h3><ul class="chips">' + ['w', 'g', 'b', 'k', 'f'].map(k => { const it = gear(st.equip[k]), lv = st.lv[it.id] || 0; return '<li>' + (k === 'w' ? '武器' : SLOTS.find(x => x.k === k).name) + ':' + esc(it.name) + (lv ? ' +' + lv : '') + '</li>'; }).join('') + '</ul><p class="note">作成・変更・強化は鍛冶屋で</p>' +
    '<div class="row" style="margin:8px 0"><button class="sbtn" data-act="book">モンスター図鑑</button></div>' +
    '<p class="note">所持金 ' + st.zenny + ' G</p></div></div>');
  drawPreview();
}
// 自宅のプレビュー(本物と同じ描き方で、少し大きく)
// マルチ: ほかのプレイヤーの装備を見る(右クリック・スマホは長押し)
function inspectAt(wx, wy) {
  const r = scene === 'hunt' ? huntRemoteAt(wx, wy) : isTown() ? townRemoteAt(wx, wy) : null;
  if (!r) return false;
  inspR = r; inspTab = 'eq'; inspDraw(); return true;
}
// 調べる画面: 「装備」タブは本当の装備、「重ね着」タブは見た目(重ね着がなければ同じ)
let inspR = null, inspTab = 'eq';
function inspDraw() { const r = inspR; if (!r) return;
  const lk0 = r.look, lk = inspTab === 'eq' && lk0.e ? { ...lk0.e, ap: lk0.ap } : lk0, w = gear(lk.w), row = (lab, it, ex) => '<li class="gear"><span class="ilab">' + lab + '</span>' + (it ? gearIcon(it) + '<b>' + esc(it.name) + (ex || '') + '</b>' : '<b>なし</b>') + '</li>';
  show('<div class="shd"><h2 class="wide">' + esc(r.name) + ' の装備</h2><div class="tabs hub">' + [['eq', '装備'], ['ly', '重ね着']].map(([k, n]) => '<button class="tab' + (inspTab === k ? ' on' : '') + '" data-insp="' + k + '">' + n + '</button>').join('') + '</div><button class="btn sub2" data-act="close">閉じる</button></div><div class="smwrap insp"><canvas id="ipv" width="300" height="340"></canvas><ul class="list">'
    + row('武器', w, w ? ' <small>' + esc((TYPES.find(t => t.id === typeOf(w.id)) || {}).name || '') + (lk.wl ? ' +' + lk.wl : '') + '</small>' : '')
    + SLOTS.map(sl => row(sl.name, gear(lk[sl.k]))).join('') + '</ul></div>');
  const c = $('ipv');
  if (c) { const g = c.getContext('2d'), back = useCtx(g); try { setEdge(settings.edge.ally); g.translate(c.width / 2 + 25, c.height - 20); g.scale(2.4, 2.4); drawHunter(0, 0, { face: -1, act: null, moving: false, walk: 0 }, lk); } catch (e) {} finally { back(); } }
}
// スマホ: 画面の人を長押し
{ let lp = null;
  cv.addEventListener('touchstart', e => { const t = e.touches[0]; if (e.touches.length !== 1 || !t) { lp = null; return; } const rc = cv.getBoundingClientRect(), sx = (t.clientX - rc.left) * V.w / rc.width, sy = (t.clientY - rc.top) * V.h / rc.height;
    lp = { x: t.clientX, y: t.clientY, id: setTimeout(() => { if (!lp || !ov.hidden) return; const m = { x: cam.x + sx / V.zoom, y: (cam.y + sy / V.zoom) / YS }; if (inspectAt(m.x, m.y)) sfx('tick'); lp = null; }, 550) }; }, { passive: true });
  const cancel = e => { if (!lp) return; const t = e.touches && e.touches[0]; if (e.type === 'touchmove' && t && Math.hypot(t.clientX - lp.x, t.clientY - lp.y) < 14) return; clearTimeout(lp.id); lp = null; };
  cv.addEventListener('touchmove', cancel, { passive: true }); cv.addEventListener('touchend', cancel); cv.addEventListener('touchcancel', cancel);
}
// 左上の「立ち」「攻撃」: 攻撃は今の武器の左クリックの連撃をくり返す(操作方法の CTRL の1行目)
let pvAnim = 'idle', pvTrial = null, pvT0 = 0, pvRaf = 0;
function drawPreview(trial) { pvTrial = trial || null; if (!pvT0) pvT0 = performance.now(); pvFrame(); } // タブを押しても動きを最初からにしない
function pvFrame() { cancelAnimationFrame(pvRaf); pvRaf = 0; setEdge(settings.edge.me);
  const c = $('pv'); if (!c) return;
  const g = c.getContext('2d'), st = data().stats, back = useCtx(g), look = lookOf(st.ap, pvTrial || gearOf(st));
  const anim = pvAnim === 'atk' && c.closest('.split');
  if (anim) { // 攻撃: 狩りと同じ仕組みで本物の連撃を動かす(hunt.js の demo*)
    const key = JSON.stringify(look); if (pvFrame.key !== key) { pvFrame.key = key; demoStart(look, typeOf(look.w), (CTRL[typeOf(look.w)] || CTRL.gs)[0][2], -1, true); pvFrame.last = performance.now(); }
    back(); const now = performance.now(); try { demoFrame(c, (now - pvFrame.last) / 1000); } catch (e) {} pvFrame.last = now;
    pvRaf = requestAnimationFrame(pvFrame); return; }
  pvFrame.key = null;
  const act = null;
  try {
    g.clearRect(0, 0, c.width, c.height);
    // ハンターは四角い欄の真ん中に(体の高さ約120の中心を欄の中心へ。持ち主の希望)
    g.save(); const split = !!c.closest('.split'), big = c.width > 260, home = !!c.closest('.homepv'), sc = home ? (c.height - 60) / 130 : split ? c.height / 150 : big ? 2.9 : 1.9;
    if (home || split) g.translate(c.width / 2 + 6 * sc, c.height / 2 + 58 * sc); else g.translate(c.width / 2, c.height - 22); g.scale(sc, sc);
    drawHunter(0, 0, { face: -1, act, moving: false, walk: 0 }, look);
    g.restore();
  } finally { back(); }
  if (anim) pvRaf = requestAnimationFrame(pvFrame);
}
// 受けられるクエスト: 今のHRまでの普通のクエストと、条件を満たした今のHRの緊急クエスト(終わった緊急クエストは出さない)
// クエストの種類のタブ(2.20): 通常(緊急も)・上級・超級。受けられる物がある種類だけ出す
let qTab = 'n';
const qKind = q => /【超級】/.test(q.name || '') ? 'x' : /【上級】/.test(q.name || '') ? 'h' : 'n';
function qTabs(list) { const ks = [['n', '通常'], ['h', '上級'], ['x', '超級']].filter(([k]) => list.some(q => qKind(q) === k)); if (!ks.some(([k]) => k === qTab)) qTab = 'n';
  return { html: ks.length > 1 ? '<div class="tabs">' + ks.map(([k, n]) => '<button class="tab' + (qTab === k ? ' on' : '') + '" data-qtab="' + k + '">' + n + '</button>').join('') + '</div>' : '', list: list.filter(q => qKind(q) === qTab) }; }
const questOpen = (q, st) => q.rank <= st.hr && (!q.urgent || q.rank === st.hr && st.hn >= URGENT_NEED);
// クエストのカード: 左にモンスターの絵、名前・ランク・★・報酬、説明(依頼受付と掲示板で同じ形: 2.22)
const questCard = (q, btn) => '<li class="gear qcard' + (q.urgent ? ' urgent' : '') + '">' + (q.monster ? '<img class="qpic" src="' + monPic(q.monster, q.tint) + '" alt="">' : '') + '<div class="qtx"><b>' + (q.urgent ? '<span class="utag">緊急</span>' : '') + esc(q.name.replace(/^【(緊急|上級|超級)】/, '')) + '</b><small>HR' + q.rank + ' <i>★' + q.stars + '</i>' + (q.monster ? ' 報酬 ' + q.reward + ' G' + (data().stats.book[q.monster] && data().stats.book[q.monster].hunts ? '' : ' <em>未討伐</em>') : '') + '</small><span class="qd">' + esc(q.desc) + '</span></div>' + btn + '</li>';
const questHead = (title, sub, tabs, board) => '<div class="shd"><h2 class="wide"' + (board ? ' data-board="1"' : '') + '>' + title + '</h2>' + tabs.replace('class="tabs"', 'class="tabs hub"') + '<p class="sub">' + sub + '</p><button class="btn sub2" data-act="close">閉じる</button></div>';
function questPanel(multi) {
  if (multi && net) return boardPanel();
  const st = data().stats, need = Math.max(0, URGENT_NEED - st.hn), list = QUESTS.filter(q => questOpen(q, st)).sort((a, b) => (b.urgent | 0) - (a.urgent | 0) || b.rank - a.rank);
  const qli = q => questCard(q, q.monster ? '<button class="sbtn" data-quest="' + q.id + '">出発</button>' : '<span class="tag">準備中</span>');
  const rk = '<div class="hrbar"><b>ハンターランク ' + st.hr + '</b><span>' + (QUESTS.some(q => q.urgent && q.rank === st.hr) ? (need ? 'HR' + st.hr + 'のクエストをあと ' + need + ' 回クリアすると、緊急クエスト(' + esc(RANK_BOSS[st.hr] || '') + ')が出ます' : '緊急クエストが出ています! クリアするとランクが上がります') : 'いちばん上のランクです') + '</span><i style="--p:' + Math.min(1, st.hn / URGENT_NEED) + '"></i></div>';
  const qt = qTabs(list); show(questHead(multi ? '依頼掲示板' : '依頼受付', '「どのクエストに行きますか?」', qt.html) + rk + '<ul class="list quests">' + qt.list.map(qli).join('') + '</ul>');
}
function hallMenu() {
  show('<h2>ギルド酒場</h2><p class="sub">仲間と集まって一緒に狩りへ(最大' + MAX_PLAYERS + '人)</p>' +
    '<button class="btn" data-act="host">部屋を作る</button>' +
    '<h3>部屋番号で参加</h3><div class="cin"><input id="code" maxlength="4" placeholder="例: K7QX" autocapitalize="characters" aria-label="部屋番号"><button class="sbtn" data-act="join">参加</button></div>' +
    roomsHTML() +
    '<p class="note">プレイヤー同士のブラウザを直接つなぎます。一部のネット環境(会社・学校など)ではつながらないことがあります。</p>' +
    '<button class="btn sub2" data-act="close">やめる</button>');
}
function roomsHTML() {
  const rs = data().stats.rooms; if (!rs.length) return '';
  const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'さっき' : m < 60 ? m + '分前' : m < 1440 ? Math.round(m / 60) + '時間前' : Math.round(m / 1440) + '日前'; };
  return '<h3>最近の部屋</h3><ul class="list">' + rs.map(r => '<li class="gear"><div><b class="code">' + esc(r.code) + '</b> <small>' + ago(r.at) + (r.host ? '・自分が作った部屋' : '・参加した部屋') + '</small></div>' +
    '<div class="bcol"><button class="sbtn" data-rejoin="' + esc(r.code) + '">' + (r.host ? 'この番号で作る' : '入る') + '</button>' + (r.host ? '<button class="sbtn key" data-rejoin="' + esc(r.code) + '" data-asguest="1">入る</button>' : '') + '</div></li>').join('') + '</ul>';
}
// 操作方法: 武器ごとのタブ。技を押すと、その技の動きを左でくり返し見せる(動く絵)
const CTRL = {
  gs: [['左クリック', '大振り(2連)', [['gs1'], ['gs2']]], ['左長押し → 離す', '溜め斬り(3段階。溜まった瞬間に離すと強い)', [['gsC', 1.5], ['gsR', 0, { lv: 3 }]]], ['右クリック', 'ガード(合わせるとジャストガード)', [['jg', 1.2]]], ['右を押したまま左', '相殺斬り(敵の攻撃を弾いて斬る)', [['gsO']]]],
  db: [['左クリック', '連続斬り', [['db1'], ['db2'], ['db3'], ['db4']]], ['右クリック', '踏み込み斬り', [['dbD']]], ['左長押し', '十連乱舞(回避ストック2)', [['dbR']]], ['右長押し', '瞬影斬り(回避ストック1)', [['dbT']]]],
  kt: [['左クリック', '面・胴・突き・切り抜け', [['kt1'], ['kt2'], ['kt3'], ['kt4']]], ['右クリック', '踏み込み切り抜け', [['ktD']]], ['右長押し', '構え', [['ktK', 1.4]]], ['構え中に右', '受け流し → 斬り上げ(カウンター)', [['ktCt'], ['ktCs']]], ['構え中に左', '三連斬り', [['kt3s']]], ['左長押し', '納刀乱斬(カウンターストックを全部)', [['ktU']]]],
  ax: [['左クリック', '重い一撃', [['ax1']]], ['左長押し → 離す', '溜め叩き割り(5段階で範囲が広がる。溜め中も歩ける)', [['axC', 1.6], ['axR', 0, { lv: 4 }]]], ['右クリック', 'ガード(合わせるとジャストガード)', [['jg', 1.2]]], ['右を押したまま左', '相殺', [['axO']]]],
  mg: [['左クリック', '杖で3連撃(MPが回復)', [['mg1'], ['mg2'], ['mg3']]], ['右クリック', '火球', [['mgF']]], ['左長押し', '氷のブレス', [['mgI', 1.4]]], ['右長押し → 離す', '雷光', [['mgT', 1.1], ['mgB']]], ['右の最大溜め中に左', 'ヒール(MPが満タンのとき)', [['mgT', .6], ['mgH']]]],
  bw: [['左クリック', '射撃(連打で弱・中・強)', [['bw1'], ['bw2'], ['bw3']]], ['左長押し → 離す', 'チャージ(3段階で腰を落とす)→ 3連射。最大まで溜めると強い3連射 → 光の一閃を1回 → 後ろへ転がる', [['bwC', 1.5], ['bwV']]], ['右クリック', '飛び退き撃ち(低く滑って撃つ。合わせるとジャスト回避で回避ストック1個。スタミナ20)', [['bwB']]], ['右長押し', '光の一閃(回避ストックを全部使い、ストックの数だけ当たる)', [['bwL']]]],
  rp: [['左クリック', '突き', [['rp1'], ['rp2'], ['rp3']]], ['右クリック', '突進突き', [['rpD']]], ['右長押し', '飛び退いて戻り突き(バク転)', [['rpE']]], ['左長押し', '四方切り抜け(回避ストックの数だけ)', [['rpU']]]],
  sp: [['左クリック', '突き', [['sp1'], ['sp2'], ['sp3']]], ['右クリック', '槍投げ(戻るまで投げられない)', [['spT']]], ['左長押し', '連続突き', [['spR', 1.4]]], ['右長押し → 離す', '溜め投げ(当たると敵のもとへ飛ぶ)', [['spC', 1.3], ['spT']]], ['右の最大溜め中に左', '貫きの高速突進(出始めは相殺)', [['spC', .5], ['spX']]]],
};
// どの武器でも使う操作(押すと動きを見せる)
const CTRL_COMMON = [['回避', '回避(出始めは無敵。合わせるとジャスト回避)', [['roll', .55]]], ['左右を同時に長押し', '奥義(技ゲージが満タンのとき。スマホは奥義ボタン、コントローラーは LB)', [['ult', 2.6]]]];
// スマホでは、ボタンの名前で書く
const CTRL_TOUCH = { '左クリック': '攻撃ボタン', '左長押し': '攻撃を長押し', '左長押し → 離す': '攻撃を長押し → 離す', '右クリック': 'サブボタン', '右長押し': 'サブを長押し', '右長押し → 離す': 'サブを長押し → 離す', '右を押したまま左': 'サブを押したまま攻撃', '構え中に右': '構え中にサブ', '構え中に左': '構え中に攻撃', '右の最大溜め中に左': 'サブの最大溜め中に攻撃', '左右を同時に長押し': '奥義ボタン', '回避': '右側をすばやくなぞる' };
const cname = k => isTouch() && CTRL_TOUCH[k] || k;
let ctrlType = 'gs', ctrlSel = 0, ctrlRAF = 0;
function ctrlPanel() {
  const ty = TYPES.find(t => t.id === ctrlType), list = CTRL[ctrlType], all = [...list, ...CTRL_COMMON], cur = all[ctrlSel] || list[0];
  const bk = (id) => { const b = settings.bind[id]; return b ? [b.key, b.alt].filter(Boolean).map(codeName).join(' / ') : ''; };
  show('<div class="shd"><h2>操作方法</h2><div class="tabs hub">' + TYPES.map(t => '<button class="tab' + (t.id === ctrlType ? ' on' : '') + '" data-ctype="' + t.id + '">' + wti(t.id) + t.name + '</button>').join('') + '</div><button class="btn sub2" data-act="close">閉じる</button></div>' +
    '<div class="smwrap cwide"><div class="pvcol"><canvas id="cpv" class="pv big" width="600" height="460" aria-label="技の動き"></canvas><p class="trial">' + esc(cname(cur[0])) + ' : ' + esc(cur[1]) + '</p><p class="note">' + esc(ty.tip) + '</p></div>' +
    '<div class="smlist"><p class="note">技を押すと、左でその動きをくり返し見られます</p><ul class="list ctrl">' + list.map(([k, n], i) => '<li class="gear' + (i === ctrlSel ? ' sel' : '') + '"><button class="cmv" data-cmove="' + i + '"><b>' + esc(cname(k)) + '</b><span>' + esc(n) + '</span></button></li>').join('') +
    '</ul><h3>どの武器でも</h3><ul class="list ctrl">' + CTRL_COMMON.map(([k, n], i) => '<li class="gear' + (list.length + i === ctrlSel ? ' sel' : '') + '"><button class="cmv" data-cmove="' + (list.length + i) + '"><b>' + esc(isTouch() ? cname(k) : i === 0 ? bk('roll') || 'スペース' : k) + '</b><span>' + esc(n) + '</span></button></li>').join('') + '</ul></div></div>');
  ctrlAnim(cur[2]);
}
// 操作方法の動き: 樽を敵に見立てて、技が当たるところを見せる(当たるとエフェクト。守りの技は樽が小さな樽を投げてきて、それをジャストで受ける)
const CTRL_FX = { gs1: 'gs_down', gs2: 'gs_sweep', gsR: 'gs_down', gsO: 'gs_parry', kt1: 'kt_men', kt2: 'kt_do', kt3: 'kt_tsuki', kt4: 'kt_nuke', ktD: 'kt_nuke', ktCs: 'kt_age', kt3s: 'kt_do', ktU: 'kt_cross',
  db1: 'db_a', db2: 'db_b', db3: 'db_c', db4: 'db_spin', dbD: 'db_dash', dbR: 'db_spin', dbT: 'db_dash', ax1: 'ax_down', axR: 'ax_down', axO: 'ax_up', mg1: 'mg_hit', mg2: 'mg_hit', mg3: 'mg_hit', mgF: 'explode', mgB: 'mg_bolt', mgI: 'ice',
  bw1: 'bw_hit', bw2: 'bw_hit', bw3: 'bw_hit', bwV: 'bw_hit', bwB: 'bw_hit', bwL: 'issen', rp1: 'rp_thrust', rp2: 'rp_thrust', rp3: 'rp_big', rpD: 'rp_line', rpE: 'rp_thrust2', rpU: 'rp_line', sp1: 'sp_thrust', sp2: 'sp_thrust', sp3: 'sp_big', spR: 'sp_thrust', spX: 'sp_line', spT: 'sp_star' };
const CTRL_SPARK = { kt: 'kt_spark', db: 'db_spark', gs: 'gs_guard', ax: 'ax_guard', mg: 'mg_hit', bw: 'bw_hit', rp: 'rp_star', sp: 'sp_star' };
// 守りの技: 小さな樽が届く時刻(その技の中で)と、出る文字
const CTRL_JUST = { jg: [.1, 'ジャストガード!'], gsO: [.15, '相殺!'], axO: [.15, '相殺!'], spX: [.06, '相殺!'], ktCt: [.08, 'カウンター!'], roll: [.06, 'ジャスト回避!'], dbD: [.06, 'ジャスト回避!'], rpE: [.1, 'ジャスト回避!'], bwB: [.08, 'ジャスト回避!'] };
const CTRL_PROJ = { bw1: 'bw_a1', bw2: 'bw_a1', bw3: 'bw_a1', bwV: 'bw_a2', bwB: 'bw_a1', mgF: 'fireball', spT: 'sp_line' };
// 技の動きを見せる: 狩りと同じ仕組み(hunt.js の demo*)で、本物の動き・移動・当たり・エフェクト・ジャスト・奥義をそのまま動かす(持ち主の希望)
function ctrlAnim(seq) {
  cancelAnimationFrame(ctrlRAF);
  const st = data().stats, own = st.owned.filter(id => id.startsWith(ctrlType) && gear(id)).sort().pop() || (ctrlType + '0');
  const g0 = gearOf(st); g0.w = own; g0.wl = st.lv[own] || 0; const look = lookOf(st.ap, g0);
  const just = seq.findIndex(([k]) => CTRL_JUST[k]);
  pvFrame.key = null; demoStart(look, ctrlType, seq, just);
  let last = performance.now();
  const loop = now => { const c = $('cpv'); if (!c) { demoStop(); return; }
    try { demoFrame(c, (now - last) / 1000); } catch (e) { if (!ctrlAnim.err) { ctrlAnim.err = 1; console.error(e); } }
    last = now; ctrlRAF = requestAnimationFrame(loop); };
  ctrlRAF = requestAnimationFrame(loop);
}
function menuPanel() {
  show('<h2>メニュー</h2><div class="mbig"><button class="btn" data-act="close">村にもどる</button><button class="btn sub2" data-act="book">モンスター図鑑</button><button class="btn sub2" data-act="ctrl">操作方法</button><button class="btn sub2" data-act="settings">設定</button><button class="btn sub2" data-act="title">タイトルへ</button></div>');
}

// 狩りのベースキャンプのチェスト: 今の手持ちをセーブに入れてからチェストを開く。閉じたら装備と手持ちを狩りに反映する
var campMenu = false; // hide() から呼ぶので var
async function openCampChest() {
  if (campMenu || !ov.hidden) return; campMenu = true; resetButtons(); sfx('chestopen');
  const pc = pouchNow(); await S.update(d => { for (const k of Object.keys(d.stats.pouch)) if (!((pc[k] | 0) > 0)) delete d.stats.pouch[k]; for (const [k, v] of Object.entries(pc)) if ((v | 0) > 0) d.stats.pouch[k] = v | 0; });
  chestSel = null; chestPanel();
}
function closeCamp() { if (!campMenu) return; campMenu = false; if (scene === 'hunt') huntReload(data().stats); }
// 施設に話しかけた
town.onInteract = id => {
  if (id === 'chest') sfx('chestopen'); else if (!/^(tofarm|tovillage|exit)$/.test(id)) sfx('open'); // チェストは宝箱が開く音
  if (id === 'smith') { smithTab = 'w'; smithSel = null; smithType = typeOf(data().stats.equip.w); smithPanel(); }
  else if (id === 'shop') shopPanel();
  else if (id === 'home') homePanel();
  else if (id === 'gem') gemShop();
  else if (id === 'chest') { chestSel = null; chestPanel(); }
  else if (id === 'tofarm') goFarm();
  else if (id === 'tovillage') goVillage('farm');
  else if (id === 'craft') craftPanel();
  else if (id.startsWith('plot')) { plotFrom = ''; plotPanel(+id.slice(4)); }
  else if (id === 'farmmgr') farmPanel();
  else if (id === 'quest') questPanel(false);
  else if (id === 'hall') hallMenu();
  else if (id === 'hallquest') questPanel(true); // だれでもクエストを注文・参加できる
  else if (id === 'hallnpc') say('「部屋番号 ' + net.code + ' を仲間に伝えてくださいね!」');
  else if (id === 'exit') leaveRoom();
};

// ---------- ギルド酒場(マルチ) ----------
function setupNet(n) {
  net = n;
  net.on('roster', () => renderMembers(), 'main');
  net.on('joined', (m, id) => { const p = net.players.get(id); if (p) say(p.name + ' が入室しました'); }, 'main');
  net.on('peerleft', id => say('ハンターが退出しました'), 'main');
  net.on('hostlost', () => migrate(), 'main');
  net.on('go', m => { if (!net.isHost && (!m.mem || m.mem.includes(net.myId))) depart(m.q, m.seed, m.slots, m.mem, m.lead); }, 'main'); // 参加した人だけ出発
  // クエストの注文・参加・準備完了(部屋主がまとめて、全員に知らせる)
  LOBBY = LOBBY0(); renderLobby(); bindRelay(net);
  net.on('peerleft', () => { if (qnet && scene === 'hunt' && qnet.fixLeader()) { huntRebind(qnet); say('クエストの計算を引き継ぎました'); } }, 'qlead');
  net.on('lobby', m => { if (!net.isHost) lobbySet(m.L); }, 'main');
  for (const t of ['lq', 'lj', 'll', 'lr', 'lgo']) net.on(t, (m, from) => { if (net && net.isHost) lobbyHost(t, m, from); }, 'main');
  net.on('roster', () => { if (net && net.isHost) lobbyPrune(); }, 'lobby');
  net.on('joined', () => { if (net && net.isHost) lobbyPush(); }, 'lobby');
}
// ---------- マルチのクエスト(注文する人と参加する人。全員が準備完了で、注文した人が出発) ----------
const LOBBY0 = () => ({ q: null, by: '', mem: {} });
let LOBBY = LOBBY0();
const lobbySend = (t, m) => { if (net) net.send({ t, ...(m || {}) }); };
// 掲示板の知らせの音: クエストが貼られた・だれかが参加した・だれかが準備完了になった(持ち主の希望)
function lobbySound(a, b) { if (scene === 'hunt') return; const mem = L => Object.keys(L.mem || {}), rd = L => Object.values(L.mem || {}).filter(v => v === 1).length;
  if (b.q && (!a.q || a.q !== b.q || a.by !== b.by)) { sfx('rare'); return; }
  if (!b.q || a.q !== b.q) return;
  if (mem(b).length > mem(a).length) sfx('decide'); else if (rd(b) > rd(a)) sfx('just'); }
function lobbySet(L) { const old = LOBBY; LOBBY = L || LOBBY0(); lobbySound(old, LOBBY); renderLobby(); if (!ov.hidden && ovc.querySelector('[data-board]')) boardPanel(); }
function lobbyPush() { net.broadcast({ t: 'lobby', L: LOBBY }); lobbySet(LOBBY); }
function lobbyPrune() { if (LOBBY.q && !net.players.has(LOBBY.by)) LOBBY = LOBBY0(); for (const id of Object.keys(LOBBY.mem)) if (!net.players.has(id)) delete LOBBY.mem[id]; lobbyPush(); }
function lobbyHost(t, m, from) { // 部屋主だけが受け付ける
  const L = LOBBY, hr = (net.players.get(from) || {}).hr || 1;
  if (t === 'lq') { const q = quest(m.q); if (L.q || !q || !q.monster || hr < q.rank) return; LOBBY = { q: q.id, by: from, mem: { [from]: 1 } }; } // 注文した人は準備完了の扱い
  else if (t === 'lj') { const q = quest(L.q); if (!q || L.mem[from] != null || hr < q.rank) return; L.mem[from] = 0; } // ランクが足りないと入れない
  else if (t === 'll') { if (from === L.by) LOBBY = LOBBY0(); else delete L.mem[from]; }
  else if (t === 'lr') { if (L.mem[from] == null || from === L.by) return; L.mem[from] = m.r ? 1 : 0; }
  else if (t === 'lgo') { if (from !== L.by || !lobbyReady()) return; const q = L.q, mem = Object.keys(L.mem), by = L.by; LOBBY = LOBBY0(); lobbyPush(); departFromBoard(q, mem, by); return; }
  lobbyPush();
}
town.qmark = id => net && LOBBY.q && LOBBY.mem[id] != null ? LOBBY.mem[id] : null; // 頭の上のクエスト受注中の印
const lobbyReady = () => LOBBY.q && Object.values(LOBBY.mem).every(v => v); // 全員が準備完了(モンスターの計算は注文した人がする)
const pname = id => esc((net.players.get(id) || {}).name || 'ハンター');
function boardPanel() {
  const st = data().stats, L = LOBBY, me = net.myId;
  if (!L.q) { // まだ注文がない: 受けられるクエストを注文
    const list = QUESTS.filter(q => questOpen(q, st) && q.monster).sort((a, b) => (b.urgent | 0) - (a.urgent | 0) || b.rank - a.rank);
    const qt = qTabs(list); show(questHead('依頼掲示板', '注文すると、ほかの人が掲示板から参加できます', qt.html, true) + '<ul class="list quests">' + qt.list.map(q => questCard(q, '<button class="sbtn" data-lorder="' + q.id + '">注文する</button>')).join('') + '</ul>');
    return;
  }
  const q = quest(L.q), inq = L.mem[me] != null, low = st.hr < q.rank;
  const mem = '<ul class="lmem">' + Object.entries(L.mem).map(([id, r]) => '<li class="' + (r ? 'rd' : '') + '">' + (id === L.by ? '注文 ' : '') + pname(id) + (r ? ' ✓準備完了' : ' …準備中') + '</li>').join('') + '</ul>';
  const btn = L.by === me ? '<button class="sbtn warn" data-lleave="1">注文を取り消す</button>' : inq ? '<button class="sbtn" data-lleave="1">参加をやめる</button>' : low ? '<span class="tag">HR' + q.rank + ' から参加できます</span>' : '<button class="sbtn key" data-ljoin="1">参加する</button>';
  show('<h2 data-board="1">依頼掲示板</h2><p class="sub">' + pname(L.by) + ' さんが注文したクエスト</p><ul class="list quests">' + questCard(q, btn) + '</ul>' +
    '<h3>参加している人</h3>' + mem + '<p class="note">参加したら、右下の「準備完了」を押してください。全員がそろうと、注文した人が出発できます</p><button class="btn sub2" data-act="close">閉じる</button>');
}
function renderLobby() {
  const el = $('lobby'); if (!el) return; const L = LOBBY, me = net && net.myId;
  if (!net || !L.q || L.mem[me] == null) { el.hidden = true; el.innerHTML = ''; return; }
  const q = quest(L.q), ok = lobbyReady(), n = Object.values(L.mem).filter(v => v).length, all = Object.keys(L.mem).length;
  const box = '<div class="lq"><b>' + esc(q.name) + '</b><br>' + Object.entries(L.mem).map(([id, r]) => '<span class="' + (r ? 'rd' : 'nr') + '">' + pname(id) + (r ? ' ✓' : ' …') + '</span>').join('<br>') + '</div>';
  el.innerHTML = box + (L.by === me ? '<button class="lbig" data-lgo="1"' + (ok ? '' : ' disabled') + '>出発' + (ok ? '' : ' ' + n + '/' + all) + '</button>' : '<button class="lbig' + (L.mem[me] ? ' on' : '') + '" data-lready="1">' + (L.mem[me] ? '準備完了 ✓' : '準備完了') + '</button>');
  el.hidden = false;
}
$('lobby').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !net) return; sfx('decide'); if (b.dataset.lgo) lobbySend('lgo'); else if (b.dataset.lready) lobbySend('lr', { r: LOBBY.mem[net.myId] ? 0 : 1 }); });
// 入室履歴に残す(新しい順に8件)
function rememberRoom(code, host) { S.update(d => { d.stats.rooms = [{ code, at: Date.now(), host: host ? 'self' : '' }, ...d.stats.rooms.filter(r => r.code !== code)].slice(0, 8); }); }
async function hostRoom(want) {
  show('<h2>部屋を作成中…</h2><p class="note">通信サーバーに接続しています</p>');
  try { setupNet(await Net.host({ name: hname(), ap: data().stats.ap, gear: gearOf(data().stats), hr: data().stats.hr }, want)); rememberRoom(net.code, true); if (want && net.code !== want) say('部屋 ' + want + ' は使われていたので、別の番号で作りました'); enterHall(); }
  catch (e) { console.error(e); show('<h2>部屋を作れませんでした</h2><p class="sub">' + esc(e.message || '通信エラー') + '</p><button class="btn" data-act="hallmenu">もどる</button>'); }
}
async function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 4) { say('部屋番号は4文字です'); return; }
  show('<h2>部屋に参加中…</h2><p class="note">部屋番号 ' + esc(code) + '</p>');
  try { setupNet(await Net.join(code, { name: hname(), ap: data().stats.ap, gear: gearOf(data().stats), hr: data().stats.hr })); rememberRoom(code, false); enterHall(); say('部屋 ' + code + ' に参加しました'); }
  catch (e) { console.error(e); show('<h2>参加できませんでした</h2><p class="sub">' + esc(e.message || '通信エラー') + '</p>' + (/見つかり/.test(e.message || '') ? '<p class="note">部屋がもう無いときは、同じ番号で部屋を作り直せます</p><div class="row"><button class="btn" data-act="hostsame" data-code="' + esc(code) + '">' + esc(code) + ' で部屋を作る</button></div>' : '') + '<button class="btn sub2" data-act="hallmenu">もどる</button>'); }
}
// 部屋主が抜けたら、残った人が同じ番号で部屋主を引き継ぐ。
// 入った順で次の人が部屋主になり、ほかの人はその人につなぎ直す(次の人もいなければ、その次の人が引き継ぐ)
const sleep = ms => new Promise(r => setTimeout(r, ms));
let migrating = false;
async function migrate() {
  if (migrating || !net) return;
  migrating = true;
  const old = net, code = old.code, me = old.myId, order = [...old.players.keys()].filter(id => id !== old.hostId), idx = Math.max(0, order.indexOf(me));
  net = null; old.closed = true; try { old.peer.destroy(); } catch { /* 無視 */ }
  say('部屋主が抜けました。部屋 ' + code + ' を引き継いでいます…');
  const info = { name: hname(), ap: data().stats.ap, gear: gearOf(data().stats), hr: data().stats.hr }, start = Date.now();
  let n = null;
  while (!n && Date.now() - start < 30000) {
    const myTurn = Date.now() - start >= idx * 6000; // 自分の順番が来たら部屋主になってみる
    try { n = myTurn ? await Net.host(info, code, true) : await Net.join(code, info); }
    catch (e) { try { n = await Net.join(code, info); } catch { await sleep(1200); } }
  }
  migrating = false;
  if (!n) { const inHunt = scene === 'hunt'; goVillage('hall'); show('<h2>部屋が閉じられました</h2><p class="sub">部屋を引き継げませんでした' + (inHunt ? '。狩りの報酬は受け取れませんでした' : '') + '</p><button class="btn" data-act="close">OK</button>'); return; }
  setupNet(n); rememberRoom(code, n.isHost);
  if (scene === 'hunt') { if (qnet) { qnet.fixLeader(); huntRebind(qnet); } else huntRebind(n); } else if (scene === 'hall') enterHall();
  say(n.isHost ? 'あなたが部屋主になりました(部屋 ' + code + ')' : '新しい部屋主につながりました(部屋 ' + code + ')');
}
function enterHall() {
  leaveTown(); setScene('hall');
  enterTown('hall', { net, ap: data().stats.ap, gear: gearOf(data().stats), name: hname() });
  hide(); clearLog(); renderMembers();
  say(net.isHost ? '部屋番号 ' + net.code + ' — 仲間に伝えよう' : 'ギルド酒場に入りました');
}
function renderMembers() {
  if (!net) { $('members').innerHTML = ''; return; }
  $('place').textContent = 'ギルド酒場 ' + net.code + '(' + net.players.size + '/' + MAX_PLAYERS + ')';
  $('members').innerHTML = [...net.players].map(([id, p]) => '<div>' + (id === net.hostId || (net.isHost && id === net.myId) ? '★ ' : '') + esc(p.name) + (id === net.myId ? '(あなた)' : '') + '</div>').join('');
}
function leaveRoom() {
  if (net) { net.leave(); net = null; } LOBBY = LOBBY0(); renderLobby();
  goVillage('hall'); say('ギルド酒場を出ました');
}

// ---------- 狩り ----------
let curQuest = null;
let qnet = null; // クエストの通信(注文した人が計算する)
function depart(qid, seed, slots, mem, lead) {
  const q = quest(qid); if (!q || !q.monster) return; curQuest = q;
  { const bk = data().stats.book; bk[q.monster] = bk[q.monster] || { seen: 1, hunts: 0, fails: 0, br: {}, best: null }; bk[q.monster].seen = 1; }
  S.save(); // 出発前に自動セーブ
  leaveTown(); if (net) net.clear('hunt');
  setScene('hunt'); hide(); paused = false; resetButtons();
  qnet = net ? new QuestNet(() => net, lead || net.hostId, mem || [...net.players.keys()]) : null;
  startHunt({ quest: q, net: qnet, seed, save: data(), name: hname(), slot: slots ? slots[net.myId] || 0 : 0, party: net ? (mem ? mem.length : net.players.size) : 1, onEnd: showResult, onCamp: openCampChest });
}
function departFromBoard(qid, mem, lead) {
  const seed = 1 + Math.floor(Math.random() * 1e6);
  if (net) {
    mem = mem || [...net.players.keys()]; const slots = {}; mem.forEach((id, i) => { slots[id] = i; });
    lead = lead || net.myId;
    net.broadcast({ t: 'go', q: qid, seed, slots, mem, lead });
    if (mem.includes(net.myId)) depart(qid, seed, slots, mem, lead);
  } else depart(qid, seed, null);
}
function showResult(r) {
  if (scene !== 'hunt') return;
  result = r;
  let rkMsg = ''; { const st = data().stats, q = curQuest; // ハンターランク: 今のランクのクエストを数え、緊急クエストを倒したら1つ上げる
    // マルチは、ほかの人が注文したクエストでも数える(自分のランク以下なら。持ち主の希望)。緊急は自分のランクと同じときだけランクが上がる
    if (r.clear && q && (q.rank === st.hr || net && q.rank <= st.hr)) { if (q.urgent && q.rank === st.hr) { st.hr = Math.min(10, st.hr + 1); st.hn = 0; setTimeout(refreshLook, 0); rkMsg = 'ハンターランクが ' + st.hr + ' に上がった! 新しいクエストを受けられます'; }
      else if (st.hn < URGENT_NEED) { st.hn++; if (st.hn >= URGENT_NEED && QUESTS.some(x => x.urgent && x.rank === st.hr)) rkMsg = '緊急クエストが出ました!(' + (RANK_BOSS[st.hr] || '') + ')'; else rkMsg = 'HR' + st.hr + 'のクエスト ' + st.hn + ' / ' + URGENT_NEED; } } }
  const pb = r.clear && r.mon ? (data().stats.book[r.mon] || {}).best : null, best = r.clear && (pb == null || Math.round(r.time * 10) / 10 < pb); // 自己ベスト
  const stats = '<dl>' + (r.clear ? '' : '<dt>経過時間</dt><dd>' + fmt(r.time) + '</dd>') + Object.entries((MONSTERS[r.mon] || MONSTERS.golem).parts).filter(([, pt]) => pt.brk).map(([k, pt]) => '<dt>' + esc(pt.name) + '破壊</dt><dd>' + ((r.broken || {})[k] ? '成功' : '—') + '</dd>').join('') + (net ? '' : '<dt>倒れた回数</dt><dd>' + r.carts + ' / 3</dd>') + '<dt>回避成功</dt><dd>' + r.dodge + '回</dd></dl>';
  // マルチの貢献率(与えたダメージの割合。持ち主の希望)
  const cb = r.contrib && r.contrib.length ? '<h3 class="cbh">貢献率</h3><ul class="contrib">' + r.contrib.map((c, i) => '<li' + (i === 0 ? ' class="top"' : '') + '><span class="cn">' + (i === 0 ? '👑 ' : '') + esc(c.n) + '</span><span class="cbar"><i style="width:' + c.p + '%"></i></span><b>' + c.p + '%</b></li>').join('') + '</ul>' : '';
  const back = '<button class="btn" data-act="back">' + (net ? 'ギルド酒場へ戻る' : '村へ戻る') + '</button>';
  if (r.clear) show('<img class="qimg qclear" src="assets/ui/quest_clear.png" alt="QUEST CLEAR"><p class="sub">討伐タイム ' + fmt(r.time) + (best ? ' <span class="pbt">自己ベスト!</span>' : '') + ' / 報酬 ' + r.zenny + ' G</p>' + (rkMsg ? '<p class="rkup">' + esc(rkMsg) + '</p>' : '') + stats + cb + '<ul class="chips">' + r.items.map(([k, n]) => '<li class="got' + (isRare(k) ? ' rare' : '') + '">' + iconHTML(k) + esc(k) + ' ×' + n + '</li>').join('') + '</ul><p class="sv" id="sv">セーブ中…</p>' + back);
  else { show('<div class="qfail"><img class="qft qimg" src="assets/ui/quest_failed.png" alt="QUEST FAILED"><p class="qfs">' + esc(r.why) + '</p>' + cb + back + '<p class="sv" id="sv">セーブ中…</p></div>'); ov.classList.add('fail'); } // 失敗: 後ろが見えるくらいの暗転にカタカナの大きな文字。戻るボタンはそれぞれが押す
  S.recordHunt({ ...r, broken: r.broken }).then(() => { const e = $('sv'); if (e) e.textContent = S.state().status.text; }); // 帰還後に自動セーブ
}
function backFromHunt() {
  qnet = null; if (net) { net.clear('hunt'); enterHall(); } else goVillage();
}
// ほかのタブやアプリに移ったら、ひとりの狩りは自動で一時停止する(戻った瞬間にやられないように)
document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'hunt' && !net && !paused && ov.hidden && huntState() === 'play') { resetButtons(); togglePause(); } });
function togglePause() {
  if (net) { // マルチは止まらないが、設定は開ける(2.24)
    if (!ov.hidden) { if (!ov.classList.contains('fail') && huntState() === 'play') hide(); return; }
    if (huntState() !== 'play') return; resetButtons();
    show('<h2>メニュー</h2><p class="sub">マルチプレイ中は狩りが止まりません。安全な所で開いてください</p><div class="row"><button class="btn" data-act="resume">狩りに戻る</button><button class="btn sub2" data-act="settings">設定</button></div>'); return; }
  if (!paused) { paused = true; show('<h2>メニュー</h2><div class="mbig"><button class="btn" data-act="resume">狩りに戻る</button><button class="btn sub2" data-act="settings">設定</button><button class="btn sub2" data-act="ctrl">操作方法</button><button class="btn sub2 warn" data-act="retire">クエストリタイア</button></div>'); }
  else { paused = false; hide(); last = performance.now(); }
}

// ---------- 農場と錬金 ----------
function goFarm() {
  leaveTown(); setScene('farm');
  enterTown('farm', { ap: data().stats.ap, gear: gearOf(data().stats), name: hname() });
  $('place').textContent = '農場'; hide(); clearLog(); renderMembers();
}
const mins = ms => { const m = Math.ceil(ms / 60000); return m >= 60 ? Math.floor(m / 60) + '時間' + (m % 60) + '分' : m + '分'; };
let plotFrom = '';
function plotPanel(i) {
  const f = data().stats.farm[i], c = f && CROPS[f.s];
  if (!c) {
    const seeds = Object.keys(CROPS).filter(k => have(k) > 0);
    show('<h2>畑 ' + (i + 1) + '</h2><p class="sub">何を植えますか?(種はアイテム屋で買えます)</p>' +
      (seeds.length ? '<ul class="list">' + seeds.map(k => '<li class="gear"><div class="irow">' + iconHTML(k) + '<div><b>' + esc(k) + ' ×' + have(k) + '</b><div class="cost"><span>' + esc(CROPS[k].yield) + ' ' + CROPS[k].n[0] + '〜' + CROPS[k].n[1] + '個</span><span>' + CROPS[k].min + '分で育つ</span></div></div></div><button class="sbtn" data-plant="' + esc(k) + '" data-i="' + i + '">植える</button></li>').join('') + '</ul>' : '<p class="note">種を持っていません</p>') +
      (plotFrom === 'mgr' ? '<button class="btn sub2" data-act="farmmgr">畑の一覧へ</button>' : '<button class="btn sub2" data-act="close">閉じる</button>'));
    return;
  }
  const left = f.at + c.min * 60000 - Date.now(), p = Math.min(100, (1 - left / (c.min * 60000)) * 100);
  show('<h2>畑 ' + (i + 1) + '</h2><div class="irow" style="justify-content:center">' + iconHTML(c.yield) + '<div><b>' + esc(c.yield) + '</b><br><small>' + (left > 0 ? 'あと ' + mins(left) + 'で収穫' : '収穫できます!') + '</small></div></div>' +
    '<div class="bar grow"><i style="width:' + p + '%"></i></div>' +
    '<div class="row"><button class="btn" data-harvest="' + i + '"' + (left > 0 ? ' disabled' : '') + '>収穫する</button><button class="btn sub2" data-act="close">閉じる</button></div><p class="note">育つ時間は、ゲームを閉じていても進みます</p>');
}
// 畑の一覧(ギルド酒場からでも植える・収穫するができる)
function farmPanel() {
  const fm = data().stats.farm, now = Date.now();
  show('<h2>農場の管理</h2><p class="sub">「畑の世話はおまかせを。植える種と、収穫だけ言ってくだせえ」</p><ul class="list">' +
    Array.from({ length: PLOTS }, (_, i) => { const f = fm[i], c = f && CROPS[f.s];
      if (!c) return '<li class="gear"><div><b>畑 ' + (i + 1) + '</b> <small>空き</small></div><button class="sbtn" data-plot="' + i + '">植える</button></li>';
      const left = f.at + c.min * 60000 - now, p = Math.min(100, (1 - left / (c.min * 60000)) * 100);
      return '<li class="gear"><div class="irow">' + iconHTML(c.yield) + '<div><b>畑 ' + (i + 1) + ':' + esc(c.yield) + '</b> <small>' + (left > 0 ? 'あと ' + mins(left) : '収穫できます!') + '</small><div class="bar grow"><i style="width:' + p + '%"></i></div></div></div>' +
        (left > 0 ? '<span class="tag">育成中</span>' : '<button class="sbtn up" data-harvest="' + i + '" data-from="mgr">収穫</button>') + '</li>'; }).join('') +
    '</ul><div class="row"><button class="btn sub2" data-act="gofarm">' + (net ? '部屋を出て農場へ行く' : '農場へ行く') + '</button><button class="btn sub2" data-act="close">閉じる</button></div>');
}
function craftPanel() {
  const can = r => Math.min(...Object.entries(r.in).map(([k, n]) => Math.floor(have(k) / n)));
  show(soloHead('錬金') + '<p class="sub">素材を組み合わせてアイテムを作る(作った物はチェストへ)</p><ul class="list craft">' +
    RECIPES.map((r, i) => { const n = can(r);
      return '<li class="gear"><div class="irow">' + iconHTML(r.out) + '<div class="cinfo"><b>' + esc(r.out) + (r.n > 1 ? ' ×' + r.n : '') + '</b><small>' + esc(itemInfo(r.out).desc || '') + '</small><div class="cost">' + Object.entries(r.in).map(([k, m]) => '<span class="' + (have(k) >= m ? 'ok' : 'ng') + '">' + esc(k) + ' ' + have(k) + '/' + m + '</span>').join('') + '</div></div></div>' +
        '<div class="bcol"><button class="sbtn" data-craftit="' + i + '" data-n="1"' + (n >= 1 ? '' : ' disabled') + '>合成×1</button><button class="sbtn key" data-craftit="' + i + '" data-n="10"' + (n >= 10 ? '' : ' disabled') + '>合成×10</button></div></li>'; }).join('') +
    '</ul>');
}

// ---------- 重ね着(見た目だけ別の装備にする) ----------
// 持っている装備ならどれでも見た目に使える。武器は今の武器と同じ種類だけ。プリセットにも入る
let lyTab = 'w', lySel = undefined; // lySel: 選んでいる物(もう一度押すと重ね着する)。'' は「なし」
function layerPanel() {
  const st = data().stats, L = st.layer || {}, e = st.equip;
  const list = (lyTab === 'w' ? WEAPONS.filter(w => w.type === typeOf(e.w)) : ARMORS.filter(a => a.slot === lyTab)).filter(x => st.owned.includes(x.id));
  const cur = L[lyTab] && list.some(x => x.id === L[lyTab]) ? L[lyTab] : '';
  if (lySel !== undefined && lySel !== '' && !list.some(x => x.id === lySel)) lySel = undefined;
  const lab = id => id === cur ? '重ね着中' : id === lySel ? 'もう一度押すと重ね着' : '';
  const card = x => '<li><button class="scard ' + (cur === x.id ? 'eq' : 'own') + (lySel === x.id ? ' sel' : '') + '" data-layer="' + x.id + '">' + gearIcon(x) + '<span class="eqtx"><b>' + esc(x.name) + '</b><small>' + (x.id === e[lyTab] ? '今の装備' : '') + '</small><span class="st">' + lab(x.id) + '</span></span></button></li>';
  const tabs = [['w', '武器'], ...SLOTS.map(x => [x.k, x.name])];
  const sel = lySel !== undefined ? lySel : null;
  const info = '<div class="sinfo">' + (sel !== null ? (sel === cur ? '<p class="note">' + (sel ? esc(gear(sel).name) + ' を重ね着しています' : '重ね着していません(今の装備の見た目)') + '</p>' : '<p class="note"><b>' + (sel ? esc(gear(sel).name) : 'なし(今の装備の見た目)') + '</b><br>重ね着しますか? もう一度押すと重ね着します</p>')
    : '<p class="note">見た目だけ、持っている別の装備にできます(強さは今の装備のまま)。武器は今と同じ種類だけです</p>') + '</div>';
  show(hubHead('重ね着', 'layer') + '<div class="smwrap"><div class="pvcol split"><div class="pvtop"><canvas id="pv" class="pv" width="300" height="300" aria-label="見た目のプレビュー"></canvas></div><div class="pvbot">' + info + '</div></div>' +
    '<div class="smlist"><div class="tabs">' + tabs.map(([k, n]) => '<button class="tab' + (lyTab === k ? ' on' : '') + '" data-lytab="' + k + '">' + n + '</button>').join('') + '</div>' +
    '<ul class="sgrid"><li><button class="scard ' + (cur ? 'own' : 'eq') + (lySel === '' ? ' sel' : '') + '" data-layer="">' + '<span class="gico"></span><span class="eqtx"><b>なし(今の装備のまま)</b><small></small><span class="st">' + (cur ? (lySel === '' ? 'もう一度押すとなしに' : '') : '重ね着なし') + '</span></span></button></li>' + list.map(card).join('') + '</ul></div></div>');
  if (sel !== null && sel !== cur) { const g = gearOf(st); g[lyTab] = sel || e[lyTab]; if (lyTab === 'w' && sel) g.wl = 0; drawPreview(g); } else drawPreview();
}

// ---------- モンスター図鑑 ----------
const stars = n => n ? '<span class="st">' + '★'.repeat(n) + '</span><span class="st0">' + '★'.repeat(3 - n) + '</span>' : '<span class="x">×</span>';
// モンスターの小さな絵(図鑑・依頼受付・記録)。ゲームの絵をそのまま1回だけ描いて取っておく。tint: 超級の色
const BKD = { golem: [drawGolem, 1.1, 0], dragon: [drawDragon, .84, 10], orc: [drawOrc, .9, 0], wolf: [drawWolf, .85, 0], knight: [drawKnight, .8, 0], skel: [drawSkel, .78, 0], spider: [drawSpider, .62, 0], worm: [drawWorm, .6, 0], dknight: [drawDknight, .8, 0], bear: [drawBear, .55, 0], eagle: [drawEagle, .6, 0], iceq: [drawIceq, .62, 0], tbeast: [drawTbeast, .6, 0] };
const IDLE = () => ({ mode: 'idle', atk: null, enr: 0, face: -1, broken: {}, moving: false, legT: 0, hitT: 0, deadT: 0 });
const MON_ORDER = [...new Set([...QUESTS.filter(q => MONSTERS[q.monster] && !q.urgent).sort((a, b) => a.rank - b.rank).map(q => q.monster), ...Object.keys(MONSTERS)])]; // 出会う順(ランクの低い順)
const PICS = {};
function monPic(id, tint) {
  const k = id + (tint || ''); if (PICS[k]) return PICS[k];
  const c = document.createElement('canvas'); c.width = 360; c.height = 260; const g = c.getContext('2d'), back = useCtx(g), [f, s, dx] = BKD[id] || BKD.golem;
  try { setEdge('white'); if (tint) setVar(tint); g.translate(180 + dx, 245); g.scale(s, s); f(0, 0, IDLE(), 0); } catch (e) { console.error(e); } finally { setVar(null); back(); }
  // 絵のある所だけを切り取って小さくする
  const d = g.getImageData(0, 0, 360, 260).data; let x0 = 360, y0 = 260, x1 = 0, y1 = 0;
  for (let y = 0; y < 260; y += 2) for (let x = 0; x < 360; x += 2) if (d[(y * 360 + x) * 4 + 3] > 120) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) return ''; const w = x1 - x0 + 8, h = y1 - y0 + 8, z = Math.min(1, 220 / w, 170 / h), o = document.createElement('canvas'); o.width = Math.round(w * z); o.height = Math.round(h * z);
  const og = o.getContext('2d'); og.imageSmoothingQuality = 'high'; og.drawImage(c, x0 - 4, y0 - 4, w, h, 0, 0, o.width, o.height); return PICS[k] = o.toDataURL();
}
function bookPanel() {
  const bk = data().stats.book;
  const known = MON_ORDER.map(id => MONSTERS[id]), unknown = QUESTS.filter(q => !q.monster);
  show('<h2>モンスター図鑑</h2><p class="sub">狩ったモンスターの情報がここにたまっていく</p><div class="book">' +
    known.map(m => { const r = bk[m.id]; return '<button class="bk" data-book="' + m.id + '"' + (r && r.seen ? '' : ' disabled') + '><img class="bkpic' + (r && r.seen ? '' : ' dark') + '" src="' + monPic(m.id) + '" alt=""><b>' + (r && r.seen ? esc(m.name) : '???') + '</b><small>' + (r && r.seen ? esc(m.kind) + ' / 討伐 ' + r.hunts : '未発見') + '</small></button>'; }).join('') +
    unknown.map(q => '<button class="bk" disabled><b>???</b><small>準備中</small></button>').join('') +
    '</div><button class="btn sub2" data-act="close">閉じる</button>');
}
function bookDetail(id) {
  const m = MONSTERS[id], r = data().stats.book[id] || { hunts: 0, fails: 0, br: {} }, full = r.hunts > 0;
  const parts = Object.entries(m.parts);
  const hzCell = (v, el) => '<td class="' + (el ? (v >= 20 ? 'hi' : v <= 5 ? 'lo' : '') : (v >= 45 ? 'hi' : v <= 30 ? 'lo' : '')) + '">' + v + '</td>';
  let body = '<canvas id="bkpv" class="bkpv" width="360" height="260" aria-label="' + esc(m.name) + 'の姿"></canvas>' +
    '<p class="note">' + esc(m.kind) + ' / ' + esc(m.size) + ' / 生息地: ' + esc(m.habitat) + '</p><p class="bdesc">' + esc(m.desc) + '</p>' +
    '<dl><dt>討伐数</dt><dd>' + r.hunts + '</dd><dt>失敗</dt><dd>' + r.fails + '</dd><dt>最速タイム</dt><dd>' + (r.best != null ? fmt(r.best) : '—') + '</dd></dl>';
  if (!full) body += '<p class="note">1回討伐すると、弱点や通りやすさなどの詳しい情報が見られるようになります</p>';
  else {
    body += '<h3>弱点属性</h3><div class="weak">' + ELEMS.map(e => '<div><b style="color:' + e.color + '">' + e.name + '</b>' + stars(elemStars(m, e.id)) + '</div>').join('') + '</div>' +
      '<h3>状態異常</h3><div class="weak">' + STATUS.map(st => '<div title="' + esc(st.desc) + '"><b style="color:' + st.color + '">' + st.name + '</b>' + stars(m.status[st.id] || 0) + '</div>').join('') + '</div>' +
      '<h3>通りやすさ</h3><div class="scroll"><table class="hz"><thead><tr><th>部位</th>' + DMG.map(d => '<th>' + d.name + '</th>').join('') + ELEMS.map(e => '<th style="color:' + e.color + '">' + e.name + '</th>').join('') + '</tr></thead><tbody>' +
      parts.map(([k, p]) => '<tr><th>' + esc(p.name) + '</th>' + DMG.map(d => hzCell(p.hz[d.id])).join('') + ELEMS.map(e => hzCell(p.el[e.id] || 0, 1)).join('') + '</tr>').join('') + '</tbody></table></div>' +
      '<p class="note">数字が大きいほどダメージが通る。斬=大剣・短剣・刀・斧 / 突=レイピア・槍 / 弾=弓 / 魔=魔法</p>' +
      '<h3>部位破壊</h3><ul class="list">' + parts.filter(([, p]) => p.brk).map(([k, p]) => '<li class="gear"><div><b>' + esc(p.name) + '</b> <small>破壊 ' + (r.br[k] || 0) + '回</small><div class="cost"><span>' + esc(p.breakFx || '') + '</span></div><div class="cost">' + p.reward.map(x => '<span>' + esc(x.item) + ' ' + x.p + '%</span>').join('') + '</div></div></li>').join('') + '</ul>' +
      '<h3>討伐報酬</h3><table class="rw"><tbody>' + m.rewards.map(x => '<tr><td>' + esc(x.item) + '</td><td>' + (x.n[0] === x.n[1] ? x.n[0] : x.n[0] + '〜' + x.n[1]) + '個</td><td>' + x.p + '%</td></tr>').join('') + '</tbody></table>' +
      '<p class="note">未鑑定の宝石が、【上級】では1〜2個、【超級】では2〜3個、必ず追加されます</p>' +
      '<h3>攻撃</h3><ul class="chips">' + m.attacks.map(a => '<li>' + esc(a) + '</li>').join('') + '</ul><h3>狩りのヒント</h3><p class="bdesc">' + esc(m.tips) + '</p>';
  }
  show('<h2>' + esc(m.name) + '</h2>' + body + '<div class="row"><button class="btn sub2" data-act="book">一覧へ</button><button class="btn sub2" data-act="close">閉じる</button></div>');
  const c = $('bkpv'); if (c) { const g = c.getContext('2d'), back = useCtx(g); try { g.save(); g.translate(180, 245); const BK = BKD[id] || BKD.golem; g.translate(BK[2], 0); g.scale(BK[1], BK[1]); setEdge(settings.edge.foe); BK[0](0, 0, IDLE(), performance.now()); g.restore(); } finally { back(); } }
}

// ---------- 宝石 ----------
// レア度のタブ(すべて・コモン〜インフィニティ)で分け、3つずつ並べる。スキルの説明はマウスを乗せる(スマホは長押し)と出る(data-tip)
let gemRTab = 0, mergeSel = [];
const gemTip = g => esc(gemName(g) + '\n' + RARITY[g.r - 1].name + ' / ' + skill(g.s).name + ' Lv' + gemLv(g) + '\n' + skill(g.s).desc + '\nこの宝石で: ' + skillTotal(g.s, gemLv(g)));
const rTabs = (gs, attr, pf) => '<div class="tabs sub rtabs">' + [[0, 'すべて', '#d8c8a8'], ...RARITY.map(r => [r.r, r.name, r.color])].map(([k, n, c]) => '<button class="tab' + (gemRTab === k ? ' on' : '') + '" data-grt="' + k + '" data-for="' + attr + '"' + (pf ? ' data-pf="' + pf + '"' : '') + ' style="--rc:' + c + '">' + n + ' <small>' + gs.filter(g => !k || g.r === k).length + '</small></button>').join('') + '</div>';
const gemBtn = (g, cls, data, dis, tail) => { const r = RARITY[g.r - 1];
  return '<button class="gpick ' + cls + '" ' + data + (dis ? ' disabled' : '') + ' style="--c:' + r.color + '" data-tip="' + gemTip(g) + '"><span class="rr">' + r.name + '</span><b>' + esc(r.gem) + '</b><small>' + esc(skill(g.s).name) + ' Lv' + gemLv(g) + (tail || '') + '</small></button>'; };
// 宝石がはまっている装備(持ち主の希望: 装備名を出す・今の装備にはまっている物は分かるように)
const gemOn = (st, u) => { const id = Object.keys(st.sock).find(k => (st.sock[k] || []).includes(u)); return id ? { id, it: gear(id), cur: Object.values(st.equip).includes(id) } : null; };
const gemOnTail = (st, u) => { const o = gemOn(st, u); return o ? '<em class="gon' + (o.cur ? ' cur' : '') + '">' + (o.cur ? '★装備中: ' : '装着: ') + esc(o.it ? o.it.name : '') + '</em>' : ''; };
const gemGrid = (gs, fn) => { const list = gs.filter(g => !gemRTab || g.r === gemRTab); return list.length ? '<div class="glist g3">' + list.map(fn).join('') + '</div>' : '<p class="note">このレア度の宝石はありません</p>'; };
const gemChip = g => '<span class="gchip" style="--c:' + RARITY[g.r - 1].color + '">' + esc(gemName(g)) + '</span>';
function gemShop() {
  const st = data().stats, n = have(UNKNOWN), can = k => n >= k && st.zenny >= k * APPRAISE_COST;
  const used = new Set(Object.values(st.sock).flat().filter(Boolean)), free = st.gems.filter(g => !used.has(g.u)).sort((a, b) => a.r - b.r || a.s.localeCompare(b.s));
  mergeSel = mergeSel.filter(u => free.some(g => g.u === u));
  show('<div class="shd"><h2>宝石鑑定士</h2><p class="sub">「未鑑定の宝石を見せてごらん。何が出るかはお楽しみ」</p><button class="btn sub2" data-act="close">閉じる</button></div>' +
    '<div class="gemcols"><div><div class="gemhero"><div class="gemicon raw"></div><div><b>未鑑定の宝石 ×' + n + '</b><br><small>1個 ' + APPRAISE_COST + ' G で鑑定 / 所持金 ' + st.zenny + ' G</small></div></div>' +
    '<div class="row"><button class="btn" data-act="appraise" data-n="1"' + (can(1) ? '' : ' disabled') + '>1回鑑定</button><button class="btn" data-act="appraise" data-n="10"' + (can(10) ? '' : ' disabled') + '>10回鑑定</button></div>' +
    '<h3>出る確率</h3><ul class="chips">' + RARITY.map(r => '<li style="border-color:' + r.color + ';color:' + r.color + '">' + r.name + '(' + r.gem + ') ' + Math.round(r.p * 100) + '%</li>').join('') + '</ul>' +
    '<p class="note">未鑑定の宝石は【上級】【超級】のクエストで必ず、通常のクエストでもたまに手に入ります</p></div>' +
    '<div><h3>合成(いらない宝石 ' + MERGE_N + '個 → 未鑑定の宝石 1個)</h3><p class="note">はめていない宝石から ' + MERGE_N + '個えらんでください(' + mergeSel.length + ' / ' + MERGE_N + ')</p>' +
    '<div class="row"><button class="btn" data-act="merge"' + (mergeSel.length === MERGE_N ? '' : ' disabled') + '>合成する</button>' + (mergeSel.length ? '<button class="btn sub2" data-act="mergeclr">えらび直す</button>' : '') + '</div>' +
    rTabs(free, 'gs') + gemGrid(free, g => gemBtn(g, mergeSel.includes(g.u) ? 'on' : '', 'data-msel="' + g.u + '"', !mergeSel.includes(g.u) && mergeSel.length >= MERGE_N)) + '</div></div>');
}
async function doMerge() {
  if (mergeSel.length !== MERGE_N) return; const del = new Set(mergeSel);
  await S.update(d => { const used = new Set(Object.values(d.stats.sock).flat().filter(Boolean)); if ([...del].some(u => used.has(u) || !d.stats.gems.some(g => g.u === u))) return false;
    d.stats.gems = d.stats.gems.filter(g => !del.has(g.u)); d.items[UNKNOWN] = (d.items[UNKNOWN] || 0) + 1; });
  mergeSel = []; sfx('craft'); say('未鑑定の宝石が1個できた!'); gemShop();
}
async function doAppraise(n) {
  const st = data().stats; if (st.gems.length >= GEM_MAX) { say('宝石がいっぱいです(' + GEM_MAX + '個)。いらない宝石を合成してください'); sfx('no'); return; } n = Math.min(n, have(UNKNOWN), Math.floor(st.zenny / APPRAISE_COST), GEM_MAX - st.gems.length); if (n < 1) return;
  const got = Array.from({ length: n }, appraise), at = scene;
  await S.update(d => { d.items[UNKNOWN] -= n; if (d.items[UNKNOWN] <= 0) delete d.items[UNKNOWN]; d.stats.zenny -= n * APPRAISE_COST; d.stats.gems.push(...got); });
  const top = Math.max(...got.map(g => g.r)), topT = top >= 5 ? 4 : top >= 3 ? 3 : top; // 演出の段階(.gacha.r1〜r4 の見た目)
  show('<div class="gacha r' + topT + '"><div class="gemicon spin" style="--c:' + RARITY[top - 1].color + '"></div><p class="sub">鑑定中…</p></div>');
  sfx('charge', 1); setTimeout(() => sfx('charge', 2), 400); setTimeout(() => sfx('charge', 3), 800);
  setTimeout(() => {
    if (scene !== at) { say('鑑定した宝石 ' + got.length + '個は、チェストの「装備・宝石」で見られます'); return; } // 鑑定中にクエストへ出発したら、狩りの画面をふさがない
    sfx(top >= 3 ? 'rare' : 'gem');
    show('<h2>' + (top >= 6 ? 'インフィニティ!!!' : top >= 5 ? 'レジェンド!!' : top >= 4 ? 'ユニーク!!' : top >= 3 ? 'エピック!' : '鑑定結果') + '</h2><div class="gres">' + got.map((g, i) => { const k = skill(g.s), r = RARITY[g.r - 1];
      return '<div class="gcard r' + g.r + '" style="--c:' + r.color + ';animation-delay:' + i * .08 + 's"><div class="gemicon" style="--c:' + r.color + '"></div><b>' + esc(r.gem) + '</b><span class="stars" style="color:' + r.color + '">' + r.name + '</span><b class="gsk">【' + esc(k.name) + '】</b><small>' + esc(k.desc) + '(Lv' + gemLv(g) + ')</small></div>'; }).join('') +
      '</div><div class="row"><button class="btn" data-act="gemshop">もどる</button><button class="btn sub2" data-act="jewels">宝石をはめる</button></div>');
  }, 1300);
}
let jewelPick = null; // { id, i } はめる場所を選んでいるとき
function jewelPanel() {
  const st = data().stats, sk = skillsOf(st), slotsName = { w: '武器', g: '手', b: '体', k: '腰', f: '足' };
  const used = new Set(Object.values(st.sock).flat().filter(Boolean));
  if (jewelPick) {
    const free = st.gems.filter(g => !used.has(g.u)).sort((a, b) => b.r - a.r || a.s.localeCompare(b.s));
    show('<h2>宝石を選ぶ</h2><p class="sub">' + esc(gear(jewelPick.id).name) + ' のスロット ' + (jewelPick.i + 1) + '</p>' +
      (free.length ? '<div class="glist">' + free.map(g => '<button class="gpick" data-gem="' + g.u + '" style="--c:' + RARITY[g.r - 1].color + '"><b>' + esc(gemName(g)) + '</b><small>' + esc(skill(g.s).desc) + ' Lv' + gemLv(g) + '</small></button>').join('') + '</div>' : '<p class="note">はめられる宝石がありません。宝石鑑定士で鑑定しよう</p>') +
      '<div class="row"><button class="btn sub2" data-act="unsock">外す</button><button class="btn sub2" data-act="jewels" data-back="1">もどる</button></div>');
    return;
  }
  const rows = ['w', 'g', 'b', 'k', 'f'].map(k => { const id = st.equip[k], n = slotsOf(id), arr = st.sock[id] || [];
    return '<li class="gear"><div><b>' + slotsName[k] + ':' + esc(gear(id).name) + '</b><div class="slots">' + (n ? Array.from({ length: n }, (_, i) => { const g = st.gems.find(x => x.u === arr[i]);
      return '<button class="slot" data-sock="' + id + '" data-i="' + i + '"' + (g ? ' style="--c:' + RARITY[g.r - 1].color + '"' : '') + '>' + (g ? esc(gemName(g)) : '空き') + '</button>'; }).join('') : '<small>スロットなし</small>') + '</div></div></li>'; }).join('');
  const sum = Object.entries(sk).map(([id, lv]) => '<li style="border-color:' + skill(id).color + '">' + esc(skill(id).name) + ' Lv' + lv + '</li>').join('');
  show('<h2>宝石をはめる</h2><p class="sub">今の装備のスロットに宝石をはめます(スロット1つに1個)</p><ul class="list">' + rows + '</ul>' +
    '<h3>発動中のスキル</h3>' + (sum ? '<ul class="chips">' + sum + '</ul>' : '<p class="note">まだありません</p>') +
    '<p class="note">持っている宝石 ' + st.gems.length + '個 / スロットの多い装備は鍛冶屋で(◇の数)</p><button class="btn sub2" data-act="close">閉じる</button>');
}

// ---------- 設定 ----------
let setTab = 'snd';
function settingsPanel() {
  const tabs = [['snd', '音と画質'], ['key', 'キーボード・マウス'], ['pad', 'コントローラー'], ['phr', '定型文']];
  let body = '';
  if (setTab === 'snd') {
    body = '<div class="sndgrid"><div><h3>画質</h3><div class="tabs sub">' + [['high', '高画質'], ['std', '標準'], ['low', '軽量']].map(([k, n]) => '<button class="tab' + (settings.quality === k ? ' on' : '') + '" data-act="quality" data-q="' + k + '">' + n + '</button>').join('') + '</div><p class="note">重いときは「軽量」に。画面を大きくしても描く細かさは変わらないので重くなりません</p>' +
      '<h3>ふちの色</h3>' + [['me', '自分'], ['ally', '味方(マルチ)'], ['foe', '敵']].map(([w, n]) => '<div class="edgerow"><b>' + n + '</b>' + EDGE_COLORS.map(([k, cn, c]) => '<button class="edgec' + (settings.edge[w] === k ? ' on' : '') + '" data-act="edge" data-w="' + w + '" data-c="' + k + '" style="--c:' + c + '" title="' + cn + '">' + cn + '</button>').join('') + '</div>').join('') + '<div class="row" style="margin:6px 0 4px"><button class="sbtn" data-act="fullscreen">フルスクリーン切り替え</button></div></div><div><h3>音量</h3>' + '<div class="vol"><label for="vse">効果音(SE)</label><input type="range" id="vse" min="0" max="100" value="' + Math.round(settings.se * 100) + '"><output id="ose">' + Math.round(settings.se * 100) + '</output></div>' +
      '<div class="vol"><label for="vbgm">BGM</label><input type="range" id="vbgm" min="0" max="100" value="' + Math.round(settings.bgm * 100) + '"><output id="obgm">' + Math.round(settings.bgm * 100) + '</output></div>' +
      '<h3>エフェクトの濃さ</h3>' + [['me', '自分'], ['ally', '仲間(マルチ)']].map(([k, n]) => '<div class="vol"><label for="vfx' + k + '">' + n + '</label><input type="range" id="vfx' + k + '" data-fxa="' + k + '" min="0" max="100" step="5" value="' + settings.fxa[k] + '"><output id="ofx' + k + '">' + settings.fxa[k] + '%</output></div>').join('') +
      '<p class="note">音が出ないときは、画面を一度クリック(タップ)してください</p></div></div>';
  } else if (setTab === 'phr') {
    body = '<p class="note">マルチプレイ中に送れる言葉です。ギルド酒場でも狩りの最中でも、数字キー 1〜8 か画面のボタンで送れます(コントローラーは十字キー ↑ で出して、←→ で選び、B で発言)</p><ul class="list phr">' +
      settings.phrases.map((t, i) => '<li class="gear"><b class="pn">' + (i + 1) + '</b><input data-phr="' + i + '" maxlength="16" value="' + esc(t) + '" aria-label="定型文 ' + (i + 1) + '"></li>').join('') +
      '</ul><div class="row"><button class="btn sub2" data-act="resetphr">初期設定に戻す</button></div>';
  } else {
    const slot = setTab === 'key' ? 'key' : 'pad';
    body = (slot === 'key' ? '<div class="row" style="margin-bottom:10px"><button class="sbtn' + (settings.mouseAim ? '' : ' off') + '" data-act="mouseaim">マウスの方向を向く:' + (settings.mouseAim ? 'オン' : 'オフ') + '</button><button class="sbtn" data-act="wheelrev">ホイールを奥に回すと:' + (settings.wheelRev ? 'アイテム欄を右へ' : 'アイテム欄を左へ') + '</button></div>' :
      '<p class="note">' + (pad.on ? '接続中: ' + esc(pad.name.slice(0, 40)) : 'コントローラーが見つかりません。つないでボタンを押してください') + '</p><p class="note">左スティックで移動、右スティックで向き</p>') +
      '<ul class="list binds">' + ACTIONS.filter(a => slot === 'key' || !['up', 'down', 'left', 'right'].includes(a.id)).map(a => { const b = settings.bind[a.id];
        return '<li class="gear"><div><b>' + esc(a.name) + '</b>' + (slot === 'key' && b.alt ? ' <small>予備: ' + esc(codeName(b.alt)) + '</small>' : '') + '</div><button class="sbtn key" data-act="rebind" data-id="' + a.id + '" data-slot="' + slot + '">' + esc(codeName(b[slot])) + '</button></li>'; }).join('') +
      '</ul><p class="note">ボタンを押してから、割り当てたいキー' + (slot === 'key' ? '・マウスボタン' : '(コントローラーのボタン)') + 'を押します</p><div class="row"><button class="btn sub2" data-act="resetkeys">初期設定に戻す</button></div>';
  }
  const back = scene === 'hunt' ? 'resume' : scene === 'title' ? 'close' : 'close';
  show('<h2>設定</h2><div class="tabs">' + tabs.map(([k, n]) => '<button class="tab' + (k === setTab ? ' on' : '') + '" data-act="stab" data-t="' + k + '">' + n + '</button>').join('') + '</div>' + body +
    '<div class="row" style="margin-top:12px"><button class="btn" data-act="' + back + '">' + (scene === 'hunt' ? '狩りに戻る' : '閉じる') + '</button></div>');
  for (const inp of ovc.querySelectorAll('[data-phr]')) inp.addEventListener('change', () => { settings.phrases[+inp.dataset.phr] = inp.value.trim().slice(0, 16); saveSettings(); renderStamps(); });
  for (const r of ovc.querySelectorAll('[data-fxa]')) { const k = r.dataset.fxa; r.addEventListener('input', () => { settings.fxa[k] = +r.value; $('ofx' + k).textContent = r.value + '%'; }); r.addEventListener('change', saveSettings); } // エフェクトの濃さ
  for (const [id, key, out] of [['vse', 'se', 'ose'], ['vbgm', 'bgm', 'obgm']]) {
    const r = $(id); if (!r) continue;
    r.addEventListener('input', () => { settings[key] = r.value / 100; $(out).textContent = r.value; applyVolume(); });
    r.addEventListener('change', () => { saveSettings(); if (key === 'se') sfx('hit'); });
  }
}

// ---------- ボタン ----------
function pay(d, c) { for (const [k, n] of Object.entries(c.cost)) { d.items[k] -= n; if (d.items[k] <= 0) delete d.items[k]; } d.stats.zenny -= c.z; }
async function onButton(e) {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.act;
  sfx(a === 'close' || a === 'cancel' ? 'cancel' : b.dataset.tab || b.dataset.ctab || b.dataset.cell || b.dataset.wtype || b.dataset.try || b.dataset.eqtry || a === 'stab' ? 'tick' : a === 'host' || a === 'join' || b.dataset.quest || b.dataset.rejoin || a === 'village' ? 'decide' : 'ui');
  if (a === 'village') goVillage();
  else if (a === 'close') { if (scene === 'hunt' && paused && !ov.classList.contains('fail')) togglePause(); else hide(); } // 狩りの一時停止中は閉じると狩りに戻る
  else if (a === 'login') S.login().catch(err => { console.error(err); say('ログインに失敗しました'); });
  else if (a === 'logout') S.logout();
  else if (a === 'title') { if (net) { net.leave(); net = null; } hide(); setScene('title'); renderTitle(); openMenu(); }
  else if (a === 'records') recordsPanel();
  else if (a === 'book') bookPanel();
  else if (a === 'ctrl') { ctrlSel = 0; ctrlPanel(); }
  else if (b.dataset.ctype) { ctrlType = b.dataset.ctype; ctrlSel = 0; ctrlPanel(); }
  else if (b.dataset.cmove != null) { ctrlSel = +b.dataset.cmove; ctrlPanel(); }
  else if (a === 'chest') { chestSel = null; chestPanel(); }
  else if (a === 'craftp') craftPanel();
  else if (a === 'layer') layerPanel();
  else if (a === 'equipp') equipPanel();
  else if (a === 'resetphr') { settings.phrases = [...DEF_PHRASES]; saveSettings(); renderStamps(); settingsPanel(); }
  else if (b.dataset.plot) { plotFrom = 'mgr'; plotPanel(+b.dataset.plot); }
  else if (b.dataset.cpage) { chestPage = Math.max(0, chestPage + +b.dataset.cpage); chestPanel(); }
  else if (b.dataset.skpop) { eqSkPop = b.dataset.skpop === '1'; equipPanel(); }
  else if (b.dataset.pva) { pvAnim = b.dataset.pva; document.querySelectorAll('[data-pva]').forEach(x => x.classList.toggle('on', x.dataset.pva === pvAnim)); pvT0 = performance.now(); pvFrame(); }
  else if (b.dataset.insp) { inspTab = b.dataset.insp; inspDraw(); }
  else if (b.dataset.lytab) { lyTab = b.dataset.lytab; lySel = undefined; layerPanel(); }
  else if (b.dataset.layer !== undefined) { const id = b.dataset.layer; // 1回目は選ぶ(試しに見る)、もう一度押すと重ね着する
    if (lySel !== id) { lySel = id; layerPanel(); }
    else { await S.update(d => { d.stats.layer = d.stats.layer || {}; if (id) d.stats.layer[lyTab] = id; else delete d.stats.layer[lyTab]; }); lySel = undefined; sfx('decide'); refreshLook(); layerPanel(); } }
  else if (b.dataset.qtab) { qTab = b.dataset.qtab; questPanel(!!document.querySelector('[data-board]')); }
  else if (b.dataset.eqtab) { eqTab = b.dataset.eqtab; gemPick = null; eqWType = null; eqSel = null; equipPanel(); }
  else if (b.dataset.eqtry) { const eb = eqSel === b.dataset.eqtry && document.querySelector('[data-equip="' + b.dataset.eqtry + '"]'); if (eb) eb.click(); else { eqSel = b.dataset.eqtry; equipPanel(); } } // 選んでいるカードをもう一度押すと装備
  else if (b.dataset.ewt) { eqWType = b.dataset.ewt; eqSel = null; equipPanel(); }
  else if (b.dataset.pre) { // 装備のプリセット
    const op = b.dataset.pre, i = +b.dataset.i, nameIn = (($('pname') || {}).value || '').trim().slice(0, 16), st0 = data().stats;
    const snap = st => ({ n: nameIn, e: { ...st.equip }, ly: { ...(st.layer || {}) }, sk: Object.fromEntries(Object.values(st.equip).map(id => [id, (st.sock[id] || []).slice()])) });
    if (op === 'save') { const j = st0.presets.findIndex(p => !p); const k = j >= 0 ? j : st0.presets.length; if (k >= 100) { say('プリセットは100件までです'); return; } await S.update(d => { const p = snap(d.stats); if (!p.n) p.n = 'プリセット' + (k + 1); d.stats.presets[k] = p; }); say('今の装備を保存しました'); }
    else if (op === 'over') { await S.update(d => { const p = snap(d.stats); p.n = nameIn || (d.stats.presets[i] && d.stats.presets[i].n) || ''; d.stats.presets[i] = p; }); say('上書きしました'); }
    else if (op === 'name') { if (!nameIn) { say('名前の欄に新しい名前を入れてください'); return; } await S.update(d => { if (d.stats.presets[i]) d.stats.presets[i].n = nameIn; }); }
    else if (op === 'del') { await S.update(d => { d.stats.presets[i] = null; while (d.stats.presets.length && !d.stats.presets[d.stats.presets.length - 1]) d.stats.presets.pop(); }); }
    else if (op === 'load') {
      let miss = 0;
      await S.update(d => { const p = d.stats.presets[i]; if (!p) return false; const st = d.stats, have = new Set(st.gems.map(g => g.u));
        for (const k of ['w', 'g', 'b', 'k', 'f']) if (p.e[k] && st.owned.includes(p.e[k])) st.equip[k] = p.e[k]; else if (p.e[k]) miss++;
        st.layer = {}; for (const [k, v] of Object.entries(p.ly || {})) if (st.owned.includes(v)) st.layer[k] = v; // 重ね着もプリセットに入る
        for (const [id, arr] of Object.entries(p.sk)) { if (!st.owned.includes(id)) continue; const want = arr.map(u => u && have.has(u) ? u : null), ws = new Set(want.filter(Boolean));
          for (const [oid, oarr] of Object.entries(st.sock)) if (oid !== id) st.sock[oid] = oarr.map(u => ws.has(u) ? null : u); // ほかの装備から外して付け替える
          st.sock[id] = want; } });
      refreshLook(); sfx('decide'); say(miss ? '持っていない装備がありました(そこは今のまま)' : 'プリセットを呼び出しました');
    }
    equipPanel();
  }
  else if (b.dataset.ipre) { // 持ち物のプリセット
    const op = b.dataset.ipre, i = +b.dataset.i, nameIn = (($('ipname') || {}).value || '').trim().slice(0, 16);
    if (op === 'save') await S.update(d => { const it = {}; for (const [n, c] of Object.entries(d.stats.pouch)) if (c > 0) it[n] = c; d.stats.ipresets[i] = { n: nameIn || (d.stats.ipresets[i] && d.stats.ipresets[i].n) || '持ち物' + (i + 1), it }; });
    else if (op === 'del') await S.update(d => { d.stats.ipresets[i] = null; });
    else if (op === 'load') {
      const short = [];
      await S.update(d => { const p = d.stats.ipresets[i]; if (!p) return false; const P = d.stats.pouch, I = d.items;
        for (const [n, c] of Object.entries(P)) if (c > 0) I[n] = (I[n] || 0) + c; d.stats.pouch = {}; // いったん全部チェストへ
        for (const [n, c] of Object.entries(p.it)) { if (Object.keys(d.stats.pouch).length >= POUCH_SLOTS) break; const it = itemInfo(n), k = Math.min(c, I[n] || 0, it.max || 99); if (k < c) short.push(n); if (k > 0) { d.stats.pouch[n] = k; I[n] -= k; if (!I[n]) delete I[n]; } } });
      sfx('decide'); say(short.length ? '足りない物がありました: ' + short.join('・') : '手持ちをそろえました');
    }
    chestSel = null; chestPanel();
  }
  else if (a === 'home') homePanel();
  else if (a === 'farmmgr') farmPanel();
  else if (a === 'gofarm') { if (net) { net.leave(); net = null; say('部屋を出て農場へ向かいました'); } goFarm(); }
  else if (b.dataset.plant) { const k = b.dataset.plant, i = +b.dataset.i; await S.update(d => { if (!(d.items[k] > 0)) return false; d.items[k]--; if (!d.items[k]) delete d.items[k]; while (d.stats.farm.length <= i) d.stats.farm.push(null); d.stats.farm[i] = { s: k, at: Date.now() }; }); sfx('ui'); if (plotFrom === 'mgr') farmPanel(); else plotPanel(i); }
  else if (b.dataset.harvest) {
    const i = +b.dataset.harvest, f = data().stats.farm[i], c = f && CROPS[f.s]; if (!c || Date.now() < f.at + c.min * 60000) return;
    const n = c.n[0] + Math.floor(Math.random() * (c.n[1] - c.n[0] + 1)), seed = Math.random() < .35;
    await S.update(d => { d.items[c.yield] = (d.items[c.yield] || 0) + n; if (seed) d.items[f.s] = (d.items[f.s] || 0) + 1; d.stats.farm[i] = null; });
    sfx('potion'); say(c.yield + ' を ' + n + '個 収穫した' + (seed ? '(種も1つとれた)' : '')); if (b.dataset.from === 'mgr') farmPanel(); else plotPanel(i);
  }
  else if (b.dataset.craftit) {
    const r = RECIPES[+b.dataset.craftit], n = +b.dataset.n || 1;
    await S.update(d => { for (const [k, m] of Object.entries(r.in)) if ((d.items[k] || 0) < m * n) return false; for (const [k, m] of Object.entries(r.in)) { d.items[k] -= m * n; if (!d.items[k]) delete d.items[k]; } d.items[r.out] = (d.items[r.out] || 0) + r.n * n; });
    sfx('craft'); say(r.out + ' を ' + r.n * n + '個 作った'); craftPanel();
  }
  else if (b.dataset.ctab) { chestPage = 0; chestTab = b.dataset.ctab; chestPanel(); }
  else if (b.dataset.cell) { chestSel = { n: b.dataset.cell, w: b.dataset.w }; chestPanel(); }
  else if (b.dataset.mv) {
    const n = chestSel.n, it = itemInfo(n), want = +b.dataset.n;
    await S.update(d => {
      const P = d.stats.pouch, inC = d.items[n] || 0, inP = P[n] || 0;
      if (b.dataset.mv === 'in') { const k = Math.min(want, inC, it.max - inP); if (k <= 0) return false; d.items[n] = inC - k; if (!d.items[n]) delete d.items[n]; P[n] = inP + k; }
      else { const k = Math.min(want, inP); if (k <= 0) return false; P[n] = inP - k; if (!P[n]) delete P[n]; d.items[n] = inC + k; }
    });
    if (!((data().items[n] || 0) + (data().stats.pouch[n] || 0))) chestSel = null; else if (b.dataset.mv === 'in' && !data().items[n]) chestSel = { n, w: 'pouch' }; else if (b.dataset.mv === 'out' && !data().stats.pouch[n]) chestSel = { n, w: 'chest' };
    chestPanel();
  }
  else if (b.dataset.book) bookDetail(b.dataset.book);
  else if (a === 'appraise') doAppraise(+b.dataset.n || 1);
  else if (a === 'merge') doMerge();
  else if (a === 'mergeclr') { mergeSel = []; gemShop(); }
  else if (b.dataset.msel) { const u = b.dataset.msel, i = mergeSel.indexOf(u); if (i >= 0) mergeSel.splice(i, 1); else if (mergeSel.length < MERGE_N) mergeSel.push(u); gemShop(); }
  else if (b.dataset.grt) { gemRTab = +b.dataset.grt; ({ gs: gemShop, eq: equipPanel, pk: () => (b.dataset.pf === 'sm' ? smithPanel : equipPanel)() })[b.dataset.for](); }
  else if (a === 'gemshop') gemShop();
  else if (a === 'jewels') { eqTab = 'gem'; gemPick = null; equipPanel(); }
  else if (b.dataset.gpick) { gemPick = gemPick === b.dataset.gpick ? null : b.dataset.gpick; b.dataset.from === 'sm' ? smithPanel() : equipPanel(); }
  else if (b.dataset.sock && (b.dataset.from === 'eq' || b.dataset.from === 'sm')) { // 装備画面・鍛冶屋のスロット: 選んだ宝石をはめる / はまっている宝石を外す
    const id = b.dataset.sock, i = +b.dataset.i, cur = (data().stats.sock[id] || [])[i], again = b.dataset.from === 'sm' ? smithPanel : equipPanel;
    if (!gemPick && !cur) { say('つけたい宝石を選んでから、スロットを押してください'); return; }
    const u = gemPick || null; // 宝石を選んでいれば、はまっていても入れ替える。選んでいなければ外す
    await S.update(d => { for (const k of Object.keys(d.stats.sock)) d.stats.sock[k] = d.stats.sock[k].map(x => x === u && u ? null : x); // ほかのスロットにあれば外してから
      const n = slotsOf(id); const arr = (d.stats.sock[id] || []).slice(0, n); while (arr.length < n) arr.push(null); arr[i] = u; d.stats.sock[id] = arr; });
    sfx(u ? 'craft' : 'cancel'); gemPick = null; again();
  }
  else if (b.dataset.sock) { jewelPick = { id: b.dataset.sock, i: +b.dataset.i }; jewelPanel(); }
  else if (b.dataset.gem || a === 'unsock') {
    const { id, i } = jewelPick, u = b.dataset.gem || null;
    await S.update(d => { const n = slotsOf(id); const arr = (d.stats.sock[id] || []).slice(0, n); while (arr.length < n) arr.push(null); arr[i] = u; d.stats.sock[id] = arr; });
    if (u) sfx('craft'); jewelPick = null; jewelPanel();
  }
  else if (a === 'help') show('<h2>操作方法</h2>' + helpHTML() + '<button class="btn" data-act="close">閉じる</button>');
  else if (a === 'settings') { setTab = 'snd'; settingsPanel(); }
  else if (a === 'stab') { setTab = b.dataset.t; settingsPanel(); }
  else if (a === 'rebind') { b.textContent = '入力待ち…'; b.classList.add('wait'); waitInput(b.dataset.id, b.dataset.slot, () => settingsPanel()); }
  else if (a === 'resetkeys') { resetBinds(); settingsPanel(); }
  else if (a === 'edge') { settings.edge[b.dataset.w] = b.dataset.c; saveSettings(); settingsPanel(); }
  else if (a === 'quality') { settings.quality = b.dataset.q; gfx.q = b.dataset.q; saveSettings(); resize(); settingsPanel(); }
  else if (a === 'fullscreen') toggleFull();
  else if (a === 'mouseaim') { settings.mouseAim = !settings.mouseAim; saveSettings(); settingsPanel(); }
  else if (a === 'wheelrev') { settings.wheelRev = !settings.wheelRev; saveSettings(); settingsPanel(); }
  else if (a === 'account') { if (S.state().user) S.logout(); else S.login().catch(err => { console.error(err); say('ログインに失敗しました'); }); }
  else if (a === 'host') hostRoom();
  else if (a === 'hostsame') hostRoom(b.dataset.code);
  else if (b.dataset.rejoin) { const r = data().stats.rooms.find(x => x.code === b.dataset.rejoin); if (r && r.host && !b.dataset.asguest) hostRoom(r.code); else joinRoom(b.dataset.rejoin); }
  else if (a === 'join') joinRoom($('code').value);
  else if (a === 'hallmenu') hallMenu();
  else if (a === 'resume') togglePause();
  else if (a === 'retire') { // クエストリタイア: 失敗と同じ QUEST FAILED を出してから村へ(止めたまま)
    paused = true; playBgm('gameover', true, true);
    show('<div class="qfail"><img class="qft qimg" src="assets/ui/quest_failed.png" alt="QUEST FAILED"><p class="qfs">クエストをリタイアしました</p><button class="btn" data-act="back">村へ戻る</button><p class="sv" id="sv">セーブ中…</p></div>'); ov.classList.add('fail');
    S.recordHunt({ clear: false, time: 0, items: [], pouch: pouchNow(), sel: huntSel() }).then(() => { const e = $('sv'); if (e) e.textContent = S.state().status.text; }); }
  else if (a === 'back') backFromHunt();
  else if (a === 'savename') { const v = $('hn').value.trim().slice(0, 12); await S.update(d => { d.stats.hname = v; }); refreshLook(); homePanel(); }
  else if (b.dataset.sex || b.dataset.hair || b.dataset.hc) {
    await S.update(d => { const a = d.stats.ap; if (b.dataset.sex) a.s = b.dataset.sex; if (b.dataset.hair) a.h = b.dataset.hair; if (b.dataset.hc) a.c = b.dataset.hc; });
    refreshLook(); homePanel();
  }
  else if (b.dataset.tab) { smithTab = b.dataset.tab; if (smithTab === 'w') smithType = typeOf(data().stats.equip.w); smithPanel(); }
  else if (b.dataset.wtype) { smithType = b.dataset.wtype; smithPanel(); }
  else if (b.dataset.try) { const eb = smithSel === b.dataset.try && document.querySelector('[data-equip="' + b.dataset.try + '"]'); if (eb) eb.click(); else { smithSel = b.dataset.try; smithMade = null; smithPanel(); } } // 持っている装備は、選んでいるカードをもう一度押すと装備
  else if (b.dataset.craft) {
    const it = gear(b.dataset.craft); if (!it || !canPay(it) || data().stats.owned.includes(it.id)) return;
    await S.update(d => { pay(d, it); d.stats.owned.push(it.id); });
    say(it.name + ' を作った!'); sfx('craft'); smithMade = it.id; smithPanel(); // 作ったあと「装備する / ボックスに送る」を聞く
  } else if (b.dataset.tobox) { smithMade = null; say('ボックスに送りました'); smithPanel();
  } else if (b.dataset.equip) {
    const it = gear(b.dataset.equip); smithMade = null; await S.update(d => { d.stats.equip[isW(it) ? 'w' : it.slot] = it.id; dropLayerW(d.stats); }); refreshLook(); if (b.dataset.from === 'eq') equipPanel(); else smithPanel();
  } else if (b.dataset.up) {
    const it = gear(b.dataset.up), lv = data().stats.lv[it.id] || 0; if (lv >= MAX_LV) return;
    const c = upgradeCost(it, lv); if (!canPay(c)) { sfx('no'); return; }
    await S.update(d => { pay(d, c); d.stats.lv[it.id] = lv + 1; });
    say(it.name + ' を +' + (lv + 1) + ' に強化した!'); sfx('craft'); refreshLook(); smithPanel();
  } else if (b.dataset.stab) { shopTab = b.dataset.stab; shopPanel();
  } else if (b.dataset.sell) {
    const n = b.dataset.sell, k = +b.dataset.n || 1, pr = sellPrice(n);
    await S.update(d => { const c = Math.min(k, d.items[n] || 0); if (!c) return false; d.items[n] -= c; d.stats.zenny += c * pr; }); sfx('sell'); shopPanel();
  } else if (b.dataset.buy) {
    const it = SHOP.find(x => x.id === b.dataset.buy), n = +b.dataset.n || 1;
    await S.update(d => { if (d.stats.zenny < it.z * n) { sfx('no'); return false; } d.stats.zenny -= it.z * n; d.items[it.id] = (d.items[it.id] || 0) + n; }); sfx('buy'); shopPanel();
  } else if (b.dataset.quest) { hide(); departFromBoard(b.dataset.quest); }
  else if (b.dataset.lorder) lobbySend('lq', { q: b.dataset.lorder });
  else if (b.dataset.ljoin !== undefined) lobbySend('lj');
  else if (b.dataset.lleave !== undefined) lobbySend('ll');
}
ov.addEventListener('click', onButton);
$('titlebox').addEventListener('click', onButton);
$('press').addEventListener('click', openMenu);
$('titlebox').addEventListener('click', e => { if (!e.target.closest('button') && !$('press').hidden && S.state().ready) openMenu(); }); // 画面のどこを押してもはじまる
ov.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'code') { e.preventDefault(); joinRoom(e.target.value); } });
$('mapbtn').addEventListener('click', () => { if (scene === 'hall') leaveRoom(); else menuPanel(); });
town.farm = () => data().stats.farm; town.hr = () => data().stats.hr || 1;
$('pzb').addEventListener('click', togglePause);
// フルスクリーン(枠ごと画面いっぱいにして、16:9のまま中央に置く)
function toggleFull() {
  const f = document.querySelector('.frame');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if (f.requestFullscreen) f.requestFullscreen().catch(() => say('この端末ではフルスクリーンにできません'));
}
$('fsbtn').addEventListener('click', toggleFull);
$('fsbtn').hidden = true; // 全画面は設定(音と画質)のボタンから(持ち主の希望で画面のボタンは出さない)
document.addEventListener('fullscreenchange', () => { $('fsbtn').textContent = document.fullscreenElement ? '戻す' : '全画面'; setTimeout(resize, 50); });
$('chatbar').addEventListener('submit', e => { e.preventDefault(); const i = $('chatin'); sendChat(i.value); i.value = ''; i.blur(); });
// 定型文: 設定で変えられる。ギルド酒場でも狩りの最中でも、ボタンか数字キー1〜8(コントローラーは十字キーで1〜4)で送る
// コントローラーで定型文を選ぶ表示
let phSel = null;
function phShow() { let e = $('phsel'); if (!e) { e = document.createElement('div'); e.id = 'phsel'; stage.appendChild(e); } e.hidden = false;
  e.innerHTML = '<b>◀</b><span>' + esc(settings.phrases[phSel] || '') + '</span><b>▶</b><small>' + (phSel + 1) + '/8 ・ B: 発言 ・ ↑: やめる</small>'; }
function phClose() { phSel = null; const e = $('phsel'); if (e) e.hidden = true; }
function sayPhrase(i) {
  const t = settings.phrases[i]; if (!t || !net) return false;
  if (scene === 'hall') sendChat(t); else if (scene === 'hunt') huntChat(t); else return false;
  sfx('tick'); return true;
}
function renderStamps() { $('stamps').innerHTML = settings.phrases.map((t, i) => t ? '<button type="button" data-st="' + i + '" title="キー ' + (i + 1) + '"><i>' + (i + 1) + '</i>' + esc(t) + '</button>' : '').join(''); }
$('stamps').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (b) { sayPhrase(+b.dataset.st); b.blur(); } });
// スマホ: 左下の「定型文」ボタンで定型文を出す/しまう(押すと発言)。定型文の並びはボタンの上に出す
$('stb').addEventListener('click', e => { e.preventDefault(); stage.classList.toggle('ston'); sfx('tick'); });
if (matchMedia('(pointer:coarse)').matches) { const ls = document.createElement('div'); ls.id = 'lstack'; ls.append($('stamps'), $('party')); stage.appendChild(ls); stage.appendChild($('hlog')); } // スマホ: 左下に仲間の一覧、その上に定型文(縦に積む) // スマホ: 狩りの記録は右上(時間の下)へ。左は仲間の一覧
renderStamps();

// ---------- キー ----------
// コントローラーでメニューを動かす(十字キーで選び、Aで決定、Bで閉じる)
function padNav(c) {
  if (!c.startsWith('Pad')) return false;
  const box = !ov.hidden ? ovc : (scene === 'title' && !$('tmenu').hidden ? $('tmenu') : null);
  if (!box) return false;
  const items = [...box.querySelectorAll('button:not([disabled]),input')].filter(e => e.offsetParent);
  const i = items.indexOf(document.activeElement), cur = document.activeElement;
  if ((c === 'Pad14' || c === 'Pad15') && cur && cur.type === 'range') { cur.value = +cur.value + (c === 'Pad15' ? 5 : -5); cur.dispatchEvent(new Event('input')); cur.dispatchEvent(new Event('change')); return true; }
  const dir = { Pad12: [0, -1], Pad13: [0, 1], Pad14: [-1, 0], Pad15: [1, 0] }[c];
  if (dir) { // 押した向きで、いちばん近いボタンへ(2.22: 前は1つずつ順番に進むだけだった)
    let to = null; if (i >= 0) { const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let bs = 1e9;
      for (const e of items) { if (e === cur) continue; const q = e.getBoundingClientRect(), dx = Math.max(q.left - cx, 0, cx - q.right) * Math.sign(q.left + q.width / 2 - cx), dy = Math.max(q.top - cy, 0, cy - q.bottom) * Math.sign(q.top + q.height / 2 - cy);
        const f = dx * dir[0] + dy * dir[1], s = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]); if (f <= 1) continue; if (f + s * 2.5 < bs) { bs = f + s * 2.5; to = e; } } }
    else to = items[0];
    if (to) { to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'nearest' }); sfx('tick'); } return true; }
  if (c === 'Pad0') { if (i >= 0) cur.click(); else items[0]?.focus(); return true; }
  if (c === 'Pad1' || c === 'Pad9') { if (!ov.hidden) { if (scene === 'hunt' && paused) togglePause(); else hide(); } return true; }
  return true;
}
input.onDown = c => {
  if (/^(Pad|Arrow|Tab|Enter)/.test(c)) document.documentElement.classList.add('kbd'); // 選んでいる印の白い枠は、キーやコントローラーで動かしているときだけ出す
  if (isWaiting()) return;
  if (padNav(c)) return;
  const acts = actionsOf(c);
  if (c === 'KeyZ' && ov.hidden && !paused && net && (scene === 'hall' || scene === 'hunt')) { stage.classList.toggle('ston'); sfx('tick'); return; } // パソコン: Z で定型文のボタンを出す/しまう(押すと発言)
  { const m = /^Digit([1-8])$/.exec(c);
    if (m && ov.hidden && !paused && net && (scene === 'hall' || scene === 'hunt')) { sayPhrase(+m[1] - 1); return; } }
  // コントローラー: 十字↑で定型文を選ぶ(←→で選ぶ、Bで発言、もう一度↑でやめる)。十字↓は何もしない
  if (c.startsWith('Pad') && phSel != null) { if (!(ov.hidden && !paused && net && (scene === 'hall' || scene === 'hunt'))) phClose();
    else { if (c === 'Pad12') { phClose(); return; } if (c === 'Pad14' || c === 'Pad15') { phSel = (phSel + (c === 'Pad15' ? 1 : -1) + 8) % 8; phShow(); sfx('tick'); return; } if (c === 'Pad1') { sayPhrase(phSel); phClose(); return; } if (c === 'Pad13') return; } }
  if (c === 'Pad12' && ov.hidden && !paused && net && (scene === 'hall' || scene === 'hunt')) { phSel = 0; phShow(); sfx('tick'); return; }
  if (c === 'Pad13' || c === 'Pad12') return;
  if (scene === 'hunt') {
    if (acts.includes('menu')) { togglePause(); return; }
    if (paused || !ov.hidden) return;
    if (c === 'Mouse2' && net && inCamp()) { const m = mouseWorld(); if (inspectAt(m.x, m.y)) return; }
    for (const a of acts) {
      if (a === 'attack') huntButton('L', true, c.startsWith('Pad')); else if (a === 'sub') huntButton('R', true, c.startsWith('Pad')); else if (a === 'interact') huntPress('interact');
      else { const m = { roll: 'roll', potion: 'drink', hipotion: 'drinkG', item: 'item', itemNext: 'itemNext', itemPrev: 'itemPrev', ult: 'ult' }[a]; if (m) huntPress(m); }
    }
  } else if (isTown()) {
    if (!ov.hidden) { if (acts.includes('menu')) hide(); return; }
    if (c === 'Mouse0') { const m = mouseWorld(), n = nearSpot(), sp = spotAt(m.x, m.y); if (n && (sp === n || !sp && Math.hypot(m.x - n.x, m.y - (n.y + 30)) < 160)) { townPress('act'); return; } townClick(m.x, m.y); return; } // 近くの人・物を左クリックで話す・調べる
    if (c === 'Mouse2') { const m = mouseWorld(); if (inspectAt(m.x, m.y)) return; }
    if (acts.includes('menu')) { if (scene !== 'hall') menuPanel(); else show('<h2>メニュー</h2><div class="mbig"><button class="btn" data-act="close">もどる</button><button class="btn sub2" data-act="book">モンスター図鑑</button><button class="btn sub2" data-act="settings">設定</button></div>'); return; }
    if (acts.includes('interact') || c === 'T:attack') townPress('act');
  } else if (scene === 'title' && ov.hidden && !$('press').hidden && S.state().ready && (acts.length || c === 'Space' || c.startsWith('Pad'))) openMenu();
};
input.onUp = c => { if (scene !== 'hunt') return; const a = actionsOf(c); if (a.includes('attack')) huntButton('L', false, c.startsWith('Pad')); if (a.includes('sub')) huntButton('R', false, c.startsWith('Pad')); };

// ---------- タッチ ----------
if (matchMedia('(pointer:coarse)').matches) stage.classList.add('touch');
const jz = $('joy'), kn = $('knob'); let jid = null, jo = { x: 0, y: 0 };
jz.addEventListener('pointerdown', e => { e.preventDefault(); jid = e.pointerId; jz.setPointerCapture(jid); const r = stage.getBoundingClientRect(); jo = { x: e.clientX, y: e.clientY }; kn.style.left = (e.clientX - r.left) + 'px'; kn.style.top = (e.clientY - r.top) + 'px'; kn.style.display = 'block'; kn.firstChild.style.transform = ''; });
jz.addEventListener('pointermove', e => { if (e.pointerId !== jid) return; let dx = e.clientX - jo.x, dy = e.clientY - jo.y; const l = Math.hypot(dx, dy); joy.run = l > 80; const m = Math.min(l, 50); if (l > 0) { dx = dx / l * m; dy = dy / l * m; } joy.x = dx / 50; joy.y = dy / 50; kn.firstChild.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
const jEnd = e => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; joy.run = false; kn.style.display = 'none'; };
jz.addEventListener('pointerup', jEnd); jz.addEventListener('pointercancel', jEnd);
// パソコン: 狩りの間はマウスホイールの前後で右下のアイテムを切り替える
{ let wt = 0; cv.addEventListener('wheel', e => { if (scene !== 'hunt' || !ov.hidden || paused) return; e.preventDefault(); const n = performance.now(); if (n - wt < 110 || Math.abs(e.deltaY) < 1) return; wt = n; huntPress((e.deltaY > 0) !== settings.wheelRev ? 'itemNext' : 'itemPrev'); }, { passive: false }); } // 向きは設定で入れ替えられる(wheelRev)
// スマホ: 画面の右側をすばやくなぞると、その向きに回避
{ const sz = $('swz'); let sw = null;
  sz.addEventListener('pointerdown', e => { e.preventDefault(); sw = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; try { sz.setPointerCapture(e.pointerId); } catch { /* 無視 */ } });
  sz.addEventListener('pointerup', e => { if (!sw || e.pointerId !== sw.id) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, dt = performance.now() - sw.t; sw = null;
    if (scene === 'hunt' && ov.hidden && !paused && Math.hypot(dx, dy) > 36 && dt < 450) huntRollTo(Math.atan2(dy / YS, dx)); });
  sz.addEventListener('pointercancel', () => { sw = null; }); }
for (const b of document.querySelectorAll('.pad .tb')) {
  const c = b.dataset.c;
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); vdown(c); });
  const u = () => vup(c); b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u);
}

// ---------- セーブ表示・自動セーブ ----------
const svE = $('svs'); let svT = 0;
S.onChange(() => {
  if (scene === 'title') renderTitle();
  const st = S.state().status; if (!st.text) return;
  if (st.kind !== 'err') { svE.classList.remove('on'); return; } // 「セーブ中…」「セーブしました」は出さない(持ち主の希望)。失敗したときだけ出す
  svE.textContent = st.text; svE.className = 'svs ' + st.kind + ' on';
  clearTimeout(svT); if (st.kind !== 'busy') svT = setTimeout(() => svE.classList.remove('on'), 3500);
});
// 戦闘中以外にページを閉じる・裏に回すと自動セーブ
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && scene !== 'hunt') S.flush(); });
addEventListener('pagehide', () => { if (scene !== 'hunt') S.flush(); if (net) net.leave(); });

// ---------- ループ ----------
// はじめての人への道案内(2.23): 最初は依頼受付、初めて倒して素材が手に入ったら鍛冶屋。村だけ。どちらも1回すませたら、もう出ない
function guideTo() {
  if (scene !== 'village' || net) return null; const st = data().stats;
  if (!st.clears && !st.fails) return { id: 'quest', t: 'クエストを受けよう' };
  if (st.clears >= 1 && st.clears <= 3 && !st.owned.some(id => !firstGear.has(id)) && !Object.values(st.lv).some(v => v > 0) && [...WEAPONS, ...ARMORS].some(it => !st.owned.includes(it.id) && canPay(it))) return { id: 'smith', t: '新しい装備を作れる!' };
  return null;
}
const firstGear = new Set([...WEAPONS, ...ARMORS].filter(it => !Object.keys(it.cost || {}).length).map(it => it.id));
function townHud() {
  $('zen').textContent = data().stats.zenny + ' G';
  const n = nearSpot(), p = $('prompt'), t = n && ov.hidden ? (stage.classList.contains('touch') ? '調べる' : codeName((pad.on && settings.bind.interact.pad) || settings.bind.interact.key || settings.bind.interact.alt || '')) + ': ' + n.label : '';
  town.guide = ov.hidden ? guideTo() : null;
  if (p.textContent !== t) { p.textContent = t; p.classList.toggle('on', !!t); }
}
// 1コマの中でエラーが出ても、ゲームが固まらないように次のコマへ進む
function frame(now) {
  requestAnimationFrame(frame);
  try { tick(now); }
  catch (e) { setTint(null); setVar(null); resize(); if (!(now - frame.err < 5000)) { frame.err = now; console.error(e); } } // resize で描く設定も元に戻る
}
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  pollPad();
  stage.classList.toggle('mp', !!net);
  cv.style.cursor = (isTown()) && mouse.on && ov.hidden && spotAt(mouseWorld().x, mouseWorld().y) ? 'pointer' : scene === 'hunt' && ov.hidden ? 'url(assets/ui/cursor_aim.png) 24 24, crosshair' : ''; // 狩りの間は見やすい照準
  if (scene === 'hunt') { if (!paused) stepHunt(dt); drawHunt(); huntHud(); }
  else if (isTown()) { if (ov.hidden) stepTown(dt); drawTown(); townHud(); }
  else drawTitle(now);
  tickLog();
}
setScene('title'); renderTitle(); S.init();
// 画像と音をしまう入れ物(sw.js)。手元の試験(localhost)でも動く。使えないブラウザではふつうに読む
async function assetBox() {
  if (!('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('sw.js');
    if (navigator.serviceWorker.controller) return;
    await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 1500))]);
  } catch (e) { /* 使えなくても遊べる */ }
}
// 前回から中身が変わった物・なくなった物を入れ物から消す(消した物だけ読み直しになる)
async function dropChanged(mf) {
  if (!mf.h || !('caches' in window)) return;
  let old = {}; try { old = JSON.parse(localStorage.getItem('hta-asset-h') || '{}'); } catch { /* 無視 */ }
  try { const box = await caches.open('hta-assets-v1'), base = new URL('./', location.href).href;
    await Promise.all(Object.keys(old).filter(p => old[p] !== mf.h[p]).map(p => box.delete(base + p)));
  } catch { /* 無視 */ }
  try { localStorage.setItem('hta-asset-h', JSON.stringify(mf.h)); } catch { /* 無視 */ }
}
// 画像と音を全部読み込んでから「タップしてはじめる」を出す(途中で読むと絵がちらつくため)
(async () => {
  const fill = $('lfill'), num = $('lnum'); let a = 0, b = 0, ta = 1, tb = 1;
  const show = () => { const p = Math.round((a + b) / Math.max(1, ta + tb) * 100); fill.style.width = p + '%'; num.textContent = p + '%'; };
  try {
    await assetBox(); // 端末にしまった画像と音を使う(2回目からは増えた物・変わった物だけ読む)
    const mf = await fetch('assets/manifest.json', { cache: 'no-store' }).then(r => r.json()); ta = mf.img.length; tb = mf.audio.length;
    await dropChanged(mf);
    await Promise.all([preloadImages(mf.img, n => { a = n; show(); }), preloadAudio(mf.audio, n => { b = n; show(); })]);
  } catch (e) { /* 一覧が読めなくても遊べるように */ }
  $('loading').hidden = true; $('press').hidden = false;
})();
startUpdateCheck(); // ゲームが更新されたら左下に知らせる
// ロゴとUIの画像があれば使う
{ const lg = new Image(); lg.onload = () => { $('logoimg').src = lg.src; $('logoimg').hidden = false; document.querySelector('.logo').classList.add('has-img'); }; lg.src = 'assets/ui/logo.png'; }
{ const g = new Image(); g.onload = () => document.documentElement.classList.add('ui-gems'); g.src = 'assets/ui/gem.png'; }
{ let n = 0; for (const f of ['panel', 'button']) { const im = new Image(); im.onload = () => { if (++n === 2) document.documentElement.classList.add('ui-skin'); }; im.src = 'assets/ui/' + f + '.png'; } }
requestAnimationFrame(frame);
// 試験用(?local のときだけ)
if (new URLSearchParams(location.search).has('local')) window.__hg = { hostRoom, joinRoom, departFromBoard, get net() { return net; }, get scene() { return scene; }, showBubble };

// タイトルの右下にバージョン
{ const v = document.getElementById('ver'); if (v) v.textContent = 'バージョン ' + VERSION; }

// ダブルタップや右クリック・長押しで、ブラウザのメニューや拡大・文字の選択が出ないように(入力欄は除く)
{ const typing = e => e.target && e.target.closest && e.target.closest('input, textarea');
  document.addEventListener('contextmenu', e => e.preventDefault()); // 名前の欄でもメニューを出さない
  document.addEventListener('dblclick', e => { e.preventDefault(); if (typing(e)) { const t = e.target; t.setSelectionRange?.(t.value.length, t.value.length); } }, { passive: false });
  document.addEventListener('mousedown', e => { if (e.detail > 1) e.preventDefault(); }); // ダブルクリックで文字が選ばれない(名前の欄も)
  document.addEventListener('selectstart', e => { if (!typing(e)) e.preventDefault(); });
  for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, e => e.preventDefault()); }

// ---------- アプリ化(タイトルの右上) ----------
// ホーム画面に入れて開いている(アプリ化している)ときはボタンを出さない
{
  const isApp = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement || navigator.standalone === true;
  setupDebug(); // タイトル画面の右下のデバッグボタン
  const btn = $('appbtn'); let ask = null;
  const upd = () => { if (btn) btn.hidden = isApp(); };
  upd();
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; upd(); });
  addEventListener('appinstalled', () => { ask = null; if (btn) btn.hidden = true; });
  if (btn) btn.addEventListener('click', async e => { e.stopPropagation(); sfx('ui');
    if (ask) { ask.prompt(); const r = await ask.userChoice.catch(() => null); if (r && r.outcome === 'accepted') btn.hidden = true; ask = null; return; }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    show('<h2>アプリにする</h2><p class="sub">' + (ios ? 'Safari の下(または上)の「共有」ボタン(四角から矢印)を押して、「ホーム画面に追加」を選んでください。' : 'ブラウザのメニュー(右上の「︙」など)から「アプリをインストール」または「ホーム画面に追加」を選んでください。') + '</p><p class="note">ホーム画面のアイコンから開くと、画面いっぱいのアプリとして遊べます</p><button class="btn" data-act="close">閉じる</button>'); });
}

addEventListener('pointerdown', () => document.documentElement.classList.remove('kbd'), true);
addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.classList.add('kbd'); }, true);
