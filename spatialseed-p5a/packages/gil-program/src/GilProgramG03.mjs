// Exact runtime files copied from the installed GIL dependency graph by install.py.
import {compile} from './runtime/src/model.mjs';
import {Timeline} from './runtime/src/timeline.mjs';
import {renderSVG} from './runtime/src/render-svg.mjs';
const validated=new Map();
export function prepareGilG03(source){
 if(validated.has(source))return validated.get(source);
 const doc=compile(source), timeline=new Timeline(doc);
 const frame=t=>{const result=renderSVG(timeline.sample(t),{assetResolver:()=>null});if(result.missing.length)throw Error('GIL: recursos não suportados nesta versão: '+result.missing.join(', '));return result.svg;};
 const program={duration:doc.spec.stage.duration,frame};frame(0);
 // Keep only a small validation cache. Pool owns active programs.
 if(validated.size>=8)validated.delete(validated.keys().next().value);validated.set(source,program);return program;
}
