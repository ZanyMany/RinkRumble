// ===== PLAYING A MATCH: drawing, camera, input, HUD =====
const ov=$('ov'),o2=ov.getContext('2d'),coarse=matchMedia('(pointer:coarse)').matches;
const stk={L:null,R:null,P:null,U:null,D:null},keys={};
let mode='home',last=null,me=null,flip=1,paused=false,net=null,holdM=false,touch=coarse,mouse=null,queue=[];
let W=1,H=1,dpr=1,rot=false,quality=2;
function resize(){if(document.activeElement&&document.activeElement.tagName==='INPUT'&&document.activeElement.type!=='range'&&coarse)return;
 const iw=innerWidth||1,ih=innerHeight||1,st=$('stage').style,was=W+'x'+H+rot;rot=coarse&&ih>iw;W=rot?ih:iw;H=rot?iw:ih;st.width=W+'px';st.height=H+'px';st.transform=rot?'translate('+iw+'px,0) rotate(90deg)':'none';
 $('stage').classList.toggle('short',H<470);dpr=Math.min(devicePixelRatio||1,2);ren.setPixelRatio(Math.min(dpr,[1,1.35,2][quality]));ren.setSize(W,H,false);ov.width=W*dpr;ov.height=H*dpr;cam.aspect=W/H;cam.updateProjectionMatrix();if(was!==W+'x'+H+rot)for(const k in stk)stk[k]=null} // only drop touches when the screen really changed
function setQuality(q){quality=q;sun.castShadow=q>0;resize()}
const pt=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
// ----- scene for this match -----
let grp=new T.Group(),views=[],gviews=[],obV=[],floats=[],shake=0,hype=0,camX=0,camZ=0;sc.add(grp);
const myTeam=()=>me?me.team:0,myCol=()=>JERSEYS[look.jersey]||JERSEYS[0],tcol=t=>t===myTeam()?myCol():RED,css=c=>'#'+c.toString(16).padStart(6,'0');
const NUMS=[11,4,88,29,9,17];
function buildScene(){sc.remove(grp);dispose(grp);grp=new T.Group();sc.add(grp);views=[];gviews=[];floats=[];tpos=[];flip=myTeam()===1?-1:1;clearMarks();
 poleM[0].color.setHex(tcol(1));poleM[1].color.setHex(tcol(0));trim.material.color.setHex(myCol());ice.material.map=iceFor(M.cfg.map);ice.material.needsUpdate=true;
 $('stage').style.setProperty('--b',css(myCol()));
 for(const p of M.ps)addView(p);for(const g of M.gs)addGoalie(g);
 puckM.scale.setScalar(M.cfg.puck===1?2.1:1);
 obV=M.obs.map(o=>{const g=new T.Group();if(M.cfg.map===1){part(g,'c',0xff4b55,0,.5,0,o[2],1,o[2],1);part(g,'c',0xffffff,0,.6,0,o[2]*1.03,.28,o[2]*1.03);part(g,'s',0xffd028,0,1,0,o[2]*.6,.35,o[2]*.6)}else{part(g,'s',0x7f93a8,0,.3,0,o[2],1.1,o[2],1);part(g,'s',0xffffff,0,.85,0,o[2]*.75,.6,o[2]*.75)}bake(g);g.position.set(o[0],0,o[1]);grp.add(g);return g});
 camX=me?me.x:0;camZ=me?me.z:0}
