// R12: UI-only launcher. All document/session mutations use the existing public runtime.
export function createGameLaunchR12({documentRoot:doc,host,route,openProject,startGame,stopGame,prepareAssets,phaseChanged,prepareAudio,prepareMusic,stopMusic,reportError=()=>{},isRunning=()=>false,fetcher=host.fetch.bind(host)}){
  const demo=route.searchParams.get('demo')==='vale';
  const $=id=>doc.getElementById(id),panel=$('ss-r12-launch'),title=$('ss-r12-title'),stage=$('ss-r12-stage'),progress=$('ss-r12-progress'),play=$('ss-r12-play'),retry=$('ss-r12-retry'),editor=$('ss-r12-editor'),cancel=$('ss-r12-cancel');
  let phase='idle',ownsFullscreen=false,disposed=false,loadPromise=null,startPromise=null,stopPromise=null,observer=null,abort=null,warmTimer=null;
  const root=doc.documentElement;
  function present(next,message,{indeterminate=false,value=0}={}){
    phase=next; phaseChanged?.(next); panel.hidden=next==='idle'||next==='running';
    title.textContent=demo?'Vale Rochoso · SpatialSeed':'SpatialSeed';stage.textContent=message;
    progress.hidden=!['loading','starting','stopping'].includes(next); if(indeterminate)progress.removeAttribute('value');else progress.value=value;
    play.hidden=next!=='ready';retry.hidden=next!=='error';editor.hidden=!demo;cancel.hidden=demo||next!=='error';
    panel.setAttribute('aria-busy',String(['loading','starting','stopping'].includes(next)));
  }
  // Allow a real rendering opportunity and yield to a new task before expensive work.
  const afterPaint=()=>new Promise(resolve=>host.requestAnimationFrame(()=>host.requestAnimationFrame(()=>globalThis.setTimeout(resolve,0))));
  const leaveFullscreen=()=>{if(ownsFullscreen&&doc.fullscreenElement===root){try{Promise.resolve(doc.exitFullscreen?.()).catch(()=>{});}catch{}}ownsFullscreen=false;};
  function requestFullscreen(){if(doc.fullscreenElement||typeof root.requestFullscreen!=='function')return;try{const p=root.requestFullscreen({navigationUI:'hide'});Promise.resolve(p).then(()=>{if(doc.fullscreenElement===root){ownsFullscreen=true;if(disposed||!['starting','running'].includes(phase))leaveFullscreen();}}).catch(()=>{});}catch{}}
  function load(){if(!demo||disposed)return Promise.resolve(false);if(loadPromise)return loadPromise;
    present('loading','Carregando o cenário…',{indeterminate:true});abort=new AbortController();
    loadPromise=(async()=>{try{const response=await fetcher(new URL('../assets/demo/vale-rochoso.ssbin',import.meta.url),{signal:abort.signal});if(!response.ok)throw Error('Cenário: HTTP '+response.status);const blob=await response.blob();if(disposed)return false;present('loading','Decodificando e construindo o cenário…',{indeterminate:true});await afterPaint();if(disposed)return false;if(prepareAssets){present('loading','Carregando materiais pré-compilados…',{indeterminate:true});await afterPaint();await prepareAssets(abort.signal);if(disposed)return false;present('loading','Construindo a geometria e a vegetação…',{indeterminate:true});await afterPaint();if(disposed)return false;}await openProject(new File([blob],'vale-rochoso.ssbin',{type:'application/octet-stream'}));if(disposed)return false;if(prepareAssets){await afterPaint();if(disposed)return false;}present('ready','Explore o vale, suba os degraus e enfrente o patrulheiro. Toque em Jogar para iniciar em tela cheia.');if(prepareAudio){globalThis.clearTimeout(warmTimer);warmTimer=globalThis.setTimeout(()=>{warmTimer=null;if(disposed)return;try{Promise.resolve(prepareAudio()).catch(e=>host.console?.warn?.('Preparação de efeitos R12c',e));}catch(e){host.console?.warn?.('Preparação de efeitos R12c',e);}},0);}return true;}catch(e){if(!disposed){present('error','Falha ao carregar o cenário: '+String(e?.message??e));reportError(e);}return false;}finally{loadPromise=null;abort=null;}})();return loadPromise;
  }
  function start(args={}){if(disposed||startPromise||stopPromise||isRunning())return startPromise??Promise.resolve(false);if(demo&&phase!=='ready')return Promise.resolve(false);
    present('starting','Iniciando o jogo em tela cheia…',{indeterminate:true});
    // These calls must be made in the initiating user gesture, before any await.
    try{Promise.resolve(prepareMusic?.()).catch(()=>{});}catch{} requestFullscreen();
    startPromise=(async()=>{try{
      // Let the overlay paint before the expensive synchronous scene projection.
      await afterPaint();
      if(disposed)return false;present('starting','Preparando o personagem, as colisões e o adversário…',{indeterminate:true});await afterPaint();if(disposed)return false;const result=await startGame(demo?{characterId:'personagem'}:args);if(result?.state!=='running'&&!isRunning())throw Error('O modo jogo não foi iniciado.');if(disposed){await stopGame?.();return false;}present('running','');return result;
    }catch(e){try{if(isRunning())await stopGame?.();}catch{}try{stopMusic?.();}catch{}leaveFullscreen();if(!disposed){present('error','Falha ao iniciar: '+String(e?.message??e));reportError(e);}return false;}finally{startPromise=null;}})();return startPromise;
  }
  function stop(reason='user'){if(stopPromise)return stopPromise;present('stopping','Encerrando a sessão…',{indeterminate:true});stopPromise=(async()=>{try{const result=await stopGame?.(reason);leaveFullscreen();if(!disposed)present(demo?'ready':'idle',demo?'Jogo encerrado. Jogue novamente quando desejar.':'');return result;}catch(e){leaveFullscreen();if(!disposed){present('error','Falha ao encerrar: '+String(e?.message??e));reportError(e);}return false;}finally{stopPromise=null;}})();return stopPromise;}
  function gameState(snapshot){if(snapshot?.state==='running')return;if(phase==='running'){leaveFullscreen();present(demo?'ready':'idle',demo?'Jogo encerrado. Jogue novamente quando desejar.':'');}}
  function onPlay(){void start();}function onRetry(){if(demo){void load();}else{present('idle','');}}function onCancel(){present('idle','');}
  play.addEventListener('click',onPlay);retry.addEventListener('click',onRetry);cancel.addEventListener('click',onCancel);
  if(demo){present('loading','Aguardando a inicialização do motor…',{indeterminate:true});const bootReady=()=>{if(root.dataset.ssR05Boot==='ready'){observer?.disconnect();observer=null;void load();}};observer=new MutationObserver(bootReady);observer.observe(root,{attributes:true,attributeFilter:['data-ss-r05-boot']});bootReady();}
  function updateProgressR14(snapshot){if(phase!=="starting"||disposed||typeof snapshot?.message!=="string")return false;present("starting",snapshot.message,{indeterminate:true});return true;}
  return Object.freeze({start,stop,gameState,progress:updateProgressR14,dispose(){disposed=true;phaseChanged?.('idle');globalThis.clearTimeout(warmTimer);abort?.abort();observer?.disconnect();play.removeEventListener('click',onPlay);retry.removeEventListener('click',onRetry);cancel.removeEventListener('click',onCancel);leaveFullscreen();panel.hidden=true;}});
}
