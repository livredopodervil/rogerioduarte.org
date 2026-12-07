import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compile} from '../projetos/gil-notebook/home-gil/src/model.mjs';
import {Timeline} from '../projetos/gil-notebook/home-gil/src/timeline.mjs';
import {renderSVG} from '../projetos/gil-notebook/home-gil/src/render-svg.mjs';

const home=readFileSync(new URL('../index.html',import.meta.url),'utf8');
assert.match(home,/<script[^>]+home-gil\/home\.mjs[^>]+data-rd-home-gil/);
assert.match(home,/<link[^>]+home-gil\/home\.css/);
assert.match(home,/class="hero-photo"/,'a fotografia aprovada deve permanecer na abertura');
const scenes=JSON.parse(readFileSync(new URL('../projetos/gil-notebook/home-gil/scenes.json',import.meta.url)));
for(const [key,source] of Object.entries(scenes)){
 const d=compile(source),t=new Timeline(d),a=renderSVG(t.sample(0)),b=renderSVG(t.sample(1));
 assert.deepEqual(a.missing,[],key);assert.deepEqual(b.missing,[],key);
 assert.notEqual(a.svg,b.svg,key+' deve animar');
}
// Executa o módulo real com voz controlada, sem depender de alto-falantes do CI.
const attrs={},events={},calls=[];
const paragraph={textContent:'Este é um parágrafo de teste suficientemente longo para receber o botão de leitura.',
 closest(){return null;},matches(){return false;},querySelector(){return null;},prepend(b){this.button=b;}};
const body={hidden:false,querySelectorAll(){return [];},querySelector(){return null;},
 createElement(){return {setAttribute(k,v){attrs[k]=v;}};},
 addEventListener(type,fn){(events[type]??=[]).push(fn);}};
body.querySelectorAll=s=>s==='main p'?[paragraph]:[];
const synth={cancel(){calls.push('cancel');},getVoices:()=>[{lang:'pt-BR',name:'Voz de teste'}],speak(u){calls.push(u);}};
globalThis.document=body;
globalThis.window={speechSynthesis:synth,SpeechSynthesisUtterance:class{},addEventListener(){}};
globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
globalThis.fetch=async()=>({ok:true,json:async()=>scenes});
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
await import('../projetos/gil-notebook/home-gil/home.mjs');
const button=paragraph.button;assert.ok(button,'botão de leitura ausente');
assert.equal(attrs['aria-label'],'Ler este parágrafo em voz alta');
button.onclick();const utterance=calls.at(-1);
assert.equal(utterance.lang,'pt-BR');assert.equal(utterance.text,paragraph.textContent);
assert.equal(attrs['aria-pressed'],'true');
button.onclick();assert.equal(attrs['aria-pressed'],'false');
button.onclick();for(const fn of events.click??[])fn({target:{closest:()=>({})}});
assert.equal(attrs['aria-pressed'],'false','a leitura deve parar na troca de seção');
console.log('OK: cinco cenas animadas, fotografia preservada, botão TTS, voz pt-BR e interrupção por botão/navegação.');