function addView(p){const v=makeHero(p.c,tcol(p.team),0,p.k,NUMS[p.c]+(p.team?1:0));v.userData.s=p.c===1?1.15:1;v.scale.setScalar(v.userData.s);const r=new T.Mesh(new T.RingGeometry(.85,1.08,30),new T.MeshBasicMaterial({color:p.me?0x4dff88:tcol(p.team),transparent:true,opacity:.85,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=.05;grp.add(v,r);views[p.i]={v,r,ph:rnd(6),mk:0,a:Math.atan2(p.fx,p.fz),hop:0,pk:0,st0:v.userData.st.position.z}}
function addGoalie(g){const v=makeHero(0,tcol(g.team),1,[0,0],31);v.scale.setScalar(1.14);grp.add(v);gviews.push({v,dn:0})}
const ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
function drawMatch(dt,t){const k=M.puck;
 for(const p of M.ps){const q=views[p.i];if(!q)continue;const{v,r}=q,u=v.userData;v.visible=r.visible=!p.out;if(p.out)continue;
  const sp=hyp(p.vx,p.vz),fwd=p.vx*p.fx+p.vz*p.fz,side=p.vx*p.fz-p.vz*p.fx,fast=cl(sp/9,0,1.2),a=Math.atan2(p.fx,p.fz),turn=((a-q.a+Math.PI*3)%TAU)-Math.PI;q.a=a;q.tn=ease(q.tn||0,cl(turn/Math.max(dt,.004)*.05,-.4,.4),8,dt);
  v.position.set(p.x,0,p.z);r.position.x=p.x;r.position.z=p.z;v.rotation.y=a;
  q.ph+=dt*(2.2+sp*.85)*(fwd<-1?-1:1);const s=Math.sin(q.ph),push=p.burst>0?1.35:1,party=M.ph==='goal'&&M.lastGoal===p.team;
  // stride: legs push out and back, body rolls over the gliding skate
  u.legs[0].rotation.x=s*.8*fast*push;u.legs[1].rotation.x=-s*.8*fast*push;u.legs[0].rotation.z=-Math.max(0,s)*.4*fast-.06;u.legs[1].rotation.z=Math.max(0,-s)*.4*fast+.06;
  const stop=sp>3.5&&fwd<sp*.3&&!p.back;
  // moves read from the body: a juke leans hard into the new line, a spin leans out of the circle, a whiff stumbles, a beaten defender wobbles
  const spinning=p.spn>0,juking=p.dk>0&&!spinning;q.pk=ease(q.pk,p.pk>0?1:0,p.pk>0?40:9,dt);
  let rx=q.pk>.05?.25+q.pk*.45:spinning?.3:juking?.3:p.cut>0||stop?-.28:p.back?.06:.1+fast*.24,rz=s*.1*fast-q.tn-cl(side*(juking?.075:.02),juking?-.6:-.2,juking?.6:.2)+(spinning?(p.sd||1)*.32:0)+(p.wf>0?Math.sin(p.wf*28)*p.wf*.9:p.slow>.4?Math.sin(t*18)*.2:0),ry=p.ch>0?-Math.min(.75,p.ch*.75):p.sw>0?Math.sin((.3-p.sw)*10)*.7:0,y=Math.abs(s)*.05*fast-(p.ch>0?.06:0)-(spinning||p.cut>0?.08:0);
  if(party){y+=Math.abs(Math.sin(t*8+p.i))*.5;rx=-.15;rz=Math.sin(t*8+p.i)*.15}
  if(M.ph==='end'&&M.win===p.team)y+=Math.abs(Math.sin(t*7+p.i))*.4;
  u.b.rotation.set(ease(u.b.rotation.x,rx,14,dt),ry,ease(u.b.rotation.z,rz,14,dt));u.b.position.y=y+(sp<1?Math.sin(t*2.4+p.i)*.025:0);
  // the stick: winds back for a shot, stickhandles while carrying, follows the puck across on a juke, thrusts out flat on a poke
  u.st.rotation.y=q.pk>.05?-.55*q.pk:p.sw>0?Math.sin(p.sw*18)*1.4:p.ch>0?-Math.min(1.3,p.ch*1.3):k.h===p.i?(juking?cl(-side*.08,-.7,.7):0)+Math.sin(t*(6+sp*.45))*.16:0;
  u.st.rotation.x=party?-1.9:q.pk>.05?-.15+q.pk*.6:-.15-(p.ch>0?Math.min(.9,p.ch*.8):0)+(p.rcv>0?p.rcv*1.2:0);u.st.position.z=q.st0+q.pk*.85;u.h.rotation.x=-u.b.rotation.x*.6;u.h.rotation.y=ease(u.h.rotation.y,cl(((Math.atan2(k.x-p.x,k.z-p.z)-a+Math.PI*3)%TAU)-Math.PI,-.8,.8)-ry,6,dt);
  if(sp>4){q.mk+=sp*dt;if(q.mk>1.1){q.mk=0;const va=Math.atan2(p.vx,p.vz),o=s>0?.28:-.28;mark(p.x+Math.cos(va)*o,p.z-Math.sin(va)*o,va+(s>0?.14:-.14),1.15)}}
  if(stop&&Math.random()<dt*60)spark(p.x+p.vx*.05,.12,p.z+p.vz*.05,2,3.2,[0xffffff,0xdff3ff],.4,.8);
  else if(sp>8&&Math.random()<dt*7)spark(p.x-p.fx*.5,.1,p.z-p.fz*.5,1,2,[0xffffff],.35,.6);
  if(spinning&&Math.random()<dt*50){const a=Math.atan2(p.fx,p.fz);spark(p.x-Math.sin(a)*.6,.12,p.z-Math.cos(a)*.6,1,2.4,[0xffffff,0xdff3ff],.4,.7)}
  else if(juking&&Math.random()<dt*40)spark(p.x-p.vx*.04,.12,p.z-p.vz*.04,1,2.6,[0xffffff,0xdff3ff],.4,.7);
  else if(p.burst>0&&Math.random()<dt*30)spark(p.x,.2,p.z,1,3,[0xffffff,0x9be7ff],.45);
  if(p.cut>0&&Math.random()<dt*70)spark(p.x+p.vx*.06,.12,p.z+p.vz*.06,2,3.6,[0xffffff,0xdff3ff],.45,.9)}
 M.gs.forEach((g,i)=>{const q=gviews[i];if(!q)return;const v=q.v,u=v.userData,home=g.team===0?Math.PI:0,near=hyp(k.x-g.x,k.z-g.z)<9&&k.h<0&&hyp(k.vx,k.vz)>14;v.visible=true;
  q.dn=ease(q.dn,g.dn>0||near?1:0,g.dn>0||near?18:5,dt);v.position.set(g.x,-.18*q.dn,g.z);
  const look2=Math.atan2(k.x-g.x,k.z-g.z),d=((look2-home+Math.PI*3)%TAU)-Math.PI;v.rotation.y=ease(v.rotation.y||home,home+cl(d,-.9,.9),9,dt);
  u.b.rotation.x=.16;u.b.rotation.z=cl((g.team===0?1:-1)*g.vx*.06,-.45,.45);for(const s of[0,1]){u.legs[s].rotation.z=(s?1:-1)*(.12+q.dn*.95);u.legs[s].rotation.x=0}u.st.rotation.x=-.15-q.dn*.25});
 for(let i=M.gs.length;i<gviews.length;i++)gviews[i].v.visible=false;
 bigT=k.h>=0?0:Math.max(0,bigT-dt);puckM.scale.setScalar((M.cfg.puck===1?2.1:1)*(bigT>0?1.9:1));puckM.visible=true;puckM.position.set(k.x,k.y||0,k.z);puckM.children[1].position.y=.04-(k.y||0);puckM.children[0].rotation.y+=dt*hyp(k.vx,k.vz)*.5;
 tpos.unshift([k.x,k.z,k.y||0]);if(tpos.length>TR)tpos.pop();const fast=k.h<0&&hyp(k.vx,k.vz)>11;trail.forEach((m,i)=>{m.visible=fast&&!!tpos[i];if(m.visible){m.position.set(tpos[i][0],.06+tpos[i][2],tpos[i][1]);m.material.color.setHex(k.hot>0?0xff8c1a:0x37b6ff)}});
 if(k.hot>0&&!paused)spark(k.x,.3+(k.y||0),k.z,2,3,[0xffd028,0xff6a1a],.4);
 for(const n of netG){n.userData.t=Math.max(0,n.userData.t-dt*2.2);const b=n.userData.t;n.scale.set(1+Math.sin(b*16)*b*.05,1-Math.sin(b*16)*b*.04,1+Math.sin(b*14)*b*.22)}
 tgs.forEach((g,i)=>{g.visible=!!M.dr&&M.cfg.mode==='snipe';const on=M.dr&&M.dr.tg===i;g.children[0].material.color.setHex(on?0xff4b55:0x5b6d85);g.scale.setScalar(on?1+Math.sin(t*7)*.12:.6)});
 passR.visible=false;if(me&&k.h===me.i&&M.ph==='play'&&!M.so){const s=stk.P,d=s?hyp(s.x-s.ox,s.y-s.oy):0,w=d>18?s2w((s.x-s.ox)/d,(s.y-s.oy)/d):null,b=w?bestPass(me,w[0],w[1]):bestPass(me);if(b){passR.visible=true;passR.position.x=b.q.x;passR.position.z=b.q.z;passR.scale.setScalar(1+Math.sin(t*6)*.06)}}
 obV.forEach(o=>{const s=1+(o.userData.b>0?(o.userData.b-=dt*3)*.3:0);o.scale.set(s,1,s)})}
function drawFx(dt){for(let i=0;i<PN;i++){const p=pa[i];if(p.l>0){p.l-=dt;p.vy-=16*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(.05,p.y+p.vy*dt);dm.position.set(p.x,p.y,p.z);dm.rotation.set(p.l*9,p.l*7,0);dm.scale.setScalar(Math.max(.01,p.s*Math.min(1,p.l/p.m*1.6)))}else{dm.position.set(0,-50,0);dm.scale.setScalar(.001)}dm.updateMatrix();pm.setMatrixAt(i,dm.matrix)}pm.instanceMatrix.needsUpdate=true;
 for(let i=booms.length-1;i>=0;i--){const b=booms[i],u=b.userData;u.t+=dt*2.6;const s=u.r*(1-Math.pow(1-Math.min(1,u.t),3));b.scale.set(s,s,1);b.material.opacity=1-u.t;if(u.t>=1){sc.remove(b);b.geometry.dispose();b.material.dispose();booms.splice(i,1)}}}
// Keeps you and the puck in the clear middle of the screen, between the thumb controls, and pulls back when you're far apart.
let camK=1,viewKey='';
function doCam(dt,snap){const tan=Math.tan(cam.fov*Math.PI/360),z=[.86,1,1.18][set.zoom]??1,d0=Math.max(18.5*z/2/tan,24*z/2/(tan*cam.aspect)),k=replay?replay.k:M.puck,f=!replay&&me&&!me.out?me:k,mine=M.puck.h===f.i;
 let gx=k.x-f.x,gz=k.z-f.z,tx=f.x+gx*.45,tz=f.z+gz*.45-(mine?flip*(atkDir(myTeam())*f.z>8?4.5:2.5):0),want=1;
 if(M.so){const p=M.ps.find(p=>!p.out);tz=p.z*.7+atkDir(p.team)*GL*.3;tx=p.x*.7;gx=gz=0}if(M.ph==='goal'&&!M.dr){tz=k.z;tx=k.x;want=replay?.78:.9}
 else want=cl(Math.max(Math.abs(gz)*.55/(d0*tan*cam.aspect*(touch?.5:.66)),Math.abs(gx)*.55/(d0*tan/.8*.55)),1,1.4);
 camK=snap?1:ease(camK,want,2.4,dt);const d=d0*camK;tx=cl(tx,-HW+4,HW-4);tz=cl(tz,-HL+6,HL-6);const e=snap?1:1-Math.exp(-5.5*dt);camX+=(tx-camX)*e;camZ+=(tz-camZ)*e;
 const s=set.shake?shake*.6:0;shake=Math.max(0,shake-dt*2.4);const jx=rnd(s,-s)*.4,jz=rnd(s,-s)*.4;
 const ox=touch?Math.round(W*.045):0,key=W+'x'+H+ox;if(viewKey!==key||!cam.view||!cam.view.enabled){viewKey=key;cam.setViewOffset(W,H,ox,touch?-Math.round(H*.02):-Math.round(H*.03),W,H)}
 cam.position.set(camX+jx+flip*d*.6,d*.8,camZ+jz);cam.lookAt(camX+jx,0,camZ+jz);cam.updateMatrixWorld();sc.fog.near=d+24;sc.fog.far=d+64;
 sun.position.set(camX+flip*-6,26,camZ+9);sun.target.position.set(camX,0,camZ)}
// ----- goal replays: the last couple of seconds, slowed down -----
let rec=[],replay=null,rpT=0;
function record(){const k=M.puck;rec.push({t:M.t,k:{x:k.x,z:k.z,y:k.y,vx:k.vx,vz:k.vz,h:k.h,hot:k.hot,sh:k.sh},p:M.ps.map(p=>({x:p.x,z:p.z,fx:p.fx,fz:p.fz,vx:p.vx,vz:p.vz,ch:p.ch,sw:p.sw,dk:p.dk,pk:p.pk,slow:p.slow,spr:p.spr})),g:M.gs.map(g=>({x:g.x,z:g.z,vx:g.vx,dn:g.dn}))});while(rec.length>2&&M.t-rec[0].t>2.1)rec.shift()}
const canReplay=()=>set.replay&&!net&&!M.cfg.free&&!M.dr&&!M.so;
function stepReplay(dt){if(M.ph!=='goal'||!rec.length||!canReplay()){replay=null;rpT=0;if(M.ph!=='goal'&&M.ph!=='play')rec=[];return}
 rpT+=dt;if(rpT<1.5)return;const t=rec[0].t+(rpT-1.5)*.62;let i=rec.findIndex(r=>r.t>=t);if(i<0){i=rec.length-1;if(rpT-1.5>(rec[i].t-rec[0].t)/.62+.5)M.pt=0}replay=rec[i]}
function asReplay(fn){if(!replay)return fn();const live=[],put=(o,v)=>{const s={};for(const q in v){s[q]=o[q];o[q]=v[q]}live.push([o,s])};put(M.puck,replay.k);M.ps.forEach((p,i)=>replay.p[i]&&put(p,replay.p[i]));M.gs.forEach((g,i)=>replay.g[i]&&put(g,replay.g[i]));const ph=M.ph;M.ph='play';try{fn()}finally{M.ph=ph;for(const[o,s]of live)Object.assign(o,s)}}
const skipReplay=()=>{if(replay&&M)M.pt=0};ov.addEventListener('pointerdown',skipReplay);
const pv=new T.Vector3();function proj(x,y,z){pv.set(x,y,z).project(cam);return[(pv.x*.5+.5)*W,(-pv.y*.5+.5)*H]}
// ----- what happens on screen and in your ears when the simulation reports something -----
let toastT;function toast(a,b='',c='#fff',ms=1300){const t=$('toast');t.textContent=a;if(b){const s=document.createElement('small');s.textContent=b;t.append(s)}t.style.color=c;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)}
const pop=(o,s,c='#ffd028')=>floats.push({x:o.x,z:o.z,t:0,s,c}),SOFT='#8fc7ff',HARD='#ff8088';
let bigT=0;
const EV={
 press(i,j){const p=M.ps[i],h=M.ps[j];if(!p||!h)return;sfx.thud(.5);sfx.poke();spark(h.x,.5,h.z,6,4,[0x37d5ff,0xffffff],.35);if(p===me)pop(h,'Shielded: poke again!','#37d5ff');else if(h===me)pop(me,'Under pressure','#ff8088')},
 gassed(i){if(M.ps[i]===me){pop(me,'Out of energy','#ff8088');tone(260,150,.25,.08)}},
 armed(i){if(M.ps[i]===me){pop(me,'Fake ready','#4dff88');tone(700,1050,.1,.07)}},
 super(i){if(M.ps[i]===me){pop(me,'Super ready!');sfx.unlock()}},
 shot(i,kind,v){const p=M.ps[i];if(!p)return;p.sw=.3;const hot=kind===1||kind===2||kind===4;if(kind===4){bigT=1.1;shake=.6;tone(70,35,.6,.35,'sine');crowdSwell(.6)}if(kind===3)sfx.pass();else if(kind===2)sfx.onet();else if(hot)sfx.perfect();else v>27?sfx.slap(v/45):sfx.wrist(v/30);if(kind!==3){const[ox,oy]=[p.fx,p.fz];mark(M.puck.x-ox*.4,M.puck.z-oy*.4,Math.atan2(ox,oy),.9)}
  spark(p.x+p.fx,.2,p.z+p.fz,hot?14:5,hot?7:4,hot?[0xffd028,0xff8c1a]:[0xffffff],.4);if(hot){shake=Math.max(shake,.35);if(kind!==4&&p===me)pop(p,kind===1?'Perfect!':'One-timer!')}if(p===me&&!M.cfg.free){if(kind===1)tally('perfect')}},
 deke(i){const p=M.ps[i];if(!p)return;spark(p.x,.15,p.z,8,4,[0xffffff,0x9be7ff],.45)},
 poke(i){sfx.poke()},
 whiff(i){const p=M.ps[i];if(!p)return;sfx.whiff();spark(p.x+p.fx*1.6,.1,p.z+p.fz*1.6,4,2.2,[0xffffff,0xdff3ff],.35,.6)},
 stop(i){const p=M.ps[i];if(!p)return;sfx.scrape(p===me?1:.5);spark(p.x+p.vx*.08,.12,p.z+p.vz*.08,12,4.5,[0xffffff,0xdff3ff],.5,.9)},
 deked(i){if(M.ps[i])pop(M.ps[i],'Deked!');tone(700,300,.2,.08)},
 wall(v,glass){sfx.board(cl(v/40,0,1),glass);if(v>20)spark(M.puck.x,.4,M.puck.z,5,4,[0xffffff],.3)},
 board(i,v){sfx.thud(cl(v/14,0,1))},bump2(a,b,v){sfx.thud(cl(v/18,0,1));const p=M.ps[a];if(p)spark(p.x,.5,p.z,6,4,[0xffffff],.35);if(M.ps[a]===me||M.ps[b]===me)shake=Math.max(shake,.15)},
 net(){hiss(500,.1,.12);ripple(.5)},post(){sfx.post();pop(M.puck,'Post!','#fff');spark(M.puck.x,1,M.puck.z,8,5,[0xffd028,0xffffff],.4);shake=Math.max(shake,.2)},
 bump(j){tone(400,900,.12,.12);if(obV[j])obV[j].userData.b=1;spark(M.puck.x,.4,M.puck.z,6,5,[0xffd028],.4)},
 save(t,i,v=20){pop(M.puck,'Save!',t===myTeam()?SOFT:HARD);sfx.save(cl(v/45,0,1));spark(M.puck.x,.6,M.puck.z,10,5,[0xffffff],.4)},
 block(i){if(M.ps[i]===me)pop(M.ps[i],'Block','#fff');sfx.thud(.8)},steal(i){const p=M.ps[i];if(p){pop(p,'Steal!',p.team===myTeam()?'#ffd028':HARD);spark(M.puck.x,.2,M.puck.z,8,4,[0xffffff,0xffd028],.35);if(p===me||M.ps[M.puck.prev]===me)shake=Math.max(shake,.12)}sfx.steal();if(M.ps[i]===me&&!M.cfg.free)tally('tk')},int(i){if(M.ps[i]===me)pop(M.ps[i],'Picked off!');if(M.ps[i]===me&&!M.cfg.free)tally('tk')},
 call(i){if(M.ps[i])pop(M.ps[i],'Pass!','#fff');tone(900,900,.07,.05,'sine')},pick(i,flip,v=0){const p=M.ps[i];if(!p)return;if(flip){boomRing(p.x,p.z,1.6,p.team===myTeam()?myCol():RED);if(p===me)tone(620,930,.08,.06,'sine')}sfx.catch(p===me?.9:cl(v/30,.15,.6));if(p===me)hint()},clear(){sfx.pass()},
 face(){if(!M.cfg.free)toast('Face-off',M.ot?'Next goal wins':'','#fff',1500)},go(){sfx.whistle();if(!M.cfg.free)toast('Go!','','#ffd028',700)},
 ot(){sfx.whistle();toast('Overtime','Next goal wins','#ffd028',2000)},nog(){toast('Empty nets!','Goalies are out','#ffd028',1800)},
 so(t){toast(t===myTeam()?'Your shot':'Their shot',t===myTeam()?'8 seconds':'','#fff',1200)},somiss(t){toast('No goal','',t===myTeam()?HARD:SOFT,900);swell=.3},
 drill(n,kind){if(n){toast('+'+n,M.cfg.mode==='onet'&&kind===2?'One-timer':M.dr.streak>=3?'Streak x'+M.dr.streak:'','#ffd028',700);tone(660,990,.15,.1)}else toast('Wrong spot','','#fff',600);ripple(1,-1)},
 move(i,id){const p=M.ps[i];if(!p)return;if(p===me||id===6)pop(p,MOVES[id]+(id===6||id===3?'!':''),p.team===myTeam()?'#ffd028':'#ff8088');if(id===6){shake=Math.max(shake,.25);swell=Math.max(swell,.5);tone(900,1400,.15,.07)}if(id===1)sfx.spin();if(id===0||id===6)sfx.juke();if(id===2)sfx.tock();if(id===3)hiss(1400,.1,.2);if(p===me){school(id);if(!M.cfg.free)tally('mv')}},
 goal(t,i,j,kind,mask=0){if(canReplay()&&rec.length>20)M.pt=1.5+(rec[rec.length-1].t-rec[0].t)/.62+.6;rpT=0;const mine=t===myTeam(),s=M.ps[i],as=M.ps[j];M.lastGoal=t;const how=MOVES.filter((n,q)=>mask>>q&1);toast(how.length>1?'Highlight!':'Goal!',(s?s.name:'')+(how.length?': '+how.join(' + '):as?' from '+as.name:''),mine?SOFT:HARD,2400);hype=3;shake=.8;sfx.horn();ripple(1,t===0?-1:1);const gz=t===0?-GL:GL;for(let q=-1;q<2;q++)spark(q*3,2.5,gz,34,11,[tcol(t),0xffd028,0xffffff],1.6,1.4);
  if(!M.cfg.free&&me){if(s===me){tally('g');if(kind===2)tally('otg');if(kind===1)tally('pg');if(me.g>=3)tally('hat')}if(as===me)tally('a')}},
 end(){if(!M.dr){sfx.buzzer();toast('Final','','#fff',1400)}endMatch()}};
const ripple=(v,s)=>{const n=netG[(s??Math.sign(M.puck.z))<0?0:1];n.userData.t=Math.max(n.userData.t,v)};
onEv=a=>{if(M&&M.ps.length&&EV[a[0]]&&Object.prototype.hasOwnProperty.call(EV,a[0]))EV[a[0]](...a.slice(1))};
// Move School: learn each skill by doing it
const SCHOOL=[[[0,6],'Juke: while skating with the puck, push the stick sideways and tap Deke','Juke: while skating with the puck, steer sideways and press Shift'],[[1],'Spin: pull the stick backward and tap Deke','Spin: steer backward and press Shift'],[[7],'Cutback: at full speed, flick the stick the opposite way','Cutback: at full speed, switch to the opposite direction'],[[3],'Fake: tap the green Fake button, then tap Shoot','Fake: press R, then left click'],[[4],'Curve: hold Shoot, then push the left stick up or down to bend the dots, let go','Curve: hold left click, then press W or S to bend the dots, let go'],[[5],'Top shelf: hold Shoot, drag toward the net to raise the dot, and score','Top shelf: point at the top of the net as you shoot (or hold Q), and score'],[[10],'Super: once the yellow button fills, drag it to aim and let go','Super: once it is charged, aim with the mouse and press F']];
function school(id){if(!M||M.sch===undefined||M.sch>=SCHOOL.length)return;if(SCHOOL[M.sch][0].includes(id)){M.sch++;sfx.unlock();toast('Nice!',M.sch<SCHOOL.length?'':'You know every move','#ffd028',1100)}}
// first-time tips, shown a couple of times and never again
let tips=store.get('tips',0)|0;function hint(){if(tips>=3||M.cfg.mode||net)return;tips++;store.set('tips',tips);msg(touch?['Hold Shoot and let go when the ring hits green. Drag up or down to pick a side of the net.','Green ring on a teammate: tap Pass to hit them.','Tap Deke to dodge a defender. Hold it to sprint.'][tips-1]:['Hold left click on the spot in the net you want, and let go in the green.','Green ring on a teammate: press Space to pass.','Tap Shift to dodge a defender. Hold it to sprint.'][tips-1],4500)}
// ----- input -----
function layout(){const r=cl(H*.125,42,62)*[.85,1,1.18][set.btn],x=W-22,y=H-20;return{atk:[x-r,y-r,r],pass:[x-r*2.95,y-r*.72,r*.72],deke:[x-r*2.25,y-r*2.2,r*.72],fake:[x-r*4.4,y-r*.6,r*.54],sup:[x-r*.7,y-r*2.85,r*.7],mv:[r+44,y-r-2,r*1.15]}}
// Aiming with your thumb, the way the rink sits on screen. Near the net, dragging up or down slides the dot to the
// top-of-screen or bottom-of-screen side of the net, and pushing toward the net lifts it. Anywhere else, the shot goes the way you drag.
const R0=48;
function thumb(s){const x=s.x-s.ox,y=s.y-s.oy,d=hyp(x,y);if(s.nm===undefined){if(!me||M.puck.h!==me.i)return[0,0,0];const a=(atkDir(me.team)*GL-M.puck.z)*atkDir(me.team);s.nm=a>1.2&&a<24}
 if(!s.nm)return d<16?[0,0,0]:[...s2w(x/d,y/d),0];
 if(d<12)return[0,0,0];const sd=atkDir(me.team),e=GW-.5,t=cl(y/R0,-1,1)*flip*e,f=Math.abs(t)<1.5?t:Math.sign(t)*Math.min(GW+2.55,1.5+(Math.abs(t)-1.5)*(GW+2.6-1.5)/(e-1.5)),n=norm(f-M.puck.x,sd*GL-M.puck.z);
 return[n[0],n[1],cl((x-8)/(R0*.8),0,1)]}
const aimHi=()=>{const s=stk.U||stk.R;return s?thumb(s)[2]:Math.max(keys[K.lift]?1:0,holdM?mouseAim()[2]:0)};
const s2w=(x,y)=>[y*flip,-x*flip];
const foeHas=()=>!!(M&&me&&M.puck.h>=0&&M.ps[M.puck.h]&&M.ps[M.puck.h].team!==me.team);
const within=(x,y,b,k=1.25)=>hyp(x-b[0],y-b[1])<b[2]*k;
ov.addEventListener('pointerdown',e=>{if(mode!=='match'||paused||!M)return;e.preventDefault();try{ov.setPointerCapture(e.pointerId)}catch(_){}const[x,y]=pt(e);
 if(e.pointerType==='mouse'){touch=false;mouse=[x,y];if(e.button===2){const d=mouseDir();queue.push({t:'pass',x:d[0],z:d[1]})}else if(e.button===0){if(foeHas())queue.push({t:'poke'});else holdM=true}return}
 touch=true;const L=layout();
 if(within(x,y,L.deke)){if(!stk.D)stk.D={id:e.pointerId,ox:x,oy:y,x,y,t:performance.now(),had:M.puck.h===(me&&me.i)};return}
 if(within(x,y,L.fake)){queue.push({t:'gadget'});return}
 if(within(x,y,L.sup)&&!stk.U){if(me&&me.sup>=1&&M.puck.h===me.i)stk.U={id:e.pointerId,ox:x,oy:y,x,y};return}
 if(within(x,y,L.pass)&&!stk.P){stk.P={id:e.pointerId,ox:x,oy:y,x,y};return}
 if(x<W*.5){if(!stk.L)stk.L={id:e.pointerId,ox:x,oy:y,x,y}}else if(!stk.R){stk.R={id:e.pointerId,ox:x,oy:y,x,y,pk:foeHas()};if(stk.R.pk)queue.push({t:'poke'})}});
ov.addEventListener('pointermove',e=>{const[x,y]=pt(e);if(e.pointerType==='mouse')mouse=[x,y];for(const k in stk){const s=stk[k];if(s&&s.id===e.pointerId){s.x=x;s.y=y;const d=hyp(s.x-s.ox,s.y-s.oy);if(k==='L'&&d>58){s.ox+=(s.x-s.ox)*(1-58/d);s.oy+=(s.y-s.oy)*(1-58/d)}}}});
function up(e,cancel){if(e.pointerType==='mouse'&&holdM&&e.button===0){const d=mouseAim();holdM=false;if(mode==='match'&&!cancel)queue.push({t:'shot',x:d[0],z:d[1],hi:Math.max(d[2],keys[K.lift]?1:0)})}
 for(const k in stk){const s=stk[k];if(s&&s.id===e.pointerId){const th=k==='R'||k==='U'?thumb(s):null;stk[k]=null;if(k==='L'||cancel||mode!=='match'||s.pk)continue;if(k==='D'){if(s.had&&performance.now()-s.t<TAP){const m=moveIn();queue.push({t:'deke',x:m[0],z:m[1]})}continue}const dx=s.x-s.ox,dy=s.y-s.oy,d=hyp(dx,dy),[wx,wz]=th||(d<18?[0,0]:s2w(dx/d,dy/d));queue.push({t:k==='P'?'pass':k==='U'?'super':'shot',x:wx,z:wz,hi:th?th[2]:0})}}}
ov.addEventListener('pointerup',e=>up(e));ov.addEventListener('pointercancel',e=>up(e,1));addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(!e.target.closest||!e.target.closest('.sheet,.mod'))e.preventDefault()},{passive:false});
const ray=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),0),hitv=new T.Vector3();
function mouseG(){if(!mouse||!me)return null;ray.setFromCamera({x:mouse[0]/W*2-1,y:-(mouse[1]/H)*2+1},cam);return ray.ray.intersectPlane(pl,hitv)}
function mouseDir(){const h=mouseG();return h?norm(h.x-me.x,h.z-me.z):[0,0,0]}
// Shooting with the mouse: put the cursor on the net where you want the puck, high or low. Off the net, it goes the way you point.
const gp=new T.Plane(new T.Vector3(0,0,1),0),hit2=new T.Vector3();
function mouseAim(){if(!mouse||!me)return[0,0,0];const k=M.puck,s=atkDir(me.team),ahead=(s*GL-k.z)*s;
 if(ahead>1&&ahead<28){ray.setFromCamera({x:mouse[0]/W*2-1,y:-(mouse[1]/H)*2+1},cam);gp.constant=-s*GL;const h=ray.ray.intersectPlane(gp,hit2);
  if(h&&Math.abs(h.x)<GW+1.6&&h.y>-.35&&h.y<GH+.9){const[dx,dz]=norm(h.x-k.x,s*GL-k.z);return[dx,dz,cl((h.y-1.05)/.45,0,1)]}} // upper half of the net or just over it: top shelf
 const g=mouseG();if(!g)return[0,0,0];const[dx,dz,d]=norm(g.x-k.x,g.z-k.z);return d>2.5?[dx,dz,0]:[...mouseDir().slice(0,2),0]}
