from lib import *
import base64
JS="""async([fn,id,ks,sc,cols,cw,ch])=>{const S=await import('/js/sprites.js'),C=await import('/js/core.js');window.requestAnimationFrame=()=>0;const c=document.createElement('canvas');c.width=cw*cols;c.height=ch*Math.ceil(ks.length/cols);const g=c.getContext('2d');g.fillStyle='#456';g.fillRect(0,0,c.width,c.height);const back=C.useCtx(g);C.setEdge('white');g.font='15px sans-serif';ks.forEach(([k,t],i)=>{g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';const x=cw/2+i%cols*cw,y=ch*.84+Math.floor(i/cols)*ch;g.fillText(k+' '+t,x-cw/2+8,y-ch*.84+18);g.save();g.beginPath();g.rect(x-cw/2,y-ch*.84,cw,ch);g.clip();g.setTransform(sc,0,0,sc,x,y);S['draw'+fn](0,0,{id,x:0,y:0,a:0,r:60,mode:k==='idle'?'idle':['stun','dead','flinch','sleep'].includes(k)?k:'atk',atk:k&&!['idle','stun','dead','flinch','sleep'].includes(k)?{k,t}:null,enr:0,face:-1,broken:{},moving:false,legT:0,hitT:0,deadT:t,hp:1,max:1},5000);g.restore()});back();return c.toDataURL('image/jpeg',.85)}"""
import re
SRC=open(__import__('os').path.join(__import__('os').path.dirname(__file__),'../../js/hunt.js')).read()
def keys(id):
    i=SRC.index("skDef('%s'"%id); j=SRC.find("skDef('",i+10); j=j if j>0 else i+30000
    return re.findall(r"^  ([a-z0-9]+): \{",SRC[i:j],re.M)
M={'Dragon':('dragon',.95),'Orc':('orc',1.05),'Wolf':('wolf',1.0),'Knight':('knight',1.05),'Skel':('skel',.95),'Spider':('spider',.85),'Worm':('worm',.8),'Dknight':('dknight',1.05),'Bear':('bear',.75),'Eagle':('eagle',.85),'Iceq':('iceq',.85),'Tbeast':('tbeast',.85)}
async def main(names):
  async with async_playwright() as p:
    b,pg,e=await boot(p,900,600)
    for n in names:
      id,sc=M[n]; ks=keys(id); L=[['idle',0],['flinch',0]]+[[k,t] for k in ks[::max(1,len(ks)//7)][:7] for t in (.6,.9)]
      open(f'/tmp/a/M_{n}.jpg','wb').write(base64.b64decode((await pg.evaluate(JS,[n,id,L[:16],sc,4,480,400])).split(',')[1]))
    print(e[4:]); await b.close()
if __name__=='__main__': asyncio.run(main(sys.argv[1:] or list(M)))
