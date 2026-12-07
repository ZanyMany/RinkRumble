// ===== GRAPHICS, INPUT, MENUS, ONLINE =====
const $=id=>document.getElementById(id),ov=$('ov'),o2=ov.getContext('2d');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('rr_'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('rr_'+k,JSON.stringify(v))}catch(e){}}};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let hero=cl(store.get('hero',0)|0,0,5),nick=String(store.get('nick','')).slice(0,10),tro=store.get('tro',0)|0,sound=store.get('snd',true),size=cl(store.get('size',3)|0,1,3);
let holdM=false,mode='home',last=null,me=null,flip=1,paused=false,net=null,lobbyTeam=0,custom=Object.assign({a:3,b:3,time:150,goals:5,diff:1,map:0,goalies:1,fast:0,stam:0},store.get('cus',{}));
let msgT;function msg(t){$('msg').textContent=t;$('msg').style.display='block';clearTimeout(msgT);msgT=setTimeout(()=>$('msg').style.display='none',3200)}
const stk={L:null,R:null,P:null};
// ---- sound ----
let AC=null,nb=null;
function wake(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();if(!nb){nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}}catch(e){}}
addEventListener('pointerdown',wake);addEventListener('keydown',wake);
function tone(f,f2,t,v=.15,type='square',at=0){if(!AC||!sound)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(AC.destination);o.start(n);o.stop(n+t)}
function noise(fr,t,v=.3,at=0,q=1){if(!AC||!sound||!nb)return;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),n=AC.currentTime+at;s.buffer=nb;s.loop=true;f.type='bandpass';f.frequency.value=fr;f.Q.value=q;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(f).connect(g).connect(AC.destination);s.start(n);s.stop(n+t)}
// ---- three ----
const T=THREE,ren=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const sc=new T.Scene();sc.background=new T.Color(0x163f70);sc.fog=new T.Fog(0x163f70,48,85);
const cam=new T.PerspectiveCamera(38,1,.5,130);
sc.add(new T.HemisphereLight(0xf2faff,0x8fb4e0,.72));
const sun=new T.DirectionalLight(0xfff3dd,.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-32,right:32,top:30,bottom:-30,near:1,far:70});sun.shadow.bias=-.002;sc.add(sun,sun.target);
const gmap=new T.DataTexture(new Uint8Array([150,205,255]),3,1,T.LuminanceFormat);gmap.needsUpdate=true;
const mats={};const mat=c=>mats[c]||(mats[c]=new T.MeshToonMaterial({color:c,gradientMap:gmap}));
const line=new T.MeshBasicMaterial({color:0x10243f,side:T.BackSide});
const GEO={s:new T.SphereGeometry(1,20,14),c:new T.CylinderGeometry(1,1,1,18),k:new T.ConeGeometry(1,1,14),b:new T.BoxGeometry(1,1,1)};
function part(g,geo,c,x,y,z,sx,sy=sx,sz=sx,o=0,rx=0,ry=0,rz=0){const m=new T.Mesh(GEO[geo],typeof c==='number'?mat(c):c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;if(o){const l=new T.Mesh(GEO[geo],line);l.scale.set(1+.09/sx,1+.09/sy,1+.09/sz);if(geo!=='s')l.scale.set(1+.1/sx,1+.1/sy,1+.1/sz);m.add(l)}g.add(m);return m}
const BLUE=0x2b8cff,RED=0xff4b55;
function makeHero(c,team,gk){const g=new T.Group(),b=new T.Group();g.add(b);const u=g.userData={b,legs:[]};
 const skin=[0xf58a3c,0x8a5a3a,0xd7e0ea,0xbfe9ff,0x2c3550,0xf3c49c][c],fat=gk?1.25:[.92,1.28,1,1,1.02,1][c];
 for(const s of[-1,1]){const l=new T.Group();l.position.set(s*.3*fat,.55,0);part(l,'c',0x1d2b45,0,-.12,0,.2,.5,.22,1);part(l,'b',0xffffff,0,-.36,.08,.32,.2,.56,1);part(l,'b',0x9fb3c8,0,-.5,.08,.07,.1,.66);if(gk)part(l,'b',0xffffff,0,-.05,.22,.44,.85,.2,1);b.add(l);u.legs.push(l)}
 part(b,'s',team,0,1.05,0,.6*fat,.58,.5*fat,1);part(b,'c',0xffffff,0,.86,0,.585*fat,.13,.49*fat);
 const h=new T.Group();h.position.set(0,1.95,.04);b.add(h);u.h=h;
 part(h,'s',gk?0xffffff:skin,0,0,0,.66,.62,.62,1);
 const eye=(x,y,z,r=.17)=>{part(h,'s',0xffffff,x,y,z,r,r*1.15,r*.6);part(h,'s',0x10243f,x*.93,y,z+r*.42,r*.52,r*.62,r*.4)};
 if(gk){part(h,'b',0x10243f,0,.06,.52,.8,.28,.2);for(const x of[-.25,0,.25])part(h,'b',0xffffff,x,-.02,.64,.06,.6,.05);part(h,'s',team,0,.2,-.06,.69,.5,.64)}
 else{if(c!==2)for(const s of[-1,1])eye(s*.24,.06,.54);
 if(c===0){for(const s of[-1,1]){part(h,'k',skin,s*.4,.66,0,.24,.6,.18,1,0,0,-s*.25);part(h,'k',0xffe1c4,s*.4,.64,.1,.13,.4,.1,0,0,0,-s*.25)}part(h,'s',0xfff3e4,0,-.22,.5,.34,.24,.26);part(h,'s',0x10243f,0,-.12,.76,.09,.07,.07);part(b,'s',skin,0,.9,-.75,.24,.24,.55,1,-.5);part(b,'s',0xfff3e4,0,1.15,-1.2,.2)}
 if(c===1){for(const s of[-1,1]){part(h,'c',0xe9c98f,s*.8,.5,0,.11,.6,.11,1,0,0,-s*1.1);part(h,'c',0xe9c98f,s*1.05,.82,0,.1,.5,.1,1);part(h,'c',0xe9c98f,s*.78,.78,0,.09,.4,.09,1)}part(h,'s',0xb98558,0,-.24,.52,.45,.32,.34,1);for(const s of[-1,1])part(h,'s',0x3c2416,s*.16,-.16,.83,.06)}
 if(c===2){part(h,'b',0x10243f,0,.05,.5,.95,.36,.3);for(const s of[-1,1])part(h,'s',0xffe13a,s*.22,.06,.65,.12,.14,.05);part(h,'c',0x8796a8,0,.78,0,.05,.4,.05);part(h,'s',0xffe13a,0,1.02,0,.15,.15,.15,1);for(const s of[-1,1])part(h,'c',0xffb300,s*.66,0,0,.2,.16,.2,1,0,0,1.57)}
 if(c===3){part(h,'s',team,0,.26,-.04,.69,.5,.66,1);part(h,'c',0xffffff,0,.24,0,.7,.2,.68,1);part(h,'s',0xffffff,0,.88,0,.24,.24,.24,1);part(h,'s',0xff9fb5,-.4,-.14,.44,.1);part(h,'s',0xff9fb5,.4,-.14,.44,.1)}
 if(c===4){part(h,'s',0xffffff,0,-.06,.2,.5,.48,.46);part(h,'k',0xffa31a,0,-.14,.72,.17,.42,.14,1,1.57);part(h,'c',0x8c2f39,0,.5,0,.72,.1,.6,1);part(h,'s',0x8c2f39,0,.55,0,.5,.36,.42,1);part(b,'s',0xffffff,0,1,.3,.36,.42,.26)}
 if(c===5){for(let i=0;i<5;i++)part(h,'k',0x35d67c,0,.66-Math.abs(i-1.5)*.1,.35-i*.22,.15,.62,.2,1,-(i-1.5)*.25);part(h,'b',0x10243f,0,.08,.58,1,.06,.1);part(h,'b',0x35d67c,0,-.3,.5,.3,.07,.2);part(b,'c',0x35d67c,0,1.15,-.6,.28,.7,.28,1)}}
 for(const s of[-1,1])part(b,'s',team,s*.62*fat,1.05,.22,.2,.2,.36,1);
 part(b,'s',0xffffff,-.45*fat,.92,.55,.2,.2,.2,1);part(b,'s',0xffffff,.45*fat,.92,.55,.2,.2,.2,1);
 const st=new T.Group();st.position.set(.45*fat,.95,.5);st.rotation.x=-.15;part(st,'b',0xd99a4e,0,-.28,.3,.1,.1,1.5,1,.95);part(st,'b',gk?0xffffff:0x10243f,-.16,-.84,.86,.5,.14,.16,1);b.add(st);u.st=st;
 g.traverse(m=>{if(m.material===line)m.castShadow=false});return g}
// ice
function iceTex(map){const c=document.createElement('canvas');c.width=1088;c.height=1984;const x=c.getContext('2d'),S=32,X=v=>544+v*S,Y=v=>992+v*S;
 const base=['#e4f6ff','#dff3fb','#bfe6f5'][map];x.fillStyle=base;x.fillRect(0,0,1088,1984);
 x.globalAlpha=.5;for(let i=0;i<62;i++){x.fillStyle=i%2?'#fff':'#cfeaf8';x.fillRect(0,i*S,1088,S)}x.globalAlpha=1;
 x.strokeStyle='#a9d5ec';x.lineWidth=1.5;for(let i=0;i<170;i++){const a=Math.random()*1088,b=Math.random()*1984;x.globalAlpha=.6;x.beginPath();x.arc(a,b,20+Math.random()*80,Math.random()*6,Math.random()*6+.5);x.stroke()}x.globalAlpha=1;
 x.fillStyle='#ff6670';x.fillRect(0,Y(0)-6,1088,12);x.fillStyle='#4da0ff';x.fillRect(0,Y(-9.5)-7,1088,14);x.fillRect(0,Y(9.5)-7,1088,14);
 x.fillStyle=base;x.beginPath();x.arc(X(0),Y(0),4*S,0,7);x.fill();x.lineWidth=8;x.strokeStyle='#4da0ff';x.stroke();
 x.save();x.translate(X(0),Y(0));x.fillStyle='#ffd028';x.beginPath();for(let i=0;i<10;i++){const r=i%2?46:100,a=i*Math.PI/5-Math.PI/2;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();x.fill();x.lineWidth=7;x.strokeStyle='#10243f';x.lineJoin='round';x.stroke();x.restore();
 x.lineWidth=5;x.strokeStyle='#ff6670';for(const a of[-1,1])for(const b of[-1,1]){x.beginPath();x.arc(X(a*9.5),Y(b*18),3*S,0,7);x.stroke();x.fillStyle='#ff6670';x.beginPath();x.arc(X(a*9.5),Y(b*18),11,0,7);x.fill()}
 for(const s of[-1,1]){x.fillRect(0,Y(s*GL)-3,1088,6);x.fillStyle='#8fd0ff';x.beginPath();x.arc(X(0),Y(s*GL),3.9*S,s>0?Math.PI:0,s>0?TAU:Math.PI);x.fill();x.stroke();x.fillStyle='#ff6670'}
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t}
function rr(w,l,r){const s=new T.Shape();s.moveTo(-w+r,-l);s.lineTo(w-r,-l);s.absarc(w-r,-l+r,r,-Math.PI/2,0);s.lineTo(w,l-r);s.absarc(w-r,l-r,r,0,Math.PI/2);s.lineTo(-w+r,l);s.absarc(-w+r,l-r,r,Math.PI/2,Math.PI);s.lineTo(-w,-l+r);s.absarc(-w+r,-l+r,r,Math.PI,Math.PI*1.5);return s}
const iceG=new T.ShapeGeometry(rr(HW,HL,CR),14);{const p=iceG.attributes.position,uv=iceG.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+HW)/(HW*2),(p.getY(i)+HL)/(HL*2))}
const iceTs=[0,1,2].map(iceTex),ice=new T.Mesh(iceG,new T.MeshLambertMaterial({map:iceTs[0],color:0xcfdfea}));ice.rotation.x=-Math.PI/2;ice.receiveShadow=true;sc.add(ice);
function ring(w0,w1,y0,y1,c){const s=rr(HW+w1,HL+w1,CR+w1);s.holes.push(new T.Path(rr(HW+w0,HL+w0,CR+w0).getPoints(14)));const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false,curveSegments:14}),new T.MeshLambertMaterial({color:c}));m.rotation.x=-Math.PI/2;m.position.y=y0;sc.add(m);return m}
ring(0,.5,-.2,1,0xffffff);ring(-.03,.53,.12,.34,0xffd028);const trim=ring(-.04,.56,1,1.16,0x2b8cff);
[0,1,2].forEach(i=>ring(.6+i*2,2.6+i*2,-.5,.1+i*.9,[0x24598f,0x1e4d80,0x194272][i]));
// crowd
const crowd=[],CN=420,cb=new T.InstancedMesh(new T.SphereGeometry(.42,10,8),new T.MeshLambertMaterial({color:0xffffff}),CN),ch=new T.InstancedMesh(new T.SphereGeometry(.3,10,8),new T.MeshLambertMaterial({color:0xffffff}),CN);
{const col=new T.Color(),jc=[0x2b8cff,0xff4b55,0xffd028,0xffffff,0x35d67c,0xff8c3a],sk=[0xf3c49c,0x8a5a3a,0xd9a070,0x5d3d2a];
for(let i=0;i<CN;i++){const r=i%3,pts=crowd.pts||(crowd.pts=[0,1,2].map(r=>rr(HW+1.6+r*2,HL+1.6+r*2,CR+1.6+r*2).getSpacedPoints(CN/3)));const p=pts[r][Math.floor(i/3)];crowd.push([p.x+rnd(.3,-.3),.55+r*.9,p.y+rnd(.3,-.3),rnd(6)]);cb.setColorAt(i,col.setHex(jc[Math.floor(rnd(6))]));ch.setColorAt(i,col.setHex(sk[Math.floor(rnd(4))]))}sc.add(cb,ch)}
const dm=new T.Object3D();function crowdUp(t,hype){for(let i=0;i<CN;i++){const c=crowd[i],y=hype?Math.abs(Math.sin(t*9+c[3]))*.6:Math.max(0,Math.sin(t*2+c[3]))*.08;dm.rotation.set(0,0,0);dm.scale.setScalar(1);dm.position.set(c[0],c[1]+y,c[2]);dm.updateMatrix();cb.setMatrixAt(i,dm.matrix);dm.position.y+=.6;dm.updateMatrix();ch.setMatrixAt(i,dm.matrix)}cb.instanceMatrix.needsUpdate=ch.instanceMatrix.needsUpdate=true}crowdUp(0,0);cb.frustumCulled=ch.frustumCulled=false;
// nets
const netC=document.createElement('canvas');netC.width=netC.height=64;{const x=netC.getContext('2d');x.strokeStyle='#fff';x.lineWidth=7;x.strokeRect(0,0,64,64)}
const nt=new T.CanvasTexture(netC);nt.wrapS=nt.wrapT=T.RepeatWrapping;nt.repeat.set(7,4);
const netM=new T.MeshBasicMaterial({map:nt,transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}),poleM=[new T.MeshToonMaterial({color:RED,gradientMap:gmap}),new T.MeshToonMaterial({color:BLUE,gradientMap:gmap})];
for(const s of[-1,1]){const pm=poleM[s<0?0:1],g=new T.Group();for(const x of[-GW,GW])part(g,'c',pm,x,.95,s*GL,.15,1.9,.15);part(g,'c',pm,0,1.9,s*GL,.15,GW*2+.3,.15,0,0,0,Math.PI/2);
 const q=(w,h,x,y,z,rx,ry)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),netM);m.position.set(x,y,z);m.rotation.set(rx,ry,0);g.add(m)};q(GW*2,1.9,0,.95,s*(GL+GD),0,0);q(GD,1.9,-GW,.95,s*(GL+GD/2),0,Math.PI/2);q(GD,1.9,GW,.95,s*(GL+GD/2),0,Math.PI/2);q(GW*2,GD,0,1.9,s*(GL+GD/2),Math.PI/2,0);sc.add(g)}
