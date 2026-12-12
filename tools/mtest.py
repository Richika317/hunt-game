# python3 mtest.py クエストID 技1,技2,... [間隔ms] → /tmp/sh/mt_<クエスト>.png(技ごとに4コマ)とエラー
import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image
Q=sys.argv[1]; KS=sys.argv[2].split(','); GAP=int(sys.argv[3]) if len(sys.argv)>3 else 500
H="import('/js/hunt.js').then(m=>m.%s)"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1100,'height':640})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])', timeout=90000)
    for i in range(10):
      await pg.mouse.click(540,300);await pg.wait_for_timeout(300)
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
    await pg.click('[data-act=village]');await pg.wait_for_timeout(800)
    await pg.evaluate("window.__hg.departFromBoard('%s')"%Q); await pg.wait_for_timeout(2500)
    await pg.evaluate(H%"debugStage(330)"); await pg.wait_for_timeout(600)
    await pg.screenshot(path='/tmp/sh/mt_stage.png')
    shots=[]
    for k in KS:
      await pg.evaluate(H%"debugFill()"); await pg.evaluate(H%"debugStage(330)"); await pg.wait_for_timeout(150)
      await pg.evaluate(H%("debugAtk('%s')"%k)); row=[]
      for i in range(4):
        await pg.wait_for_timeout(GAP); f='/tmp/sh/_mt%d.png'%i; await pg.screenshot(path=f); row.append(Image.open(f).convert('RGB'))
      shots.append(row); await pg.wait_for_timeout(1800)
    W=Image.new('RGB',(4*550,len(shots)*320))
    for r,row in enumerate(shots):
      for c,im in enumerate(row): W.paste(im.resize((550,320)),(c*550,r*320))
    W.save('/tmp/sh/mt_%s.png'%Q); print('errors', errs[:5]); await b.close()
asyncio.run(main())
