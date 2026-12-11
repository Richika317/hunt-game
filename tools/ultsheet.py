import asyncio
from playwright.async_api import async_playwright
WS=['bw','ax']; N=14
JS="""()=>{const items=[]; const WS=%s;
 WS.forEach((w,r)=>{const look={ap:{s:'f',h:'pony',c:'#c84a3a'},w:w+'2',wl:0,g:'g3',b:'b3',k:'k3',f:'f3'}; for(let i=0;i<%d;i++){const t=.2+i*2.2/(%d-1); items.push({x:70+i*120,y:110+r*120,s:1.0,h:{face:-1,act:{k:'ult',t,dur:2.5,ult:1},walk:0},look});}});
 window.draw({items}); const g=document.getElementById('c').getContext('2d'); g.fillStyle='#fff'; g.font='14px sans-serif'; WS.forEach((w,r)=>g.fillText(w,2,20+r*120)); for(let i=0;i<%d;i++) g.fillText((.2+i*2.2/(%d-1)).toFixed(2),50+i*120,12);}"""%(str(WS),N,N,N,N)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1720,'height':980})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/tools/sprite_view.html'); await pg.wait_for_function('() => !!window.draw'); await pg.wait_for_timeout(300)
    await pg.evaluate("(()=>{const c=document.getElementById('c'); c.width=1720; c.height=980;})()")
    for _ in range(3): await pg.evaluate(JS); await pg.wait_for_timeout(400)
    await pg.locator('#c').screenshot(path='/tmp/sh/ult.png'); print(errs); await b.close()
asyncio.run(main())
