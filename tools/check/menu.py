# 鍛冶屋・錬金・農場・チェスト・宝石・マルチのメニュー(2.24 で直した所)
from lib import *
async def main():
  async with async_playwright() as p:
    b,pg,errs=await boot(p); await start(pg); await pg.evaluate(FULL); await pg.wait_for_timeout(300); ng=0
    def ok(n,v,x=''):
      nonlocal ng; ng+=not v; print('○' if v else '×',n,x)
    T=lambda i:pg.evaluate("(i)=>import('/js/town.js').then(m=>m.town.onInteract(i))",i); D="import('/js/save.js').then(S=>%s)"
    # 体の防具に珍しい素材を使う
    await pg.evaluate(D%"S.update(d=>{d.stats.owned=d.stats.owned.filter(x=>x!=='b5'&&x!=='b6')})")
    await T('smith'); await pg.wait_for_timeout(300); await pg.click('[data-tab=b]'); await pg.wait_for_timeout(200)
    for i,m in (('b5','族長の金勲章'),('b6','影月の宝玉')):
      await pg.click(f'[data-try={i}]'); await pg.wait_for_timeout(300); t=await pg.evaluate("document.querySelector('.need').innerText.replace(/\\n+/g,' ')"); ok('必要な素材',m in t,t)
      tip=await pg.evaluate("(m)=>[...document.querySelectorAll('.need li')].find(l=>l.textContent.includes(m)).dataset.tip",m); ok('手に入る所','討伐報酬 6%' in tip,tip.replace('\n',' | '))
      if i=='b6': await pg.hover('.need li:last-child'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/a/N_smith.jpg',type='jpeg',quality=85)
      await pg.click('[data-craft]'); await pg.wait_for_timeout(300); n=await pg.evaluate("(a)=>import('/js/save.js').then(S=>{const d=S.state().data;return [d.stats.owned.includes(a[0]),d.items[a[1]]]})",[i,m]); ok('作れて1つ減る',n==[True,98],n)
    await act(pg,'close')
    # 錬金: 2つ作れるレシピ
    await T('craft'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/a/N_craft.jpg',type='jpeg',quality=85); q="S.state().data.items['アタックポーション']"; x=await pg.evaluate(D%q); await pg.click('[data-craftit="6"][data-n="1"]'); await pg.wait_for_timeout(300); y=await pg.evaluate(D%q); lg=await pg.evaluate("document.getElementById('log').innerText"); ok('錬金の数と言葉',y-x==2 and '2個 作った' in lg,[y-x,lg[:40]]); await act(pg,'close')
    # 農場: 植える→収穫
    await pg.evaluate(D%"S.update(d=>{d.items['薬草の種']=3;d.stats.farm=[]})"); await T('farmmgr'); await pg.wait_for_timeout(300); await pg.click('[data-plot="0"]'); await pg.wait_for_timeout(200); await pg.click('[data-plant="薬草の種"]'); await pg.wait_for_timeout(200)
    await pg.evaluate(D%"S.update(d=>{d.stats.farm[0].at-=3e6})"); await T('farmmgr'); await pg.wait_for_timeout(200); await pg.click('[data-harvest="0"]'); await pg.wait_for_timeout(200); f=await pg.evaluate(D%"[S.state().data.stats.farm[0],S.state().data.items['薬草']]"); ok('植えて収穫',f[0] is None and f[1]>99,f); await act(pg,'close')
    await T('chest'); await pg.wait_for_timeout(300); await pg.click('[data-ctab]:nth-child(2)'); await pg.wait_for_timeout(300); await pg.click('[data-cell][data-w=chest]'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/a/N_chest.jpg',type='jpeg',quality=85); print(await pg.evaluate(OVER)); await act(pg,'close')
    # 鑑定中に出発しても、狩りの画面をふさがない
    await pg.evaluate(D%"S.update(d=>{d.items['未鑑定の宝石']=9})"); await T('gem'); await pg.wait_for_timeout(300); await pg.click('[data-act=appraise]'); await pg.evaluate("window.__hg.departFromBoard('q_golem2')"); await pg.wait_for_timeout(2500); ok('鑑定中に出発',await pg.evaluate("document.getElementById('ov').hidden"))
    # 時間切れ・ランク上げ・リタイア
    H="import('/js/hunt.js').then(h=>{const L=h.debugLive();%s})"
    await pg.evaluate(H%"L.G.time=L.G.limit-.05"); await pg.wait_for_timeout(2500); ok('時間切れで失敗',await pg.evaluate("document.getElementById('ov').classList.contains('fail')"),await pg.evaluate("(document.querySelector('.qfs')||{}).textContent")); await act(pg,'back')
    await pg.evaluate(D%"S.update(d=>{d.stats.hr=2;d.stats.hn=5})"); await pg.evaluate("window.__hg.departFromBoard('q_orc')"); await pg.wait_for_timeout(2500); await pg.evaluate(H%"h.debugStage(200);L.M.hp=5;L.hitPart({k:'body',x:L.M.x,y:L.M.y},50,1,'gs1',0,true)"); await pg.wait_for_timeout(8000)
    r=await pg.evaluate("(document.querySelector('.rkup')||{}).textContent"); ok('緊急クエストでランクが上がる',await pg.evaluate(D%"S.state().data.stats.hr")==3,r); await act(pg,'back')
    await pg.evaluate("window.__hg.departFromBoard('q_golem2')"); await pg.wait_for_timeout(2500); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300); await pg.click('#ovc [data-act=settings]'); await pg.wait_for_timeout(300); await pg.click('#ovc [data-act=resume]'); await pg.wait_for_timeout(200); ok('設定から狩りに戻る',await pg.evaluate("document.getElementById('ov').hidden"))
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200); await pg.click('#ovc [data-act=retire]'); await pg.wait_for_timeout(500); await pg.click('#ovc [data-act=back]'); await pg.wait_for_timeout(800); ok('リタイアで村へ',await pg.evaluate("window.__hg.scene")=='village')
    print('エラー',[e for e in errs if 'gstatic' not in e and 'ERR_' not in e][:4],'だめ',ng); await b.close()
asyncio.run(main())