// Deke button (or Shift): tap to deke, hold to sprint.
const TAP=190;let shT=0,shHad=false,holdK=false;
function sprintIn(){const now=performance.now(),s=stk.D;if(s)return!s.had||now-s.t>150?1:0;return shT&&(!shHad||now-shT>150)?1:0}
function holdIn(){const s=stk.R;if(s&&s.pk&&me&&M.puck.h===me.i)s.pk=false; // won the puck while pressing: the same press becomes a shot
 if(s&&!s.pk){const t=thumb(s);return[1,t[0],t[1]]}if(holdM){const d=mouseAim();return[1,d[0],d[1]]}if(holdK)return[1,0,0];return[0,0,0]}
function readIn(){const[x,z]=moveIn(),h=holdIn();Object.assign(me.in,{mx:x,mz:z,hold:h[0],ax:h[1],az:h[2],sp:sprintIn()})}
const K=set.keys,is=(e,k)=>e.code===K[k]||(k==='deke'&&K.deke==='ShiftLeft'&&e.code==='ShiftRight');
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.target.type!=='range')return;
 if(rebind){e.preventDefault();return rebind(e.code)}
 if(e.code==='Escape'){const b=document.querySelector('.scr.on [data-esc]')||(mode==='match'&&M&&M.ph!=='end'?$('pause'):null);if(b)b.click();return}
 if(mode!=='match'||!M){if(e.code==='Enter'&&$('home').classList.contains('on')&&e.target===document.body)$('play').click();return}
 if(!e.repeat&&!paused){if(is(e,'poke'))queue.push({t:'poke'});if(is(e,'shoot')){if(foeHas())queue.push({t:'poke'});else holdK=true}if(is(e,'deke')){if((holdM||holdK)&&me&&M.puck.h===me.i){queue.push({t:'fake'});holdM=holdK=false}else{shT=performance.now();shHad=!!me&&M.puck.h===me.i}}if(is(e,'pass'))queue.push({t:'pass',x:0,z:0});if(is(e,'gadget'))queue.push({t:'gadget'});if(is(e,'super')){const d=mouseAim();queue.push({t:'super',x:d[0],z:d[1],hi:Math.max(d[2],keys[K.lift]?1:0)});holdM=holdK=false}}
 keys[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault()});
