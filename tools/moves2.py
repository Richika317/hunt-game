import asyncio, base64, os, time, json, sys
from playwright.async_api import async_playwright
H="import('/js/hunt.js').then(h=>{%s})"
NAME={'gs':'大剣','db':'短剣','kt':'刀','ax':'斧','mg':'魔法','bw':'弓','rp':'レイピア','sp':'槍'}
T0=.432
# 手順: (説明, [操作...], 待ち, 距離)
S={
 'gs':[('左クリック:大振り(1発ずつ)',['tapL','w.9','tapL'],1.0,150),('左長押し:溜め斬り(3段階・溜まった瞬間に離すと会心)',['holdL:1.68'],1.1,150),
       ('右クリック:ジャストガード',['bite','atk:jg'],.9,110),('右を押したまま左:相殺(カキン!→斬る)',['bite','downR0','atk:parry'],1.2,110),('右長押し:ガードを続ける',['holdR:1.0'],.3,150)],
 'db':[('左クリック:連続斬り',['tapL','w.12','tapL','w.12','tapL','w.12','tapL'],.6,150),('右クリック:踏み込み斬り',['tapR'],.7,220),('スペース:ジャスト回避→回避ストック+1',['bite','atk:roll'],.8,110),
       ('左長押し:十連乱舞(ストック2)',['holdL:.3'],1.6,200),('右長押し:瞬影斬り(ストック1)',['holdR:.3'],.9,380)],
 'kt':[('左クリック:二連・二連・切り抜け・切り返し',['tapL','w.7','tapL','w.7','tapL','w.4','tapL'],.8,160),('右クリック:踏み込み切り抜け',['tapR'],.8,260),
       ('右長押し:構え→右を合わせて受け流し→カウンター',['holdR:.3','bite','atk:counter'],1.0,110),('構え中に左:三連',['holdR:.3','w.3','tapL'],.9,150),('左長押し:納刀乱斬(カウンターストック×5回)',['holdL:.3'],2.4,220)],
 'ax':[('左クリック:重い一撃',['tapL'],1.2,150),('左長押し:溜め(歩ける・5段階で範囲が広がる)',['holdL:2.75'],2.1,240),('右クリック:ジャストガード',['bite','atk:jg'],.9,110),('右を押したまま左:相殺',['bite','downR0','atk:parry'],1.3,110)],
 'mg':[('左クリック:杖で3連撃(当たるとMP回復)',['tapL','w.3','tapL','w.3','tapL'],.8,150),('右クリック:火球',['tapR','w.45','tapR'],.8,330),('左長押し:氷のブレス',['holdL:1.4'],.4,230),
       ('右長押し:雷光(最大まで溜めて離す)',['holdR:1.35'],.9,330),('右の最大溜め中に左:ヒール(MP満タン)',['holdR+:1.3','tapL','upR'],1.2,330)],
 'bw':[('左クリック:射撃(連打で弱・中・強)',['tapL','w.25','tapL','w.25','tapL'],.7,330),('右クリック:飛び退き撃ち(ジャスト回避あり)',['bite','atk:bwB'],.9,110),('左長押し:チャージ→チャージ状態で連打',['holdL:1.45','w.3','tapL','w.25','tapL'],.9,330),
       ('右長押し:光の一閃(回避ストック全部)',['holdR:.3'],1.9,330)],
 'rp':[('左クリック:突き',['tapL','w.2','tapL','w.2','tapL'],.6,150),('右クリック:突進突き',['tapR'],.7,300),('右長押し:飛び退いて戻り突き(ジャスト回避あり)',['bite','atk:rpE'],1.0,110),
       ('左長押し:四方切り抜け(ストックの数だけ)',['holdL:.3'],2.0,200)],
 'sp':[('左クリック:突き',['tapL','w.25','tapL','w.25','tapL'],.7,160),('右クリック:槍投げ(戻ってくる)',['tapR'],1.3,330),('左長押し:連続突き',['holdL:1.3'],.4,160),
       ('右長押し:溜め投げ→当たると敵のもとへ',['holdR:1.6'],1.0,420)],
}
LEAD={'roll':.08,'jg':.12,'parry':.15,'counter':.12,'bwB':.12,'rpE':.32}
async def run(w):
  D=f'/tmp/mv2/{w}'; os.makedirs(D,exist_ok=True)
  for f in os.listdir(D): os.remove(D+'/'+f)
  async with async_playwright() as p:
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/?local');await pg.wait_for_timeout(1200)
    for i in range(10):
      await pg.mouse.click(640,400);await pg.wait_for_timeout(300)
      if await pg.evaluate("!document.getElementById('tmenu').hidden"): break
    await pg.click('[data-act=village]');await pg.wait_for_timeout(300)
    await pg.evaluate(f"import('/js/save.js').then(S=>S.update(d=>{{d.stats.equip.w='{w}2'; if(!d.stats.owned.includes('{w}2')) d.stats.owned.push('{w}2'); d.stats.lv['{w}2']=3; Object.assign(d.stats.equip,{{g:'g3',b:'b3',k:'k3',f:'f3'}}); for(const a of ['g3','b3','k3','f3']) if(!d.stats.owned.includes(a)) d.stats.owned.push(a); d.stats.ap={{s:'f',h:'pony',c:'#c84a3a'}};}}))")
    await pg.evaluate("import('/js/town.js').then(m=>m.town.onInteract('quest'))");await pg.wait_for_timeout(200)
    await pg.evaluate("window.__hg.departFromBoard('q_golem')");await pg.wait_for_timeout(1600)
    await asyncio.sleep(1.0); await pg.evaluate(H%"h.debugStage();h.debugFill();h.debugSet({stock:0})")
    t0=time.time(); ts=[]; labels=[]; stop=False
    async def cap():
      i=0
      while not stop:
        u=await pg.evaluate("document.getElementById('cv').toDataURL('image/jpeg',.85)")
        open(f'{D}/{i:04d}.jpg','wb').write(base64.b64decode(u.split(',')[1])); ts.append(time.time()-t0); i+=1
        await asyncio.sleep(0.01)
    task=asyncio.create_task(cap())
    async def B(id,d): await pg.evaluate(H%f"h.huntButton('{id}',{str(d).lower()})")
    async def waitAt(th): await pg.evaluate("th=>new Promise(r=>{const iv=setInterval(()=>import('/js/hunt.js').then(h=>{const s=h.debugMon(); if(!s.k||s.at>=th){clearInterval(iv); r();}}),3)})",th)
    stock={'db':2,'kt':0,'bw':0,'rp':0}.get(w,0)
    first=True
    for label,ops,wait,dist in S[w]:
      keep = w=='db' and 'ストック2' in label or w=='db' and 'ストック1' in label
      await pg.evaluate(H%f"h.debugStage({dist});h.debugSet({{st:100,mp:100,hp:999}});h.debugFill();")
      if w in ('bw','rp') and ('一閃' in label or '四方' in label): await pg.evaluate(H%"h.debugSet({stock:3})")
      if w=='db' and ('十連' in label or '瞬影' in label): await pg.evaluate(H%"h.debugSet({stock:3})")
      if w=='kt' and '納刀' in label: await pg.evaluate(H%"h.debugSet({stock:3})")
      if w=='kt' and '受け流し' in label: await pg.evaluate(H%"h.debugSet({stock:0})")
      if w in ('db','bw','rp') and ('ジャスト' in label): await pg.evaluate(H%"h.debugSet({stock:0})")
      await asyncio.sleep(.3)
      labels.append([time.time()-t0,label])
      for op in ops:
        if op=='tapL': await B('L',1); await asyncio.sleep(.05); await B('L',0)
        elif op=='tapR': await B('R',1); await asyncio.sleep(.05); await B('R',0)
        elif op=='upR': await B('R',0)
        elif op.startswith('w'): await asyncio.sleep(float(op[1:]))
        elif op.startswith('holdL'): await B('L',1); await asyncio.sleep(float(op.split(':')[1])); await B('L',0)
        elif op.startswith('holdR+'): await B('R',1); await asyncio.sleep(float(op.split(':')[1]))
        elif op.startswith('holdR'): await B('R',1); await asyncio.sleep(float(op.split(':')[1])); await B('R',0)
        elif op=='bite': pass
        elif op=='downR0': pass
        elif op.startswith('atk:'):
          k=op[4:]
          await pg.evaluate("""async ({k,th})=>{const h=await import('/js/hunt.js'); const B=(i,d)=>h.huntButton(i,d); const sl=ms=>new Promise(r=>setTimeout(r,ms));
            h.debugAtk('bite'); if(k==='parry'){await sl(40); B('R',true);}
            await new Promise(r=>{const iv=setInterval(()=>{const s=h.debugMon(); if(!s.k||s.at>=th){clearInterval(iv);r();}},2)});
            if(k==='roll') h.huntPress('roll');
            else if(k==='jg'){B('R',true); await sl(350); B('R',false);}
            else if(k==='parry'){B('L',true); await sl(40); B('L',false); await sl(300); B('R',false);}
            else if(k==='counter'||k==='bwB'){B('R',true); await sl(40); B('R',false);}
            else if(k==='rpE'){B('R',true); await sl(300); B('R',false);} }""",{'k':k,'th':T0-LEAD[k]})
      await asyncio.sleep(wait)
    # 奥義
    await pg.evaluate(H%"h.debugStage(200);h.debugFill();h.debugSetGauge();"); await asyncio.sleep(.3)
    labels.append([time.time()-t0,'左右同時長押し:奥義'])
    await B('L',1); await B('R',1); await asyncio.sleep(.6); await B('L',0); await B('R',0); await asyncio.sleep(3.0)
    stop=True; await task
    json.dump({'ts':ts,'labels':labels},open(f'{D}/meta.json','w'))
    log=await pg.evaluate("import('/js/hunt.js').then(h=>h.debugJ().join(','))")
    print(w,len(ts),round(ts[-1],1),errs[:2],'LOG',log[-400:]); await b.close()
async def main():
  for w in (sys.argv[1:] or list(S)): await run(w)
asyncio.run(main())