// puck, trail, rings, particles
const puckM=new T.Group();part(puckM,'c',0x1b2233,0,.18,0,KR,.3,KR);{const r=new T.Mesh(new T.RingGeometry(.5,.66,24),new T.MeshBasicMaterial({color:0xffd028,transparent:true,opacity:.9}));r.rotation.x=-Math.PI/2;r.position.y=.04;puckM.add(r)}sc.add(puckM);
const TR=14,trail=[];for(let i=0;i<TR;i++){const m=new T.Mesh(new T.CircleGeometry(.36*(1-i/TR),12),new T.MeshBasicMaterial({color:0x37b6ff,transparent:true,opacity:.5*(1-i/TR),depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.06;sc.add(m);trail.push(m)}let tpos=[];
const PN=220,pm=new T.InstancedMesh(new T.BoxGeometry(.2,.2,.2),new T.MeshBasicMaterial({color:0xffffff}),PN),pa=[];let pi=0;pm.frustumCulled=false;for(let i=0;i<PN;i++){pa.push({l:0});pm.setColorAt(i,new T.Color(1,1,1))}sc.add(pm);
const tmpC=new T.Color();function spark(x,y,z,n,sp,cols,life=.6,s=1,up=1){for(let i=0;i<n;i++){const a=rnd(TAU),v=rnd(sp,sp*.3);pa[pi]={x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:rnd(sp*.9,sp*.2)*up,l:life*rnd(1,.6),m:life,s};pm.setColorAt(pi,tmpC.setHex(cols[i%cols.length]));pi=(pi+1)%PN}pm.instanceColor.needsUpdate=true}
const booms=[];function boomRing(x,z,r,c){const m=new T.Mesh(new T.RingGeometry(.82,1,36),new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.12,z);m.userData={t:0,r};sc.add(m);booms.push(m)}
const aimG=new T.PlaneGeometry(1,1);aimG.translate(0,.5,0);const aimM=new T.Mesh(aimG,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false})),aimP=new T.Group();aimM.rotation.x=-Math.PI/2;aimP.add(aimM);aimP.position.y=.09;aimP.visible=false;sc.add(aimP);
let W=1,H=1,dpr=1,rot=false;const coarse=matchMedia('(pointer:coarse)').matches;
function resize(){if(document.activeElement&&document.activeElement.tagName==='INPUT'&&coarse)return;const iw=innerWidth||1,ih=innerHeight||1,st=$('stage').style;rot=coarse&&ih>iw;W=rot?ih:iw;H=rot?iw:ih;st.width=W+'px';st.height=H+'px';st.transform=rot?'translate('+iw+'px,0) rotate(90deg)':'none';$('stage').classList.toggle('short',H<470);$('stage').classList.toggle('rot',rot);dpr=Math.min(devicePixelRatio||1,2);ren.setSize(W,H,false);ov.width=W*dpr;ov.height=H*dpr;cam.aspect=W/H;cam.updateProjectionMatrix();for(const k in stk)stk[k]=null}
const pt=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
// ---- match scene ----
let grp=new T.Group(),views=[],gviews=[],obV=[],floats=[],shake=0,hype=0,camX=0,camZ=0;sc.add(grp);
const myTeam=()=>me?me.team:0,tcol=t=>t===myTeam()?BLUE:RED;
function buildScene(){sc.remove(grp);grp.traverse(o=>{if(o.isMesh&&!Object.values(GEO).includes(o.geometry))o.geometry.dispose()});grp=new T.Group();sc.add(grp);views=[];gviews=[];floats=[];tpos=[];flip=myTeam()===1?-1:1;
 poleM[0].color.setHex(tcol(1));poleM[1].color.setHex(tcol(0));ice.material.map=iceTs[M.cfg.map]||iceTs[0];
 for(const p of M.ps)addView(p);
 for(const g of M.gs){const v=makeHero(0,tcol(g.team),1);v.scale.setScalar(1.12);grp.add(v);gviews.push(v)}
 obV=M.obs.map(o=>{const g=new T.Group();if(M.cfg.map===1){part(g,'c',0xff4b55,0,.5,0,o[2],1,o[2],1);part(g,'c',0xffffff,0,.6,0,o[2]*1.03,.28,o[2]*1.03);part(g,'s',0xffd028,0,1,0,o[2]*.6,.35,o[2]*.6)}else{part(g,'s',0x7f93a8,0,.3,0,o[2],1.1,o[2],1);part(g,'s',0xffffff,0,.85,0,o[2]*.75,.6,o[2]*.75)}g.position.set(o[0],0,o[1]);grp.add(g);return g});
 camX=me?me.x:0;camZ=me?me.z:0}
function addView(p){const v=makeHero(p.c,tcol(p.team));if(p.c===1)v.scale.setScalar(1.15);const r=new T.Mesh(new T.RingGeometry(.85,1.08,30),new T.MeshBasicMaterial({color:p.me?0x4dff88:tcol(p.team),transparent:true,opacity:.85,depthWrite:false}));r.rotation.x=-Math.PI/2;r.position.y=.05;grp.add(v,r);views[p.i]={v,r,ph:rnd(6),lx:0}}
function drawMatch(dt,t){
 for(const p of M.ps){const q=views[p.i];if(!q)continue;const{v,r}=q,u=v.userData,lean=p.dk>0?.5:0;v.visible=r.visible=true;
  v.position.set(p.x,0,p.z);r.position.x=p.x;r.position.z=p.z;v.rotation.y=Math.atan2(p.fx,p.fz);
  const sp=hyp(p.vx,p.vz);q.ph+=dt*(3+sp*.9);const sw=Math.sin(q.ph)*cl(sp/9,0,1);
  u.legs[0].rotation.x=sw*.75;u.legs[1].rotation.x=-sw*.75;u.b.rotation.z=sw*.1+(p.dk>0?Math.sin(p.dk*18)*.35:p.slow>.4?Math.sin(t*18)*.2:0);u.b.rotation.x=p.pk>0?.6:lean?lean:cl(sp/9,0,1.2)*.24;u.b.position.y=Math.abs(sw)*.06;
  u.st.rotation.y=p.sw>0?Math.sin(p.sw*18)*1.4:p.ch>0?-Math.min(1.3,p.ch*1.3):M.puck.h===p.i?Math.sin(t*9)*.14:0;u.h.rotation.x=-u.b.rotation.x*.6;
  if(sp>7&&Math.random()<dt*9)spark(p.x-p.fx*.5,.1,p.z-p.fz*.5,1,2,[0xffffff],.35,.6);
  if((p.burst>0||p.dk>0)&&Math.random()<dt*45)spark(p.x,.2,p.z,1,3,[0xffffff,0x9be7ff],.45)}
 M.gs.forEach((g,i)=>{const v=gviews[i];if(!v)return;v.visible=true;v.position.set(g.x,0,g.z);v.rotation.y=g.team===0?Math.PI:0;v.rotation.y+=cl((M.puck.x-g.x)*.08,-.5,.5)*(g.team===0?-1:1);v.userData.b.rotation.x=.18;v.userData.b.rotation.z=cl(-g.vx*.05,-.35,.35);for(const s of[0,1])v.userData.legs[s].rotation.z=(s?1:-1)*(.1+Math.abs(g.vx)*.05)});
 for(let i=M.gs.length;i<gviews.length;i++)gviews[i].visible=false;
 const k=M.puck;puckM.visible=true;puckM.position.set(k.x,0,k.z);puckM.children[0].rotation.y+=dt*hyp(k.vx,k.vz)*.5;
 tpos.unshift([k.x,k.z]);if(tpos.length>TR)tpos.pop();const fast=k.h<0&&hyp(k.vx,k.vz)>11;trail.forEach((m,i)=>{m.visible=fast&&!!tpos[i];if(tpos[i]){m.position.x=tpos[i][0];m.position.z=tpos[i][1]}m.material.color.setHex(k.hot>0?0xff8c1a:0x37b6ff)});
 if(k.hot>0)spark(k.x,.3,k.z,2,3,[0xffd028,0xff6a1a],.4);
 obV.forEach(o=>{const s=1+(o.userData.b>0?(o.userData.b-=dt*3)*.3:0);o.scale.set(s,1,s)})}
function drawFx(dt){for(let i=0;i<PN;i++){const p=pa[i];if(p.l>0){p.l-=dt;p.vy-=16*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y=Math.max(.05,p.y+p.vy*dt);dm.position.set(p.x,p.y,p.z);dm.rotation.set(p.l*9,p.l*7,0);dm.scale.setScalar(Math.max(.01,p.s*Math.min(1,p.l/p.m*1.6)))}else{dm.position.set(0,-50,0);dm.scale.setScalar(.001)}dm.updateMatrix();pm.setMatrixAt(i,dm.matrix)}pm.instanceMatrix.needsUpdate=true;
 for(let i=booms.length-1;i>=0;i--){const b=booms[i],u=b.userData;u.t+=dt*2.6;const s=u.r*(1-Math.pow(1-Math.min(1,u.t),3));b.scale.set(s,s,1);b.material.opacity=1-u.t;if(u.t>=1){sc.remove(b);b.geometry.dispose();b.material.dispose();booms.splice(i,1)}}}
function doCam(dt,snap){const tan=Math.tan(cam.fov*Math.PI/360),d=Math.max(20/2/tan,26/2/(tan*cam.aspect)),k=M.puck,f=me||k;
 let tz=f.z*.5+k.z*.5-flip*1.2,tx=(f.x*.5+k.x*.5)*.45;if(M.ph==='goal'){tz=k.z*.8;tx=k.x*.4}
 const vw=d*tan*cam.aspect,mz=Math.max(0,HL+3-vw);tz=flip>0?cl(tz,-mz-(touch?5:0),mz):cl(tz,-mz,mz+(touch?5:0));tx=cl(tx,-7,7);const e=snap?1:1-Math.exp(-4.5*dt);camX+=(tx-camX)*e;camZ+=(tz-camZ)*e;
 const s=calm?0:shake;shake=Math.max(0,shake-dt*2.2);const jx=rnd(s,-s)*.4,jz=rnd(s,-s)*.4;
 cam.position.set(camX+jx+flip*d*.6,d*.8,camZ+jz);cam.lookAt(camX+jx+flip*(touch?1.3:.4),0,camZ+jz);sc.fog.near=d+25;sc.fog.far=d+70;
 sun.position.set(camX+flip*-6,26,camZ+9);sun.target.position.set(camX,0,camZ)}
const pv=new T.Vector3();function proj(x,y,z){pv.set(x,y,z).project(cam);return[(pv.x*.5+.5)*W,(-pv.y*.5+.5)*H]}
// ---- events ----
let toastT;function toast(a,b='',c='#fff',ms=1300){const t=$('toast');t.textContent=a;if(b){const s=document.createElement('small');s.textContent=b;t.append(s)}t.style.color=c;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),ms)}
onEv=a=>{if(!M||!M.ps.length)return;const[e,x,y,z]=a,p=M.ps[x],k=M.puck;
 if(e==='shot'&&p){p.sw=.3;const hot=y===1||y===2;if(y===3){noise(1300,.07,.22)}else{noise(hot?800:1700,.12,hot?.6:.4);tone(hot?160:300,hot?50:110,hot?.3:.1,.2,'triangle')}spark(p.x+p.fx,.2,p.z+p.fz,hot?14:5,hot?7:4,hot?[0xffd028,0xff8c1a]:[0xffffff],.4);if(hot){shake=.35;floats.push({x:p.x,z:p.z,t:0,s:y===1?'Perfect!':'One-timer!',c:'#ffd028'})}}
 if(e==='deke'&&p){noise(2400,.18,.25,0,.7);spark(p.x,.15,p.z,10,5,[0xffffff,0x9be7ff],.45)}
 if(e==='poke'&&p){p.sw=.2;noise(1500,.08,.18)}
 if(e==='deked'&&p){floats.push({x:p.x,z:p.z,t:0,s:'Deked!',c:'#ffd028'});tone(700,300,.2,.1)}
 if(e==='wall')noise(320,.08,cl(x/60,.08,.4));if(e==='post'){tone(1500,1350,.35,.14,'sine');tone(2300,2200,.25,.07,'sine')}
 if(e==='bump'){tone(400,900,.12,.15);if(obV[x])obV[x].userData.b=1;spark(k.x,.4,k.z,6,5,[0xffd028],.4)}
 if(e==='save'){floats.push({x:k.x,z:k.z,t:0,s:'Save!',c:x===myTeam()?'#7cc0ff':'#ff8088'});noise(240,.12,.4);spark(k.x,.4,k.z,8,5,[0xffffff],.4)}
 if(e==='block'&&p){floats.push({x:p.x,z:p.z,t:0,s:'Block',c:'#fff'});noise(260,.1,.3)}
 if(e==='steal'&&p){floats.push({x:p.x,z:p.z,t:0,s:'Steal!',c:'#ffd028'});tone(500,800,.08,.1)}
 if(e==='call'&&p){floats.push({x:p.x,z:p.z,t:0,s:'Pass!',c:'#fff'});tone(900,900,.07,.06,'sine')}
 if(e==='pick')noise(1500,.04,.14);
 if(e==='face'&&!M.cfg.free)toast('Face-off',M.ot?'Next goal wins':'','#fff',1500);
 if(e==='go'){tone(2100,2000,.3,.1,'sine');if(!M.cfg.free)toast('Go!','','#ffd028',700)}
 if(e==='ot')toast('Overtime','Next goal wins','#ffd028',2000);if(e==='nog')toast('Empty nets!','Goalies are out','#ffd028',1800);
 if(e==='goal'){const mine=x===myTeam(),s=M.ps[y],as=M.ps[z];toast('Goal!',s?s.name+(as?' from '+as.name:''):'',mine?'#7cc0ff':'#ff8088',2200);hype=3;shake=.8;[0,.12].forEach(()=>{tone(220,215,1.3,.12,'sawtooth');tone(277,270,1.3,.1,'sawtooth')});noise(900,2.4,.22,0,.4);const gz=x===0?-GL:GL;for(let i=-1;i<2;i++)spark(i*3,2.5,gz,34,11,[tcol(x),0xffd028,0xffffff],1.6,1.4)}
 if(e==='end')endMatch()};
