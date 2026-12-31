from lib import *
# BroadcastChannel でつなぐ偽の PeerJS(同じブラウザの2つのタブ)
PEER="""(()=>{const bc=new BroadcastChannel('p');class E{constructor(){this.h={}}on(k,f){(this.h[k]=this.h[k]||[]).push(f);return this}em(k,v){(this.h[k]||[]).forEach(f=>f(v))}}
class Conn extends E{constructor(me,to,id){super();this.me=me;this.peer=to;this.id=id;this.open=false}send(d){bc.postMessage({k:'d',to:this.peer,id:this.id,d,from:this.me})}close(){bc.postMessage({k:'x',to:this.peer,id:this.id})}}
window.Peer=class extends E{constructor(id){super();this.id=id||'r'+Math.random().toString(36).slice(2);this.c={};setTimeout(()=>this.em('open',this.id),30);bc.addEventListener('message',e=>{const m=e.data;if(m.to!==this.id)return;if(m.k==='c'){const c=new Conn(this.id,m.from,m.id);c.open=true;this.c[m.id]=c;this.em('connection',c);bc.postMessage({k:'o',to:m.from,id:m.id});setTimeout(()=>c.em('open'),5)}else{const c=this.c[m.id];if(!c)return;if(m.k==='o'){c.open=true;c.em('open')}else if(m.k==='d')c.em('data',m.d);else c.em('close')}})}
connect(to){const id=Math.random().toString(36);const c=new Conn(this.id,to,id);this.c[id]=c;setTimeout(()=>bc.postMessage({k:'c',to,id,from:this.id}),20);return c}destroy(){Object.values(this.c).forEach(c=>c.close())}reconnect(){}}})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); cx=await b.new_context(viewport={'width':1100,'height':640}); errs=[]
    async def fk(r): await r.fulfill(body=PEER,content_type='text/javascript')
    await cx.route('https://unpkg.com/**',fk); P=[]
    for i in range(2):
      pg=await cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)+(e.stack or '')[:300])); await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])',timeout=180000); await start(pg); await pg.evaluate(FULL); P.append(pg)
    A,B=P; await A.bring_to_front(); await A.evaluate("window.__hg.hostRoom()"); await A.wait_for_timeout(1500); code=await A.evaluate("window.__hg.net.code"); await B.bring_to_front(); await B.evaluate("(c)=>window.__hg.joinRoom(c)",code); await B.wait_for_timeout(1500); print('人数',await A.evaluate("window.__hg.net.players.size"))
    Q="import('/js/town.js').then(m=>m.town.onInteract('hallquest'))"
    await A.bring_to_front(); await A.evaluate(Q); await A.wait_for_timeout(600); await A.evaluate("document.querySelectorAll('[data-qtab]')[1].click()"); await A.wait_for_timeout(300); await A.screenshot(path='/tmp/a/MP1.jpg',type='jpeg'); 
    await A.evaluate("document.querySelector('[data-lorder=q_eagle_hr]').click()"); await A.wait_for_timeout(500); await B.bring_to_front(); await B.evaluate(Q); await B.wait_for_timeout(500); await B.evaluate("document.querySelector('[data-ljoin]').click()"); await B.wait_for_timeout(500); await B.screenshot(path='/tmp/a/MP2.jpg',type='jpeg'); await B.evaluate("document.querySelector('[data-lready]').click()"); await A.bring_to_front(); await A.wait_for_timeout(500); await A.evaluate("document.querySelector('[data-lgo]').click()"); await A.wait_for_timeout(2500)
    print('場面',await A.evaluate("window.__hg.scene"),await B.evaluate("window.__hg.scene"))
    await A.evaluate("import('/js/hunt.js').then(h=>h.debugStage(200))"); await A.wait_for_timeout(5000); await B.bring_to_front(); await B.evaluate("import('/js/hunt.js').then(h=>h.debugStage(300))"); await B.wait_for_timeout(1500); await B.screenshot(path='/tmp/a/MP3.jpg',type='jpeg')
    await B.evaluate("Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); print('マルチは自動停止しない',await B.evaluate("document.getElementById('ov').hidden"))
    t0=await B.evaluate("document.getElementById('time')?document.getElementById('time').textContent:''"); await B.keyboard.press('Escape'); await B.wait_for_timeout(400); await B.screenshot(path='/tmp/a/MP4.jpg',type='jpeg'); a=await B.evaluate("[document.getElementById('ov').hidden,!!document.querySelector('[data-act=settings]')]"); await B.click('#ovc [data-act=settings]'); await B.wait_for_timeout(1200); await B.click('#ovc [data-act=resume]'); await B.wait_for_timeout(300)
    print('マルチのメニュー',a,'→戻る',await B.evaluate("document.getElementById('ov').hidden"),await B.evaluate("window.__hg.scene"),'errors',errs[:4]); await b.close()
asyncio.run(main())
