import * as S from './save.js';
{
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d'),stage=$('stage');
const W=2400,H=1600,TAU=Math.PI*2,CAMP={x:210,y:280};
let vw=800,vh=450,dpr=1,zoom=1;const cam={x:0,y:0};
function resize(){const r=cv.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,2);vw=Math.max(1,r.width);vh=Math.max(1,r.height);cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);zoom=Math.max(.55,Math.min(1.15,Math.min(vw/980,vh/620)))}
const ro=new ResizeObserver(resize);ro.observe(cv);resize();
const cl=(v,a,b)=>v<a?a:v>b?b:v;
const ad=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
// ---- world ----
const rocks=[];let tries=0;
while(rocks.length<13&&tries++<5000){const r={x:160+rnd()*(W-320),y:160+rnd()*(H-320),r:34+rnd()*36};
 if(Math.hypot(r.x-CAMP.x,r.y-CAMP.y)<340||Math.hypot(r.x-1400,r.y-850)<260)continue;
 if(rocks.some(o=>Math.hypot(o.x-r.x,o.y-r.y)<o.r+r.r+130))continue;
 r.v=Array.from({length:9},()=>.82+rnd()*.3);rocks.push(r)}
const tufts=Array.from({length:700},()=>({x:rnd()*W,y:rnd()*H,s:4+rnd()*6}));
const patches=Array.from({length:12},()=>({x:rnd()*W,y:rnd()*H,rx:90+rnd()*200,ry:60+rnd()*120,a:rnd()*3}));
const trees=[];
for(let x=-20;x<=W+20;x+=55){trees.push({x:x+rnd()*20,y:-15+rnd()*40,r:42+rnd()*26},{x:x+rnd()*20,y:H+15-rnd()*40,r:42+rnd()*26})}
for(let y=40;y<=H-40;y+=55){trees.push({x:-15+rnd()*40,y:y+rnd()*20,r:42+rnd()*26},{x:W+15-rnd()*40,y:y+rnd()*20,r:42+rnd()*26})}
function pushOut(e,m){let hit=false;for(const o of rocks){const dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy),mm=o.r*.95+e.r;if(d<mm&&d>0){e.x=o.x+dx/d*mm;e.y=o.y+dy/d*mm;hit=true}}e.x=cl(e.x,m,W-m);e.y=cl(e.y,m,H-m);return hit}
// ---- state ----
let P,M,G;
function reset(st){
 P={x:CAMP.x,y:CAMP.y,r:15,a:0,hp:100,red:0,st:100,sh:100,pot:10,act:null,inv:0,buf:null,walk:0};
 M={x:1400,y:850,r:48,a:Math.PI,hp:3600,max:3600,mode:'idle',t:1,atk:null,head:0,tail:0,headB:0,tailC:0,fl:0,stun:0,enr:0,calm:0,limp:0,seen:0,legT:0,wa:Math.PI};
 G={state:st,time:0,limit:900,carts:0,fx:[],arcs:[],rings:[],nums:[],stones:[],drops:[],log:[],shake:0,flash:0,hitstop:0,endT:0,dodge:0,carved:0,warnSh:0};
 renderLog();
}
reset('title');
// ---- input ----
const K=new Set(),joy={x:0,y:0};let joyRun=false;
function inp(){let x=joy.x,y=joy.y;if(K.has('KeyA')||K.has('ArrowLeft'))x--;if(K.has('KeyD')||K.has('ArrowRight'))x++;if(K.has('KeyW')||K.has('ArrowUp'))y--;if(K.has('KeyS')||K.has('ArrowDown'))y++;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}return{x,y,l:Math.min(l,1)}}
const GK=['KeyJ','KeyK','Space','KeyE','KeyR','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
function down(c){if(K.has(c))return;K.add(c);
 if(c=='KeyP'||c=='Escape'){if(G.state=='play')pause();else if(G.state=='pause')resume();return}
 if(c=='Enter'&&G.state!='play'&&G.state!='pause'){start();return}
 if(G.state!='play')return;
 const m={KeyJ:'atk',KeyK:'charge',Space:'roll',KeyE:'drink',KeyR:'whet'}[c];if(m)press(m)}
function up(c){K.delete(c);if(c=='KeyK'&&P.act&&P.act.k=='charge')release()}
addEventListener('keydown',e=>{if(G.state=='play'&&GK.includes(e.code))e.preventDefault();if(e.repeat)return;down(e.code)});
addEventListener('keyup',e=>up(e.code));
addEventListener('blur',()=>{for(const c of [...K])up(c)});
// ---- actions ----
const SL={s1:{dur:.4,hit:.14,dmg:16,rng:74,arc:2.1,lg:55},s2:{dur:.4,hit:.14,dmg:18,rng:74,arc:2.1,lg:55},s3:{dur:.62,hit:.25,dmg:32,rng:84,arc:2.7,lg:85},chop:{dur:.7,hit:.27,dmg:[36,58,84,118],rng:92,arc:1.7,lg:45}};
function act(k,o){P.act=Object.assign({k,t:0,dur:1},SL[k]||{},o||{})}
function faceInput(){const v=inp();if(v.l>.2)P.a=Math.atan2(v.y,v.x)}
function press(k){const A=P.act,v=inp();
 if(G.state!='play'||P.hp<=0)return;
 const can=A&&(SL[A.k]&&A.t>A.hit+.03||A.k=='charge');
 if(k=='roll'){if(A&&!can){if(SL[A.k])P.buf='roll';return}if(P.st<15)return;P.st-=20;const a=v.l>.2?Math.atan2(v.y,v.x):P.a;P.a=a;act('roll',{dur:.48,a});P.buf=null;return}
 if(k=='atk'){if(!A){faceInput();act('s1')}else if(/^s[123]$/.test(A.k)&&A.t>A.hit*.5)P.buf=A.k=='s1'?'s2':A.k=='s2'?'s3':'s1';return}
 if(A)return;
 if(k=='charge'){faceInput();act('charge',{dur:99,lv:0})}
 else if(k=='drink'){if(P.pot<=0){say('回復薬がない!');return}P.pot--;act('drink',{dur:1.1})}
 else if(k=='whet')act('whet',{dur:1.8});
}
function release(){const A=P.act;if(!A||A.k!='charge')return;act('chop',{lv:A.lv})}
function say(t){G.log.unshift({t,at:G.time});if(G.log.length>4)G.log.pop();renderLog()}
function renderLog(){$('log').innerHTML=G?G.log.map(l=>'<div>'+l.t+'</div>').join(''):''}
function burst(x,y,n,c,s){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=s*(.3+Math.random()*.7);G.fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,l:.3+Math.random()*.35,c})}}
function parts(){const c=Math.cos(M.a),s=Math.sin(M.a),pt=(d,r,k)=>({x:M.x+c*d,y:M.y+s*d,r,k});
 const a=[pt(0,50,'body'),pt(68,30,'head')];if(M.tailC)a.push(pt(-82,22,'tail'));else a.push(pt(-82,24,'tail'),pt(-124,20,'tail'));return a}
