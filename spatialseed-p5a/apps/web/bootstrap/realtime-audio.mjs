import {readSoundFont} from '../../../packages/acoustic-runtime/src/SoundFontBank.mjs';
import {createMidiTransport} from '../../../packages/acoustic-runtime/src/MidiTransport.mjs';
import {createAudioScheduler} from '../../../packages/acoustic-runtime/src/AudioScheduler.mjs';
import {createOutputRecorder} from '../../../packages/acoustic-runtime/src/OutputRecorder.mjs';
// I2: host-only low-latency voices. No simulation, worker, fetch or await on the playback path.
const defaultEffects={jump:'assets/audio/j27-jump.wav',land:'assets/audio/j27-land.wav',punch:'assets/audio/r9a-swing.wav',hit:'assets/audio/r9a-impact.wav',scale:'assets/audio/j27-scale.wav'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const instrumentNotes=Object.freeze([60,62,64,65,67,69,71,72]);
export const percussionKeys=Object.freeze(['kick','snare','hat']);
function synth(ctx,key){
 const rate=ctx.sampleRate, note=typeof key==='number', duration=note ? .65 : key==='kick'?.24:key==='snare'?.18:key==='hat'?.095:.045;
 const n=Math.ceil(rate*duration), buffer=ctx.createBuffer(1,n,rate), out=buffer.getChannelData(0);let random=0x6d2b79f5,low=0;
 for(let i=0;i<n;i++){
  const t=i/rate;random=(Math.imul(random,1664525)+1013904223)>>>0;const noise=random/2147483648-1;low+=.22*(noise-low);let v;
  if(note){const f=440*2**((key-69)/12),p=2*Math.PI*f*t;v=.55*Math.sin(p)*Math.exp(-5*t)+.23*Math.sin(p*2.003)*Math.exp(-9*t)+.12*Math.sin(p*3.01)*Math.exp(-14*t)+.05*noise*Math.exp(-100*t);}
  else if(key==='kick')v=.85*Math.sin(2*Math.PI*(50*t+65*(1-Math.exp(-35*t))/35))*Math.exp(-20*t);
  else if(key==='snare')v=(.65*(noise-low)+.3*Math.sin(2*Math.PI*175*t))*Math.exp(-28*t);
  else if(key==='hat')v=.75*(noise-low)*Math.exp(-55*t);
  else v=.5*Math.sin(2*Math.PI*840*t)*Math.exp(-110*t);
  out[i]=v*Math.min(1,t/.0015,(duration-t)/.008);
 }
 return buffer;
}
export function createRealtimeAudio({host=globalThis,makeContext=()=>new (host.AudioContext??host.webkitAudioContext)({latencyHint:'interactive'}),loadRecordings=()=>import('./recorded-defaults-i2.mjs').then(m=>m.recordedDefaultsJ32),clock=host.performance,yieldTask=()=>new Promise(resolve=>globalThis.setTimeout(resolve,0))}={}){
 let ctx=null, master=null, scheduler=null, outputRecorder=null, enabled=false, disposed=false, preparation=null, resumePending=null, records={}, error=null, decodeErrors={}, voices=new Set(), buffers=new Map();
 const midiSessions=new Set();let soundFont=null;
 let plays=0, misses=0, fallback=0, costSum=0,costMax=0,ageSum=0,ageCount=0,ageMax=0;
 const now=()=>clock.now();
 // The context and recorded-buffer cache are shared by all clients. A game
 // requests only its configured effects; the existing prepare() API explicitly
 // requests the legacy full instrument bank. No additional mixer is created.
 let recordingsPromise=null,decodeTail=Promise.resolve();
 const decoding=new Map(),pendingDecodes=new Set();
 const prep={contextMs:0,recordingsLoadMs:0,synthMs:0,synthesizedKeys:0,decodeMs:{},effectRequests:0,requested:new Set()};
 function ensureCore(){
  if(disposed)return false;
  try{
   if(!ctx){const t=now();ctx=makeContext();prep.contextMs+=Math.max(0,now()-t);}
   if(!master){const gain=ctx.createGain();gain.gain.value=.7;gain.connect(ctx.destination);master=gain;}
   enabled=true;return true;
  }catch(e){error=String(e?.message??e);return false;}
 }
 function ensureScheduler(){return scheduler??=createAudioScheduler({context:ctx});}
 function ensureRecorder(){return outputRecorder??=createOutputRecorder({context:ctx,output:master,host});}
 function readRecordings(){
  if(disposed)return Promise.resolve({});
  if(!recordingsPromise)recordingsPromise=(async()=>{
   await yieldTask();if(disposed)return {};
   const t=now();try{const result=await loadRecordings();if(!disposed)records=result??{};return disposed?{}:records;}
   catch(e){error=String(e?.message??e);return {};}finally{prep.recordingsLoadMs+=Math.max(0,now()-t);}
  })();return recordingsPromise;
 }
 function decodeRecording(key){
  if(disposed)return Promise.resolve(false);
  if(buffers.has(key))return Promise.resolve(true);
  if(decoding.has(key))return decoding.get(key);
  const job=decodeTail.then(async()=>{
   const all=await readRecordings();if(disposed||!all[key])return false;
   await yieldTask();if(disposed)return false;
   const t=now();try{const data=Uint8Array.from(atob(all[key].src.split(',')[1]),c=>c.charCodeAt(0));const buffer=await ctx.decodeAudioData(data.buffer);if(disposed)return false;buffers.set(key,buffer);return true;}
   catch(e){decodeErrors[key]=String(e?.message??e);return false;}finally{prep.decodeMs[key]=Math.max(0,now()-t);}
  }).catch(e=>{error=String(e?.message??e);return false;});
  // Serialize preparation, not playback. Preserve the existing HTMLAudio
  // fallback while a recording is unavailable, including the first gesture.
  decoding.set(key,job);pendingDecodes.add(key);decodeTail=job.then(()=>{pendingDecodes.delete(key);});return job;
 }
 function prepareEffects(keys=Object.keys(defaultEffects)){
  if(!ensureCore())return Promise.resolve(false);
  const selected=[...new Set(keys)].filter(k=>Object.hasOwn(defaultEffects,k));
  prep.effectRequests++;for(const k of selected)prep.requested.add(k);
  return Promise.all(selected.map(decodeRecording)).then(results=>!disposed&&results.every(Boolean));
 }
 function prepare(){
  if(!ensureCore())return Promise.resolve(false);
  try{ensureScheduler();ensureRecorder();}catch(e){error=String(e?.message??e);return Promise.resolve(false);}
  if(preparation)return preparation;
  preparation=(async()=>{try{
   const t=now();for(const key of [...instrumentNotes,...percussionKeys,'tap'])if(!buffers.has(key)){buffers.set(key,synth(ctx,key));prep.synthesizedKeys++;}
   prep.synthMs+=Math.max(0,now()-t);
   const all=await readRecordings();if(disposed)return false;
   await Promise.all(Object.keys(all).map(decodeRecording));return !disposed;
  }catch(e){error=String(e?.message??e);return false;}})();return preparation;
 }
 function unlock(){if(resumePending)return resumePending;if(!enabled||disposed||!ctx||ctx.state!=='suspended')return;try{resumePending=Promise.resolve(ctx.resume()).catch(e=>{error=String(e?.message??e);}).finally(()=>{resumePending=null;});return resumePending;}catch(e){error=String(e?.message??e);}}
 function finish(v,stop=false){if(!voices.delete(v))return;if(stop)try{v.source.stop();}catch{}try{v.source.disconnect();v.gain.disconnect();}catch{}}
 function stop(group){for(const v of [...voices])if(!group||v.group===group)finish(v,true);}
 function play(key,{group='instrument',volume=.16,offset=0,duration=null,eventTime=null}={}){
  const start=now(),buffer=buffers.get(key);
  if(!enabled||disposed||ctx?.state!=='running'||!buffer){misses++;return false;}
  const from=clamp(offset,0,buffer.duration),length=Math.min(buffer.duration-from,duration??Infinity);
  if(!(length>0))return false;
  let voice;
  try{
   // Bounded polyphony; oldest voice in this group is released first.
   const same=[...voices].filter(v=>v.group===group);if(same.length>=8)finish(same[0],true);
   const source=ctx.createBufferSource(),gain=ctx.createGain();voice={source,gain,group};voices.add(voice);source.buffer=buffer;gain.gain.value=clamp(volume,0,1);source.connect(gain);gain.connect(master);source.onended=()=>finish(voice);
   source.start(0,from,length);plays++;
   const elapsed=Math.max(0,now()-start);costSum+=elapsed;costMax=Math.max(costMax,elapsed);
   if(typeof eventTime==='number'&&Number.isFinite(eventTime)){let t=eventTime;if(t>1e12&&Number.isFinite(clock.timeOrigin))t-=clock.timeOrigin;if(t>=0&&t<=start){const age=start-t;ageCount++;ageSum+=age;ageMax=Math.max(ageMax,age);}}
   return true;
  }catch(e){if(voice)finish(voice,true);error=String(e?.message??e);return false;}
 }
 function original(name,clip){if(!enabled||!clip||clip.src!==defaultEffects[name]||!records[name])return null;const r=records[name];return {src:r.src,volume:clip.volume??1,offsetSeconds:r.offset,startSeconds:r.start,endSeconds:r.end};}
 function gameEffect(name,clip){const r=original(name,clip);if(!r)return {handled:false,clip:null};const from=r.startSeconds+Math.max(0,-r.offsetSeconds);if(r.offsetSeconds<=0&&play(name,{group:'game',volume:r.volume,offset:from,duration:r.endSeconds==null?null:r.endSeconds-from}))return {handled:true,clip:null};fallback++;return {handled:false,clip:r};}
 function createMidiSession({getSoundFont=()=>soundFont,performanceMode=false}={}){
  if(disposed||!enabled||!ctx||!master)throw Error('Áudio direto indisponível');
  const engine=createMidiTransport({context:ctx,output:master,getSoundFont,performanceMode,maxVoices:performanceMode?64:32,scheduler:ensureScheduler()});
  const session=Object.freeze({...engine,dispose(){midiSessions.delete(session);engine.dispose();}});midiSessions.add(session);return session;
 }
 function deactivate(){outputRecorder?.dispose();outputRecorder=null;for(const session of [...midiSessions])session.dispose();scheduler?.dispose();scheduler=null;enabled=false;stop();}
 function dispose(){if(disposed)return;disposed=true;deactivate();scheduler?.dispose();buffers.clear();decoding.clear();pendingDecodes.clear();recordingsPromise=null;records={};soundFont=null;try{Promise.resolve(ctx?.close()).catch(()=>{});}catch{}}
 function status(){return {version:'spatialseed.realtime-audio/1',enabled,context:ctx?.state??'uninitialized',sampleRate:ctx?.sampleRate??null,baseLatencyMs:Number.isFinite(ctx?.baseLatency)?ctx.baseLatency*1000:null,outputLatencyMs:Number.isFinite(ctx?.outputLatency)?ctx.outputLatency*1000:null,preparedKeys:buffers.size,recordings:Object.keys(records).filter(k=>buffers.has(k)),decodeErrors:{...decodeErrors},activeVoices:voices.size,plays,misses,fallback,dispatchMeanMs:plays?costSum/plays:null,dispatchMaxMs:costMax,eventAgeMeanMs:ageCount?ageSum/ageCount:null,eventAgeMaxMs:ageMax,scheduler:scheduler?.status()??null,recording:outputRecorder?.status()??null,preparationR12c:{contextMs:prep.contextMs,recordingsLoadMs:prep.recordingsLoadMs,synthMs:prep.synthMs,synthesizedKeys:prep.synthesizedKeys,decodeMs:{...prep.decodeMs},effectRequests:prep.effectRequests,requestedEffects:[...prep.requested],pendingEffects:[...pendingDecodes],fullBankRequested:preparation!==null},error};}
 return Object.freeze({prepare,prepareEffects,unlock,play,gameEffect,stop,deactivate,dispose,status,createMidiSession,loadSoundFont:buffer=>{const bank=readSoundFont(buffer);soundFont=bank;return bank.programCount;},clearSoundFont:()=>{soundFont=null;},soundFontPrograms:()=>soundFont?.programCount??0,currentSoundFont:()=>soundFont,outputRecorder:()=>enabled&&!disposed&&ctx&&master?ensureRecorder():null,sharedMusicBus:()=>enabled&&!disposed&&ctx&&master?{context:ctx,output:master,scheduler:ensureScheduler()}:null});
}
// Retain native music, arbitrary clips, event bindings and stop semantics. Only known defaults use I2.
export function bridgeGameAudio(legacy,engine){let effects={};return Object.freeze({
 configure(args={}){engine.stop('game');const result=legacy.configure(args);effects={...(args.effects??{})};return result;},
 prepareEffects:()=>engine.prepareEffects(Object.keys(effects).filter(k=>Object.hasOwn(defaultEffects,k)&&(typeof effects[k]==='string'?effects[k]:effects[k]?.src)===defaultEffects[k])),
 playMusic:(...a)=>legacy.playMusic(...a),stopMusic:()=>legacy.stopMusic(),
 playEffect(name,override=null){if(override)return legacy.playEffect(name,override);const clip=effects[String(name)];const result=engine.gameEffect(String(name),typeof clip==='string'?{src:clip}:clip);return result.handled?Promise.resolve(true):legacy.playEffect(name,result.clip??null);},
 stopEffects(){engine.stop('game');return legacy.stopEffects();},stopAll(){engine.stop('game');return legacy.stopAll();},status:()=>({...legacy.status(),realtime:engine.status()})
});}
