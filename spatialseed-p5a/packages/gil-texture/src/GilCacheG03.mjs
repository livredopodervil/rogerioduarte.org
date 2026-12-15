import {GilTexturePool} from './GilTexturePool.mjs';
import {browserGilSurface} from './BrowserGilSurface.mjs';
import {prepareGilG03} from '../../gil-program/src/index.js';
import {gilTimeG03} from '../../gil-program/src/index.js';
// No independent timer/RAF. Driven by the host renderer and its world domain.
export class GilCacheG03 {
 constructor(THREE,{surface=()=>browserGilSurface(THREE),compile=prepareGilG03}={}){this.surface=surface;this.compile=compile;this.entries=new Map();this.invalidate=()=>{};this.readTime=()=>0;this.isPlaying=()=>false;this.pool=null;this.capturing=false;this.disposed=false;this.nextChannel=0;this.previewHz=8;this.globalBudgetHz=null;this.nextRasterMs=-Infinity;this.distantTextures=new Set();this.lastEligible=0;this.cursor=0;this.rasterStarts=0;this.rasterCompleted=0;this.rasterMs=0;this.rasterMaxMs=0;this.bakeProgress=null;this.baking=false;this.cancelBake=false;this.cacheHz=12;this.nextLearnMs=-Infinity;this.gamePreviewR14=false;}
 bind({readTime,invalidate,isPlaying}){this.readTime=readTime;this.invalidate=invalidate;this.isPlaying=isPlaying;}
 get active(){return this.entries.size>0&&!this.disposed;}
 async create(key,descriptor,configure){
  if(this.disposed)throw Error('GIL cache descartado');
  if(!this.pool)this.pool=new GilTexturePool({compile:this.compile,...this.surface(),invalidate:()=>{if(!this.disposed)this.invalidate('gil-texture');}});
  const d=descriptor.gil;
  // One texture for equal complete descriptors; different UV/sampler/time settings have separate texture views.
  const channel=`view:${++this.nextChannel}`;
  const lease=this.pool.acquire({source:d.source,width:d.resolution,height:d.resolution,opaque:d.opaque,channel});
  const e={lease,d,pending:null,last:null,failed:false};this.entries.set(key,e);
  try{configure(lease.texture,descriptor);await this.update(e,this.readTime(),true);if(this.disposed)throw Error('GIL cache descartado');return lease.texture;}
  catch(err){this.release(key);throw err;}
 }
 frameTime(e,time,exact=false){const baked=this.bakeProgress,complete=baked?.total>0&&baked.done===baked.total&&!baked.running&&!baked.failed;const hz=complete&&this.previewHz>=12?Math.max(this.previewHz,this.cacheHz):this.previewHz;const t=gilTimeG03(exact?time:Math.floor(time*hz)/hz,e.lease.duration,e.d);return !exact&&this.canCache(e)?Math.min(Math.ceil(e.lease.duration*this.cacheHz)-1,Math.floor((t+1e-9)*this.cacheHz))/this.cacheHz:t;}

