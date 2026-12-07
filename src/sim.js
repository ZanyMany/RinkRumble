// ===== SIMULATION (no DOM, no graphics) =====
const HW=17,HL=31,CR=8.5,GL=25.5,GW=3.1,GD=2,PR=.8,KR=.4,TAU=Math.PI*2;
const HEROES=[
 {name:'Zip',role:'Speedster',spd:11.7,shot:31,hands:1.05,b:[5,2,4],d:'Fastest skater on the ice. Burn defenders wide and cut to the net.'},
 {name:'Moose',role:'Power shooter',spd:9.8,shot:40,hands:.8,b:[2,5,2],d:'Slow, but his slap shot is the hardest in the game.'},
 {name:'Volt',role:'Sniper',spd:10.3,shot:37,hands:.95,b:[3,4,3],d:'Quick release and a heavy shot. Deadly on one-timers.'},
 {name:'Flurry',role:'Playmaker',spd:10.7,shot:34,hands:1.15,b:[3,3,4],d:'Good at everything. Sets up teammates all night.'},
 {name:'Pip',role:'Dangler',spd:10.9,shot:31,hands:1.4,b:[4,2,5],d:'Best hands around. Dekes recharge fast.'},
 {name:'Fizz',role:'Two-way',spd:10.5,shot:35,hands:1,b:[3,3,3],d:'Balanced skater with a long reach on poke checks.',reach:.3}
];
const MAPS=[
 {name:'Arena',obs:[]},
 {name:'Bumpers',obs:[[-9.5,-8.5,1.1],[9.5,-8.5,1.1],[-9.5,8.5,1.1],[9.5,8.5,1.1]]},
 {name:'Pond',obs:[[-11,0,1.4],[11,0,1.4],[-11,-11,.9],[11,11,.9]]}
];
const BOTN=['Biscuit','Dangles','Snipes','Gordo','Twig','Chirp','Slush','Toews','Wheels'].filter(n=>n!=='Toews');
let M=null,onEv=()=>{};
const cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,rnd=(a=1,b=0)=>b+Math.random()*(a-b);
const norm=(x,z)=>{const l=hyp(x,z);return l>1e-4?[x/l,z/l,l]:[0,0,0]};
const atkDir=t=>t?1:-1; // z direction team attacks
function ev(...a){M.seq++;M.evs.push([M.seq,...a]);if(M.evs.length>10)M.evs.shift();onEv(a)}
function mkSeg(x1,z1,x2,z2,w){return{x1,z1,x2,z2,w}}
const NET=[],MOUTH=[];
for(const s of[-1,1]){NET.push(mkSeg(-GW,s*GL,-GW,s*(GL+GD),.18),mkSeg(GW,s*GL,GW,s*(GL+GD),.18),mkSeg(-GW,s*(GL+GD),GW,s*(GL+GD),.18));MOUTH.push(mkSeg(-GW,s*GL,GW,s*GL,.1))}
const PF=['sta','ch','dk','pk','slow','burst','g','as','tk','st'];
function newPlayer(i,r){const h=HEROES[r.c]||HEROES[0];return{i,c:r.c,h,team:r.team,name:r.name,peer:r.peer||null,bot:!!r.bot,me:!!r.me,x:0,z:0,vx:0,vz:0,fx:0,fz:atkDir(r.team),sta:2,ch:0,dk:0,pk:0,pkcd:0,slow:0,burst:0,rec:9,pcd:0,sw:0,in:{mx:0,mz:0,hold:0,ax:0,az:0},acts:[],th:0,ai:{x:0,z:0},g:0,as:0,tk:0,st:0,call:0}}
function newMatch(cfg,roster){
 M={cfg,id:Math.floor(rnd(1e9)),seq:0,evs:[],ps:roster.map((r,i)=>newPlayer(i,r)),gs:[],puck:{x:0,z:0,vx:0,vz:0,h:-1,hot:0,last:-1,prev:-1,pass:-1,idle:0},sc:[0,0],clock:cfg.time||0,ot:0,otT:0,ph:'count',pt:2,obs:(MAPS[cfg.map]||MAPS[0]).obs,win:-1,t:0};
 if(cfg.goalies)for(const t of[0,1])M.gs.push({team:t,x:0,z:-atkDir(t)*(GL-1),vx:0,slow:0,lag:[],hold:0,sv:0});
 faceoff();return M}
