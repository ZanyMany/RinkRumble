// ===== SAVED DATA AND SOUND =====
const $=id=>document.getElementById(id);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('rr_'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('rr_'+k,JSON.stringify(v))}catch(e){}}};
const num=(v,a,b,d=0)=>Number.isFinite(v)?cl(v,a,b):d;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEYS0={up:'KeyW',left:'KeyA',down:'KeyS',right:'KeyD',pass:'Space',deke:'ShiftLeft',poke:'KeyE',lift:'KeyQ',gadget:'KeyR',super:'KeyF'};
const set=Object.assign({vol:store.get('snd',true)?.8:0,fx:.9,amb:.6,zoom:1,gfx:0,replay:1,shake:calm?0:1,btn:1},store.get('set',{}));
set.keys=Object.assign({},KEYS0,set.keys);
const saveSet=()=>store.set('set',set);

// Everything is synthesised: effects and ambience each have a bus into one compressor.
const snd={ac:null};
function wake(){try{
 if(!snd.ac){const A=snd.ac=new(window.AudioContext||window.webkitAudioContext)(),g=()=>A.createGain();
  const comp=A.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=5;comp.connect(A.destination);
  snd.master=g();snd.master.connect(comp);snd.fx=g();snd.fx.connect(snd.master);snd.amb=g();snd.amb.connect(snd.master);
  const nb=snd.noise=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const loop=(type,f,q,bus)=>{const s=A.createBufferSource(),b=A.createBiquadFilter(),v=g();s.buffer=nb;s.loop=true;s.loopStart=Math.random();b.type=type;b.frequency.value=f;b.Q.value=q;v.gain.value=0;s.connect(b).connect(v).connect(bus);s.start();return{v:v.gain,f:b.frequency}};
  snd.crowd=loop('bandpass',620,.5,snd.amb);snd.roar=loop('bandpass',1150,.6,snd.amb);snd.skate=loop('bandpass',3600,1.1,snd.fx);
  mix()}
 if(snd.ac.state!=='running')snd.ac.resume()}catch(e){snd.ac=null}}
function mix(){if(!snd.ac)return;snd.master.gain.value=set.vol;snd.fx.gain.value=set.fx;snd.amb.gain.value=set.amb}
for(const e of['pointerdown','keydown','touchend'])addEventListener(e,wake);
const vary=()=>.94+Math.random()*.12;
function tone(f,f2,t,v=.15,type='square',at=0,bus){const A=snd.ac;if(!A||!set.vol)return;const o=A.createOscillator(),g=A.createGain(),n=A.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(bus||snd.fx);o.start(n);o.stop(n+t)}
function hiss(f,t,v=.3,at=0,q=1){const A=snd.ac;if(!A||!set.vol)return;const s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain(),n=A.currentTime+at;s.buffer=snd.noise;b.type='bandpass';b.frequency.value=f*vary();b.Q.value=q;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(b).connect(g).connect(snd.fx);s.start(n,Math.random());s.stop(n+t)}
const sfx={
 click(){tone(620,760,.06,.07)},
 wrist(p){hiss(1900,.07,.25+p*.2);tone(340*vary(),150,.08,.12,'triangle')},
 slap(p){hiss(900,.14,.5+p*.3);hiss(3000,.05,.4);tone(190*vary(),55,.22,.32,'triangle')},
 perfect(){sfx.slap(1);tone(90,40,.4,.35,'sine');tone(1400,1900,.18,.06,'sine',.02)},
 pass(){hiss(1500,.06,.22);tone(420*vary(),300,.05,.07,'triangle')},
 catch(){hiss(1100,.05,.2);tone(260*vary(),210,.05,.08,'triangle')},
 board(v,glass){glass?(hiss(700,.22,.15+v*.3,0,.7),tone(240,190,.16,.06,'sine')):(hiss(260,.12,.2+v*.45),tone(95*vary(),60,.12,.15+v*.15,'sine'))},
 post(){for(const[f,v]of[[1480,.16],[2310,.09],[3620,.05]])tone(f*vary(),f*.97,.55,v,'sine')},
 save(v){hiss(330,.13,.45+v*.2);tone(130*vary(),70,.14,.25,'sine');crowdSwell(.35)},
 steal(){hiss(2000,.06,.3);tone(500,820,.09,.08)},
 poke(){hiss(1700,.07,.16)},
 deke(){hiss(4200,.2,.28,0,.8)},
 thud(v){hiss(190,.12,.25+v*.2);tone(85,50,.12,.15,'sine')},
 whistle(){for(let i=0;i<5;i++)tone(2250+(i%2)*90,2250+(i%2)*90,.06,.07,'sine',i*.05)},
 horn(){for(const f of[185,233,277])tone(f,f*.985,1.7,.12,'sawtooth');crowdSwell(1)},
 sad(){tone(220,165,.7,.1,'sawtooth');crowdSwell(.3)},
 win(){[523,659,784,1047].forEach((f,i)=>tone(f,f,.24,.11,'square',i*.13));crowdSwell(1)},
 lose(){[400,340,280].forEach((f,i)=>tone(f,f*.95,.25,.1,'triangle',i*.18))},
 unlock(){[784,988,1175,1568].forEach((f,i)=>tone(f,f,.2,.08,'triangle',i*.08))}
};
let swell=0;const crowdSwell=v=>{swell=Math.max(swell,v)};
// Arena organ: a short original loop on the menus.
const ORGAN=[[262,[0,4,7]],[220,[0,3,7]],[175,[0,4,7]],[196,[0,4,7]]],LEAD=[12,16,19,16,24,19,16,-1,12,15,19,15,24,-1,19,-1,17,21,24,21,17,-1,16,14,19,23,26,23,19,14,-1,-1];
let beat=0,beatT=0;
function organ(dt){if(!snd.ac||!set.vol||!set.amb||document.hidden)return;beatT-=dt;if(beatT>0)return;beatT=.19;const bar=ORGAN[(beat>>3)%4],n=LEAD[beat%32];
 if(beat%4===2||beat%8===6)for(const s of bar[1])tone(bar[0]*2**(s/12),bar[0]*2**(s/12),.14,.028,'square',0,snd.amb);
 if(beat%4===0)tone(bar[0]/2,bar[0]/2,.22,.09,'triangle',0,snd.amb);
 if(n>=0)tone(131*2**(n/12),131*2**(n/12),.17,.035,'square',0,snd.amb);beat++}
function ambience(dt,playing,tension,mySpeed){if(!snd.ac)return;swell=Math.max(0,swell-dt*.42);const n=snd.ac.currentTime;
 snd.crowd.v.setTargetAtTime(playing?.1+tension*.1+swell*.2:.015,n,.25);snd.roar.v.setTargetAtTime(playing?swell*.45+tension*.05:0,n,.12);
 snd.skate.v.setTargetAtTime(playing?cl(mySpeed/11,0,1.3)**2*.075*(1+Math.sin(performance.now()*.012)*.5):0,n,.05);snd.skate.f.setTargetAtTime(2600+mySpeed*130,n,.1)}