addEventListener('keyup',e=>{delete keys[e.code];if(is(e,'shoot')&&holdK){holdK=false;if(mode==='match'&&!paused)queue.push({t:'shot',x:0,z:0,hi:keys[K.lift]?1:0})}if(is(e,'deke')&&shT){if(shHad&&mode==='match'&&!paused&&performance.now()-shT<TAP){const m=moveIn();queue.push({t:'deke',x:m[0],z:m[1]})}shT=0}});
const letGo=()=>{shT=0;for(const k in keys)delete keys[k];stk.L=stk.R=stk.P=stk.U=stk.D=null;holdM=holdK=false};addEventListener('blur',letGo);
document.addEventListener('visibilitychange',()=>{letGo();if(document.hidden&&mode==='match'&&M&&!net&&!paused&&M.ph!=='end')$('pause').click()});
function moveIn(){let x=0,y=0;if(stk.L){const dx=stk.L.x-stk.L.ox,dy=stk.L.y-stk.L.oy,d=hyp(dx,dy);if(d>7){const m=Math.min(1,d/44);x=dx/d*m;y=dy/d*m}}else{x=(keys[K.right]||keys.ArrowRight?1:0)-(keys[K.left]||keys.ArrowLeft?1:0);y=(keys[K.down]||keys.ArrowDown?1:0)-(keys[K.up]||keys.ArrowUp?1:0);const l=hyp(x,y);if(l>1){x/=l;y/=l}}return s2w(x,y)}
let path=null,pathC='#fff',spot=null;
// Shows the shot's real flight and the exact circle on the net it will land in.
let chWas=0; // the wind-up ticks as it enters the green, and grunts if you hold too long
function chCue(){const c=me&&M.puck.h===me.i&&!paused?me.ch:0;if(chWas<PERF[0]&&c>=PERF[0])sfx.tick();if(chWas<=OVER&&c>OVER)tone(170,110,.14,.06,'triangle');chWas=c}
function drawAim(){chCue();aimP.visible=false;path=spot=null;if(!me||mode!=='match'||M.puck.h!==me.i)return;let[h,ax,az]=holdIn();const s=stk.P,U=stk.U;if(U){const x=U.x-U.ox,y=U.y-U.oy,d=hyp(x,y);h=1;[ax,az]=thumb(U)}
 if(h){const pl=shotPlan(me,ax,az,hyp(ax,az)>.1,aimHi(),!!U);pathC=U?'#ff8c1a':me.fk>0?'#4dff88':me.ch>OVER?'#ff4b55':pl.kind===1?'#22d672':'#ffb300';
  if(pl.x===null){path=[];for(let i=1;i<24;i++)path.push([M.puck.x+pl.fx*i*.5,.1,M.puck.z+pl.fz*i*.5])}else{path=flight(pl,me.team);if(me.fk<=0||U)spot=pl}return}
 if(s&&hyp(s.x-s.ox,s.y-s.oy)>18){const d=hyp(s.x-s.ox,s.y-s.oy),[dx,dz]=s2w((s.x-s.ox)/d,(s.y-s.oy)/d);aimP.visible=true;aimP.position.x=M.puck.x;aimP.position.z=M.puck.z;aimP.rotation.y=Math.atan2(-dx,-dz);aimM.scale.set(.5,16,1);aimM.material.color.setHex(0x35d67c);aimM.material.opacity=.5}}
