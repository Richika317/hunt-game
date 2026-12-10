// 全体の進行: タイトル → 村 ⇄ 集会所 → 狩り → 結果
import * as S from './save.js';
import { $, stage, cv, useCtx, input, keys, vdown, vup, joy, say, tickLog, clearLog, esc, fmt } from './core.js';
import { drawHunter } from './sprites.js';
import { drawTitle } from './title.js';
import { TYPES, typeOf } from './weapons.js';
import { UNKNOWN, APPRAISE_COST, SKILLS, RARITY, appraise, gemName, gemLv, skill, slotsOf, skillsOf } from './gems.js';
import { ACTIONS, settings, saveSettings, resetBinds, actionsOf, codeName, waitInput, isWaiting, mouse, mouseWorld, pollPad, pad } from './controls.js';
import { sfx, playBgm, applyVolume } from './audio.js';
import { startHunt, stepHunt, drawHunt, huntHud, huntPress, huntRelease } from './hunt.js';
import { enterTown, leaveTown, stepTown, drawTown, townPress, townClick, spotAt, town, nearSpot, sendChat, setTownLook, showBubble } from './town.js';
import { Net, MAX_PLAYERS } from './net.js';
import { SEXES, HAIRS, HAIR_COLORS, WEAPONS, ARMORS, SLOTS, SHOP, QUESTS, MAX_LV, quest, gear, upgradeCost, atkOf, defOf, totalDef, gearOf, lookOf } from './data.js';

let scene = 'title', net = null, paused = false, last = performance.now(), result = null, smithTab = 'w', smithType = 'gs';
const ov = $('ov'), ovc = $('ovc');
const data = () => S.state().data;
const hname = () => data().stats.hname || (S.state().user ? S.state().user.name.split(/\s/)[0].slice(0, 12) : '') || 'ハンター';

// ---------- 画面の切り替え ----------
function setScene(s) {
  scene = s; stage.dataset.scene = s === 'hall' ? 'hall town' : s === 'village' ? 'town' : s;
  $('bigbtn').textContent = s === 'hunt' ? '攻撃' : '調べる';
  $('mapbtn').textContent = s === 'hall' ? '村へ' : 'メニュー';
  last = performance.now();
  playBgm(s);
}
function show(h) { ovc.innerHTML = h; ov.hidden = false; const b = ovc.querySelector('button,input'); if (b) b.focus(); }
function hide() { ov.hidden = true; }
keys.block = () => !ov.hidden;

// ---------- タイトル ----------
// 操作方法(今の割り当てから作る)
function helpHTML() {
  const row = (name, ids) => '<dt>' + name + '</dt><dd>' + ids.map(id => { const b = settings.bind[id]; return [b.key, b.alt].filter(Boolean).map(codeName).join(' / '); }).join(' ') + '</dd>';
  return '<dl class="keys">' + row('移動', ['up', 'left', 'down', 'right']) + row('ダッシュ', ['run']) + row('攻撃', ['attack']) + row('溜め斬り', ['charge']) + row('回避', ['roll']) + row('ガード・ジャスト', ['guard']) +
    row('ポーション', ['potion']) + row('ハイポーション', ['hipotion']) + row('砥石', ['whet']) + row('話す・調べる', ['interact']) + row('メニュー', ['menu']) +
    '<dt>マウス</dt><dd>' + (settings.mouseAim ? 'キャラがマウスの方を向く' : '向きは移動の方向') + '</dd><dt>村・集会所</dt><dd>クリックした場所へ歩く/人や建物をクリックで話しかける</dd></dl>' +
    '<p class="note">割り当ては「設定」で変えられます。コントローラーも使えます</p>';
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
  const list = smithTab === 'w' ? WEAPONS.filter(w => w.type === smithType) : ARMORS.filter(a => a.slot === smithTab);
  const ty = TYPES.find(x => x.id === smithType);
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
    const sl = slotsOf(it.id);
    return '<li class="gear"><div><b>' + esc(it.name) + (lv ? ' <span class="lv">+' + lv + '</span>' : '') + '</b> <small>' + stat + '</small> <small class="slots" title="宝石スロット">' + (sl ? '◇'.repeat(sl) : 'スロットなし') + '</small>' + body + '</div>' + btn + '</li>';
  };
  show('<h2>加工屋</h2><p class="sub">「素材を持ってきな。作るのも鍛えるのも任せとけ」 所持金 ' + st.zenny + ' z</p>' +
    '<div class="tabs">' + tabs.map(t => '<button class="tab' + (t.k === smithTab ? ' on' : '') + '" data-tab="' + t.k + '">' + t.name + '</button>').join('') + '</div>' +
    (smithTab === 'w' ? '<div class="tabs sub">' + TYPES.map(t => '<button class="tab' + (t.id === smithType ? ' on' : '') + '" data-wtype="' + t.id + '">' + t.name + '</button>').join('') + '</div><p class="note">' + esc(ty.tip) + ' / 特殊操作: ' + esc(ty.spec) + '</p>' : '') +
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
    '<div class="row" style="margin:8px 0"><button class="sbtn" data-act="jewels">宝石をはめる</button></div>' +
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
  show('<h2>メニュー</h2><button class="btn" data-act="close">村にもどる</button><div class="row" style="margin-top:12px"><button class="btn sub2" data-act="settings">設定</button><button class="btn sub2" data-act="title">タイトルへ</button></div>');
}

