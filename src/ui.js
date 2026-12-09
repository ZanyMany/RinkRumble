// ===== MENUS, MODES, PROGRESSION =====
let hero=cl(store.get('hero',0)|0,0,5),nick=String(store.get('nick','')).slice(0,10),tro=store.get('tro',0)|0,size=cl(store.get('size',3)|0,1,3);
const custom=Object.assign({a:3,b:3,time:150,goals:5,diff:2,map:0,goalies:1,fast:0,stam:0,spd:0,puck:0,ice:0},store.get('cus',{}));
if(store.get('cusv',1)<2){if(store.get('cus',null))custom.diff=[0,2,3][custom.diff]??2;store.set('cusv',2);store.set('cus',custom)} // three old bot levels became four
const life=Object.assign({m:0,w:0,g:0,a:0,tk:0,perfect:0,pg:0,otg:0,hat:0,sow:0,cup:0,snipe:0,onet:0},store.get('life',{}));
const look=Object.assign({jersey:0,stick:0,hat:0},store.get('look',{}));
let cup=cl(store.get('cup',0)|0,0,3),fresh=[],rebind=null;
let msgT;function msg(t,ms=3200){$('msg').textContent=t;$('msg').style.display='block';clearTimeout(msgT);msgT=setTimeout(()=>$('msg').style.display='none',ms)}
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
// ----- unlocks: every one is earned by something the game actually counted -----
const ITEMS={
 jersey:[['Classic blue'],['Teal','w',1,'Win a match'],['Green','g',10,'Score 10 goals'],['Purple','a',10,'Get 10 assists'],['Midnight','tro',100,'Reach 100 trophies'],['Gold','cup',1,'Win the Rumble Cup']],
 stick:[['Wood'],['Carbon','w',5,'Win 5 matches'],['Candy cane','otg',10,'Score 10 one-timers'],['Ice','pg',10,'Score 10 perfect shots'],['Neon','snipe',15,'Score 15 in Corner Sniper'],['Gold','tro',250,'Reach 250 trophies']],
 hat:[['None'],['Headband','m',3,'Finish 3 matches'],['Goggles','tk',25,'Steal the puck 25 times'],['Top hat','hat',1,'Score a hat trick'],['Halo','sow',1,'Win a shootout'],['Crown','cup',3,'Win the Rumble Cup 3 times']]};
const val=k=>k==='tro'?tro:life[k]||0,has=(t,i)=>!ITEMS[t][i][1]||val(ITEMS[t][i][1])>=ITEMS[t][i][2];
for(const t in ITEMS){look[t]=cl(look[t]|0,0,5);if(!has(t,look[t]))look[t]=0}
const owned=()=>{const s=new Set();for(const t in ITEMS)ITEMS[t].forEach((x,i)=>{if(has(t,i))s.add(t+i)});return s};
let had=owned();
function checkNew(){const n=owned();for(const t in ITEMS)ITEMS[t].forEach((x,i)=>{if(n.has(t+i)&&!had.has(t+i))fresh.push(x[0]+(t==='hat'?'':' '+t))});had=n}
function tally(k,n=1){life[k]=(life[k]||0)+n;store.set('life',life);checkNew()}
// ----- screens -----
const SCR=['home','custom','friends','lobby','hud','pmod','emod','locker','setm','cup','skills','guide'];
function show(...on){for(const s of SCR)$(s).classList.toggle('on',on.includes(s));if(on.includes('emod'))$('msg').style.display='none';const f=document.activeElement;if(f&&f.blur&&f!==document.body)f.blur()}
let homeH=null;
function homeHero(){if(homeH){sc.remove(homeH);dispose(homeH)}homeH=makeHero(hero,myCol(),0,[look.stick,look.hat],NUMS[hero]);if(hero===1)homeH.scale.setScalar(1.1);sc.add(homeH);
 const h=HEROES[hero];$('hname').textContent=h.name;$('hrole').textContent=h.role;$('ha').textContent=h.d;for(let i=0;i<3;i++)[...$('st'+i).children].forEach((e,j)=>e.className=j<h.b[i]?'f':'');store.set('hero',hero);trim.material.color.setHex(myCol());sendMe()}
