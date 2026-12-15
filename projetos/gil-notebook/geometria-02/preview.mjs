import {compile} from './runtime/model.mjs';
import {Timeline} from './runtime/timeline.mjs';
import {renderSVG} from './runtime/render-svg.mjs';
const $=id=>document.getElementById(id),view=$('viewport'),select=$('example'),play=$('play'),seek=$('seek'),clock=$('clock'),status=$('status');
let doc,timeline,playing=false,raf=0,base=0,generation=0;
function pause(){playing=false;cancelAnimationFrame(raf);play.textContent='Reproduzir';}
function show(t){const r=renderSVG(timeline.sample(t));if(r.missing.length)throw Error(r.missing.join('; '));view.innerHTML=r.svg;seek.value=String(t);clock.value=t.toFixed(2).replace('.',',')+' s';}
function failure(e){pause();status.textContent='Erro: '+e.message;play.disabled=seek.disabled=true;}
function tick(now){if(!playing)return;try{const t=(now-base)/1000;if(t>=doc.spec.stage.duration){show(doc.spec.stage.duration);pause();return;}show(t);raf=requestAnimationFrame(tick);}catch(e){failure(e);}}
async function load(){const g=++generation;pause();play.disabled=seek.disabled=true;try{const response=await fetch('./examples/'+select.value);if(!response.ok)throw Error('HTTP '+response.status);const source=await response.text();if(g!==generation)return;doc=compile(source);timeline=new Timeline(doc);$('source').textContent=source;seek.max=String(doc.spec.stage.duration);show(0);status.textContent=`${doc.spec.version} · ${doc.nodes.length} objetos declarados · ${doc.tracks.length} faixas · sem recursos ausentes`;play.disabled=seek.disabled=false;}catch(e){if(g===generation)failure(e);}}
select.addEventListener('change',load);seek.addEventListener('input',()=>{pause();try{show(Number(seek.value));}catch(e){failure(e);}});play.addEventListener('click',()=>{if(playing){pause();return;}if(Number(seek.value)>=doc.spec.stage.duration)show(0);playing=true;play.textContent='Pausar';base=performance.now()-Number(seek.value)*1000;raf=requestAnimationFrame(tick);});load();

document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.addEventListener('pagehide',pause);
