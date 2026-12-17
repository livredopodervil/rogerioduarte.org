import {PROFILE,codec,newer} from './compact-pose.mjs?rdrev=48';
const ENDPOINT='wss://rdcloud.musicor.workers.dev/ws/vale-r48';
const idOK=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const dist=(a,b)=>Math.hypot(...a.position.map((v,i)=>v-b.position[i]));
export function createCompactTransport({WebSocketClass=globalThis.WebSocket,RTCClass=globalThis.RTCPeerConnection,now=Date.now,onState=()=>{},onPlayers=()=>{},onChat=()=>{}}={}){
 let ws=null,own=null,slot=null,seq=0,players=new Map(),links=new Map(),retry=new Map(),timer=null,lastPose=null,lastKey='',lastChange=0,lastServer=0,lastCheckpoint=0,lastDirect=0,lastHeartbeat=0,lastReply=0,dirty=false,lastLinks='',lastPing=0;
 let stats={wsOut:0,wsIn:0,wsOutBytes:0,wsInBytes:0,p2pOut:0,p2pIn:0,p2pOutBytes:0,p2pInBytes:0,stale:0,congested:0,rttMs:null,negotiationErrors:0};
 const bytes=x=>typeof x==='string'?new TextEncoder().encode(x).length:x.byteLength;
 const notify=()=>onPlayers([...players.values()].filter(p=>p.id!==own),players.size);
 const online=()=>!!own&&ws?.readyState===1;
 function send(raw){if(!online()||ws.bufferedAmount>16384){stats.congested++;return false;}try{ws.send(raw);stats.wsOut++;stats.wsOutBytes+=bytes(raw);return true;}catch{return false;}}
 const control=m=>send(JSON.stringify(m));
 const usable=l=>l?.dc?.readyState==='open'&&l.dc.bufferedAmount<2048;
 function publishLinks(){const ids=[...links].filter(([,l])=>usable(l)).map(([id])=>id).sort();const key=ids.join(',');if(key!==lastLinks&&control({type:'links',ids}))lastLinks=key;}
 function closeLink(id){const l=links.get(id);if(!l)return;links.delete(id);try{l.dc?.close();l.pc.close();}catch{}retry.set(id,now()+5000);publishLinks();}
 function disconnect(){const old=ws;ws=null;own=null;slot=null;if(timer!==null)clearInterval(timer);timer=null;for(const id of [...links.keys()])closeLink(id);links.clear();retry.clear();players.clear();lastPose=null;lastKey='';lastLinks='';dirty=false;lastChange=lastServer=lastCheckpoint=lastDirect=lastHeartbeat=lastReply=lastPing=0;seq=0;try{old?.close();}catch{}notify();onState('offline');}
 function applyPose(p,source,expected){const peer=[...players.values()].find(q=>q.slot===p.slot);if(!peer||peer.id===own||(expected&&peer.id!==expected))return;if(!newer(p.seq,peer.seq)){stats.stale++;return;}players.set(peer.id,{...peer,pose:p.pose,seq:p.seq,source});notify();}
 function wire(l,dc){if(links.get(l.id)!==l||dc.label!=='rdcloud-pose-v1'||dc.ordered!==false||dc.maxRetransmits!==0){dc.close();return;}l.dc=dc;dc.binaryType='arraybuffer';dc.onopen=()=>{if(links.get(l.id)===l){publishLinks();l.needsPose=true;}};dc.onclose=()=>{if(links.get(l.id)===l)closeLink(l.id);};dc.onerror=()=>{if(links.get(l.id)===l)closeLink(l.id);};dc.onmessage=e=>{if(links.get(l.id)!==l)return;try{const p=codec.decode(e.data);stats.p2pIn++;stats.p2pInBytes+=bytes(e.data);applyPose(p,'p2p',l.id);}catch{}};}
 function queue(l,fn){l.queue=l.queue.then(async()=>{if(links.get(l.id)===l)await fn();}).catch(()=>{stats.negotiationErrors++;if(links.get(l.id)===l)closeLink(l.id);});}
 function signal(l,kind,data){if(links.get(l.id)===l&&!control({type:'signal',to:l.id,kind,data}))throw Error('Sinalização indisponível');}
 function localDescription(l,kind){signal(l,kind,l.pc.localDescription.toJSON());l.localSignaled=true;for(const c of l.localCandidates.splice(0))signal(l,'ice',c);}
 function makeLink(id,initiator){if(!RTCClass||!players.has(id)||links.has(id))return links.get(id);let pc;try{pc=new RTCClass({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});}catch{retry.set(id,now()+5000);return null;}
  const l={id,pc,dc:null,queue:Promise.resolve(),pending:[],localCandidates:[],localSignaled:false,created:now(),needsPose:false,path:null};links.set(id,l);
  pc.onicecandidate=e=>{if(e.candidate&&links.get(id)===l){try{const c=e.candidate.toJSON();if(l.localSignaled)signal(l,'ice',c);else if(l.localCandidates.length<64)l.localCandidates.push(c);}catch{closeLink(id);}}};
  pc.onconnectionstatechange=()=>{if(links.get(id)===l&&['failed','closed'].includes(pc.connectionState))closeLink(id);};
  pc.ondatachannel=e=>wire(l,e.channel);
  if(initiator){try{wire(l,pc.createDataChannel('rdcloud-pose-v1',{ordered:false,maxRetransmits:0}));queue(l,async()=>{await pc.setLocalDescription(await pc.createOffer());localDescription(l,'offer');});}catch{closeLink(id);return null;}}return l;
 }
 function receiveSignal(m){if(!idOK(m.from)||!players.has(m.from)||m.from===own||!RTCClass)return;let l=links.get(m.from);if(!l){if(m.kind!=='offer'||m.from>own||!lastPose||!players.get(m.from).pose||dist(lastPose,players.get(m.from).pose)>40)return;l=makeLink(m.from,false);}if(!l)return;
  queue(l,async()=>{if(m.kind==='ice'){if(l.pc.remoteDescription)await l.pc.addIceCandidate(m.data);else if(l.pending.length<64)l.pending.push(m.data);return;}
   if(!['offer','answer'].includes(m.kind)||m.data?.type!==m.kind)return;
   await l.pc.setRemoteDescription(m.data);for(const c of l.pending.splice(0))await l.pc.addIceCandidate(c);
   if(m.kind==='offer'){await l.pc.setLocalDescription(await l.pc.createAnswer());localDescription(l,'answer');}
  });
 }
 function reconcileLinks(t){if(!lastPose||!RTCClass)return;for(const [id,l] of [...links]){const p=players.get(id);if(!p?.pose||dist(lastPose,p.pose)>40||(l.dc?.readyState!=='open'&&t-l.created>15000))closeLink(id);}
  for(const p of players.values())if(p.id!==own&&own<p.id&&p.pose&&dist(lastPose,p.pose)<=32&&!links.has(p.id)&&t>=(retry.get(p.id)||0))makeLink(p.id,true);publishLinks();
 }
 function pump(){if(!online())return;const t=now();if(t-lastReply>25000&&lastReply){disconnect();return;}if(t-lastHeartbeat>=5000&&send(Uint8Array.of(255))){lastHeartbeat=t;lastPing=t;}if(!lastPose)return;reconcileLinks(t);
  const other=[...players.values()].filter(p=>p.id!==own),fallback=other.some(p=>!usable(links.get(p.id))),moving=t-lastChange<350;
  const newPeer=[...links.values()].some(l=>l.needsPose&&usable(l));
  const directDue=(moving||newPeer)&&t-lastDirect>=100;
  const checkpointDue=dirty&&(!moving||t-lastCheckpoint>=2000);
  const serverDue=dirty&&t-lastServer>=(fallback?200:500);
  if(!directDue&&!checkpointDue&&!serverDue)return;
  const n=(seq+1)&65535;let transmitted=false;
  if(directDue){const frame=codec.encode(slot,n,lastPose);for(const l of links.values())if(usable(l)){try{l.dc.send(frame);stats.p2pOut++;stats.p2pOutBytes+=frame.length;l.needsPose=false;transmitted=true;}catch{closeLink(l.id);}}lastDirect=t;}
  if(checkpointDue||serverDue){const frame=codec.encode(slot,n,lastPose,checkpointDue);if(send(frame)){lastServer=t;if(checkpointDue){lastCheckpoint=t;dirty=false;}transmitted=true;}}
  if(transmitted)seq=n;
 }
 function connect(name){name=String(name).trim();if(!name||name.length>40||/[\u0000-\u001f\u007f]/.test(name))throw Error('Apelido inválido');disconnect();stats={wsOut:0,wsIn:0,wsOutBytes:0,wsInBytes:0,p2pOut:0,p2pIn:0,p2pOutBytes:0,p2pInBytes:0,stale:0,congested:0,rttMs:null,negotiationErrors:0};const u=new URL(ENDPOINT);u.searchParams.set('name',name);const socket=new WebSocketClass(u);ws=socket;socket.binaryType='arraybuffer';onState('connecting');
  socket.onmessage=e=>{if(ws!==socket)return;try{stats.wsIn++;stats.wsInBytes+=bytes(e.data);if(typeof e.data!=='string'){const b=new Uint8Array(e.data);if(b.length===1&&b[0]===254){lastReply=now();stats.rttMs=lastReply-lastPing;return;}if(own)applyPose(codec.decode(b),'wss');return;}
   if(e.data.length>32768)return;const m=JSON.parse(e.data);
   if(m.type==='welcome'&&!own&&idOK(m.id)&&Number.isInteger(m.slot)&&m.slot>=0&&m.slot<8&&m.capacity===8&&Object.keys(PROFILE).every(k=>PROFILE[k]===m.profile?.[k])){own=m.id;slot=m.slot;lastReply=now();onState('online');timer=setInterval(pump,100);}
   else if(m.type==='snapshot'&&own&&Array.isArray(m.players)&&m.players.length<=8){const next=new Map(),slots=new Set();for(const p of m.players){if(!idOK(p.id)||typeof p.name!=='string'||p.name.length>40||!Number.isInteger(p.slot)||p.slot<0||p.slot>7||slots.has(p.slot)||next.has(p.id))throw Error('Roster');slots.add(p.slot);const prior=players.get(p.id);if(p.pose)codec.encode(p.slot,p.seq,p.pose);next.set(p.id,{...p,...(prior&&(p.seq===null||!newer(p.seq,prior.seq))?{pose:prior.pose,seq:prior.seq,source:prior.source}:{} )});}if(!next.has(own))throw Error('Sessão ausente');players=next;for(const id of [...links.keys()])if(!next.has(id))closeLink(id);for(const id of [...retry.keys()])if(!next.has(id))retry.delete(id);notify();reconcileLinks(now());}
   else if(m.type==='signal'&&own)receiveSignal(m);
   else if(m.type==='chat'&&players.has(m.from)&&typeof m.text==='string'&&m.text.length<=500)onChat(players.get(m.from).name,m.text);
  }catch{}};
  socket.onerror=()=>{if(ws===socket)onState('error');};socket.onclose=()=>{if(ws===socket)disconnect();};
 }
 function sendPose(p){if(!online())return false;const b=codec.encode(slot,0,p),key=Array.from(b).join(',');lastPose=codec.decode(b).pose;if(key!==lastKey){lastKey=key;lastChange=now();dirty=true;}pump();return true;}
 async function diagnostics(){const paths=[];for(const l of links.values()){let path={state:l.pc.connectionState,direct:usable(l)};try{const s=await l.pc.getStats();for(const r of s.values())if(r.type==='transport'&&r.selectedCandidatePairId){const pair=s.get(r.selectedCandidatePairId),local=s.get(pair?.localCandidateId),remote=s.get(pair?.remoteCandidateId);const family=c=>c?.address?.includes(':')?'IPv6':/^\d+\.\d+\.\d+\.\d+$/.test(c?.address||'')?'IPv4':'unknown';path={...path,protocol:local?.protocol??null,localType:local?.candidateType??null,remoteType:remote?.candidateType??null,localFamily:family(local),remoteFamily:family(remote),rttMs:pair?.currentRoundTripTime==null?null:1000*pair.currentRoundTripTime};}}catch{}paths.push(path);}return {...stats,paths};}
 const summary=()=>({direct:[...links.values()].filter(usable).length,peers:Math.max(0,players.size-1),wsOutBytes:stats.wsOutBytes,p2pOutBytes:stats.p2pOutBytes,rttMs:stats.rttMs});
 return {connect,disconnect,sendPose,summary,sendChat:t=>typeof t==='string'&&t.trim()&&t.length<=500&&control({type:'chat',text:t}),isOnline:online,diagnostics,pump};
}