function nextGoal(){let b=null,bs=-1;for(const t in ITEMS)ITEMS[t].forEach((x,i)=>{if(!has(t,i)){const p=val(x[1])/x[2];if(p>bs){bs=p;b=[x,t]}}});$('goalchip').textContent=b?'Next: '+b[0][0]+(b[1]==='hat'?'':' '+b[1])+' · '+b[0][3]+' ('+val(b[0][1])+'/'+b[0][2]+')':'Everything unlocked'}
function clearMatch(){M=null;me=null;paused=false;sc.remove(grp);dispose(grp);grp=new T.Group();sc.add(grp);puckM.visible=passR.visible=aimP.visible=false;trail.forEach(m=>m.visible=false);tgs.forEach(m=>m.visible=false);clearMarks();$('toast').classList.remove('on');letGo()}
function goHome(){if(net)leaveNet();mode='home';clearMatch();$('tro').textContent=tro;homeHero();nextGoal();show('home')}
const myName=()=>nick||'You';
function rosterFor(cfg,humans){const r=[],c=[0,0],cap=[cfg.a,cfg.b];
 for(const h of humans){let t=h.t?1:0;if(c[t]>=cap[t])t=1-t;if(c[t]>=cap[t])continue;c[t]++;r.push({c:h.c,team:t,name:h.name,peer:h.peer,me:h.me,k:h.k,bot:0})}
 const names=[...BOTN].sort(()=>rnd()-.5),pool=t=>{const used=r.filter(x=>x.team===t).map(x=>x.c),o=[0,1,2,3,4,5].filter(x=>!used.includes(x));return o[Math.floor(rnd(o.length))]};
 for(const t of[0,1])while(c[t]<cap[t]){c[t]++;r.push({c:pool(t),team:t,name:names.pop()||'Bot',bot:1})}
 return r.sort((a,b)=>a.team-b.team)}
function start(cfg,kind,roster){last={cfg,kind};newMatch(cfg,roster||rosterFor(cfg,[{c:hero,name:myName(),me:1,t:0,k:[look.stick,look.hat]}]));begin()}
function begin(){if(homeH){sc.remove(homeH);dispose(homeH);homeH=null}fresh=[];rec=[];replay=null;rpT=0;me=M.ps.find(p=>p.me)||null;buildScene();mode='match';paused=false;queue=[];letGo();hudK='';tacc=0;$('s1').style.display=M.dr?'none':'';hype=0;swell=.3;
 $('fp').classList.toggle('on',!!M.cfg.free);$('fpg').textContent='Goalies: '+(M.cfg.goalies?'on':'off');$('fpd').textContent=DIFFS[M.cfg.diff]+' bots';show('hud');doCam(0,1);
 if(!net&&!M.cfg.mode&&!M.cfg.free&&!store.get('guided',0)){store.set('guided',1);openGuide(null)}
 if(M.dr)toast(M.cfg.mode==='snipe'?'Corner Sniper':'One-timer drill',M.cfg.mode==='snipe'?'Hit the red target. A perfect wind-up lifts the puck high':'Skate to the slot and shoot as the pass arrives','#fff',2400);else if(M.cfg.free)toast('Free play','','#fff',1200)}
const quickDiff=()=>tro<30?0:tro<90?1:tro<200?2:3,base={map:0,goalies:1,fast:0,stam:0,spd:0,puck:0,ice:0};
const MODES={quick:()=>({...base,a:size,b:size,time:150,goals:5,diff:quickDiff()}),free:()=>({...base,a:1,b:0,time:0,goals:0,diff:1,stam:1,free:1}),
 so:()=>({...base,a:1,b:1,time:0,goals:0,diff:quickDiff(),mode:'so'}),cup:()=>({...base,a:3,b:3,time:120,goals:0,diff:cup}),
 snipe:()=>({...base,a:1,b:0,time:60,goals:0,diff:1,goalies:0,mode:'snipe'}),onet:()=>({...base,a:2,b:0,time:60,goals:0,diff:2,mode:'onet'})};
