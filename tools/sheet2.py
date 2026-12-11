import asyncio, sys
from playwright.async_api import async_playwright
# 使い方: sheet2.py 武器 技,技,... [列数]
JS="""async (a)=>{const W=await import('/js/weapons.js'); const items=[]; const look={ap:{s:'f',h:'pony',c:'#c84a3a'},w:a.w+'2',wl:0,g:'g3',b:'b3',k:'k3',f:'f3'};
 a.rows.forEach((k,r)=>{const d=W.ACTS[k]; const dur=d.dur>10?1.2:d.dur; for(let i=0;i<a.n;i++){const t=dur*i/(a.n-1); const act=Object.assign({},d,{k,t,dur:d.dur,lv:2,mv:0}); if(k==='ktU'){act.pose=1.0;} if(d.seq) act.moving=t<1.0; if(d.cut){}
  items.push({x:110+i*a.cw,y:190+r*a.rh,s:a.s||1.5,h:{face:-1,act,walk:t*3},look});}});
 window.draw({items}); const g=document.getElementById('c').getContext('2d'); g.fillStyle='#fff'; g.font='18px sans-serif'; a.rows.forEach((k,r)=>g.fillText(k,4,30+r*a.rh));}"""
async def main():
  w=sys.argv[1]; rows=sys.argv[2].split(','); n=int(sys.argv[3]) if len(sys.argv)>3 else 10
  cw=180; rh=230; W=cw*n+60; Hh=rh*len(rows)+40
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':W,'height':Hh})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/tools/sprite_view.html'); await pg.wait_for_function('() => !!window.draw'); await pg.wait_for_timeout(300)
    await pg.evaluate(f"(()=>{{const c=document.getElementById('c'); c.width={W}; c.height={Hh};}})()")
    for _ in range(3): await pg.evaluate(JS,{'w':w,'rows':rows,'n':n,'cw':cw,'rh':rh}); await pg.wait_for_timeout(400)
    await pg.locator('#c').screenshot(path=f'/tmp/sh/{w}_{rows[0]}.png')
    print(errs[:3]); await b.close()
asyncio.run(main())
