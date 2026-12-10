// Adapter: reuses the site's actual GIL compiler/timeline. DOM is the output target.
const root=document.querySelector('[data-rd-experience]')||document.querySelector('#experiencia-profissional');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const control=root?.querySelector('[data-rd-motion-toggle]');
const status=root?.querySelector('[data-rd-read-status]');
let active=null, generation=0;
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/></svg>';
function clearSpeech(){if(active){active.setAttribute('aria-pressed','false');active.setAttribute('aria-label','Ouvir parágrafo');active=null;}}
if(root && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window){
 for(const p of root.querySelectorAll('p.lead,.credentials,.cv p,.project-grid p,.album-copy p:not(.eyebrow),#curriculos>p,#redes>p,[data-rd-speak]')){
  if(!p.textContent.trim()||p.querySelector('.speak'))continue;
  const content=p.textContent.trim();const b=document.createElement('button');b.type='button';b.className='speak';b.setAttribute('aria-label','Ouvir parágrafo');b.setAttribute('aria-pressed','false');b.innerHTML=icon;(p.closest('.cv')?.querySelector('.links')||p).append(b);
  b.onclick=()=>{const same=active===b;generation++;const token=generation;speechSynthesis.cancel();clearSpeech();if(same)return;const u=new SpeechSynthesisUtterance(content);u.lang=p.closest('[lang]')?.lang||'pt-BR';const voices=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith(u.lang.slice(0,2).toLowerCase())&&!/espeak/i.test(v.name));if(voices.length)u.voice=voices.find(v=>/google|microsoft|natural/i.test(v.name))||voices[0];u.rate=.96;active=b;b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Parar leitura');u.onend=()=>{if(generation===token)clearSpeech();};u.onerror=()=>{if(generation===token){clearSpeech();if(status)status.textContent='Voz indisponível no navegador.';}};if(status)status.textContent='';try{speechSynthesis.speak(u);}catch(e){clearSpeech();if(status)status.textContent='Voz indisponível no navegador.';}};
 }
 window.addEventListener('pagehide',()=>{generation++;speechSynthesis.cancel();clearSpeech();});
}
export function makeTimelines(compile,Timeline){
 const head=d=>`gil timeline 0.1 {\nstage ${JSON.stringify({width:640,height:360,duration:d,background:'#ffffff',camera:'cam'})}\nresource camera camera {"z":15}\nresource element group {}\nobject cam camera - {}\n`;
 const object=(id,p)=>`object ${id} element - ${JSON.stringify(p)}\n`;
 const track=(id,key,value)=>`animate ${id} ${key} ${JSON.stringify(value)}\n`;
 const dirs={left:[-56,0,-4],right:[56,0,4],up:[0,-35,-2],down:[0,35,2]};let source=head(.9);
 for(const [id,[x,y,rz]] of Object.entries(dirs)){source+=object(id,{x,y,rz});for(const key of ['x','y','rz'])source+=track(id,key,{expr:'v*(1-u)*(1-u)*(1-u)'});}
 const cycle=head(12)+object('speaker',{})+track('speaker','rz',{keys:[[0,0],[3.5,0],[4,8],[5.5,352],[6,360],[12,360]]})+object('arrow',{})+track('arrow','x',{expr:'3*sin(tau*t/12)'})+object('line',{})+track('line','sx',{expr:'1+0.09*sin(tau*t/12)'})+'}';
 return {entry:new Timeline(compile(source+'}')),cycle:new Timeline(compile(cycle))};
}
async function start(){if(!root||!control||reduced.matches)return;let runtime;try{const base='../projetos/gil-notebook/home-gil/src/';const [{compile},{Timeline}]=await Promise.all([import(base+'model.mjs'),import(base+'timeline.mjs')]);runtime=makeTimelines(compile,Timeline);runtime.entry.sample(0);runtime.cycle.sample(0);}catch(e){console.warn('GIL experiência indisponível; composição estática',e);return;}
 const groups=[...root.querySelectorAll('[data-rd-group]')];if(root.matches('[data-rd-group]'))groups.unshift(root);const states=groups.map(el=>({el,visible:false,entered:false,elapsed:0,targets:[...el.querySelectorAll('[data-rd-enter]')],decor:[...el.querySelectorAll('.speak svg,[data-rd-line],[data-rd-arrow]')]}));
 let paused=false,raf=0,last=null,clock=0,frameLast=0;const reset=s=>{for(const e of [...s.targets,...s.decor]){e.style.removeProperty('translate');e.style.removeProperty('rotate');e.style.removeProperty('scale');}};const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=null;};
 function schedule(){if(!raf&&!paused&&!reduced.matches&&!document.hidden&&states.some(s=>s.visible))raf=requestAnimationFrame(tick);}
 function tick(now){raf=0;if(paused||reduced.matches||document.hidden)return;const dt=last===null?0:Math.min(.08,(now-last)/1000);last=now;clock+=dt;for(const s of states)if(s.visible&&!s.entered)s.elapsed+=dt;if(now-frameLast<33){schedule();return;}frameLast=now;try{const cyc=Object.fromEntries(runtime.cycle.sample(clock%12).objects.map(o=>[o.id,o.props]));for(const s of states){if(!s.visible)continue;if(!s.entered){if(s.elapsed>=.9){s.entered=true;reset(s);}else{const f=Object.fromEntries(runtime.entry.sample(s.elapsed).objects.map(o=>[o.id,o.props]));for(const e of s.targets){const p=f[e.dataset.rdEnter];if(p){e.style.translate=`${p.x}px ${p.y}px`;e.style.rotate=`${p.rz}deg`;}}}}for(const e of s.decor){if(e.matches('svg'))e.style.rotate=`${cyc.speaker.rz}deg`;else if(e.hasAttribute('data-rd-arrow'))e.style.translate=`${cyc.arrow.x}px 0px`;else e.style.scale=`${cyc.line.sx} 1`;}}}catch(e){stop();states.forEach(reset);control.hidden=true;console.warn('GIL experiência: fallback estático',e);return;}schedule();}
 control.hidden=false;control.setAttribute('aria-pressed','false');control.onclick=()=>{paused=!paused;control.setAttribute('aria-pressed',String(paused));control.textContent=paused?'Retomar movimento':'Parar movimento';if(paused){stop();states.forEach(s=>{s.entered=true;reset(s);});}else schedule();};
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const e of entries){const s=states.find(s=>s.el===e.target);s.visible=e.isIntersecting;if(!s.visible)reset(s);}if(states.some(s=>s.visible))schedule();else stop();},{threshold:0});states.forEach(s=>observer.observe(s.el));}else{states.forEach(s=>s.visible=true);schedule();}
 reduced.addEventListener('change',()=>{if(reduced.matches){stop();states.forEach(s=>{s.entered=true;reset(s);});}else schedule();control.disabled=reduced.matches;});document.addEventListener('visibilitychange',()=>document.hidden?stop():schedule());window.rdExperienceMotion={engine:'GIL',get paused(){return paused;},get elapsed(){return clock;}};
}
start();
