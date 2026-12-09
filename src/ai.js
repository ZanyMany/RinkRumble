// ===== GOALIES AND BOTS =====
// Difficulty (0 Rookie .. 3 Elite) changes how fast and how well they read the play. Bots skate, wind up,
// aim and tire under exactly the same rules as people.
const AI={bend:[.3,.4,.55,.65],pick:[0,.1,.25,.45],think:[.36,.26,.17,.11],noise:[.34,.2,.1,.04],wind:[.42,.28,.15,.08],aim:[.12,.08,.055,.03],poke:[.08,.11,.14,.17],deke:[.1,.25,.42,.6],speed:[.9,.96,1,1],
 glag:[13,11,9,7],gspd:[5.2,6,6.9,7.8]};
function goalie(g,dt){const k=M.puck,D=M.cfg.diff,s=-atkDir(g.team);
 g.lag.push([k.x,k.z,k.vx,k.vz,k.h]);const n=AI.glag[D]+g.j;while(g.lag.length>n)g.lag.shift();const[px,pz,vx,vz,h]=g.lag[0];
 if(g.slow>0)g.slow-=dt;if(g.sv>0)g.sv-=dt;if(g.dn>0)g.dn-=dt;
 const behind=pz*s>GL-.2,dist=hyp(px,s*GL-pz),out=cl(.75+dist*.075,.8,2.2);
 // stand on the line between the puck and the middle of the net, further out when the puck is far
 const cz=s*(GL+.5),[ux,uz]=norm(px,pz-cz);let tx=ux*(out+.5),tz=cz+uz*(out+.5);
 if(behind){tx=Math.sign(px)*cl(Math.abs(px),0,GW-.7);tz=s*(GL-.7)}
 else if(h<0&&vz*s>11){const t=(g.z-pz)/vz;if(t>-.05){let cx=px+vx*t;if(k.curl)cx+=(k.tx-cx)*AI.bend[D];if(Math.abs(cx)<GW+3)tx=cx}} // read the shot
 tx=cl(tx,-GW+.65,GW-.65);tz=s*cl(tz*s,GL-2.4,GL-.65);
 const sp=AI.gspd[D]*(g.slow>0?.45:1)*(g.dn>0?.6:1),want=Math.abs(tx-g.x)<.06?0:cl((tx-g.x)*10,-sp,sp);
 g.vx+=cl(want-g.vx,-75*dt,75*dt);g.x+=g.vx*dt;g.vz=cl((tz-g.z)*5,-3.2,3.2);g.z+=g.vz*dt;
 // smother a loose puck, then move it to the most open teammate
 if(k.h<0&&k.y<.6&&k.z*s<GL&&hyp(k.x-g.x,k.z-g.z)<2.4&&hyp(k.vx,k.vz)<8){k.vx*=.9;k.vz*=.9;g.hold+=dt;
  if(g.hold>.4){g.hold=0;let b=null,bs=-9;for(const q of M.ps){if(q.team!==g.team||q.out)continue;const[,uz2,d]=norm(q.x-k.x,q.z-k.z),e=near(q,enemies(q),9);const sc=(e?hyp(e.x-q.x,e.z-q.z):9)+(uz2*s<-.1?3:-6)-d*.1;if(sc>bs){bs=sc;b=q}}
   const[dx,dz]=b&&bs>0?norm(b.x-k.x,b.z-k.z):norm(k.x>=0?1:-1,-s*.7);Object.assign(k,{vx:dx*20,vz:dz*20,vy:3,y:.1,pass:g.team,tgt:b?b.i:-1,last:-1,kind:3});ev('clear')}}else g.hold=0}

// Bots look for the open corner, but like people they don't always find it.
function botAim(p,D,w=1){if(Math.random()<AI.pick[D])return goalAim(p,AI.aim[D]*w);const s=atkDir(p.team),[dx,dz]=norm(rnd(2.3,-2.3)-M.puck.x,s*GL-M.puck.z);return[dx,dz]}
// How good a shot from here would be, 0..1.
function xg(x,z,team){const s=atkDir(team),dz=(s*GL-z)*s;if(dz<1.2)return 0;const d=hyp(x,dz),a=Math.atan2(Math.abs(x),dz);return cl(1.12-d/(M.gs.length?18:26),0,1)*cl(1.3-a*.8,.05,1)}
function shotLane(p){const s=atkDir(p.team);let o=9;for(const e of enemies(p)){const t=(e.z-p.z)/((s*GL-p.z)||1);if(t>0&&t<1)o=Math.min(o,Math.abs(p.x*(1-t)-e.x))}return o}
const space=(x,z,list)=>{let d=9;for(const e of list)d=Math.min(d,hyp(e.x-x,e.z-z));return d};

