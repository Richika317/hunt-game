# 戦いの守り・回復・息切れなど、2.23 で直した所のテスト。 python3 fix.py [URL]
from lib import *
U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/?local'
PRE="""async()=>{const h=await import('/js/hunt.js');const L=h.debugLive(),{P,M,G}=L;const w=ms=>new Promise(r=>setTimeout(r,ms));
 const reset=()=>{P.sk={};P.zone='field';P.inv=0;P.act=null;P.buf=null;P.hp=P.maxHp;P.red=0;P.st=100;P.tired=0;P.pz=0;P.buffs={};P.stImm={};G.state='play';M.hp=M.max;M.enr=0;M.atk=null;M.mode='sleep';M.drz=9;M.t=99;M.x=1400;M.y=800;P.x=1100;P.y=800;P.a=0;P.wt='gs'};
 window.T={h,L,P,M,G,w,reset}}"""
T={
'瞬間移動: 使えない間はスタミナが減らない':"()=>{const {h,P,reset}=T;reset();P.wt='mg';P.blinkCD=.5;h.huntPress('roll');const r=P.st;P.blinkCD=0;return [r===100,r]}",
'ガードで体力0になったら倒れる':"()=>{const {L,P,G,reset}=T;reset();P.hp=2;P.act={k:'jg',t:.5,dur:99};L.hurt(300,0,P.x+80,P.y);const k=P.act&&P.act.k;G.carts=0;return [k==='dead',k]}",
'ガードでスタミナがマイナスにならない':"()=>{const {L,P,reset}=T;reset();P.st=5;P.act={k:'jg',t:.5,dur:99};L.hurt(10,0,P.x+80,P.y);return [P.st>=0,P.st]}",
'足元に落ちる攻撃もガードできる':"()=>{const {L,P,reset}=T;reset();P.act={k:'jg',t:.5,dur:99};L.hurt(40,0,P.x-5,P.y);return [P.act&&P.act.k==='jg',P.act&&P.act.k]}",
'後ろからの攻撃はガードできない':"()=>{const {L,P,reset}=T;reset();P.act={k:'jg',t:.5,dur:99};L.hurt(40,0,P.x-200,P.y);return [P.act&&P.act.k!=='jg',P.act&&P.act.k]}",
'息切れが途中で切れても、また走れる':"async()=>{const {P,w,reset}=T;reset();P.tired=1;P.act={k:'ears',t:0,dur:.1};await w(500);return [!P.tired,P.tired]}",
'満タンならポーションがへらない':"()=>{const {h,P,reset}=T;reset();P.pot=5;h.huntPress('drink');const r=P.pot;P.act=null;return [r===5,r]}",
'へっているときは飲める':"()=>{const {h,P,reset}=T;reset();P.pot=5;P.hp=50;h.huntPress('drink');const r=P.pot;P.act=null;return [r===4,r]}",
'毒の攻撃をジャスト回避したら毒にならない':"()=>{const {h,L,P,M,reset}=T;reset();P.wt='db';M.mode='idle';P.act={k:'roll',t:.03,dur:.4,a:0,sx:P.x,sy:P.y};L.checkStrike({kind:'venom',x:P.x,y:P.y,r:200});const a=P.pz;reset();M.mode='idle';L.checkStrike({kind:'venom',x:P.x,y:P.y,r:200});return [!a&&P.pz>0,'回避'+a+' 直撃'+P.pz]}",
'糸をガードしたら止まらない':"()=>{const {L,P,M,reset}=T;reset();M.mode='idle';P.act={k:'jg',t:.5,dur:99};L.checkStrike({kind:'web',x:P.x+90,y:P.y,r:200});return [P.act&&P.act.k==='jg',P.act&&P.act.k]}",
'右の溜めが自動で終わったら右ボタンが離れる':"async()=>{const {h,L,P,w,reset}=T;reset();P.wt='sp';h.huntButton('R',true);await w(600);const k=P.act&&P.act.k;P.st=0;await w(500);const a=P.act&&P.act.k;await w(700);h.huntButton('R',false);await w(150);const n=P.act&&P.act.k;return [k==='spC'&&n!=='spT',k+'→'+a+'→離す→'+n]}",
}
async def main():
  async with async_playwright() as p:
    b,pg,errs=await boot(p,url=U); await start(pg); await pg.evaluate(FULL); await pg.evaluate("window.__hg.departFromBoard('q_spider')"); await pg.wait_for_timeout(2500); await pg.evaluate(PRE); ng=0
    for n,j in T.items():
      try: r=await pg.evaluate(j)
      except Exception as e: r=[False,str(e)[:160]]
      ng+=not r[0]; print('○' if r[0] else '×',n,r[1])
    print('エラー',[e for e in errs if 'gstatic' not in e and 'unpkg' not in e and 'ERR_' not in e][:3],'だめ',ng); await b.close()
asyncio.run(main())
