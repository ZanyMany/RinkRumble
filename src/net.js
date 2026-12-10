// ===== ONLINE ROOMS =====
// Inside Claude this uses artifact rooms; everywhere else, the phone-to-phone link in link.js. Both look the same here.
// One player's device hosts: it runs the only simulation and publishes the whole state 30 times a second.
// Everyone else publishes their inputs, draws the host's state, and predicts only their own skating.
let R=null,lobbyTeam=0;const roomP=(async()=>{try{return window.claude&&claude.use?await claude.use('room'):null}catch(e){return null}})();roomP.then(r=>R=r);
const nm=s=>(typeof s==='string'?s:'').replace(/[^\p{L}\p{N} _.-]/gu,'').slice(0,10)||'Friend',f2=v=>Math.round(v*100)/100;
const myCard=()=>({n:nick||(net.role==='host'?'Host':'Friend'),c:hero,t:lobbyTeam,k:[look.stick,look.hat]}),cardK=k=>Array.isArray(k)?[num(k[0],0,5)|0,num(k[1],0,5)|0]:[0,0];
function sendMe(){if(net&&net.room)net.room.presence(myCard()).catch(()=>{})}
async function getRoom(){if(R)return R;return Promise.race([roomP,new Promise(f=>setTimeout(()=>f(null),window.claude?6000:50))])}
const LINKERR={load:'Couldn’t load online play. Check your connection.',nohost:'No game with that code. Check it and try again.',link:'Found the game but couldn’t link up. Check you both have signal, or try the same Wi-Fi.',ver:'You and the host have different versions. Reload the game on both devices.',full:'That game is full.',net:'Couldn’t reach the online server. Check your connection.',taken:'That code is in use.'};
let entering=false;
async function enter(code,role){if(net||entering)return;entering=true;try{msg(role==='host'?'Opening a room…':'Joining '+code.toUpperCase()+'…',20000);const r=await getRoom();if(net)return;let room;
 try{room=r?await r.join('g-'+code.toLowerCase()):await linkRoom(code,role)}catch(e){if(e==='taken'&&role==='host'){entering=false;return await enter(newCode(),role)}return msg(LINKERR[e]||'Couldn’t join that room. Try again.',5000)}
 $('msg').style.display='none';if(net){room.leave();return}
 const N=net={role,room,code:code.toUpperCase(),host:null,seq:0,acts:[],seen:{},mid:0,evq:0,sendT:0,age:0};lobbyTeam=role==='host'?0:1;if(role==='client')store.set('room',N.code);
 N.off=room.onPeers(c=>{if(net!==N)return;if(N.role==='client')fromHost(N,c);else if(mode==='match')hostRoster();if(mode==='lobby')drawLobby()},()=>{if(net===N){msg('Connection lost.');goHome()}});
 room.presence({...myCard(),...(role==='host'?{h:1}:{})}).catch(()=>{});mode='lobby';show('lobby');drawLobby();
 if(role==='client')setTimeout(()=>{if(net===N&&!N.host){msg('No game found with that code.');goHome();show('friends')}},6000)}finally{entering=false}}
function fromHost(N,c){if(!N.host){const h=c.peers.find(p=>p.presence.h===1&&!p.sameTab);if(h)N.host=h.peer}
 const h=N.host&&c.peers.find(p=>p.peer===N.host);
 if(h){if(N.lost){clearTimeout(N.lost);N.lost=0;msg('Host is back',1200)}recv(h.presence)}
 else if(N.host&&!N.lost){msg('Lost the host. Waiting…',6000);N.lost=setTimeout(()=>{if(net===N){msg('The host left the game.');goHome()}},6000)}}
addEventListener('pagehide',()=>{if(net)try{net.room.leave()}catch(e){}}); // closing the page says goodbye at once
function leaveNet(){const n=net;net=null;clearTimeout(n.lost);try{n.off&&n.off();n.room.leave().catch(()=>{})}catch(e){}}
const peersIn=()=>net.room.peers().filter(p=>p.kind==='viewer'&&typeof p.presence.n==='string');
function drawLobby(){if(!net)return;$('code').textContent=net.code;const host=net.role==='host',ps=peersIn();$('lh').textContent=host?'Friends tap Friends and enter this code.':net.host?'Waiting for the host to start…':'Looking for the host…';
 for(const t of[0,1]){const b=$('pl'+t);b.textContent='';for(const p of ps.filter(p=>(p.presence.t?1:0)===t)){const d=el('div','pl t'+t);d.append(el('span','',nm(p.presence.n)+(p.sameTab?' (you)':'')),el('span','',HEROES[num(p.presence.c,0,5)|0].name));b.append(d)}if(!b.children.length)b.append(el('div','hint','Bots'))}
 $('lgo').style.display=$('lset').style.display=host?'':'none'}
