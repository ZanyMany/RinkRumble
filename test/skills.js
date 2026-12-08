// Do the skill moves work, and are they worth it? Usage: node test/skills.js
const fs=require('fs'),path=require('path'),src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
eval(src('sim.js')+src('ai.js')+`
let ids=[];onEv=a=>{if(a[0]==='move')ids.push(a[2])};
function set(diff,foe){newMatch({time:0,goals:0,goalies:1,map:0,diff},[{c:5,team:0,name:'a'}].concat(foe?[{c:5,team:1,name:'d'}]:[]));M.ph='play';const p=M.ps[0];p.x=0;p.z=0;p.vz=p.hz=-9;p.fz=-1;p.got=9;M.puck.h=0;M.puck.x=0;M.puck.z=-1;ids=[];return p}
const t=(n,foe,f)=>{const p=set(0,foe);f(p);console.log((n+':').padEnd(16),ids.map(i=>MOVES[i]).join(', ')||'NOTHING')};
t('sideways',0,p=>act(p,{t:'deke',x:1,z:0}));t('backward',0,p=>act(p,{t:'deke',x:.2,z:1}));
t('at defender',1,p=>{M.ps[1].z=-3;act(p,{t:'deke',x:0,z:-1})});
t('timed juke',1,p=>{M.ps[1].z=-2.4;M.ps[1].vz=5;act(p,{t:'deke',x:1,z:0})});
t('reverse',0,p=>{p.in.mz=1;p.vz=-10;step(1/60)});
t('fake',0,p=>{p.z=-16;p.in.hold=1;for(let i=0;i<25;i++)step(1/60);act(p,{t:'fake'})});
t('gadget fake',0,p=>{p.z=-16;act(p,{t:'gadget'});act(p,{t:'shot',x:0,z:-1});if(M.puck.h!==0)ids.push(-1)});t('super',0,p=>{p.z=-16;p.sup=1;act(p,{t:'super',x:0,z:-1})});
for(const[n,f]of[['curve: flick',(p,i)=>{p.in.mx=i>20?1:0}],['no curve: steady',(p,i)=>{p.in.mx=1}],['no curve: let go',(p,i)=>{p.in.mx=i<20?1:0}],['no curve: ahead',(p,i)=>{p.in.mz=i>20?-1:0}]])t(n,0,p=>{p.z=-14;f(p,0);for(let i=0;i<90;i++){f(p,0);aimSpin(p,1/60)}p.in.hold=1;for(let i=0;i<30;i++){f(p,i);p.in.ax=0;p.in.az=-1;step(1/60)}act(p,{t:'shot',x:0,z:-1})});
onEv=()=>{};
console.log('\\nGoals from 9 out, straight on, % scored (no defender)');
for(let D=0;D<4;D++){const o=[];for(const[n,ch,hi,fk,cu]of[['slap',.6,0,0,0],['slap high',.6,1,0,0],['perfect',.98,0,0,0],['perfect high',.98,1,0,0],['fake+slap',.6,0,1,0],['fake+high',.6,1,1,0],['curve',.6,0,0,1],['super',9,0,0,0],['super high',9,1,0,0]]){let g=0,T=150;for(let i=0;i<T;i++){const p=set(D,0);for(let q=0;q<40;q++){p.x=0;p.z=-GL+9;p.vx=p.vz=0;M.puck.h=0;step(1/60)}if(fk){p.ch=.5;fake(p);for(let q=0;q<14;q++){p.x=0;p.z=-GL+9;p.vx=p.vz=0;step(1/60)}}p.ch=ch;p.rec=9;p.dkr=0;p.spin=cu?(i%2?1:-1):0;const tx=cu?(i%2?1:-1)*(GW-.6):(i%2?1:-1)*(GW-.6),[dx,dz]=norm(tx-M.puck.x,-GL-M.puck.z);if(ch===9){p.sup=1;superShot(p,dx,dz,hi);p.pcd=9;for(let q=0;q<60&&!M.sc[0];q++)step(1/60);g+=M.sc[0]?1:0;continue}const s=shotPlan(p,dx,dz,true,hi);fire(p,s);p.pcd=9;for(let q=0;q<60&&!M.sc[0];q++)step(1/60);g+=M.sc[0]?1:0}o.push(n+' '+Math.round(g/T*100)+'%')}console.log(' ',DIFFS[D].padEnd(8),o.join('  '))}
console.log('\\nBeating one defender one-on-one: % still carrying past him');
for(let D=0;D<4;D++){const o=[];for(const mode of['straight','early','timed']){let w=0,T=150;for(let i=0;i<T;i++){const p=set(D,1),d=M.ps[1];d.bot=true;d.z=-9;d.x=rnd(1.5,-1.5);let done=0;p.in.mz=-1;for(let q=0;q<150&&p.z>-18;q++){const gap=hyp(d.x-p.x,d.z-p.z);if(!done&&mode!=='straight'&&gap<(mode==='early'?5:3.2)){done=1;act(p,{t:'deke',x:p.x>d.x?1:-1,z:-.15})}step(1/60);if(M.puck.h===1||(M.puck.h<0&&q>20&&M.puck.last===1))break}if(M.puck.h===0&&p.z<d.z)w++}o.push(mode+' '+Math.round(w/T*100)+'%')}console.log(' ',DIFFS[D].padEnd(8),o.join('  '))}
`);
