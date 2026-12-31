// セーブデータの管理。
// firebase-config.js が空ならオフラインモード(この端末のブラウザに保存)。
// 設定されていれば Google ログインで Firestore の users/{uid} に保存する。
//
// 自動セーブの仕組み:
// - save() を呼ぶたびに保存回数 (stats.rev) を 1 増やし、まず端末に控えを書いてからクラウドへ送る。
// - ページを閉じる瞬間などでクラウド送信が間に合わなくても、端末の控えが残る。
// - 次にログインしたとき、端末の控えのほうが新しければクラウドへ送り直す。
import cfg from './firebase-config.js';
import { cleanAp, POUCH_SLOTS } from './data.js';
import { cleanGems } from './gems.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const KEY = 'hunt-save-v1';

const BASE = ['gs0', 'db0', 'kt0', 'ax0', 'mg0', 'bw0', 'rp0', 'sp0', 'g0', 'b0', 'k0', 'f0']; // 最初から持っている装備(武器は全種の1段階目)
// stats には記録のほかに、所持金・装備・見た目なども入れる(保護ルールを変えずに済むように)
const blank = () => ({ items: {}, stats: {
  clears: 0, fails: 0, best: null, rev: 0, savedAt: 0,
  zenny: 500, owned: [...BASE], equip: { w: 'gs0', g: 'g0', b: 'b0', k: 'k0', f: 'f0' }, lv: {}, ap: { s: 'f', h: 'long', c: '#e8e8f0' }, potG: 0, hname: '', gems: [], sock: {}, book: {}, rooms: [], hr: 1, layer: {}, hn: 0, pouch: { 'ポーション': 10 }, farm: [], sel: '', presets: [], ipresets: [],
} });

