// Plays bot matches and measures the game. Usage: node test/balance.js [games per setup]
const fs=require('fs'),path=require('path'),src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const N=+process.argv[2]||10;
eval(src('sim.js')+src('ai.js')+`
const D4=['Rookie','Amateur','Pro','Elite'];
function play(roster,cfg,tick){newMatch({time:150,goals:0,goalies:1,map:0,diff:2,...cfg},roster);let s=0;while(M.ph!=='end'&&s++<45000){step(1/60);if(tick)tick();if(!isFinite(M.puck.x+M.puck.y+M.ps[0].x))throw new Error('physics blew up')}if(s>=45000)console.log('  WARNING: a match never ended');return M}
const squad=(n,f)=>{const r=[];for(let t=0;t<2;t++)for(let j=0;j<n;j++)r.push({c:f?f(t,j):Math.floor(Math.random()*6),team:t,name:'b',bot:1});return r};
console.log('Per match (2:30), bots only');
for(const n of[1,2,3])for(const diff of[0,1,2,3]){const c={};let clog=0,fr=0,kinds=[0,0,0,0,0],gk=[0,0,0,0,0],tot=0,ot=0,pa=0,pc=0,poss=0,dur=0;
 onEv=a=>{c[a[0]]=(c[a[0]]||0)+1;if(a[0]==='shot')kinds[a[2]]++;if(a[0]==='goal')gk[a[4]]++};
 for(let i=0;i<N;i++){play(squad(n),{diff,map:i%5===4?1:i%5===3?2:0},()=>{if(M.ph==='play')for(const t of[0,1]){const o=-atkDir(t);if(M.puck.z*o>GL*.45){fr++;if(M.ps.filter(p=>p.team===t&&hyp(p.x,p.z-o*GL)<6).length>=2)clog++}}});tot+=M.sc[0]+M.sc[1];ot+=M.ot;for(const p of M.ps){pa+=p.pa;pc+=p.pc;poss+=p.pos}dur+=M.dur}
 const f=k=>((c[k]||0)/N).toFixed(1),sh=kinds[0]+kinds[1]+kinds[2]+kinds[4];
 console.log(n+'v'+n,D4[diff].padEnd(8),'goals',(tot/N).toFixed(1),'shots',(sh/N).toFixed(1),'saves',f('save'),'perfect',(kinds[1]/N).toFixed(1),'supers',(kinds[4]/N).toFixed(1),'(goals '+(gk[4]/N).toFixed(1)+')','one-timers',(kinds[2]/N).toFixed(1),'(goals '+(gk[2]/N).toFixed(1)+')','passes',(pa/N).toFixed(0),'done',Math.round(pc/Math.max(1,pa)*100)+'%','steals',f('steal'),'picked off',f('int'),'blocks',f('block'),'carried',Math.round(poss/dur*100)+'%','clogged',Math.round(clog/fr*100)+'%','OT',ot)}
onEv=()=>{};
console.log('\\nDifficulty: better bots vs worse bots, 3v3 (goal share)');
{const base={...AI};for(const[a,b]of[[1,0],[2,1],[3,2]]){let x=0,y=0;const o=think;for(let i=0;i<N*2;i++){newMatch({time:150,goals:0,goalies:1,map:0,diff:b},squad(3));let s=0;const real=M.cfg;while(M.ph!=='end'&&s++<45000)stepMixed(a,b);x+=M.sc[0];y+=M.sc[1]}console.log(' ',D4[a],'vs',D4[b],Math.round(x/(x+y)*100)+'%')}
 function stepMixed(a,b){M.cfg.diff=b;for(const p of M.ps)p.D=p.team?b:a;step(1/60)}}
console.log('\\nSkaters: share of goals for a 3v3 line of one skater vs mixed lines');
for(let h=0;h<6;h++){let x=0,y=0;for(let i=0;i<N*2;i++){const t0=i%2;play(squad(3,t=>t===t0?h:Math.floor(Math.random()*6)));x+=M.sc[t0];y+=M.sc[1-t0]}console.log(' ',HEROES[h].name.padEnd(7),Math.round(x/(x+y)*100)+'%')}
console.log('\\nClean shots at a corner, no defenders (% scored)');
for(let diff=0;diff<4;diff++){const o=[];for(const[nm,ch]of[['tap',.1],['half',.5],['perfect',.98],['late',1.6]])for(const dist of[6,10,15]){let g=0,T=80;for(let i=0;i<T;i++){newMatch({time:0,goals:0,goalies:1,map:0,diff},[{c:5,team:0,name:'a'}]);M.ph='play';const p=M.ps[0];const X=(i%3-1)*4;for(let q=0;q<50;q++){p.x=X;p.vx=p.vz=0;p.z=-(GL-dist);M.puck.h=0;step(1/60)}p.rec=9;p.ch=ch;const[dx,dz]=norm((i%2?1:-1)*(GW-.6)-M.puck.x,-GL-M.puck.z);const s=shotPlan(p,dx,dz,true);shoot(p,s.dx,s.dz,s.v,s.kind,s.lift);p.pcd=9;for(let q=0;q<70&&!M.sc[0];q++)step(1/60);g+=M.sc[0]?1:0}o.push(nm+'@'+dist+' '+Math.round(g/T*100)+'%')}console.log(' ',D4[diff].padEnd(8),o.join('  '))}
`);
