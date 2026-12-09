// Checks that controls and skill moves behave the same in every direction. Usage: node test/controls.js
const fs=require('fs'),path=require('path'),src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
eval(src('sim.js')+src('ai.js')+`
let fails=0;const ok=(n,c,x='')=>{console.log(c?'pass':'FAIL',n,x);if(!c)fails++};
let evs=[];onEv=a=>evs.push(a);
function solo(foe,c=5){newMatch({time:0,goals:0,goalies:0,map:0,diff:2},[{c,team:0,name:'a'}].concat(foe?[{c:5,team:1,name:'d'}]:[]));M.ph='play';const p=M.ps[0];p.x=0;p.z=0;evs=[];return p}
const run=(n,f)=>{for(let i=0;i<n;i++){if(f)f(i);step(1/60)}};
const ang=p=>Math.atan2(p.fx,p.fz);

// movement: every direction, including diagonals, reaches about the same top speed and heads where you push
{let worst=0,spd=[];for(let i=0;i<16;i++){const a=i/16*TAU,p=solo();p.fz=-1;p.in.mx=Math.sin(a);p.in.mz=Math.cos(a);run(70);const[vx,vz,s]=norm(p.vx,p.vz);worst=Math.max(worst,Math.acos(cl(vx*Math.sin(a)+vz*Math.cos(a),-1,1)));spd.push(s)}
 ok('16 directions: skater heads where pushed',worst<.05,'worst '+(worst*57.3).toFixed(1)+'°');ok('16 directions: same top speed',Math.max(...spd)-Math.min(...spd)<.05,Math.min(...spd).toFixed(2)+'..'+Math.max(...spd).toFixed(2))}
// turning: carving left and right are mirror images
{const turn=s=>{const p=solo();p.fx=0;p.fz=-1;p.vz=-10;let a0=0;run(30,i=>{const a=-s*i*.05+Math.PI;p.in.mx=Math.sin(a);p.in.mz=Math.cos(a)});return[p.x,p.z,wrap(ang(p)-Math.PI)]},L=turn(1),R=turn(-1);
 ok('left and right turns mirror each other',Math.abs(L[0]+R[0])<.01&&Math.abs(L[1]-R[1])<.01&&Math.abs(L[2]+R[2])<.01,'L '+L.map(v=>v.toFixed(2))+' R '+R.map(v=>v.toFixed(2)))}
// stopping: let go and you glide to a stop; push back and you brake then go the other way
{const p=solo();p.vz=-10;p.in.mz=1;let fl=0;run(60,i=>{if(i===1&&p.vz>-2)fl=1});ok('reversing brakes first, then skates back',!fl&&p.vz>5,'vz '+p.vz.toFixed(1))}
// cutback: a quick hard stop you can see, not a one-frame flip
{const p=solo();p.fz=-1;p.in.mz=-1;run(90);p.in.mz=1;run(1);const v1=p.vz;run(20);ok('cutback is a visible stop, not an instant flip',v1<-3&&p.vz>3&&evs.some(e=>e[0]==='stop'),'after 1 frame '+v1.toFixed(1)+', after 21 '+p.vz.toFixed(1))}

// spin-o-rama: the skater really turns all the way round, both ways, and comes out on the new heading with the puck
for(const side of[1,-1]){const p=solo();p.fz=-1;p.vz=p.hz=-10;M.puck.h=0;M.puck.x=0;M.puck.z=-1.2;p.got=9;let tot=0,prev=ang(p);
 act(p,{t:'deke',x:side*.4,z:1});const moved=evs.some(e=>e[0]==='move'&&e[2]===1);run(32,()=>{const a=ang(p);tot+=wrap(a-prev);prev=a});
 const[vx,vz]=norm(p.vx,p.vz),fa=p.fx*vx+p.fz*vz;ok('spin-o-rama '+(side>0?'right':'left')+': turns a full circle',moved&&Math.abs(tot)>TAU*.95,'rotated '+(tot*57.3).toFixed(0)+'°');ok('spin-o-rama '+(side>0?'right':'left')+': keeps the puck, faces the way it goes',M.puck.h===0&&fa>.95&&hyp(p.vx,p.vz)>8,'facing·heading '+fa.toFixed(2))}
// juke: the puck goes with the body to that side
for(const side of[1,-1]){const p=solo();p.fz=-1;p.vz=p.hz=-9;M.puck.h=0;M.puck.z=-1.2;p.got=9;run(20);const b=M.puck.x-p.x;act(p,{t:'deke',x:side,z:0});let mx=0;run(12,()=>{const o=M.puck.x-p.x-b;mx=side>0?Math.max(mx,o):Math.min(mx,o)});
 ok('juke '+(side>0?'right':'left')+': puck pulled across',Math.abs(mx)>.5&&Math.sign(mx)===side&&evs.some(e=>e[0]==='move'&&e[2]===0),'puck offset '+mx.toFixed(2))}

// curve: bends both ways, whichever way the stick sat when you started, and steering still works
for(const[start,push,want]of[[0,1,1],[0,-1,-1],[1,-1,-1],[-1,1,1],[1,1,0],[1,0,0]]){const p=solo();p.x=0;p.z=-12;p.fx=0;p.fz=-1;M.puck.h=0;M.puck.z=-13.2;p.got=9;p.in.hold=1;p.in.ax=0;p.in.az=-1;p.in.mx=start;run(10);p.in.mx=push;run(20);
 ok('curve: stick from '+start+' to '+push+(want?' bends '+(want>0?'one way':'the other'):' stays straight'),want?Math.sign(p.spin)===want&&Math.abs(p.spin)>.5:p.spin===0,'spin '+p.spin.toFixed(2))}
{const p=solo();p.z=-12;p.fz=-1;M.puck.h=0;M.puck.z=-13.2;p.got=9;p.in.hold=1;p.in.ax=0;p.in.az=-1;run(10);p.in.mx=1;run(30);ok('winding up: steering still moves the skater',p.vx>4,'vx '+p.vx.toFixed(1))}

// shooting: aimed shots go where aimed on both sides, from both sides of the ice
for(const sx of[-6,0,6])for(const tx of[-2,2]){const p=solo();p.x=sx;p.z=-14;M.puck.h=0;M.puck.x=sx;M.puck.z=-15.2;p.got=9;p.rec=9;p.ch=.5;const[dx,dz]=norm(tx-M.puck.x,-GL-M.puck.z),pl=shotPlan(p,dx,dz,true);
 ok('aim from x='+sx+' at '+(tx<0?'left':'right')+' post side',pl.x!==null&&Math.sign(pl.x)===Math.sign(tx)&&Math.abs(pl.x-tx)<.8,'lands at '+(pl.x===null?'off':pl.x.toFixed(2)))}

// poke checks: from the front it takes the puck; swinging at air is a whiff with a short recovery
{const p=solo(1),d=M.ps[1];p.x=0;p.z=0;p.fz=-1;M.puck.h=0;M.puck.z=-1.2;p.got=9;d.x=0;d.z=-3.3;d.fx=0;d.fz=1;evs=[];act(d,{t:'poke'});run(14);ok('poke from the front steals',evs.some(e=>e[0]==='steal'))}
{const p=solo(1),d=M.ps[1];p.x=0;p.z=0;p.fz=-1;M.puck.h=0;M.puck.z=-1.2;p.got=9;d.x=7;d.z=-9;evs=[];act(d,{t:'poke'});run(20);ok('poke out of reach whiffs and costs a moment',evs.some(e=>e[0]==='whiff')&&!evs.some(e=>e[0]==='steal')&&d.pkcd>0)}
{const p=solo(1),d=M.ps[1];p.x=0;p.z=0;p.fz=-1;p.vz=-9;M.puck.h=0;M.puck.z=-1.2;p.got=9;d.x=0;d.z=-3.4;d.fz=1;act(p,{t:'deke',x:1,z:-.1});run(2);act(d,{t:'poke'});run(14);ok('poking into a juke gets you deked',evs.some(e=>e[0]==='deked'||e[0]==='move'&&e[2]===6)&&M.puck.h===0)}
onEv=()=>{};process.exitCode=fails?1:0`);
