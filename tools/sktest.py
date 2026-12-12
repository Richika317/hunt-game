# スキルが効いているかを1つずつ確かめる(スキルなし と Lv10 で比べる)
import asyncio, json
from playwright.async_api import async_playwright
PRE = """async () => { const h = await import('/js/hunt.js'); const L = h.debugLive(); const {P, M, G} = L;
  const reset = (sk) => { P.sk = sk || {}; P.zone = 'field'; P.inv = 0; P.act = null; P.buf = null; P.hp = P.maxHp; P.red = 0; P.st = 100; P.mot = 0; P.jbuf = 0; P.tired = 0; P.buffs = {}; G.state = 'play'; M.hp = M.max; M.enr = 0; M.atk = null; M.mode = 'sleep'; M.t = 99; M.x = 2200; M.y = 1400; P.x = 500; P.y = 500; };
  window.__T = { h, L, P, M, G, reset }; return P.maxHp; }"""
TESTS = {
 'stockup': """() => { const {L,P,M,reset} = window.__T; const r = {}; for (const lv of [0, 5, 10]) { reset({stockup: lv}); P.wt = 'db'; P.stock = 0; P.act = { k: 'roll', t: .05, dur: .4, a: 0, sx: P.x, sy: P.y }; L.hurt(20, 0, P.x + 50, P.y); r['Lv' + lv] = P.stock; } return r; }""",
 'stamfix+guard': """() => { const {L,P,M,reset} = window.__T; const r = {}; for (const sk of [{}, {stamfix: 10}, {guard: 10}]) { reset(sk); P.a = 0; P.act = { k: 'jg', t: .5, dur: 99, brace: 0 }; L.hurt(60, 100, P.x + 50, P.y); r[JSON.stringify(sk)] = { スタミナ減: 100 - P.st, 体力減: P.maxHp - P.hp }; } return r; }""",
 'justheal': """() => { const {L,P,reset} = window.__T; const r = {}; for (const lv of [0, 10]) { reset({justheal: lv}); P.hp = 50; L.justOK('test'); r['Lv' + lv] = +(P.hp - 50).toFixed(2); } return r; }""",
 'rage+motiv': """() => { const {L,P,M,reset} = window.__T; const r = {}; const rnd = Math.random; Math.random = () => .5; const hit = () => { M.hp = M.max; L.hitPart({ k: 'body', x: M.x, y: M.y }, 50, 1, 'gs1', 0, true); return M.max - M.hp; };
   reset({}); M.enr = 1; r.激昂なし = hit(); reset({rage: 10}); M.enr = 1; r.激昂Lv10 = hit(); reset({rage: 10}); M.enr = 0; r.激昂Lv10_怒ってない = hit();
   reset({motiv: 10}); r.モチベなし時 = hit(); reset({motiv: 10}); P.mot = 30; r.モチベ中_攻撃 = hit();
   const hurtD = (sk, mot) => { reset(sk); P.mot = mot; L.hurt(40, 0, P.x + 50, P.y); return P.maxHp - P.hp; }; r.被ダメ_なし = hurtD({}, 0); r.被ダメ_モチベ中 = hurtD({motiv: 10}, 30);
   Math.random = rnd; return r; }""",
 'revive+revarmor': """() => { const {L,P,reset} = window.__T; const r = {}; const R0 = { id: 'x', x: 520, y: 500, dn: 1, name: 'テスト', hp: 0 };
   reset({}); L.startRevive(R0); r.起こす秒数_なし = +P.act.need.toFixed(2); reset({revive: 10}); L.startRevive(R0); r.起こす秒数_Lv10 = +P.act.need.toFixed(2);
   reset({}); L.startRevive(R0); L.hurt(40, 300, P.x + 50, P.y); r.なし = { 体力減: P.maxHp - P.hp, 続けている: !!(P.act && P.act.k === 'revive') };
   reset({revarmor: 10}); L.startRevive(R0); L.hurt(40, 300, P.x + 50, P.y); r.蘇生硬化Lv10 = { 体力減: P.maxHp - P.hp, 続けている: !!(P.act && P.act.k === 'revive') }; reset({}); return r; }""",
 'wide+motiv送信': """async () => { const {L,P,reset} = window.__T; const log = []; L.setNet({ isHost: true, broadcast: m => log.push(m), send: m => log.push(m), on: () => {} }); reset({wide: 10}); P.hp = 50; L.act('drink', { dur: .1, heal: 40, ic: 'potion' }); await new Promise(r => setTimeout(r, 400)); const w = log.find(m => m.t === 'wheal'); L.setNet(null); return { 広域の知らせ: w ? '送った(仲間の回復 ' + w.p * 100 + '%)' : '送っていない' }; }""",
}
FRAME = {

 'chgspd': """async () => { const {L,P,reset} = window.__T; const r = {}; for (const lv of [0, 10]) { reset({chgspd: lv}); P.wt = 'gs'; L.act('gsC', { hold: 1, lv: 0 }); await new Promise(r => setTimeout(r, 1000)); r['Lv' + lv + ' 1秒の溜め段階'] = P.act && P.act.lv; } reset({}); return r; }""",
 'rolldist': """async () => { const {L,P,reset} = window.__T; const r = {}; for (const lv of [0, 10]) { reset({rolldist: lv}); P.wt = 'gs'; L.act('roll', { dur: .48, a: 0, sx: P.x, sy: P.y }); await new Promise(r => setTimeout(r, 700)); r['Lv' + lv + ' 回避の距離'] = Math.round(P.x - 500); } reset({}); return r; }""",
 'stamcont': """async () => { const {L,P,reset} = window.__T; const r = {}; for (const lv of [0, 10]) { reset({stamcont: lv}); P.a = 0; L.act('jg', { dur: 99, brace: 0 }); P.act.t = .5; await new Promise(r => setTimeout(r, 1000)); r['Lv' + lv + ' ガード1秒のスタミナ減'] = Math.round(100 - P.st); } reset({}); return r; }""",
 'ultdmg': """async () => { const {L,P,M,reset} = window.__T; const r = {}; for (const lv of [0, 10]) { reset({ultdmg: lv}); P.wt = 'gs'; M.x = 700; M.y = 500; P.gauge = 100; L.act('ult', { name: 'x', dur: 3 }); P.inv = 5; L.ultStart(); await new Promise(r => setTimeout(r, 4500)); r['Lv' + lv + ' 奥義のダメージ'] = Math.round(M.max - M.hp); } reset({}); return r; }""",
 'zz_reward': """() => { const {L,P,G,reset} = window.__T; const r = {}; for (const lv of [0, 5, 10]) { let n = 0; for (let i = 0; i < 40; i++) { reset({reward: lv}); G.result = null; G.carved = []; G.quest.gems = null; L.finish({ clear: true, br: 0, carts: 0, time: 1 }); n += G.result.items.reduce((a, x) => a + x[1], 0); } r['Lv' + lv + ' 平均の個数'] = +(n / 40).toFixed(2); } G.result = null; G.state = 'play'; reset({}); return r; }""",
}
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1100, 'height': 640})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])', timeout=90000)
    for i in range(10):
      await pg.mouse.click(540, 300); await pg.wait_for_timeout(300)
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
    await pg.click('[data-act=village]'); await pg.wait_for_timeout(800)
    await pg.evaluate("window.__hg.departFromBoard('q_golem')"); await pg.wait_for_timeout(2500)
    await pg.evaluate(PRE)
    for name, js in list(TESTS.items()) + list(FRAME.items()):
      try: res = await pg.evaluate(js)
      except Exception as e: res = 'エラー: ' + str(e)[:200]
      print(name, json.dumps(res, ensure_ascii=False))
    # 俊足: 走って距離を比べる
    for lv in [0, 10]:
      await pg.evaluate("() => { const {P, reset} = window.__T; reset({sprint: %d}); }" % lv)
      await pg.keyboard.down('ShiftLeft'); await pg.keyboard.down('KeyD'); await pg.wait_for_timeout(800)
      await pg.keyboard.up('KeyD'); await pg.keyboard.up('ShiftLeft')
      print('sprint Lv%d 走った距離' % lv, await pg.evaluate("Math.round(window.__T.P.x - 500)"))
    print('page errors', errs[:3]); await b.close()
asyncio.run(main())
