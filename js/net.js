import { cleanGear, cleanAp } from './data.js';
// マルチプレイの通信。プレイヤー同士のブラウザを直接つなぐ(P2P / WebRTC)。
// 部屋主(ホスト)が中心になり、参加者(最大7人)はホストとだけつながる。
// 最初の接続の仲介だけ PeerJS の無料サーバーを使う。狩りの通信はブラウザ同士で直接行う。
// URL に ?local を付けると、同じブラウザのタブ同士で動く試験モードになる。

const MAX = 8;
const PREFIX = 'rhunt-v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LOCAL = new URLSearchParams(location.search).has('local');

// ---- 試験モード用: BroadcastChannel で PeerJS の代わりをする ----
class LocalConn {
  constructor(me, other) { this.me = me; this.peer = other; this.h = {}; }
  on(e, f) { (this.h[e] = this.h[e] || []).push(f); }
  emit(e, a) { (this.h[e] || []).forEach(f => f(a)); }
  send(d) { if (this.me.dead) return; this.me.ch.postMessage({ k: 'data', from: this.me.id, to: this.peer, d }); }
  close() { this.me.ch.postMessage({ k: 'close', from: this.me.id, to: this.peer }); this.me.conns.delete(this.peer); this.emit('close'); }
}
class LocalPeer {
  constructor(id) {
    this.id = id || 'p' + Math.random().toString(36).slice(2, 9); this.h = {}; this.conns = new Map();
    this.ch = new BroadcastChannel('rhunt-local'); this.ch.onmessage = e => this.msg(e.data);
    setTimeout(() => this.emit('open', this.id), 10);
  }
  on(e, f) { (this.h[e] = this.h[e] || []).push(f); }
  emit(e, a) { (this.h[e] || []).forEach(f => f(a)); }
  connect(id) { const c = new LocalConn(this, id); this.conns.set(id, c); this.ch.postMessage({ k: 'connect', from: this.id, to: id }); return c; }
  msg(m) {
    if (m.to !== this.id) return;
    const c = this.conns.get(m.from);
    if (m.k === 'connect') { const n = new LocalConn(this, m.from); this.conns.set(m.from, n); this.emit('connection', n); this.ch.postMessage({ k: 'ack', from: this.id, to: m.from }); setTimeout(() => n.emit('open'), 5); }
    else if (m.k === 'ack' && c) c.emit('open');
    else if (m.k === 'data' && c) c.emit('data', m.d);
    else if (m.k === 'close' && c) { this.conns.delete(m.from); c.emit('close'); }
  }
  destroy() { for (const c of [...this.conns.values()]) c.close(); this.dead = true; this.ch.close(); }
}

// PeerJS を読み込む(必要になったときだけ)
let peerLib = null;
function loadPeerJS() {
  if (LOCAL) return Promise.resolve(LocalPeer);
  if (peerLib) return peerLib;
  peerLib = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = () => window.Peer ? res(window.Peer) : rej(new Error('PeerJS が読み込めません'));
    s.onerror = () => { peerLib = null; rej(new Error('PeerJS が読み込めません')); };
    document.head.appendChild(s);
  });
  return peerLib;
}
const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, '').slice(0, n);

export class Net {
  constructor() {
    this.h = new Map();          // type -> Map(scope -> fn)
    this.players = new Map();    // id -> { name, av }
    this.conns = new Map();      // ホスト: 参加者の接続
    this.isHost = false; this.myId = ''; this.code = ''; this.peer = null; this.hostConn = null; this.closed = false;
  }
  on(type, fn, scope = 'hunt') { if (!this.h.has(type)) this.h.set(type, new Map()); this.h.get(type).set(scope, fn); }
  clear(scope) { for (const m of this.h.values()) m.delete(scope); }
  emit(type, m, from) { const hs = this.h.get(type); if (hs) for (const f of hs.values()) { try { f(m, from); } catch (e) { console.error(e); } } }