function faceoff(){
 const c=[0,0],n=[0,0];M.ps.forEach(p=>n[p.team]++);
 for(const p of M.ps){const k=c[p.team]++,m=n[p.team],d=-atkDir(p.team);
  p.x=k===0?0:(k===1?-1:1)*6*(m===2&&k===1?1:1);p.z=d*(k===0?3.2:7);
  Object.assign(p,{vx:0,vz:0,fx:0,fz:-d,sta:2,ch:0,dk:0,pk:0,pkcd:0,slow:0,burst:0,rec:9,acts:[],pcd:0})}
 resetPuck();M.ph='count';M.pt=M.cfg.free?.6:1.8;ev('face')}
function resetPuck(){Object.assign(M.puck,{x:0,z:0,vx:0,vz:0,h:-1,hot:0,last:-1,prev:-1,pass:-1,idle:0})}
function bounds(o,r,e){let hit=0,nx=0,nz=0;const ax=Math.abs(o.x),az=Math.abs(o.z),cx=HW-CR,cz=HL-CR;
 if(ax>cx&&az>cz){const sx=Math.sign(o.x),sz=Math.sign(o.z),[ux,uz,l]=norm(ax-cx,az-cz);if(l>CR-r){o.x=sx*(cx+ux*(CR-r));o.z=sz*(cz+uz*(CR-r));nx=-sx*ux;nz=-sz*uz;hit=1}}
 else{if(ax>HW-r){nx=-Math.sign(o.x);o.x=-nx*(HW-r);hit=1}else if(az>HL-r){nz=-Math.sign(o.z);o.z=-nz*(HL-r);hit=1}}
 if(hit){const vn=o.vx*nx+o.vz*nz;if(vn<0){o.vx-=(1+e)*vn*nx;o.vz-=(1+e)*vn*nz;return-vn}}return 0}
function pushOut(o,px,pz,r,e){const[nx,nz,l]=norm(o.x-px,o.z-pz);if(l>=r||l===0)return 0;o.x=px+nx*r;o.z=pz+nz*r;const vn=o.vx*nx+o.vz*nz;if(vn<0){o.vx-=(1+e)*vn*nx;o.vz-=(1+e)*vn*nz;return-vn}return .01}
function segHit(o,r,s,e){const dx=s.x2-s.x1,dz=s.z2-s.z1,t=cl(((o.x-s.x1)*dx+(o.z-s.z1)*dz)/(dx*dx+dz*dz),0,1);return pushOut(o,s.x1+dx*t,s.z1+dz*t,r+s.w,e)}
function loose(vx,vz){const k=M.puck;if(k.h>=0){M.ps[k.h].pcd=.5;M.ps[k.h].ch=0}k.h=-1;k.vx=vx;k.vz=vz;k.pass=-1;k.hot=0}
const enemies=p=>M.ps.filter(q=>q.team!==p.team),mates=p=>M.ps.filter(q=>q.team===p.team&&q!==p);
function near(p,list,r=99){let b=null,bd=r;for(const q of list){const d=hyp(q.x-p.x,q.z-p.z);if(d<bd){bd=d;b=q}}return b}
// kind: 0 wrist/slap, 1 perfect, 2 one-timer, 3 pass
function shoot(p,dx,dz,v,kind=0){const k=M.puck;v*=M.cfg.fast?1.2:1;p.fx=dx;p.fz=dz;p.sw=.3;p.pcd=.4;p.ch=0;k.h=-1;k.vx=dx*v+p.vx*.1;k.vz=dz*v+p.vz*.1;k.hot=kind===1||kind===2?1.2:0;k.sh=kind===3?0:.9;for(const g of M.gs)g.j=Math.floor(rnd(9));k.pass=kind===3?p.team:-1;
 if(k.hot)for(const g of M.gs)if(g.team!==p.team)g.slow=.22;ev('shot',p.i,kind)}
