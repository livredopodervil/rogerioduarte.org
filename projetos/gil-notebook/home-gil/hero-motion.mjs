import {compile} from './src/model.mjs';
import {Timeline} from './src/timeline.mjs';

const ENTRY=0.8, PERIOD=6;
const stage=duration=>`gil timeline 0.1 {\nstage ${JSON.stringify({width:640,height:360,duration,background:'#ffffff',camera:'cam'})}\nresource camera camera {"z":15}\nresource element group {}\nobject cam camera - {}\n`;
const obj=(id,props)=>`object ${id} element - ${JSON.stringify(props)}\n`;
const track=(id,prop,animation)=>`animate ${id} ${prop} ${JSON.stringify(animation)}\n`;
export function buildHomeTimelines(items){
  let source=stage(ENTRY);
  for(const {id,x,y,rz} of items){
    source+=obj(id,{x,y,rz});
    for(const property of ['x','y','rz'])
      source+=track(id,property,{expr:'v*(1-u)*(1-u)*(1-u)'});
  }
  source+='}\n';
  const spin=stage(PERIOD)+obj('wheel',{})+track('wheel','rz',{keys:[[0,0],[PERIOD,360]]})+'}\n';
  return {entry:new Timeline(compile(source)),spin:new Timeline(compile(spin))};
}
function start(){
  const hero=document.querySelector('.hero-poster');
  const intro=document.querySelector('#apresentacao');
  if(!hero||!intro||intro.hidden)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(motion.matches||!CSS.supports('translate','1px 1px')||!CSS.supports('rotate','1deg'))return;
  const targets=[['hero-photo',-1,0],['hero-title',1,-.25],['hero-strap',1,.5],['hero-inset',.5,1],['hero-counter',0,-1],['hero-side',-1,.5],['hero-linework',.4,1],['hero-rosette',1,1]];
  const d=Math.min(220,Math.max(90,hero.clientWidth*.35));
  const items=targets.map(([cls,x,y],i)=>({id:'e'+i,el:hero.querySelector('.'+cls),x:x*d,y:y*d,rz:Math.random()*90-45}));
  if(items.some(i=>!i.el))return;
  const wheel=items.at(-1), originals=new Map(items.map(i=>[i.id,[i.el.style.translate,i.el.style.rotate]]));
  const restore=i=>{const [t,r]=originals.get(i.id);i.el.style.translate=t;i.el.style.rotate=r;};
  const reset=()=>items.forEach(restore);
  let entry,spin;
  try{({entry,spin}=buildHomeTimelines(items));entry.sample(0);spin.sample(0);}catch(e){console.warn('GIL abertura: composição indisponível',e);return;}
  const status={state:'running',entryDuration:ENTRY,rotationPeriod:PERIOD};
  window.rdGilHeroMotion=status;
  let raf=0,elapsed=0,last=null,settled=false,paused=false,visible=true;
  const control=document.createElement('button');control.type='button';control.className='rd-gil-motion';control.textContent='Pausar animação';
  control.setAttribute('aria-pressed','false');
  const holder=intro.querySelector('.intro-foot');holder?.append(control);
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;}
  function draw(){
    if(!settled){
      if(elapsed>=ENTRY){reset();settled=true;}
      else{const frame=entry.sample(elapsed);for(const i of items){const p=frame.objects.find(o=>o.id===i.id).props;i.el.style.translate=`${p.x}px ${p.y}px`;i.el.style.rotate=`${p.rz}deg`;}}
    }
    if(settled){const p=spin.sample((elapsed-ENTRY)%PERIOD).objects.find(o=>o.id==='wheel').props;wheel.el.style.rotate=`${p.rz}deg`;}
    status.elapsed=elapsed;status.settled=settled;
  }
  function fail(e){stop();reset();control.remove();status.state='fallback';console.warn('GIL abertura:',e);}
  function tick(now){raf=0;if(paused||!visible||document.hidden||intro.hidden||motion.matches){last=null;return;}try{if(last!==null)elapsed+=(now-last)/1000;last=now;draw();schedule();}catch(e){fail(e);}}
  function schedule(){if(!raf&&!paused&&visible&&!document.hidden&&!intro.hidden&&!motion.matches)raf=requestAnimationFrame(tick);}
  control.onclick=()=>{paused=!paused;control.textContent=paused?'Retomar animação':'Pausar animação';control.setAttribute('aria-pressed',String(paused));if(paused){stop();if(!settled){elapsed=ENTRY;draw();}status.state='paused';}else{status.state='running';schedule();}};
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)schedule();else stop();}).observe(hero);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else schedule();});
  motion.addEventListener('change',()=>{if(motion.matches){stop();reset();settled=true;elapsed=ENTRY;status.state='reduced-motion';}else{status.state='running';schedule();}control.disabled=motion.matches;});
  try{draw();schedule();}catch(e){fail(e);}
}
if(typeof document!=='undefined')start();
