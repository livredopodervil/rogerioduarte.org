import {createPeerProjection} from './peer-presence-p4b.mjs';
import {createValeTransport,valePose} from './rdcloud-transport-r4.mjs';
import {createCompactTransport} from './compact-transport.mjs?rdrev=48';
// R4.6: a native HUD command and a lobby independent of character physics.
export function mountRdcloudVale({gameRuntime,renderer,sandbox,readDemo}) {
  const doc=document;
  const compact=new URL(location.href).searchParams.get("net")==="r48";
  const revision=compact?"R4.8":"R4.6";
  const hud=doc.getElementById('game-hud');
  const fullscreen=doc.getElementById('game-r12-fullscreen');
  if(!hud||!fullscreen||!hud.contains(fullscreen))throw Error('Controle nativo de tela cheia do jogo indisponível');
  const native=doc.createElement('button');native.id='rdcloud-game-button';native.type='button';native.className=fullscreen.className;native.textContent='RD · Offline';native.title='Abrir sala multiplayer RDcloud '+revision;
  native.style.cssText='display:inline-flex!important;visibility:visible!important;pointer-events:auto!important;align-items:center;white-space:nowrap';
  fullscreen.insertAdjacentElement('afterend',native);
  const editor=doc.createElement('button');editor.id='rdcloud-editor-button';editor.type='button';editor.textContent='RDcloud '+revision+' · Offline';editor.style.cssText='position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2147483646;pointer-events:auto;background:#122626;color:#edf3f2;border:1px solid #74988d;border-radius:12px;padding:9px 12px;font:13px system-ui';
  const panel=doc.createElement('div');panel.setAttribute('role','region');panel.setAttribute('aria-label','Sala RDcloud');panel.setAttribute('popover','manual');panel.id='rdcloud-vale-r4';panel.style.cssText='position:fixed;inset:0;margin:auto;width:min(340px,calc(100vw - 36px));max-height:75dvh;overflow:auto;box-sizing:border-box;background:#122626;color:#edf3f2;border:1px solid #74988d;border-radius:16px;padding:16px;z-index:2147483647;font:14px system-ui;pointer-events:auto;visibility:visible!important;opacity:1!important;display:none!important;pointer-events:auto!important';
  panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><strong>RDcloud '+revision+' · Vale</strong><button type="button" data-close aria-label="Fechar sala">Fechar</button></div><p data-status role="status">Offline</p><form data-login style="display:flex;gap:6px;flex-wrap:wrap"><input data-name aria-label="Apelido" placeholder="Apelido" maxlength="40" required style="width:130px;min-width:0"><button data-join type="submit">Entrar</button><button data-leave type="button" disabled>Sair</button></form><p data-detail></p><div data-players></div><div data-log role="log" style="max-height:90px;overflow:auto;overflow-wrap:anywhere;margin:6px 0"></div><form data-chat style="display:flex;gap:5px"><input aria-label="Mensagem" placeholder="Mensagem" maxlength="500" style="min-width:0;width:100%"><button disabled>Enviar</button></form><p><button data-report type="button">Salvar diagnóstico</button></p>';
  const q=s=>panel.querySelector(s), status=q('[data-status]'), name=q('[data-name]'), join=q('[data-join]'), leave=q('[data-leave]'), chat=q('[data-chat]'), log=q('[data-log]'), roster=q('[data-players]'),detail=q('[data-detail]');
  for(const event of ['keydown','keyup','pointerdown','pointerup','click','wheel'])panel.addEventListener(event,e=>e.stopPropagation());
  doc.body.append(editor,panel);
  let panelOpen=false;
  function closePanel(){
    panelOpen=false;
    try{if(panel.matches(':popover-open'))panel.hidePopover();}catch{}
    panel.style.setProperty('display','none','important');
    native.setAttribute('aria-expanded','false');editor.setAttribute('aria-expanded','false');
  }
  function openPanel(){
    if(panelOpen){closePanel();return;}
    // Non-modal top layer: never makes the game inert, even if its CSS hides the lobby.
    const host=doc.fullscreenElement;
    (host&&host!==doc.documentElement?host:doc.body).append(panel);
    panel.style.setProperty('display','block','important');
    try{if(typeof panel.showPopover==='function')panel.showPopover();else panel.removeAttribute('popover');}catch{panel.removeAttribute('popover');}
    panelOpen=true;
    native.setAttribute('aria-expanded','true');editor.setAttribute('aria-expanded','true');
    const r=panel.getBoundingClientRect();
    if(!r.width||!r.height||getComputedStyle(panel).visibility==='hidden'){
      closePanel();native.title='RDcloud: painel ocultado pelo layout; tente no editor';
      native.textContent='RD · painel oculto';
    }
  }
  for(const button of [native,editor]){button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded','false');button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openPanel();});}
  q('[data-close]').onclick=closePanel;
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closePanel();}});
  const onFullscreenChange=()=>closePanel();doc.addEventListener('fullscreenchange',onFullscreenChange);
  let state='offline',lastError='',sceneError='',projectionError='',count=0,peers=[],running=false,sceneReady=false,wasReady=false,connectTimer=null,last='',lastSent=0,lastPose=null,lastWorldCheck=0,disposed=false;
  let lastSceneState=null;
  const projections=new Map(),colors=[0x32aaff,0xe9ac5d,0x65c9a6,0xc59be8];
  const set=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  const clear=()=>{for(const p of projections.values()){try{p.view.clear();}catch{}}projections.clear();};
  function clearConnectTimer(){if(connectTimer!==null)clearTimeout(connectTimer);connectTimer=null;}
  function show(){
    const label=state==='online'?`${count||1} online`:state==='connecting'?'Conectando…':'Offline';
    set(native,'RD · '+label);set(editor,'RDcloud '+revision+' · '+label);set(status,label+(lastError?' · '+lastError:''));
    join.disabled=state==='connecting'||state==='online';name.disabled=join.disabled;leave.disabled=state==='offline';chat.querySelector('button').disabled=state!=='online';
    set(detail,(running?(sceneReady?'Jogo · posições habilitadas':'Jogo · posições suspensas: '+sceneError):'Sala de espera · inicie o Vale para enviar posições')+(projectionError?' · '+projectionError:''));
    set(roster,(peers.length?'Na sala: '+peers.map(p=>p.name).join(' · '):'Nenhum outro jogador')+(compact&&state==='online'?' | P2P: '+transport.summary().direct+'/'+transport.summary().peers+' · WSS: '+transport.summary().wsOutBytes+' B':' '));
  }
  function project(){
    if(!sceneReady){clear();return;}
    const wanted=new Set(peers.filter(p=>p.pose).map(p=>p.id));
    for(const [id,p] of projections)if(!wanted.has(id)){p.view.clear();projections.delete(id);}
    for(const peer of peers){if(!peer.pose)continue;try{let p=projections.get(peer.id);if(!p){p={view:createPeerProjection({renderer,gameRuntime,sandbox,anchorId:'r11-plaza',layerId:'rdcloud-r4-'+peer.id,color:colors[parseInt(peer.id.slice(0,2),16)%colors.length]}),key:''};projections.set(peer.id,p);}const key=JSON.stringify(peer.pose);if(key!==p.key){p.view.update(peer.pose);p.key=key;}projectionError='';}catch(e){try{projections.get(peer.id)?.view.clear();}catch{}projections.delete(peer.id);projectionError='Avatar: '+String(e.message??e).slice(0,100);}}
  }
  const transport=(compact?createCompactTransport:createValeTransport)({onState:s=>{
    const previous=state;
    if(s==='rejected'){lastError='Servidor rejeitou mensagem';show();return;}
    state=s;if(s!=='connecting')clearConnectTimer();
    if(s==='error'||(s==='offline'&&previous==='connecting'))lastError='Falha WebSocket';
    if(s==='online')lastError='';
    if(s==='offline'){clear();last='';lastSent=0;count=0;peers=[];}
    show();
  },onPlayers:(p,n)=>{peers=p;count=n;project();show();},onChat:(who,text)=>{const line=doc.createElement('div');line.textContent=who+': '+text;log.append(line);while(log.children.length>30)log.firstChild.remove();log.scrollTop=log.scrollHeight;}});
  q('[data-login]').onsubmit=e=>{e.preventDefault();try{lastError='';transport.connect(name.value);if(state==='connecting')connectTimer=setTimeout(()=>{if(state!=='connecting')return;transport.disconnect();lastError='Servidor não respondeu em 12 s';show();},12000);}catch(error){lastError=String(error.message??error);show();}};
  leave.onclick=()=>{clearConnectTimer();transport.disconnect();lastError='';show();};
  chat.onsubmit=e=>{e.preventDefault();const input=chat.querySelector('input');if(transport.sendChat(input.value.trim()))input.value='';};
  // Probe independently of renderer frame notifications; only a verified Vale may send poses.
  function refresh(){
    if(disposed)return;
    try{
      const s=gameRuntime.status(), now=Date.now(), previous=running;running=s.state==='running';
      editor.hidden=running; if(running)editor.style.setProperty('display','none','important');else editor.style.removeProperty('display');
      if(previous&&!running&&wasReady){transport.disconnect();lastError='Jogo encerrado; entre novamente';wasReady=false;}
      if(previous!==running||now-lastWorldCheck>=1000){
        lastWorldCheck=now;
        if(running){const d=readDemo();lastSceneState={recipe:d?.version??null,player:d?.player??null,floor:d?.floor??null,anchor:!!sandbox.getObject('r11-plaza')};}
        else lastSceneState=null;
      }
      sceneReady=false;lastPose=null;
      if(running){
        if(lastSceneState?.player!=='personagem'||lastSceneState?.floor!=='r11-plaza'||!lastSceneState.anchor)sceneError='Receita ou âncora do Vale indisponível';
        else {try{lastPose=valePose(s);sceneReady=true;sceneError='';wasReady=true;}catch(e){sceneError=String(e.message??e);}}
      }else sceneError='';
      if(!sceneReady)clear();
      if(transport.isOnline()&&sceneReady){const key=JSON.stringify(lastPose);if(compact||key!==last||now-lastSent>=15000){if(transport.sendPose(lastPose)){last=key;lastSent=now;}}project();}
      show();
    }catch(e){sceneReady=false;sceneError=String(e.message??e);clear();show();}
  }
  // Diagnostics contain no names, chat, credentials or other users' IDs.
  q('[data-report]').onclick=async()=>{const s=gameRuntime.status(), visible=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {display:c.display,visibility:c.visibility,width:r.width,height:r.height};};const report={revision:compact?'r48':'r46',network:compact?await transport.diagnostics():null,route:location.pathname,origin:location.origin,game:{state:s.state,characterId:s.characterId,controlMode:s.controlMode,position:s.position,bounds:s.body?.bounds,domain:Boolean(s.domain183)},scene:lastSceneState,sceneReady,sceneError,projectionError,connection:state,lastError,count,remotePoses:peers.filter(p=>p.pose).length,projected:projections.size,hud:visible(hud),native:visible(native),panel:visible(panel),panelOpen,fullscreen:doc.fullscreenElement?.id??doc.fullscreenElement?.tagName??null,serviceWorker:Boolean(navigator.serviceWorker?.controller)};const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=doc.createElement('a');a.href=url;a.download='rdcloud-'+(compact?'r48':'r46')+'-diagnostico.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  const timer=setInterval(refresh,compact?100:250);refresh();
  doc.getElementById('rdcloud-r43-bootstrap')?.remove();
  const close=()=>transport.disconnect();globalThis.addEventListener('pagehide',close);
  return {dispose(){disposed=true;clearConnectTimer();clearInterval(timer);globalThis.removeEventListener('pagehide',close);doc.removeEventListener('fullscreenchange',onFullscreenChange);transport.disconnect();clear();closePanel();native.remove();editor.remove();panel.remove();}};
}