function goalAim(p,err=0){const s=atkDir(p.team),g=M.gs.find(g=>g.team!==p.team);let tx;
 if(g)tx=(g.x>p.x*.1?-1:1)*(GW-.6);else tx=cl(p.x*.3,-1.5,1.5);
 const[dx,dz]=norm(tx-p.x,s*(GL+.3)-p.z),a=Math.atan2(dx,dz)+rnd(err,-err);return[Math.sin(a),Math.cos(a)]}
function faceAim(p){const s=atkDir(p.team),dz=s*GL-M.puck.z;if(p.fz*s<.15||dz*s<1)return[p.fx,p.fz];const x=M.puck.x+p.fx/p.fz*dz;if(Math.abs(x)>GW+4)return[p.fx,p.fz];const n=norm(cl(x,-GW+.55,GW-.55)-M.puck.x,dz+s*.3);return[n[0],n[1]]}
function lane(p,q){let o=9;const d=hyp(q.x-p.x,q.z-p.z)||1;for(const e of enemies(p)){const t=cl(((e.x-p.x)*(q.x-p.x)+(e.z-p.z)*(q.z-p.z))/(d*d),0,1);o=Math.min(o,hyp(p.x+(q.x-p.x)*t-e.x,p.z+(q.z-p.z)*t-e.z))}return o}
function bestPass(p,dx,dz){let b=null,bs=-99;const s=atkDir(p.team),dir=dx!==undefined;for(const q of mates(p)){const[ux,uz,d]=norm(q.x-p.x,q.z-p.z);if(d<2||d>30)continue;
  const c=dir?ux*dx+uz*dz:1;if(dir&&c<.8)continue;const sc=dir?c*10:(q.z-p.z)*s*.35-d*.08+(q.call>0?8:0)-(lane(p,q)<2?4:0);if(sc>bs){bs=sc;b=q}}return b&&{q:b,s:bs}}
function doPass(p,q){const d=hyp(q.x-p.x,q.z-p.z),v=cl(17+d*.45,18,26),t=d/v,[dx,dz]=norm(q.x+q.vx*t*.85-M.puck.x,q.z+q.vz*t*.85-M.puck.z);shoot(p,dx,dz,v,3)}
function act(p,a){if(M.ph!=='play')return;const[dx,dz,len]=norm(+a.x||0,+a.z||0),aimed=len>.05,has=M.puck.h===p.i;
 if(a.t==='shot'&&has){const ch=p.ch,ot=p.rec<.45,perf=ch>=.84&&ch<=1.12,over=ch>1.4;let d=aimed?[dx,dz]:faceAim(p);
  if(over){const an=Math.atan2(d[0],d[1])+rnd(.14,-.14);d=[Math.sin(an),Math.cos(an)]}
  shoot(p,d[0],d[1],p.h.shot*(ot?1.12:perf?1.15:over?.7:.66+.34*Math.min(1,ch)),ot?2:perf?1:0)}
 if(a.t==='pass'){if(has){const b=aimed?bestPass(p,dx,dz):bestPass(p);if(b)doPass(p,b.q);else{const d=aimed?[dx,dz]:[p.fx,p.fz];shoot(p,d[0],d[1],20,3)}}else{p.call=2;ev('call',p.i)}}
 if(a.t==='deke'&&p.sta>=1){p.sta--;if(has){const m=hyp(p.in.mx,p.in.mz)>.2?norm(p.in.mx,p.in.mz):[p.fx,p.fz];p.dk=.34;p.ch=0;p.vx=m[0]*14.5;p.vz=m[1]*14.5}else p.burst=.9;ev('deke',p.i,has?1:0)}
 if(a.t==='poke'&&!has&&p.pkcd<=0){p.pk=.17;p.pkcd=.7;p.vx+=p.fx*3.5;p.vz+=p.fz*3.5;ev('poke',p.i)}}
function pokeStep(p,dt){const k=M.puck,h=k.h>=0?M.ps[k.h]:null;p.pk-=dt;
 if(h&&h.team!==p.team&&h.got>.45){const R=.95+(p.h.reach||0),d=Math.min(hyp(p.x+p.fx*1.75-k.x,p.z+p.fz*1.75-k.z),hyp(p.x+p.fx*.9-k.x,p.z+p.fz*.9-k.z));
  if(d<R){p.pk=0;if(h.dk>0){p.slow=.8;h.st+=.5;ev('deked',p.i)}else{const[nx,nz]=norm(p.fx+rnd(.5,-.5),p.fz+rnd(.5,-.5));loose(nx*8,nz*8);p.tk++;p.st+=.7;k.last=p.i;k.prev=-1;ev('steal',p.i)}return}}
 if(p.pk<=0)p.slow=Math.max(p.slow,.35)}
