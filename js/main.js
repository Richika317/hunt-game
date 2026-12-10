// 全体の進行: タイトル → 村 ⇄ 集会所 → 狩り → 結果
import * as S from './save.js';
import { $, stage, input, keys, vdown, vup, joy, say, tickLog, clearLog, esc, fmt } from './core.js';
import { startHunt, stepHunt, drawHunt, huntHud, huntPress, huntRelease } from './hunt.js';
import { enterTown, leaveTown, stepTown, drawTown, townPress, town, nearSpot, sendChat, setTownAvatar, showBubble } from './town.js';
import { Net, MAX_PLAYERS } from './net.js';
import { AVATARS, WEAPONS, ARMORS, SHOP, QUESTS, quest, gear } from './data.js';

let scene = 'title', net = null, paused = false, last = performance.now(), result = null;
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
  const s = S.state();
  if (!s.ready) { show('<h2>ひと狩りプロトタイプ</h2><p class="note">セーブデータを読み込み中…</p>'); return; }
  const d = s.data;
  const acct = !s.cloud ? '<p class="note">オフラインモード(この端末に保存)</p>'
    : s.user ? '<p class="who">' + esc(s.user.name) + ' でログイン中 <button class="lnk" data-act="logout">ログアウト</button></p>'
      : '<p class="who"><button class="btn g" data-act="login">Googleでログイン</button></p><p class="note">ログインすると素材と記録がクラウドに保存されます</p>';
  show('<h2>ひと狩りプロトタイプ</h2><p class="sub">ハンター ' + esc(hname()) + ' / 所持金 ' + d.stats.zenny + ' z</p>' + acct +
    '<button class="btn" data-act="village">村へ行く</button>' +
    '<h3>ハンター記録</h3><dl><dt>討伐数</dt><dd>' + d.stats.clears + '</dd><dt>失敗</dt><dd>' + d.stats.fails + '</dd><dt>最速タイム</dt><dd>' + (d.stats.best != null ? fmt(d.stats.best) : '—') + '</dd></dl>' + HELP);
}
function goVillage(from) {
  leaveTown(); setScene('village');
  enterTown('village', { av: data().stats.avatar, name: hname(), from });
  $('place').textContent = 'ナギの村'; hide(); clearLog();
}

