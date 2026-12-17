import {validatePresence,isPeerId} from '../../../packages/game-runtime/src/PeerPresence.mjs';
export const WORLD='3704a27e2971b2468595917a1587aca4a8d83ec5b1aae47960db9c348dcb3484';
export const ENDPOINT='wss://rdcloud.musicor.workers.dev/ws/vale-r4';
const VERSION='rdcloud-presence/1';
export function valePose(s) {
  if(s?.state!=='running'||s.characterId!=='personagem'||s.controlMode!=='character'||s.domain183) throw Error('Inicie o Vale Rochoso no modo personagem');
  const phase=s.spatialAuditJ13c?.scaleTransition?.phase;
  if(phase&&!['inativo','transferido','cancelado'].includes(phase))throw Error('Transição de escala fora do teste');
  const b=s.body?.bounds, p=s.position, yaw=s.visualYaw??s.yaw;
  return validatePresence({position:[p?.[0],b?.min?.[1],p?.[2]],height:b?.max?.[1]-b?.min?.[1],yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),animation:['idle','walk','run','jump','fall','land'].includes(s.animationState)?s.animationState:'idle'});
}
export function createValeTransport({WebSocketClass=globalThis.WebSocket,onState=()=>{},onPlayers=()=>{},onChat=()=>{}}={}) {
  let ws=null,own=null,seq=0,players=new Map();
  const notify=()=>onPlayers([...players.values()].filter(p=>p.id!==own),players.size);
  function disconnect(){const old=ws;ws=null;own=null;players.clear();if(old){try{old.close()}catch{}}notify();onState('offline');}
  function send(type,payload){if(ws?.readyState!==1||!own||ws.bufferedAmount>16384)return false;try{ws.send(JSON.stringify({v:VERSION,world:WORLD,seq:++seq,type,payload}));return true;}catch{disconnect();return false;}}
  function connect(name){
    name=String(name).trim();if(!name||name.length>40||/[\u0000-\u001f\u007f]/.test(name))throw Error('Apelido inválido');
    disconnect();const u=new URL(ENDPOINT);u.searchParams.set('name',name);const socket=new WebSocketClass(u);ws=socket;seq=0;onState('connecting');
    socket.onmessage=e=>{if(ws!==socket||typeof e.data!=='string'||e.data.length>32768)return;try{
      const m=JSON.parse(e.data);if(m.v!==VERSION||m.world!==WORLD)return;
      if(m.type==='welcome'&&isPeerId(m.id)&&!own){own=m.id;onState('online');}
      else if(m.type==='snapshot'&&own&&Array.isArray(m.players)&&m.players.length<=8){const next=new Map();for(const p of m.players){if(!isPeerId(p.id)||typeof p.name!=='string'||p.name.length>40)throw Error('Snapshot inválido');next.set(p.id,{id:p.id,name:p.name,pose:p.pose?validatePresence(p.pose):null});}players=next;notify();}
      else if(m.type==='pose'&&m.from!==own&&players.has(m.from)){const p=players.get(m.from);players.set(m.from,{...p,pose:validatePresence(m.payload)});notify();}
      else if(m.type==='chat'&&players.has(m.from)&&typeof m.payload==='string'&&m.payload.length<=500)onChat(players.get(m.from).name,m.payload);
      else if(m.type==='error')onState('rejected');
    }catch{/* Ignore malformed messages, never mutate the document. */}};
    socket.onerror=()=>{if(ws===socket)onState('error');};
    socket.onclose=()=>{if(ws===socket)disconnect();};
  }
  return {connect,disconnect,sendPose:p=>send('pose',validatePresence(p)),sendChat:t=>typeof t==='string'&&t.trim().length>0&&t.length<=500&&send('chat',t),isOnline:()=>!!own&&ws?.readyState===1};
}
