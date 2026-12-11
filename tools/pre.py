import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1366,'height':768})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])', timeout=90000)
    for i in range(10):
      await pg.mouse.click(640,400);await pg.wait_for_timeout(300)
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
    await pg.click('[data-act=village]');await pg.wait_for_timeout(500)
    async def act(a):
      await pg.evaluate(f"(()=>{{const ov=document.getElementById('ov'); ov.hidden=false; const b=document.createElement('button'); b.dataset.act='{a}'; ov.appendChild(b); b.click();}})()"); await pg.wait_for_timeout(400)
    await act('equipp'); await pg.click('[data-eqtab=preset]'); await pg.wait_for_timeout(300)
    await pg.fill('#pname','大剣セット'); await pg.click('[data-pre=save]'); await pg.wait_for_timeout(400)
    await pg.click('[data-eqtab=w]'); await pg.click('[data-ewt=bw]'); await pg.click('[data-equip=bw0]'); await pg.wait_for_timeout(300)
    await pg.click('[data-eqtab=preset]'); await pg.click('[data-pre=load][data-i="0"]'); await pg.wait_for_timeout(400)
    print('equip w:', await pg.evaluate("import('/js/save.js').then(S=>S.state().data.stats.equip.w)"))
    await pg.screenshot(path='/tmp/sh/pre_eq.png')
    await act('chest'); await pg.fill('#ipname','狩り用'); await pg.click('[data-ipre=save][data-i="0"]'); await pg.wait_for_timeout(300)
    await pg.evaluate("import('/js/save.js').then(S=>S.update(d=>{d.items['ポーション']=(d.items['ポーション']||0)+d.stats.pouch['ポーション']; d.stats.pouch={};}))")
    await pg.click('[data-ipre=load][data-i="0"]'); await pg.wait_for_timeout(400)
    print('pouch:', await pg.evaluate("import('/js/save.js').then(S=>S.state().data.stats.pouch)"), await pg.evaluate("import('/js/save.js').then(S=>S.state().data.stats.ipresets[0])"))
    await pg.screenshot(path='/tmp/sh/pre_chest.png')
    print(errs[:3]); await b.close()
asyncio.run(main())
