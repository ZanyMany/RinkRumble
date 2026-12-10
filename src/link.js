// ===== ONLINE LINK: phone to phone over WebRTC (PeerJS), for the web version =====
// The host's device is the hub: everyone connects straight to it. Each side shares a small "presence" object
// (name, skater, inputs, and for the host the whole game state); only the changed keys travel.
// Two channels per friend: a reliable one for the lobby and rosters, and a fast one that may drop packets for
// the 30-a-second game state and inputs, so one late packet never holds up the next.
const LINK_V='rr-2'; // both phones must run the same build
const LINK_ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'},
 // relays for when two networks won't connect directly (common on mobile data)
 {urls:['turn:free.expressturn.com:3478?transport=udp','turn:free.expressturn.com:3478?transport=tcp'],username:'000000002111039322',credential:'drNnpN6ORgHNVCoFp1faGU6oq+A='},
 {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}];
const linkLocal=()=>location.hash.includes('lp'); // #lp: a PeerJS server on this computer, for testing
const linkOpts=()=>linkLocal()?{host:'127.0.0.1',port:9000,path:'/rr',debug:0,config:{iceServers:[]}}:{debug:0,config:{iceServers:LINK_ICE}};
const linkId=code=>'rinkrumble-zm-'+code.toLowerCase();
let linkLoad=null;
const loadPeer=()=>linkLoad||(linkLoad=new Promise((res,rej)=>{if(window.Peer)return res();const s=document.createElement('script');s.src='peerjs.min.js';s.onload=()=>res();s.onerror=()=>{linkLoad=null;rej(new Error('load'))};document.head.appendChild(s)}));
const MAXF=5; // friends per room: six skaters in all
// Resolves to a room once linked, or rejects with: load, taken, nohost, link, ver, full, net
function linkRoom(code,role){return new Promise((resolve,reject)=>{let done=false;
 const ok=r=>{if(!done){done=true;clearTimeout(to);resolve(r)}},no=e=>{if(!done){done=true;clearTimeout(to);try{peer&&peer.destroy()}catch(_){}reject(e)}};
 const me={peer:'',presence:{},sameTab:true,kind:'viewer'},others=new Map(),cbs=[],lost=[];let peer=null,ctrl=null,fast=null,gone=false;
 const to=setTimeout(()=>no('link'),16000);let beat=0,heard=performance.now();
 const pulse=()=>{if(gone)return clearInterval(beat);const now=performance.now();
  if(role==='host'){for(const o of others.values()){put(o.c,{t:'k'});if(now-(o.heard||now)>8000)try{o.c.close()}catch(e){}}}
  else{put(ctrl,{t:'k'});if(done&&now-heard>8000){others.clear();drop()}}};
 const list=()=>[me,...others.values()].map(o=>({peer:o.peer,presence:o.presence,sameTab:o.sameTab,kind:'viewer'}));
 const fire=()=>{if(gone)return;const c={peers:list()};for(const f of cbs.slice())try{f(c)}catch(e){console.error(e)}};
 const drop=()=>{if(gone)return;gone=true;for(const f of lost.slice())try{f()}catch(e){}};
 const merge=(o,d)=>{if(d&&typeof d==='object')for(const k in d)o.presence[k]=d[k]};
 const put=(c,m)=>{try{if(c&&c.open){c.send(m);return true}}catch(e){}return false};
 const room={peers:list,
  onPeers(f,l){cbs.push(f);if(l)lost.push(l);setTimeout(()=>{if(!gone&&cbs.includes(f))try{f({peers:list()})}catch(e){console.error(e)}},0); // a new listener hears the room as it is now
   return()=>{const i=cbs.indexOf(f);if(i>=0)cbs.splice(i,1);const j=lost.indexOf(l);if(j>=0)lost.splice(j,1)}},
  presence(d){if(!d||typeof d!=='object')return Promise.resolve();merge(me,d);
   const fastPart={},slowPart={};let nf=0,ns=0;for(const k in d){if(k==='s'||k==='i'){fastPart[k]=d[k];nf++}else{slowPart[k]=d[k];ns++}}
   if(role==='host')for(const o of others.values()){if(nf&&!put(o.f,{t:'p',id:me.peer,d:fastPart}))put(o.c,{t:'p',id:me.peer,d:fastPart});if(ns)put(o.c,{t:'p',id:me.peer,d:slowPart})}
   else{if(nf&&!put(fast,{t:'p',d:fastPart}))put(ctrl,{t:'p',d:fastPart});if(ns)put(ctrl,{t:'p',d:slowPart})}
   return Promise.resolve()},
  leave(){gone=true;clearInterval(beat);try{if(ctrl)ctrl.send({t:'bye'})}catch(e){}setTimeout(()=>{try{peer&&peer.destroy()}catch(e){}},150);return Promise.resolve()}};
 loadPeer().then(()=>{if(done)return;
  beat=setInterval(pulse,2000);
  if(role==='host'){peer=new window.Peer(linkId(code),linkOpts());
   peer.on('open',id=>{me.peer=id;ok(room)});
   peer.on('error',e=>{if(!done)no(e.type==='unavailable-id'?'taken':'net');else if(e.type==='network'||e.type==='server-error')setTimeout(()=>{try{if(!gone&&peer.disconnected)peer.reconnect()}catch(_){}},2000)});
   peer.on('disconnected',()=>setTimeout(()=>{try{if(!gone&&peer.disconnected&&!peer.destroyed)peer.reconnect()}catch(_){}},1000)); // only new friends need the server; games in progress carry on
   const pend={};
   peer.on('connection',c=>{
    if(c.label==='fast'){c.on('open',()=>{const o=others.get(c.peer);if(o)o.f=c;else pend[c.peer]=c});c.on('data',m=>{const o=others.get(c.peer);if(o)o.heard=performance.now();if(o&&m&&m.t==='p'){merge(o,m.d);if(m.d&&m.d.i===undefined)fire()}});return}
    c.on('data',m=>{if(!m||!m.t||gone)return;let o=others.get(c.peer);if(o)o.heard=performance.now();
     if(m.t==='hello'){if(o)return;
      if(m.v!==LINK_V){put(c,{t:'ver'});return setTimeout(()=>c.close(),500)}
      if(others.size>=MAXF){put(c,{t:'full'});return setTimeout(()=>c.close(),500)}
      o={peer:c.peer,presence:{},sameTab:false,c,f:pend[c.peer]||null};delete pend[c.peer];merge(o,m.d);others.set(c.peer,o);
      const all={[me.peer]:me.presence};for(const q of others.values())if(q!==o)all[q.peer]=q.presence;put(c,{t:'hi',all});
      for(const q of others.values())if(q!==o)put(q.c,{t:'p',id:o.peer,d:o.presence});fire();return}
     if(!o)return;
     if(m.t==='p'){merge(o,m.d);const rel={};let n=0;for(const k in m.d||{})if(k!=='i'){rel[k]=m.d[k];n++}
      if(n){for(const q of others.values())if(q!==o)put(q.c,{t:'p',id:o.peer,d:rel});fire()}}
     else if(m.t==='bye')c.close()});
    c.on('close',()=>{if(!others.has(c.peer)||others.get(c.peer).c!==c)return;others.delete(c.peer);for(const q of others.values())put(q.c,{t:'x',id:c.peer});fire()});
    c.on('error',()=>{})})}
  else{peer=new window.Peer(undefined,linkOpts());
   peer.on('error',e=>no(e.type==='peer-unavailable'?'nohost':'net'));
   peer.on('open',id=>{me.peer=id;
    ctrl=peer.connect(linkId(code),{reliable:true,serialization:'json',label:'ctrl'});
    ctrl.on('open',()=>{put(ctrl,{t:'hello',v:LINK_V,d:me.presence});
     try{const f=peer.connect(linkId(code),{reliable:false,serialization:'json',label:'fast'});f.on('open',()=>{fast=f});f.on('data',m=>onHost(m));f.on('close',()=>{if(fast===f)fast=null})}catch(e){}});
    ctrl.on('data',m=>onHost(m));
    ctrl.on('close',()=>{if(!done)no('nohost');else{others.clear();drop()}})})}
 },()=>no('load'));
 function onHost(m){if(!m||!m.t||gone)return;heard=performance.now();
  if(m.t==='hi'){for(const id in m.all||{})others.set(id,{peer:id,presence:m.all[id]||{},sameTab:false});ok(room);fire()}
  else if(m.t==='ver')no('ver');else if(m.t==='full')no('full');
  else if(m.t==='p'){let o=others.get(m.id);if(!o){o={peer:m.id,presence:{},sameTab:false};others.set(m.id,o)}merge(o,m.d);fire()}
  else if(m.t==='x'){others.delete(m.id);fire()}}
})}
