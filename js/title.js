// タイトル画面の背景。assets/ui/title_bg.png(16:9 のキービジュアル)があればそれを、無ければ仮の絵を描く。
// 仮の絵: 夕暮れの山並みにそびえる塔(アセンド=昇る)、遠くを飛ぶ竜、崖の上の大剣のハンター。
import { ctx, V, TAU, ell, seeded } from './core.js';

const bg = new Image(); let bgOk = false;
bg.onload = () => { bgOk = true; }; bg.src = 'assets/ui/title_bg.png';

const rnd = seeded(77);
const ridge = (n, base, amp) => Array.from({ length: n + 1 }, (_, i) => base - rnd() * amp - Math.sin(i * .9) * amp * .3);
const FAR = ridge(24, .62, .12), MID = ridge(18, .74, .1);
const embers = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), s: .6 + Math.random() * 1.8, v: .015 + Math.random() * .04, p: Math.random() * TAU }));

function layer(pts, w, h, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
  pts.forEach((y, i) => ctx.lineTo(i / (pts.length - 1) * w, y * h)); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
}
function tower(x, base, top, w, t) {
  // 細長い塔。上に行くほど細く、窓が光り、頂上から光の柱
  ctx.fillStyle = '#2a1830';
  ctx.beginPath(); ctx.moveTo(x - w, base); ctx.lineTo(x - w * .35, top + w); ctx.lineTo(x, top); ctx.lineTo(x + w * .35, top + w); ctx.lineTo(x + w, base); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const y = base - (base - top) * (i + .5) / 10, a = .4 + .4 * Math.sin(t / 700 + i * 1.3);
    ctx.fillStyle = 'rgba(255,190,110,' + a + ')'; ctx.fillRect(x - 2, y, 4, 6);
  }
  const g = ctx.createLinearGradient(0, 0, 0, top);
  g.addColorStop(0, 'rgba(255,230,170,0)'); g.addColorStop(1, 'rgba(255,230,170,' + (.28 + .08 * Math.sin(t / 900)) + ')');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 3, top); ctx.lineTo(x - 16, 0); ctx.lineTo(x + 16, 0); ctx.lineTo(x + 3, top); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,.9)'; ell(x, top + 2, 4, 4);
}
function dragon(x, y, s, t) {
  // 遠くを飛ぶ竜の影
  const f = Math.sin(t / 260);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#1e1020';
  ctx.beginPath(); ctx.ellipse(0, 0, 22, 6, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-20, -2); ctx.quadraticCurveTo(-34, -6, -40, -2); ctx.lineTo(-30, 2); ctx.fill(); // 首と頭
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.quadraticCurveTo(40, 4, 54, -2); ctx.lineTo(40, 4); ctx.fill(); // 尾
  for (const k of [1, -.6]) { ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(4, -30 * f * k - 6, 20, -38 * f * k); ctx.quadraticCurveTo(12, -12 * f * k, 10, -2); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function hunter(x, y, s, t) {
  // 崖の上に立つハンターの影(大剣を背負い、マントがはためく)
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#0e0a10';
  const c = Math.sin(t / 300) * 4;
  ctx.beginPath(); ctx.moveTo(-2, -52); ctx.quadraticCurveTo(22 + c, -40, 26 + c, -14); ctx.lineTo(4, -20); ctx.fill(); // マント
  ctx.fillRect(-7, -30, 5, 30); ctx.fillRect(1, -30, 5, 30); // 脚
  ctx.beginPath(); ctx.roundRect(-9, -56, 18, 28, 6); ctx.fill(); // 胴
  ell(0, -64, 8, 8.5); // 頭
  ctx.beginPath(); ctx.moveTo(4, -70); ctx.quadraticCurveTo(16 + c * .6, -66, 18 + c, -52); ctx.lineTo(6, -60); ctx.fill(); // 髪
  ctx.save(); ctx.translate(2, -46); ctx.rotate(-1.05); ctx.fillRect(0, -3, 74, 7); ctx.beginPath(); ctx.moveTo(74, -3); ctx.lineTo(82, .5); ctx.lineTo(74, 4); ctx.fill(); ctx.fillRect(-4, -8, 4, 16); ctx.restore(); // 大剣
  ctx.restore();
}

export function drawTitle(now) {
  ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  const w = V.w, h = V.h, t = now;
  if (bgOk) {
    // 画像: ゆっくり寄っていく
    const k = 1.06 + .03 * Math.sin(t / 9000), sc = Math.max(w / bg.width, h / bg.height) * k;
    const dw = bg.width * sc, dh = bg.height * sc;
    ctx.drawImage(bg, (w - dw) / 2 + Math.sin(t / 11000) * w * .01, (h - dh) / 2, dw, dh);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#140c26'); sky.addColorStop(.45, '#5a2440'); sky.addColorStop(.72, '#d8703e'); sky.addColorStop(1, '#f0a050');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    const sun = ctx.createRadialGradient(w * .7, h * .62, 4, w * .7, h * .62, h * .55);
    sun.addColorStop(0, 'rgba(255,220,150,.75)'); sun.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 40; i++) { const x = (i * 97.3) % w, y = (i * 53.7) % (h * .35); ctx.globalAlpha = .2 + .3 * Math.sin(t / 900 + i); ctx.fillRect(x, y, 1.5, 1.5); } ctx.globalAlpha = 1;
    layer(FAR, w, h, '#4a2440');
    tower(w * .7, h * .66, h * .1, Math.max(14, w * .018), t);
    dragon(((t / 60) % (w + 300)) - 150, h * .3 + Math.sin(t / 2000) * 20, Math.max(.6, w / 1200), t);
    layer(MID, w, h, '#2e1a2c');
    ctx.fillStyle = 'rgba(240,160,110,.12)'; ctx.fillRect(0, h * .7, w, h * .06);
    // 手前の崖とハンター
    ctx.fillStyle = '#140c14'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * .78); ctx.quadraticCurveTo(w * .14, h * .74, w * .3, h * .8); ctx.lineTo(w * .36, h); ctx.closePath(); ctx.fill();
    hunter(w * .2, h * .765, Math.max(.8, h / 520), t);
  }
  // 舞い上がる火の粉
  for (const e of embers) {
    const y = ((e.y - t / 1000 * e.v) % 1 + 1) % 1, x = e.x + Math.sin(t / 1500 + e.p) * .02;
    ctx.fillStyle = 'rgba(255,' + (150 + e.s * 40 | 0) + ',80,' + (.35 + .35 * Math.sin(t / 400 + e.p)) + ')';
    ctx.fillRect(x * w, y * h, e.s * 1.6, e.s * 1.6);
  }
  const vg = ctx.createRadialGradient(w / 2, h * .45, h * .3, w / 2, h / 2, h * .95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
}
