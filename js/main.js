// 全体の進行: タイトル → 村 ⇄ 集会所 → 狩り → 結果
import * as S from './save.js';
import { $, stage, useCtx, input, keys, vdown, vup, joy, say, tickLog, clearLog, esc, fmt } from './core.js';
import { drawHunter } from './sprites.js';
import { drawTitle } from './title.js';
import { startHunt, stepHunt, drawHunt, huntHud, huntPress, huntRelease } from './hunt.js';
import { enterTown, leaveTown, stepTown, drawTown, townPress, town, nearSpot, sendChat, setTownLook, showBubble } from './town.js';
import { Net, MAX_PLAYERS } from './net.js';
import { SEXES, HAIRS, HAIR_COLORS, WEAPONS, ARMORS, SLOTS, SHOP, QUESTS, MAX_LV, quest, gear, upgradeCost, atkOf, defOf, totalDef, gearOf, lookOf } from './data.js';

let scene = 'title', net = null, paused = false, last = performance.now(), result = null, smithTab = 'w';
const ov = $('ov'), ovc = $('ovc');
const data = () => S.state().data;
const hname = () => data().stats.hname || (S.state().user ? S.state().user.name.split(/\s/)[0].slice(0, 12) : '') || 'ハンター';

// ---------- 画面の切り替え ----------
function setScene(s) {
  scene = s; stage.dataset.scene = s === 'hall' ? 'hall town' : s === 'village' ? 'town' : s;
  $('bigbtn').textContent = s === 'hunt' ? '攻撃' : '調べる';
  $('mapbtn').textContent = s === 'hall' ? '村へ' : 'メニュー';
  last = performance.now();
}
function show(h) { ovc.innerHTML = h; ov.hidden = false; const b = ovc.querySelector('button,input'); if (b) b.focus(); }
function hide() { ov.hidden = true; }
keys.block = () => !ov.hidden;

// ---------- タイトル ----------
const HELP = '<details class="help"><summary>操作方法</summary><dl><dt>移動</dt><dd>WASD・矢印 (Shiftでダッシュ)</dd><dt>話す・調べる</dt><dd>F / Enter</dd><dt>攻撃コンボ</dt><dd>J 連打</dd><dt>溜め斬り</dt><dd>K 長押し→離す</dd><dt>回避</dt><dd>Space</dd><dt>ポーション / ハイポーション</dt><dd>E / Q</dd><dt>砥石</dt><dd>R</dd><dt>一時停止</dt><dd>P・Esc(ソロのみ)</dd></dl></details>';
function renderTitle() {
  const st = S.state(), d = st.data;
  $('tacct').textContent = !st.ready ? '読み込み中…' : !st.cloud ? 'オフラインモード(この端末に保存)' : st.user ? st.user.name + ' でログイン中' : 'ゲストで遊んでいます(ログインでクラウド保存)';
  const ab = $('acctbtn'); ab.hidden = !st.cloud; ab.textContent = st.user ? 'ログアウト' : 'Googleでログイン';
  $('press').disabled = !st.ready;
}
function openMenu() { $('press').hidden = true; $('tmenu').hidden = false; setTimeout(() => { const b = $('tmenu').querySelector('button'); if (b && scene === 'title') b.focus(); }, 250); } // すぐにフォーカスすると押したキーで決定されてしまう
function recordsPanel() {
  const d = data();
  show('<h2>ハンター記録</h2><p class="sub">' + esc(hname()) + ' / 所持金 ' + d.stats.zenny + ' z</p><dl><dt>討伐数</dt><dd>' + d.stats.clears + '</dd><dt>失敗</dt><dd>' + d.stats.fails + '</dd><dt>最速タイム</dt><dd>' + (d.stats.best != null ? fmt(d.stats.best) : '—') + '</dd></dl><button class="btn" data-act="close">閉じる</button>');
}
function goVillage(from) {
  leaveTown(); setScene('village');
  enterTown('village', { ap: data().stats.ap, gear: gearOf(data().stats), name: hname(), from });
  $('place').textContent = 'ナギの村'; hide(); clearLog();
}

