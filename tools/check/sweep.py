from lib import *
import time
SIM="""async(q)=>{const h=await import('/js/hunt.js'),D=await import('/js/data.js');const errs={},seen={};window.__hg.departFromBoard(q);await new Promise(r=>setTimeout(r,60));
 h.debugStage(200);const t0=performance.now();let ds=0,ss=0,dn=0,n=0,maxd=0,bad=0;
 for(let i=0;i<5400;i++){ if(i%600==0){h.debugFill();h.debugStage(180+(i/600%3)*230);} if(i%60==0){h.debugFill();const L=h.debugLive();if(L.P.act&&L.P.act.k==='dead')L.P.act=null;L.M.stun=0;} if(!h.debugK())h.debugAI();
  const a=performance.now();try{h.stepHunt(1/60)}catch(e){errs[e.message+' '+(e.stack||'').split('\\n')[1]]=h.debugK()} const b=performance.now();ss+=b-a;n++;
  const k=h.debugK(); if(k)seen[k]=1; if(i%14==0){try{h.drawHunt();h.huntHud()}catch(e){errs['D '+e.message+' '+(e.stack||'').split('\\n')[1]]=k} const d=performance.now()-b;ds+=d;dn++;maxd=Math.max(maxd,d);}
  const L=h.debugLive(); if(!isFinite(L.M.x+L.M.y+L.P.x+L.P.y+L.P.hp+L.M.hp))bad++; if(L.G.state!=='play'){errs['state '+L.G.state]=k;break;}
  if(i%600==0)await new Promise(r=>setTimeout(r,0)); }
 return {q,atk:Object.keys(seen),errs,bad,step:+(ss/n).toFixed(3),draw:+(ds/dn).toFixed(2),max:+maxd.toFixed(1),sec:Math.round((performance.now()-t0)/1000)}}"""
async def main():
  async with async_playwright() as p:
    b,pg,errs=await boot(p,1366,768); await start(pg); await pg.evaluate(FULL)
    qs=await pg.evaluate("import('/js/data.js').then(D=>D.QUESTS.filter(q=>q.monster).map(q=>q.id))")
    qs=[q for i,q in enumerate(qs) if i%2==int(sys.argv[1])]
    for q in qs:
      try: r=await asyncio.wait_for(pg.evaluate(SIM,q),240)
      except Exception as e: r=str(e)[:300]
      print(json.dumps(r,ensure_ascii=False) if isinstance(r,str) or r['errs'] or r['bad'] else (r['q'],len(r['atk']),r['step'],r['draw'],r['max'],r['sec']),flush=True)
    print(errs[4:12]); await b.close()
asyncio.run(main())