function drawSpot(){const fv=spot?'hidden':'';if($('fp').style.visibility!==fv)$('fp').style.visibility=fv;if(path){const n=path.length,st=Math.max(1,Math.round(n/14));for(let i=st;i<n;i+=st){const[x,y]=proj(...path[i]),r=5-i/n*1.8;o2.beginPath();o2.arc(x,y,r+1.5,0,7);o2.fillStyle='#10243f';o2.fill();o2.beginPath();o2.arc(x,y,r,0,7);o2.fillStyle=pathC;o2.fill()}}
 if(!spot)return;const s=atkDir(me.team),gz=s*GL,R=Math.max(.24,spot.r);
 // circle on the real net
 o2.beginPath();for(let i=0;i<=28;i++){const a=i/28*TAU,[x,y]=proj(spot.x+Math.cos(a)*R,Math.max(0,spot.y+Math.sin(a)*R),gz);i?o2.lineTo(x,y):o2.moveTo(x,y)}o2.closePath();o2.globalAlpha=.4;o2.fillStyle=pathC;o2.fill();o2.globalAlpha=1;o2.lineWidth=6;o2.strokeStyle='#10243f';o2.stroke();o2.lineWidth=3;o2.strokeStyle=pathC;o2.stroke();
 // front-on view of the net, as your skater sees it
 const k=H<470?21:28,w=GW*2*k,hh=GH*k,[ax,ay]=proj(0,GH+1.2,gz),X=cl(ax,w/2+14,W-w/2-14),Y=cl(ay-12,hh+(H<470?72:90),H*.5),rt=s<0?1:-1,px=x=>X+x*rt*k,py=y=>Y-y*k;
 o2.fillStyle='#e4f6ff';o2.strokeStyle='#10243f';o2.lineWidth=10;o2.strokeRect(X-w/2-3,Y-hh-3,w+6,hh+6);o2.fillRect(X-w/2,Y-hh,w,hh);
 o2.save();o2.beginPath();o2.rect(X-w/2,Y-hh,w,hh);o2.clip();o2.lineWidth=1;o2.strokeStyle='#a9c6da';o2.beginPath();for(let x=-w/2;x<w/2;x+=k*.5){o2.moveTo(X+x,Y);o2.lineTo(X+x,Y-hh)}for(let y=0;y<hh;y+=k*.5){o2.moveTo(X-w/2,Y-y);o2.lineTo(X+w/2,Y-y)}o2.stroke();
 const g=M.gs.find(g=>g.team!==me.team);if(g){const dn=g.dn>0,c=css(RED);o2.fillStyle=c;o2.beginPath();o2.ellipse(px(g.x),py(dn?.35:.6),(dn?1.35:1)*k,(dn?.5:.75)*k,0,0,7);o2.fill();o2.fillStyle='#fff';o2.fillRect(px(g.x)-.8*k,py(.6),.65*k,.6*k);o2.fillRect(px(g.x)+.15*k,py(.6),.65*k,.6*k);o2.fillStyle=c;o2.beginPath();o2.arc(px(g.x),py(dn?1:1.45),.36*k,0,7);o2.fill()}
 o2.restore();o2.lineWidth=4;o2.strokeStyle='#f0343f';o2.beginPath();o2.moveTo(X-w/2,Y);o2.lineTo(X-w/2,Y-hh);o2.lineTo(X+w/2,Y-hh);o2.lineTo(X+w/2,Y);o2.stroke();
 disc(px(spot.x),py(spot.y),Math.max(6,R*k),'#ffffff88','#10243f',6);o2.beginPath();o2.arc(px(spot.x),py(spot.y),Math.max(6,R*k),0,7);o2.lineWidth=3;o2.strokeStyle=pathC;o2.stroke();disc(px(spot.x),py(spot.y),3,'#10243f','#10243f',0)}
