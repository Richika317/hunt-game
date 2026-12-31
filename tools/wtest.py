import asyncio, sys, json
from playwright.async_api import async_playwright
H="import('/js/hunt.js').then(h=>{%s})"
SEQ={
 'gs':[('tapL',.9),('tapL',.9),('holdL',2.0),('holdL',1.62),('downR',.3),('downL',.9),('upR',.2),('tapR',.6)],
 'db':[('tapL',.3),('tapL',.3),('tapR',.6),('holdL',1.8),('holdR',.9)],
 'kt':[('tapL',.6),('tapL',.6),('tapL',.6),('tapL',.6),('tapR',.7),('holdR',.4),('tapR',.6),('tapL',.8),('holdL',2.5)],
 'ax':[('tapL',1.2),('holdL',3.2),('downR',.3),('downL',1.0),('upR',.2)],
 'mg':[('tapL',.5),('tapL',.5),('tapL',.6),('tapR',.5),('holdL',1.0),('holdR',1.4),('holdR',1.4)],
 'bw':[('tapL',.3),('tapL',.3),('tapL',.5),('tapR',.6),('holdL',1.5),('tapL',.4),('holdR',2.0)],
 'rp':[('tapL',.3),('tapR',.5),('holdR',.8),('holdL',2.0)],
 'sp':[('tapL',.4),('tapR',1.5),('holdL',1.0),('holdR',1.6),('tapL',.5),('spX',1.0)],
}
async def run(w):
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])', timeout=90000)
    for i in range(10):
      await pg.mouse.click(640,400);await pg.wait_for_timeout(300)
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
    await pg.click('[data-act=village]');await pg.wait_for_timeout(300)
    await pg.evaluate(f"import('/js/save.js').then(S=>S.update(d=>{{d.stats.equip.w='{w}2'; if(!d.stats.owned.includes('{w}2')) d.stats.owned.push('{w}2'); d.stats.lv['{w}2']=3;}}))")
    await pg.evaluate("import('/js/town.js').then(m=>m.town.onInteract('quest'))");await pg.wait_for_timeout(200)
    await pg.evaluate("window.__hg.departFromBoard('q_golem')");await pg.wait_for_timeout(1600)
    await pg.evaluate(H%"h.debugStage();h.debugFill();")
    async def B(id,d): await pg.evaluate(H%f"h.huntButton('{id}',{str(d).lower()})")
    for op,wait in SEQ[w]:
      if op not in ("downL","upR") and not op.endswith("+"): await pg.evaluate(H%"h.debugStage();h.debugSet({st:100})")
      if op=='tapL': await B('L',1); await asyncio.sleep(.05); await B('L',0)
      if op=='tapR': await B('R',1); await asyncio.sleep(.05); await B('R',0)
      if op=='downR': await B('R',1)
      if op=='upR': await B('R',0)
      if op=='downL': await B('L',1); await asyncio.sleep(.05); await B('L',0)
      if op=='holdL': await B('L',1); await asyncio.sleep(wait); await B('L',0)
      if op=='holdR': await B('R',1); await asyncio.sleep(wait); await B('R',0)
      if op=='spX': await B('R',1); await asyncio.sleep(1.7); await B('L',1); await asyncio.sleep(.05); await B('L',0); await asyncio.sleep(.1); await B('R',0) # 槍: 投げの溜め最大+左で相殺3連突き
      s1=await pg.evaluate("import('/js/hunt.js').then(h=>h.debugMe())")
      if not op.startswith('hold'): await asyncio.sleep(wait*.5)
      s2=await pg.evaluate("import('/js/hunt.js').then(h=>h.debugMe())")
      await asyncio.sleep(.4 if op.startswith('hold') else wait*.5)
      print(w,op,'| after:',s1['act'],'| mid:',s2['act'],s2['at'],'stock',s2['stock'],'mp',s2['mp'],'mhp',s2['mhp'],'so',s2['spOut'])
    log=await pg.evaluate("document.getElementById('log')?.innerText||''")
    print('LOG:',log.replace('\n',' / ')[-300:]); print('ERR',errs[:3]); await b.close()
async def main():
  for w in sys.argv[1:]: await run(w)
asyncio.run(main())