MODES.school=()=>({...MODES.free(),diff:0});
function play(k){const cfg=MODES[k]();start(cfg,k,k==='onet'?[{c:hero,name:myName(),me:1,team:0,k:[look.stick,look.hat]},{c:3,name:'Feeder',team:0}]:undefined);if(k==='school'){M.sch=0;$('fp').classList.remove('on')}}
// ----- cup -----
const CUP=[['Puddle Pirates','Round 1'],['Frostbite Foxes','Quarter-final'],['Thunder Hooves','Semi-final'],['Golden Blades','Final']];
function openCup(){const b=$('cupl');b.textContent='';CUP.forEach(([n,r],i)=>{const d=el('div','pl'+(i<cup?' done':i===cup?' now':''));d.append(el('span','',r+': '+n),el('span','',i<cup?'Won':DIFFS[i]));b.append(d)});$('cupn').textContent=life.cup?'Cups won: '+life.cup:'Beat four teams in a row, each tougher than the last. Lose and you start over.';$('cupgo').textContent='Play '+CUP[cup][1].toLowerCase();show('cup')}
function openSkills(){$('sb').textContent='Best: '+life.snipe;$('ob').textContent='Best: '+life.onet;show('skills')}
// ----- end of a match -----
function endMatch(){const m=M,w=M.win,a=myTeam(),kind=last?last.kind:'',cfg=M.cfg;let d=0,title,sub='',won=w===a;
 if(M.dr){const k=cfg.mode,rec=M.dr.pts>life[k];if(rec){life[k]=M.dr.pts;store.set('life',life);checkNew()}title=M.dr.pts+' point'+(M.dr.pts===1?'':'s');sub=rec?'New best!':'Best: '+life[k];won=rec}
 else if(me&&!cfg.free){tally('m');if(won){tally('w');if(M.so)tally('sow')}
  if(kind==='quick'||kind==='so'){d=won?(kind==='so'?5:10):w<0?0:-Math.min(tro,kind==='so'?2:4)}
  if(kind==='cup'){if(won){d=10+cup*5;cup++;if(cup>3){cup=0;tally('cup');sub='You won the Rumble Cup!'}else sub='On to the '+CUP[cup][1].toLowerCase()}else{cup=0;sub='Knocked out of the Cup'}store.set('cup',cup)}
  if(kind==='quick'&&me.hl){const b=Math.min(6,me.hl*2);d+=b;sub='Highlight bonus +'+b}
  tro+=d;store.set('tro',tro);checkNew()}
 title=title||(w<0?'Tie game':won?'Victory!':'Defeat');
 setTimeout(()=>{if(mode!=='match'||M!==m)return;show('hud','emod');$('eres').textContent=title;$('eres').style.color=won?'#ffd028':'#fff';
  const best=[...M.ps].sort((p,q)=>q.st-p.st)[0];$('esub').textContent=M.dr?sub:M.sc[a]+' – '+M.sc[1-a]+(sub?' · '+sub:best&&best.st>0&&!M.so?' · Star: '+best.name:'');
  $('erew').textContent=(d?(d>0?'+':'')+d+' trophies':'')+(fresh.length?(d?' · ':'')+'Unlocked: '+fresh.join(', '):'');if(fresh.length)sfx.unlock();
  const tb=$('etab');tb.textContent='';const add=(c,h,u)=>{const r=el('tr',u);for(const x of c)r.append(el(h,'',x));tb.append(r)};
  if(!M.dr&&!M.so){add(['','G','A','Shots','Passes','Steals'],'th');for(const p of[...M.ps].sort((p,q)=>(p.team!==a)-(q.team!==a)||q.st-p.st))add([p.name,p.g,p.as,p.sog,p.pc+'/'+p.pa,p.tk],'td',(p.me?'u ':'')+(p.team===a?'us':'them'));
   const ps=[0,0];M.ps.forEach(p=>ps[p.team]+=p.pos);const tot=ps[0]+ps[1]||1,g=t=>{const q=M.gs.find(g=>g.team===t);return q?q.n:0};$('eteam').textContent='Possession '+Math.round(ps[a]/tot*100)+'% · Saves '+g(a)+' – '+g(1-a)+(M.dur>1?' · '+mmss(Math.round(M.dur))+' played':'')}else $('eteam').textContent=M.dr&&M.dr.best>1?'Longest streak: '+M.dr.best:'';
  const cl2=net&&net.role==='client';$('again').style.display=cl2?'none':'';$('again').textContent=kind==='cup'?(won&&cup?'Next round':'New Cup run'):M.dr?'Try again':'Play again';$('elob').style.display=net&&!cl2?'':'none';$('emenu').textContent=net?'Leave':'Menu';won?sfx.win():sfx.lose()},M.dr?600:1500)}