// Who does what. People are counted too, so bots fill in around them.
function roleOf(p,team,k){const eta=q=>hyp(q.x-k.x-k.vx*.25,q.z-k.z-k.vz*.25)/q.h.spd-(q.ai.role===0?.12:0);
 const order=[...team].sort((a,b)=>eta(a)-eta(b));let r=order.indexOf(p);
 if(r===1&&!order[0].bot&&hyp(order[0].x-k.x,order[0].z-k.z)>5)r=0; // the person nearest isn't going: help out
 return r}
function think(p,dt){const k=M.puck,D=p.D??M.cfg.diff,ai=p.ai,holder=k.h>=0?M.ps[k.h]:null;
 if(p.in.hold)windUp(p,D);
 p.th-=dt;
 if(p.th<=0){p.th=AI.think[D]*rnd(1.25,.75);
  p.in.sp=0;if(holder!==p){p.in.hold=0;ai.carry=0}
  if(holder===p)withPuck(p,D);
  else if(holder&&holder.team===p.team)support(p,holder,D);
  else defend(p,holder,D);
  ai.x=cl(ai.x,-HW+1,HW-1);ai.z=cl(ai.z,-HL+1,HL-1)}
 steer(p,D)}
function windUp(p,D){const foe=near(p,enemies(p),2.2);if(M.puck.h!==p.i){p.in.hold=0;return}
 if(!p.ai.fk){p.ai.fk=Math.random()<[.02,.06,.16,.26][D]?1:2}
 if(p.ai.fk===1&&p.ch>.5&&hyp(p.x,atkDir(p.team)*GL-p.z)<9){p.ai.fk=0;act(p,{t:'fake'});p.in.hold=0;return}
 const a=goalAim(p);p.in.ax=a[0];p.in.az=a[1];
 if(p.ch>=p.ai.rel||(foe&&p.ch>.35&&p.ch<.8&&Math.random()<.06)){const b=botAim(p,D);p.spin=0;act(p,{t:'shot',x:b[0],z:b[1],hi:Math.random()<[.1,.2,.35,.5][D]});p.in.hold=0;p.ai.fk=0}}