// ----- bots -----
function think(p,dt){
 const D=M.cfg.diff,k=M.puck,s=atkDir(p.team);p.th-=dt;const holder=k.h>=0?M.ps[k.h]:null,ai=p.ai;
 if(p.th<=0){p.th=[.34,.2,.11][D]*rnd(1.3,.7);
  const ms=mates(p),es=enemies(p),own=-s;let tx,tz;const gd=hyp(p.x,s*GL-p.z),ahead=(s*GL-p.z)*s;
  if(holder===p){const foe=near(p,es,5);ai.hold=(ai.hold||0)+p.th;ai.lane??=rnd(1,-1);
   if(ahead<1.5){tx=(p.x>=0?1:-1)*8;tz=s*(GL-(Math.abs(p.x)>5?7:-3))}
   else{tx=gd>13?ai.lane*9:cl(p.x*.6+ai.lane*2,-4,4);tz=s*(GL-3.5)}
   if(foe&&ahead>3){const[ex,,d]=norm(p.x-foe.x,p.z-foe.z);if(d<3.8&&(foe.z-p.z)*s>-.5){const side=(p.x>=foe.x?1:-1)*(Math.abs(p.x)>12?-1:1);tx=p.x+side*5;tz=p.z+s*3.5;
     if(d<2.9&&p.sta>=1&&Math.random()<[.12,.3,.5][D]){[p.in.mx,p.in.mz]=norm(side,s*.8);act(p,{t:'deke'})}}}
   const b=ms.length?bestPass(p):null;
   if(b&&lane(p,b.q)>1.6&&(b.q.call>0||(foe&&b.s>.2&&Math.random()<[.2,.4,.5][D])||(gd<13&&b.s>.1&&Math.abs(b.q.x-p.x)>5&&Math.random()<[.08,.18,.28][D])))return doPass(p,b.q);
   const wide=Math.abs(p.x)/Math.max(.1,ahead),inR=ahead>2&&wide<1.9&&gd<(M.gs.length?[10,12,13][D]:18);
   if(inR&&p.rec<.5&&Math.random()<[.2,.5,.8][D]){const a=goalAim(p,[.18,.1,.06][D]);shoot(p,a[0],a[1],p.h.shot*1.08,2)}
   else if((inR&&Math.random()<(gd<6?.7:.3))||(ai.hold>6&&ahead>2)){const a=goalAim(p,[.2,.12,.07][D]);const pf=Math.random()<[.02,.1,.2][D];shoot(p,a[0],a[1],p.h.shot*(pf?1.15:rnd(.95,.68)),pf?1:0);ai.lane=rnd(1,-1);ai.hold=0}
  }else{ai.hold=0;const eta=q=>hyp(q.x-k.x,q.z-k.z),team=[p,...ms].sort((a,b)=>eta(a)-eta(b)),rank=team.indexOf(p);
   if(holder&&holder.team===p.team){const side=holder.x>0?-1:1,r2=ms.filter(m=>m!==holder&&m.i<p.i).length;
     if(r2===0){tx=side*rnd(9,5);tz=cl(holder.z+s*rnd(9,4),-GL+6,GL-6)}else{tx=-side*2;tz=cl(holder.z-s*8,-GL*.6,GL*.6)}}
   else if(rank===0||(k.pass===p.team&&rank<2&&!holder)){const l=holder?.15:.3;tx=k.x+k.vx*l;tz=k.z+k.vz*l+(holder?own*1.2:0);
     const d=eta(p);if(d>7&&p.sta>=2&&Math.random()<.25)act(p,{t:'deke'});
     if(holder&&d<2.7&&p.pkcd<=0&&p.slow<=0){const[ux,uz]=norm(k.x-p.x,k.z-p.z);if(ux*p.fx+uz*p.fz>.75&&Math.random()<[.1,.2,.3][D])act(p,{t:'poke'})}}
   else{// off-puck defence: mark a man out wide, keep one skater high, never park at the net
     const depth=k.z*own; // >0 when the puck is in our half
     const free=es.filter(e=>e!==holder).sort((a,b)=>b.z*own-a.z*own);
     if(rank===1&&ms.length){const m=free[0];if(m&&m.z*own>2){tx=m.x*.85+k.x*.1;tz=m.z-s*-0+own*1.6}else{tx=k.x*.5;tz=own*cl(depth+7,-4,GL-10)}}
     else{tx=-Math.sign(k.x||1)*8;tz=own*cl(depth-11,-8,5)}
     const lim=GL-9;if(tz*own>lim)tz=own*lim;
     if(Math.abs(tx)<4&&tz*own>lim-5)tx=(k.x>=0?1:-1)*-5}}
  ai.x=cl(tx,-HW+1,HW-1);ai.z=cl(tz,-HL+1,HL-1)}
 let[mx,mz,l]=norm(ai.x-p.x,ai.z-p.z);
 for(const q of mates(p)){const[ax,az,d]=norm(p.x-q.x,p.z-q.z);if(d<2.5){mx+=ax*.4;mz+=az*.4}}
 const nz=Math.abs(p.z);if(Math.abs(p.x)<GW+1.3&&nz>GL-1.4&&nz<GL+GD+1.3&&Math.sign(p.z)*(ai.z-p.z)*(nz>GL+1?-1:1)>.5)mx+=(p.x>=0?1:-1)*1.6;
 for(const o of M.obs){const[ax,az,d]=norm(p.x-o[0],p.z-o[1]);if(d<o[2]+1.6&&mx*ax+mz*az<0){mx+=-az*.9;mz+=ax*.9}}
 const n=norm(mx,mz),sp=Math.min(1,l/1.2)*[.82,.92,.98][D];p.in.mx=n[0]*sp;p.in.mz=n[1]*sp}