  // 部屋を作る
  // strict: want の番号でしか作らない(部屋主の引き継ぎ用)
  static async host(me, want, strict) {
    const Peer = await loadPeerJS(), n = new Net();
    for (let i = 0; i < (strict ? 1 : 4); i++) {
      const code = i === 0 && /^[A-Z0-9]{4}$/.test(want || '') ? want : newCode(); // 前と同じ番号で作れれば作る
      try {
        n.peer = await openPeer(Peer, PREFIX + code);
        n.code = code; n.isHost = true; n.myId = n.peer.id; n.hostId = n.myId;
        n.players.set(n.myId, { name: clean(me.name, 12), ap: cleanAp(me.ap), gear: cleanGear(me.gear), hr: Math.max(1, Math.min(99, (+me.hr | 0) || 1)) });
        n.peer.on('connection', c => n.accept(c));
        n.peer.on('disconnected', () => { try { n.peer.reconnect(); } catch { /* 無視 */ } });
        return n;
      } catch (e) { if (e.type !== 'unavailable-id' || strict) throw e; }
    }
    throw new Error('部屋を作れませんでした');
  }
  // ホスト: 参加者を受け入れる
  accept(c) {
    c.on('data', d => {
      if (!d || typeof d.t !== 'string') return;
      if (d.t === 'hello') {
        if (this.players.size >= MAX) { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); return; }
        this.conns.set(c.peer, c);
        this.players.set(c.peer, { name: clean(d.name, 12) || 'ハンター', ap: cleanAp(d.ap), gear: cleanGear(d.gear), hr: Math.max(1, Math.min(99, (+d.hr | 0) || 1)) });
        c.send({ t: 'welcome', you: c.peer });
        this.roster();
        this.emit('joined', { id: c.peer }, c.peer);
        return;
      }
      if (!this.conns.has(c.peer)) return;
      if (d.t === 'look') { const p = this.players.get(c.peer); if (p) { p.name = clean(d.name, 12) || p.name; p.ap = cleanAp(d.ap); p.gear = cleanGear(d.gear); p.hr = Math.max(1, Math.min(99, (+d.hr | 0) || 1)); this.roster(); } return; }
      this.emit(d.t, d, c.peer);
    });
    const gone = () => {
      if (!this.conns.has(c.peer)) return;
      this.conns.delete(c.peer); this.players.delete(c.peer); this.roster(); this.emit('peerleft', c.peer, c.peer);
    };
    c.on('close', gone); c.on('error', gone);
  }
  roster() { this.broadcast({ t: 'roster', players: [...this.players].map(([id, p]) => ({ id, ...p })) }); this.emit('roster', null); }

  // 部屋に入る
  static async join(code, me) {
    const Peer = await loadPeerJS(), n = new Net();
    n.peer = await openPeer(Peer);
    n.myId = n.peer.id; n.code = code;
    await new Promise((res, rej) => {
      const c = n.peer.connect(PREFIX + code, { reliable: true });
      const to = setTimeout(() => rej(new Error('部屋が見つかりませんでした')), 12000);
      n.peer.on('error', e => { clearTimeout(to); rej(new Error(e.type === 'peer-unavailable' ? '部屋が見つかりませんでした' : '接続できませんでした')); });
      c.on('open', () => c.send({ t: 'hello', name: me.name, ap: me.ap, gear: me.gear, hr: me.hr }));
      c.on('data', d => {
        if (!d || typeof d.t !== 'string') return;
        if (d.t === 'welcome') { clearTimeout(to); n.hostConn = c; n.hostId = c.peer; res(); return; }
        if (d.t === 'full') { clearTimeout(to); rej(new Error('部屋が満員です(最大8人)')); return; }
        if (d.t === 'closed') { n.closed = true; n.emit('hostlost', null); return; }
        if (d.t === 'roster') { n.players = new Map(d.players.map(p => [p.id, { name: clean(p.name, 12), ap: cleanAp(p.ap), gear: cleanGear(p.gear), hr: Math.max(1, Math.min(99, (+p.hr | 0) || 1)) }])); n.emit('roster', null); return; }
        n.emit(d.t, d, c.peer);
      });
      c.on('close', () => { if (!n.closed) n.emit('hostlost', null); });
    });
    return n;
  }

  send(m) { if (this.closed) return; if (this.isHost) this.emit(m.t, m, this.myId); else if (this.hostConn) this.hostConn.send(m); } // 参加者→ホスト
  broadcast(m, except) { for (const [id, c] of this.conns) if (id !== except) { try { c.send(m); } catch { /* 切断中 */ } } } // ホスト→全員
  // 見た目(装備・髪・名前)が変わったことを部屋の全員に知らせる
  setLook(me) {
    if (this.closed) return;
    if (this.isHost) { const p = this.players.get(this.myId); if (p) { p.name = clean(me.name, 12) || p.name; p.ap = cleanAp(me.ap); p.gear = cleanGear(me.gear); p.hr = Math.max(1, Math.min(99, (+me.hr | 0) || 1)); this.roster(); } }
    else if (this.hostConn) this.hostConn.send({ t: 'look', name: me.name, ap: me.ap, gear: me.gear, hr: me.hr });
  }
  leave() {
    this.closed = true;
    try { if (this.isHost) this.broadcast({ t: 'closed' }); } catch { /* 無視 */ }
    setTimeout(() => { try { this.peer.destroy(); } catch { /* 無視 */ } }, 200);
  }
}

