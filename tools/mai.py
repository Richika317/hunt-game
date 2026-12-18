# python3 tools/mai.py クエストID → モンスターに自分で技を選ばせ(激昂・体力半分)、出た技の一覧とエラーを出す
import asyncio, sys
from playwright.async_api import async_playwright
H="import('/js/hunt.js').then(m=>m.%s)"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1100,'height':640})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])', timeout=90000)
    for i in range(10):
      await pg.mouse.click(540,300);await pg.wait_for_timeout(300)
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
    await pg.click('[data-act=village]');await pg.wait_for_timeout(800)
    await pg.evaluate("window.__hg.departFromBoard('%s')"%sys.argv[1]); await pg.wait_for_timeout(2500)
    await pg.evaluate("window.__seen=[]; import('/js/hunt.js').then(m=>{window.__m=m})")
    seen=set()
    for i in range(45):
      await pg.evaluate(H%"debugFill()"); await pg.evaluate(H%"debugStage(%d)"%(200+ (i%3)*250))
      await pg.evaluate(H%"debugAI()")
      for j in range(6):
        await pg.wait_for_timeout(250); k=await pg.evaluate(H%"debugK()"); seen.add(k)
    print(sorted(seen)); print('errors', errs[:6]); await b.close()
asyncio.run(main())