function moveP(p,dt){const has=M.puck.h===p.i,I=p.in,mx=I.mx,mz=I.mz,ml=hyp(mx,mz);
 let sp=p.h.spd*(has?.94:1)*(p.burst>0?1.38:1)*(p.slow>0?.5:1)*(has&&I.hold?.78:1);
 if(p.dk<=0){const f=1-Math.exp(-(ml>.1?4.2:1.5)*dt);p.vx+=(mx*sp-p.vx)*f;p.vz+=(mz*sp-p.vz)*f}
 const aim=has&&I.hold&&hyp(I.ax,I.az)>.1;if((ml>.15||aim)&&p.sw<=0){const a=Math.atan2(p.fx,p.fz),b=aim?Math.atan2(I.ax,I.az):Math.atan2(mx,mz),d=((b-a+Math.PI*3)%TAU)-Math.PI,na=a+d*(1-Math.exp(-11*dt));p.fx=Math.sin(na);p.fz=Math.cos(na)}
 p.x+=p.vx*dt;p.z+=p.vz*dt;bounds(p,PR,.2);for(const s of NET)segHit(p,PR,s,.1);for(const s of MOUTH)segHit(p,PR,s,0);for(const o of M.obs)pushOut(p,o[0],o[1],o[2]+PR,.6);if(M.gs.length&&Math.abs(p.z)<GL)pushOut(p,0,-atkDir(p.team)*GL,4.4,0)}