// ----- 2D overlay: names, wind-up ring, touch controls -----
function txt(s,x,y,sz,c,f='"Titan One",Impact,sans-serif'){o2.font=sz+'px '+f;o2.textAlign='center';o2.textBaseline='middle';o2.lineJoin='round';o2.lineWidth=Math.max(3,sz*.22);o2.strokeStyle='#10243f';o2.strokeText(s,x,y);o2.fillStyle=c;o2.fillText(s,x,y)}
function bar(x,y,w,h,f,c){o2.fillStyle='#10243f';o2.fillRect(x-2,y-2,w+4,h+4);o2.fillStyle='#31445f';o2.fillRect(x,y,w,h);o2.fillStyle=c;o2.fillRect(x,y,w*cl(f,0,1),h)}
function disc(x,y,r,c,l='#10243f',lw=4){o2.beginPath();o2.arc(x,y,r,0,7);o2.fillStyle=c;o2.fill();if(lw){o2.lineWidth=lw;o2.strokeStyle=l;o2.stroke()}}
function overlay(dt){o2.setTransform(dpr,0,0,dpr,0,0);o2.clearRect(0,0,W,H);if(mode!=='match'||!M||!$('hud').classList.contains('on'))return;
 drawSpot();
 if(replay){const b=H<470?34:44;o2.fillStyle='#061427';o2.fillRect(0,0,W,b);o2.fillRect(0,H-b,W,b);txt('Replay',W/2,H-b/2,18,'#ffd028');txt(touch?'Tap to skip':'Click to skip',W-70,H-b/2,13,'#fff');return}
 const hold=M.puck.h;
 {const o=hold>=0?M.ps[hold]:M.puck;if(o&&M.ph!=='count'){const[x,y0]=proj(o.x,hold>=0?4.3:1.5,o.z),y=y0-4+Math.sin(performance.now()*.008)*3,c=hold<0?'#ffd028':hold===(me&&me.i)?'#4dff88':o.team===myTeam()?css(myCol()):'#ff4b55';o2.beginPath();o2.moveTo(x-10,y-9);o2.lineTo(x+10,y-9);o2.lineTo(x,y+6);o2.closePath();o2.lineJoin='round';o2.lineWidth=5;o2.strokeStyle='#10243f';o2.stroke();o2.fillStyle=c;o2.fill()}} // who has the puck
 for(const p of M.ps){if(p.out)continue;const[x,y]=proj(p.x,3.15,p.z),foe2=p.team!==myTeam();if(p.me||p.i===hold||(net&&p.peer))txt(p.name,x,y,H<470?11:14,p.me?'#8dffb0':foe2?'#ffd0d3':'#cfe5ff');
  if(p.me||(p.i===hold&&foe2)){const w=p.me?46:36;bar(x-w/2,y+9,w,p.me?6:4,p.sta/2,p.gas||p.sta<TIRED?'#ff5a64':'#37d5ff')} // energy
  if(!p.me&&p.ch>.15&&M.puck.h===p.i&&p.team!==myTeam())bar(x-16,y+17,32,4,p.ch,p.ch>.8?'#ff4b55':'#ffd028'); // you can see a rival winding up
  if(p.me){const[cx,cy]=proj(p.x,0,p.z);if(p.ch>0&&M.puck.h===p.i){const R=32,a0=-Math.PI*.5,m=1.5,A=v=>a0+TAU*Math.min(v,m)/m,ok=p.ch>=PERF[0]&&p.ch<=PERF[1];o2.lineWidth=10;o2.strokeStyle='#10243f';o2.beginPath();o2.arc(cx,cy,R,0,7);o2.stroke();o2.lineWidth=7;o2.strokeStyle=ok?'#7dffb0':'#35d67c';o2.beginPath();o2.arc(cx,cy,R,A(PERF[0]),A(PERF[1]));o2.stroke();o2.lineWidth=4;o2.strokeStyle=p.ch>OVER?'#ff4b55':ok?'#fff':'#ffd028';o2.beginPath();o2.arc(cx,cy,R,a0,A(p.ch));o2.stroke()}}}
 for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt;if(f.t>.9){floats.splice(i,1);continue}const[x,y]=proj(f.x,2.4+f.t*2,f.z);o2.globalAlpha=1-Math.max(0,f.t-.5)*2.4;txt(f.s,x,y,18,f.c);o2.globalAlpha=1}
 const[kx,ky]=proj(M.puck.x,0,M.puck.z);if(M.puck.h<0&&(kx<0||kx>W||ky<0||ky>H)){const a=Math.atan2(ky-H/2,kx-W/2),x=cl(kx,28,W-28),y=cl(ky,28,H-28);o2.save();o2.translate(x,y);o2.rotate(a);o2.beginPath();o2.moveTo(16,0);o2.lineTo(-8,-11);o2.lineTo(-8,11);o2.closePath();o2.fillStyle='#ffd028';o2.fill();o2.lineWidth=3;o2.strokeStyle='#10243f';o2.stroke();o2.restore()}
 if(touch&&me&&!paused&&!me.out&&M.ph!=='end'){const L=layout(),has=M.puck.h===me.i;
  {const s=stk.L,b=s?[s.ox,s.oy]:L.mv,r=L.mv[2];o2.globalAlpha=s?.6:.35;disc(b[0],b[1],r,'#10243f80','#fff',3);let kx=b[0],ky=b[1];if(s){const d=Math.max(1,hyp(s.x-s.ox,s.y-s.oy)),m=Math.min(d,r*.8);kx+=(s.x-s.ox)/d*m;ky+=(s.y-s.oy)/d*m}disc(kx,ky,r*.45,'#fff','#10243f',3);o2.globalAlpha=1}
  const foe=foeHas(),[px,py]=proj(M.puck.x,0,M.puck.z),[qx,qy]=proj(me.x,1,me.z),sp2=spot&&proj(spot.x,spot.y,atkDir(me.team)*GL);
  const btn=(A,s,c,l,f,a=.85)=>{let x=A[0],y=A[1];if(!s&&(hyp(px-x,py-y)<A[2]+26||hyp(qx-x,qy-y)<A[2]+30||sp2&&hyp(sp2[0]-x,sp2[1]-y)<A[2]+24))a*=.3;o2.globalAlpha=a;if(s){disc(x,y,A[2]*1.15,'#10243f66','#ffffff80',2);const d=Math.max(1,hyp(s.x-s.ox,s.y-s.oy)),m=Math.min(d,A[2]*.8);x+=(s.x-s.ox)/d*m;y+=(s.y-s.oy)/d*m}disc(x,y,A[2],c);txt(l,x,y,A[2]*f,'#fff');o2.globalAlpha=1}; // fades if play goes under it
  const ringOf=(A,v,c)=>{o2.beginPath();o2.arc(A[0],A[1],A[2]-3,-Math.PI/2,-Math.PI/2+TAU*cl(v,0,1));o2.lineWidth=5;o2.strokeStyle=c;o2.stroke()};
  btn(L.atk,stk.R,foe?'#f0474f':me.fk>0?'#22b85c':has?'#2b8cff':'#4a79a8',foe?'Poke':me.fk>0?'Fake':'Shoot',.4);
  btn(L.sup,stk.U,me.sup>=1?'#ffc51f':'#31445f','Super',.42,has?me.sup>=1?1:.7:.3);if(me.sup<1&&has)ringOf(L.sup,me.sup,'#ffd028');
  btn(L.fake,null,me.fk>0?'#4dff88':me.fkcd>0?'#4b5a6c':'#22b85c','Fake',.5,has||me.fk>0?.85:.3);if(me.fkcd>0)ringOf(L.fake,1-me.fkcd/4,'#4dff88');
  btn(L.pass,stk.P,'#1590ad',has?'Pass':'Call',.46,foe?.3:.85);
  btn(L.deke,null,me.gas?'#6c7787':me.spr?'#ff6a1a':'#f2a516',me.spr?'Sprint':has?'Deke':'Sprint',.38);ringOf(L.deke,me.sta/2,me.gas||me.sta<TIRED?'#ff5a64':'#37d5ff');if(has&&!me.spr)txt('hold: sprint',L.deke[0],L.deke[1]+L.deke[2]*.48,L.deke[2]*.2,'#fff');
  if(has&&stk.R&&!stk.U){const b=stk.L?[stk.L.ox,stk.L.oy]:L.mv,r=L.mv[2],on=Math.abs(me.spin)>.1,bx=b[0],c=on?'#ffd028':'#ffffffb0';txt('Bend',bx,b[1]-r-30,14,c);for(const s of[-1,1]){o2.beginPath();o2.moveTo(bx-9,b[1]+s*(r+7));o2.lineTo(bx+9,b[1]+s*(r+7));o2.lineTo(bx,b[1]+s*(r+19));o2.closePath();o2.fillStyle=c;o2.fill()}}}
}
const keyName=c=>({ShiftLeft:'Shift',ShiftRight:'Shift',Space:'Space',ControlLeft:'Ctrl',AltLeft:'Alt'})[c]||String(c).replace(/^Key|^Digit|^Arrow/,'');
// Keyboard players: the Super meter, quiet until it matters
function pcBar(){if(touch||!me||mode!=='match'||!M||me.out||M.dr||M.ph==='end')return;const has=M.puck.h===me.i,ready=me.sup>=1;
 o2.globalAlpha=ready?1:has?.8:.4;bar(W/2-55,H-20,110,7,me.sup,'#ffd028');o2.globalAlpha=1;
 if(ready)txt('Super: '+keyName(set.keys.super),W/2,H-34,13,has?'#ffd028':'#cfe5ff');if(me.fk>0)txt('Fake armed',W/2+108,H-17,13,'#4dff88')}
