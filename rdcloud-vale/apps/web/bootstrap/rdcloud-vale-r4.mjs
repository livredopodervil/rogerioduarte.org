import {createPeerProjection} from './peer-presence-p4b.mjs';
import {createValeTransport,valePose} from './rdcloud-transport-r4.mjs';
// The existing SpatialSeed runtime supplies the scene, physics and player. This panel only manages presence.
export function mountRdcloudVale({gameRuntime,renderer,sandbox,readDemo}) {
  const host=document.createElement('aside');host.id='rdcloud-vale-r4';host.style.cssText='position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px);z-index:2147483646;font:13px system-ui;color:#edf3f2;pointer-events:none';
  host.style.setProperty('display','block','important');
  const box=document.createElement('div');box.style.cssText='pointer-events:auto;background:#122626ed;border:1px solid #74988d;border-radius:14px;padding:8px 12px;box-shadow:0 5px 16px #0005;max-width:min(360px,calc(100vw - 50px));box-sizing:border-box';host.append(box);
  box.innerHTML='<button type="button" data-toggle style="font:inherit;color:#eaf6ef;background:none;border:0;padding:5px;cursor:pointer">RDcloud R4.3 · <span data-status>Iniciando</span> ▾</button><div data-body><div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><input data-name aria-label="Apelido" placeholder="Apelido" maxlength="40" style="width:120px;min-width:0"><button data-join type="button" disabled>Entrar</button><button data-leave type="button" disabled>Sair</button></div><div data-players style="overflow-wrap:anywhere;color:#bce5d6"></div><div data-log role="log" style="max-height:65px;overflow:auto;overflow-wrap:anywhere;margin:4px 0"></div><form data-chat style="display:flex;gap:5px"><input aria-label="Mensagem" placeholder="Mensagem" maxlength="500" style="min-width:0;width:100%"><button disabled>Enviar</button></form><small>Vale Rochoso · sessão experimental</small></div>';
  const q=s=>box.querySelector(s), status=q('[data-status]'), body=q('[data-body]'), name=q('[data-name]'), join=q('[data-join]'), leave=q('[data-leave]'), chat=q('[data-chat]'), log=q('[data-log]'), roster=q('[data-players]');
  for(const e of ['keydown','keyup','pointerdown','pointerup','click','wheel'])box.addEventListener(e,ev=>ev.stopPropagation());
  q('[data-toggle]').onclick=()=>{body.hidden=!body.hidden;};
  const projections=new Map(), colors=[0x32aaff,0xe9ac5d,0x65c9a6,0xc59be8];
  const clear=()=>{for(const p of projections.values())p.clear();projections.clear();};
  let activeWorld=false,wasRunning=false,lastProbe=0,canJoin=false,waiting='Inicie o Vale Rochoso';
  const validWorld=()=>activeWorld&&!!sandbox.getObject('r11-plaza');
  let last='', lastSent=0, state='offline', count=0, localError='';
  function show(){join.disabled=!canJoin||state==='connecting'||state==='online';status.textContent=localError||({offline:canJoin?'Offline · Entrar':waiting,connecting:'Conectando…',online:`${count||1} online`,error:'Falha na conexão',rejected:'Mensagem rejeitada'}[state]??state);}
  const transport=createValeTransport({onState:s=>{state=s;join.disabled=s==='connecting'||s==='online';leave.disabled=s==='offline';chat.querySelector('button').disabled=s!=='online';if(s==='offline'){clear();last='';lastSent=0;count=0;}show();},onPlayers:(peers,n)=>{
    count=n;show();roster.textContent=peers.length?'Na sala: '+peers.map(p=>p.name).join(' · '):'Nenhum outro jogador';
    const wanted=new Set(peers.filter(p=>p.pose).map(p=>p.id));for(const [id,p] of projections)if(!wanted.has(id)){p.clear();projections.delete(id);}
    if(!validWorld()||gameRuntime.status().state!=='running'){clear();return;}
    for(const p of peers){if(!p.pose)continue;try{let view=projections.get(p.id);if(!view){view=createPeerProjection({renderer,gameRuntime,sandbox,anchorId:'r11-plaza',layerId:'rdcloud-r4-'+p.id,color:colors[parseInt(p.id.slice(0,2),16)%colors.length]});projections.set(p.id,view);}view.update(p.pose);}catch(e){projections.get(p.id)?.clear();projections.delete(p.id);localError='Avatar remoto indisponível';show();}}
  },onChat:(who,text)=>{const line=document.createElement('div');line.textContent=who+': '+text;log.append(line);while(log.children.length>30)log.firstChild.remove();log.scrollTop=log.scrollHeight;}});
  join.onclick=()=>{try{localError='';if(!canJoin||!validWorld())throw Error(waiting);valePose(gameRuntime.status());transport.connect(name.value);body.hidden=true;}catch(e){localError=e.message;show();}};
  leave.onclick=()=>{localError='';transport.disconnect();};chat.onsubmit=e=>{e.preventDefault();const input=chat.querySelector('input');if(transport.sendChat(input.value.trim()))input.value='';};
  document.body.append(host);
  const unsub=gameRuntime.subscribe(s=>{
    const running=s.state==='running',now=Date.now();
    if(!running){activeWorld=false;lastProbe=0;waiting='Inicie o Vale Rochoso';}
    else if(!wasRunning||(!activeWorld&&now-lastProbe>=500)){
      lastProbe=now;
      try{const d=readDemo();activeWorld=d?.player==='personagem'&&d.floor==='r11-plaza';}
      catch{activeWorld=false;}
    }
    wasRunning=running;
    canJoin=running&&validWorld()&&s.characterId==='personagem'&&s.controlMode==='character';
    if(running&&!canJoin)waiting=!activeWorld?'Receita do Vale não reconhecida':!validWorld()?'Cenário ainda indisponível':'Use o modo personagem';
    if(!canJoin&&state!=='offline'){localError='';transport.disconnect();}
    show();
  });
  document.getElementById('rdcloud-r43-bootstrap')?.remove();
  // At most 4 poses/s, idle sends only a sparse heartbeat. No local physics changes.
  const timer=setInterval(()=>{if(!transport.isOnline())return;try{if(!validWorld())throw Error('Mundo alterado');const p=valePose(gameRuntime.status()), key=JSON.stringify(p), now=Date.now();if(key!==last||now-lastSent>=15000){if(transport.sendPose(p)){last=key;lastSent=now;}}}catch(e){transport.disconnect();localError=e.message;show();}},250);
  const close=()=>transport.disconnect();globalThis.addEventListener('pagehide',close);
  return {dispose(){clearInterval(timer);unsub();globalThis.removeEventListener('pagehide',close);transport.disconnect();clear();host.remove();}};
}
