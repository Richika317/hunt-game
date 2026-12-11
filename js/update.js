// ゲームが更新されたら、左下に「更新してください」のお知らせを出す。
// GitHub の main の最新の記録(コミット)を数分おきに見て、開いたときから変わっていたら知らせる。
// 「更新する」を押すと、ゲームのファイルを読み直して(古い保存を使わずに)ページを開き直す。
const REPO = 'Richika317/hunt-game', API = 'https://api.github.com/repos/' + REPO;
const EVERY = 3 * 60 * 1000; // 3分おき(GitHub の回数の上限: 1時間に60回より十分少ない)
let base = null, shown = false;

async function latest() {
  try { const r = await fetch(API + '/commits/main', { cache: 'no-store', headers: { Accept: 'application/vnd.github.sha' } }); return r.ok ? (await r.text()).trim() : null; }
  catch (e) { return null; } // つながらないときは何もしない
}

async function check() {
  if (shown || !navigator.onLine) return;
  const sha = await latest(); if (!sha) return;
  if (!base) { base = sha; return; }
  if (sha !== base) show();
}

// ゲームのファイル(html・css・js・一覧)を新しく取り直してから開き直す
async function refresh(btn) {
  btn.disabled = true; btn.textContent = '更新中…';
  try {
    const r = await fetch(API + '/git/trees/main?recursive=1', { cache: 'no-store' });
    const files = r.ok ? (await r.json()).tree.map(t => t.path).filter(p => /^(index\.html|css\/.+\.css|js\/.+\.js|assets\/manifest\.json|assets\/[^/]+3?\/rig\.js)$/.test(p)) : [];
    await Promise.all(['./', ...files].map(p => fetch(p, { cache: 'reload' }).catch(() => {})));
  } catch (e) { /* 取り直せなくても開き直す */ }
  location.reload();
}

function show() {
  shown = true;
  const st = document.getElementById('stage'); if (!st) return;
  const d = document.createElement('div'); d.className = 'upd'; d.setAttribute('role', 'status');
  d.innerHTML = '<span>ゲームが更新されました</span><button type="button">更新する</button><button type="button" class="x" aria-label="閉じる">×</button>';
  const [b, x] = d.querySelectorAll('button');
  b.onclick = () => { const hunting = st.dataset.scene === 'hunt'; if (hunting && !confirm('狩りの途中です。更新すると狩りは終わります。更新しますか?')) return; refresh(b); };
  x.onclick = () => d.remove();
  st.appendChild(d);
}

export function startUpdateCheck() {
  if (/[?&]updtest/.test(location.search)) { show(); return; } // 見た目の確認用
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return; // 手元の確認では出さない
  check(); setInterval(check, EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); // 画面に戻ってきたときも見る
}