// A short controls card: once on your first match, and any time from the pause menu
function guideRows(){const k=c=>keyName(set.keys[c]);return touch?[['Skate','Left thumb'],['Shoot','Hold the right side, let go in the green'],['Aim','Drag up or down for a side of the net, toward it to go high'],['Curve','While winding up, push the left stick up or down'],['Pass','Pass button (drag to aim)'],['Deke / sprint','Tap / hold Deke'],['Poke check','The shoot button turns red: tap it near the puck']]
 :[['Skate',k('up')+k('left')+k('down')+k('right')],['Shoot','Hold left click (or '+k('shoot')+'), let go in the green'],['Aim','Point at the spot on the net, high or low'],['Curve','While winding up, press '+k('up')+' or '+k('down')],['Pass','Space or right click'],['Deke / sprint','Tap / hold '+k('deke')],['Poke check',k('poke')+', or left click when they have it'],['Fake / Super',k('gadget')+' / '+k('super')]]}
let guideBack=null;function openGuide(back){guideBack=back;const b=$('gkeys');b.textContent='';for(const[a,c]of guideRows())b.append(el('b','',a),el('span','',c));paused=!net;letGo();show('hud','guide')}
let hudK='';const mmss=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
function hud(){const a=myTeam(),f=M.cfg,k=M.puck,ph=k.h>=0&&M.ps[k.h]?M.ps[k.h].team:-1,t=Math.ceil(M.so&&M.ph==='play'?M.so.left:M.clock);
 const s=M.so?(M.ph==='play'?String(t):'Shootout'):M.dr?mmss(t):f.free?'Practice':M.ot?'OT':f.time?mmss(t):f.goals?'First to '+f.goals:'No limit';
 let sub='';if(M.so){const row=r=>{const n=Math.max(5,M.so.res[0].length,M.so.res[1].length);return Array.from({length:n},(_,i)=>r[i]===undefined?'○':r[i]?'●':'×').join(' ')};sub=row(M.so.res[a])+'   |   '+row(M.so.res[1-a])}
 else if(M.sch!==undefined)sub=M.sch<SCHOOL.length?(M.sch+1)+'/'+SCHOOL.length+'  '+SCHOOL[M.sch][touch?1:2]:'All moves learned. Keep practising!';
 else if(M.dr)sub=M.cfg.mode==='snipe'?'Hit the red target'+(M.dr.streak>1?' · streak '+M.dr.streak:''):'One-timers count double';
 else if(!f.free){const sh=[0,0];for(const p of M.ps)sh[p.team]+=p.sog;sub='Shots '+sh[a]+' – '+sh[1-a]}
 const key=M.sc+s+a+sub+ph;if(key===hudK)return;hudK=key;$('s0').textContent=M.sc[a];$('s1').textContent=M.sc[1-a];$('clk').textContent=s;$('sub').textContent=sub;$('s0').classList.toggle('has',ph===a);$('s1').classList.toggle('has',ph===1-a);$('clk').classList.toggle('low',!M.so&&f.time>0&&!M.ot&&t<=10&&t>0)}