function stagger(t){if(M.mode=='dead')return;M.mode='flinch';M.t=t;M.atk=null}
function matk(k){M.mode='atk';M.atk={k,t:0,done:0}}
function swing(rng,arc,dmg,lv,k){
 G.arcs.push({x:P.x,y:P.y,a:P.a,arc,rng,t:0,k,lv});
 if(M.mode=='dead')return;
 let best=null;
 for(const q of parts()){const dx=q.x-P.x,dy=q.y-P.y,d=Math.hypot(dx,dy);if(d>rng+q.r)continue;
  if(d>q.r&&Math.abs(ad(Math.atan2(dy,dx),P.a))>arc/2+Math.asin(Math.min(1,q.r/d)))continue;
  const pr={head:3,tail:2,body:1}[q.k];if(!best||pr>best.pr)best=Object.assign({pr},q)}
 if(!best)return;
 const sm=P.sh>70?1.2:P.sh>40?1.05:P.sh>15?.9:.6;
 const mul={head:1.45,tail:1.1,body:1}[best.k]*(M.mode=='stun'?1.15:1);
 const d=Math.round(dmg*sm*mul*(.92+Math.random()*.16));
 P.sh=Math.max(0,P.sh-1.5);M.hp-=d;
 G.nums.push({x:best.x+(Math.random()-.5)*24,y:best.y-12,v:d,t:0,w:best.k=='head'});
 G.hitstop=.045+lv*.03;G.shake=Math.max(G.shake,3+lv*3);
 burst(best.x,best.y,6+lv*3,best.k=='head'?'#ffb347':'#f4ead6',220);
 if(P.sh<=15&&!G.warnSh){G.warnSh=1;say('切れ味が落ちている — 砥石で研ごう')}
 if(!M.seen){M.seen=1;matk('roar')}
 if(best.k=='head'){M.head+=d;if(!M.headB&&M.head>=300){M.headB=1;say('頭部を破壊した!');stagger(1.6)}
  M.stun+=k=='chop'?lv*12:k=='s3'?6:2;if(M.stun>=100&&M.mode!='stun'){M.stun=0;M.mode='stun';M.t=5;M.atk=null;say('ゴルドラムがめまいを起こした!')}}
 if(best.k=='tail'){M.tail+=d;if(!M.tailC&&M.tail>=260){const tx=M.x-Math.cos(M.a)*135,ty=M.y-Math.sin(M.a)*135;M.tailC=1;G.drops.push({x:cl(tx,60,W-60),y:cl(ty,60,H-60)});say('尻尾を切断した!');burst(tx,ty,18,'#c8322a',200);stagger(1.2)}}
 M.fl+=d;if(M.fl>=280){M.fl=0;if(M.mode!='stun')stagger(1)}
 if(M.enr<=0){M.calm+=d;if(M.calm>=700&&M.mode!='stun'){M.calm=0;M.enr=28;matk('roar');say('ゴルドラムが怒り状態になった!')}}
 if(M.hp<=0){M.hp=0;M.mode='dead';M.atk=null;say('ゴルドラムを討伐した!');G.endT=3.2;G.shake=12;G.stones=[]}
 else if(!M.limp&&M.hp<M.max*.2){M.limp=1;say('ゴルドラムが足を引きずっている…')}
}
function hurt(d,kb,sx,sy){const A=P.act;
 if(P.inv>0||P.hp<=0||G.state!='play'||M.mode=='dead')return;
 if(A&&A.k=='roll'&&A.t>.03&&A.t<.33){if(!A.ev){A.ev=1;G.dodge++}return}
 d=Math.round(d*(M.enr>0?1.15:1));
 P.hp-=d;P.red=Math.min(P.red+d*.5,Math.max(0,100-P.hp));P.inv=.9;
 G.shake=Math.max(G.shake,9);G.flash=.3;P.buf=null;
 const a=Math.atan2(P.y-(sy??M.y),P.x-(sx??M.x));
 if(P.hp<=0){P.hp=0;P.red=0;G.carts++;P.act={k:'dead',t:0,dur:2.4};say('力尽きました ('+G.carts+'/3)');return}
 P.act={k:'down',t:0,dur:.7,vx:Math.cos(a)*kb,vy:Math.sin(a)*kb};
}
// ---- player update ----
function upP(dt){
 const v=inp(),A=P.act;
 if(P.inv>0)P.inv-=dt;
 if(P.red>0&&P.hp>0){const g=Math.min(P.red,3.5*dt);P.red-=g;P.hp=Math.min(100,P.hp+g)}
 if(!A){
  const run=(K.has('ShiftLeft')||K.has('ShiftRight')||joyRun)&&v.l>.1&&P.st>1;
  const sp=run?250:165;P.x+=v.x*sp*dt;P.y+=v.y*sp*dt;
  if(v.l>.1){P.a=Math.atan2(v.y,v.x);P.walk+=dt*v.l*(run?1.5:1)}
  P.st=run?P.st-20*dt:Math.min(100,P.st+30*dt);
 }else{
  A.t+=dt;const k=A.k;
  if(k!='roll')P.st=Math.min(100,P.st+14*dt);
  if(k=='roll'){const s=520*(1-A.t/A.dur);P.x+=Math.cos(A.a)*s*dt;P.y+=Math.sin(A.a)*s*dt}
  else if(SL[k]){
   if(A.t<A.hit){P.x+=Math.cos(P.a)*A.lg/A.hit*dt;P.y+=Math.sin(P.a)*A.lg/A.hit*dt}
   if(A.t>=A.hit&&!A.done){A.done=1;swing(A.rng,A.arc,k=='chop'?A.dmg[A.lv]:A.dmg,k=='chop'?A.lv:0,k)}
  }
  else if(k=='charge'){const lv=Math.min(3,Math.floor(A.t/.55));if(lv>A.lv){A.lv=lv;burst(P.x,P.y,8+lv*3,lv==3?'#ffd35a':'#fff',130)}
   if(v.l>.2)P.a+=cl(ad(Math.atan2(v.y,v.x),P.a),-3*dt,3*dt);
   if(A.t>2.4)release()}
  else if(k=='drink'){P.x+=v.x*55*dt;P.y+=v.y*55*dt;if(A.t>=A.dur){P.hp=Math.min(100,P.hp+45);P.red=Math.max(0,P.red-45);burst(P.x,P.y,14,'#7fe07a',90)}}
  else if(k=='whet'){if(A.t>=A.dur){P.sh=100;G.warnSh=0;say('切れ味が回復した');burst(P.x,P.y,10,'#fff',90)}}
  else if(k=='down'){const f=Math.pow(.02,dt);P.x+=A.vx*dt;P.y+=A.vy*dt;A.vx*=f;A.vy*=f}
  else if(k=='dead'&&A.t>=A.dur){
   if(G.carts>=3){finish('fail');return}
   Object.assign(P,{x:CAMP.x,y:CAMP.y,hp:100,red:0,st:100,inv:2,act:null,buf:null});say('ベースキャンプから再出発');
   if(M.mode!='dead'){M.mode='idle';M.atk=null;M.t=1.5}
  }
  if(P.act===A&&A.t>=A.dur){P.act=null;const b=P.buf;P.buf=null;if(b=='roll')press('roll');else if(b){faceInput();act(b)}}
  else if(P.act===A&&P.buf&&SL[k]&&A.t>A.dur*.72){const b=P.buf;P.buf=null;P.act=null;if(b=='roll')press('roll');else{faceInput();act(b)}}
 }
 pushOut(P,40);
}
// ---- monster update ----
function endA(){M.mode='idle';M.atk=null;M.t=(M.enr>0?.35:.8)+Math.random()*.7}
function choose(dist,toP){const r=Math.random(),fac=Math.abs(ad(toP,M.a))<.7;
 if(dist>420){if(r<.45)matk('rush');else if(r<.75)matk('stone');else{M.mode='move';M.t=1.8}}
 else if(dist<170){if(!fac&&r<.6||r<.3)matk('tail');else if(r<.75)matk('bite');else matk(r<.88?'stone':'rush')}
 else{if(r<.4){M.mode='move';M.t=1.1}else if(r<.65)matk('rush');else if(r<.85)matk('stone');else matk('bite')}}