// ---------- 村の施設 ----------
const have = (k) => data().items[k] || 0;
function costHTML(it) {
  const parts = Object.entries(it.cost).map(([k, n]) => '<span class="' + (have(k) >= n ? 'ok' : 'ng') + '">' + esc(k) + ' ' + have(k) + '/' + n + '</span>');
  parts.push('<span class="' + (data().stats.zenny >= it.z ? 'ok' : 'ng') + '">' + it.z + ' z</span>');
  return parts.join('');
}
const canPay = c => Object.entries(c.cost).every(([k, n]) => have(k) >= n) && data().stats.zenny >= c.z;
const canMake = canPay;
const refreshLook = () => setTownLook(data().stats.ap, gearOf(data().stats), hname());
const isW = it => WEAPONS.includes(it);
function smithPanel() {
  const st = data().stats, tabs = [{ k: 'w', name: '武器' }, ...SLOTS];
  const list = smithTab === 'w' ? WEAPONS : ARMORS.filter(a => a.slot === smithTab);
  const row = it => {
    const own = st.owned.includes(it.id), lv = st.lv[it.id] || 0, eq = Object.values(st.equip).includes(it.id);
    const stat = isW(it) ? '攻撃 ×' + atkOf(it, lv).toFixed(2) : '防御 +' + (defOf(it, lv) * 100).toFixed(1) + '%';
    let body = '', btn;
    if (!own) { body = '<div class="cost">' + costHTML(it) + '</div>'; btn = '<button class="sbtn" data-craft="' + it.id + '"' + (canPay(it) ? '' : ' disabled') + '>作る</button>'; }
    else {
      const up = lv < MAX_LV ? upgradeCost(it, lv) : null;
      body = up ? '<div class="cost"><span>強化 +' + (lv + 1) + ':</span>' + costHTML(up) + '</div>' : '<div class="cost"><span>最大まで強化済み</span></div>';
      btn = '<div class="bcol">' + (eq ? '<span class="tag">装備中</span>' : '<button class="sbtn" data-equip="' + it.id + '">装備</button>') +
        (up ? '<button class="sbtn up" data-up="' + it.id + '"' + (canPay(up) ? '' : ' disabled') + '>強化</button>' : '') + '</div>';
    }
    return '<li class="gear"><div><b>' + esc(it.name) + (lv ? ' <span class="lv">+' + lv + '</span>' : '') + '</b> <small>' + stat + '</small>' + body + '</div>' + btn + '</li>';
  };
  show('<h2>加工屋</h2><p class="sub">「素材を持ってきな。作るのも鍛えるのも任せとけ」 所持金 ' + st.zenny + ' z</p>' +
    '<div class="tabs">' + tabs.map(t => '<button class="tab' + (t.k === smithTab ? ' on' : '') + '" data-tab="' + t.k + '">' + t.name + '</button>').join('') + '</div>' +
    '<ul class="list">' + list.map(row).join('') + '</ul>' +
    '<p class="note">攻撃 ×' + atkOf(gear(st.equip.w), st.lv[st.equip.w]).toFixed(2) + ' / 防御 ' + Math.round(totalDef(st) * 100) + '%(4部位の合計)</p><button class="btn sub2" data-act="close">閉じる</button>');
}
function shopPanel() {
  const st = data().stats;
  show('<h2>アイテム屋</h2><p class="sub">「いらっしゃい!」 所持金 ' + st.zenny + ' z</p><ul class="list">' + SHOP.map(it => '<li class="gear"><div><b>' + esc(it.name) + '</b> <small>' + it.z + ' z</small><div class="cost"><span>' + esc(it.desc) + '</span><span>所持 ' + st.potG + '/' + it.max + '</span></div></div><button class="sbtn" data-buy="' + it.id + '"' + (st.zenny >= it.z && st.potG < it.max ? '' : ' disabled') + '>買う</button></li>').join('') + '</ul><p class="note">ポーション(10個)は毎回支給されます</p><button class="btn sub2" data-act="close">閉じる</button>');
}
function homePanel() {
  const st = data().stats, it = Object.entries(data().items);
  show('<h2>自宅</h2><h3>ハンターの名前</h3><div class="cin"><input id="hn" maxlength="12" value="' + esc(hname()) + '" aria-label="名前"><button class="sbtn" data-act="savename">変更</button></div>' +
    '<h3>見た目</h3><canvas id="pv" class="pv" width="240" height="200" aria-label="見た目のプレビュー"></canvas>' +
    '<div class="seg">' + SEXES.map(x => '<button class="tab' + (st.ap.s === x.id ? ' on' : '') + '" data-sex="' + x.id + '">' + x.name + '</button>').join('') + '</div>' +
    '<div class="seg">' + HAIRS.map(x => '<button class="tab' + (st.ap.h === x.id ? ' on' : '') + '" data-hair="' + x.id + '">' + x.name + '</button>').join('') + '</div>' +
    '<div class="seg">' + HAIR_COLORS.map(c => '<button class="sw' + (st.ap.c === c ? ' on' : '') + '" data-hc="' + c + '" style="--c:' + c + '" aria-label="髪の色 ' + c + '"></button>').join('') + '</div>' +
    '<h3>装備</h3><ul class="chips">' + ['w', 'g', 'b', 'k', 'f'].map(k => { const it = gear(st.equip[k]), lv = st.lv[it.id] || 0; return '<li>' + (k === 'w' ? '武器' : SLOTS.find(x => x.k === k).name) + ':' + esc(it.name) + (lv ? ' +' + lv : '') + '</li>'; }).join('') + '</ul><p class="note">作成・変更・強化は加工屋で</p>' +
    '<h3>アイテムボックス</h3>' + (it.length ? '<ul class="chips">' + it.map(([k, v]) => '<li>' + esc(k) + ' ×' + (v | 0) + '</li>').join('') + '</ul>' : '<p class="note">素材はまだありません</p>') +
    '<p class="note">ハイポーション ×' + st.potG + ' / 所持金 ' + st.zenny + ' z</p><button class="btn sub2" data-act="close">閉じる</button>');
  drawPreview();
}
// 自宅のプレビュー(本物と同じ描き方で、少し大きく)
function drawPreview() {
  const c = $('pv'); if (!c) return;
  const g = c.getContext('2d'), st = data().stats, back = useCtx(g);
  try {
    g.clearRect(0, 0, c.width, c.height);
    g.save(); g.translate(120, 180); g.scale(1.9, 1.9);
    drawHunter(0, 0, { face: -1, act: null, moving: false, walk: 0 }, lookOf(st.ap, gearOf(st)));
    g.restore();
  } finally { back(); }
}
function questPanel(multi) {
  show('<h2>' + (multi ? 'クエストボード' : 'クエスト受付') + '</h2><p class="sub">' + (multi ? '部屋の全員で出発します(' + net.players.size + '人)' : '「どのクエストに行きますか?」') + '</p><ul class="list">' +
    QUESTS.map(q => '<li class="gear"><div><b>' + esc(q.name) + '</b> <small>' + '★'.repeat(q.stars) + '</small><div class="cost"><span>' + esc(q.desc) + '</span>' + (q.monster ? '<span>報酬 ' + q.reward + ' z</span>' : '') + '</div></div>' +
      (q.monster ? '<button class="sbtn" data-quest="' + q.id + '">出発</button>' : '<span class="tag">準備中</span>') + '</li>').join('') +
    '</ul><button class="btn sub2" data-act="close">閉じる</button>');
}
function hallMenu() {
  show('<h2>集会所</h2><p class="sub">仲間と集まって一緒に狩りへ(最大' + MAX_PLAYERS + '人)</p>' +
    '<button class="btn" data-act="host">部屋を作る</button>' +
    '<h3>部屋番号で参加</h3><div class="cin"><input id="code" maxlength="4" placeholder="例: K7QX" autocapitalize="characters" aria-label="部屋番号"><button class="sbtn" data-act="join">参加</button></div>' +
    '<p class="note">プレイヤー同士のブラウザを直接つなぎます。一部のネット環境(会社・学校など)ではつながらないことがあります。</p>' +
    '<button class="btn sub2" data-act="close">やめる</button>');
}
function menuPanel() {
  show('<h2>メニュー</h2><button class="btn" data-act="close">村にもどる</button><div class="row" style="margin-top:12px"><button class="btn sub2" data-act="title">タイトルへ</button></div>' + HELP);
}

