// 空気の動き(2.25): 狩り場と村に、雪・火の粉・木の葉・ほたるなどを少しだけ漂わせる。見た目だけで、当たりや予告には関係しない。
// 位置は時刻から計算する(覚えておく物がないので軽い)。画質が「軽量」のときは出さない。
import { ctx, gfx, TAU, soft } from './core.js';

// n: 数 / vx・vy: 流れる速さ / s: 大きさ / c: 色(r,g,b) / a: 濃さ / k: 形 dot=ふんわり丸 fly=ゆらゆら光る line=風の線 leaf=ひらひら / sw: 横ゆれ
const KIND = {
  snow: [{ k: 'dot', n: 95, vx: -26, vy: 62, s: [3.4, 7.5], c: '255,255,255', a: .95, sw: 26 }],
  volcano: [{ k: 'dot', n: 52, vx: 14, vy: -58, s: [3, 6.4], c: '255,140,50', a: .9, sw: 22, add: 1 }, { k: 'dot', n: 26, vx: 20, vy: 26, s: [3, 5], c: '170,160,155', a: .6, sw: 18 }],
  wolf: [{ k: 'fly', n: 30, vx: 5, vy: -5, s: [8, 14], c: '150,225,255', a: .75, sw: 44, add: 1 }],
  orc: [{ k: 'leaf', n: 20, vx: 34, vy: 30, s: [4, 6.5], c: '190,140,60', a: .85, sw: 34 }],
  field: [{ k: 'dot', n: 30, vx: 24, vy: -7, s: [3.2, 5.6], c: '255,255,235', a: .75, sw: 26 }],
  knight: [{ k: 'dot', n: 34, vx: 22, vy: 14, s: [3, 5], c: '215,210,200', a: .55, sw: 24 }, { k: 'leaf', n: 8, vx: 46, vy: 24, s: [4, 6], c: '120,95,60', a: .7, sw: 30 }],
  desert: [{ k: 'line', n: 30, vx: 330, vy: 10, s: [50, 110], c: '255,246,220', a: .5 }, { k: 'dot', n: 30, vx: 150, vy: 6, s: [2.8, 4.6], c: '250,222,160', a: .7, sw: 8 }],
  cave: [{ k: 'fly', n: 30, vx: 3, vy: -13, s: [7, 13], c: '200,130,255', a: .6, sw: 26, add: 1 }],
  crypt: [{ k: 'fly', n: 22, vx: 7, vy: -11, s: [9, 16], c: '170,120,255', a: .6, sw: 38, add: 1 }],
  abyss: [{ k: 'dot', n: 50, vx: 7, vy: -40, s: [3.2, 6.6], c: '255,60,80', a: .85, sw: 24, add: 1 }],
  cliff: [{ k: 'line', n: 20, vx: 420, vy: 34, s: [60, 130], c: '240,244,255', a: .36 }, { k: 'leaf', n: 13, vx: 120, vy: 26, s: [4, 6], c: '175,175,80', a: .75, sw: 26 }],
  sky: [{ k: 'fly', n: 30, vx: 9, vy: -13, s: [7, 12], c: '255,225,130', a: .7, sw: 28, add: 1 }],
  village: [{ k: 'leaf', n: 15, vx: 24, vy: 22, s: [4, 6], c: '245,170,190', a: .85, sw: 34 }, { k: 'dot', n: 18, vx: 16, vy: -6, s: [3, 5], c: '255,255,230', a: .7, sw: 24 }],
  farm: [{ k: 'dot', n: 28, vx: 20, vy: -7, s: [3.2, 5.6], c: '255,250,215', a: .75, sw: 26 }],
};
const h = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, n) => ((a % n) + n) % n;
// vw: 見えている範囲(世界の座標)。流れてきた粒は、画面の反対側からまた出てくる
export function drawAmbient(kind, vw, now) {
  const L = KIND[kind]; if (!L || gfx.q === 'low') return;
  const t = now / 1000, W = vw.w + 160, H = vw.h + 160, dens = Math.min(1.6, W * H / 1.1e6) * (gfx.q === 'high' ? 1.25 : 1);
  L.forEach((g, gi) => {
    ctx.save(); if (g.add) ctx.globalCompositeOperation = 'lighter';
    const n = Math.round(g.n * dens);
    for (let i = 0; i < n; i++) {
      const r1 = h(i, gi + 1), r2 = h(i, gi + 2), r3 = h(i, gi + 3), sp = .7 + r3 * .6, ph = r1 * TAU;
      const x = vw.x - 80 + mod(r1 * W * 3 + g.vx * sp * t - vw.x + (g.sw || 0) * Math.sin(t * (.5 + r2 * .7) + ph), W);
      const y = vw.y - 80 + mod(r2 * H * 3 + g.vy * sp * t - vw.y + (g.k === 'fly' ? 16 * Math.sin(t * .8 + ph * 2) : 0), H);
      const s = g.s[0] + (g.s[1] - g.s[0]) * r3;
      if (g.k === 'line') { const a = g.a * (.4 + .6 * Math.sin(t * 1.3 + ph) ** 2), gr = ctx.createLinearGradient(x - s, 0, x + s, 0); gr.addColorStop(0, 'rgba(' + g.c + ',0)'); gr.addColorStop(.6, 'rgba(' + g.c + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + g.c + ',0)'); ctx.strokeStyle = gr; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - s, y - s * g.vy / g.vx); ctx.lineTo(x + s, y + s * g.vy / g.vx); ctx.stroke(); }
      else if (g.k === 'leaf') { const w = Math.cos(t * (1.6 + r2) + ph), a = Math.sin(t * .9 + ph) * .9; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = 'rgba(' + g.c + ',' + g.a + ')'; ctx.beginPath(); ctx.ellipse(0, 0, s, Math.max(.8, s * .5 * Math.abs(w)), 0, 0, TAU); ctx.fill(); ctx.restore(); }
      else if (g.k === 'fly') { const a = g.a * (.25 + .75 * Math.sin(t * (.8 + r3) + ph) ** 2); soft(x, y, s, s, g.c, a); soft(x, y, s * .32, s * .32, '255,255,255', a); }
      else soft(x, y, s, s, g.c, g.a * (.55 + .45 * Math.sin(t * 2 + ph)));
    }
    ctx.restore();
  });
}