// ---- input ----
const keys={};let touch=matchMedia('(pointer:coarse)').matches,mouse=null,queue=[];
function layout(){const r=cl(H*.135,44,64),x=W-30,y=H-26;return{atk:[x-r-8,y-r,r],pass:[x-r*3.15,y-r*.62,r*.7],deke:[x-r*2.5-4,y-r*2.25,r*.66],mv:[r+48,y-r-4,r*1.1]}}
const s2w=(x,y)=>[y*flip,-x*flip];
const foeHas=()=>!!(M&&me&&M.puck.h>=0&&M.ps[M.puck.h]&&M.ps[M.puck.h].team!==me.team);
const within=(x,y,b,k=1.25)=>hyp(x-b[0],y-b[1])<b[2]*k;
ov.addEventListener('pointerdown',e=>{if(mode!=='match'||paused)return;e.preventDefault();try{ov.setPointerCapture(e.pointerId)}catch(_){}const[x,y]=pt(e);
 if(e.pointerType==='mouse'){touch=false;mouse=[x,y];if(e.button===2){const d=mouseDir();queue.push({t:'pass',x:d[0],z:d[1]})}else if(foeHas())queue.push({t:'poke'});else holdM=true;return}
 touch=true;const L=layout();
 if(within(x,y,L.deke)){queue.push({t:'deke'});return}
 if(within(x,y,L.pass)&&!stk.P){stk.P={id:e.pointerId,ox:x,oy:y,x,y};return}
 if(x<W*.5){if(!stk.L)stk.L={id:e.pointerId,ox:x,oy:y,x,y}}else if(!stk.R){stk.R={id:e.pointerId,ox:x,oy:y,x,y,pk:foeHas()};if(stk.R.pk)queue.push({t:'poke'})}});