function step(dt){
 M.t+=dt;const k=M.puck,C=M.cfg;
 if(M.ph==='count'){M.pt-=dt;if(M.pt<=0){M.ph='play';ev('go')}for(const p of M.ps)p.acts=[];return}
 if(M.ph==='end'){M.pt+=dt;return}
 if(M.ph==='goal'){M.pt-=dt;if(M.pt<=0){if(C.goals&&Math.max(...M.sc)>=C.goals||M.ot)return finish();if(C.free){resetPuck();M.ph='play'}else faceoff();return}}
 if(M.ph==='play'&&C.time){if(!M.ot){M.clock-=dt;if(M.clock<=0){M.clock=0;if(M.sc[0]!==M.sc[1])return finish();M.ot=1;ev('ot')}}else{M.otT+=dt;if(M.otT>45&&M.gs.length){M.gs=[];ev('nog')}}}
 for(const p of M.ps){
  for(const q of['slow','burst','dk','pkcd','pcd','sw','call'])if(p[q]>0)p[q]-=dt;
  p.rec+=dt;p.got=(p.got||0)+dt;p.sta=Math.min(2,p.sta+dt*p.h.hands*(C.stam||(C.free&&p.me)?1.6:.4));
  if(p.bot&&M.ph==='play')think(p,dt);else if(p.bot)p.in.mx=p.in.mz=0;
  while(p.acts.length)act(p,p.acts.shift());
  if(p.in.hold&&M.puck.h===p.i)p.ch+=dt/.85;else p.ch=0;
  moveP(p,dt);if(p.pk>0&&M.ph==='play')pokeStep(p,dt)}
 for(let i=0;i<M.ps.length;i++)for(let j=i+1;j<M.ps.length;j++){const a=M.ps[i],b=M.ps[j];const[nx,nz,d]=norm(b.x-a.x,b.z-a.z);if(d<PR*2&&d>0){const o=(PR*2-d)/2;a.x-=nx*o;a.z-=nz*o;b.x+=nx*o;b.z+=nz*o}}
 for(const g of M.gs)goalie(g,dt);
 puckStep(dt)}
function goalie(g,dt){const k=M.puck,D=M.cfg.diff,s=-atkDir(g.team);
 g.lag.push([k.x,k.z,k.vx,k.vz,k.h]);const n=[10,8,6][D]+(g.j||0);while(g.lag.length>n)g.lag.shift();const[px,pz,vx,vz,h]=g.lag[0];
 const dz=Math.max(1,(s*GL-pz)*s);let tx=pz*s>GL?Math.sign(px)*2.2:px*cl(1.9/(dz*.35+1),.12,.75);
 if(h<0&&vz*s>12&&pz*s<GL){const t=(s*(GL-1)-pz)/vz,cx=px+vx*t;if(Math.abs(cx)<GW+1)tx=cx}
 tx=cl(tx,-GW+.8,GW-.8);
 if(g.slow>0)g.slow-=dt;const sp=[5.8,7.2,8.4][D]*(g.slow>0?.4:1);g.vx=cl((tx-g.x)*9,-sp,sp);g.x+=g.vx*dt;g.z=s*(GL-1);
 if(g.sv>0)g.sv-=dt;
 if(k.h<0&&hyp(k.x-g.x,k.z-g.z)<2.4&&hyp(k.vx,k.vz)<7&&k.z*s<GL){g.hold+=dt;if(g.hold>.45){g.hold=0;const m=near({x:k.x,z:k.z-s*6},M.ps.filter(p=>p.team===g.team));const[dx,dz]=m?norm(m.x-k.x,m.z-k.z):[rnd(.7,-.7),-s];k.vx=dx*17;k.vz=(dz*s>-.15?-s*.4:dz)*17;k.pass=g.team;k.last=-1;ev('clear')}}else g.hold=0}
