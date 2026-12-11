import asyncio
from playwright.async_api import async_playwright
JS="""()=>{const items=[]; const look={ap:{s:'f',h:'pony',c:'#c84a3a'},w:'kt2',wl:0,g:'g3',b:'b3',k:'k3',f:'f3'};
 for(let r=0;r<2;r++) for(let i=0;i<12;i++){ const walk=i/12*(2*Math.PI)/(r?8:7.2); items.push({x:80+i*130,y:170+r*200,s:1.6,h:{face:-1,act:null,moving:true,run:!r,walk},look}); }
 window.draw({items}); const g=document.getElementById('c').getContext('2d'); g.strokeStyle='#fff'; for(const y of [170,370]){g.beginPath();g.moveTo(0,y);g.lineTo(1600,y);g.stroke();}}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1600,'height':420})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/tools/sprite_view.html'); await pg.wait_for_function('() => !!window.draw'); await pg.wait_for_timeout(300)
    await pg.evaluate("(()=>{const c=document.getElementById('c'); c.height=420;})()")
    for _ in range(3): await pg.evaluate(JS); await pg.wait_for_timeout(400)
    await pg.locator('#c').screenshot(path='/tmp/sh/run.png'); print(errs); await b.close()
asyncio.run(main())
