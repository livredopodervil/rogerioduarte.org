import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('./interacao.js', import.meta.url), 'utf8');
function sample(grey){
 const arcs=[];
 const img={complete:true,naturalWidth:120,naturalHeight:120,alt:'Retrato de teste'};
 const holder={dataset:{pitch:'6'},getBoundingClientRect:()=>({width:120,height:120}),
  querySelector:s=>s==='img'?img:null,appendChild(){},setAttribute(){}};
 const context={scale(){},fillRect(){},drawImage(){},beginPath(){},fill(){},arc(x,y,r){arcs.push([x,y,r]);},
  getImageData(){return {data:new Uint8ClampedArray(Array.from({length:120*120},()=>[grey,grey,grey,255]).flat())};}};
 const sandbox={document:{createElement:()=>({setAttribute(){},getContext:()=>context}),
  querySelectorAll:s=>s==='[data-halftone]'?[holder]:[]},
  window:{addEventListener(){}},devicePixelRatio:1,setTimeout,clearTimeout,
  IntersectionObserver:class{constructor(cb){this.cb=cb;}observe(target){this.cb([{target,isIntersecting:true}]);}unobserve(){}}};
 vm.runInNewContext(source,sandbox);
 assert.equal(holder.dataset.rendered,'true');
 return arcs;
}
const light=sample(255),mid=sample(128),dark=sample(0);
assert.equal(light.length,0,'branco não recebe pontos de tinta');
assert.ok(mid.length>200,'meio-tom é reconstruído com pontos');
assert.ok(dark[0][2]>mid[0][2],'a sombra precisa de maior área coberta');
// Mede a cobertura por amostragem independente do algoritmo da LUT.
function measure(arcs){let covered=0,total=0;for(let y=25;y<95;y+=.5)for(let x=25;x<95;x+=.5){
 total++;if(arcs.some(([cx,cy,r])=>(x-cx)**2+(y-cy)**2<=r*r))covered++;
}return covered/total;}
const m=measure(mid),d=measure(dark);
assert.ok(m>.46&&m<.54,`cinza médio deve cobrir aproximadamente metade do suporte: ${m}`);
assert.ok(d>.99,`preto deve se aproximar de cobertura total: ${d}`);
console.log(JSON.stringify({status:'OK',branco:0,meioTom:m,preto:d,raioMeioTom:mid[0][2],raioSombra:dark[0][2]}));
