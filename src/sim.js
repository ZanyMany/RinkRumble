// ===== SIMULATION: rules, physics and game modes. No DOM, no graphics. =====
const HW=17,HL=31,CR=8.5,GL=25.5,GW=3.1,GD=2,GH=1.9,PR=.8,KR=.4,TAU=Math.PI*2;
// spd: top speed. shot: power and accuracy. hands: puck control, deke recharge, clean catches. m: weight in contact.
const HEROES=[
 {name:'Zip',role:'Speedster',spd:11.05,shot:32,hands:1.05,m:.9,b:[5,2,3],d:'Fastest skater on the ice. Burn defenders wide and cut to the net.'},
 {name:'Moose',role:'Power shooter',spd:10.6,shot:39,hands:.95,m:1.35,b:[2,5,2],d:'Slow and hard to knock off line, with the biggest slap shot in the game.'},
 {name:'Volt',role:'Sniper',spd:10.7,shot:37,hands:.95,m:1,b:[3,4,2],d:'Heavy, accurate shot. Deadly on one-timers.'},
 {name:'Flurry',role:'Playmaker',spd:10.8,shot:33,hands:1.2,m:1,b:[3,3,4],d:'Crisp passes and soft hands. Sets up teammates all night.'},
 {name:'Pip',role:'Dangler',spd:10.75,shot:31,hands:1.3,m:.9,b:[4,2,5],d:'Best hands around. Dekes recharge fastest.'},
 {name:'Fizz',role:'Two-way',spd:10.85,shot:35,hands:1,m:1.05,b:[3,3,3],d:'Balanced, with a longer reach on poke checks.',reach:.22}
];
const MAPS=[
 {name:'Arena',obs:[]},
 {name:'Bumpers',obs:[[-9.5,-8.5,1.1],[9.5,-8.5,1.1],[-9.5,8.5,1.1],[9.5,8.5,1.1]]},
 {name:'Pond',obs:[[-11,0,1.4],[11,0,1.4],[-11,-11,.9],[11,11,.9]]}
];
const DIFFS=['Rookie','Amateur','Pro','Elite'];
const BOTN=['Biscuit','Dangles','Snipes','Gordo','Twig','Chirp','Slush','Wheels','Mitts','Zamboni'];
const PERF=[.84,1.12],OVER=1.4; // wind-up: the green window, and where a shot goes wild
let M=null,onEv=()=>{};
const cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,rnd=(a=1,b=0)=>b+Math.random()*(a-b),gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/.75;
const norm=(x,z)=>{const l=hyp(x,z);return l>1e-4?[x/l,z/l,l]:[0,0,0]};
const atkDir=t=>t?1:-1; // z direction a team attacks
function ev(...a){M.seq++;M.evs.push([M.seq,...a]);if(M.evs.length>12)M.evs.shift();onEv(a)}
function mkSeg(x1,z1,x2,z2,w){return{x1,z1,x2,z2,w}}
const NET=[],MOUTH=[];
for(const s of[-1,1]){NET.push(mkSeg(-GW,s*GL,-GW,s*(GL+GD),.18),mkSeg(GW,s*GL,GW,s*(GL+GD),.18),mkSeg(-GW,s*(GL+GD),GW,s*(GL+GD),.18));MOUTH.push(mkSeg(-GW,s*GL,GW,s*GL,.1))}
function bounds(o,r,e){let hit=0,nx=0,nz=0;const ax=Math.abs(o.x),az=Math.abs(o.z),cx=HW-CR,cz=HL-CR;
 if(ax>cx&&az>cz){const sx=Math.sign(o.x),sz=Math.sign(o.z),[ux,uz,l]=norm(ax-cx,az-cz);if(l>CR-r){o.x=sx*(cx+ux*(CR-r));o.z=sz*(cz+uz*(CR-r));nx=-sx*ux;nz=-sz*uz;hit=1}}
 else{if(ax>HW-r){nx=-Math.sign(o.x);o.x=-nx*(HW-r);hit=1}else if(az>HL-r){nz=-Math.sign(o.z);o.z=-nz*(HL-r);hit=1}}
 if(hit){const vn=o.vx*nx+o.vz*nz;if(vn<0){o.vx-=(1+e)*vn*nx;o.vz-=(1+e)*vn*nz;return-vn}}return 0}
function pushOut(o,px,pz,r,e){const[nx,nz,l]=norm(o.x-px,o.z-pz);if(l>=r||l===0)return 0;o.x=px+nx*r;o.z=pz+nz*r;const vn=o.vx*nx+o.vz*nz;if(vn<0){o.vx-=(1+e)*vn*nx;o.vz-=(1+e)*vn*nz;return-vn}return .01}
function segHit(o,r,s,e){const dx=s.x2-s.x1,dz=s.z2-s.z1,t=cl(((o.x-s.x1)*dx+(o.z-s.z1)*dz)/(dx*dx+dz*dz),0,1);return pushOut(o,s.x1+dx*t,s.z1+dz*t,r+s.w,e)}

// Player fields the host sends to everyone online.
const PF=['spr','gas','sup','fk','fkcd','edge','spn','sta','ch','dk','pk','slow','burst','g','as','tk','st','sog','pa','pc','pos','out','wf','cut','sd','rcv'];
function newPlayer(i,r){const h=HEROES[r.c]||HEROES[0];return{i,c:r.c,h,team:r.team,name:r.name,peer:r.peer||null,bot:!!r.bot,me:!!r.me,k:r.k||[0,0],
 x:0,z:0,vx:0,vz:0,fx:0,fz:atkDir(r.team),sta:2,ch:0,dk:0,dkr:0,pk:0,pkcd:0,slow:0,burst:0,rec:9,got:9,pcd:0,sw:0,call:0,out:0,sup:0,fk:0,fkcd:0,edge:0,spn:0,cutcd:0,spin:0,a0:null,nh:0,hl:0,hx:0,hz:0,bl:null,ex:0,ez:0,spr:0,gas:0,rd:0,buf:null,wf:0,cut:0,sd:0,rcv:0,jx:0,jz:0,
 in:{mx:0,mz:0,hold:0,ax:0,az:0,sp:0},acts:[],th:rnd(.2),ai:{x:0,z:0},g:0,as:0,tk:0,st:0,sog:0,pa:0,pc:0,pos:0}}
