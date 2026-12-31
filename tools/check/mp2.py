# 3人マルチ: ダウン→起こす・仲間が起こす・リーダーの途中抜け・全員ダウン。 python3 mp2.py [URL]
from lib import *
import re
PEER=re.search(r'PEER="""(.*?)"""',open('mp.py').read(),re.S).group(1)
U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/?local'
L="import('/js/hunt.js').then(h=>{const {P,M,G}=h.debugLive();%s})"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']); cx=await b.new_context(viewport={'width':800,'height':480}); errs=[]
    async def fk(r): await r.fulfill(body=PEER,content_type='text/javascript')
    await cx.route('https://unpkg.com/**',fk); await cx.add_init_script("window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),33)"); S=[]
    for i in range(3):
      pg=await cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)+(e.stack or '')[:300])); await pg.goto(U); await pg.wait_for_selector('#press:not([hidden])',timeout=180000); await start(pg); await pg.evaluate(FULL); S.append(pg)
    A,B,C=S; ok=lambda n,v,x='':print('○' if v else '×',n,x)
    # A=部屋主。注文するのは B(部屋主でないリーダー)
    await A.evaluate("window.__hg.hostRoom()"); await A.wait_for_timeout(1500); code=await A.evaluate("window.__hg.net.code")
    for g in (B,C): await g.evaluate("(c)=>window.__hg.joinRoom(c)",code); await g.wait_for_timeout(1200)
    Q="import('/js/town.js').then(m=>m.town.onInteract('hallquest'))"
    for g in S: await g.evaluate(Q); await g.wait_for_timeout(600)
    await B.wait_for_timeout(500); await B.evaluate("document.querySelector('[data-lorder=q_golem2]').click()"); await A.wait_for_timeout(700)
    for g in (A,C): await g.evaluate(Q); await g.wait_for_timeout(300); await g.evaluate("document.querySelector('[data-ljoin]').click()"); await g.wait_for_timeout(300); await g.evaluate("document.querySelector('[data-lready]').click()"); await g.wait_for_timeout(400)
    await B.evaluate("document.querySelector('[data-lgo]').click()"); await A.wait_for_timeout(3500)
    ok('3人とも狩りへ',[await g.evaluate("window.__hg.scene") for g in S]==['hunt']*3)
    for i,g in enumerate(S): await g.evaluate(L%f"h.debugStage({700+i*30});M.t=999;M.mode='idle';P.y=800+{i}*20")
    # モンスターは動かさない(リーダー)
    await B.evaluate(L%"window.iv=setInterval(()=>{const m=h.debugLive().M;if(m.mode!=='dead'&&!window.go){m.mode='idle';m.t=99;m.atk=null}},30)"); await A.wait_for_timeout(800)
    HP=lambda g:g.evaluate(L%"return [Math.round(P.hp),P.act&&P.act.k,G.state]")
    async def down(g): await g.evaluate(L%"const D=h.debugLive();P.inv=0;P.act=null;D.hurt(9999,0,P.x+50,P.y)"); await g.wait_for_timeout(700)
    async def res(g,name,who): # 近くに見えるまで待って起こし、起きるまで待つ(最大40秒)
      p0=await who.evaluate(L%"return [P.x,P.y]"); await g.evaluate(L%f"P.x={p0[0]}+30;P.y={p0[1]}+20"); await g.wait_for_timeout(400) # 岩に押されて届かなくならないよう、すぐそばに立つ
      k=None; h=await HP(who); d=await who.evaluate(L%"return [P.x,P.y]"); a=await g.evaluate(L%"return [P.x,P.y]"); dist=round(((d[0]-a[0])**2+(d[1]-a[1])**2)**.5)
      for i in range(80):
        if k!='revive': await g.evaluate(L%"h.huntPress('interact')")
        await g.wait_for_timeout(500); k=(await HP(g))[1]; h=await HP(who)
        if h[0]>0: break
      ok(name,h[0]>0,[i*.5,k,h,'はなれ',dist])
    await down(C); ok('Cがダウン',(await HP(C))[0]==0,await HP(C)); await res(A,'仲間AがCを起こす',C)
    await down(A); await res(B,'リーダーBがAを起こす',A)
    await down(B); await res(C,'仲間CがリーダーBを起こす',B)
    # リーダーが抜ける。残りの1人がダウンしていても、すぐ失敗にならない
    await down(A); await B.close(); await A.wait_for_timeout(300)
    await A.evaluate("(()=>{const n=window.__hg.net;for(const [id,c] of [...n.conns])if(n.players.get(id)&&id!==n.myId&&!window.done){window.done=1;c.emit('close')}})()"); await A.wait_for_timeout(2500)
    ok('リーダーが抜けても続く',(await HP(C))[2]=='play' and (await HP(A))[2]=='play',[await HP(A),await HP(C)])
    await C.wait_for_timeout(2000); hp=await A.evaluate(L%"return [M.x,M.y,M.max,Math.round(M.hp),M.mode]"); ok('引き継ぎ後のモンスター',hp[3]>0,hp)
    await A.wait_for_timeout(5000); await down(C); await C.wait_for_timeout(2500); ok('全員ダウンで失敗',(await HP(C))[2]=='over' and (await HP(A))[2]=='over',[await HP(A),await HP(C)])
    await C.wait_for_timeout(2500); await A.screenshot(path='/tmp/a/MPend.jpg',type='jpeg'); print('エラー',errs[:4]); await b.close()
asyncio.run(main())