// ----- controls on the menus -----
function seg(box,opts,get,put){box.textContent='';for(const[v,l]of opts){const b=el('button',get()===v?'on':'',l);b.setAttribute('aria-pressed',get()===v);b.onclick=()=>{put(v);seg(box,opts,get,put)};box.append(b)}}
function optRow(o,l,vs,get,put){const w=el('div'),s=el('div','seg');w.append(el('div','lab',l),s);o.append(w);seg(s,vs,get,put)}
const OO=[[1,'On'],[0,'Off']],OPT=[['a','Your team',[[1,'1'],[2,'2'],[3,'3']]],['b','Opponents',[[0,'None'],[1,'1'],[2,'2'],[3,'3']]],['time','Match length',[[60,'1 min'],[150,'2:30'],[300,'5 min'],[0,'No clock']]],['goals','Goals to win',[[1,'1'],[3,'3'],[5,'5'],[10,'10'],[0,'Off']]],['diff','Bots and goalies',DIFFS.map((d,i)=>[i,d])],['map','Rink',[[0,'Arena'],[1,'Bumpers'],[2,'Pond']]],['spd','Game speed',[[1,'Chill'],[0,'Normal'],[2,'Turbo']]],['puck','Puck',[[0,'Normal'],[1,'Giant'],[2,'Bouncy']]],['ice','Ice',[[0,'Normal'],[1,'Slippery']]],['fast','Shot speed',[[0,'Normal'],[1,'Fast']]],['stam','Deke energy',[[0,'Normal'],[1,'Unlimited']]],['goalies','Goalies',OO]];
function openCustom(){const o=$('opts');o.textContent='';for(const[k,l,vs]of OPT)optRow(o,net&&k==='a'?'Blue team':net&&k==='b'?'Red team':l,vs,()=>custom[k],v=>{custom[k]=v;store.set('cus',custom)});$('cgo').textContent=net?'Done':'Start';$('cback').style.display=net?'none':'';show('custom')}
function openLocker(){const o=$('lk');o.textContent='';for(const[t,n]of[['jersey','Team jersey'],['stick','Stick'],['hat','Headgear']]){o.append(el('div','lab',n));const g=el('div','grid');ITEMS[t].forEach((x,i)=>{const ok=has(t,i),b=el('button','it'+(look[t]===i?' on':'')+(ok?'':' no'));b.append(el('b','',x[0]),el('small','',ok?(look[t]===i?'Wearing':'Unlocked'):x[3]+' ('+Math.min(val(x[1]),x[2])+'/'+x[2]+')'));b.disabled=!ok;b.onclick=()=>{look[t]=i;store.set('look',look);sfx.click();homeHero();openLocker()};g.append(b)});o.append(g)}show('locker')}
let setBack='home';
function openSettings(from){setBack=from;const o=$('sets');o.textContent='';
 for(const[k,l]of[['vol','Overall volume'],['fx','Effects'],['amb','Crowd and music']]){const w=el('div'),r=el('input');r.type='range';r.min=0;r.max=1;r.step=.05;r.value=set[k];r.setAttribute('aria-label',l);r.oninput=()=>{set[k]=+r.value;saveSet();mix()};r.onchange=()=>sfx.catch();w.append(el('div','lab',l),r);o.append(w)}
 const pick=(k,l,vs,f)=>optRow(o,l,vs,()=>set[k],v=>{set[k]=v;saveSet();if(f)f()});
 pick('zoom','Camera',[[0,'Close'],[1,'Normal'],[2,'Far']]);pick('gfx','Graphics',[[0,'Auto'],[1,'High'],[2,'Low']],()=>setQuality(set.gfx===2?0:2));pick('shake','Screen shake',OO);pick('replay','Goal replays',OO);
 if(coarse)pick('btn','Button size',[[0,'Small'],[1,'Normal'],[2,'Large']]);
 else{const w=el('div','wide');w.append(el('div','lab','Keys (click one, then press a key)'));const g=el('div','grid');for(const k in KEYS0){const b=el('button','it');const draw=()=>{b.textContent='';b.append(el('b','',{up:'Up',left:'Left',down:'Down',right:'Right',shoot:'Shoot (hold) / poke',pass:'Pass',deke:'Deke (tap) / sprint (hold)',poke:'Poke check',lift:'Aim high (hold)',gadget:'Fake',super:'Super shot'}[k]),el('small','',rebind===b.fn&&b.fn?'Press a key…':set.keys[k].replace(/^Key|^Digit/,'')))};b.onclick=()=>{b.fn=code=>{rebind=null;if(code!=='Escape'){for(const q in set.keys)if(set.keys[q]===code)set.keys[q]=set.keys[k];set.keys[k]=code;saveSet()}openSettings(setBack)};rebind=b.fn;draw()};draw();g.append(b)}w.append(g);o.append(w)}
 show('setm')}