const newGoalie=t=>({team:t,x:0,z:-atkDir(t)*(GL-1),vx:0,vz:0,slow:0,lag:[],hold:0,sv:0,dn:0,j:0,n:0});
function newMatch(cfg,roster){
 M={cfg,id:Math.floor(rnd(1e9)),seq:0,evs:[],ps:roster.map((r,i)=>newPlayer(i,r)),gs:[],
  puck:{x:0,z:0,y:0,vx:0,vz:0,vy:0,h:-1,hot:0,sh:0,last:-1,prev:-1,pass:-1,tgt:-1,idle:0},
  sc:[0,0],clock:cfg.time||0,dur:0,ot:0,otT:0,ph:'count',pt:2,mv:[],obs:(MAPS[cfg.map]||MAPS[0]).obs,win:-1,t:0,so:null,dr:null};
 if(cfg.goalies)for(const t of[0,1])M.gs.push(newGoalie(t));
 if(cfg.mode==='so'){M.so={team:0,left:8,shot:0,dead:0,res:[[],[]]};soStart(0)}
 else if(cfg.mode==='snipe'||cfg.mode==='onet'){M.dr={pts:0,streak:0,best:0,tg:0,t:0,side:1,ot:0};drillStart()}
 else faceoff();
 return M}
const still=p=>Object.assign(p,{wf:0,cut:0,rcv:0,jx:0,jz:0,vx:0,vz:0,sta:2,ch:0,dk:0,dkr:0,pk:0,pkcd:0,slow:0,burst:0,rec:9,got:9,acts:[],pcd:0,fk:0,spr:0,gas:0,rd:0,buf:null,bl:null,edge:0,spn:0,cutcd:0,spin:0,a0:null,nh:0,hx:0,hz:0});
function resetPuck(){Object.assign(M.puck,{x:0,z:0,y:0,vx:0,vz:0,vy:0,h:-1,hot:0,sh:0,last:-1,prev:-1,pass:-1,tgt:-1,idle:0,kind:0,curl:0,nm:0,fh:0})}
function faceoff(){
 const c=[0,0];
 for(const p of M.ps){const k=c[p.team]++,d=-atkDir(p.team);still(p);p.x=k===0?0:k===1?-7:7;p.z=d*(k===0?3:8);p.fx=0;p.fz=-d}
 resetPuck();M.ph='count';M.pt=M.cfg.free?.6:1.8;ev('face')}
const enemies=p=>M.ps.filter(q=>q.team!==p.team&&!q.out),mates=p=>M.ps.filter(q=>q.team===p.team&&q!==p&&!q.out);
function near(p,list,r=99){let b=null,bd=r;for(const q of list){const d=hyp(q.x-p.x,q.z-p.z);if(d<bd){bd=d;b=q}}return b}
function loose(vx,vz){const k=M.puck;if(k.h>=0){M.ps[k.h].pcd=.5;M.ps[k.h].ch=0}k.h=-1;k.vx=vx;k.vz=vz;k.pass=-1;k.hot=0;k.tgt=-1}

// ----- shooting and passing -----
// kind: 0 normal, 1 perfect, 2 one-timer, 3 pass
function shoot(p,dx,dz,v,kind=0,lift=0,curl=0){const k=M.puck;v*=M.cfg.fast?1.2:1;p.fx=dx;p.fz=dz;p.sw=.3;p.pcd=.4;p.ch=0;
 Object.assign(k,{h:-1,vx:dx*v+(kind===3?p.vx*.12:0),vz:dz*v+(kind===3?p.vz*.12:0),y:.02,vy:lift,hot:kind===1||kind===2||kind===4?1.2:0,sh:kind===3?0:.9,pass:kind===3?p.team:-1,tgt:-1,kind,last:p.i,curl,nm:0,fh:0});p.spin=0;p.a0=null;
 for(const g of M.gs){g.j=Math.floor(rnd(7));if(k.hot&&g.team!==p.team)g.slow=0}
 if(M.so&&kind!==3)M.so.shot=1;
 ev('shot',p.i,kind,Math.round(v))}
function goalAim(p,err=0){const s=atkDir(p.team),g=M.gs.find(g=>g.team!==p.team);
 const tx=g?(g.x>p.x*.1?-1:1)*(GW-.6):cl(p.x*.3,-1.5,1.5);
 const[dx,dz]=norm(tx-M.puck.x,s*(GL+.3)-M.puck.z),a=Math.atan2(dx,dz)+err*gauss();return[Math.sin(a),Math.cos(a)]}
// Tap shots go where you face, nudged inside the posts.
function assist(p,fx,fz,wide){const s=atkDir(p.team),dz=s*GL-M.puck.z;if(fz*s<.15||dz*s<1)return[fx,fz];const x=M.puck.x+fx/fz*dz;if(Math.abs(x)>GW+wide)return[fx,fz];const n=norm(cl(x,-GW+.5,GW-.5)-M.puck.x,dz+s*.3);return[n[0],n[1]]}
const faceAim=p=>assist(p,p.fx,p.fz,4);
// Where on the goal line an aim points. The middle of the net is exact; aims near or past a post tuck just inside it.
function aimX(p,fx,fz,reach){const s=atkDir(p.team),dz=(s*GL-M.puck.z)*s;if(dz<.8||fz*s<.12)return null;const x=M.puck.x+fx/(fz*s)*dz,a=Math.abs(x),m=1.5,e=GW-.5;if(a>GW+reach)return null;return Math.sign(x)*(a<m?a:m+(a-m)*(e-m)/(GW+reach-m))}
// What a shot will do before any luck: the spot on net, and how big the circle around it is. The aim display shows exactly this.
function shotPlan(p,ax,az,aimed,hi,sup){
 const ch=p.ch,ot=!sup&&p.rec<.45,perf=!sup&&ch>=PERF[0]&&ch<=PERF[1],over=!sup&&ch>OVER,snap=!sup&&!ot&&p.dkr>0&&ch<.5,s=atkDir(p.team),k=M.puck;
 const fx=aimed?ax:p.fx,fz=aimed?az:p.fz,x=aimX(p,fx,fz,aimed?2.6:4),foe=near(p,enemies(p),2.4);
 let v=sup?p.h.shot*.5+25:p.h.shot*(snap?.92:ot?.98:perf?1.06:over?.72:.66+.34*Math.min(1,ch));hi=cl(+hi||0,0,1);if(!sup)v*=1-.04*hi;if(!sup)v*=1-.2*Math.abs(cl(p.spin,-1,1));
 const D=x===null?0:hyp(x-k.x,s*GL-k.z);
 const r=sup||perf?.12:over?1.5:.16+D*((41-p.h.shot)*.0011+(foe?.018:0)+(ot?.014:0));
 return{fx,fz,x,y:.3+.92*hi,r,v,over,snap,kind:sup?4:ot?2:perf?1:0,curl:sup?0:curlOf(p),D}}