// 読み込んだデータを安全な形にそろえる
// 名前を変えたアイテム(古いセーブを新しい名前に直す)
const RENAMED = { '秘薬': 'エクスポーション', '強走薬': 'スタミナポーション', '鬼人薬': 'アタックポーション', '硬化薬': 'ディフェンスポーション', 'アオキノコ': '美味しいキノコ' };
const rn = k => RENAMED[k] || k;
function norm(d) {
  const b = blank();
  if (!d || typeof d !== 'object') return b;
  for (const [k, v] of Object.entries(d.items || {})) {
    if (typeof k === 'string' && k.length < 40 && Number.isFinite(v) && v > 0) b.items[rn(k)] = (b.items[rn(k)] || 0) + Math.floor(v);
  }
  const s = d.stats || {};
  b.stats.clears = Math.max(0, s.clears | 0);
  b.stats.fails = Math.max(0, s.fails | 0);
  b.stats.best = Number.isFinite(s.best) ? s.best : null;
  b.stats.rev = Math.max(0, s.rev | 0);
  b.stats.savedAt = Number.isFinite(s.savedAt) ? s.savedAt : 0;
  if (Number.isFinite(s.zenny)) b.stats.zenny = Math.max(0, Math.floor(s.zenny));
  // 装備(古いセーブの防具一式 a0〜a3 は、4部位それぞれに置き換える)
  // 古い大剣 w0〜w3 は gs0〜gs3 に
  const conv = id => /^a[0-3]$/.test(id) ? ['g', 'b', 'k', 'f'].map(k => k + id[1]) : /^w[0-3]$/.test(id) ? ['gs' + id[1]] : [id];
  if (Array.isArray(s.owned)) b.stats.owned = [...new Set([...BASE, ...s.owned.filter(x => typeof x === 'string' && x.length < 8).flatMap(conv)])].slice(0, 300);
  const e = s.equip || {}, eq = b.stats.equip, own = id => b.stats.owned.includes(id);
  const ew = /^w[0-3]$/.test(e.w || '') ? 'gs' + e.w[1] : e.w;
  if (own(ew)) eq.w = ew;
  for (const k of ['g', 'b', 'k', 'f']) { const id = e[k] || (typeof e.a === 'string' && /^a[0-3]$/.test(e.a) ? k + e.a[1] : null); if (id && id[0] === k && own(id)) eq[k] = id; }
  if (s.lv && typeof s.lv === 'object') for (let [k, v] of Object.entries(s.lv)) if ((k = conv(k)[0]) && own(k) && Number.isFinite(v)) b.stats.lv[k] = Math.max(0, Math.min(5, v | 0));
  b.stats.ap = cleanAp(s.ap);
  // 手持ち(ポーチ)。古いセーブのハイポーション(potG)は手持ちに移す
  b.stats.pouch = {};
  if (s.pouch && typeof s.pouch === 'object') for (const [k, v] of Object.entries(s.pouch)) if (k.length < 40 && (v | 0) > 0) b.stats.pouch[rn(k)] = (b.stats.pouch[rn(k)] || 0) + (v | 0);
  if (!s.pouch) { b.stats.pouch['ポーション'] = 10; if ((s.potG | 0) > 0) b.stats.pouch['ハイポーション'] = Math.min(5, s.potG | 0); } // はじめは手持ちにポーション10個
  // 手持ちは10マスまで。あふれた分はチェストへ戻す
  for (const k of Object.keys(b.stats.pouch).slice(POUCH_SLOTS)) { b.items[k] = (b.items[k] || 0) + b.stats.pouch[k]; delete b.stats.pouch[k]; }
  b.stats.potG = 0;
  if (typeof s.hname === 'string') b.stats.hname = s.hname.slice(0, 12);
  Object.assign(b.stats, cleanGems({ gems: s.gems, sock: s.sock }));
  // 図鑑の記録: モンスターごとに 見た / 討伐数 / 失敗数 / 部位破壊の回数 / 最速
  // ハンターランク。古いセーブは倒したボスから決める(ゴーレム→2、オーク族長→3、紅蓮竜→4)
  { const bk = s.book || {}, k = id => ((bk[id] || {}).hunts | 0) > 0; b.stats.hr = Number.isFinite(s.hr) ? Math.max(1, Math.min(10, s.hr | 0)) : k('dragon') ? 4 : k('orc') ? 3 : k('golem') ? 2 : 1; b.stats.hn = Math.max(0, s.hn | 0); }
  if (s.book && typeof s.book === 'object') for (const [id, r] of Object.entries(s.book)) {
    if (typeof id !== 'string' || id.length > 20 || !r || typeof r !== 'object') continue;
    const br = {}; if (r.br && typeof r.br === 'object') for (const [k, v] of Object.entries(r.br)) if (k.length < 20) br[k] = Math.max(0, v | 0);
    b.stats.book[id] = { seen: r.seen ? 1 : 0, hunts: Math.max(0, r.hunts | 0), fails: Math.max(0, r.fails | 0), br, best: Number.isFinite(r.best) ? r.best : null };
  }
  // 農場の畑(植えた種と植えた時刻)
  if (Array.isArray(s.farm)) b.stats.farm = s.farm.slice(0, 12).map(p => p && typeof p.s === 'string' && Number.isFinite(p.at) ? { s: p.s.slice(0, 20), at: p.at } : null);
  if (typeof s.sel === 'string') b.stats.sel = rn(s.sel.slice(0, 20));
  // 装備のプリセット(最大100)と、持ち物のプリセット(最大10)。空きは null
  const nm = v => typeof v === 'string' ? v.slice(0, 16) : '';
  if (Array.isArray(s.presets)) b.stats.presets = s.presets.slice(0, 100).map(p => {
    if (!p || typeof p !== 'object' || !p.e) return null; const e = {}; for (const k of ['w', 'g', 'b', 'k', 'f']) if (typeof p.e[k] === 'string' && p.e[k].length < 8) e[k] = p.e[k];
    const sk = {}; if (p.sk && typeof p.sk === 'object') for (const [id, arr] of Object.entries(p.sk)) if (id.length < 8 && Array.isArray(arr)) sk[id] = arr.slice(0, 5).map(u => typeof u === 'string' ? u.slice(0, 24) : null);
    const ly = {}; if (p.ly && typeof p.ly === 'object') for (const k of ['w', 'g', 'b', 'k', 'f']) if (typeof p.ly[k] === 'string' && p.ly[k].length < 8) ly[k] = p.ly[k];
    return { n: nm(p.n), e, sk, ly }; });
  // 重ね着(見た目だけ別の装備)
  if (s.layer && typeof s.layer === 'object') { b.stats.layer = {}; for (const k of ['w', 'g', 'b', 'k', 'f']) if (typeof s.layer[k] === 'string' && s.layer[k].length < 8) b.stats.layer[k] = s.layer[k]; }
  if (Array.isArray(s.ipresets)) b.stats.ipresets = s.ipresets.slice(0, 10).map(p => { if (!p || typeof p !== 'object' || !p.it) return null; const it = {}; for (const [k, v] of Object.entries(p.it)) if (k.length < 40 && (v | 0) > 0) it[rn(k)] = Math.min(99, v | 0); return { n: nm(p.n), it }; });
  // ギルド酒場の入室履歴(新しい順に最大8件)
  if (Array.isArray(s.rooms)) b.stats.rooms = s.rooms.filter(r => r && /^[A-Z0-9]{4}$/.test(r.code)).slice(0, 8).map(r => ({ code: r.code, at: Number.isFinite(r.at) ? r.at : 0, host: typeof r.host === 'string' ? r.host.slice(0, 12) : '' }));
  return b;
}

