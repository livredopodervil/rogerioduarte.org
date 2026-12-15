// Coalesce gesture, native start event and later unlock attempts into one native playback.
export function createDemoMusicR12({audio,clip}){
 let pending=null,playing=false,enabled=true,epoch=0;
 function play(){if(!enabled)return Promise.resolve(false);if(playing&&audio.status?.().musicPlaying!==false)return Promise.resolve(true);if(pending)return pending;const own=epoch;let result;
   try{result=audio.playMusic(clip);}catch(error){return Promise.reject(error);}
   const p=Promise.resolve(result).then(ok=>{if(own===epoch){playing=ok!==false;return playing;}return false;},error=>{if(own===epoch){playing=false;audio.stopMusic();}throw error;}).finally(()=>{if(pending===p)pending=null;});pending=p;return p;
 }
 function stop(){epoch++;pending=null;playing=false;audio.stopMusic();}
 return Object.freeze({play,stop,setEnabled(value){enabled=Boolean(value);if(!enabled){stop();return Promise.resolve(false);}return play();},reset(){stop();enabled=true;},status(){return {enabled,playing:playing&&audio.status?.().musicPlaying!==false,pending:Boolean(pending)};}});
}
