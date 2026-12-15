// SpatialSeed G03 — author Rogerio Duarte; Assisted-by: OpenAI Codex.
const number=(v,d,lo,hi,name)=>{const n=v??d;if(typeof n!=='number'||!Number.isFinite(n)||n<lo||n>hi)throw new TypeError('GIL: '+name+' inválido');return n;};
export function normalizeGilG03(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.source!=='string'||!raw.source.trim()||raw.source.length>128000)throw new TypeError('GIL: fonte ou versão inválida (128000 caracteres máx.)');
 const resolution=raw.resolution??512;if(![128,256,512,1024].includes(resolution))throw new TypeError('GIL: resolução inválida');
 const opaque=raw.opaque??false;if(typeof opaque!=='boolean')throw new TypeError('GIL: fundo inválido');
 return {version:1,source:raw.source,resolution,opaque,rate:number(raw.rate,1,-8,8,'velocidade'),phase:number(raw.phase,0,-3600,3600,'fase'),alphaTest:number(raw.alphaTest,.15,0,1,'corte alpha')};
}
export function gilTimeG03(time, duration, d){const t=time*d.rate+d.phase;return ((t%duration)+duration)%duration;}