// Where a curving puck crosses the goal line, stepped the same way the real one is.
function crossing(a,v,c,s){const h=1/60;let x=M.puck.x,z=M.puck.z;for(let i=0;i<100;i++){a+=c*h;c*=Math.exp(-.8*h);v*=Math.exp(-.1*h);const nx=x+Math.sin(a)*v*h,nz=z+Math.cos(a)*v*h;if(nz*s>=GL){const t=(s*GL-z)/(nz-z);return x+(nx-x)*t}x=nx;z=nz}return null}
// Solve the launch that lands on (tx,ty). A curve leaves wide and bends back to the same spot.
function launch(pl,team,tx,ty){const k=M.puck,s=atkDir(team),v=pl.v*(M.cfg.fast?1.2:1);if(pl.x===null)return{a:Math.atan2(pl.fx,pl.fz),lift:1.2,curl:0,T:.5,v};
 const D=hyp(tx-k.x,s*GL-k.z),T=Math.max(.08,-Math.log(1-Math.min(.6,.1*D/v))/.1);
 let a=Math.atan2(tx-k.x,s*GL-k.z);const curl=pl.curl*cl(7/(v*T*T),1,2.3); // swings out a bit over a stick-length, however far the shot
 if(curl){a-=curl*T*.5;for(let n=0;n<6;n++){const x=crossing(a,v,curl,s);if(x===null)break;a+=Math.atan2(tx-k.x,s*GL-k.z)-Math.atan2(x-k.x,s*GL-k.z)}}
 return{a,lift:D>24?2:cl((ty+11*T*T)/T,.5,9),curl,T:curl?T*1.25:T,v}}
function fire(p,pl){const u=()=>cl(gauss()/1.6,-1,1),tx=pl.x+pl.r*u(),ty=pl.over?Math.max(.1,pl.y+1.3*u()):cl(pl.y+Math.min(pl.r*.6,.25)*u(),.08,1.45),l=launch(pl,p.team,tx,ty),a=l.a+(pl.x===null?.04*gauss():0);
 if(pl.snap&&pl.kind===0)move(p,8);if(Math.abs(l.curl)>.3)move(p,4);if(pl.kind===4)move(p,10);shoot(p,Math.sin(a),Math.cos(a),pl.v,pl.kind,l.lift,l.curl);M.puck.tx=tx}
// The flight a plan would take, for the aim display.
function flight(pl,team){const l=launch(pl,team,pl.x,pl.y),k=M.puck,out=[],n=Math.min(60,Math.ceil(l.T*60));let x=k.x,z=k.z,y=.02,a=l.a,v=l.v,vy=l.lift,c=l.curl;for(let i=0;i<n;i++){const h=1/60;a+=c*h;c*=Math.exp(-.8*h);v*=Math.exp(-.1*h);x+=Math.sin(a)*v*h;z+=Math.cos(a)*v*h;vy-=22*h;y=Math.max(.02,y+vy*h);out.push([x,y,z]);if(z*atkDir(team)>=GL)break}return out}
// While you hold Shoot, pushing the movement stick to one side bends the shot that way. It swings out, then comes back to the same spot.
const curlOf=p=>cl(p.spin,-1,1),wrap=a=>((a+Math.PI*3)%TAU+TAU)%TAU-Math.PI;
function aimSpin(p,dt){const I=p.in;p.ex=I.mx;p.ez=I.mz;
 if(!I.hold||p.bot||p.nh||M.puck.h!==p.i){p.bl=null;p.bk=0;return}
 const a=hyp(I.ax,I.az)>.1?Math.atan2(I.ax,I.az):Math.atan2(p.fx,p.fz),sx=Math.cos(a),sz=-Math.sin(a),now=I.mx*sx+I.mz*sz;
 if(p.bl===null){p.bl=now;p.bk=0} // however the stick sat when you started is straight
 if(!p.bk&&Math.abs(now-p.bl)>.45)p.bk=1; // once you move it, pushing to either side bends the shot that way
 const want=p.bk&&Math.abs(now)>.4?-Math.sign(now)*cl((Math.abs(now)-.4)/.45,0,1):0;
 p.spin+=(want-p.spin)*(1-Math.exp(-16*dt));if(Math.abs(p.spin)<.04)p.spin=0}
// Skill moves, remembered for a few seconds so a goal can be called a highlight.
const MOVES=['Juke','Spin-o-rama','Nutmeg','Fake','Curve','Top shelf','Ankle breaker','Cutback','Snap shot','Five-hole','Super shot'];
function move(p,id){M.mv.push([p.i,id,M.t]);if(M.mv.length>12)M.mv.shift();p.st+=.1;if(id!==10&&!(id===7&&M.t-(p.lc??-9)<4))charge(p,id===6?.16:.09);if(id===7)p.lc=M.t;ev('move',p.i,id)}
// Super: earned by playing well, then one aimed shot that's simply bigger.
function charge(p,v){const was=p.sup;p.sup=Math.min(1,p.sup+v);if(was<1&&p.sup>=1)ev('super',p.i)}
function superShot(p,dx,dz,hi){const pl=shotPlan(p,dx,dz,hyp(dx,dz)>.05,hi,1);p.sup=0;p.fk=0;fire(p,pl)}
const BITE=[.95,.82,.66,.5]; // how often each bot level falls for a fake
function fake(p){const D=M.cfg.diff;p.ch=0;p.nh=1;p.spin=0;p.dkr=.5;for(const g of M.gs){if(g.team===p.team||hyp(p.x-g.x,p.z-g.z)>15)continue;if(Math.random()<BITE[D]*(M.t-(g.bit??-9)<6?.35:1)){g.bit=M.t;g.dn=.65;g.slow=.6;g.vx=0}}
 for(const e of enemies(p)){const[ux,uz,d]=norm(e.x-p.x,e.z-p.z);if(d<5&&ux*p.fx+uz*p.fz>.3&&e.bot&&Math.random()<BITE[D])e.slow=Math.max(e.slow,.45)}move(p,3)}
