# まっさらなデータで最初から: 村→依頼→鍛冶屋→キャンプ→狩り→クリア→村。 /tmp/a/F_*.jpg
from lib import *
async def main():
  async with async_playwright() as p:
    for tag,kw in (('pc',{}),('sp',dict(w=844,h=390,touch=True))):
      b,pg,errs=await boot(p,**kw); n=0
      async def shot(nm):
        nonlocal n; n+=1; await pg.screenshot(path=f'/tmp/a/F_{tag}_{n:02d}_{nm}.jpg',type='jpeg',quality=80); print(tag,n,nm,await pg.evaluate(OVER))
      await shot('title'); await start(pg); await pg.wait_for_timeout(1200); await shot('village')
      T=lambda i:pg.evaluate("(i)=>import('/js/town.js').then(m=>m.town.onInteract(i))",i)
      for i in ('quest','smith','shop','gem','home'):
        await T(i); await pg.wait_for_timeout(900); await shot(i); await act(pg,'close')
      await pg.evaluate("window.__hg.departFromBoard('q_golem2')"); await pg.wait_for_timeout(3000); await shot('camp')
      await pg.evaluate("import('/js/hunt.js').then(h=>h.debugStage(260))"); await pg.wait_for_timeout(900); await shot('hunt')
      await pg.evaluate("import('/js/hunt.js').then(h=>{const L=h.debugLive();L.P.hp=22;L.P.st=40;L.P.pz=5;L.M.enr=20;L.M.t=99})"); await pg.wait_for_timeout(500); await shot('pinch')
      await pg.evaluate("import('/js/hunt.js').then(h=>{const L=h.debugLive();L.P.inv=0;L.P.act=null;L.hurt(999,0,L.P.x+40,L.P.y)})"); await pg.wait_for_timeout(900); await shot('down'); await pg.wait_for_timeout(2600); await shot('restart')
      await pg.evaluate("import('/js/hunt.js').then(h=>{h.debugStage(200);const L=h.debugLive();L.M.hp=5;L.hitPart({k:'body',x:L.M.x,y:L.M.y},50,1,'gs1',0,true)})"); await pg.wait_for_timeout(6500); await shot('clear'); await act(pg,'back'); await pg.evaluate("import('/js/save.js').then(S=>S.update(d=>{for(const k in d.items)if(/岩巨人|魔晶/.test(k))d.items[k]=9;for(const k of ['岩巨人の欠片','岩巨人の岩殻'])d.items[k]=9;d.stats.zenny=3000}))"); await pg.wait_for_timeout(1200); await shot('after')
      print('エラー',[e for e in errs if 'gstatic' not in e and 'ERR_' not in e and 'fonts' not in e][:4]); await b.close()
asyncio.run(main())