let data = blank();
let user = null;
let ready = false;
let fb = null;          // { auth, db, A: authモジュール, F: firestoreモジュール }
let loadErr = false;    // クラウドから読めなかったときは上書きしない
let dirty = false;      // セーブしていない変更がある
let cloudPending = false; // クラウドに送れていない変更がある
let status = { text: '', kind: 'idle' }; // 画面に出すセーブ状況
const subs = new Set();

const emit = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
const cacheKey = () => (user ? KEY + ':' + user.uid : KEY);
const readLocal = k => { try { return norm(JSON.parse(localStorage.getItem(k))); } catch { return blank(); } };
const writeLocal = (k, d) => { try { localStorage.setItem(k, JSON.stringify(d)); return true; } catch { return false; } };
const hhmm = t => new Date(t).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
const setStatus = (text, kind) => { status = { text, kind }; emit(); };

export const onChange = f => { subs.add(f); return () => subs.delete(f); };
export const state = () => ({
  ready,
  cloud: !!fb,
  user: user && { name: user.displayName || 'ハンター', uid: user.uid },
  data,
  status,
});

// クラウドへ送る(ログイン中のみ)
async function pushCloud() {
  if (!user || !fb) return;
  if (loadErr) throw new Error('クラウドのデータを読めていないため保存を中止しました');
  clearTimeout(pushT); const rev = data.stats.rev, who = user.uid;
  await fb.F.setDoc(fb.F.doc(fb.db, 'users', who), {
    name: (user.displayName || 'ハンター').slice(0, 40),
    items: data.items,
    stats: data.stats,
    updatedAt: fb.F.serverTimestamp(),
  });
  if (user && user.uid === who && data.stats.rev === rev) cloudPending = false; // 送っている間に変わっていたら、まだ送る物が残っている
}

// クラウドへは少し待ってからまとめて送る(2.22)。買い物や強化を続けて押しても、画面は待たずにすぐ変わる。
// 送る前に閉じても端末の控えは残っていて、次に開いたときに送り直す
let pushT = 0;
function queuePush(ms = 1200) {
  clearTimeout(pushT);
  pushT = setTimeout(() => { if (!cloudPending || !user) return; pushCloud().catch(e => { console.error(e); setStatus('端末にだけ保存しました(次回クラウドへ送ります)', 'err'); if (!loadErr) queuePush(30000); }); }, ms);
}
if (typeof addEventListener === 'function') addEventListener('online', () => { if (cloudPending) queuePush(500); });

// セーブする。保存できたら true。wait: クラウドに届くまで待つ(狩りの結果など。電波がないときは8秒であきらめて後で送る)
export async function save(wait) {
  data.stats.rev++;
  data.stats.savedAt = Date.now();
  dirty = false;
  const localOk = writeLocal(cacheKey(), data);
  if (!user) {
    setStatus(localOk ? 'セーブしました ' + hhmm(data.stats.savedAt) : 'セーブに失敗しました', localOk ? 'ok' : 'err');
    return localOk;
  }
  cloudPending = true;
  if (!wait) { if (!localOk) setStatus('この端末に保存できませんでした', 'err'); queuePush(); return localOk; }
  setStatus('セーブ中…', 'busy');
  try {
    await Promise.race([pushCloud(), new Promise((_, no) => setTimeout(() => no(new Error('クラウドの返事がありません')), 8000))]);
    setStatus('セーブしました ' + hhmm(data.stats.savedAt), 'ok');
    return true;
  } catch (e) {
    console.error(e);
    setStatus(localOk ? '端末にだけ保存しました(次回クラウドへ送ります)' : 'セーブに失敗しました', 'err');
    if (!loadErr) queuePush(30000);
    return false;
  }
}

// 変更があったことを記録する(閉じるときにセーブされる)
export function markDirty() { dirty = true; }

