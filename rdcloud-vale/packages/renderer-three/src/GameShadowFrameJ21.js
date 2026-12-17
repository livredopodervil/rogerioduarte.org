// Gamebras: geometric fit of one directional shadow map, in current render coordinates.
// No physics, world-scale conversion, new lights, or per-frame scene traversal.
export function gameShadowFrame({center,up,eye,scale=1,mapSize=1024,lightDirection=null,stabilize=false}) {
 const valid=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
 if(![center,up,eye].every(valid)||!Number.isFinite(scale)||scale<=0||!Number.isFinite(mapSize)||mapSize<1)return null;
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), norm=a=>{const n=Math.hypot(...a);return n>0?a.map(x=>x/n):null;};
 const u=norm(up);if(!u)return null;
 const ref=Math.abs(u[0])<.9?[1,0,0]:[0,0,1];
 const side=norm(ref.map((v,i)=>v-dot(ref,u)*u[i]));
 const requested=valid(lightDirection)?norm(lightDirection):null;
 const direction=requested&&Math.abs(dot(requested,u))<.999?requested:norm(u.map((v,i)=>v+.40*side[i]));
 const distance=Math.hypot(...eye.map((x,i)=>x-center[i]));
 // Cover the local camera neighborhood; map resolution follows the body's scale.
 const rawExtent=Math.max(6*scale,1.6*distance);
 const step=.5*scale;
 const extent=stabilize?Math.ceil(rawExtent/step)*step:rawExtent;
 const height=2.5*extent;
 const texel=2*extent/mapSize;
 let target=[...center];
 if(stabilize&&texel>0&&Number.isFinite(texel)){
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const right=norm(cross(u,direction)),vertical=right&&norm(cross(direction,right));
  if(right&&vertical)for(const axis of [right,vertical]){const d=dot(target,axis),offset=Math.round(d/texel)*texel-d;target=target.map((v,i)=>v+offset*axis[i]);}
 }
 const position=target.map((x,i)=>x+direction[i]*height);
 if(![extent,height,...position].every(Number.isFinite))return null;
 return {target,position,up:u,extent,near:.05*extent,far:5*extent,texel};
}
