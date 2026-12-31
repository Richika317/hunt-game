from lib import *
APP="export const initializeApp=()=>({});"
AUTH="""let cb;export const getAuth=()=>({});export const onAuthStateChanged=(a,f)=>{cb=f;setTimeout(()=>f({uid:'u1',displayName:'テスト'}),50)};export const signOut=async()=>{window.__fs.push('OUT');await cb(null)};export class GoogleAuthProvider{};export const signInWithPopup=async()=>{};export const signInWithRedirect=async()=>{};"""
FS="""window.__fs=[];window.__delay=3000;export const getFirestore=()=>({});export const doc=()=>({});export const serverTimestamp=()=>0;export const getDoc=async()=>({exists:()=>!!localStorage.cloud,data:()=>JSON.parse(localStorage.cloud)});export const setDoc=async(d,v)=>{const j=JSON.stringify(v);await new Promise(r=>setTimeout(r,window.__delay));if(window.__delay>1e6)return;localStorage.cloud=j;window.__fs.push(v.stats.rev)};"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); cx=await b.new_context(viewport={'width':1366,'height':768}); 
    async def fake(r):
      u=r.request.url; await r.fulfill(body=APP if 'app.js' in u else AUTH if 'auth' in u else FS,content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'})
    await cx.route('https://www.gstatic.com/**',fake); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    async def op():
      await pg.goto('http://localhost:8765/?local'); await pg.wait_for_selector('#press:not([hidden])',timeout=180000); await pg.wait_for_function("import('/js/save.js').then(S=>S.state().ready&&!!S.state().user)",timeout=20000); await start(pg)
    await op()
    st="import('/js/save.js').then(S=>{const d=S.state().data;return %s})"
    await pg.evaluate("import('/js/save.js').then(S=>S.update(d=>{d.stats.zenny=99999;d.items['岩巨人の欠片']=50;d.items['岩巨人の岩殻']=50;for(let i=0;i<450;i++)d.stats.gems.push({u:'z'+i,s:'atk',r:i>440?6:1,v:2});d.stats.owned.push('gs10');d.stats.equip.w='gs10';d.stats.sock.gs10=['z449','z448','z447','z446','z445']}))")
    await pg.evaluate("import('/js/town.js').then(m=>m.town.onInteract('smith'))"); await pg.wait_for_timeout(500)
    ids=await pg.evaluate("import('/js/save.js').then(S=>[...document.querySelectorAll('[data-try]')].map(b=>b.dataset.try).filter(i=>!S.state().data.stats.owned.includes(i)))"); print('作れる候補',ids)
    await pg.evaluate("(i)=>document.querySelector('[data-try='+i+']').click()",ids[0]); await pg.wait_for_timeout(300)
    z=await pg.evaluate(st%'d.stats.zenny')
    r=await pg.evaluate("(async()=>{const b=document.querySelector('[data-craft]');const t=performance.now();b.click();b.click();while(!document.querySelector('[data-tobox]')&&performance.now()-t<9000)await new Promise(r=>setTimeout(r,5));return Math.round(performance.now()-t)})()")
    print('作る2度押し: 画面が変わるまで',r,'ms 持っている数',await pg.evaluate(st%("d.stats.owned.filter(x=>x=='%s').length"%ids[0])),'お金',z,'→',await pg.evaluate(st%'d.stats.zenny'))
    await pg.evaluate("document.querySelector('[data-tobox]').click()"); await act(pg,'close'); await act(pg,'equipp'); await pg.evaluate("document.querySelector('[data-eqtab=preset]').click()"); await pg.wait_for_timeout(200); await pg.evaluate("document.querySelector('[data-pre=save]').click()"); await pg.wait_for_timeout(5500)
    print('クラウドへ送った回数',await pg.evaluate("window.__fs"))
    await op(); print('開き直し: 宝石',await pg.evaluate(st%'d.stats.gems.length'),'はめた宝石',await pg.evaluate(st%"d.stats.sock.gs10"),'プリセット',await pg.evaluate(st%"d.stats.presets[0].sk.gs10"))
    # すぐ閉じる → 次に開いたとき送り直し
    await pg.evaluate("import('/js/save.js').then(S=>{S.update(d=>{d.stats.zenny=777})})"); await pg.goto('about:blank'); await op(); await pg.wait_for_timeout(500); print('すぐ閉じたあと',await pg.evaluate(st%'d.stats.zenny'),'クラウド',await pg.evaluate("JSON.parse(localStorage.cloud).stats.zenny"))
    # 変更してすぐログアウト
    await pg.evaluate("import('/js/save.js').then(async S=>{S.update(d=>{d.stats.zenny=555});await S.logout()})"); print('ログアウト',await pg.evaluate("window.__fs"),await pg.evaluate("JSON.parse(localStorage.cloud).stats.zenny"))
    # 電波なし(返事が来ない)で狩りの結果
    await op(); await pg.evaluate("window.__delay=1e9"); print('電波なしの結果保存', await pg.evaluate("import('/js/save.js').then(async S=>{const t=Date.now();await S.recordHunt({clear:true,time:90,items:[],zenny:10,mon:'golem',broken:{}});return [Date.now()-t,S.state().status.text]})"))
    # 1コマのエラーで固まらないか・自動の一時停止
    await pg.evaluate("window.__hg.departFromBoard('q_golem')"); await pg.wait_for_timeout(800)
    await pg.evaluate("import('/js/hunt.js').then(h=>{const L=h.debugLive();const l=L.P.look;L.P.look=null;setTimeout(()=>{L.P.look=l},300)})"); await pg.wait_for_timeout(900); t1=await pg.evaluate("document.getElementById('tm').textContent"); await pg.wait_for_timeout(2200); print('エラーのあとも時間が進む',t1,await pg.evaluate("document.getElementById('tm').textContent"))
    await pg.evaluate("Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(300); print('自動の一時停止',await pg.evaluate("[!document.getElementById('ov').hidden,document.querySelector('#ovc h2').textContent]"))
    print('errors',errs[:5]); await b.close()
asyncio.run(main())