// 施設に話しかけた
town.onInteract = id => {
  if (id === 'smith') smithPanel();
  else if (id === 'shop') shopPanel();
  else if (id === 'home') homePanel();
  else if (id === 'quest') questPanel(false);
  else if (id === 'hall') hallMenu();
  else if (id === 'hallquest') { if (net.isHost) questPanel(true); else say('部屋主がクエストを選びます'); }
  else if (id === 'hallnpc') say('「部屋番号 ' + net.code + ' を仲間に伝えてくださいね!」');
  else if (id === 'exit') leaveRoom();
};

// ---------- 集会所(マルチ) ----------
function setupNet(n) {
  net = n;
  net.on('roster', () => renderMembers(), 'main');
  net.on('joined', (m, id) => { const p = net.players.get(id); if (p) say(p.name + ' が入室しました'); }, 'main');
  net.on('peerleft', id => say('ハンターが退出しました'), 'main');
  net.on('hostlost', () => { const inHunt = scene === 'hunt'; net = null; goVillage('hall'); show('<h2>部屋が閉じられました</h2><p class="sub">部屋主との接続が切れました' + (inHunt ? '。狩りの報酬は受け取れませんでした' : '') + '</p><button class="btn" data-act="close">OK</button>'); }, 'main');
  net.on('go', m => { if (!net.isHost) depart(m.q, m.seed, m.slots); }, 'main');
}
async function hostRoom() {
  show('<h2>部屋を作成中…</h2><p class="note">通信サーバーに接続しています</p>');
  try { setupNet(await Net.host({ name: hname(), ap: data().stats.ap, gear: gearOf(data().stats) })); enterHall(); }
  catch (e) { console.error(e); show('<h2>部屋を作れませんでした</h2><p class="sub">' + esc(e.message || '通信エラー') + '</p><button class="btn" data-act="hallmenu">もどる</button>'); }
}
async function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 4) { say('部屋番号は4文字です'); return; }
  show('<h2>部屋に参加中…</h2><p class="note">部屋番号 ' + esc(code) + '</p>');
  try { setupNet(await Net.join(code, { name: hname(), ap: data().stats.ap, gear: gearOf(data().stats) })); enterHall(); say('部屋 ' + code + ' に参加しました'); }
  catch (e) { console.error(e); show('<h2>参加できませんでした</h2><p class="sub">' + esc(e.message || '通信エラー') + '</p><button class="btn" data-act="hallmenu">もどる</button>'); }
}
function enterHall() {
  leaveTown(); setScene('hall');
  enterTown('hall', { net, ap: data().stats.ap, gear: gearOf(data().stats), name: hname() });
  hide(); clearLog(); renderMembers();
  say(net.isHost ? '部屋番号 ' + net.code + ' — 仲間に伝えよう' : '集会所に入りました');
}
function renderMembers() {
  if (!net) { $('members').innerHTML = ''; return; }
  $('place').textContent = '集会所 ' + net.code + '(' + net.players.size + '/' + MAX_PLAYERS + ')';
  $('members').innerHTML = [...net.players].map(([id, p]) => '<div>' + (id === net.hostId || (net.isHost && id === net.myId) ? '★ ' : '') + esc(p.name) + (id === net.myId ? '(あなた)' : '') + '</div>').join('');
}
function leaveRoom() {
  if (net) { net.leave(); net = null; }
  goVillage('hall'); say('集会所を出ました');
}