// 施設に話しかけた
town.onInteract = id => {
  if (id === 'smith') { smithType = typeOf(data().stats.equip.w); smithPanel(); }
  else if (id === 'shop') shopPanel();
  else if (id === 'home') homePanel();
  else if (id === 'gem') gemShop();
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
  if (!paused) { paused = true; show('<h2>一時停止</h2><button class="btn" data-act="resume">狩りに戻る</button><div class="row" style="margin-top:12px"><button class="btn sub2" data-act="settings">設定</button><button class="btn sub2" data-act="retire">リタイアして村へ</button></div>'); }
  else { paused = false; hide(); last = performance.now(); }
}

// ---------- 宝石 ----------
const gemChip = g => '<span class="gchip" style="--c:' + RARITY[g.r - 1].color + '">' + esc(gemName(g)) + '</span>';
function gemShop() {
  const st = data().stats, n = have(UNKNOWN), max = Math.min(10, n, Math.floor(st.zenny / APPRAISE_COST));
  show('<h2>宝石鑑定士</h2><p class="sub">「未鑑定の宝石を見せてごらん。何が出るかはお楽しみ」</p>' +
    '<div class="gemhero"><div class="gemicon raw"></div><div><b>未鑑定の宝石 ×' + n + '</b><br><small>1個 ' + APPRAISE_COST + ' z で鑑定 / 所持金 ' + st.zenny + ' z</small></div></div>' +
    '<div class="row"><button class="btn" data-act="appraise" data-n="1"' + (max >= 1 ? '' : ' disabled') + '>1回鑑定</button><button class="btn" data-act="appraise" data-n="' + Math.max(1, max) + '"' + (max >= 2 ? '' : ' disabled') + '>' + Math.max(2, max) + '回鑑定</button></div>' +
    '<h3>出る確率</h3><ul class="chips">' + RARITY.map(r => '<li style="border-color:' + r.color + '">' + '★'.repeat(r.r) + ' ' + r.name + ' ' + Math.round(r.p * 100) + '%</li>').join('') + '</ul>' +
    '<p class="note">未鑑定の宝石は【上位】のクエストで必ず、通常のクエストでもたまに手に入ります</p><button class="btn sub2" data-act="close">閉じる</button>');
}
async function doAppraise(n) {
  const st = data().stats; n = Math.min(n, have(UNKNOWN), Math.floor(st.zenny / APPRAISE_COST)); if (n < 1) return;
  const got = Array.from({ length: n }, appraise);
  await S.update(d => { d.items[UNKNOWN] -= n; if (d.items[UNKNOWN] <= 0) delete d.items[UNKNOWN]; d.stats.zenny -= n * APPRAISE_COST; d.stats.gems.push(...got); });
  const top = Math.max(...got.map(g => g.r));
  show('<div class="gacha r' + top + '"><div class="gemicon spin" style="--c:' + RARITY[top - 1].color + '"></div><p class="sub">鑑定中…</p></div>');
  sfx('charge', 1); setTimeout(() => sfx('charge', 2), 400); setTimeout(() => sfx('charge', 3), 800);
  setTimeout(() => {
    sfx(top >= 3 ? 'clear' : 'craft');
    show('<h2>' + (top >= 4 ? 'レジェンド!!' : top >= 3 ? 'エピック!' : '鑑定結果') + '</h2><div class="gres">' + got.map((g, i) => { const k = skill(g.s), r = RARITY[g.r - 1];
      return '<div class="gcard r' + g.r + '" style="--c:' + r.color + ';animation-delay:' + i * .08 + 's"><div class="gemicon" style="--c:' + k.color + '"></div><b>' + esc(k.name) + '珠</b><span class="stars">' + '★'.repeat(g.r) + '</span><small>' + esc(k.desc) + '(Lv' + gemLv(g) + ')</small></div>'; }).join('') +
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
    '<p class="note">持っている宝石 ' + st.gems.length + '個 / スロットの多い装備は加工屋で(◇の数)</p><button class="btn sub2" data-act="close">閉じる</button>');
}

// ---------- 設定 ----------
let setTab = 'snd';
function settingsPanel() {
  const tabs = [['snd', '音量'], ['key', 'キーボード・マウス'], ['pad', 'コントローラー']];
  let body = '';
  if (setTab === 'snd') {
    body = '<div class="vol"><label for="vse">効果音(SE)</label><input type="range" id="vse" min="0" max="100" value="' + Math.round(settings.se * 100) + '"><output id="ose">' + Math.round(settings.se * 100) + '</output></div>' +
      '<div class="vol"><label for="vbgm">BGM</label><input type="range" id="vbgm" min="0" max="100" value="' + Math.round(settings.bgm * 100) + '"><output id="obgm">' + Math.round(settings.bgm * 100) + '</output></div>' +
      '<p class="note">音が出ないときは、画面を一度クリック(タップ)してください</p>';
  } else {
    const slot = setTab === 'key' ? 'key' : 'pad';
    body = (slot === 'key' ? '<div class="row" style="margin-bottom:10px"><button class="sbtn' + (settings.mouseAim ? '' : ' off') + '" data-act="mouseaim">マウスの方向を向く:' + (settings.mouseAim ? 'オン' : 'オフ') + '</button></div>' :
      '<p class="note">' + (pad.on ? '接続中: ' + esc(pad.name.slice(0, 40)) : 'コントローラーが見つかりません。つないでボタンを押してください') + '</p><p class="note">左スティックで移動、右スティックで向き</p>') +
      '<ul class="list binds">' + ACTIONS.filter(a => slot === 'key' || !['up', 'down', 'left', 'right'].includes(a.id)).map(a => { const b = settings.bind[a.id];
        return '<li class="gear"><div><b>' + esc(a.name) + '</b>' + (slot === 'key' && b.alt ? ' <small>予備: ' + esc(codeName(b.alt)) + '</small>' : '') + '</div><button class="sbtn key" data-act="rebind" data-id="' + a.id + '" data-slot="' + slot + '">' + esc(codeName(b[slot])) + '</button></li>'; }).join('') +
      '</ul><p class="note">ボタンを押してから、割り当てたいキー' + (slot === 'key' ? '・マウスボタン' : '(コントローラーのボタン)') + 'を押します</p><div class="row"><button class="btn sub2" data-act="resetkeys">初期設定に戻す</button></div>';
  }
  const back = scene === 'hunt' ? 'resume' : scene === 'title' ? 'close' : 'close';
  show('<h2>設定</h2><div class="tabs">' + tabs.map(([k, n]) => '<button class="tab' + (k === setTab ? ' on' : '') + '" data-act="stab" data-t="' + k + '">' + n + '</button>').join('') + '</div>' + body +
    '<div class="row" style="margin-top:12px"><button class="btn" data-act="' + back + '">' + (scene === 'hunt' ? '狩りに戻る' : '閉じる') + '</button></div>');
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
  const a = b.dataset.act; sfx('ui');
  if (a === 'village') goVillage();
  else if (a === 'close') hide();
  else if (a === 'login') S.login().catch(err => { console.error(err); say('ログインに失敗しました'); });
  else if (a === 'logout') S.logout();
  else if (a === 'title') { if (net) { net.leave(); net = null; } hide(); setScene('title'); renderTitle(); openMenu(); }
  else if (a === 'records') recordsPanel();
  else if (a === 'appraise') doAppraise(+b.dataset.n || 1);
  else if (a === 'gemshop') gemShop();
  else if (a === 'jewels') { jewelPick = null; jewelPanel(); }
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
  else if (a === 'mouseaim') { settings.mouseAim = !settings.mouseAim; saveSettings(); settingsPanel(); }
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
  else if (b.dataset.tab) { smithTab = b.dataset.tab; if (smithTab === 'w') smithType = typeOf(data().stats.equip.w); smithPanel(); }
  else if (b.dataset.wtype) { smithType = b.dataset.wtype; smithPanel(); }
  else if (b.dataset.craft) {
    const it = gear(b.dataset.craft); if (!it || !canPay(it)) return;
    await S.update(d => { pay(d, it); d.stats.owned.push(it.id); d.stats.equip[isW(it) ? 'w' : it.slot] = it.id; });
    say(it.name + ' を作った!'); sfx('craft'); refreshLook(); smithPanel();
  } else if (b.dataset.equip) {
    const it = gear(b.dataset.equip); await S.update(d => { d.stats.equip[isW(it) ? 'w' : it.slot] = it.id; }); refreshLook(); smithPanel();
  } else if (b.dataset.up) {
    const it = gear(b.dataset.up), lv = data().stats.lv[it.id] || 0; if (lv >= MAX_LV) return;
    const c = upgradeCost(it, lv); if (!canPay(c)) return;
    await S.update(d => { pay(d, c); d.stats.lv[it.id] = lv + 1; });
    say(it.name + ' を +' + (lv + 1) + ' に強化した!'); sfx('craft'); refreshLook(); smithPanel();
  } else if (b.dataset.buy) {
    const it = SHOP.find(s => s.id === b.dataset.buy);
    await S.update(d => { if (d.stats.zenny < it.z || d.stats.potG >= it.max) return false; d.stats.zenny -= it.z; d.stats.potG++; }); shopPanel();
  } else if (b.dataset.quest) { hide(); departFromBoard(b.dataset.quest); }
}
ov.addEventListener('click', onButton);
$('titlebox').addEventListener('click', onButton);
$('press').addEventListener('click', openMenu);
$('titlebox').addEventListener('click', e => { if (!e.target.closest('button') && !$('press').hidden && S.state().ready) openMenu(); }); // 画面のどこを押してもはじまる
ov.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'code') { e.preventDefault(); joinRoom(e.target.value); } });
$('mapbtn').addEventListener('click', () => { if (scene === 'hall') leaveRoom(); else menuPanel(); });
$('pzb').addEventListener('click', togglePause);
$('chatbar').addEventListener('submit', e => { e.preventDefault(); const i = $('chatin'); sendChat(i.value); i.value = ''; i.blur(); });
for (const b of document.querySelectorAll('[data-st]')) b.addEventListener('click', () => sendChat(b.dataset.st));

