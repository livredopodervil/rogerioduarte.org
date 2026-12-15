import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as model from '../runtime/model.mjs';
import {Timeline} from '../runtime/timeline.mjs';
import {renderSVG} from '../runtime/render-svg.mjs';
const base=resolve(process.argv[2]);
const load=n=>import(pathToFileURL(resolve(base,n)).href);
const orig=await load('model.mjs'), old=await load('timeline.mjs'), renderer=await load('render-svg.mjs');
const scenes=JSON.parse(readFileSync(new URL('../examples/legacy-scenes.json',import.meta.url),'utf8'));
scenes.skeleton=readFileSync(new URL('../examples/esqueleto-legacy.gil',import.meta.url),'utf8');
let n=0;
for(const [name,s] of Object.entries(scenes)){
 const a=orig.compile(s),b=model.compile(s), ta=new old.Timeline(a),tb=new Timeline(b);
 for(let i=0;i<=20;i++){
   const t=a.spec.stage.duration*i/20,x=ta.sample(t),y=tb.sample(t);
   assert.deepEqual(y,x,`${name} estado t=${t}`);
   assert.deepEqual(renderSVG(y),renderer.renderSVG(x),`${name} SVG t=${t}`);n++;
 }
 console.log('PASS legacy',name);
}
console.log(`PASS ${Object.keys(scenes).length} documentos 0.1, ${n} quadros e estados idênticos.`);