// Deke: where you push the stick, compared with where you're skating, picks the move.
function deke(p,a){const k=M.puck,[mx,mz,ml]=hyp(+a.x||0,+a.z||0)>.2?norm(a.x,a.z):norm(p.in.mx,p.in.mz),sp=hyp(p.vx,p.vz),[vx,vz]=hyp(p.hx,p.hz)>2?norm(p.hx,p.hz):[p.fx,p.fz],dx=ml>.2?mx:vx,dz=ml>.2?mz:vz,dot=dx*vx+dz*vz;
 const foe=near(p,enemies(p),3.6),[ux,uz,fd]=foe?norm(foe.x-p.x,foe.z-p.z):[0,0,9],front=ux*vx+uz*vz>.35;
 p.ch=0;p.dk=.34;p.dkr=.62;p.jx=p.jz=0;
 if(dot<-.5&&sp>4){const s=vx*dz-vz*dx>=0?1:-1,c=Math.cos(1.1),n=Math.sin(1.1)*s,a0=Math.atan2(p.fx,p.fz),a1=Math.atan2(vx*c-vz*n,vx*n+vz*c);const d=wrap(a1-a0),r=d>=0?1:-1; // spin the way the turn goes: one full turn plus the change of heading
  Object.assign(p,{spn:SPIN,dk:SPIN,sd:r,sa0:a0,stot:d+r*TAU,sv0:Math.atan2(vx,vz),sv1:a1,svs:Math.max(9,sp*.9)});return move(p,1)}
 if(dot>.8&&foe&&front&&sp>5){Object.assign(k,{h:-1,vx:vx*(sp+8),vz:vz*(sp+8),pass:p.team,tgt:p.i,last:p.i,kind:3,nm:.45,sh:0,hot:0,curl:0});p.pcd=.2;p.burst=.6;return move(p,2)}
 const pop=foe&&fd<3.5?14.5:12;p.vx=dx*pop;p.vz=dz*pop;p.jx=dx;p.jz=dz;
 if(dot<.75&&sp>4){const closing=foe?-((foe.vx-vx*sp)*ux+(foe.vz-vz*sp)*uz):0;
  if(foe&&front&&fd<3.4&&closing>.5&&!(foe.bot&&Math.random()<[0,.06,.14,.22][foe.D??M.cfg.diff])){foe.slow=Math.max(foe.slow,.8);foe.pk=0;foe.pkcd=Math.max(foe.pkcd,.6);p.sta=Math.min(2,p.sta+.5);p.st+=.5;return move(p,6)}
  move(p,0)}}
function lane(p,q){let o=9;const d=hyp(q.x-p.x,q.z-p.z)||1;for(const e of enemies(p)){const t=cl(((e.x-p.x)*(q.x-p.x)+(e.z-p.z)*(q.z-p.z))/(d*d),0,1);if(t>.06)o=Math.min(o,hyp(p.x+(q.x-p.x)*t-e.x,p.z+(q.z-p.z)*t-e.z))}return o}
// Aimed: the mate nearest the line you point along. Not aimed: the best open mate, leaning toward where you steer.
function bestPass(p,dx,dz){let b=null,bs=-99;const s=atkDir(p.team),dir=dx!==undefined,[sx,sz,sl]=norm(p.in.mx,p.in.mz);
 for(const q of mates(p)){const[ux,uz,d]=norm(q.x-p.x,q.z-p.z);if(d<1.8||d>36)continue;const c=dir?ux*dx+uz*dz:1;if(dir&&c<.75)continue;
  const sc=dir?c*10-d*.04:(q.z-p.z)*s*.2-d*.06+(q.call>0?8:0)+Math.min(lane(p,q),4)*.9+(sl>.3?(ux*sx+uz*sz)*2.5:0);
  if(sc>bs){bs=sc;b=q}}
 return b&&{q:b,s:bs}}
function doPass(p,q){const k=M.puck,d0=hyp(q.x-k.x,q.z-k.z),v=cl(17+d0*.5,18,30);let t=d0/v,tx=q.x,tz=q.z;
 for(let i=0;i<3;i++){tx=cl(q.x+q.vx*t*.9,-HW+1,HW-1);tz=cl(q.z+q.vz*t*.9,-HL+1,HL-1);t=hyp(tx-k.x,tz-k.z)/v*1.08}
 const[dx,dz]=norm(tx-k.x,tz-k.z),err=(near(p,enemies(p),2)?.035:.012)/p.h.hands,a=Math.atan2(dx,dz)+err*gauss();
 const saucer=d0>6&&lane(p,q)<1.2; // flip it over a stick in the way
 p.pa++;shoot(p,Math.sin(a),Math.cos(a),v,3,saucer?cl(t*10,4,7):0);M.puck.tgt=q.i}
function act(p,a){if(M.ph!=='play'||p.out)return;const[dx,dz,len]=norm(+a.x||0,+a.z||0),aimed=len>.05,has=M.puck.h===p.i;
 if(a.t==='gadget'&&p.fkcd<=0&&p.fk<=0){p.fk=5;ev('armed',p.i);return}
 if(a.t==='super'){if(has&&p.sup>=1)superShot(p,dx,dz,a.hi);return}
 if(a.t==='shot'&&has&&p.fk>0){p.fk=0;p.fkcd=4;p.sw=.3;return fake(p)} // gadget armed: this one's a fake
 if(a.t==='shot'&&!has){p.buf={t:.3,a};return} // let go just before the pass arrives: one-timer
 if(a.t==='shot'&&has)fire(p,shotPlan(p,dx,dz,aimed,a.hi));
 if(a.t==='fake'||(a.t==='deke'&&has&&p.in.hold&&p.ch>.2)){if(has&&p.ch>.2)fake(p);return}
 if(a.t==='pass'){if(has){const b=aimed?bestPass(p,dx,dz):bestPass(p);if(b)doPass(p,b.q);else{const d=aimed?[dx,dz]:[p.fx,p.fz];shoot(p,d[0],d[1],20,3)}}else{p.call=2;ev('call',p.i)}}
 if(a.t==='deke'&&has&&p.sta>=DEKE&&!p.gas){p.sta-=DEKE;p.rd=.6;deke(p,a);ev('deke',p.i,1)}
 if(a.t==='poke'&&!has&&p.pkcd<=0){const k=M.puck,h=k.h>=0?M.ps[k.h]:null;
  if(!p.bot&&h&&h.team!==p.team){const near1=hyp(k.x-p.x,k.z-p.z)<hyp(h.x-p.x,h.z-p.z)?k:h,[ux,uz,d]=norm(near1.x-p.x,near1.z-p.z);if(d<4.5){p.fx=ux;p.fz=uz;p.sw=.12}} // reach for him, not where you happen to face
  p.pk=.2;p.pkcd=.7;p.vx+=p.fx*5;p.vz+=p.fz*5;ev('poke',p.i)}}
