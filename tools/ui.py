import asyncio
from playwright.async_api import async_playwright
H="import('/js/hunt.js').then(h=>{%s})"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1366,'height':768})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])', timeout=90000)
    for i in range(10):
      await pg.mouse.click(640,400);await pg.wait_for_timeout(300)
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
    await pg.click('[data-act=village]');await pg.wait_for_timeout(500)
    await pg.evaluate("import('/js/save.js').then(S=>S.update(d=>{d.stats.gems.push({u:'g1',s:'atk',r:3},{u:'g2',s:'def',r:2},{u:'g3',s:'hp',r:1}); d.stats.owned.push('gs1','gs2','b1','b2'); d.stats.zenny=5000; d.items['岩巨人の欠片']=5;}))")
    async def act(a):
      await pg.evaluate(f"(()=>{{const ov=document.getElementById('ov'); ov.hidden=false; const b=document.createElement('button'); b.dataset.act='{a}'; ov.appendChild(b); b.click();}})()"); await pg.wait_for_timeout(500)
    await act('equipp'); await pg.screenshot(path='/tmp/sh/ui_eq.png')
    await pg.click('[data-eqtab=gem]'); await pg.wait_for_timeout(300); await pg.click('[data-gpick=g1]'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/sh/ui_gem.png')
    s=await pg.query_selector('.sock.glow')
    if s: await s.click(); await pg.wait_for_timeout(400)
    await pg.screenshot(path='/tmp/sh/ui_gem2.png')
    await act('close'); await pg.evaluate("import('/js/town.js').then(m=>m.town.onInteract('shop'))"); await pg.wait_for_timeout(400); await pg.click('[data-stab=sell]'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/sh/ui_shop.png')
    await act('close')
    await pg.evaluate("import('/js/town.js').then(m=>m.town.onInteract('quest'))");await pg.wait_for_timeout(300)
    await pg.click('[data-quest=q_golem]');await pg.wait_for_timeout(2500)
    await pg.evaluate(H%"h.debugStage(); h.debugSet({hp:60, red:15, st:40}); h.debugAtk('roar');"); await pg.wait_for_timeout(300)
    await pg.screenshot(path='/tmp/sh/ui_hud.png')
    print(errs[:5]); await b.close()
asyncio.run(main())