// ---------- 村の施設 ----------
const have = (k) => data().items[k] || 0;
function costHTML(it) {
  const parts = Object.entries(it.cost).map(([k, n]) => '<span class="' + (have(k) >= n ? 'ok' : 'ng') + '">' + esc(k) + ' ' + have(k) + '/' + n + '</span>');
  parts.push('<span class="' + (data().stats.zenny >= it.z ? 'ok' : 'ng') + '">' + it.z + ' z</span>');
  return parts.join('');
}
const canMake = it => Object.entries(it.cost).every(([k, n]) => have(k) >= n) && data().stats.zenny >= it.z;
function smithPanel() {
  const st = data().stats;
  const row = (it, kind) => {
    const own = st.owned.includes(it.id), eq = st.equip.w === it.id || st.equip.a === it.id;
    const stat = kind === 'w' ? '攻撃 ×' + it.atk.toFixed(2) : '防御 ' + Math.round(it.def * 100) + '%';
    const btn = eq ? '<span class="tag">装備中</span>' : own ? '<button class="sbtn" data-equip="' + it.id + '">装備する</button>'
      : '<button class="sbtn" data-craft="' + it.id + '"' + (canMake(it) ? '' : ' disabled') + '>作る</button>';
    return '<li class="gear"><div><b>' + esc(it.name) + '</b> <small>' + stat + '</small>' + (own ? '' : '<div class="cost">' + costHTML(it) + '</div>') + '</div>' + btn + '</li>';
  };
  show('<h2>加工屋</h2><p class="sub">「素材を持ってきな。いい武具を打ってやる」 所持金 ' + st.zenny + ' z</p><h3>大剣</h3><ul class="list">' + WEAPONS.map(w => row(w, 'w')).join('') + '</ul><h3>防具</h3><ul class="list">' + ARMORS.map(a => row(a, 'a')).join('') + '</ul><button class="btn sub2" data-act="close">閉じる</button>');
}
function shopPanel() {
  const st = data().stats;
  show('<h2>アイテム屋</h2><p class="sub">「いらっしゃい!」 所持金 ' + st.zenny + ' z</p><ul class="list">' + SHOP.map(it => '<li class="gear"><div><b>' + esc(it.name) + '</b> <small>' + it.z + ' z</small><div class="cost"><span>' + esc(it.desc) + '</span><span>所持 ' + st.potG + '/' + it.max + '</span></div></div><button class="sbtn" data-buy="' + it.id + '"' + (st.zenny >= it.z && st.potG < it.max ? '' : ' disabled') + '>買う</button></li>').join('') + '</ul><p class="note">ポーション(10個)は毎回支給されます</p><button class="btn sub2" data-act="close">閉じる</button>');
}
function homePanel() {
  const st = data().stats, it = Object.entries(data().items);
  show('<h2>自宅</h2><h3>ハンターの名前</h3><div class="cin"><input id="hn" maxlength="12" value="' + esc(hname()) + '" aria-label="名前"><button class="sbtn" data-act="savename">変更</button></div>' +
    '<h3>見た目</h3><div class="avs">' + AVATARS.map(a => '<button class="av' + (st.avatar === a.id ? ' on' : '') + '" data-av="' + a.id + '" style="--c:' + a.cape + ';--p:' + a.plume + '" aria-label="' + a.name + '">' + a.name + '</button>').join('') + '</div>' +
    '<p class="note">キャラ画像が届いたら、ここで選べるようになります</p>' +
    '<h3>装備</h3><p class="note">' + esc(gear(st.equip.w).name) + ' / ' + esc(gear(st.equip.a).name) + '(変更は加工屋で)</p>' +
    '<h3>アイテムボックス</h3>' + (it.length ? '<ul class="chips">' + it.map(([k, v]) => '<li>' + esc(k) + ' ×' + (v | 0) + '</li>').join('') + '</ul>' : '<p class="note">素材はまだありません</p>') +
    '<p class="note">ハイポーション ×' + st.potG + ' / 所持金 ' + st.zenny + ' z</p><button class="btn sub2" data-act="close">閉じる</button>');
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
  try { setupNet(await Net.host({ name: hname(), av: data().stats.avatar })); enterHall(); }
  catch (e) { console.error(e); show('<h2>部屋を作れませんでした</h2><p class="sub">' + esc(e.message || '通信エラー') + '</p><button class="btn" data-act="hallmenu">もどる</button>'); }
}
async function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 4) { say('部屋番号は4文字です'); return; }
  show('<h2>部屋に参加中…</h2><p class="note">部屋番号 ' + esc(code) + '</p>');
  try { setupNet(await Net.join(code, { name: hname(), av: data().stats.avatar })); enterHall(); say('部屋 ' + code + ' に参加しました'); }
  catch (e) { console.error(e); show('<h2>参加できませんでした</h2><p class="sub">' + esc(e.message || '通信エラー') + '</p><button class="btn" data-act="hallmenu">もどる</button>'); }
}
function enterHall() {
  leaveTown(); setScene('hall');
  enterTown('hall', { net, av: data().stats.avatar, name: hname() });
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
ov.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'village') goVillage();
  else if (a === 'close') hide();
  else if (a === 'login') S.login().catch(err => { console.error(err); say('ログインに失敗しました'); });
  else if (a === 'logout') S.logout();
  else if (a === 'title') { if (net) { net.leave(); net = null; } setScene('title'); renderTitle(); }
  else if (a === 'host') hostRoom();
  else if (a === 'join') joinRoom($('code').value);
  else if (a === 'hallmenu') hallMenu();
  else if (a === 'resume') togglePause();
  else if (a === 'retire') { paused = false; S.recordHunt({ clear: false, time: 0, items: [], potG: data().stats.potG }); goVillage(); }
  else if (a === 'back') backFromHunt();
  else if (a === 'savename') { const v = $('hn').value.trim().slice(0, 12); await S.update(d => { d.stats.hname = v; }); setTownAvatar(data().stats.avatar, hname()); homePanel(); }
  else if (b.dataset.av) { const id = b.dataset.av; await S.update(d => { d.stats.avatar = id; }); setTownAvatar(id, hname()); homePanel(); }
  else if (b.dataset.craft) {
    const it = gear(b.dataset.craft); if (!it || !canMake(it)) return;
    await S.update(d => { for (const [k, n] of Object.entries(it.cost)) { d.items[k] -= n; if (d.items[k] <= 0) delete d.items[k]; } d.stats.zenny -= it.z; d.stats.owned.push(it.id); if (WEAPONS.includes(it)) d.stats.equip.w = it.id; else d.stats.equip.a = it.id; });
    say(it.name + ' を作った!'); smithPanel();
  } else if (b.dataset.equip) {
    const it = gear(b.dataset.equip); await S.update(d => { if (WEAPONS.includes(it)) d.stats.equip.w = it.id; else d.stats.equip.a = it.id; }); smithPanel();
  } else if (b.dataset.buy) {
    const it = SHOP.find(s => s.id === b.dataset.buy);
    await S.update(d => { if (d.stats.zenny < it.z || d.stats.potG >= it.max) return false; d.stats.zenny -= it.z; d.stats.potG++; }); shopPanel();
  } else if (b.dataset.quest) { hide(); departFromBoard(b.dataset.quest); }
});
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
  } else if (scene === 'title' && c === 'Enter' && S.state().ready && !document.activeElement.closest('button')) goVillage();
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
  else drawTown();
  tickLog();
  requestAnimationFrame(frame);
}
enterTown('village', { av: 'red', name: '' });
setScene('title'); renderTitle(); S.init();
requestAnimationFrame(frame);
// 試験用(?local のときだけ)
if (new URLSearchParams(location.search).has('local')) window.__hg = { hostRoom, joinRoom, departFromBoard, get net() { return net; }, get scene() { return scene; }, showBubble };