function puckStep(dt){const k=M.puck;
 if(M.ph==='goal'){k.vx*=.9;k.vz*=.9;if(k.h<0){k.x=cl(k.x+k.vx*dt,-GW+.5,GW-.5);const s=Math.sign(k.z);k.z=s*cl(Math.abs(k.z+k.vz*dt),GL+.5,GL+GD-.6)}return}
 if(k.hot>0)k.hot-=dt;if(k.sh>0)k.sh-=dt;
 if(k.h>=0){const p=M.ps[k.h];let hx=p.x+p.fx*1.2+p.fz*.25,hz=p.z+p.fz*1.2-p.fx*.25;
  const f=1-Math.exp(-30*dt);k.x+=(hx-k.x)*f;k.z+=(hz-k.z)*f;k.vx=p.vx;k.vz=p.vz;
  const s=Math.sign(p.z),pastLine=Math.abs(p.z)>GL-.3;
  if(Math.abs(k.x)<GW+.5&&Math.abs(k.z)>GL-.1&&Math.abs(k.z)<GL+GD+.5&&(pastLine||Math.abs(p.x)>GW)){k.x=p.x+p.fx*.1;k.z=p.z+p.fz*.1}
  const o={x:k.x,z:k.z,vx:0,vz:0};bounds(o,KR,0);k.x=o.x;k.z=o.z;
  for(const g of M.gs){const[dx,dz,d]=norm(k.x-g.x,k.z-g.z);if(d<1.6){loose(dx*11,dz*11);g.sv=.4;ev('save',g.team);break}}
 }else{
  const fr=Math.exp(-.42*dt);k.vx*=fr;k.vz*=fr;const N=4,h=dt/N;
  for(let i=0;i<N;i++){k.x+=k.vx*h;k.z+=k.vz*h;let b=bounds(k,KR,.68);if(b>0)k.sh=0;if(b>5)ev('wall',b|0);
   for(const s of NET){const v=segHit(k,KR,s,.45);if(v>6)ev('post')}
   for(const s of[[-GW,-GL],[GW,-GL],[-GW,GL],[GW,GL]]){const v=pushOut(k,s[0],s[1],KR+.22,.7);if(v>5)ev('post')}
   for(let j=0;j<M.obs.length;j++){const o=M.obs[j],v=pushOut(k,o[0],o[1],o[2]+KR,1);if(v>1){if(M.cfg.map===1){k.vx*=1.12;k.vz*=1.12}ev('bump',j)}}
   for(const g of M.gs){const[dx,dz,d]=norm(k.x-g.x,k.z-g.z);if(d<1.55&&d>0){{const sp=hyp(k.vx,k.vz);k.sh=0;k.x=g.x+dx*1.55;k.z=g.z+dz*1.55;const vn=k.vx*dx+k.vz*dz;if(vn<0){k.vx-=1.5*vn*dx;k.vz-=1.5*vn*dz;if(sp>10&&g.sv<=0){ev('save',g.team);g.sv=.4;k.vx+=rnd(3,-3)}}}}}
   const sz=Math.sign(k.z);if(Math.abs(k.x)<GW&&Math.abs(k.z)>GL+.4&&Math.abs(k.z)<GL+GD){return goal(sz<0?0:1)}}
  const sp=hyp(k.vx,k.vz);let best=null,bd=9;
  for(const p of M.ps){if(p.pcd>0)continue;const d=Math.min(hyp(p.x+p.fx*.9-k.x,p.z+p.fz*.9-k.z),hyp(p.x-k.x,p.z-k.z)+.1);if(d<1.25&&d<bd){bd=d;best=p}}
  if(best){const lt=k.last>=0?M.ps[k.last].team:-1,mate=lt===best.team;
      if((sp>22||k.sh>0&&sp>12)&&k.pass!==best.team){if(!mate&&hyp(k.x-best.x,k.z-best.z)<.85){const[dx,dz]=norm(k.x-best.x,k.z-best.z);const vn=k.vx*dx+k.vz*dz;if(vn<0){k.vx=(k.vx-1.5*vn*dx)*.5;k.vz=(k.vz-1.5*vn*dz)*.5;best.pcd=.15;best.st+=.3;ev('block',best.i)}}}
   else{if(k.last!==best.i)k.prev=mate?k.last:-1;k.last=best.i;k.h=best.i;if(mate&&k.pass===best.team)best.rec=0;k.pass=-1;k.hot=0;k.sh=0;best.got=0;ev('pick',best.i)}}
  if(sp<.6&&k.h<0){k.idle+=dt;if(k.idle>14){k.idle=0;if(!M.cfg.free)faceoff()}}else k.idle=0}
 if(k.h>=0){const sz=Math.sign(k.z);if(Math.abs(k.x)<GW&&Math.abs(k.z)>GL+.4&&Math.abs(k.z)<GL+GD)goal(sz<0?0:1)}}
function goal(t){const k=M.puck;M.sc[t]++;let sc=k.last>=0?M.ps[k.last]:null;k.h=-1;k.hot=0;let a=null;
 if(sc&&sc.team===t){sc.g++;sc.st+=5;const q=k.prev>=0?M.ps[k.prev]:null;if(q&&q.team===t&&q!==sc){q.as++;q.st+=3;a=q}}else sc=null;
 M.ph='goal';M.pt=M.cfg.free?1.3:2.8;ev('goal',t,sc?sc.i:-1,a?a.i:-1)}
function finish(){M.ph='end';M.pt=0;M.win=M.sc[0]>M.sc[1]?0:M.sc[1]>M.sc[0]?1:-1;ev('end',M.win)}
