import asyncio
from playwright.async_api import async_playwright
H="import('/js/hunt.js').then(h=>{%s})"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':1000})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])', timeout=90000)
    for i in range(10):
      await pg.mouse.click(640,400);await pg.wait_for_timeout(300)
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
    await pg.click('[data-act=village]');await pg.wait_for_timeout(300)
    await pg.evaluate("import('/js/save.js').then(S=>S.update(d=>{d.stats.equip.w='mg2'; if(!d.stats.owned.includes('mg2')) d.stats.owned.push('mg2');}))")
    await pg.evaluate("import('/js/town.js').then(m=>m.town.onInteract('quest'))");await pg.wait_for_timeout(200)
    await pg.click('[data-quest=q_golem]');await pg.wait_for_timeout(2500)
    await pg.evaluate(H%"h.debugStage(330);h.debugFill();")
    await pg.evaluate(H%"h.huntButton('R',true)"); await asyncio.sleep(.05); await pg.evaluate(H%"h.huntButton('R',false)"); await asyncio.sleep(.22)
    await pg.screenshot(path='/tmp/sh/fin_fb.png')
    await asyncio.sleep(.6); await pg.evaluate(H%"h.debugStage(330);h.debugFill();h.huntButton('R',true)"); await asyncio.sleep(1.3); await pg.evaluate(H%"h.huntButton('R',false)"); await asyncio.sleep(.14)
    await pg.screenshot(path='/tmp/sh/fin_beam.png')
    print(errs[:3]); await b.close()
asyncio.run(main())
