// SpatialSeed — GIL texture resource core. Author: Rogerio Duarte.
// Assisted-by: OpenAI Codex. No independent clock or expression evaluator.
const finite = (n, name) => { if (typeof n !== 'number' || !Number.isFinite(n)) throw new TypeError(name); return n; };
const size = n => { if (!Number.isInteger(n) || n < 1 || n > 2048) throw new RangeError('texture dimension'); return n; };
export class GilTexturePool {
  #programs = new Map(); #entries = new Map(); #leases = new WeakMap();
  #compile; #surface; #raster; #invalidate; #max; #snapshot; #restore; #cacheBytes=0; #cacheLimit; #hits=0; #misses=0; #baked=0; #rejected=0; #learned=0;
  constructor({compile, createSurface, rasterize, invalidate = ()=>{}, maxPixels=16*1024*1024,snapshotFrame=null,restoreFrame=null,maxCacheBytes=48*1024*1024}) {
    if (![compile,createSurface,rasterize,invalidate].every(x=>typeof x==='function')) throw new TypeError('texture dependencies');
    this.#compile=compile; this.#surface=createSurface; this.#raster=rasterize; this.#invalidate=invalidate; this.#max=finite(maxPixels,'maxPixels');
    if(this.#max<1) throw new RangeError('maxPixels');
    this.#snapshot=typeof snapshotFrame==='function'?snapshotFrame:null;this.#restore=typeof restoreFrame==='function'?restoreFrame:null;this.#cacheLimit=finite(maxCacheBytes,'cache bytes');if(this.#cacheLimit<0)throw RangeError('cache bytes');
  }
  acquire({source,width=512,height=512,opaque=false,channel='sync'}) {
    if(typeof source!=='string'||!source.trim()||source.length>1_000_000) throw new TypeError('GIL source');
    if(typeof channel!=='string'||!channel||channel.length>128||typeof opaque!=='boolean') throw new TypeError('texture channel');
    size(width); size(height);
    const key=JSON.stringify([source,width,height,opaque,channel]);
    let e=this.#entries.get(key);
    if(!e){
      if(this.stats().pixels+width*height>this.#max) throw new RangeError('GIL texture pixel budget');
      let p=this.#programs.get(source); const fresh=!p;
      if(fresh){const program=this.#compile(source);if(typeof program?.frame!=='function'||finite(program.duration,'duration')<=0)throw new TypeError('compiled GIL');p={program,refs:0};}
      const surface=this.#surface(width,height);
      if(!surface?.texture||typeof surface.dispose!=='function')throw new TypeError('texture surface');
      e={key,source,p,surface,width,height,opaque,refs:0,last:null,tail:Promise.resolve(),pending:new Map(),alive:true,frames:0,cache:new Map()};
      if(fresh)this.#programs.set(source,p);p.refs++;this.#entries.set(key,e);
    }
    e.refs++;
    const lease=Object.freeze({texture:e.surface.texture,duration:e.p.program.duration});this.#leases.set(lease,e);return lease;
  }
  get cacheSupported(){return !!(this.#snapshot&&this.#restore&&this.#cacheLimit>0);}
  hasFrame(lease,t){return this.#leases.get(lease)?.cache.has(t)??false;}
  #forget(e,t){const b=e.cache.get(t);if(b){this.#cacheBytes-=b.size;e.cache.delete(t);}}
  async #remember(e,t,surface){if(!this.cacheSupported||!e.alive||e.cache.has(t)||e.cache.size>=240)return false;
    let blob;try{blob=await this.#snapshot(surface);}catch{return false;}
    if(!blob||!Number.isFinite(blob.size)||blob.size<=0||!e.alive)return false;
    if(this.#cacheBytes+blob.size>this.#cacheLimit){this.#rejected++;return false;}
    if(!e.cache.has(t)){e.cache.set(t,blob);this.#cacheBytes+=blob.size;return true;}return false;
  }
  // Precalculate without changing the displayed texture. One scratch surface per awaited frame.
  async bake(lease,time){const e=this.#leases.get(lease);if(!e?.alive||!this.cacheSupported)return false;const t=Math.max(0,Math.min(e.p.program.duration,finite(time,'time')));
    if(e.cache.has(t))return true;
    const task=e.tail.then(async()=>{if(!e.alive)return false;if(e.cache.has(t))return true;const scratch=this.#surface(e.width,e.height);try{await this.#raster(scratch,e.p.program.frame(t),{opaque:e.opaque,width:e.width,height:e.height,isAlive:()=>e.alive});if(await this.#remember(e,t,scratch)){this.#baked++;return true;}return false;}finally{scratch.dispose();}});e.tail=task.catch(()=>{});return task;
  }
  cacheStats(){return {supported:this.cacheSupported,bytes:this.#cacheBytes,limitBytes:this.#cacheLimit,frames:[...this.#entries.values()].reduce((n,e)=>n+e.cache.size,0),hits:this.#hits,misses:this.#misses,baked:this.#baked,learned:this.#learned,rejected:this.#rejected};}
  update(lease,time,{cached=false,remember=false}={}) {
    const e=this.#leases.get(lease);if(!e||!e.alive)throw new Error('released GIL texture');
    const t=Math.max(0,Math.min(e.p.program.duration,finite(time,'time')));
    // Coalesce only adjacent equal requests. A seek A,B,A must finish at A.
    if(e.requested===t && e.requestedCached===cached && e.latest) return e.latest;
    e.requested=t;e.requestedCached=cached;
    const task=e.tail.then(async()=>{
      if(!e.alive)return false;
      if(e.last===t&&(cached||!e.lastCompressed))return false;
      const options={opaque:e.opaque,width:e.width,height:e.height,isAlive:()=>e.alive};let restored=false;
      if(cached&&this.cacheSupported&&e.cache.has(t)){try{await this.#restore(e.surface,e.cache.get(t),options);restored=true;this.#hits++;}catch{this.#forget(e,t);}}
      if(!restored){if(cached&&this.cacheSupported)this.#misses++;await this.#raster(e.surface,e.p.program.frame(t),options);}
      if(!e.alive)return false;
      // Reuse the frame that was required for display anyway. Encoding stays serialized on this lease.
      if(!restored&&cached&&remember&&this.cacheSupported&&!e.cache.has(t)&&!e.autoCacheFull){const rejected=this.#rejected;if(await this.#remember(e,t,e.surface))this.#learned++;else if(this.#rejected>rejected)e.autoCacheFull=true;}
      if(!e.alive)return false;
      e.surface.texture.needsUpdate=true;e.last=t;e.lastCompressed=restored;e.frames++;this.#invalidate('gil-texture');return true;
    });
    e.latest=task;e.tail=task.catch(()=>{e.last=null;if(e.latest===task){e.latest=null;e.requested=undefined;}});return task;
  }
  release(lease){
    const e=this.#leases.get(lease);if(!e)return false;this.#leases.delete(lease);
    if(--e.refs===0){e.alive=false;for(const t of e.cache.keys())this.#forget(e,t);this.#entries.delete(e.key);for(const entry of this.#entries.values())entry.autoCacheFull=false;if(--e.p.refs===0)this.#programs.delete(e.source);e.tail.then(()=>e.surface.dispose());}
    return true;
  }
  stats(){let pixels=0,leases=0,frames=0;for(const e of this.#entries.values()){pixels+=e.width*e.height;leases+=e.refs;frames+=e.frames;}return {programs:this.#programs.size,textures:this.#entries.size,pixels,leases,frames};}
}
