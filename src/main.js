// ===== MAIN LOOP =====
let lastT=0,tacc=0,cT=0,slowT=0;
function watchSpeed(dt){if(set.gfx!==0||mode!=='match'||paused||document.hidden)return;slowT=dt>.026?slowT+dt:Math.max(0,slowT-dt*1.5);if(slowT>2.5&&quality>0){slowT=0;setQuality(quality-1)}} // Auto graphics: step down if frames run long
function frame(ts){requestAnimationFrame(frame);const t=ts/1000,raw=lastT?t-lastT:.016,dt=Math.min(.1,raw);lastT=t;if(raw<.25)watchSpeed(raw);
 if(mode==='match'&&M){
  if(net&&net.role==='client')clientStep(dt);
  else if(!paused){if(me){readIn();while(queue.length)me.acts.push(queue.shift())}else queue=[];if(net)hostNet(dt);tacc+=dt;let n=0;while(tacc>=1/60&&n++<6){step(1/60);tacc-=1/60}if(n>6)tacc=0}
  if(M){if(M.ph==='play'&&!paused&&!net)record();if(!paused)stepReplay(dt);asReplay(()=>drawMatch(dt,t));drawAim();doCam(dt);hud();const k=M.puck;ambience(dt,!paused,M.ph==='play'?cl((Math.abs(k.z)-10)/14,0,1):0,me&&!paused?hyp(me.vx,me.vz):0)}
 }else{replay=null;if(cam.view&&cam.view.enabled)cam.clearViewOffset();ambience(dt,0,0,0);organ(dt);if(homeH){const u=homeH.userData,ls=W>H;homeH.position.set(0,0,0);homeH.rotation.y=Math.PI/2+Math.sin(t*.8)*.45;u.b.position.y=Math.abs(Math.sin(t*2.4))*.07;u.b.rotation.x=.06;u.st.rotation.y=Math.sin(t*2.4)*.14;u.h.rotation.y=Math.sin(t*1.3)*.2;const o=ls?$('locker').classList.contains('on')?2.9:1.9:0;cam.position.set(ls?9.5:10.5,2.5,-o);cam.lookAt(0,ls?1.35:-.15,-o);sc.fog.near=40;sc.fog.far=85;sun.position.set(12,18,7);sun.target.position.set(0,0,0)}}
 hype=Math.max(0,hype-dt);if((cT-=dt)<=0){cT=hype>0?.03:.15;crowdUp(t,hype>0)}
 reflect();drawFx(paused?0:dt);overlay(dt);if($('hud').classList.contains('on'))pcBar();ren.render(sc,cam)}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,300));document.addEventListener('focusout',()=>setTimeout(resize,250));
setQuality(set.gfx===2?0:2);goHome();requestAnimationFrame(frame);