ov.addEventListener('pointermove',e=>{const[x,y]=pt(e);if(e.pointerType==='mouse')mouse=[x,y];for(const k in stk){const s=stk[k];if(s&&s.id===e.pointerId){s.x=x;s.y=y;const d=hyp(s.x-s.ox,s.y-s.oy);if(k==='L'&&d>58){s.ox+=(s.x-s.ox)*(1-58/d);s.oy+=(s.y-s.oy)*(1-58/d)}}}});
function up(e,cancel){if(e.pointerType==='mouse'&&holdM&&e.button===0){holdM=false;if(mode==='match'){const d=mouseDir();queue.push({t:'shot',x:d[0],z:d[1]})}}
 for(const k in stk){const s=stk[k];if(s&&s.id===e.pointerId){stk[k]=null;if(k==='L'||cancel||mode!=='match'||s.pk)continue;const dx=s.x-s.ox,dy=s.y-s.oy,d=hyp(dx,dy),[wx,wz]=d<18?[0,0]:s2w(dx/d,dy/d);queue.push({t:k==='P'?'pass':'shot',x:wx,z:wz})}}}
ov.addEventListener('pointerup',e=>up(e));ov.addEventListener('pointercancel',e=>up(e,1));addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(!e.target.closest||!e.target.closest('.sheet,.mod'))e.preventDefault()},{passive:false});
const ray=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),0),hitv=new T.Vector3();
function mouseG(){if(!mouse||!me)return null;ray.setFromCamera({x:mouse[0]/W*2-1,y:-(mouse[1]/H)*2+1},cam);return ray.ray.intersectPlane(pl,hitv)}
function mouseDir(){const h=mouseG();return h?norm(h.x-me.x,h.z-me.z):[0,0,0]}
function holdIn(){const s=stk.R&&!stk.R.pk?stk.R:null;if(s){const x=s.x-s.ox,y=s.y-s.oy,d=hyp(x,y);return d<18?[1,0,0]:[1,...s2w(x/d,y/d)]}if(holdM){const d=mouseDir();return[1,d[0],d[1]]}return[0,0,0]}
function readIn(){const[x,z]=moveIn(),h=holdIn();Object.assign(me.in,{mx:x,mz:z,hold:h[0],ax:h[1],az:h[2]})}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(mode!=='match')return;if(!e.repeat){if(e.code==='KeyE')queue.push({t:'poke'});if(/^Shift/.test(e.code))queue.push({t:'deke'});if(e.code==='Space')queue.push({t:'pass',x:0,z:0});if(e.code==='Escape')$('pause').click();if(e.code==='KeyR'&&M.cfg.free&&!net)resetPuck()}keys[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault()});addEventListener('keyup',e=>delete keys[e.code]);addEventListener('blur',()=>{for(const k in keys)delete keys[k];stk.L=stk.R=stk.P=null;holdM=false});
function moveIn(){let x=0,y=0;if(stk.L){const dx=stk.L.x-stk.L.ox,dy=stk.L.y-stk.L.oy,d=hyp(dx,dy);if(d>7){const m=Math.min(1,d/48);x=dx/d*m;y=dy/d*m}}else{x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);const l=hyp(x,y);if(l>1){x/=l;y/=l}}return s2w(x,y)}
function drawAim(){aimP.visible=false;if(!me||mode!=='match'||M.puck.h!==me.i)return;const[h,ax,az]=holdIn(),s=stk.P;let dx,dz,c=0xffffff,len=13;
 if(h){const l=hyp(ax,az);[dx,dz]=l>.1?[ax,az]:faceAim(me);c=me.ch>1.4?0xff4b55:me.ch>=.84&&me.ch<=1.12?0x35d67c:0xffd028}
 else if(s&&hyp(s.x-s.ox,s.y-s.oy)>18){const d=hyp(s.x-s.ox,s.y-s.oy);[dx,dz]=s2w((s.x-s.ox)/d,(s.y-s.oy)/d);c=0x35d67c;len=16}else return;
 aimP.visible=true;aimP.position.x=M.puck.x;aimP.position.z=M.puck.z;aimP.rotation.y=Math.atan2(-dx,-dz);aimM.scale.set(.5,len,1);aimM.material.color.setHex(c);aimM.material.opacity=.5}
