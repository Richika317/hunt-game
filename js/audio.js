// 効果音(SE)とBGM。音量は設定画面のスライダーで変えられる。
// 音声ファイルを置けば、そちらが優先して使われる:
//   効果音 assets/audio/se_<名前>.mp3   BGM assets/audio/bgm_<場面>.mp3(title, village, hall, hunt)
// ファイルが無いものは、ブラウザで音を合成して鳴らす。
import { settings } from './controls.js';

let ac = null, seG = null, bgmG = null, noise = null;
const files = {}; // 名前 -> AudioBuffer | null(無い) | 'loading'

export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  seG = ac.createGain(); bgmG = ac.createGain(); seG.connect(ac.destination); bgmG.connect(ac.destination);
  applyVolume();
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  if (wantBgm) playBgm(wantBgm, true);
  for (const n of SE_FILES) loadFile('se_' + n); // 先に読み込んでおく
}
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
export function applyVolume() {
  if (!ac) return;
  seG.gain.value = settings.se * settings.se;   // 耳の感覚に近づけるため2乗
  bgmG.gain.value = settings.bgm * settings.bgm * .6;
  if (bgmEl) bgmEl.volume = Math.min(1, settings.bgm * settings.bgm);
}

// 音のデータ。ゲーム開始前に preloadAudio で全部取ってくる(鳴らすのは押した後なので、変換はそのとき)
const bytes = {};
export function preloadAudio(list, onp) {
  let n = 0; const step = () => onp && onp(++n, list.length);
  return Promise.all(list.map(p => fetch(p).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null).then(b => { const m = /se_([^/]+)\.mp3$/.exec(p); if (b && m) bytes['se_' + m[1]] = b; step(); })));
}
function loadFile(name) {
  if (name in files) return files[name];
  files[name] = 'loading';
  const got = bytes[name] ? Promise.resolve(bytes[name].slice(0)) : fetch('assets/audio/' + name + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject());
  got.then(b => ac.decodeAudioData(b)).then(buf => { files[name] = buf; }).catch(() => { files[name] = null; });
  return 'loading';
}

// ---- 合成の部品 ----
function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(type, f0, f1, dur, vol, out = seG, t = ac.currentTime) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  env(g, t, .005, vol, dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .05);
}
function hiss(type, f0, f1, dur, vol, q = 1, out = seG, t = ac.currentTime) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, .004, vol, dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
}
// 用意した音声ファイル(assets/audio/se_<名前>.mp3)。無い名前は合成音で鳴らす
const SE_FILES = ['gulp', 'sleep', 'ui', 'tick', 'open', 'cancel', 'decide', 'craft', 'gem', 'rare', 'clear', 'roar', 'enrage', 'grunt', 'flinch', 'stone', 'crash', 'break', 'roll', 'bigswing', 'swing', 'explode', 'thunder', 'howl', 'piglet',
  'hit', 'heavy', 'hurt', 'clang', 'ice', 'fire', 'potion', 'cast', 'coin', 'chest', 'item', 'pierce', 'counter', 'just', 'heal', 'bolt', 'buy', 'sell', 'chestopen', 'queststart', 'drink', 'buff', 'charge']; // 後半はローグアセントの音。chestopen は chest を音の高さはそのまま1.3倍速にしたもの(宝箱が開く音)。drink は持ち主の飲む音を2倍速にしたもの。buff はローグアセントの se_bup を姉妹作と同じく2倍の速さ(音も高く)にしたもの
// 何度も鳴る音は、毎回少しだけ高さを変えて単調にならないように
const JITTER = { swing: .08, bigswing: .06, hit: .08, heavy: .05, roll: .06, stone: .08, grunt: .05, tick: .04, ui: .03 };
const SFX = {
  swing: () => hiss('bandpass', 700, 2400, .16, .5, 1.5),
  bigswing: () => { hiss('bandpass', 400, 1600, .26, .6, 1.2); },
  hit: () => { tone('sine', 160, 60, .12, .7); hiss('highpass', 2500, 1200, .05, .35); },
  heavy: () => { tone('sine', 110, 40, .3, .9); hiss('lowpass', 900, 200, .2, .6); },
  roll: () => hiss('lowpass', 1200, 300, .22, .35),
  hurt: () => { tone('square', 320, 110, .2, .25); hiss('lowpass', 1500, 400, .12, .4); },
  roar: () => { const t = ac.currentTime; for (const [f, v] of [[95, .5], [143, .25], [61, .4]]) tone('sawtooth', f, f * .6, 1.2, v, seG, t); hiss('lowpass', 900, 200, 1.1, .35); },
  stone: () => { tone('sine', 90, 35, .4, .8); hiss('lowpass', 700, 120, .45, .6); },
  break: () => { hiss('highpass', 3000, 800, .18, .6); tone('square', 220, 60, .25, .3); hiss('lowpass', 1200, 200, .4, .5); },
  potion: () => { const t = ac.currentTime; tone('sine', 880, 880, .25, .3, seG, t); tone('sine', 1320, 1320, .35, .25, seG, t + .12); },
  whet: () => { const t = ac.currentTime; for (let i = 0; i < 3; i++) hiss('highpass', 4000, 2500, .14, .28, 1, seG, t + i * .22); },
  charge: lv => tone('triangle', 300 + lv * 160, 420 + lv * 200, .18, .3),
  ui: () => tone('sine', 1100, 1300, .06, .18),
  craft: () => { const t = ac.currentTime; for (const d of [0, .18]) { tone('triangle', 640, 600, .5, .35, seG, t + d); tone('sine', 1290, 1250, .45, .18, seG, t + d); } },
  clear: () => { const t = ac.currentTime; [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, .5, .3, seG, t + i * .14)); },
  fail: () => { const t = ac.currentTime; [392, 330, 262].forEach((f, i) => tone('triangle', f, f * .97, .5, .28, seG, t + i * .22)); },
  clang: () => { const t = ac.currentTime; tone('square', 1900, 1500, .25, .25, seG, t); tone('sine', 2900, 2700, .4, .2, seG, t); hiss('highpass', 5000, 3000, .08, .5); },
  ice: () => hiss('highpass', 3000, 4000, .14, .22),
  step: () => hiss('lowpass', 500, 200, .05, .08),
};
// ファイルも合成音も無い名前は、近い音で代用
const ALIAS = { tick: 'ui', open: 'ui', cancel: 'ui', decide: 'craft', gem: 'potion', rare: 'clear', enrage: 'roar', grunt: 'hurt', flinch: 'hurt', crash: 'stone', explode: 'stone', thunder: 'heavy', howl: 'roar', piglet: 'ui' };
export function sfx(name, arg) {
  if (!ac || settings.se <= 0) return;
  const f = loadFile('se_' + name);
  if (f && f !== 'loading') {
    const s = ac.createBufferSource(); s.buffer = f;
    const j = JITTER[name]; if (j) s.playbackRate.value = 1 + (Math.random() * 2 - 1) * j;
    if (name === 'charge') s.playbackRate.value = 1 + ((arg || 1) - 1) * .08; // 溜めの段階が上がるほど少し高く(持ち主の和太鼓: 音を低く・3倍速)
    s.connect(seG); s.start(); return;
  }
  const n = SFX[name] ? name : ALIAS[name];
  if (SFX[n]) try { SFX[n](arg); } catch { /* 無視 */ }
}

