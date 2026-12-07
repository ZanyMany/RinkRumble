// Checks that the skills drills and shootout score correctly. Usage: node test/drills.js
const fs=require('fs'),path=require('path'),src=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
eval(src('sim.js')+src('ai.js')+`
let fails=0;const ok=(n,c)=>{console.log(c?'pass':'FAIL',n);if(!c)fails++};
const cfg={a:1,b:0,time:60,goals:0,diff:1,goalies:0,map:0,mode:'snipe'};
for(let tg=0;tg<4;tg++){newMatch(cfg,[{c:5,team:0,name:'a',me:1}]);while(M.ph==='count')step(1/60);const p=M.ps[0],t=target(tg);M.dr.tg=tg;p.x=0;p.z=-GL+9;for(let i=0;i<30;i++)step(1/60);const[dx,dz]=norm(t.x-M.puck.x,-GL-M.puck.z);shoot(p,dx,dz,35,0,t.hi?5.6:.8);for(let i=0;i<60&&M.ph==='play';i++)step(1/60);ok('sniper target '+tg+(t.hi?' high':' low'),M.dr.pts===1)}
newMatch({...cfg,a:2,goalies:1,diff:2,mode:'onet'},[{c:2,team:0,name:'a',me:1},{c:3,team:0,name:'f'}]);let got=0,ots=0;onEv=a=>{if(a[0]==='shot'&&a[2]===2)ots++};let n=0;while(M.ph!=='end'&&n++<6000){const p=M.ps[0];p.x=0;p.z=-GL+9;p.vx=p.vz=0;if(M.puck.h===0){got++;const g=goalAim(p);act(p,{t:'shot',x:g[0],z:g[1]})}step(1/60)}ok('one-timer drill: passes arrive ('+got+'), one-timers ('+ots+'), points ('+M.dr.pts+')',got>8&&ots>8&&M.dr.pts>2);onEv=()=>{};
let ends=0;for(let i=0;i<20;i++){newMatch({...cfg,b:1,time:0,goalies:1,mode:'so'},[{c:1,team:0,name:'a',bot:1},{c:2,team:1,name:'b',bot:1}]);let s=0;while(M.ph!=='end'&&s++<60000)step(1/60);if(M.ph==='end'&&M.sc[0]!==M.sc[1])ends++}ok('20 shootouts all finish with a winner',ends===20);
for(const x of[{puck:1},{puck:2},{ice:1},{spd:2,fast:1,stam:1}]){newMatch({time:60,goals:0,goalies:1,map:1,diff:2,...x},[0,1,2,3,4,5].map(i=>({c:i,team:i%2,name:'b',bot:1})));let s=0;while(M.ph!=='end'&&s++<40000)step(1/60);ok('custom rules '+JSON.stringify(x),M.ph==='end'&&isFinite(M.puck.x))}
process.exitCode=fails?1:0`);