// ---------- キー ----------
// コントローラーでメニューを動かす(十字キーで選び、Aで決定、Bで閉じる)
function padNav(c) {
  if (!c.startsWith('Pad')) return false;
  const box = !ov.hidden ? ovc : (scene === 'title' && !$('tmenu').hidden ? $('tmenu') : null);
  if (!box) return false;
  const items = [...box.querySelectorAll('button:not([disabled]),input')].filter(e => e.offsetParent);
  const i = items.indexOf(document.activeElement), cur = document.activeElement;
  if ((c === 'Pad14' || c === 'Pad15') && cur && cur.type === 'range') { cur.value = +cur.value + (c === 'Pad15' ? 5 : -5); cur.dispatchEvent(new Event('input')); cur.dispatchEvent(new Event('change')); return true; }
  if (c === 'Pad12' || c === 'Pad14') { (items[(i - 1 + items.length) % items.length] || items[0])?.focus(); return true; }
  if (c === 'Pad13' || c === 'Pad15') { (items[(i + 1) % items.length] || items[0])?.focus(); return true; }
  if (c === 'Pad0') { if (i >= 0) cur.click(); else items[0]?.focus(); return true; }
  if (c === 'Pad1' || c === 'Pad9') { if (!ov.hidden) { if (scene === 'hunt' && paused) togglePause(); else hide(); } return true; }
  return true;
}
input.onDown = c => {
  if (isWaiting()) return;
  if (padNav(c)) return;
  const acts = actionsOf(c);
  if (scene === 'hunt') {
    if (acts.includes('menu')) { togglePause(); return; }
    if (paused || !ov.hidden) return;
    for (const a of acts) { const m = { attack: 'atk', charge: 'charge', roll: 'roll', guard: 'guard', potion: 'drink', hipotion: 'drinkG', whet: 'whet' }[a]; if (m) huntPress(m); }
  } else if (scene === 'village' || scene === 'hall') {
    if (!ov.hidden) { if (acts.includes('menu')) hide(); return; }
    if (c === 'Mouse0') { const m = mouseWorld(); townClick(m.x, m.y); return; }
    if (acts.includes('menu')) { if (scene === 'village') menuPanel(); else show('<h2>メニュー</h2><button class="btn" data-act="close">もどる</button><div class="row" style="margin-top:12px"><button class="btn sub2" data-act="settings">設定</button></div>'); return; }
    if (acts.includes('interact') || c === 'T:attack') townPress('act');
  } else if (scene === 'title' && ov.hidden && !$('press').hidden && S.state().ready && (acts.length || c === 'Space' || c.startsWith('Pad'))) openMenu();
};
input.onUp = c => { if (scene !== 'hunt') return; const a = actionsOf(c); if (a.includes('charge')) huntRelease('charge'); if (a.includes('guard')) huntRelease('guard'); };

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
  pollPad();
  cv.style.cursor = (scene === 'village' || scene === 'hall') && mouse.on && ov.hidden && spotAt(mouseWorld().x, mouseWorld().y) ? 'pointer' : scene === 'hunt' && ov.hidden ? 'crosshair' : '';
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