const newCode=()=>Array.from({length:4},()=>'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(rnd(23))]).join('');
$('fhost').onclick=()=>enter(newCode(),'host');
$('fjoin').onclick=()=>{const c=$('jc').value.trim().toUpperCase();/^[A-Z]{4}$/.test(c)?enter(c,'client'):msg('Codes are 4 letters.')};
$('jc').value=String(store.get('room','')).slice(0,4);$('jc').onkeydown=e=>{if(e.key==='Enter')$('fjoin').click()};
$('lteam').onclick=()=>{lobbyTeam=1-lobbyTeam;sendMe();setTimeout(drawLobby,60)};$('lset').onclick=openCustom;$('lback').onclick=goHome;$('lgo').onclick=()=>hostStart();
$('elob').onclick=()=>{clearMatch();mode='lobby';net.room.presence({g:null,r:null,s:null}).catch(()=>{});homeHero();show('lobby');drawLobby()};
// ----- host side -----
function hostStart(){const hs=peersIn().map(p=>({c:num(p.presence.c,0,5)|0,t:p.presence.t?1:0,name:nm(p.presence.n),peer:p.peer,me:p.sameTab,k:cardK(p.presence.k)})).sort((a,b)=>(b.me?1:0)-(a.me?1:0));
 const cfg={...custom};delete cfg.mode;for(const t of[0,1]){const n=hs.filter(h=>h.t===t).length,k=t?'b':'a';cfg[k]=cl(Math.max(cfg[k],n),0,3)}if(hs.length>1&&!cfg.b)cfg.b=1;if(hs.length>cfg.a+cfg.b)cfg.a=cfg.b=3;
 start(cfg,'net',rosterFor(cfg,hs));net.seen={};sendRoster()}
function sendRoster(){net.room.presence({g:{id:M.id,...M.cfg},r:M.ps.map(p=>[p.c,p.team,p.name,p.peer||0,p.k])}).catch(()=>{})}
function hostRoster(){if(!M||!net||net.role!=='host')return;const ps=peersIn(),ids=new Set(ps.map(p=>p.peer));let ch=0;
 for(const p of M.ps)if(p.peer&&!p.me&&!ids.has(p.peer)){p.peer=null;p.bot=true;p.in.hold=0;p.ai={x:p.x,z:p.z};ch=1;msg(p.name+' left. A bot is filling in.')}
 for(const q of ps){if(q.sameTab||M.ps.some(p=>p.peer===q.peer))continue;const t=q.presence.t?1:0,s=M.ps.find(p=>p.bot&&p.team===t)||M.ps.find(p=>p.bot);if(s){s.bot=false;s.peer=q.peer;s.name=nm(q.presence.n);s.in={mx:0,mz:0,hold:0,ax:0,az:0,sp:0};ch=1;msg(s.name+' joined')}}
 if(ch)sendRoster()}
function hostNet(dt){for(const q of net.room.peers()){if(q.sameTab)continue;const p=M.ps.find(p=>p.peer===q.peer),i=q.presence.i;if(!p||!i||typeof i!=='object')continue;
  let x=num(i.x,-1,1),z=num(i.z,-1,1),l=hyp(x,z);if(l>1){x/=l;z/=l}Object.assign(p.in,{mx:x,mz:z,hold:i.h?1:0,sp:i.r?1:0,ax:num(i.u,-1,1),az:num(i.v,-1,1)});
  const as=Array.isArray(i.a)?i.a.slice(0,5):[],mx=as.reduce((m,a)=>Math.max(m,num(a&&a[0],0,1e9)),0);
  if(net.seen[q.peer]===undefined||i.m!==M.id){net.seen[q.peer]=mx;continue}
  for(const a of as)if(Array.isArray(a)&&a[0]>net.seen[q.peer]&&['shot','pass','deke','poke','fake','gadget','super'].includes(a[1])){if(a[1]==='shot'&&Number.isFinite(a[4])&&M.puck.h===p.i){p.ch=cl(a[4],p.ch-.25,p.ch+.1);p.spin=num(a[6],-3,3)}p.acts.push({t:a[1],x:num(a[2],-1,1),z:num(a[3],-1,1),hi:num(a[5],0,1)})}
  net.seen[q.peer]=Math.max(net.seen[q.peer],mx)}
 net.sendT-=dt;if(net.sendT>0)return;net.sendT=Math.max(0,net.sendT+1/30);const k=M.puck;
 net.room.presence({s:{id:M.id,n:net.sn=(net.sn||0)+1,h:M.ph,c:Math.ceil(M.clock),d:M.dur|0,o:M.ot,sc:M.sc,w:M.win,lg:M.lastGoal??-1,k:[k.x,k.z,k.vx,k.vz,k.h,k.hot>0?1:0,k.y,k.pass,k.sh>0?1:0].map(f2),p:M.ps.map(p=>[p.x,p.z,p.vx,p.vz,Math.atan2(p.fx,p.fz),...PF.map(n=>p[n])].map(f2)),g:M.gs.map(g=>[g.x,g.vx,g.z,g.dn,g.n].map(f2)),e:M.evs.slice(-9)}}).catch(()=>{})}
// ----- client side -----
function recv(h){const g=h.g,s=h.s;
 if(!g||!Array.isArray(h.r)){if(mode==='match'&&net.mid){net.mid=0;net.rk='';clearMatch();mode='lobby';homeHero();show('lobby');drawLobby()}return}
 const rk=JSON.stringify(h.r),mine=net.room.peers().find(p=>p.sameTab),my=mine&&mine.peer,isNew=g.id!==net.mid||mode==='lobby';
 if(isNew||rk!==net.rk){net.rk=rk;const ro=h.r.slice(0,6).map(r=>({c:num(r[0],0,5)|0,team:r[1]?1:0,name:nm(r[2]),peer:r[3],me:r[3]===my,k:cardK(r[4]),bot:0}));
  const same=!isNew&&M&&ro.length===M.ps.length&&ro.every((r,i)=>r.me===M.ps[i].me&&r.c===M.ps[i].c);
  if(same)ro.forEach((r,i)=>{M.ps[i].name=r.name;M.ps[i].peer=r.peer}); // someone joined or left: keep playing
  else{const quiet=onEv;onEv=()=>{};const cfg={};for(const k of['a','b','time','goals','diff','map','goalies','fast','stam','spd','puck','ice'])cfg[k]=num(g[k],0,999)|0;cfg.map=cl(cfg.map,0,2);cfg.diff=cl(cfg.diff,0,3);newMatch(cfg,ro);onEv=quiet;M.id=net.mid=g.id;net.sn=-1;net.evq=s&&s.id===g.id&&Array.isArray(s.e)&&s.e.length?num(s.e[s.e.length-1][0],0,1e9):0;last={cfg,kind:'net'};begin();if(!me)msg('This game is full, so you’re watching.')}}
 if(s&&s.id===net.mid&&s.n!==net.sn&&M)snapshot(s)}
function snapshot(s){net.sn=s.n;net.age=0;if(net.stale){net.stale=0;$('msg').style.display='none'}
 M.ph=['count','play','goal','end'].includes(s.h)?s.h:'play';M.clock=num(s.c,0,9999);M.dur=num(s.d,0,9999);M.ot=s.o?1:0;M.win=num(s.w,-1,1);M.lastGoal=num(s.lg,-1,1);M.sc=[num(s.sc&&s.sc[0],0,999),num(s.sc&&s.sc[1],0,999)];
 (Array.isArray(s.p)?s.p:[]).forEach((a,i)=>{const p=M.ps[i];if(!p||!Array.isArray(a))return;p.net={x:num(a[0],-40,40),z:num(a[1],-40,40),vx:num(a[2],-60,60),vz:num(a[3],-60,60),f:num(a[4],-4,4)};const ch=p.ch;PF.forEach((n,j)=>p[n]=num(a[5+j],-9,9999));if(p===me&&me.in.hold&&M.puck.h===me.i)p.ch=ch;else if(p!==me){p.vx=p.net.vx;p.vz=p.net.vz}});
 const k=M.puck,a=Array.isArray(s.k)?s.k:[];k.net={x:num(a[0],-40,40),z:num(a[1],-40,40)};k.vx=num(a[2],-80,80);k.vz=num(a[3],-80,80);k.h=num(a[4],-1,M.ps.length-1,-1)|0;k.hot=a[5]?.1:0;k.ny=num(a[6],0,6);k.pass=num(a[7],-1,1,-1);k.sh=a[8]?.1:0;
 const gs=Array.isArray(s.g)?s.g:[];if(M.gs.length>gs.length)M.gs=[];gs.forEach((a,i)=>{const g=M.gs[i];if(g&&Array.isArray(a)){g.nx=num(a[0],-6,6);g.vx=num(a[1],-9,9);g.nz=num(a[2],-40,40,g.z);g.dn=num(a[3],0,2);g.n=num(a[4],0,999)}});
 for(const e of(Array.isArray(s.e)?s.e:[]).slice(0,12))if(Array.isArray(e)&&e[0]>net.evq){net.evq=e[0];const b=e.slice(1);if(b.slice(1).every(v=>typeof v==='number'&&isFinite(v)))onEv(b)}}
function clientStep(dt){net.age+=dt;if(net.age>2.5&&!net.stale&&M.ph!=='end'){net.stale=1;msg('Waiting for the host…',60000)}
 const ex=Math.min(net.age,.15),f=1-Math.exp(-15*dt),k=M.puck;
 if(me){readIn();const I=me.in;if(I.hold&&k.h===me.i)me.ch+=dt/.85;else{me.ch=0;me.spin=0}aimSpin(me,dt);
  while(queue.length){const a=queue.shift();net.acts.push([++net.seq,a.t,f2(a.x||0),f2(a.z||0),f2(a.t==='shot'?me.lastCh||0:0),f2(a.hi||0),f2(a.t==='shot'?me.lastSp||0:0)]);if(net.acts.length>5)net.acts.shift()}
  me.lastCh=me.ch;me.lastSp=me.spin;net.sendT-=dt;if(net.sendT<=0){net.sendT=Math.max(0,net.sendT+1/30);net.room.presence({i:{x:f2(I.mx),z:f2(I.mz),h:I.hold,r:I.sp,u:f2(I.ax),v:f2(I.az),a:net.acts,m:M.id}}).catch(()=>{})}}else queue=[];
 for(const p of M.ps){const n=p.net;if(p.sw>0)p.sw-=dt;if(!n)continue;const tx=n.x+n.vx*ex,tz=n.z+n.vz*ex;
  if(p===me&&M.ph==='play'&&p.dk<=0&&p.pk<=0){const q=onEv;onEv=()=>{};moveP(p,dt);onEv=q;const d=hyp(tx-p.x,tz-p.z),c=d>4?1:1-Math.exp(-(d>1.5?7:3.5)*dt);p.x+=(tx-p.x)*c;p.z+=(tz-p.z)*c}
  else{const c=hyp(tx-p.x,tz-p.z)>5?1:f;p.x+=(tx-p.x)*c;p.z+=(tz-p.z)*c;if(p===me){p.vx=n.vx;p.vz=n.vz}const a=Math.atan2(p.fx,p.fz),d=((n.f-a+Math.PI*3)%TAU)-Math.PI,na=a+d*f;p.fx=Math.sin(na);p.fz=Math.cos(na)}}
 if(k.net){let tx=k.net.x+k.vx*ex,tz=k.net.z+k.vz*ex;if(me&&k.h===me.i){tx=me.x+me.fx*1.2+me.fz*.25;tz=me.z+me.fz*1.2-me.fx*.25}const c=hyp(tx-k.x,tz-k.z)>9?1:1-Math.exp(-22*dt);k.x+=(tx-k.x)*c;k.z+=(tz-k.z)*c;k.y+=((k.ny||0)-k.y)*f}
 for(const g of M.gs){g.x+=((g.nx||0)-g.x)*f;if(g.nz!==undefined)g.z+=(g.nz-g.z)*f}}