function withPuck(p,D){const s=atkDir(p.team),ai=p.ai,es=enemies(p),ms=mates(p),n=()=>AI.noise[D]*gauss(),foe=near(p,es,4.2),fd=foe?hyp(foe.x-p.x,foe.z-p.z):9,ahead=(s*GL-p.z)*s,g=M.gs.find(q=>q.team!==p.team);
 ai.carry=(ai.carry||0)+p.th;
 const blocked=shotLane(p)<.8,here=xg(p.x,p.z,p.team)*(blocked?.35:1);
 if(p.sup>=1&&here>.3&&!blocked){const a=botAim(p,D);return act(p,{t:'super',x:a[0],z:a[1],hi:D>1})}
 // one-timer
 if(p.rec<.45&&here>.28&&Math.random()<[.3,.5,.75,.92][D]){const a=botAim(p,D,1.4);return act(p,{t:'shot',x:a[0],z:a[1]})}
 // pass: look for a mate in a better spot than me
 let best=null,bv=-9;for(const q of ms){const d=hyp(q.x-p.x,q.z-p.z),ln=lane(p,q);if(d<3||d>28)continue;let v=xg(q.x+q.vx*.4,q.z+q.vz*.4,p.team)+(g?cl(Math.abs(q.x-g.x)-1,0,4)*.07:0)+(q.z-p.z)*s*.012;
  v+=ln<1.3?-.7:ln<2.2?-.22:.06;v+=cl(space(q.x,q.z,es)-2,-1,2)*.08;if(q.call>0)v+=.35;if(v>bv){bv=v;best=q}}
 const press=fd<3?.3:fd<4.2?.12:0;
 if(best&&p.got>[.7,.6,.5,.45][D]){const mine=here+cl(ahead>8?space(p.x,p.z+s*3,es)-2:0,-1,2)*.06+.16;if(bv+press+n()*.6>mine+.22||(fd<2.6&&lane(p,best)>1.6&&Math.random()<[.06,.1,.14,.16][D])){p.in.hold=0;return doPass(p,best)}}
 // shoot
 if(!p.in.hold&&ahead>1.5&&(here+n()*.6>(M.gs.length?.35:.22)||(ai.carry>6&&ahead<GL&&!blocked))){
  if(hyp(p.x,ahead)<5.5&&fd<3.5){const a=botAim(p,D,1.5);return act(p,{t:'shot',x:a[0],z:a[1]})}
  p.in.hold=1;ai.rel=cl(.98+AI.wind[D]*gauss(),.3,1.6);ai.carry=0}
 // beat the man
 if(foe&&fd<3&&p.sta>=DEKE&&!p.gas&&!p.in.hold&&((foe.x-p.x)*p.vx+(foe.z-p.z)*p.vz>0||foe.pk>0)&&Math.random()<(foe.pk>0?AI.deke[D]:AI.deke[D]*.45)){const side=(p.x>=foe.x?1:-1)*(Math.abs(p.x)>HW-4?-1:1),[vx,vz,sp]=norm(p.vx,p.vz);
  if(D>1&&sp>6&&fd<2.4&&Math.random()<.3)[p.in.mx,p.in.mz]=norm(-vx-vz*side*.35,-vz+vx*side*.35); // spin away from him
  else[p.in.mx,p.in.mz]=norm(side,s*.8);act(p,{t:'deke'})}
 p.in.sp=!p.in.hold&&p.sta>(ai.run?.35:1)&&ahead>7&&space(p.x,p.z+s*5,es)>3.2?1:0;ai.run=p.in.sp; // open ice: go
 // behind the net: come out front
 if(ahead<1.5){ai.x=(p.x>=0?1:-1)*8;ai.z=s*(GL-(Math.abs(p.x)>5?7:-3));return}
 // skate into open ice: try headings around the line to the net
 const gx=ahead>14?cl(p.x,-9,9):cl(p.x*.5,-3,3),base=Math.atan2(gx-p.x,s*(GL-4)-p.z);let ba=base,bs=-99;
 for(let i=-4;i<=4;i++){const a=base+i*.33,x=p.x+Math.sin(a)*5,z=p.z+Math.cos(a)*5;let v=Math.min(space(x,z,es),space(p.x+Math.sin(a)*2.5,p.z+Math.cos(a)*2.5,es),5)*.9-Math.abs(i)*.42+n()*2;if(Math.abs(x)>HW-1.5)v-=2;if(Math.abs(z)>GL-1.5)v-=2;if(v>bs){bs=v;ba=a}}
 ai.x=p.x+Math.sin(ba)*5;ai.z=p.z+Math.cos(ba)*5}
// Team has the puck: find open ice with a clear passing lane, spread from teammates, threaten the net.
function support(p,h,D){const s=atkDir(p.team),es=enemies(p),ms=mates(p),ai=p.ai;
 const bots=M.ps.filter(q=>q.team===p.team&&q!==h&&!q.out).sort((a,b)=>b.z*s-a.z*s||a.i-b.i),safe=bots.length>1&&bots[bots.length-1]===p;
 let bs=-99,bx=p.x,bz=p.z;
 const cand=(x,z)=>{x=cl(x,-HW+2,HW-2);z=cl(z,-GL+2.5,GL-2.5);const q={x,z},d=hyp(x-h.x,z-h.z);
  let v=Math.min(lane(h,q),3.5)*.8+Math.min(space(x,z,es),5)*.35+(safe?0:xg(x,z,p.team)*3.2)-Math.abs(d-10)*.08-hyp(x-p.x,z-p.z)*.07+Math.min(space(x,z,ms),7)*.35+AI.noise[D]*gauss()*1.5;
  if(safe)v-=Math.abs(z*s-cl(h.z*s-7,-14,9))*.45;if(v>bs){bs=v;bx=x;bz=z}};
 cand(p.x,p.z);const N=[5,7,9,11][D];for(let i=0;i<N;i++){const a=i/N*TAU+rnd(.5);cand(p.x+Math.sin(a)*rnd(9,3),p.z+Math.cos(a)*rnd(9,3))}
 if(!safe){cand((h.x>0?-1:1)*4,s*(GL-6));cand((h.x>0?-1:1)*8,h.z+s*6);if(M.puck.sh>0){bx=cl(M.puck.x,-3,3);bz=s*(GL-4.5)}}
 ai.x=bx;ai.z=bz;ai.role=3}