// From the front or side a poke takes the puck. From behind, his body shields it while he has energy: each poke
// drains him and slows him, and once he's tired the next one takes it.
const DEKE=.7,TIRED=.5;
function pokeStep(p,dt){const k=M.puck,h=k.h>=0?M.ps[k.h]:null;p.pk-=dt;
 if(h&&h.team!==p.team&&h.got>.4){const R=.95+(p.h.reach||0)+(h.dk<=0&&h.dkr>0?.2:0)-(h.h.hands-1)*.3;
  const d=Math.min(hyp(p.x+p.fx*1.75-k.x,p.z+p.fz*1.75-k.z),hyp(p.x+p.fx*.9-k.x,p.z+p.fz*.9-k.z));
  const[hx,hz]=norm(k.x-h.x,k.z-h.z),[qx,qz,hd]=norm(p.x-h.x,p.z-h.z),open=d<R&&hx*qx+hz*qz>-.25,body=hd<2.4+(p.h.reach||0)&&-(qx*p.fx+qz*p.fz)>.5;
  if(open||body){p.pk=0;
   if(h.dk>0){p.slow=.7;h.st+=.5;ev('deked',p.i)}
   else if(open||h.gas||h.sta<TIRED){const[nx,nz]=norm(p.fx+rnd(.5,-.5),p.fz+rnd(.5,-.5)),v=open?8:4;loose(nx*v+h.vx*.4,nz*v+h.vz*.4);h.slow=Math.max(h.slow,.3);p.tk++;p.st+=.7;charge(p,.12);k.last=p.i;k.prev=-1;ev('steal',p.i)}
   else{h.sta=Math.max(0,h.sta-.6/h.h.hands);h.rd=.9;h.slow=Math.max(h.slow,.22);p.pkcd=.5;p.st+=.2;ev('press',p.i,h.i)}
   return}}
 if(p.pk<=0){p.slow=Math.max(p.slow,.32);p.wf=.35;ev('whiff',p.i)}}
// Energy: sprinting burns it , dekes cost a chunk, coasting wins it back. Run out and you're gassed.
function energy(p,dt){const C=M.cfg,I=p.in,has=M.puck.h===p.i,going=hyp(I.mx,I.mz)>.4,easy=C.stam||C.free&&p.me;
 p.spr=I.sp&&going&&!p.gas&&p.sta>0&&!(has&&I.hold)&&M.ph==='play'?1:0;
 if(p.spr){p.sta-=dt*(has?.56:.5)/Math.sqrt(p.h.hands)*(easy?.4:1);p.rd=.5;if(p.sta<=0){p.sta=0;p.gas=1;ev('gassed',p.i)}}
 else if((p.rd-=dt)<=0)p.sta=Math.min(2,p.sta+dt*p.h.hands*(easy?1.6:going?.36:.6));
 if(p.gas&&p.sta>.6)p.gas=0}

// ----- skating -----
// Edges: sideways speed is carved into forward speed instead of vanishing, hard reversals brake first,
// and a defender backing away from the puck keeps facing it.
const SPIN=.5,CUT=.15,ease3=t=>1-(1-t)**2.4;
function moveP(p,dt){if(p.cutcd>0)p.cutcd-=dt;const k=M.puck,has=k.h===p.i,I=p.in,slick=M.cfg.ice?.45:1,bend=has&&I.hold&&!p.bot,[mx,mz,ml0]=bend?norm(p.ex,p.ez):norm(I.mx,I.mz),ml=Math.min(1,ml0);
 const top=p.h.spd*(has?(p.spr?.95:.93)+(p.h.hands-1)*.06:1)*(p.burst>0?1.3:p.spr?1.22:p.gas?.9:1)*(p.slow>0?.62:1)*(has&&I.hold?.8:1)*(1+p.edge*.1);
 const[kx,kz,kd]=norm(k.x-p.x,k.z-p.z),foe=k.h>=0&&M.ps[k.h].team!==p.team;
 {const f=1-Math.exp(-3.2*dt);p.hx+=(p.vx-p.hx)*f;p.hz+=(p.vz-p.hz)*f} // where you were heading a moment ago: what a juke is measured against
 p.back=foe&&kd<12&&ml>.2&&!p.spr&&mx*kx+mz*kz<.25;
 if(p.cut>0){p.cut-=dt;const f=Math.exp(-15*dt);p.vx*=f;p.vz*=f;if(p.cut<=0){p.cut=0;if(p.cs){p.vx=p.cx*p.cs;p.vz=p.cz*p.cs;p.cs=0}}}
 else if(p.dk<=0){
  {const s0=hyp(p.vx,p.vz),c=s0>1?(p.vx*mx+p.vz*mz)/s0:1;p.edge=cl(p.edge+(ml>.5&&s0>6&&c<.97&&c>.3?dt*1.3:-dt*.4),0,1); // linking turns builds speed
   if(ml>.7&&s0>7.5&&c<-.6&&p.cutcd<=0&&p.slow<=0&&!(p.bot&&M.cfg.diff<2)){p.cut=CUT;p.cx=mx;p.cz=mz;p.cs=s0*.62;p.cutcd=1.2;p.edge=0;ev('stop',p.i);if(!p.bot)move(p,7)}}
  if(ml>.1){let va=p.vx*mx+p.vz*mz,lx=p.vx-mx*va,lz=p.vz-mz*va;const l0=hyp(lx,lz),grip=Math.exp(-7.8*slick*dt);lx*=grip;lz*=grip;
   if(va>0)va=Math.min(Math.max(va,top),va+l0*(1-grip)*.5);
   const tv=top*ml*(p.back?.9:1);va+=(tv-va)*(1-Math.exp(-(va<0?9:va<tv?4.4:2.8)*slick*dt));
   p.vx=mx*va+lx;p.vz=mz*va+lz}
  else{const f=Math.exp(-2.4*slick*dt);p.vx*=f;p.vz*=f}}
 const aim=has&&I.hold&&hyp(I.ax,I.az)>.1;
 if(p.spn>0&&p.sa0!==undefined){const q=ease3(cl(1-p.spn/SPIN,0,1)),a=p.sa0+p.stot*q;p.fx=Math.sin(a);p.fz=Math.cos(a);const va=p.sv0+wrap(p.sv1-p.sv0)*cl(q*1.4,0,1),sp=Math.max(hyp(p.vx,p.vz),p.svs*.92);p.vx=Math.sin(va)*sp;p.vz=Math.cos(va)*sp;if(p.spn<=dt*1.01){p.fx=Math.sin(p.sv1);p.fz=Math.cos(p.sv1)}}
 else if((ml>.15&&!bend||aim)&&p.sw<=0){const a=Math.atan2(p.fx,p.fz),b=aim?Math.atan2(I.ax,I.az):p.back?Math.atan2(kx,kz):Math.atan2(mx,mz),d=((b-a+Math.PI*3)%TAU)-Math.PI,na=a+d*(1-Math.exp(-15*dt));p.fx=Math.sin(na);p.fz=Math.cos(na)}
 p.x+=p.vx*dt;p.z+=p.vz*dt;const hit=bounds(p,PR,.2);if(hit>8&&p.bh!==1)ev('board',p.i,hit|0);p.bh=hit>0?1:0;
 for(const s of NET)segHit(p,PR,s,.1);for(const s of MOUTH)segHit(p,PR,s,0);for(const o of M.obs)pushOut(p,o[0],o[1],o[2]+PR,.6);
 if(M.gs.length&&Math.abs(p.z)<GL)pushOut(p,0,-atkDir(p.team)*GL,4.4,0)} // own crease belongs to the goalie
