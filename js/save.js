// セーブデータの管理。
// firebase-config.js が空ならオフラインモード(この端末のブラウザに保存)。
// 設定されていれば Google ログインで Firestore の users/{uid} に保存する。
import cfg from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const KEY = 'hunt-save-v1';

const blank = () => ({ items: {}, stats: { clears: 0, fails: 0, best: null } });

// 読み込んだデータを安全な形にそろえる
function norm(d) {
  const b = blank();
  if (!d || typeof d !== 'object') return b;
  for (const [k, v] of Object.entries(d.items || {})) {
    if (typeof k === 'string' && k.length < 40 && Number.isFinite(v) && v > 0) b.items[k] = Math.floor(v);
  }
  const s = d.stats || {};
  b.stats.clears = Math.max(0, s.clears | 0);
  b.stats.fails = Math.max(0, s.fails | 0);
  b.stats.best = Number.isFinite(s.best) ? s.best : null;
  return b;
}

let data = blank();
let user = null;
let ready = false;
let fb = null;        // { auth, db, A: authモジュール, F: firestoreモジュール }
let loadErr = false;  // クラウドから読めなかったときは上書きしない
const subs = new Set();

const emit = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
const readLocal = () => { try { return norm(JSON.parse(localStorage.getItem(KEY))); } catch { return blank(); } };
const writeLocal = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* 保存できない環境 */ } };

export const onChange = f => { subs.add(f); return () => subs.delete(f); };
export const state = () => ({
  ready,
  cloud: !!fb,
  user: user && { name: user.displayName || 'ハンター', uid: user.uid },
  data,
});

export async function init() {
  data = readLocal();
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
      if (u) {
        ready = false; emit();
        try {
          const snap = await fs.getDoc(fs.doc(fb.db, 'users', u.uid));
          if (snap.exists()) data = norm(snap.data());
          else { data = readLocal(); await push(); } // 初ログイン: この端末の進行を引き継ぐ
        } catch (e) {
          console.error('クラウドの読み込みに失敗', e);
          loadErr = true;
          data = readLocal();
        }
      } else {
        data = readLocal();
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

export async function logout() { if (fb) await fb.A.signOut(fb.auth); }

async function push() {
  if (user && fb) {
    if (loadErr) throw new Error('クラウドのデータを読めていないため保存を中止しました');
    await fb.F.setDoc(fb.F.doc(fb.db, 'users', user.uid), {
      name: (user.displayName || 'ハンター').slice(0, 40),
      items: data.items,
      stats: data.stats,
      updatedAt: fb.F.serverTimestamp(),
    });
  } else {
    writeLocal(data);
  }
}

// 狩りの結果を記録して保存する。保存できたら true
export async function recordHunt({ clear, time, items }) {
  if (clear) {
    data.stats.clears++;
    const t = Math.round(time * 10) / 10;
    if (data.stats.best == null || t < data.stats.best) data.stats.best = t;
    for (const [k, n] of items) data.items[k] = (data.items[k] || 0) + n;
  } else {
    data.stats.fails++;
  }
  emit();
  try { await push(); return true; } catch (e) { console.error(e); return false; }
}