 canCache(e){return this.pool?.cacheSupported&&e.d.rate!==0&&Math.ceil(e.lease.duration*this.cacheHz)<=240;}
 update(e,time,exact=false){
  const t=this.frameTime(e,time,exact);
  if(e.pending)return e.pending;
  if(e.last===t&&(!exact||e.lastExact))return Promise.resolve(false);
  const started=Date.now(),cached=!exact&&this.canCache(e),hit=cached&&this.pool.hasFrame(e.lease,t);if(!hit)this.rasterStarts++;const remember=!this.gamePreviewR14&&cached&&!hit&&this.isPlaying()&&started>=this.nextLearnMs;if(remember)this.nextLearnMs=started+250;const p=this.pool.update(e.lease,t,{cached,remember}).then(changed=>{e.last=t;e.lastExact=exact;e.failed=false;if(!hit){this.rasterCompleted++;const elapsed=Date.now()-started;this.rasterMs+=elapsed;this.rasterMaxMs=Math.max(this.rasterMaxMs,elapsed);}return changed;}).catch(err=>{e.failed=true;throw err;}).finally(()=>{e.pending=null;});e.pending=p;return p;
 }
 texturesR06(){return new Set([...this.entries.values()].map(e=>e.lease.texture));}
 setDistantTexturesR06(textures){this.distantTextures=textures;}
 setGamePreviewR14(active){const next=Boolean(active);if(next!==this.gamePreviewR14){this.gamePreviewR14=next;this.nextRasterMs=-Infinity;}return next;}
 setGlobalBudgetR06(hz){if(!Number.isFinite(hz)||hz<0||hz>24)throw RangeError('GIL budget: 0..24 Hz');this.globalBudgetHz=hz;this.nextRasterMs=-Infinity;return hz;}
 setPreviewRate(hz){if(!Number.isFinite(hz)||hz<0||hz>24)throw RangeError('GIL preview: 0..24 Hz');this.previewHz=hz;this.nextRasterMs=-Infinity;this.invalidate('gil-preview-rate');return hz;}
 async bakeCyclesR07({fps=this.cacheHz}={}){if(![12,15,20].includes(fps))throw RangeError("GIL bake fps: 12, 15 ou 20");if(this.pool?.cacheStats().frames&&fps!==this.cacheHz)throw Error("Reabra a cena antes de mudar a taxa do cache GIL");if(this.baking||this.capturing)throw Error('GIL ocupado');if(!this.pool?.cacheSupported)throw Error('Cache de quadros indisponível');this.cacheHz=fps;this.baking=true;this.cancelBake=false;const entries=[...this.entries.values()].filter(e=>this.canCache(e));const total=entries.reduce((n,e)=>n+Math.ceil(e.lease.duration*this.cacheHz),0);const progress={total,done:0,failed:0,cancelled:false,running:true};this.bakeProgress=progress;try{await Promise.all([...this.entries.values()].map(e=>e.pending).filter(Boolean));for(const e of entries){for(let i=0;i<Math.ceil(e.lease.duration*this.cacheHz);i++){if(this.cancelBake||this.disposed||![...this.entries.values()].includes(e)){progress.cancelled=true;break;}if(await this.pool.bake(e.lease,i/this.cacheHz))progress.done++;else progress.failed++;if(progress.failed)break;await new Promise(resolve=>setTimeout(resolve,0));}if(progress.failed||progress.cancelled)break;}return {...progress, running:false,cache:this.pool.cacheStats()};}finally{this.baking=false;progress.running=false;this.invalidate('gil-cache-bake');}}
 cancelBakeR07(){this.cancelBake=true;return {running:this.baking};}
 tick(){if(this.capturing||this.baking||!this.active||this.previewHz===0)return false;const time=this.readTime(),playing=this.isPlaying(),now=globalThis.performance?.now?.()??Date.now(),entries=[...this.entries.values()];const eligible=e=>!e.failed&&!this.distantTextures.has(e.lease.texture);this.lastEligible=entries.filter(eligible).length;const target=e=>this.frameTime(e,time,!playing);const dirty=e=>eligible(e)&&e.last!==target(e);if(!entries.some(e=>e.pending)){for(let i=0;i<entries.length;i++){const index=(this.cursor+i)%entries.length,e=entries[index];if(!dirty(e))continue;const hit=playing&&this.canCache(e)&&this.pool.hasFrame(e.lease,target(e));const budgeted=playing&&(this.gamePreviewR14||!hit);if(budgeted&&this.globalBudgetHz!==null&&!(this.globalBudgetHz>0&&now>=this.nextRasterMs))continue;this.cursor=(index+1)%entries.length;if(budgeted&&this.globalBudgetHz>0)this.nextRasterMs=now+1000/this.globalBudgetHz;this.update(e,time,!playing).catch(err=>console.error('GIL textura:',err));break;}}return playing&&entries.some(e=>eligible(e)&&e.d.rate!==0)||entries.some(dirty);}
 async withExactFrame(capture){if(this.capturing||this.baking)throw Error('Captura GIL indisponível durante outra captura ou pré-cálculo');this.capturing=true;try{const time=this.readTime();await Promise.all([...this.entries.values()].map(e=>e.pending).filter(Boolean));await Promise.all([...this.entries.values()].map(e=>this.update(e,time,true)));return await capture();}finally{this.capturing=false;}}
 release(key){const e=this.entries.get(key);if(!e)return false;this.entries.delete(key);this.distantTextures.delete(e.lease.texture);this.pool.release(e.lease);return true;}
 dispose(){this.disposed=true;for(const key of [...this.entries.keys()])this.release(key);}
 stats(){return {...(this.pool?.stats()??{programs:0,textures:0,pixels:0,leases:0,frames:0}),previewHz:this.previewHz,globalBudgetHz:this.globalBudgetHz,eligibleTextures:this.lastEligible,distantTextures:this.distantTextures.size,pending:[...this.entries.values()].filter(e=>e.pending).length,rasterStarts:this.rasterStarts,rasterCompleted:this.rasterCompleted,rasterMeanMs:this.rasterCompleted?this.rasterMs/this.rasterCompleted:null,rasterMaxMs:this.rasterMaxMs,frameCacheR07:this.pool?.cacheStats()??null,bakeR07:this.bakeProgress?{...this.bakeProgress}:null,cacheHz:this.cacheHz,gamePreviewR14:this.gamePreviewR14};}
}
