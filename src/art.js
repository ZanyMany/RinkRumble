// ===== 3D SCENE: arena, skaters, effects =====
const T=THREE,ren=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const SKY=0x0d2444,sc=new T.Scene();sc.background=new T.Color(SKY);sc.fog=new T.Fog(SKY,48,85);
const cam=new T.PerspectiveCamera(38,1,.5,140);
sc.add(new T.HemisphereLight(0xf2faff,0x8fb4e0,.72));
const sun=new T.DirectionalLight(0xfff3dd,.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-32,right:32,top:30,bottom:-30,near:1,far:70});sun.shadow.bias=-.002;sc.add(sun,sun.target);
const gmap=new T.DataTexture(new Uint8Array([150,205,255]),3,1,T.LuminanceFormat);gmap.needsUpdate=true;
const mats={},mat=c=>mats[c]||(mats[c]=new T.MeshToonMaterial({color:c,gradientMap:gmap}));
const toonV=new T.MeshToonMaterial({vertexColors:true,gradientMap:gmap}),line=new T.MeshBasicMaterial({color:0x10243f,side:T.BackSide});
const GEO={s:new T.SphereGeometry(1,14,10),c:new T.CylinderGeometry(1,1,1,14),k:new T.ConeGeometry(1,1,10),b:new T.BoxGeometry(1,1,1)};
const canvasTex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return new T.CanvasTexture(c)};
function part(g,geo,c,x,y,z,sx,sy=sx,sz=sx,o=0,rx=0,ry=0,rz=0){const m=new T.Mesh(GEO[geo],typeof c==='number'?mat(c):c);m.userData.c=c;m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;if(o){const l=new T.Mesh(GEO[geo],line),w=geo==='s'?.09:.1;l.scale.set(1+w/sx,1+w/sy,1+w/sz);m.add(l)}g.add(m);return m}
// Merge a skater's many little shapes into one mesh per moving part, so a skater costs about ten draws, not eighty.
function merge(list,colour){let nv=0,ni=0;for(const[g]of list){nv+=g.attributes.position.count;ni+=g.index.count}
 const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=colour?new Float32Array(nv*3):null,idx=new Uint16Array(ni),C=new T.Color();let v=0,i=0;
 for(const[src,mx,c]of list){const g=src.clone().applyMatrix4(mx),n=g.attributes.position.count;pos.set(g.attributes.position.array,v*3);nor.set(g.attributes.normal.array,v*3);
  if(col){C.setHex(c);for(let q=0;q<n;q++)col.set([C.r,C.g,C.b],(v+q)*3)}const ix=g.index.array;for(let q=0;q<ix.length;q++)idx[i++]=ix[q]+v;v+=n;g.dispose()}
 const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(pos,3));r.setAttribute('normal',new T.BufferAttribute(nor,3));if(col)r.setAttribute('color',new T.BufferAttribute(col,3));r.setIndex(new T.BufferAttribute(idx,1));return r}
function bake(g){const solid=[],out=[];for(const m of[...g.children]){if(m.isGroup){bake(m);continue}m.updateMatrix();solid.push([m.geometry,m.matrix,m.userData.c]);for(const l of m.children){l.updateMatrix();out.push([l.geometry,m.matrix.clone().multiply(l.matrix)])}g.remove(m)}
 if(solid.length){const m=new T.Mesh(merge(solid,1),toonV);m.castShadow=true;g.add(m)}if(out.length)g.add(new T.Mesh(merge(out),line))}