// ---- overlay ----
function txt(s,x,y,sz,c,f='"Titan One",Impact,sans-serif'){o2.font=sz+'px '+f;o2.textAlign='center';o2.textBaseline='middle';o2.lineJoin='round';o2.lineWidth=Math.max(3,sz*.22);o2.strokeStyle='#10243f';o2.strokeText(s,x,y);o2.fillStyle=c;o2.fillText(s,x,y)}
function bar(x,y,w,h,f,c){o2.fillStyle='#10243f';o2.fillRect(x-2,y-2,w+4,h+4);o2.fillStyle='#31445f';o2.fillRect(x,y,w,h);o2.fillStyle=c;o2.fillRect(x,y,w*cl(f,0,1),h)}
function disc(x,y,r,c,l='#10243f',lw=4){o2.beginPath();o2.arc(x,y,r,0,7);o2.fillStyle=c;o2.fill();if(lw){o2.lineWidth=lw;o2.strokeStyle=l;o2.stroke()}}
function overlay(dt){o2.setTransform(dpr,0,0,dpr,0,0);o2.clearRect(0,0,W,H);if(mode!=='match'||!M)return;
 for(const p of M.ps){const[x,y]=proj(p.x,3.1,p.z);txt(p.name,x,y,H<470?11:14,p.me?'#8dffb0':p.team===myTeam()?'#cfe5ff':'#ffd0d3');
  if(p.me){const[cx,cy]=proj(p.x,0,p.z);if(p.ch>0&&M.puck.h===p.i){const R=30,a0=-Math.PI*.5,m=1.5,A=v=>a0+TAU*Math.min(v,m)/m;o2.lineWidth=9;o2.strokeStyle='#10243f';o2.beginPath();o2.arc(cx,cy,R,0,7);o2.stroke();o2.lineWidth=6;o2.strokeStyle='#35d67c';o2.beginPath();o2.arc(cx,cy,R,A(.84),A(1.12));o2.stroke();o2.lineWidth=4;o2.strokeStyle=p.ch>1.4?'#ff4b55':p.ch>=.84&&p.ch<=1.12?'#fff':'#ffd028';o2.beginPath();o2.arc(cx,cy,R,a0,A(p.ch));o2.stroke()}
   for(let i=0;i<2;i++)bar(x-19+i*20,y+10,17,4,p.sta-i,'#37d5ff')}}
 for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt;if(f.t>.9){floats.splice(i,1);continue}const[x,y]=proj(f.x,2.4+f.t*2,f.z);o2.globalAlpha=1-Math.max(0,f.t-.5)*2.4;txt(f.s,x,y,18,f.c);o2.globalAlpha=1}
 const[kx,ky]=proj(M.puck.x,0,M.puck.z);if(M.puck.h<0&&(kx<0||kx>W||ky<0||ky>H)){const a=Math.atan2(ky-H/2,kx-W/2),x=cl(kx,28,W-28),y=cl(ky,28,H-28);o2.save();o2.translate(x,y);o2.rotate(a);o2.beginPath();o2.moveTo(16,0);o2.lineTo(-8,-11);o2.lineTo(-8,11);o2.closePath();o2.fillStyle='#ffd028';o2.fill();o2.lineWidth=3;o2.strokeStyle='#10243f';o2.stroke();o2.restore()}
 if(touch&&me&&!paused){const L=layout(),has=M.puck.h===me.i;
  {const s=stk.L,b=s?[s.ox,s.oy]:L.mv,r=L.mv[2];o2.globalAlpha=s?.6:.35;disc(b[0],b[1],r,'#10243f80','#fff',3);let kx=b[0],ky=b[1];if(s){const d=Math.max(1,hyp(s.x-s.ox,s.y-s.oy)),m=Math.min(d,r*.8);kx+=(s.x-s.ox)/d*m;ky+=(s.y-s.oy)/d*m}disc(kx,ky,r*.45,'#fff','#10243f',3);o2.globalAlpha=1}
  const foe=foeHas(),btn=(A,s,c,l,f,a=.85)=>{let x=A[0],y=A[1];o2.globalAlpha=a;if(s){disc(x,y,A[2]*1.15,'#10243f66','#ffffff80',2);const d=Math.max(1,hyp(s.x-s.ox,s.y-s.oy)),m=Math.min(d,A[2]*.8);x+=(s.x-s.ox)/d*m;y+=(s.y-s.oy)/d*m}disc(x,y,A[2],c);txt(l,x,y,A[2]*f,'#fff');o2.globalAlpha=1};
  btn(L.atk,stk.R,foe?'#f0474f':has?'#2b8cff':'#4a79a8',foe?'Poke':'Shoot',.4);btn(L.pass,stk.P,'#22a868',has?'Pass':'Call',.46);btn(L.deke,null,me.sta>=1?'#f2a516':'#6c7787',has?'Deke':'Burst',.43)}
}
let hudK='';function hud(){const a=myTeam(),f=M.cfg,t=Math.ceil(M.clock),s=f.free?'Practice':M.ot?'OT':f.time?Math.floor(t/60)+':'+String(t%60).padStart(2,'0'):f.goals?'First to '+f.goals:'No limit',k=M.sc+s+a;if(k!==hudK){hudK=k;$('s0').textContent=M.sc[a];$('s1').textContent=M.sc[1-a];$('clk').textContent=s}}
// ---- screens ----
const SCR=['home','custom','friends','lobby','hud','pmod','emod'];function show(...on){for(const s of SCR)$(s).classList.toggle('on',on.includes(s))}
let homeH=null;function homeHero(){if(homeH)sc.remove(homeH);homeH=makeHero(hero,BLUE);if(hero===1)homeH.scale.setScalar(1.1);sc.add(homeH);const h=HEROES[hero];$('hname').textContent=h.name;$('hrole').textContent=h.role;$('ha').textContent=h.d;['Speed','Shot','Hands'].forEach((n,i)=>{[...$('st'+i).children].forEach((e,j)=>e.className=j<h.b[i]?'f':'')});store.set('hero',hero);if(net&&net.room)net.room.presence({c:hero}).catch(()=>{})}
function goHome(){if(net)leaveNet();mode='home';M=null;me=null;paused=false;sc.remove(grp);grp=new T.Group();sc.add(grp);puckM.visible=false;trail.forEach(m=>m.visible=false);aimP.visible=false;$('toast').classList.remove('on');$('tro').textContent=tro;homeHero();show('home')}
const myName=()=>nick||'You';
function rosterFor(cfg,humans){const r=[],c=[0,0],cap=[cfg.a,cfg.b];for(const h of humans){let t=h.t?1:0;if(c[t]>=cap[t])t=1-t;if(c[t]>=cap[t])continue;c[t]++;r.push({c:h.c,team:t,name:h.name,peer:h.peer,me:h.me,bot:0})}
 const names=[...BOTN].sort(()=>rnd()-.5),pool=t=>{const used=r.filter(x=>x.team===t).map(x=>x.c),o=[0,1,2,3,4,5].filter(x=>!used.includes(x));return o[Math.floor(rnd(o.length))]};
 for(const t of[0,1])while(c[t]<cap[t]){c[t]++;r.push({c:pool(t),team:t,name:names.pop()||'Bot',bot:1})}return r.sort((a,b)=>a.team-b.team)}