// ---- BGM ----
let wantBgm = '', curBgm = '', bgmEl = null, seqTimer = 0, nextT = 0, step = 0;
const N = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI番号→周波数
// 場面ごとの簡単な曲(ファイルが無いとき用)
const SONGS = {
  title: { bpm: 66, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], mel: [76, 0, 74, 72, 0, 69, 0, 0, 72, 0, 71, 67, 0, 69, 0, 0], pad: 1 },
  village: { bpm: 96, chords: [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]], mel: [79, 0, 81, 79, 76, 0, 74, 0, 76, 79, 0, 81, 83, 0, 81, 0], pluck: 1 },
  hall: { bpm: 88, chords: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]], mel: [74, 0, 77, 0, 76, 74, 0, 72, 74, 0, 69, 0, 72, 0, 74, 0], pluck: 1 },
  hunt: { bpm: 132, chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]], mel: [74, 74, 0, 77, 76, 0, 74, 72, 74, 0, 69, 0, 70, 72, 0, 0], drums: 1 },
};
function schedule() {
  const s = SONGS[curBgm]; if (!s || !ac) return;
  const spb = 60 / s.bpm / 2; // 8分音符
  while (nextT < ac.currentTime + .25) {
    const bar = Math.floor(step / 16) % s.chords.length, i = step % 16, ch = s.chords[bar], t = nextT;
    if (i === 0) for (const n of ch) tone(s.pad ? 'sine' : 'triangle', N(n), N(n), spb * 15, s.pad ? .09 : .05, bgmG, t);
    if (i % 4 === 0) tone('triangle', N(ch[0] - 12), N(ch[0] - 12), spb * 3, .16, bgmG, t);
    const m = s.mel[i]; if (m && (!s.pad || i % 2 === 0)) tone(s.pluck ? 'triangle' : 'sine', N(m), N(m), s.pluck ? spb * 1.6 : spb * 3.5, s.pad ? .06 : .07, bgmG, t);
    if (s.drums) {
      if (i % 4 === 0) tone('sine', 120, 45, .18, .35, bgmG, t);
      if (i % 4 === 2) hiss('highpass', 6000, 4000, .04, .08, 1, bgmG, t);
      if (i === 12 || i === 14) tone('sine', 180, 90, .14, .18, bgmG, t);
    }
    nextT += spb; step++;
  }
}
export function playBgm(name, force, once) { // once: 1回だけ流す(ゲームオーバーの曲など)
  wantBgm = name;
  if (!ac || (!force && name === curBgm)) return;
  curBgm = name; clearInterval(seqTimer); seqTimer = 0;
  if (bgmEl) { bgmEl.pause(); bgmEl = null; }
  const el = new Audio('assets/audio/bgm_' + name + '.mp3'); el.loop = !once; el.volume = Math.min(1, settings.bgm * settings.bgm);
  bgmEl = el; // すぐ覚えておく(場面が続けて切り替わっても、曲が二重に流れないように)
  el.play().then(() => { if (bgmEl !== el || document.hidden) el.pause(); }).catch(() => {
    if (bgmEl !== el || once || document.hidden) return; bgmEl = null; // ファイルが無い → 合成の曲
    nextT = ac.currentTime + .1; step = 0; seqTimer = setInterval(schedule, 100);
  });
}

// ほかのアプリやタブに移っている間は曲を止め、戻ってきたら続きから流す(効果音は、酒場の知らせがあるのでそのまま)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (bgmEl) bgmEl.pause(); return; }
  if (ac && ac.state !== 'running') ac.resume().catch(() => {});
  if (bgmEl && bgmEl.paused && !bgmEl.ended) bgmEl.play().catch(() => {});
});