function upM(dt){
 if(M.mode=='dead')return;
 if(M.enr>0)M.enr-=dt;
 const f=M.enr>0?1.3:1,sp=f*(M.limp?.8:1),w=M.enr>0?.72:1;
 const dx=P.x-M.x,dy=P.y-M.y,dist=Math.hypot(dx,dy),toP=Math.atan2(dy,dx);
 const turn=(t,r)=>{M.a+=cl(ad(t,M.a),-r*dt,r*dt)};
 const fwd=s=>{M.x+=Math.cos(M.a)*s*dt;M.y+=Math.sin(M.a)*s*dt;M.legT+=dt*s/40};
 const pGone=P.hp<=0;
 if(M.mode=='flinch'||M.mode=='stun'){M.t-=dt;if(M.t<=0){M.mode='idle';M.t=.3}}
 else if(M.mode=='idle'){
  if(!M.seen||pGone){M.t-=dt;if(M.t<=0){M.wa=Math.random()*TAU;M.t=2+Math.random()*2}turn(M.wa,1);fwd(45);if(!M.seen&&dist<460){M.seen=1;matk('roar')}}
  else{turn(toP,2*f);M.t-=dt;if(M.t<=0)choose(dist,toP)}}
 else if(M.mode=='move'){turn(toP,2.4*f);fwd(140*sp);M.t-=dt;if(dist<160||M.t<=0)choose(dist,toP)}
 else if(M.mode=='atk'){const A=M.atk;A.t+=dt;
  if(A.k=='roar'){if(A.t>.35&&!A.done){A.done=1;G.rings.push({x:M.x,y:M.y,t:0});G.shake=8;const pa=P.act;
    if(dist<430&&P.hp>0&&!(pa&&(pa.k=='roll'||pa.k=='down'))){P.act={k:'ears',t:0,dur:1.3};P.buf=null}}
   if(A.t>1.7)endA()}
  else if(A.k=='bite'){const T=.6*w;if(A.t<T)turn(toP,3*f);else{if(A.t<T+.2)fwd(260);if(!A.done){A.done=1;const hx=M.x+Math.cos(M.a)*72,hy=M.y+Math.sin(M.a)*72;
    if(Math.hypot(P.x-hx,P.y-hy)<64||dist<150&&Math.abs(ad(toP,M.a))<.55)hurt(24,260)}if(A.t>T+.55)endA()}}
  else if(A.k=='tail'){const T=.55*w,S=.55;if(A.t>=T&&A.t<T+S){M.a+=TAU/S*dt;if(!A.done&&dist<(M.tailC?135:175)){A.done=1;hurt(26,320)}}else if(A.t>T+S+.45)endA()}
  else if(A.k=='rush'){const T=.85*w;if(A.t<T){turn(toP,3.5*f);A.dir=M.a}
   else if(A.t<T+1.15){M.a=A.dir;fwd(620*sp);
    if(!A.done&&Math.hypot(P.x-M.x,P.y-M.y)<M.r+P.r+14){A.done=1;hurt(32,480)}
    if(rocks.some(o=>Math.hypot(o.x-M.x,o.y-M.y)<o.r+M.r*.8)){pushOut(M,70);G.shake=10;burst(M.x+Math.cos(M.a)*60,M.y+Math.sin(M.a)*60,18,'#b9a98f',260);say('ゴルドラムが岩に激突した!');stagger(1.8);return}
    if(M.x<80||M.x>W-80||M.y<80||M.y>H-80)A.t=Math.max(A.t,T+1.15)}
   else if(A.t<T+1.5)fwd(200*(T+1.5-A.t));else endA()}
  else if(A.k=='stone'){const T=.7*w;if(A.t<T)turn(toP,2.5);else if(!A.done){A.done=1;const n=M.enr>0?5:3;
    for(let i=0;i<n;i++){const r=i?80+Math.random()*150:0,a=Math.random()*TAU;G.stones.push({sx:M.x,sy:M.y,x:cl(P.x+Math.cos(a)*r,60,W-60),y:cl(P.y+Math.sin(a)*r,60,H-60),t:-i*.12,land:1.15})}G.shake=6;burst(M.x,M.y,14,'#a8977c',160)}
   if(A.t>T+.7)endA()}
 }
 pushOut(M,70);
}
// ---- loop ----
function step(dt){
 G.time+=dt;upP(dt);if(G.state!='play')return;upM(dt);
 for(const s of G.stones){s.t+=dt;if(s.t>=s.land&&!s.hit){s.hit=1;burst(s.x,s.y,14,'#a8977c',200);const d=Math.hypot(P.x-s.x,P.y-s.y);if(d<54)hurt(26,300,s.x,s.y);if(d<320)G.shake=Math.max(G.shake,5)}}
 G.stones=G.stones.filter(s=>s.t<s.land+.35);
 for(const d of G.drops)if(!d.got&&P.hp>0&&Math.hypot(P.x-d.x,P.y-d.y)<45){d.got=1;G.carved=1;say('剥ぎ取り: 岩鎧獣の尻尾を入手した');burst(d.x,d.y,12,'#ffd35a',90)}
 for(const p of G.fx){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.92;p.vy*=.92}G.fx=G.fx.filter(p=>p.t<p.l);
 for(const a of G.arcs)a.t+=dt;G.arcs=G.arcs.filter(a=>a.t<.2);
 for(const r of G.rings)r.t+=dt;G.rings=G.rings.filter(r=>r.t<.9);
 for(const n of G.nums)n.t+=dt;G.nums=G.nums.filter(n=>n.t<.9);
 G.shake=Math.max(0,G.shake-40*dt);G.flash=Math.max(0,G.flash-dt);
 if(G.log.length&&G.time-G.log[G.log.length-1].at>4){G.log.pop();renderLog()}
 if(G.endT>0){G.endT-=dt;if(G.endT<=0)finish('clear')}
 else if(G.time>=G.limit)finish('fail');
}
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 if(G.state=='play'){if(G.hitstop>0)G.hitstop-=dt;else step(dt)}
 draw();hud();requestAnimationFrame(frame)}