// ---------- 狩り ----------
function depart(qid, seed, slots) {
  const q = quest(qid); if (!q || !q.monster) return;
  S.save(); // 出発前に自動セーブ
  leaveTown(); if (net) net.clear('hunt');
  setScene('hunt'); hide(); paused = false;
  startHunt({ quest: q, net, seed, save: data(), name: hname(), slot: slots ? slots[net.myId] || 0 : 0, party: net ? net.players.size : 1, onEnd: showResult });
}
function departFromBoard(qid) {
  const seed = 1 + Math.floor(Math.random() * 1e6);
  if (net) {
    const slots = {}; [...net.players.keys()].forEach((id, i) => { slots[id] = i; });
    net.broadcast({ t: 'go', q: qid, seed, slots });
    depart(qid, seed, slots);
  } else depart(qid, seed, null);
}
function showResult(r) {
  if (scene !== 'hunt') return;
  result = r;
  const stats = '<dl><dt>経過時間</dt><dd>' + fmt(r.time) + '</dd><dt>頭部破壊</dt><dd>' + (r.broken.head ? '成功' : '—') + '</dd><dt>剛腕破壊</dt><dd>' + (r.broken.arm ? '成功' : '—') + '</dd><dt>魔晶石破壊</dt><dd>' + (r.broken.crystal ? '成功' : '—') + '</dd><dt>力尽き</dt><dd>' + r.carts + ' / 3</dd><dt>回避成功</dt><dd>' + r.dodge + '回</dd></dl>';
  const back = '<button class="btn" data-act="back">' + (net ? '集会所へ戻る' : '村へ戻る') + '</button>';
  if (r.clear) show('<h2>クエストクリア!</h2><p class="sub">討伐タイム ' + fmt(r.time) + ' / 報酬 ' + r.zenny + ' z</p>' + stats + '<ul class="chips">' + r.items.map(([k, n]) => '<li' + (k === '地脈の宝玉' ? ' class="rare"' : '') + '>' + esc(k) + ' ×' + n + '</li>').join('') + '</ul><p class="sv" id="sv">セーブ中…</p>' + back);
  else show('<h2>クエスト失敗</h2><p class="sub">' + esc(r.why) + '</p>' + stats + '<p class="sv" id="sv">セーブ中…</p>' + back);
  S.recordHunt(r).then(() => { const e = $('sv'); if (e) e.textContent = S.state().status.text; }); // 帰還後に自動セーブ
}
function backFromHunt() {
  if (net) { net.clear('hunt'); enterHall(); } else goVillage();
}
function togglePause() {
  if (net) { say('マルチプレイ中は一時停止できません'); return; }
  if (!paused) { paused = true; show('<h2>一時停止</h2><button class="btn" data-act="resume">狩りに戻る</button><div class="row" style="margin-top:12px"><button class="btn sub2" data-act="retire">リタイアして村へ</button></div>'); }
  else { paused = false; hide(); last = performance.now(); }
}