function jostle(a,b){const[nx,nz,d]=norm(b.x-a.x,b.z-a.z);if(d>=PR*2||d===0)return;const o=(PR*2-d)/2,ma=a.h.m,mb=b.h.m;a.x-=nx*o;a.z-=nz*o;b.x+=nx*o;b.z+=nz*o;
 const vn=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(vn<0){const j=-1.25*vn/(1/ma+1/mb);a.vx-=nx*j/ma;a.vz-=nz*j/ma;b.vx+=nx*j/mb;b.vz+=nz*j/mb;if(vn<-7&&a.team!==b.team)ev('bump2',a.i,b.i,-vn|0)}}

// ----- match flow -----
function step(dt0){
 const C=M.cfg,dt=dt0*(C.spd===1?.8:C.spd===2?1.14:.93),k=M.puck;M.t+=dt;
 if(M.ph==='count'){M.pt-=dt;if(M.pt<=0){M.ph='play';ev('go')}for(const p of M.ps)p.acts=[];return}
 if(M.ph==='end'){M.pt+=dt;return}
 if(M.ph==='goal'){M.pt-=dt;if(M.pt<=0){
   if(M.so)return soNext();if(M.dr){M.ph='play';return drillStart()}
   if(C.goals&&Math.max(...M.sc)>=C.goals||M.ot)return finish();
   if(C.free){resetPuck();M.ph='play'}else faceoff();return}}
 if(M.ph==='play'){M.dur+=dt;
  if(M.so)soStep(dt);else if(M.dr)drillStep(dt);
  else if(C.time){if(!M.ot){M.clock-=dt;if(M.clock<=0){M.clock=0;if(M.sc[0]!==M.sc[1])return finish();M.ot=1;ev('ot')}}else{M.otT+=dt;if(M.otT>45&&M.gs.length){M.gs=[];ev('nog')}}}
  if(M.ph!=='play')return}
 for(const p of M.ps){if(p.out){p.acts=[];continue}
  if(p.fk>0){p.fk-=dt;if(p.fk<=0){p.fk=0;p.fkcd=1}}if(M.ph==='play')charge(p,dt*(C.free?.25:.007));
  for(const q of['slow','fkcd','spn','burst','dk','dkr','pkcd','pcd','sw','call','wf','rcv'])if(p[q]>0)p[q]-=dt;
  p.rec+=dt;p.got+=dt;if(k.h===p.i)p.pos+=dt;energy(p,dt);
  if(p.bot){if(M.ph==='play')think(p,dt);else p.in.mx=p.in.mz=p.in.hold=p.in.sp=0}
  while(p.acts.length)act(p,p.acts.shift());
  if(p.buf){if((p.buf.t-=dt)<=0)p.buf=null;else if(k.h===p.i){const a=p.buf.a;p.buf=null;act(p,a)}}
  if(!p.in.hold)p.nh=0;aimSpin(p,dt);if(p.in.hold&&!p.nh&&k.h===p.i)p.ch+=dt/.85;else{p.ch=0;p.spin=0}
  moveP(p,dt);if(p.pk>0&&M.ph==='play')pokeStep(p,dt)}
 for(let i=0;i<M.ps.length;i++)for(let j=i+1;j<M.ps.length;j++)if(!M.ps[i].out&&!M.ps[j].out)jostle(M.ps[i],M.ps[j]);
 for(const g of M.gs)goalie(g,dt);
 puckStep(dt)}
