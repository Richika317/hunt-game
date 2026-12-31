import asyncio, base64
from playwright.async_api import async_playwright
from PIL import Image; import io
H="import('/js/hunt.js').then(h=>{%s})"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])', timeout=90000)
    for i in range(10):
      await pg.mouse.click(640,400);await pg.wait_for_timeout(300)
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
    await pg.click('[data-act=village]');await pg.wait_for_timeout(300)
    await pg.evaluate("import('/js/save.js').then(S=>S.update(d=>{d.stats.equip.w='bw2'; if(!d.stats.owned.includes('bw2')) d.stats.owned.push('bw2');}))")
    await pg.evaluate("import('/js/town.js').then(m=>m.town.onInteract('quest'))");await pg.wait_for_timeout(200)
    await pg.evaluate("window.__hg.departFromBoard('q_golem')");await pg.wait_for_timeout(2500)
    await pg.evaluate(H%"h.debugStage(260);h.debugFill();h.debugSetGauge();h.huntButton('L',true);h.huntButton('R',true)"); await asyncio.sleep(.6); await pg.evaluate(H%"h.huntButton('L',false);h.huntButton('R',false)")
    ims=[]
    for i in range(10):
      u=await pg.evaluate("document.getElementById('cv').toDataURL('image/jpeg',.8)"); ims.append(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1])))); await asyncio.sleep(.2)
    W,Hh=ims[0].size; o=Image.new('RGB',(5*W//3,2*Hh//3))
    for i,im in enumerate(ims): o.paste(im.resize((W//3,Hh//3)),((i%5)*W//3,(i//5)*Hh//3))
    o.save('/tmp/sh/bwult.png'); print(errs[:3]); await b.close()
asyncio.run(main())