// Puck is loose or theirs: one attacks it, one covers the dangerous man, one protects the middle.
function defend(p,holder,D){const k=M.puck,s=atkDir(p.team),own=-s,ai=p.ai,es=enemies(p),ms=mates(p),r=roleOf(p,[p,...ms],k);ai.role=r;
 const mine=k.tgt===p.i&&k.pass===p.team,shotOn=k.sh>0&&k.h<0;
 if(shotOn&&k.last>=0&&M.ps[k.last].team===p.team&&Math.abs(p.z-s*GL)<14){ai.x=cl(-k.x*.3+(p.i%2?2:-2),-3.5,3.5);ai.z=s*(GL-4.2);if(!mine&&r)return} // crash for rebounds
 if(r===0||mine){const d=hyp(k.x-p.x,k.z-p.z);
  if(!holder){const t=cl(d/(p.h.spd+4),0,.9);ai.x=k.x+k.vx*t*.8;ai.z=k.z+k.vz*t*.8;p.in.sp=d>4&&d<18&&p.sta>.7?1:0;return}
  // stay goal-side, close the gap, poke when the puck is in reach and he isn't mid-deke
  const gap=d>5?2.6:1.1,[gx,gz]=norm(-holder.x,own*GL-holder.z);ai.x=holder.x+holder.vx*[.12,.22,.34,.42][D]+gx*gap;ai.z=holder.z+holder.vz*[.12,.22,.3,.36][D]+gz*gap;
  if((holder.z-p.z)*own>1.5&&d>3){ai.x=holder.x*.6;ai.z=holder.z+own*4;p.in.sp=p.sta>.2?1:0} // beaten: race back
  if(d<2.7&&p.pkcd<=0&&p.slow<=0&&holder.got>.4){const[ux,uz]=norm(k.x-p.x,k.z-p.z),read=D<2||holder.dk<=0;if(read&&ux*p.fx+uz*p.fz>.72&&Math.random()<AI.poke[D])act(p,{t:'poke'});}
  {const[hx,hz,hd]=norm(holder.x-p.x,holder.z-p.z);if(hd<2.2&&p.pkcd<=0&&p.slow<=0&&holder.got>.4&&holder.dk<=0&&hx*p.fx+hz*p.fz>.7&&Math.random()<AI.poke[D]*.8)act(p,{t:'poke'})}
  return}
 const threats=es.filter(e=>e!==holder).sort((a,b)=>xg(b.x,b.z,b.team)-xg(a.x,a.z,a.team)||b.z*own-a.z*own),m=threats[(r-1)%Math.max(1,threats.length)];
 if(m&&(r===1||m.z*own>4)){const src=holder||k,t=r===1?.3:.4;ai.x=m.x+(src.x-m.x)*t;ai.z=m.z+(src.z-m.z)*t*.6+own*1.5}
 else{ai.x=k.x*.4;ai.z=own*cl(k.z*own-9,-9,8)}
 const lim=GL-7.5;if(ai.z*own>lim){ai.z=own*lim;if(Math.abs(ai.x)<3.5)ai.x=(ai.x>=0?1:-1)*3.5}}
function steer(p,D){const ai=p.ai;let[mx,mz,l]=norm(ai.x-p.x,ai.z-p.z);
 for(const q of mates(p)){const[ax,az,d]=norm(p.x-q.x,p.z-q.z);if(d<2.6){mx+=ax*.5;mz+=az*.5}}
 const nz=Math.abs(p.z);if(Math.abs(p.x)<GW+1.3&&nz>GL-1.4&&nz<GL+GD+1.3&&Math.sign(p.z)*(ai.z-p.z)*(nz>GL+1?-1:1)>.5)mx+=(p.x>=0?1:-1)*1.6;
 for(const o of M.obs){const[ax,az,d]=norm(p.x-o[0],p.z-o[1]);if(d<o[2]+1.6&&mx*ax+mz*az<0){mx+=-az*.9;mz+=ax*.9}}
 const n=norm(mx,mz),sp=Math.min(1,l/1.4)*AI.speed[D];if(p.dk<=0){p.in.mx=n[0]*sp;p.in.mz=n[1]*sp}}
