import {createPeerProjection} from './peer-presence-p4b.mjs';
import {createValeTransport,valePose} from './rdcloud-transport-r4.mjs';
// The existing SpatialSeed runtime supplies the scene, physics and player. This panel only manages presence.
export function mountRdcloudVale({gameRuntime,renderer,sandbox,readDemo}) {
  const host=document.createElement('aside');host.id='rdcloud-vale-r4';host.style.cssText='position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px);z-index:2147483646;font:13px system-ui;color:#edf3f2;pointer-events:none';
  host.style.setProperty('display','block','important');
  host.style.setProperty('visibility','visible','important');
  host.style.setProperty('opacity','1','important');
  host.style.cssText+=';inset:auto;top:max(8px,env(safe-area-inset-top));left:50%;margin:0;padding:0;border:0;background:transparent;overflow:visible';
  host.style.setProperty('display','block','important');
  const box=document.createElement('div');box.style.cssText='pointer-events:auto;background:#122626ed;border:1px solid #74988d;border-radius:14px;padding:8px 12px;box-shadow:0 5px 16px #0005;max-width:min(360px,calc(100vw - 50px));box-sizing:border-box';host.append(box);
  box.innerHTML='<button type="button" data-toggle style="font:inherit;color:#eaf6ef;background:none;border:0;padding:5px;cursor:pointer">RDcloud R4.4 · <span data-status>Iniciando</span> ▾</button><div data-body><div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"><input data-name aria-label="Apelido" placeholder="Apelido" maxlength="40" style="width:120px;min-width:0"><button data-join type="button" disabled>Entrar</button><button data-leave type="button" disabled>Sair</button></div><div data-players style="overflow-wrap:anywhere;color:#bce5d6"></div><div data-log role="log" style="max-height:65px;overflow:auto;overflow-wrap:anywhere;margin:4px 0"></div><form data-chat style="display:flex;gap:5px"><input aria-label="Mensagem" placeholder="Mensagem" maxlength="500" style="min-width:0;width:100%"><button disabled>Enviar</button></form><small data-detail>Vale Rochoso · sessão experimental</small></div>';
  const q=s=>box.querySelector(s), status=q('[data-status]'), body=q('[data-body]'), name=q('[data-name]'), join=q('[data-join]'), leave=q('[data-leave]'), chat=q('[data-chat]'), log=q('[data-log]'), roster=q('[data-players]'),detail=q('[data-detail]');
  for(const e of ['keydown','keyup','pointerdown','pointerup','click','wheel'])box.addEventListener(e,ev=>ev.stopPropagation());
  q('[data-toggle]').onclick=()=>{body.hidden=!body.hidden;};
  const projections=new Map(), colors=[0x32aaff,0xe9ac5d,0x65c9a6,0xc59be8];
  const clear=()=>{for(const p of projections.values())p.clear();projections.clear();};
  let activeWorld=false,wasRunning=false,lastProbe=0,canJoin=false,waiting='Inicie o Vale Rochoso';
  let connectTimer=null, placedInGame=null, disposed=false;
  const clearConnectTimer=()=>{if(connectTimer!==null)clearTimeout(connectTimer);connectTimer=null;};
  const setText=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  function placeLobby(running){
    const hud=document.getElementById('game-hud');
    const full=document.fullscreenElement;
    const target=running&&hud&&(!full||full.contains(hud))?hud:(full&&full!==document.documentElement&&full.tagName!=='CANVAS'?full:document.body);
    if(host.parentElement!==target)target.append(host);
    placedInGame=running;
    // The game HUD is the native presentation layer. A manual popover also survives stacking contexts.
    if(running&&typeof host.showPopover==='function'){
      try{host.setAttribute('popover','manual');if(!host.matches(':popover-open'))host.showPopover();}catch{}
    }else if(host.hasAttribute('popover')){
      try{if(host.matches(':popover-open'))host.hidePopover();}catch{}host.removeAttribute('popover');
    }
  }
  const onFullscreen=()=>placeLobby(gameRuntime.status().state==='running');
  const validWorld=()=>{try{return activeWorld&&!!sandbox.getObject('r11-plaza');}catch{return false;}};
  let last='', lastSent=0, state='offline', count=0, localError='';
  function show(){const disabled=!canJoin||state==='connecting'||state==='online';if(join.disabled!==disabled)join.disabled=disabled;setText(status,localError||({offline:canJoin?'Offline · Entrar':waiting,connecting:'Conectando…',online:`${count||1} online`,error:'Falha na conexão',rejected:'Mensagem rejeitada'}[state]??state));setText(detail,`Vale Rochoso · ${wasRunning?'jogo':'editor'} · ${canJoin?'pronto para conectar':waiting}`);}
  const transport=createValeTransport({onState:s=>{const previous=state;state=s;if(s!=='connecting')clearConnectTimer();if(s==='error'||(s==='offline'&&previous==='connecting')){localError='Conexão WebSocket falhou';body.hidden=false;}if(s==='rejected'){localError='Servidor rejeitou uma mensagem';body.hidden=false;}leave.disabled=s==='offline';chat.querySelector('button').disabled=s!=='online';if(s==='offline'){clear();last='';lastSent=0;count=0;}show();},onPlayers:(peers,n)=>{
    count=n;show();roster.textContent=peers.length?'Na sala: '+peers.map(p=>p.name).join(' · '):'Nenhum outro jogador';
    const wanted=new Set(peers.filter(p=>p.pose).map(p=>p.id));for(const [id,p] of projections)if(!wanted.has(id)){p.clear();projections.delete(id);}
    if(!validWorld()||gameRuntime.status().state!=='running'){clear();return;}
    for(const p of peers){if(!p.pose)continue;try{let view=projections.get(p.id);if(!view){view=createPeerProjection({renderer,gameRuntime,sandbox,anchorId:'r11-plaza',layerId:'rdcloud-r4-'+p.id,color:colors[parseInt(p.id.slice(0,2),16)%colors.length]});projections.set(p.id,view);}view.update(p.pose);}catch(e){projections.get(p.id)?.clear();projections.delete(p.id);localError='Avatar remoto indisponível';show();}}
  },onChat:(who,text)=>{const line=document.createElement('div');line.textContent=who+': '+text;log.append(line);while(log.children.length>30)log.firstChild.remove();log.scrollTop=log.scrollHeight;}});
  join.onclick=()=>{try{localError='';if(!canJoin||!validWorld())throw Error(waiting);valePose(gameRuntime.status());transport.connect(name.value);body.hidden=true;if(state==='connecting'){connectTimer=setTimeout(()=>{if(state!=='connecting')return;transport.disconnect();localError='Servidor não respondeu em 12 s';body.hidden=false;show();},12000);}}catch(e){localError=e.message;show();}};
  leave.onclick=()=>{clearConnectTimer();transport.disconnect();localError='';body.hidden=false;show();};chat.onsubmit=e=>{e.preventDefault();const input=chat.querySelector('input');if(transport.sendChat(input.value.trim()))input.value='';};
  document.body.append(host);
  document.addEventListener('fullscreenchange',onFullscreen);
  const unsub=gameRuntime.subscribe(s=>{
    const running=s.state==='running',now=Date.now();
    // Reparent once per transition, after the native HUD has become visible.
    if(placedInGame!==running){placeLobby(running);requestAnimationFrame(()=>{if(!disposed&&gameRuntime.status().state===(running?'running':s.state))placeLobby(running);});}
    if(running===wasRunning && now-lastProbe<500)return;
    lastProbe=now;
    if(!running){activeWorld=false;waiting='Inicie o Vale Rochoso';}
    else if(!wasRunning||!activeWorld){
      try{const d=readDemo();activeWorld=d?.player==='personagem'&&d.floor==='r11-plaza';}
      catch{activeWorld=false;}
    }
    wasRunning=running;
    const ready=running&&validWorld()&&s.characterId==='personagem'&&s.controlMode==='character';
    if(running&&!ready)waiting=!activeWorld?'Receita do Vale não reconhecida':!validWorld()?'Cenário ainda indisponível':'Use o modo personagem';
    if(ready&&!canJoin)body.hidden=false;
    canJoin=ready;
    if(!canJoin&&state!=='offline'){transport.disconnect();localError='';}
    show();
  });
  document.getElementById('rdcloud-r43-bootstrap')?.remove();
  // At most 4 poses/s, idle sends only a sparse heartbeat. No local physics changes.
  const timer=setInterval(()=>{if(!transport.isOnline())return;try{if(!validWorld())throw Error('Mundo alterado');const p=valePose(gameRuntime.status()), key=JSON.stringify(p), now=Date.now();if(key!==last||now-lastSent>=15000){if(transport.sendPose(p)){last=key;lastSent=now;}}}catch(e){transport.disconnect();localError=e.message;show();}},250);
  const close=()=>transport.disconnect();globalThis.addEventListener('pagehide',close);
  return {dispose(){disposed=true;clearConnectTimer();document.removeEventListener('fullscreenchange',onFullscreen);clearInterval(timer);unsub();globalThis.removeEventListener('pagehide',close);transport.disconnect();clear();host.remove();}};
}