$('nick').value=nick;$('nick').oninput=e=>{nick=e.target.value.replace(/[^\p{L}\p{N} _.-]/gu,'').slice(0,10).trim();store.set('nick',nick);sendMe()};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button')&&!e.target.closest('#prev,#next'))sfx.click()});
$('prev').onclick=()=>{hero=(hero+5)%6;homeHero();sfx.click()};$('next').onclick=()=>{hero=(hero+1)%6;homeHero();sfx.click()};
seg($('size'),[[1,'1v1'],[2,'2v2'],[3,'3v3']],()=>size,v=>{size=v;store.set('size',v)});
$('play').onclick=()=>play('quick');$('bfree').onclick=()=>play('free');$('bso').onclick=()=>play('so');$('bcup').onclick=openCup;$('bsk').onclick=openSkills;$('bcus').onclick=openCustom;$('bfr').onclick=()=>show('friends');$('block').onclick=openLocker;$('bset').onclick=()=>openSettings('home');
for(const b of document.querySelectorAll('.home'))b.onclick=()=>{nextGoal();show('home')};
$('setb').onclick=()=>{rebind=null;setBack==='pmod'?show('hud','pmod'):show('home')};$('cupgo').onclick=()=>play('cup');$('gosn').onclick=()=>play('snipe');$('gosc').onclick=()=>play('school');$('goot').onclick=()=>play('onet');
$('cgo').onclick=()=>{if(net){show('lobby');drawLobby()}else start({...custom},'custom')};
$('pause').onclick=()=>{if($('pmod').classList.contains('on'))return $('resume').click();paused=!net;letGo();$('ptitle').textContent=net?'Game menu':'Paused';$('restart').style.display=net||(last&&last.kind==='cup')?'none':'';show('hud','pmod')};
$('resume').onclick=()=>{paused=false;lastT=0;show('hud')};$('pctl').onclick=()=>openGuide('pmod');$('gok').onclick=()=>{if(guideBack==='pmod')return show('hud','pmod');paused=false;lastT=0;show('hud')};$('pset').onclick=()=>openSettings('pmod');$('restart').onclick=()=>MODES[last.kind]?play(last.kind):start(last.cfg,last.kind);
$('quit').onclick=$('emenu').onclick=()=>{if(last&&last.kind==='cup'&&M&&M.ph!=='end'){cup=0;store.set('cup',0)}goHome()};
$('again').onclick=()=>{if(net)return hostStart();if(last.kind==='cup')return cup?play('cup'):openCupFromMatch();MODES[last.kind]?play(last.kind):start(last.cfg,last.kind)};
function openCupFromMatch(){goHome();openCup()}
// free play tools
$('fpr').onclick=()=>{if(!M)return;resetPuck();if(me){M.puck.x=cl(me.x+me.fx*2.5,-15,15);M.puck.z=cl(me.z+me.fz*2.5,-22,22)}};
$('fpg').onclick=()=>{M.cfg.goalies=M.cfg.goalies?0:1;M.gs=[];gviews.forEach(q=>{grp.remove(q.v);dispose(q.v)});gviews=[];if(M.cfg.goalies)for(const t of[0,1]){const g=newGoalie(t);M.gs.push(g);addGoalie(g)}$('fpg').textContent='Goalies: '+(M.cfg.goalies?'on':'off')};
function addBot(t){const n=M.ps.filter(p=>p.team===t).length;if(n>=3)return msg('Three a side is the max');const p=newPlayer(M.ps.length,{c:Math.floor(rnd(6)),team:t,name:BOTN[M.ps.length],bot:1});p.z=-atkDir(t)*8;p.x=rnd(6,-6);M.ps.push(p);addView(p)}
$('fpm').onclick=()=>addBot(0);$('fpb').onclick=()=>addBot(1);
$('fpx').onclick=()=>{const i=M.ps.length-1;if(i<1)return msg('No bots to remove');if(M.puck.h===i)resetPuck();for(const k of['last','prev','tgt'])if(M.puck[k]===i)M.puck[k]=-1;const q=views[i];grp.remove(q.v,q.r);dispose(q.v);views.pop();M.ps.pop()};
$('fpd').onclick=()=>{M.cfg.diff=(M.cfg.diff+1)%4;$('fpd').textContent=DIFFS[M.cfg.diff]+' bots'};