const inNet=k=>Math.abs(k.x)<GW&&Math.abs(k.z)>GL+.4&&Math.abs(k.z)<GL+GD;
function puckStep(dt){const k=M.puck,kr=M.cfg.puck===1?KR*2.1:KR,rest=M.cfg.puck===2?.98:.68;
 if(M.ph==='goal'){k.vx*=.9;k.vz*=.9;k.y=Math.max(0,k.y-4*dt);if(k.h<0&&Math.abs(k.z)>GL){k.x=cl(k.x+k.vx*dt,-GW+.5,GW-.5);const s=Math.sign(k.z);k.z=s*cl(Math.abs(k.z+k.vz*dt),GL+.5,GL+GD-.6)}return}
 if(k.hot>0)k.hot-=dt;if(k.sh>0)k.sh-=dt;if(k.nm>0)k.nm-=dt;
 if(k.h>=0){carry(k,dt);if(k.h>=0&&inNet(k))goal(k.z<0?0:1);return}
 const fr=Math.exp(-(k.y>.1?.1:.42)*dt);k.vx*=fr;k.vz*=fr;
 if(k.curl){if(k.sh<=0||Math.abs(k.z)>GL)k.curl=0;else{const c=Math.cos(k.curl*dt),n=Math.sin(k.curl*dt),x=k.vx*c+k.vz*n;k.vz=k.vz*c-k.vx*n;k.vx=x;k.curl*=Math.exp(-.8*dt)}}
 const N=4,h=dt/N;
 for(let i=0;i<N;i++){
  const z0=k.z,y0=k.y;k.x+=k.vx*h;k.z+=k.vz*h;
  if(k.y>0||k.vy>0){k.vy-=22*h;k.y+=k.vy*h;if(k.y<=0){k.y=0;k.vy=k.vy<-3?-k.vy*.3:0}}
  const b=bounds(k,kr,rest);if(b>0)k.sh=0;if(b>5)ev('wall',b|0,k.y>1.1?1:0);
  if(k.y<GH){for(const s of NET){const v=segHit(k,kr,s,.45);if(v>6)ev('net')}
   for(const s of POSTS){const v=pushOut(k,s[0],s[1],kr+.2,.7);if(v>5){k.sh=0;ev('post')}}}
  // crossbar, and landing on top of the net
  if(Math.abs(k.x)<GW&&Math.abs(z0)<GL&&Math.abs(k.z)>=GL&&k.y>GH-.28&&k.y<GH+.2){k.vz*=-.45;k.z=Math.sign(z0)*(GL-.05);k.vy=-2;k.sh=0;ev('post')}
  else if(inNet(k)&&y0>=GH&&k.y<GH){k.y=GH;k.vy=2;k.vz+=Math.sign(k.z)*5}
  for(let j=0;j<M.obs.length;j++){const o=M.obs[j],v=pushOut(k,o[0],o[1],o[2]+kr,1);if(v>1){if(M.cfg.map===1){k.vx*=1.12;k.vz*=1.12}ev('bump',j)}}
  for(const g of M.gs)puckGoalie(k,g,kr-KR);
  if(inNet(k)&&k.y<GH-.1)return goal(k.z<0?0:1)}
 pickUp(k,dt)}
const POSTS=[[-GW,-GL],[GW,-GL],[-GW,GL],[GW,GL]];
function carry(k,dt){const p=M.ps[k.h],sp=hyp(p.vx,p.vz);k.y=0;k.vy=0;
 const sway=Math.sin(M.t*(6+sp*.45))*cl(sp/9,.2,1)*.22,side=.2+sway,j=p.dk>0&&p.spn<=0?Math.sin(cl(p.dk/.34,0,1)*Math.PI)*.9:0,hx=p.x+p.fx*1.2+p.fz*side+p.jx*j,hz=p.z+p.fz*1.2-p.fx*side+p.jz*j;
 const f=1-Math.exp(-24*dt);k.x+=p.vx*dt;k.z+=p.vz*dt;k.x+=(hx-k.x)*f;k.z+=(hz-k.z)*f;k.vx=p.vx;k.vz=p.vz; // rides with the skater, so it stays on the blade at speed
 const past=Math.abs(p.z)>GL-.3;if(Math.abs(k.x)<GW+.5&&Math.abs(k.z)>GL-.1&&Math.abs(k.z)<GL+GD+.5&&(past||Math.abs(p.x)>GW)){k.x=p.x+p.fx*.1;k.z=p.z+p.fz*.1}
 const o={x:k.x,z:k.z,vx:0,vz:0};bounds(o,KR,0);k.x=o.x;k.z=o.z;
 for(const g of M.gs){const[dx,dz,d]=norm(k.x-g.x,k.z-g.z);if(d<1.45&&g.team!==p.team){loose(dx*11,dz*11);g.sv=.4;g.dn=.4;p.sog++;g.n++;ev('save',g.team,p.i);if(M.so)M.so.shot=1;break}}}
function puckGoalie(k,g,extra){const[dx,dz,d]=norm(k.x-g.x,k.z-g.z),R=(k.y>2?0:k.y>.85?g.dn>0?1:1.2:1.34)+extra;if(d>=R||d===0)return;
 if(Math.abs(k.x-g.x)<.3&&k.y<.35&&g.dn<=0&&Math.abs(g.vx)>3.5&&Math.abs(k.vz)>14){k.fh=1;return} // five-hole: the pads open while he slides
 const sp=hyp(k.vx,k.vz);k.sh=0;k.x=g.x+dx*R;k.z=g.z+dz*R;const vn=k.vx*dx+k.vz*dz;if(vn>=0)return;
 const soft=sp<26?1.12:1.45;k.vx-=soft*vn*dx;k.vz-=soft*vn*dz;k.vy=Math.min(k.vy,1);
 if(sp>10&&g.sv<=0){const l=k.last>=0?M.ps[k.last]:null;if(l&&l.team!==g.team){l.sog++;l.st+=.15;g.n++}k.vx+=(k.x>=g.x?1:-1)*rnd(3.5,1);k.pass=-1;k.tgt=-1;g.sv=.4;g.dn=.5;ev('save',g.team,l?l.i:-1,sp|0)}}
function pickUp(k,dt){const sp=hyp(k.vx,k.vz);
 if(sp<.6){k.idle+=dt;if(k.idle>14){k.idle=0;if(!M.cfg.free&&!M.so&&!M.dr)return faceoff()}}else k.idle=0;
 if(k.y>.8)return;
 let best=null,bd=9;
 for(const p of M.ps){if(p.pcd>0||p.out||(k.nm>0&&p.team!==k.pass))continue;const R=k.tgt===p.i?1.75:k.pass>=0&&k.pass!==p.team?.95:1.2,d=Math.min(hyp(p.x+p.fx*.9-k.x,p.z+p.fz*.9-k.z),hyp(p.x-k.x,p.z-k.z)+.1);if(d<R&&d<bd){bd=d;best=p}}
 if(!best)return;
 const lt=k.last>=0?M.ps[k.last].team:-1,mate=lt===best.team,mine=k.pass===best.team;
 if((sp>23||k.sh>0&&sp>12)&&!mine){ // too hot to catch: only a body or stick right in the lane changes it
  if(mate||hyp(k.x-best.x,k.z-best.z)>=.85)return;const[dx,dz]=norm(k.x-best.x,k.z-best.z),vn=k.vx*dx+k.vz*dz;
  if(vn<0){k.vx=(k.vx-1.5*vn*dx)*.5;k.vz=(k.vz-1.5*vn*dz)*.5;best.pcd=.15;best.st+=.3;k.pass=-1;k.tgt=-1;ev('block',best.i)}return}
 if(mine&&sp>26&&k.kind===3&&Math.random()>.82+best.h.hands*.15){k.vx*=.3;k.vz*=.3;k.pass=-1;k.tgt=-1;return} // bobbled a hard pass
 if(k.last!==best.i)k.prev=mate?k.last:-1;
 if(mine&&k.last>=0&&k.last!==best.i){best.rec=0;M.ps[k.last].pc++;charge(M.ps[k.last],.06)}
 else if(k.pass>=0&&k.pass!==best.team){best.tk++;best.st+=.4;charge(best,.1);ev('int',best.i)}
 const flip=lt>=0&&lt!==best.team?1:0;Object.assign(k,{last:best.i,h:best.i,pass:-1,hot:0,sh:0,tgt:-1,curl:0,nm:0});best.got=0;best.rcv=.25;ev('pick',best.i,flip,Math.round(sp))}
