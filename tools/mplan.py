# python3 tools/mplan.py クエストID '{"技":[秒,秒,…]}' → /tmp/sh/gt.png(技ごとに決めた秒数で撮る。長い技・必殺の確認用)
import asyncio, sys, json
from playwright.async_api import async_playwright
from PIL import Image
Q=sys.argv[1]; PLAN=json.loads(sys.argv[2])  # {"技": [秒,...]}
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
    rows=[]
    for k,ts in PLAN.items():
      await pg.evaluate(H%"debugFill()"); await pg.evaluate(H%"debugStage(%d)"%(ts[0] if ts[0]>50 else 330)); await pg.wait_for_timeout(150)
      ts=[x for x in ts if x<=50]
      await pg.evaluate(H%("debugAtk('%s')"%k)); row=[]; last=0
      for i,t in enumerate(ts):
        await pg.wait_for_timeout(int((t-last)*1000)); last=t; f='/tmp/sh/_g%d.png'%i; await pg.screenshot(path=f); row.append(Image.open(f).convert('RGB'))
      rows.append(row); await pg.wait_for_timeout(2500)
    n=max(len(r) for r in rows); W=Image.new('RGB',(n*440,len(rows)*256))
    for r,row in enumerate(rows):
      for c,im in enumerate(row): W.paste(im.resize((440,256)),(c*440,r*256))
    W.save('/tmp/sh/gt.png'); print('errors', errs[:8]); await b.close()
asyncio.run(main())