// ---------- ボタン ----------
function pay(d, c) { for (const [k, n] of Object.entries(c.cost)) { d.items[k] -= n; if (d.items[k] <= 0) delete d.items[k]; } d.stats.zenny -= c.z; }
async function onButton(e) {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'village') goVillage();
  else if (a === 'close') hide();
  else if (a === 'login') S.login().catch(err => { console.error(err); say('ログインに失敗しました'); });
  else if (a === 'logout') S.logout();
  else if (a === 'title') { if (net) { net.leave(); net = null; } hide(); setScene('title'); renderTitle(); openMenu(); }
  else if (a === 'records') recordsPanel();
  else if (a === 'help') show('<h2>操作方法</h2>' + HELP.replace('<details class="help">', '<div class="help">').replace('<summary>操作方法</summary>', '').replace('</details>', '</div>') + '<button class="btn" data-act="close">閉じる</button>');
  else if (a === 'account') { if (S.state().user) S.logout(); else S.login().catch(err => { console.error(err); say('ログインに失敗しました'); }); }
  else if (a === 'host') hostRoom();
  else if (a === 'join') joinRoom($('code').value);
  else if (a === 'hallmenu') hallMenu();
  else if (a === 'resume') togglePause();
  else if (a === 'retire') { paused = false; S.recordHunt({ clear: false, time: 0, items: [], potG: data().stats.potG }); goVillage(); }
  else if (a === 'back') backFromHunt();
  else if (a === 'savename') { const v = $('hn').value.trim().slice(0, 12); await S.update(d => { d.stats.hname = v; }); refreshLook(); homePanel(); }
  else if (b.dataset.sex || b.dataset.hair || b.dataset.hc) {
    await S.update(d => { const a = d.stats.ap; if (b.dataset.sex) a.s = b.dataset.sex; if (b.dataset.hair) a.h = b.dataset.hair; if (b.dataset.hc) a.c = b.dataset.hc; });
    refreshLook(); homePanel();
  }
  else if (b.dataset.tab) { smithTab = b.dataset.tab; smithPanel(); }
  else if (b.dataset.craft) {
    const it = gear(b.dataset.craft); if (!it || !canPay(it)) return;
    await S.update(d => { pay(d, it); d.stats.owned.push(it.id); d.stats.equip[isW(it) ? 'w' : it.slot] = it.id; });
    say(it.name + ' を作った!'); refreshLook(); smithPanel();
  } else if (b.dataset.equip) {
    const it = gear(b.dataset.equip); await S.update(d => { d.stats.equip[isW(it) ? 'w' : it.slot] = it.id; }); refreshLook(); smithPanel();
  } else if (b.dataset.up) {
    const it = gear(b.dataset.up), lv = data().stats.lv[it.id] || 0; if (lv >= MAX_LV) return;
    const c = upgradeCost(it, lv); if (!canPay(c)) return;
    await S.update(d => { pay(d, c); d.stats.lv[it.id] = lv + 1; });
    say(it.name + ' を +' + (lv + 1) + ' に強化した!'); refreshLook(); smithPanel();
  } else if (b.dataset.buy) {
    const it = SHOP.find(s => s.id === b.dataset.buy);
    await S.update(d => { if (d.stats.zenny < it.z || d.stats.potG >= it.max) return false; d.stats.zenny -= it.z; d.stats.potG++; }); shopPanel();
  } else if (b.dataset.quest) { hide(); departFromBoard(b.dataset.quest); }
}
ov.addEventListener('click', onButton);
$('titlebox').addEventListener('click', onButton);
$('press').addEventListener('click', openMenu);
ov.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'code') { e.preventDefault(); joinRoom(e.target.value); } });
$('mapbtn').addEventListener('click', () => { if (scene === 'hall') leaveRoom(); else menuPanel(); });
$('pzb').addEventListener('click', togglePause);
$('chatbar').addEventListener('submit', e => { e.preventDefault(); const i = $('chatin'); sendChat(i.value); i.value = ''; i.blur(); });
for (const b of document.querySelectorAll('[data-st]')) b.addEventListener('click', () => sendChat(b.dataset.st));