function openPeer(Peer, id) {
  return new Promise((res, rej) => {
    const p = id ? new Peer(id) : new Peer();
    let opened = false;
    const to = setTimeout(() => { if (!opened) rej(new Error('通信サーバーに接続できませんでした')); }, 12000);
    p.on('open', () => { opened = true; clearTimeout(to); res(p); });
    p.on('error', e => { if (opened) return; clearTimeout(to); try { p.destroy(); } catch { /* 無視 */ } rej(e); });
  });
}
export const MAX_PLAYERS = MAX;

// ---- クエスト用の通信(注文した人=リーダーがモンスターを計算する。持ち主の希望) ----
// 部屋は部屋主を中心につながっているので、リーダーと仲間の間の知らせは部屋主が 'hx' で中継する。
// 狩りの知らせはクエストに参加した人(mem)にだけ届く。
export class QuestNet {
  constructor(get, leader, mem) { this.get = get; this.leader = leader; this.mem = mem; }
  get base() { return this.get(); }
  get isHost() { return this.base.myId === this.leader; }
  get myId() { return this.base.myId; }
  get players() { return this.base.players; }
  get code() { return this.base.code; }
  get hostId() { return this.leader; }
  get closed() { return this.base.closed; }
  on(t, f, s) { this.base.on(t, f, s); }
  clear(s) { this.base.clear(s); }
  emit(t, m, f) { this.base.emit(t, m, f); }
  route(to, m) { const b = this.base; if (b.closed) return;
    if (b.isHost) { const c = b.conns.get(to); if (c) try { c.send({ t: 'hx', f: b.myId, m }); } catch { /* 切断中 */ } }
    else if (b.hostConn) b.hostConn.send({ t: 'hx', to, m }); }
  send(m) { if (this.isHost) this.base.emit(m.t, m, this.myId); else this.route(this.leader, m); }
  broadcast(m, except) { for (const id of this.mem) if (id !== this.myId && id !== except && this.base.players.has(id)) this.route(id, m); }
  // リーダーがいなくなったら、残っている参加者の先頭が引き継ぐ
  fixLeader() { if (this.base.players.has(this.leader)) return false; const n = this.mem.find(id => this.base.players.has(id)); if (!n || n === this.leader) return false; this.leader = n; return true; }
}
// 部屋主の中継と、届いた中継の受け取り('hx')
export function bindRelay(n) {
  n.on('hx', (d, from) => {
    if (!d || !d.m || typeof d.m.t !== 'string') return;
    if (n.isHost && d.to && d.to !== n.myId) { const c = n.conns.get(d.to); if (c) try { c.send({ t: 'hx', f: from, m: d.m }); } catch { /* 切断中 */ } return; }
    n.emit(d.m.t, d.m, n.isHost ? from : (d.f || from));
  }, 'relay');
}