// ページを閉じる・裏に回るときに呼ぶ。必要なときだけセーブする
export function flush() {
  if (dirty) save();
  if (cloudPending && user) pushCloud().catch(() => {});
}

export async function init() {
  data = readLocal(KEY);
  if (!cfg || !cfg.apiKey) { ready = true; emit(); return; }
  try {
    const [app, auth, fs] = await Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-auth.js'),
      import(SDK + 'firebase-firestore.js'),
    ]);
    const a = app.initializeApp(cfg);
    fb = { auth: auth.getAuth(a), db: fs.getFirestore(a), A: auth, F: fs };
    auth.onAuthStateChanged(fb.auth, async u => {
      user = u;
      loadErr = false;
      cloudPending = false; clearTimeout(pushT);
      dirty = false;
      if (u) {
        ready = false; emit();
        const cache = readLocal(cacheKey());
        try {
          const snap = await fs.getDoc(fs.doc(fb.db, 'users', u.uid));
          if (!snap.exists()) {
            // 初ログイン: この端末で遊んでいた進行を引き継ぐ
            data = cache.stats.rev ? cache : readLocal(KEY);
            await save(true);
          } else {
            const cloud = norm(snap.data());
            if (cache.stats.rev > cloud.stats.rev) {
              // 前回閉じたときにクラウドへ送れていなかった分を送り直す
              data = cache;
              cloudPending = true;
              await pushCloud();
              setStatus('前回のセーブをクラウドに反映しました', 'ok');
            } else {
              data = cloud;
              writeLocal(cacheKey(), data);
            }
          }
        } catch (e) {
          console.error('クラウドの読み込みに失敗', e);
          loadErr = true;
          data = cache.stats.rev ? cache : readLocal(KEY);
          setStatus('クラウドに接続できません(保存はこの端末のみ)', 'err');
        }
      } else {
        data = readLocal(KEY);
        status = { text: '', kind: 'idle' };
      }
      ready = true; emit();
    });
  } catch (e) {
    console.error('Firebase の読み込みに失敗', e);
    fb = null; ready = true; emit();
  }
}

export async function login() {
  if (!fb) return;
  const p = new fb.A.GoogleAuthProvider();
  try {
    await fb.A.signInWithPopup(fb.auth, p);
  } catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
      await fb.A.signInWithRedirect(fb.auth, p);
    } else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
      throw e;
    }
  }
}

export async function logout() {
  if (dirty || cloudPending) await save(true); // 送り終わってからログアウトする
  if (fb) await fb.A.signOut(fb.auth);
}

// データを書き換えてセーブする。fn が false を返したら何もしない
export async function update(fn) {
  if (fn(data) === false) return false;
  emit();
  return save();
}

// デバッグ用: データを初めの状態に戻す(保存回数だけは引き継ぐ。クラウドの古い控えに負けないように)
export async function resetAll() { const rev = data.stats.rev; data = blank(); data.stats.rev = rev; emit(); return save(true); }

// 狩りの結果を記録してセーブする。保存できたら true
export async function recordHunt({ clear, time, items, zenny, pouch, mon, broken, sel }) {
  if (typeof sel === 'string' && sel) data.stats.sel = sel; // 選んでいたアイテムを次の狩りでも選んだままにする
  if (mon) { const b = data.stats.book[mon] = data.stats.book[mon] || { seen: 1, hunts: 0, fails: 0, br: {}, best: null }; b.seen = 1;
    if (clear) { b.hunts++; if (b.best == null || time < b.best) b.best = Math.round(time * 10) / 10; } else b.fails++;
    for (const [k, v] of Object.entries(broken || {})) if (v) b.br[k] = (b.br[k] || 0) + 1; }
  // 手持ちを、狩りから戻った時の数にする(使った分が減る)
  if (pouch && typeof pouch === 'object') { for (const k of Object.keys(data.stats.pouch)) if (!((pouch[k] | 0) > 0)) delete data.stats.pouch[k]; for (const [k, v] of Object.entries(pouch)) if ((v | 0) > 0) data.stats.pouch[k] = v | 0; }
  if (clear) {
    data.stats.zenny += zenny || 0;
    data.stats.clears++;
    const t = Math.round(time * 10) / 10;
    if (data.stats.best == null || t < data.stats.best) data.stats.best = t;
    for (const [k, n] of items) data.items[k] = (data.items[k] || 0) + n;
  } else {
    data.stats.fails++;
  }
  return save(true);
}
