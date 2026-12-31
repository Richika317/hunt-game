from lib import *
async def run(name,w,h,touch,dpr=1):
  async with async_playwright() as p:
    b,pg,errs=await boot(p,w,h,touch,dpr=dpr); out={}
    async def snap(n):
      out[n]=await pg.evaluate(OVER); await pg.screenshot(path=f'/tmp/a/{name}_{n}.jpg',type='jpeg',quality=70)
    await snap('title0')
    await start(pg); await snap('village'); await pg.evaluate(FULL); await pg.wait_for_timeout(300)
    IN="import('/js/town.js').then(m=>m.town.onInteract('%s'))"
    for s in ['smith','shop','quest','gem','craft','home','chest']:
      await pg.evaluate(IN%s); await pg.wait_for_timeout(600); await snap(s)
      if s=='smith':
        await pg.evaluate("document.querySelectorAll('[data-try]')[9]?.click()"); await pg.wait_for_timeout(700); await snap('smith_sel')
      if s=='quest':
        for i in (1,2):
          await pg.evaluate("(i)=>{const t=document.querySelectorAll('#ovc .tab'); t[i]&&t[i].click()}",i); await pg.wait_for_timeout(300); await snap('quest%d'%i)
      await act(pg,'close')
    await pg.evaluate("import('/js/save.js').then(S=>{S.state().data.stats.hr=8;S.state().data.stats.hn=5})")
    for a in ['equipp','layer','book','settings','ctrl','records','help']:
      await act(pg,a); await snap(a); 
      if a=='equipp':
        for t in ['gem','preset']:
          await pg.evaluate("(t)=>document.querySelector('[data-eqtab='+t+']').click()",t); await pg.wait_for_timeout(300); await snap('eq_'+t)
      await act(pg,'close')
    await pg.evaluate("window.__hg.departFromBoard('q_orc')"); await pg.wait_for_timeout(1500); await snap('camp')
    H="import('/js/hunt.js').then(h=>{%s})"
    await pg.evaluate(H%"h.debugStage(260);h.debugSet&&h.debugSet({hp:60,red:15,st:40})"); await pg.wait_for_timeout(500); await snap('hunt')
    for k,v in out.items(): print(name,k,*v,sep='\n   ') if v else None
    print(name,'errors',errs[:12]); await b.close()
async def main():
  await run('pc',1366,768,False)
  await run('sp',844,390,True,2)
asyncio.run(main())
