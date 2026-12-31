import asyncio, sys, json
from playwright.async_api import async_playwright
async def boot(p, w=1366, h=768, touch=False, url='http://localhost:8765/?local', dpr=1):
    b=await p.chromium.launch(args=['--enable-precise-memory-info']); cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=dpr)
    pg=await cx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PE '+str(e)+' '+(e.stack or '')[:300]))
    pg.on('console',lambda m:errs.append('C '+m.text[:200]) if m.type=='error' else None)
    pg.on('response',lambda r:errs.append('H %d %s'%(r.status,r.url)) if r.status>=400 else None)
    await pg.goto(url); await pg.wait_for_selector('#press:not([hidden])',timeout=180000)
    return b,pg,errs
async def start(pg):
    for i in range(10):
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
      await pg.mouse.click(300,200); await pg.wait_for_timeout(300)
    await pg.evaluate("document.querySelector('#tmenu [data-act=village]').click()"); await pg.wait_for_timeout(900)
FULL="""Promise.all([import('/js/save.js'),import('/js/data.js'),import('/js/gems.js'),import('/js/monsters.js')]).then(([S,D,G,M])=>S.update(d=>{
 d.stats.owned=[...new Set([...d.stats.owned,...D.WEAPONS.map(w=>w.id),...D.ARMORS.map(a=>a.id)])]; for(const k of Object.keys(D.ITEMS)) d.items[k]=99; d.stats.zenny=1234567; d.stats.hr=8;
 for(const id of Object.keys(M.MONSTERS)) d.stats.book[id]={seen:1,hunts:3,fails:0,br:{},best:200};
 for(const s of G.SKILLS) d.stats.gems.push({u:'t'+s.id,s:s.id,r:1+(s.id.length%6),v:2}); d.stats.pouch={'ポーション':10,'ハイポーション':5,'テレポートクリスタル':1}; }))"""
async def act(pg,a):
    await pg.evaluate("(a)=>{const ov=document.getElementById('ov'); ov.hidden=false; const b=document.createElement('button'); b.dataset.act=a; ov.appendChild(b); b.click(); b.remove();}",a); await pg.wait_for_timeout(450)
# はみ出し: 画面の外・切れている文字
OVER="""()=>{const o=[],W=innerWidth,H=innerHeight; for(const e of document.querySelectorAll('#stage *')){ if(!e.offsetParent) continue; const r=e.getBoundingClientRect(); if(!r.width||!r.height) continue; const s=getComputedStyle(e); if(s.visibility=='hidden'||s.opacity=='0') continue;
 let clipped=false; for(let p=e.parentElement;p;p=p.parentElement){const ps=getComputedStyle(p); if(/(auto|scroll)/.test(ps.overflowY+ps.overflowX)){clipped=true;break;}}
 const n=(e.id?'#'+e.id:'')+'.'+(e.className&&e.className.baseVal===undefined?e.className:'')+' "'+(e.textContent||'').trim().slice(0,24)+'"';
 if(!clipped&&(r.right>W+2||r.bottom>H+2||r.left<-2||r.top<-2)) o.push('OUT '+n+' '+[r.left,r.top,r.right,r.bottom].map(Math.round));
 if(e.children.length==0&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&s.display!='inline') o.push('CUT '+n+' '+e.scrollWidth+'>'+e.clientWidth); }
 const c=document.querySelector('#ovc'); if(c&&c.offsetParent&&c.scrollHeight>c.clientHeight+2) o.push('SCROLL card '+c.scrollHeight+'>'+c.clientHeight); return o.slice(0,14)}"""