function start(cfg,kind,roster){last={cfg,kind};if(homeH){sc.remove(homeH);homeH=null}roster=roster||rosterFor(cfg,[{c:hero,name:myName(),me:1,t:cfg.a?0:1}]);newMatch(cfg,roster);begin()}
function begin(){me=M.ps.find(p=>p.me)||null;buildScene();mode='match';paused=false;queue=[];stk.L=stk.R=stk.P=null;holdM=false;hudK='';tacc=0;$('fp').classList.toggle('on',!!M.cfg.free);$('fpg').textContent='Goalies: '+(M.cfg.goalies?'on':'off');show('hud');doCam(0,1);toast(M.cfg.free?'Free play':'Face-off','','#fff',1300)}
function quick(n){return{a:n,b:n,time:150,goals:5,diff:tro<40?0:tro<150?1:2,map:0,goalies:1,fast:0,stam:0}}
function endMatch(){const w=M.win,a=myTeam();let d=0;if(last&&last.kind==='quick'&&!net){d=w===a?10:-4;d=Math.max(-tro,d);tro+=d;store.set('tro',tro)}
 const best=[...M.ps].sort((p,q)=>q.st-p.st)[0];setTimeout(()=>{if(mode!=='match'||!M||M.ph!=='end')return;show('hud','emod');const won=w===a;$('eres').textContent=w<0?'Tie game':won?'Victory!':'Defeat';$('eres').style.color=won?'#ffd028':'#fff';$('esub').textContent=M.sc[a]+' – '+M.sc[1-a]+(best?' · Star player: '+best.name:'')+(d?' · '+(d>0?'+':'')+d+' trophies':'');
  const tb=$('etab');tb.textContent='';const add=(c,h,u)=>{const r=document.createElement('tr');if(u)r.className='u';for(const x of c){const e=document.createElement(h);e.textContent=x;r.append(e)}tb.append(r)};add(['Skater','Goals','Assists','Steals'],'th');for(const p of[...M.ps].sort((p,q)=>(p.team!==a)-(q.team!==a)||q.st-p.st))add([p.name+(p.team===a?'':' (them)'),p.g,p.as,p.tk],'td',p.me);
  $('again').style.display=net&&net.role==='client'?'none':'';$('emenu').textContent=net?'Leave':'Menu';if(won)[523,659,784,1047].forEach((f,i)=>tone(f,f,.22,.12,'square',i*.13));else[400,340,280].forEach((f,i)=>tone(f,f*.95,.25,.1,'triangle',i*.18))},1400)}