// ---- drawing ----
function ell(x,y,rx,ry){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill()}
function rockPath(o,s=1){ctx.beginPath();o.v.forEach((m,i)=>{const a=i/o.v.length*TAU,x=o.x+Math.cos(a)*o.r*m*s,y=o.y+Math.sin(a)*o.r*m*s;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath()}
const PL=[[-30,0,17],[-8,-19,14],[-8,19,14],[14,0,15],[-44,-22,10],[-44,22,10],[32,-21,11],[32,21,11]];
const CR=[[[-56,-4],[-34,-10],[-16,2],[4,-8],[26,1]],[[-26,22],[-6,10],[16,18]],[[-26,-25],[-4,-31],[20,-13]]];
function hex(x,y,s){ctx.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU+.3;ctx.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s*.85)}ctx.closePath();ctx.fill();ctx.stroke()}
function drawM(){
 const en=M.enr>0,A=M.atk,dead=M.mode=='dead',w=en?.72:1;
 ctx.save();ctx.translate(M.x+10,M.y+14);ctx.rotate(M.a);ctx.fillStyle='rgba(0,0,0,.28)';ell(-20,0,125,62);ctx.restore();
 ctx.save();ctx.translate(M.x,M.y);ctx.rotate(M.a);
 if(A&&A.k=='rush'&&A.t<.85*w){ctx.fillStyle='rgba(240,120,40,'+(.12+.08*Math.sin(G.time*30))+')';ctx.fillRect(40,-46,560,92)}
 if(A&&A.k=='stone'&&A.t<.7*w)ctx.scale(1.06,1.06);
 if(dead)ctx.globalAlpha=.85;
 const mv=M.mode=='move'||(A&&A.k=='rush'&&A.t>.85*w)||!M.seen;
 const st=mv?Math.sin(M.legT*.5)*11:0;
 ctx.fillStyle='#4a4239';ctx.strokeStyle='#2c2620';ctx.lineWidth=2;
 [[30,-48,1],[30,48,-1],[-30,-48,-1],[-30,48,1]].forEach(([x,y,s])=>{ctx.beginPath();ctx.ellipse(x+st*s,y,17,12,0,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='#d9cdb4';for(let i=-1;i<=1;i++)ell(x+st*s+14,y+i*6,3,2);ctx.fillStyle='#4a4239'});
 const segs=M.tailC?2:4;
 for(let i=segs-1;i>=0;i--){const x=-58-i*24,y=Math.sin(G.time*3+i)*i*2.5*(dead?0:1),r=24-i*3.5;ctx.fillStyle=i%2?'#6b6052':'#7a6e5e';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke()}
 if(!M.tailC){const x=-152,y=Math.sin(G.time*3+4)*10*(dead?0:1);ctx.fillStyle='#8f8371';ctx.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU,r=i%2?14:24;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}ctx.closePath();ctx.fill();ctx.stroke()}
 else{ctx.fillStyle='#b0352b';ell(-92,0,8,10)}
 const g=ctx.createRadialGradient(-10,-18,8,0,0,72);g.addColorStop(0,'#a3968a');g.addColorStop(1,'#544a40');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,66,48,0,0,TAU);ctx.fill();ctx.stroke();
 ctx.fillStyle='#a69a86';ctx.strokeStyle='#3c342b';for(const [x,y,s] of PL)hex(x,y,s);
 const glow=dead?0:en?.6+.3*Math.sin(G.time*8):.32;ctx.strokeStyle='rgba(255,'+(en?90:150)+',40,'+glow+')';ctx.lineWidth=3;ctx.lineCap='round';
 for(const l of CR){ctx.beginPath();l.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}
 let hx=68;if(A&&A.k=='bite')hx+=A.t<.6*w?-8:A.t<.6*w+.25?14:0;
 ctx.translate(hx,0);ctx.lineWidth=2;ctx.strokeStyle='#2c2620';
 ctx.fillStyle='#d9cdb4';ctx.lineWidth=5;ctx.lineCap='round';
 ctx.strokeStyle='#cfc2a6';ctx.beginPath();ctx.moveTo(4,-14);ctx.quadraticCurveTo(-14,-34,-38,-40);ctx.stroke();
 ctx.beginPath();ctx.moveTo(4,14);if(M.headB)ctx.lineTo(-6,24);else ctx.quadraticCurveTo(-14,34,-38,40);ctx.stroke();
 ctx.lineWidth=2;ctx.strokeStyle='#2c2620';ctx.fillStyle='#7d7262';ctx.beginPath();ctx.ellipse(0,0,36,27,0,0,TAU);ctx.fill();ctx.stroke();
 ctx.fillStyle='#958a78';ctx.beginPath();ctx.ellipse(-6,0,18,15,0,0,TAU);ctx.fill();
 if(M.headB){ctx.strokeStyle='#2c2620';ctx.beginPath();ctx.moveTo(-14,-6);ctx.lineTo(-2,2);ctx.lineTo(-8,10);ctx.stroke()}
 ctx.fillStyle=dead?'#333':en?'#ff4a2a':'#ffd35a';ell(16,-12,4,3.5);ell(16,12,4,3.5);
 if(M.mode=='stun'){ctx.fillStyle='#ffe066';for(let i=0;i<3;i++){const a=G.time*4+i*TAU/3;ell(Math.cos(a)*30,Math.sin(a)*30,5,5)}}
 ctx.restore();
}
function drawP(){const A=P.act,k=A&&A.k;
 ctx.save();ctx.translate(P.x,P.y);ctx.fillStyle='rgba(0,0,0,.3)';ell(3,6,17,11);ctx.rotate(P.a);
 if(k=='roll')ctx.scale(1.2,.75);
 if(k=='dead')ctx.globalAlpha=Math.max(.25,1-A.t/A.dur);
 if(P.inv>0&&k!='dead'&&k!='down'&&Math.floor(P.inv*16)%2)ctx.globalAlpha=.55;
 let ba=Math.PI*.82,bl=58,front=false;
 if(SL[k]){const p=cl((A.t-A.hit*.35)/(A.hit*.9),0,1);front=true;
  if(k=='s1')ba=-A.arc/2+A.arc*p;else if(k=='s2')ba=A.arc/2-A.arc*p;else if(k=='s3')ba=-A.arc/2+A.arc*p;else{ba=0;bl=58*(.35+.65*p)}}
 else if(k=='charge'){ba=Math.PI;bl=40}
 const sword=()=>{ctx.save();ctx.rotate(ba);ctx.fillStyle='#5a3a1e';ctx.fillRect(4,-3,12,6);ctx.fillStyle='#c9a24a';ctx.fillRect(15,-8,4,16);
  ctx.fillStyle='#dfe4e8';ctx.strokeStyle='#5b6670';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(19,-6);ctx.lineTo(19+bl,-5);ctx.lineTo(25+bl,0);ctx.lineTo(19+bl,5);ctx.lineTo(19,6);ctx.closePath();ctx.fill();ctx.stroke();
  if(k=='charge'&&A.lv>0){ctx.fillStyle=['','#fff8','#fffc','#ffd35a'][A.lv];ctx.fillRect(19,-6,bl+4,12)}ctx.restore()};
 if(!front)sword();
 ctx.fillStyle='#7a2320';ctx.beginPath();ctx.moveTo(-6,-12);ctx.lineTo(-24,-9);ctx.lineTo(-24,9);ctx.lineTo(-6,12);ctx.fill();
 const sw=(!A&&inp().l>.1)?Math.sin(P.walk*14)*4:0;ctx.fillStyle='#4b3a26';ell(2+sw,-8,6,4);ell(2-sw,8,6,4);
 ctx.fillStyle='#b8894a';ctx.strokeStyle='#3a2a16';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,12,14,0,0,TAU);ctx.fill();ctx.stroke();
 ctx.fillStyle='#8c9aa3';ell(-1,-12,6,5);ell(-1,12,6,5);
 ctx.fillStyle='#cdb88c';ctx.beginPath();ctx.arc(3,0,8,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='#e0892a';ctx.fillRect(-3,-1.5,10,3);
 if(k=='drink'){ctx.fillStyle='#6fd36a';ell(12,4,4,5)}
 if(k=='whet'){ctx.fillStyle='#9a9a9a';ell(14,0,5,3)}
 if(k=='ears'){ctx.fillStyle='#cdb88c';ell(2,-9,4,4);ell(2,9,4,4)}
 if(front)sword();
 if(k=='charge'&&A.lv>0){ctx.strokeStyle=['','#fff6','#fff','#ffb030'][A.lv];ctx.lineWidth=2+A.lv;ctx.beginPath();ctx.arc(0,0,24+Math.sin(G.time*20)*2,0,TAU);ctx.stroke()}
 ctx.restore();
}
function draw(){
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const tw=vw/zoom,th=vh/zoom;
 const tx=cl(P.x-tw/2,-80,W-tw+80),ty=cl(P.y-th/2,-80,H-th+80);
 cam.x+=(tx-cam.x)*.15;cam.y+=(ty-cam.y)*.15;
 ctx.fillStyle='#1f2b16';ctx.fillRect(0,0,vw,vh);
 ctx.save();const sk=G.shake;ctx.translate((Math.random()-.5)*sk,(Math.random()-.5)*sk);ctx.scale(zoom,zoom);ctx.translate(-cam.x,-cam.y);
 ctx.fillStyle='#6c8a3c';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='rgba(150,128,80,.35)';for(const p of patches){ctx.beginPath();ctx.ellipse(p.x,p.y,p.rx,p.ry,p.a,0,TAU);ctx.fill()}
 ctx.strokeStyle='#4f6c2a';ctx.lineWidth=2;ctx.beginPath();
 for(const t of tufts){if(t.x<cam.x-20||t.x>cam.x+tw+20||t.y<cam.y-20||t.y>cam.y+th+20)continue;ctx.moveTo(t.x-t.s,t.y);ctx.lineTo(t.x-t.s*.6,t.y-t.s);ctx.moveTo(t.x,t.y);ctx.lineTo(t.x,t.y-t.s*1.3);ctx.moveTo(t.x+t.s,t.y);ctx.lineTo(t.x+t.s*.6,t.y-t.s)}ctx.stroke();
 ctx.fillStyle='#c9a76a';ctx.strokeStyle='#6b5330';ctx.beginPath();ctx.moveTo(100,140);ctx.lineTo(170,140);ctx.lineTo(135,90);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#3a2a16';ctx.fillRect(130,120,10,20);
 const fl=.7+.3*Math.sin(G.time*13);ctx.fillStyle='rgba(255,150,40,'+(.25*fl)+')';ell(250,190,34,26);ctx.fillStyle='#ff9a2a';ell(250,188,8*fl,10*fl);ctx.fillStyle='#ffe066';ell(250,190,4,5);
 for(const s of G.stones){const p=cl(s.t/s.land,0,1);if(s.t<0)continue;
  ctx.fillStyle='rgba(200,40,20,'+(.12+.25*p)+')';ell(s.x,s.y,54,54);ctx.strokeStyle='rgba(255,90,40,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y,54*(1-p)+6,0,TAU);ctx.stroke();
  if(p<1){const x=s.sx+(s.x-s.sx)*p,y=s.sy+(s.y-s.sy)*p-Math.sin(p*Math.PI)*160,r=14+Math.sin(p*Math.PI)*12;ctx.fillStyle='rgba(0,0,0,.25)';ell(s.x,s.y,r*p,r*p*.7);ctx.fillStyle='#8a7d68';ctx.strokeStyle='#3c342b';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke()}}
 for(const d of G.drops){if(d.got)continue;const b=Math.sin(G.time*4)*3;ctx.fillStyle='#7a6e5e';ctx.strokeStyle='#2c2620';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(d.x,d.y+b,22,12,.4,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='rgba(255,220,90,'+(.5+.5*Math.sin(G.time*6))+')';ell(d.x+10,d.y-14+b,3,3)}
 for(const o of rocks){ctx.save();ctx.translate(10,12);ctx.fillStyle='rgba(0,0,0,.25)';rockPath(o);ctx.fill();ctx.restore();
  const g=ctx.createRadialGradient(o.x-o.r*.3,o.y-o.r*.4,4,o.x,o.y,o.r*1.1);g.addColorStop(0,'#b0a796');g.addColorStop(1,'#6a6255');ctx.fillStyle=g;ctx.strokeStyle='#3e382f';ctx.lineWidth=2;rockPath(o);ctx.fill();ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.12)';rockPath(o,.5);ctx.fill()}
 if(P.y<M.y){drawP();drawM()}else{drawM();drawP()}
 for(const a of G.arcs){const f=1-a.t/.2;ctx.strokeStyle=a.k=='chop'&&a.lv==3?'rgba(255,200,80,'+f+')':'rgba(255,255,255,'+(f*.85)+')';ctx.lineWidth=(a.k=='chop'?14:9)*f+1;ctx.beginPath();ctx.arc(a.x,a.y,a.rng*.85,a.a-a.arc/2,a.a+a.arc/2);ctx.stroke()}
 for(const r of G.rings){ctx.strokeStyle='rgba(255,240,210,'+(1-r.t/.9)*.7+')';ctx.lineWidth=6;ctx.beginPath();ctx.arc(r.x,r.y,60+r.t*520,0,TAU);ctx.stroke()}
 for(const p of G.fx){ctx.globalAlpha=1-p.t/p.l;ctx.fillStyle=p.c;ctx.fillRect(p.x-2,p.y-2,4,4)}ctx.globalAlpha=1;
 ctx.font='700 19px "Zen Kaku Gothic New",sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#1a120a';
 for(const n of G.nums){ctx.globalAlpha=1-Math.max(0,n.t-.5)/.4;ctx.fillStyle=n.w?'#ffb347':'#fff';const y=n.y-n.t*40;ctx.strokeText(n.v,n.x,y);ctx.fillText(n.v,n.x,y)}ctx.globalAlpha=1;
 for(const t of trees){if(t.x<cam.x-80||t.x>cam.x+tw+80||t.y<cam.y-80||t.y>cam.y+th+80)continue;ctx.fillStyle='#24361a';ell(t.x+6,t.y+8,t.r,t.r);ctx.fillStyle='#35501f';ell(t.x,t.y,t.r,t.r);ctx.fillStyle='#466828';ell(t.x-t.r*.25,t.y-t.r*.25,t.r*.55,t.r*.55)}
 ctx.restore();
 if(G.flash>0){ctx.fillStyle='rgba(200,30,20,'+G.flash*.5+')';ctx.fillRect(0,0,vw,vh)}
 const mw=vw<600?96:130,mh=mw*H/W,mx=vw-mw-12,my=vw<600?100:62,s=mw/W;
 ctx.fillStyle='rgba(20,18,12,.62)';ctx.fillRect(mx-3,my-3,mw+6,mh+6);ctx.fillStyle='#55722f';ctx.fillRect(mx,my,mw,mh);
 ctx.fillStyle='#9a9182';for(const o of rocks)ctx.fillRect(mx+o.x*s-2,my+o.y*s-2,4,4);
 ctx.fillStyle='#c9a76a';ctx.fillRect(mx+CAMP.x*s-3,my+CAMP.y*s-3,6,6);
 if(M.seen){ctx.fillStyle=M.enr>0?'#ff4a2a':'#ff9a2a';ctx.beginPath();ctx.arc(mx+M.x*s,my+M.y*s,4,0,TAU);ctx.fill()}
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(mx+P.x*s,my+P.y*s,3,0,TAU);ctx.fill();
}
const hpE=$('hp'),redE=$('red'),stE=$('st'),shE=$('sh'),tmE=$('tm'),ctE=$('ct'),potE=$('pot');
function fmt(t){t=Math.max(0,t);return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function hud(){hpE.style.width=P.hp+'%';redE.style.left=P.hp+'%';redE.style.width=P.red+'%';stE.style.width=Math.max(0,P.st)+'%';
 shE.style.width=P.sh+'%';shE.style.background=P.sh>70?'#f4f4f4':P.sh>40?'#5ad05a':P.sh>15?'#f0d040':'#e04030';
 tmE.textContent=fmt(G.limit-G.time);ctE.textContent='力尽き '+G.carts+'/3';potE.textContent='回復薬 ×'+P.pot}
// ---- screens ----
const ov=$('ov'),ovc=$('ovc');
function show(h){ovc.innerHTML=h;ov.hidden=false;const b=ovc.querySelector('button');if(b)b.focus()}
function start(){S.save();reset('play');ov.hidden=true;last=performance.now()} // 出発前に自動セーブ
function pause(){G.state='pause';show('<h2>一時停止</h2><p class="sub">残り '+fmt(G.limit-G.time)+'</p><button class="btn" data-resume>狩りに戻る</button>')}
function resume(){G.state='play';ov.hidden=true;last=performance.now()}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HELP='<details class="help"><summary>操作方法</summary><dl><dt>移動</dt><dd>WASD・矢印 (Shiftでダッシュ)</dd><dt>攻撃コンボ</dt><dd>J 連打</dd><dt>溜め斬り</dt><dd>K 長押し→離す</dd><dt>回避</dt><dd>Space</dd><dt>回復薬 / 砥石</dt><dd>E / R</dd><dt>一時停止</dt><dd>P・Esc</dd></dl></details>';
function renderTitle(){const s=S.state();
 if(!s.ready){show('<h2>岩鎧獣ゴルドラム討伐</h2><p class="note">セーブデータを読み込み中…</p>');return}
 const d=s.data;
 const acct=!s.cloud?'<p class="note">オフラインモード(この端末に保存)</p>':s.user?'<p class="who">'+esc(s.user.name)+' でログイン中 <button class="lnk" data-logout>ログアウト</button></p>':'<p class="who"><button class="btn g" data-login>Googleでログイン</button></p><p class="note">ログインすると素材と記録がクラウドに保存されます</p>';
 const it=Object.entries(d.items);
 const box=it.length?'<ul>'+it.map(([k,v])=>'<li'+(k=='紅蓮の宝玉'?' class="rare"':'')+'>'+esc(k)+' ×'+(v|0)+'</li>').join('')+'</ul>':'<p class="note">素材はまだありません</p>';
 show('<h2>岩鎧獣ゴルドラム討伐</h2><p class="sub">制限時間 15分 / 3回力尽きると失敗</p>'+acct+
  '<button class="btn" data-go>狩りに出る</button>'+
  '<h3>ハンター記録</h3><dl><dt>討伐数</dt><dd>'+d.stats.clears+'</dd><dt>失敗</dt><dd>'+d.stats.fails+'</dd><dt>最速タイム</dt><dd>'+(d.stats.best!=null?fmt(d.stats.best):'—')+'</dd></dl>'+
  '<h3>素材ボックス</h3>'+box+HELP)}
function finish(s){if(G.state!='play')return;G.state=s;K.clear();
 const stats='<dl><dt>経過時間</dt><dd>'+fmt(G.time)+'</dd><dt>頭部破壊</dt><dd>'+(M.headB?'成功':'—')+'</dd><dt>尻尾切断</dt><dd>'+(M.tailC?'成功':'—')+'</dd><dt>力尽き</dt><dd>'+G.carts+' / 3</dd><dt>回避成功</dt><dd>'+G.dodge+'回</dd></dl>';
 const btns='<p class="sv" id="sv">保存中…</p><div class="row"><button class="btn" data-go>'+(s=='clear'?'もう一度狩る':'再挑戦する')+'</button><button class="btn sub2" data-title>タイトルへ</button></div>';
 let rw=[];
 if(s=='clear'){rw=[['岩鎧獣の甲殻',2+Math.floor(Math.random()*3)],['岩鎧獣の鱗',2+Math.floor(Math.random()*2)],['岩鎧獣の骨髄',1]];
  if(M.headB)rw.push(['堅牢な頭殻',1]);if(G.carved)rw.push(['岩鎧獣の尻尾',1]);if(Math.random()<.1)rw.push(['紅蓮の宝玉',1]);
  show('<h2>クエストクリア!</h2><p class="sub">討伐タイム '+fmt(G.time)+'</p>'+stats+'<ul>'+rw.map(r=>'<li'+(r[0]=='紅蓮の宝玉'?' class="rare"':'')+'>'+r[0]+' ×'+r[1]+'</li>').join('')+'</ul>'+btns)}
 else show('<h2>クエスト失敗</h2><p class="sub">'+(G.carts>=3?'3回力尽きました':'時間切れです')+'</p>'+stats+btns);
 S.recordHunt({clear:s=='clear',time:G.time,items:rw}).then(()=>{const e=$('sv');if(e)e.textContent=S.state().status.text})} // 帰還後に自動セーブ
ov.addEventListener('click',e=>{const t=e.target;
 if(t.closest('[data-go]'))start();else if(t.closest('[data-resume]'))resume();
 else if(t.closest('[data-title]')){G.state='title';renderTitle()}
 else if(t.closest('[data-login]'))S.login().catch(err=>{console.error(err);say('ログインに失敗しました')});
 else if(t.closest('[data-logout]'))S.logout()});
const svE=$('svs');let svT=0;
S.onChange(()=>{if(G.state=='title')renderTitle();
 const st=S.state().status;if(!st.text)return;svE.textContent=st.text;svE.className='svs '+st.kind+' on';
 clearTimeout(svT);if(st.kind!='busy')svT=setTimeout(()=>svE.classList.remove('on'),3500)});
// 戦闘中(クエスト中・一時停止中)以外にページを閉じる・裏に回すと自動セーブ
const inQuest=()=>G.state=='play'||G.state=='pause';
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden'&&!inQuest())S.flush()});
addEventListener('pagehide',()=>{if(!inQuest())S.flush()});
renderTitle();S.init();
// ---- touch ----
if(matchMedia('(pointer:coarse)').matches)stage.classList.add('touch');
const jz=$('joy'),kn=$('knob');let jid=null,jo={x:0,y:0};
jz.addEventListener('pointerdown',e=>{e.preventDefault();jid=e.pointerId;jz.setPointerCapture(jid);const r=stage.getBoundingClientRect();jo={x:e.clientX,y:e.clientY};kn.style.left=(e.clientX-r.left)+'px';kn.style.top=(e.clientY-r.top)+'px';kn.style.display='block';kn.firstChild.style.transform=''});
jz.addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;let dx=e.clientX-jo.x,dy=e.clientY-jo.y;const l=Math.hypot(dx,dy);joyRun=l>80;const m=Math.min(l,50);if(l>0){dx=dx/l*m;dy=dy/l*m}joy.x=dx/50;joy.y=dy/50;kn.firstChild.style.transform='translate('+dx+'px,'+dy+'px)'});
const jEnd=e=>{if(e.pointerId!==jid)return;jid=null;joy.x=joy.y=0;joyRun=false;kn.style.display='none'};
jz.addEventListener('pointerup',jEnd);jz.addEventListener('pointercancel',jEnd);
for(const b of document.querySelectorAll('.pad .tb')){const c=b.dataset.c;
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(c)});
 const u=()=>up(c);b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('lostpointercapture',u)}
$('pzb').addEventListener('click',()=>{if(G.state=='play')pause();else if(G.state=='pause')resume()});
requestAnimationFrame(frame);
}