// ---------- キー ----------
input.onDown = c => {
  if (scene === 'hunt') {
    if (c === 'Escape' || c === 'KeyP') { togglePause(); return; }
    if (paused || !ov.hidden) return;
    const m = { KeyJ: 'atk', KeyK: 'charge', Space: 'roll', KeyE: 'drink', KeyQ: 'drinkG', KeyR: 'whet' }[c]; if (m) huntPress(m);
  } else if (scene === 'village' || scene === 'hall') {
    if (!ov.hidden) { if (c === 'Escape') hide(); return; }
    if (c === 'Escape') { if (scene === 'village') menuPanel(); return; }
    if (['KeyF', 'KeyJ', 'Enter', 'Space', 'KeyE'].includes(c)) townPress('act');
  } else if (scene === 'title' && ov.hidden && !$('press').hidden && S.state().ready && ['Enter', 'Space', 'KeyJ', 'KeyF'].includes(c)) openMenu();
};
input.onUp = c => { if (scene === 'hunt' && c === 'KeyK') huntRelease('charge'); };

// ---------- タッチ ----------
if (matchMedia('(pointer:coarse)').matches) stage.classList.add('touch');
const jz = $('joy'), kn = $('knob'); let jid = null, jo = { x: 0, y: 0 };
jz.addEventListener('pointerdown', e => { e.preventDefault(); jid = e.pointerId; jz.setPointerCapture(jid); const r = stage.getBoundingClientRect(); jo = { x: e.clientX, y: e.clientY }; kn.style.left = (e.clientX - r.left) + 'px'; kn.style.top = (e.clientY - r.top) + 'px'; kn.style.display = 'block'; kn.firstChild.style.transform = ''; });
jz.addEventListener('pointermove', e => { if (e.pointerId !== jid) return; let dx = e.clientX - jo.x, dy = e.clientY - jo.y; const l = Math.hypot(dx, dy); joy.run = l > 80; const m = Math.min(l, 50); if (l > 0) { dx = dx / l * m; dy = dy / l * m; } joy.x = dx / 50; joy.y = dy / 50; kn.firstChild.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
const jEnd = e => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; joy.run = false; kn.style.display = 'none'; };
jz.addEventListener('pointerup', jEnd); jz.addEventListener('pointercancel', jEnd);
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
  svE.textContent = st.text; svE.className = 'svs ' + st.kind + ' on';
  clearTimeout(svT); if (st.kind !== 'busy') svT = setTimeout(() => svE.classList.remove('on'), 3500);
});
// 戦闘中以外にページを閉じる・裏に回すと自動セーブ
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && scene !== 'hunt') S.flush(); });
addEventListener('pagehide', () => { if (scene !== 'hunt') S.flush(); if (net) net.leave(); });