function seg(box,opts,get,set){box.textContent='';for(const[v,l]of opts){const b=document.createElement('button');b.textContent=l;b.className=get()===v?'on':'';b.setAttribute('aria-pressed',get()===v);b.onclick=()=>{set(v);seg(box,opts,get,set)};box.append(b)}}
const OPT=[['a','Your team',[[1,'1'],[2,'2'],[3,'3']]],['b','Opponents',[[0,'None'],[1,'1'],[2,'2'],[3,'3']]],['time','Match length',[[60,'1 min'],[150,'2:30'],[300,'5 min'],[0,'No clock']]],['goals','Goals to win',[[1,'1'],[3,'3'],[5,'5'],[10,'10'],[0,'Off']]],['diff','Bot skill',[[0,'Rookie'],[1,'Pro'],[2,'All-Star']]],['map','Rink',[[0,'Arena'],[1,'Bumpers'],[2,'Pond']]],['goalies','Goalies',[[1,'On'],[0,'Off']]],['fast','Puck speed',[[0,'Normal'],[1,'Fast']]],['stam','Deke energy',[[0,'Normal'],[1,'Unlimited']]]];
function openCustom(){const o=$('opts');o.textContent='';for(const[k,l,vs]of OPT){const w=document.createElement('div'),d=document.createElement('div');d.className='lab';d.textContent=net&&k==='a'?'Blue team':net&&k==='b'?'Red team':l;const s=document.createElement('div');s.className='seg';w.append(d,s);o.append(w);seg(s,vs,()=>custom[k],v=>{custom[k]=v;store.set('cus',custom)})}$('cgo').textContent=net?'Done':'Start';$('cback').style.display=net?'none':'';show('custom')}
$('nick').value=nick;$('nick').oninput=e=>{nick=e.target.value.replace(/[^\p{L}\p{N} _.-]/gu,'').slice(0,10).trim();store.set('nick',nick)};
$('prev').onclick=()=>{hero=(hero+5)%6;homeHero();tone(500,600,.06,.08)};$('next').onclick=()=>{hero=(hero+1)%6;homeHero();tone(500,600,.06,.08)};
const sndL=()=>$('snd').textContent=sound?'Sound on':'Sound off';sndL();$('snd').onclick=()=>{sound=!sound;store.set('snd',sound);sndL()};
seg($('size'),[[1,'1v1'],[2,'2v2'],[3,'3v3']],()=>size,v=>{size=v;store.set('size',v)});
$('play').onclick=()=>start(quick(size),'quick');$('bfree').onclick=()=>start({a:1,b:0,time:0,goals:0,diff:1,map:0,goalies:1,fast:0,stam:1,free:1},'free');
$('bcus').onclick=openCustom;$('cback').onclick=()=>show('home');$('cgo').onclick=()=>{if(net){show('lobby');drawLobby()}else start({...custom},'custom')};
$('bfr').onclick=()=>show('friends');$('fback').onclick=()=>show('home');
$('pause').onclick=()=>{paused=!net;show('hud','pmod')};$('resume').onclick=()=>{paused=false;lastT=0;show('hud')};$('quit').onclick=goHome;$('emenu').onclick=goHome;
$('again').onclick=()=>{if(net)return hostStart();last.kind==='quick'?start(quick(size),'quick'):start(last.cfg,last.kind)};
$('fpr').onclick=()=>{if(M){resetPuck();if(me){M.puck.x=me.x+me.fx*2.5;M.puck.z=cl(me.z+me.fz*2.5,-22,22);M.puck.x=cl(M.puck.x,-15,15)}}};
$('fpg').onclick=()=>{M.cfg.goalies=M.cfg.goalies?0:1;M.gs=[];gviews.forEach(v=>grp.remove(v));gviews=[];if(M.cfg.goalies)for(const t of[0,1]){M.gs.push({team:t,x:0,z:-atkDir(t)*(GL-1),vx:0,slow:0,lag:[],hold:0,sv:0});const v=makeHero(0,tcol(t),1);v.scale.setScalar(1.12);grp.add(v);gviews.push(v)}$('fpg').textContent='Goalies: '+(M.cfg.goalies?'on':'off')};
$('fpb').onclick=()=>{if(M.ps.length>=6)return msg('That’s the max: 3v3');const n=[0,0];M.ps.forEach(p=>n[p.team]++);const t=n[1]<n[0]?1:0,p=newPlayer(M.ps.length,{c:Math.floor(rnd(6)),team:t,name:BOTN[M.ps.length],bot:1});p.z=-atkDir(t)*8;p.x=rnd(6,-6);M.ps.push(p);addView(p)};
// ---- online ----
let R=null;const roomP=(async()=>{try{return window.claude&&claude.use?await claude.use('room'):null}catch(e){return null}})();roomP.then(r=>R=r);
const num=(v,a,b,d=0)=>Number.isFinite(v)?cl(v,a,b):d,nm=s=>(typeof s==='string'?s:'').replace(/[^\p{L}\p{N} _.-]/gu,'').slice(0,10)||'Friend';
async function getRoom(){if(R)return R;msg('Connecting…');const r=await Promise.race([roomP,new Promise(f=>setTimeout(()=>f(null),9000))]);if(!r)msg('Online play isn’t available here. Open the page on claude.ai or in the Claude app, signed in.');return r}
async function enter(code,role){if(net)return;const r=await getRoom();if(!r||net)return;let room;try{room=await r.join('g-'+code.toLowerCase())}catch(e){return msg('Couldn’t join that room. Try again.')}
 net={role,room,code:code.toUpperCase(),host:null,seq:0,acts:[],seen:{},mid:0,evq:0,sendT:0};lobbyTeam=role==='host'?0:1;
 const N=net;N.off=room.onPeers(c=>{if(net!==N)return;if(N.role==='client'){if(!N.host){const h=c.peers.find(p=>p.presence.h===1&&!p.sameTab);if(h)N.host=h.peer}const h=N.host&&c.peers.find(p=>p.peer===N.host);if(h)recv(h.presence);else if(c.left.some(p=>p.peer===N.host)){msg('The host left the game.');goHome();return}}else if(mode==='match')hostRoster();if(mode==='lobby')drawLobby()},()=>{if(net===N){msg('Connection lost.');goHome()}});
 room.presence(role==='host'?{h:1,n:nick||'Host',c:hero,t:lobbyTeam}:{n:nick||'Friend',c:hero,t:lobbyTeam}).catch(()=>{});mode='lobby';show('lobby');drawLobby();
 if(role==='client')setTimeout(()=>{if(net===N&&!N.host){msg('No game found with that code.');goHome();show('friends')}},6000)}
