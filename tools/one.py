import asyncio, sys
from playwright.async_api import async_playwright
JS="""async (a)=>{const W=await import('/js/weapons.js'); const d=W.ACTS[a.k]; const act=Object.assign({},d,{k:a.k,t:a.t,dur:d.dur,lv:1});
 window.draw({items:[{x:400,y:330,s:4,h:{face:a.f,act,walk:0},look:{ap:{s:'f',h:'pony',c:'#c84a3a'},w:a.w,wl:0,g:'g3',b:'b3',k:'k3',f:'f3'}}]});}"""
async def main():
  w,k,t,f=sys.argv[1],sys.argv[2],float(sys.argv[3]),int(sys.argv[4]) if len(sys.argv)>4 else -1
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':800,'height':400})
    await pg.goto('http://localhost:8765/tools/sprite_view.html'); await pg.wait_for_function('() => !!window.draw'); await pg.wait_for_timeout(300)
    await pg.evaluate("(()=>{const c=document.getElementById('c'); c.width=800; c.height=400;})()")
    for _ in range(3): await pg.evaluate(JS,{'w':w,'k':k,'t':t,'f':f}); await pg.wait_for_timeout(300)
    await pg.locator('#c').screenshot(path='/tmp/sh/one.png'); await b.close()
asyncio.run(main())