// ---------- ループ ----------
function townHud() {
  $('zen').textContent = data().stats.zenny + ' z';
  const n = nearSpot(), p = $('prompt'), t = n && ov.hidden ? (stage.classList.contains('touch') ? '調べる: ' : 'F: ') + n.label : '';
  if (p.textContent !== t) { p.textContent = t; p.classList.toggle('on', !!t); }
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (scene === 'hunt') { if (!paused) stepHunt(dt); drawHunt(); huntHud(); }
  else if (scene === 'village' || scene === 'hall') { if (ov.hidden) stepTown(dt); drawTown(); townHud(); }
  else drawTitle(now);
  tickLog();
  requestAnimationFrame(frame);
}
setScene('title'); renderTitle(); S.init();
// ロゴとUIの画像があれば使う
{ const lg = new Image(); lg.onload = () => { $('logoimg').src = lg.src; $('logoimg').hidden = false; document.querySelector('.logo').classList.add('has-img'); }; lg.src = 'assets/ui/logo.png'; }
{ let n = 0; for (const f of ['panel', 'button']) { const im = new Image(); im.onload = () => { if (++n === 2) document.documentElement.classList.add('ui-skin'); }; im.src = 'assets/ui/' + f + '.png'; } }
requestAnimationFrame(frame);
// 試験用(?local のときだけ)
if (new URLSearchParams(location.search).has('local')) window.__hg = { hostRoom, joinRoom, departFromBoard, get net() { return net; }, get scene() { return scene; }, showBubble };