function leaveNet(){const n=net;net=null;try{n.off&&n.off();n.room.leave().catch(()=>{})}catch(e){}}
$('fhost').onclick=()=>enter(Array.from({length:4},()=>'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(rnd(23))]).join(''),'host');
$('fjoin').onclick=()=>{const c=$('jc').value.trim().toUpperCase();/^[A-Z]{4}$/.test(c)?enter(c,'client'):msg('Codes are 4 letters.')};
function peersIn(){return net.room.peers().filter(p=>p.kind==='viewer'&&typeof p.presence.n==='string')}
function drawLobby(){if(!net)return;$('code').textContent=net.code;const host=net.role==='host';$('lh').textContent=host?'Friends tap Friends, then enter this code.':net.host?'Waiting for the host to start…':'Looking for the host…';const b=$('pls');b.textContent='';for(const p of peersIn()){const d=document.createElement('div');d.className='pl'+(p.presence.t?' t1':'');const a=document.createElement('span'),c=document.createElement('span');a.textContent=nm(p.presence.n)+(p.sameTab?' (you)':'');c.textContent=HEROES[num(p.presence.c,0,5)|0].name;d.append(a,c);b.append(d)}$('lgo').style.display=$('lset').style.display=host?'':'none'}
$('lteam').onclick=()=>{lobbyTeam=1-lobbyTeam;net.room.presence({t:lobbyTeam}).catch(()=>{});setTimeout(drawLobby,60)};$('lset').onclick=openCustom;$('lback').onclick=goHome;$('lgo').onclick=()=>hostStart();
function hostStart(){const hs=peersIn().map(p=>({c:num(p.presence.c,0,5)|0,t:p.presence.t?1:0,name:nm(p.presence.n),peer:p.peer,me:p.sameTab})).sort((a,b)=>(b.me?1:0)-(a.me?1:0));const cfg={...custom};if(hs.length>1&&!cfg.b)cfg.b=1;if(hs.length>cfg.a+cfg.b){cfg.a=cfg.b=3}start(cfg,'net',rosterFor(cfg,hs));net.seen={};sendRoster()}
function sendRoster(){net.room.presence({g:{id:M.id,...M.cfg},r:M.ps.map(p=>[p.c,p.team,p.name,p.peer||0])}).catch(()=>{})}
function hostRoster(){if(!M||!net||net.role!=='host')return;const ps=peersIn(),ids=new Set(ps.map(p=>p.peer));let ch=0;for(const p of M.ps)if(p.peer&&!p.me&&!ids.has(p.peer)){p.peer=null;p.bot=true;ch=1}
 for(const q of ps){if(q.sameTab||M.ps.some(p=>p.peer===q.peer))continue;const t=q.presence.t?1:0,s=M.ps.find(p=>p.bot&&p.team===t)||M.ps.find(p=>p.bot);if(s){s.bot=false;s.peer=q.peer;s.name=nm(q.presence.n);s.in={mx:0,mz:0,hold:0,ax:0,az:0};ch=1}}if(ch)sendRoster()}
const f2=v=>Math.round(v*100)/100;
function hostNet(dt){for(const q of net.room.peers()){if(q.sameTab)continue;const p=M.ps.find(p=>p.peer===q.peer),i=q.presence.i;if(!p||!i)continue;let x=num(i.x,-1,1),z=num(i.z,-1,1),l=hyp(x,z);if(l>1){x/=l;z/=l}p.in.mx=x;p.in.mz=z;p.in.hold=i.h?1:0;p.in.ax=num(i.u,-1,1);p.in.az=num(i.v,-1,1);const as=Array.isArray(i.a)?i.a.slice(0,4):[];const mx=as.reduce((m,a)=>Math.max(m,num(a&&a[0],0,1e9)),0);if(net.seen[q.peer]===undefined||i.m!==M.id){net.seen[q.peer]=mx;continue}for(const a of as)if(Array.isArray(a)&&a[0]>net.seen[q.peer]&&['shot','pass','deke','poke'].includes(a[1]))p.acts.push({t:a[1],x:num(a[2],-1,1),z:num(a[3],-1,1)});net.seen[q.peer]=Math.max(net.seen[q.peer],mx)}
 net.sendT-=dt;if(net.sendT<=0){net.sendT=1/24;const k=M.puck;net.room.presence({s:{id:M.id,n:(net.sn=(net.sn||0)+1),h:M.ph,c:Math.ceil(M.clock),o:M.ot,sc:M.sc,w:M.win,k:[k.x,k.z,k.vx,k.vz,k.h,k.hot>0?1:0].map(f2),p:M.ps.map(p=>[p.x,p.z,p.vx,p.vz,Math.atan2(p.fx,p.fz),...PF.map(n=>p[n])].map(f2)),g:M.gs.map(g=>[g.x,g.vx].map(f2)),e:M.evs.slice(-8)}}).catch(()=>{})}}
function recv(h){const g=h.g,s=h.s;if(!g||!Array.isArray(h.r))return;const rk=JSON.stringify(h.r);
 if(g.id!==net.mid||mode==='lobby'||rk!==net.rk){const fresh=g.id!==net.mid||mode==='lobby';net.rk=rk;const mine=net.room.peers().find(p=>p.sameTab),my=mine&&mine.peer;
  const ro=h.r.slice(0,6).map(r=>({c:num(r[0],0,5)|0,team:r[1]?1:0,name:nm(r[2]),peer:r[3],me:r[3]===my,bot:0}));
  const keep=M;const keepEv=onEv;onEv=()=>{};const cfg={};for(const k of['a','b','time','goals','diff','map','goalies','fast','stam'])cfg[k]=num(g[k],0,999);cfg.map=cl(cfg.map|0,0,2);newMatch(cfg,ro);onEv=keepEv;net.mid=g.id;M.id=g.id;net.evq=s&&s.id===g.id&&Array.isArray(s.e)&&s.e.length?s.e[s.e.length-1][0]:0;if(!fresh&&keep)M.sc=keep.sc;if(homeH){sc.remove(homeH);homeH=null}last={cfg,kind:'net'};begin();if(!me)msg('This game is full, so you’re watching.')}
 if(s&&s.id===net.mid&&s.n!==net.sn){net.sn=s.n;net.age=0;net.snap=s;
  M.ph=['count','play','goal','end'].includes(s.h)?s.h:'play';M.clock=num(s.c,0,9999);M.ot=s.o?1:0;M.win=num(s.w,-1,1);M.sc=[num(s.sc&&s.sc[0],0,999),num(s.sc&&s.sc[1],0,999)];
  (s.p||[]).forEach((a,i)=>{const p=M.ps[i];if(!p||!Array.isArray(a))return;p.net={x:num(a[0],-40,40),z:num(a[1],-40,40),vx:num(a[2],-60,60),vz:num(a[3],-60,60),f:num(a[4],-4,4)};PF.forEach((n,j)=>p[n]=num(a[5+j],0,9999));if(p.net.vx===undefined)return;if(p!==me){p.vx=p.net.vx;p.vz=p.net.vz}});
  const k=M.puck,a=s.k||[];k.net={x:num(a[0],-40,40),z:num(a[1],-40,40)};k.vx=num(a[2],-80,80);k.vz=num(a[3],-80,80);k.h=num(a[4],-1,5,-1);k.hot=a[5]?.1:0;
  if(M.gs.length>(s.g||[]).length)M.gs=[];(s.g||[]).forEach((a,i)=>{const g=M.gs[i];if(g){g.nx=num(a[0],-6,6);g.vx=num(a[1],-9,9)}});
  for(const e of(s.e||[]).slice(0,10))if(Array.isArray(e)&&e[0]>net.evq){net.evq=e[0];const b=e.slice(1);if(b.slice(1).every(v=>typeof v==='number'&&isFinite(v)))onEv(b)}}}
function clientStep(dt){net.age=(net.age||0)+dt;const ex=Math.min(net.age,.15),f=1-Math.exp(-15*dt);
 if(me){readIn();const I=me.in;while(queue.length){const a=queue.shift();net.acts.push([++net.seq,a.t,f2(a.x||0),f2(a.z||0)]);if(net.acts.length>4)net.acts.shift()}net.sendT-=dt;if(net.sendT<=0){net.sendT=1/24;net.room.presence({i:{x:f2(I.mx),z:f2(I.mz),h:I.hold,u:f2(I.ax),v:f2(I.az),a:net.acts,m:M.id}}).catch(()=>{})}}else queue=[];
 for(const p of M.ps){const n=p.net;if(p.sw>0)p.sw-=dt;if(!n)continue;const tx=n.x+n.vx*ex,tz=n.z+n.vz*ex;
  if(p===me&&M.ph==='play'&&p.dk<=0&&p.pk<=0){moveP(p,dt);const d=hyp(tx-p.x,tz-p.z),c=d>4?1:1-Math.exp(-(d>1.5?7:3.5)*dt);p.x+=(tx-p.x)*c;p.z+=(tz-p.z)*c}
  else{const c=hyp(tx-p.x,tz-p.z)>5?1:f;p.x+=(tx-p.x)*c;p.z+=(tz-p.z)*c;if(p===me){p.vx=n.vx;p.vz=n.vz}const a=Math.atan2(p.fx,p.fz),d=((n.f-a+Math.PI*3)%TAU)-Math.PI,na=a+d*f;p.fx=Math.sin(na);p.fz=Math.cos(na)}}
 const k=M.puck;if(k.net){let tx=k.net.x+k.vx*ex,tz=k.net.z+k.vz*ex;if(me&&k.h===me.i){tx=me.x+me.fx*1.2+me.fz*.25;tz=me.z+me.fz*1.2-me.fx*.25}const c=hyp(tx-k.x,tz-k.z)>9?1:1-Math.exp(-22*dt);k.x+=(tx-k.x)*c;k.z+=(tz-k.z)*c}
 for(const g of M.gs){g.x+=((g.nx||0)-g.x)*f}}
// ---- loop ----
let lastT=0,tacc=0,cT=0;function frame(ts){requestAnimationFrame(frame);const t=ts/1000;let dt=lastT?Math.min(.1,t-lastT):.016;lastT=t;
 if(mode==='match'&&M){
  if(net&&net.role==='client')clientStep(dt);
  else if(!paused){if(me){readIn();while(queue.length)me.acts.push(queue.shift())}else queue=[];if(net)hostNet(dt);tacc+=dt;let n=0;while(tacc>=1/60&&n++<6){step(1/60);tacc-=1/60}if(n>6)tacc=0}
  if(M){drawMatch(dt,t);drawAim();doCam(dt);hud()}
 }else if(homeH){homeH.position.set(0,0,0);homeH.rotation.y=Math.sin(t*.8)*.45;const u=homeH.userData;u.b.position.y=Math.abs(Math.sin(t*2.4))*.07;u.st.rotation.y=Math.sin(t*2.4)*.12;const ls=W>H;cam.position.set(ls?1.9:0,2.5,ls?9.5:10.5);cam.lookAt(ls?1.9:0,ls?1.35:-.15,0);sc.fog.near=40;sc.fog.far=80;sun.position.set(-7,18,12);sun.target.position.set(0,0,0);aimP.visible=false}
 hype=Math.max(0,hype-dt);if((cT-=dt)<=0){cT=hype>0?0:.12;crowdUp(t,hype>0)}
 drawFx(dt);overlay(dt);ren.render(sc,cam)}
addEventListener('resize',resize);document.addEventListener('focusout',()=>setTimeout(resize,250));resize();goHome();requestAnimationFrame(frame);