function goal(t){const k=M.puck;
 if(M.dr)return drillGoal(k);
 M.sc[t]++;let sc=k.last>=0?M.ps[k.last]:null,a=null;k.h=-1;k.hot=0;
 if(sc&&sc.team===t){sc.g++;sc.sog++;charge(sc,.15);sc.st+=5;const q=k.prev>=0?M.ps[k.prev]:null;if(q&&q.team===t&&q!==sc){q.as++;q.st+=3;a=q}}else sc=null;
 if(M.so)M.so.res[t].push(1);
 M.ph='goal';M.pt=M.cfg.free?1.3:M.so?1.8:2.8;let mask=0;if(sc){if(k.y>.8)move(sc,5);if(k.fh)move(sc,9);for(const[i,id,tm]of M.mv)if(i===sc.i&&M.t-tm<4.5)mask|=1<<id;if((mask&64))mask&=~1;let n=0;for(let b=mask;b;b&=b-1)n++;if(n>1)sc.hl++}
 ev('goal',t,sc?sc.i:-1,a?a.i:-1,k.kind||0,mask)}
function finish(){M.ph='end';M.pt=0;M.win=M.sc[0]>M.sc[1]?0:M.sc[1]>M.sc[0]?1:-1;ev('end',M.win)}

// ----- shootout: five shooters each, then sudden death -----
function soStart(team){const s=M.so;Object.assign(s,{team,left:8,shot:0,dead:0});resetPuck();
 for(const p of M.ps){still(p);p.out=p.team!==team?1:0;p.x=p.out?HW-2:0;p.z=p.out?0:-atkDir(team)*5;p.fx=0;p.fz=atkDir(team);p.in.mx=p.in.mz=p.in.hold=0;if(!p.out){M.puck.h=p.i;M.puck.last=p.i;M.puck.x=p.x;M.puck.z=p.z+p.fz*1.2}}
 for(const g of M.gs)Object.assign(g,{x:0,z:-atkDir(g.team)*(GL-1),vx:0,lag:[],dn:0});
 M.ph='count';M.pt=1.2;ev('so',team)}
function soStep(dt){const s=M.so,k=M.puck;s.left-=dt;if(k.h<0)s.dead+=dt;else if(!s.shot)s.dead=0;
 if(s.left<=0||(s.shot&&s.dead>1.1)||s.dead>2.2||Math.abs(k.z)>GL+GD){s.res[s.team].push(0);M.ph='goal';M.pt=1.1;ev('somiss',s.team)}}
function soNext(){const[a,b]=M.so.res,N=5,ga=M.sc[0],gb=M.sc[1];
 const done=a.length<=N&&b.length<=N?ga>gb+(N-b.length)||gb>ga+(N-a.length)||(a.length===N&&b.length===N&&ga!==gb):a.length===b.length&&ga!==gb;
 if(done)return finish();soStart(M.so.team?0:1)}

// ----- skills drills -----
// snipe: hit the lit corner (left/right, low/high). onet: a feeder passes from the corner, bury it.
function drillStart(){const d=M.dr,me=M.ps[0],k=M.puck;resetPuck();d.t=0;d.ot=0;
 if(M.cfg.mode==='snipe'){still(me);if(!d.set){me.x=0;me.z=-8;me.fx=0;me.fz=-1;d.set=1;d.tg=Math.floor(rnd(4))}k.h=0;k.last=0;k.x=me.x+me.fx;k.z=me.z+me.fz}
 else{const f=M.ps[1];d.side=-d.side;still(f);f.x=d.side*10;f.z=-GL+8;f.fx=-d.side;f.fz=.3;k.h=1;k.last=1;k.x=f.x-d.side;k.z=f.z;if(!d.set){me.x=0;me.z=-11;me.fx=0;me.fz=-1;d.set=1}}
 if(M.ph==='count'&&!d.go){d.go=1;M.pt=1.5}}
function drillStep(dt){const d=M.dr,k=M.puck;M.clock-=dt;d.t+=dt;if(M.clock<=0){M.clock=0;return finish()}
 if(M.cfg.mode==='onet'){if(k.h===1){M.ps[1].in.mx=M.ps[1].in.mz=0;if(d.t>1)doPass(M.ps[1],M.ps[0])}}
 if(k.h<0){d.dead=(d.dead||0)+dt;if(d.dead>1.5||Math.abs(k.z)>GL+GD+.2){d.dead=0;d.streak=0;drillStart()}}else d.dead=0}
const target=i=>({x:i%2?GW-.85:-GW+.85,hi:i>1});
function drillGoal(k){const d=M.dr;let n=0;k.h=-1;
 if(M.cfg.mode==='snipe'){const t=target(d.tg);if(Math.abs(k.x-t.x)<.95&&(t.hi?k.y>=.5:k.y<.75)){d.streak++;n=d.streak>=3?2:1;let o=d.tg;while(o===d.tg)o=Math.floor(rnd(4));d.tg=o}else d.streak=0}
 else{n=k.kind===2?2:1;d.streak++;M.ps[0].g++}
 d.pts+=n;d.best=Math.max(d.best,d.streak);M.sc[0]=d.pts;d.dead=0;M.ph='goal';M.pt=.8;ev('drill',n,k.kind||0)}