function dispose(root){root.traverse(m=>{if(m.isMesh&&!Object.values(GEO).includes(m.geometry)&&m.geometry!==numGeo)m.geometry.dispose()})}
const numGeo=new T.PlaneGeometry(1,1),numMats={};
const numMat=n=>numMats[n]||(numMats[n]=new T.MeshBasicMaterial({transparent:true,polygonOffset:true,polygonOffsetFactor:-2,map:canvasTex(64,64,x=>{x.font='900 46px Impact,Arial Black,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=8;x.strokeStyle='#10243f';x.strokeText(n,32,34);x.fillStyle='#fff';x.fillText(n,32,34)})}));
const RED=0xff4b55,JERSEYS=[0x2b8cff,0x14b8a6,0x22b04c,0x8b5cf6,0x39465e,0xf2b51d],STICKS=[[0xd99a4e,0x10243f],[0x2a2f3a,0xe8eef5],[0xffffff,0xff3b4e],[0x9be7ff,0xffffff],[0x52f06a,0x10243f],[0xffc21a,0x8a5a00]];
function hat(h,i,team){
 if(i===1)part(h,'c',team,0,.27,0,.69,.16,.66,1);
 if(i===2){part(h,'c',0x10243f,0,.34,0,.64,.1,.62);part(h,'b',0x37d5ff,0,.36,.52,.86,.28,.2,1)}
 if(i===3){part(h,'c',0x20242e,0,.6,-.05,.72,.08,.7,1);part(h,'c',0x20242e,0,.92,-.05,.45,.6,.45,1);part(h,'c',0xff4b55,0,.72,-.05,.47,.13,.47)}
 if(i===4)for(let a=0;a<12;a++)part(h,'s',0xffe98a,Math.sin(a/12*TAU)*.5,1.15,Math.cos(a/12*TAU)*.5,.14);
 if(i===5){part(h,'c',0xffc21a,0,.62,0,.48,.26,.48,1);for(let a=0;a<6;a++){part(h,'k',0xffc21a,Math.sin(a/6*TAU)*.4,.88,Math.cos(a/6*TAU)*.4,.15,.36,.15,1)}part(h,'s',0xff4b55,0,.64,.48,.1)}}
function makeHero(c,team,gk,k=[0,0],n=0){const g=new T.Group(),b=new T.Group();g.add(b);const u=g.userData={b,legs:[]};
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
 const st=new T.Group();st.position.set(.45*fat,.95,.5);st.rotation.x=-.15;const sk=STICKS[k[0]]||STICKS[0];part(st,'b',gk?0xe8eef5:sk[0],0,-.28,.3,.1,.1,1.5,1,.95);for(let i=0;i<3;i++)part(st,'b',gk?0x10243f:sk[1],0,.18-i*.24,.63-i*.17-.5,.115,.115,.1,0,.95);part(st,'b',gk?0xffffff:sk[1],-.16,-.84,.86,gk?.62:.5,gk?.22:.14,.16,1);if(gk){part(st,'b',team,-1.25,.1,.05,.34,.44,.3,1);part(st,'b',0xffffff,.18,.1,-.05,.46,.6,.16,1)}b.add(st);u.st=st;
 // jersey: shoulder yoke, hem stripe, pants
 part(b,'s',0xffffff,0,1.36,-.02,.46*fat,.2,.4*fat);part(b,'c',0x1d2b45,0,.64,0,.5*fat,.26,.42*fat,1);
 if(!gk)hat(h,k[1],team);
 bake(g);if(n){const p=new T.Mesh(numGeo,numMat(n));p.position.set(0,1.14,-.52*fat);p.rotation.y=Math.PI;p.scale.setScalar(.62);b.add(p)}
 return g}

// ----- rink -----
function rr(w,l,r){const s=new T.Shape();s.moveTo(-w+r,-l);s.lineTo(w-r,-l);s.absarc(w-r,-l+r,r,-Math.PI/2,0);s.lineTo(w,l-r);s.absarc(w-r,l-r,r,0,Math.PI/2);s.lineTo(-w+r,l);s.absarc(-w+r,l-r,r,Math.PI/2,Math.PI);s.lineTo(-w,-l+r);s.absarc(-w+r,-l+r,r,Math.PI,Math.PI*1.5);return s}

function iceTex(map){return canvasTex(1088,1984,(x,w,h)=>{const S=32,X=v=>544+v*S,Y=v=>992+v*S,red='#f2505c',blue='#3f97f5',base=['#e6f6fe','#e2f2fb','#c2e6f4'][map];
 x.fillStyle=base;x.fillRect(0,0,w,h);
 for(let i=0;i<60;i++){const a=rnd(w),b=rnd(h),r=rnd(260,90),g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,i%2?'rgba(255,255,255,.35)':'rgba(150,205,235,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)}
 x.strokeStyle='#9ccbe4';for(let i=0;i<260;i++){x.globalAlpha=rnd(.5,.15);x.lineWidth=rnd(1.8,.6);x.beginPath();x.arc(rnd(w),rnd(h),rnd(190,20),rnd(6),0,i%2);const a=rnd(6);x.beginPath();x.arc(rnd(w),rnd(h),rnd(190,20),a,a+rnd(.9,.2));x.stroke()}x.globalAlpha=1;
 x.fillStyle=red;x.fillRect(0,Y(0)-8,w,16);x.fillStyle=base;for(let i=0;i<w;i+=48)x.fillRect(i+16,Y(0)-3,20,6);
 x.fillStyle=blue;for(const s of[-9.5,9.5])x.fillRect(0,Y(s)-10,w,20);
 x.fillStyle=base;x.beginPath();x.arc(X(0),Y(0),4.6*S,0,7);x.fill();x.lineWidth=7;x.strokeStyle=blue;x.stroke();
 x.save();x.translate(X(0),Y(0));x.rotate(Math.PI/2*-1);x.fillStyle='#ffd028';x.beginPath();for(let i=0;i<10;i++){const r=i%2?58:122,a=i*Math.PI/5-Math.PI/2;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();x.fill();x.lineWidth=8;x.strokeStyle='#10243f';x.lineJoin='round';x.stroke();
 x.font='400 50px "Titan One",Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';for(const[t,y]of[['RINK',-24],['RUMBLE',26]]){x.lineWidth=12;x.strokeText(t,0,y);x.fillStyle='#fff';x.fillText(t,0,y)}x.restore();
 const dot=(a,b)=>{x.fillStyle=red;x.beginPath();x.arc(X(a),Y(b),12,0,7);x.fill()};
 for(const a of[-1,1])for(const b of[-1,1]){dot(a*9.5,b*7.3);x.lineWidth=5;x.strokeStyle=red;x.beginPath();x.arc(X(a*9.5),Y(b*18),3.4*S,0,7);x.stroke();dot(a*9.5,b*18);for(const p of[-1,1])for(const q of[-1,1]){x.beginPath();x.moveTo(X(a*9.5+p*.9),Y(b*18+q*.6));x.lineTo(X(a*9.5+p*.9),Y(b*18+q*1.7));x.moveTo(X(a*9.5+p*.9),Y(b*18+q*.6));x.lineTo(X(a*9.5+p*1.9),Y(b*18+q*.6));x.stroke()}}
 for(const s of[-1,1]){x.fillStyle=red;x.fillRect(0,Y(s*GL)-3,w,6);x.lineWidth=4;x.strokeStyle=red;x.beginPath();for(const p of[-1,1]){x.moveTo(X(p*4.6),Y(s*GL));x.lineTo(X(p*6.4),Y(s*HL))}x.stroke();
  x.fillStyle='#8fd0ff';x.beginPath();x.arc(X(0),Y(s*GL),3.9*S,s>0?Math.PI:0,s>0?TAU:Math.PI);x.fill();x.lineWidth=5;x.stroke()}})}
const iceG=new T.ShapeGeometry(rr(HW,HL,CR),14);{const p=iceG.attributes.position,uv=iceG.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+HW)/(HW*2),(p.getY(i)+HL)/(HL*2))}
const iceTs=[],iceFor=i=>{if(!iceTs[i]){iceTs[i]=iceTex(i);iceTs[i].anisotropy=8}return iceTs[i]};
const ice=new T.Mesh(iceG,new T.MeshLambertMaterial({map:iceFor(0),color:0xc6d8e6}));ice.rotation.x=-Math.PI/2;ice.receiveShadow=true;sc.add(ice);
if(document.fonts&&document.fonts.ready)document.fonts.load('20px "Titan One"').then(()=>{iceTs.length=0;ice.material.map=iceFor(M?M.cfg.map:0);ice.material.needsUpdate=true}).catch(()=>{});
function ring(w0,w1,y0,y1,c,o=1){const s=rr(HW+w1,HL+w1,CR+w1);s.holes.push(new T.Path(rr(HW+w0,HL+w0,CR+w0).getPoints(14)));const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false,curveSegments:14}),o<1?new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}):new T.MeshLambertMaterial({color:c}));m.rotation.x=-Math.PI/2;m.position.y=y0;sc.add(m);return m}
ring(0,.5,-.2,1.05,0xf7fbff);ring(-.03,.53,.02,.26,0xffd028);const trim=ring(-.04,.56,1.05,1.2,0x2b8cff);ring(.18,.26,1.2,2.7,0xbfe6ff,.1);ring(.14,.3,2.66,2.74,0xe8f6ff,.5);
[0,1,2,3].forEach(i=>ring(.6+i*2,2.6+i*2,-.5,.1+i*.95,[0x1f4c7c,0x1a426e,0x153860,0x112f53][i]));ring(8.6,9,-.5,7.5,0x0b1f3b);
// sponsor boards (all invented)
{const ADS=[['MOOSE JUICE','#7a4a2c','#fff'],['ZIP SKATES','#f58a3c','#10243f'],['RINK RUMBLE','#10243f','#ffd028'],['FROSTBITE COLA','#2b8cff','#fff'],["PUCKO'S PIZZA",'#e5484f','#fff'],['ICE COLD BATTERIES','#ffd028','#10243f']];
 const t=canvasTex(2048,64,(x,w,h)=>{const n=ADS.length,q=w/n;ADS.forEach(([s,b,f],i)=>{x.fillStyle=b;x.fillRect(i*q+8,0,q-16,h);x.fillStyle=f;x.font='900 34px Arial Black,Impact,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(s,i*q+q/2,h/2+2,q-40)})});t.anisotropy=4;
 const m=new T.MeshLambertMaterial({map:t,transparent:true});const L=(HL-CR)*2,add=(w,x,z,ry)=>{const p=new T.Mesh(new T.PlaneGeometry(w,.72),m);p.position.set(x,.65,z);p.rotation.y=ry;sc.add(p)};
 add(L,HW-.04,0,-Math.PI/2);add(L,-HW+.04,0,Math.PI/2)}
// glass posts, benches, wall lights
{const pts=rr(HW+.22,HL+.22,CR+.22).getSpacedPoints(46),im=new T.InstancedMesh(new T.BoxGeometry(.09,1.5,.09),new T.MeshBasicMaterial({color:0xd8eefb}),46),d=new T.Object3D();for(let i=0;i<46;i++){d.position.set(pts[i].x,1.95,pts[i].y);d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.frustumCulled=false;sc.add(im);
 const wl=rr(HW+8.5,HL+8.5,CR+8.5).getSpacedPoints(40),li=new T.InstancedMesh(new T.BoxGeometry(1.2,.3,1.2),new T.MeshBasicMaterial({color:0xfff2c4,fog:false}),40);for(let i=0;i<40;i++){d.position.set(wl[i].x,6.8,wl[i].y);d.updateMatrix();li.setMatrixAt(i,d.matrix)}li.frustumCulled=false;sc.add(li);
 for(const s of[-1,1]){const g=new T.Group();for(const z of[-6,6]){part(g,'b',0x10243f,s*(HW+1.7),.55,z,1.5,.7,9);part(g,'b',0xd99a4e,s*(HW+1.6),1,z,.8,.14,8.4);for(let i=0;i<5;i++){const c=z*s<0?JERSEYS[0]:RED;part(g,'s',c,s*(HW+1.7),1.45,z-3.2+i*1.6,.46,.5,.46);part(g,'s',[0xf3c49c,0x8a5a3a,0xd9a070][i%3],s*(HW+1.7),2.1,z-3.2+i*1.6,.32);part(g,'s',c,s*(HW+1.7),2.22,z-3.2+i*1.6,.34,.26,.34)}}bake(g);g.traverse(m=>m.castShadow=false);sc.add(g)}}
// crowd
const crowd=[],cols={j:[0x2b8cff,0xff4b55,0xffd028,0xffffff,0x35d67c,0xff8c3a],s:[0xf3c49c,0x8a5a3a,0xd9a070,0x5d3d2a]};
for(let r=0;r<4;r++)for(const p of rr(HW+1.6+r*2,HL+1.6+r*2,CR+1.6+r*2).getSpacedPoints(112+r*8))if(!(r===0&&Math.abs(p.x)>HW&&Math.abs(p.y)<11)&&Math.random()<.9)crowd.push([p.x+rnd(.3,-.3),.55+r*.95,p.y+rnd(.3,-.3),rnd(6)]);
const CN=crowd.length,cb=new T.InstancedMesh(new T.SphereGeometry(.42,8,6),new T.MeshLambertMaterial(),CN),ch=new T.InstancedMesh(new T.SphereGeometry(.3,8,6),new T.MeshLambertMaterial(),CN),dm=new T.Object3D();
{const c=new T.Color();for(let i=0;i<CN;i++){cb.setColorAt(i,c.setHex(cols.j[Math.floor(rnd(6))]));ch.setColorAt(i,c.setHex(cols.s[Math.floor(rnd(4))]))}cb.frustumCulled=ch.frustumCulled=false;sc.add(cb,ch)}
function crowdUp(t,hype){dm.rotation.set(0,0,0);dm.scale.setScalar(1);for(let i=0;i<CN;i++){const c=crowd[i],y=hype?Math.abs(Math.sin(t*9+c[3]))*.6:Math.max(0,Math.sin(t*2+c[3]))*.08;dm.position.set(c[0],c[1]+y,c[2]);dm.updateMatrix();cb.setMatrixAt(i,dm.matrix);dm.position.y+=.6;dm.updateMatrix();ch.setMatrixAt(i,dm.matrix)}cb.instanceMatrix.needsUpdate=ch.instanceMatrix.needsUpdate=true}crowdUp(0,0);
// the arena lights mirrored in the ice: each glow sits where a real reflection would for this camera
const glowT=canvasTex(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)});
const glows=[];for(const x of[-9,9])for(const z of[-24,-8,8,24]){const m=new T.Mesh(new T.PlaneGeometry(8,12),new T.MeshBasicMaterial({map:glowT,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;m.userData.l=[x,20,z];sc.add(m);glows.push(m)}
function reflect(){const c=cam.position;for(const m of glows){const[x,y,z]=m.userData.l,t=c.y/(c.y+y),px=c.x+(x-c.x)*t,pz=c.z+(z-c.z)*t;m.visible=Math.abs(px)<HW-1&&Math.abs(pz)<HL-1;m.position.set(px,.03,pz)}}
// skate marks
const SM=420,marks=new T.InstancedMesh(new T.PlaneGeometry(.07,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x8fb9d4,transparent:true,opacity:.5,depthWrite:false}),SM);marks.frustumCulled=false;let smi=0;sc.add(marks);
function mark(x,z,a,l){dm.position.set(x,.022,z);dm.rotation.set(0,a,0);dm.scale.set(1,1,l);dm.updateMatrix();marks.setMatrixAt(smi,dm.matrix);smi=(smi+1)%SM;marks.instanceMatrix.needsUpdate=true}
function clearMarks(){dm.position.set(0,-9,0);dm.scale.setScalar(.001);dm.updateMatrix();for(let i=0;i<SM;i++)marks.setMatrixAt(i,dm.matrix);marks.instanceMatrix.needsUpdate=true}clearMarks();
// nets
const netC=document.createElement('canvas');netC.width=netC.height=64;{const x=netC.getContext('2d');x.strokeStyle='#fff';x.lineWidth=7;x.strokeRect(0,0,64,64)}
const nt=new T.CanvasTexture(netC);nt.wrapS=nt.wrapT=T.RepeatWrapping;nt.repeat.set(7,4);
const netM=new T.MeshBasicMaterial({map:nt,transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}),poleM=[new T.MeshToonMaterial({color:RED,gradientMap:gmap}),new T.MeshToonMaterial({color:JERSEYS[0],gradientMap:gmap})];
const netG=[];
for(const s of[-1,1]){const pm=poleM[s<0?0:1],g=new T.Group(),n=new T.Group();for(const x of[-GW,GW])part(g,'c',pm,x,GH/2,s*GL,.15,GH,.15);part(g,'c',pm,0,GH,s*GL,.15,GW*2+.3,.15,0,0,0,Math.PI/2);for(const x of[-GW,GW])part(g,'c',pm,x,.08,s*(GL+GD/2),.07,GD,.07,0,Math.PI/2);
 const q=(w,h,x,y,z,rx,ry)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),netM);m.position.set(x,y,z);m.rotation.set(rx,ry,0);n.add(m)};q(GW*2,GH,0,GH/2,s*GD,0,0);q(GD,GH,-GW,GH/2,s*GD/2,0,Math.PI/2);q(GD,GH,GW,GH/2,s*GD/2,0,Math.PI/2);q(GW*2,GD,0,GH,s*GD/2,Math.PI/2,0);n.position.z=s*GL;g.add(n);n.userData.t=0;netG.push(n);sc.add(g)}
// puck, trail, rings, particles
const puckM=new T.Group();part(puckM,'c',0x1b2233,0,.18,0,KR,.3,KR);{const r=new T.Mesh(new T.RingGeometry(.5,.66,24),new T.MeshBasicMaterial({color:0xffd028,transparent:true,opacity:.9}));r.rotation.x=-Math.PI/2;r.position.y=.04;puckM.add(r)}sc.add(puckM);
const TR=10,trail=[];for(let i=0;i<TR;i++){const m=new T.Mesh(new T.CircleGeometry(.36*(1-i/TR),12),new T.MeshBasicMaterial({color:0x37b6ff,transparent:true,opacity:.5*(1-i/TR),depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.06;sc.add(m);trail.push(m)}let tpos=[];
const PN=220,pm=new T.InstancedMesh(new T.BoxGeometry(.2,.2,.2),new T.MeshBasicMaterial({color:0xffffff}),PN),pa=[];let pi=0;pm.frustumCulled=false;for(let i=0;i<PN;i++){pa.push({l:0});pm.setColorAt(i,new T.Color(1,1,1))}sc.add(pm);
const tmpC=new T.Color();function spark(x,y,z,n,sp,cols,life=.6,s=1,up=1){for(let i=0;i<n;i++){const a=rnd(TAU),v=rnd(sp,sp*.3);pa[pi]={x,y,z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:rnd(sp*.9,sp*.2)*up,l:life*rnd(1,.6),m:life,s};pm.setColorAt(pi,tmpC.setHex(cols[i%cols.length]));pi=(pi+1)%PN}pm.instanceColor.needsUpdate=true}
const booms=[];function boomRing(x,z,r,c){const m=new T.Mesh(new T.RingGeometry(.82,1,36),new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.12,z);m.userData={t:0,r};sc.add(m);booms.push(m)}
const aimG=new T.PlaneGeometry(1,1);aimG.translate(0,.5,0);const aimM=new T.Mesh(aimG,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false})),aimP=new T.Group();aimM.rotation.x=-Math.PI/2;aimP.add(aimM);aimP.position.y=.09;aimP.visible=false;sc.add(aimP);

const passR=new T.Mesh(new T.RingGeometry(1.2,1.42,30),new T.MeshBasicMaterial({color:0x35d67c,transparent:true,opacity:.9,depthWrite:false}));passR.rotation.x=-Math.PI/2;passR.position.y=.06;passR.visible=false;sc.add(passR);
const tgs=[0,1,2,3].map(i=>{const t=target(i),g=new T.Group(),m=new T.Mesh(new T.CircleGeometry(.5,24),new T.MeshBasicMaterial({color:0xff4b55,side:T.DoubleSide})),w=new T.Mesh(new T.RingGeometry(.22,.36,24),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}));w.position.z=.02;g.add(m,w);g.position.set(t.x,t.hi?1.38:.5,-GL+.1);g.visible=false;sc.add(g);return g});
