// Experimental visual adapters. No input, physics, DOM or game-state dependency.
import {bonesOf, restOf, restoreRest} from "./CharacterRig.js";
const requiredClips = ["Idle", "Walk", "Run", "Jump", "Fall", "Land", "Melee_Hook"];
// Parent-first order. Physical sides are verified against the donor anterior frame.
export const anatomyMapR18 = Object.freeze([
  ["pelvis","pelve"], ["spine_03","tronco"], ["Head","cabeca"],
  ...[["l","esq"],["r","dir"]].flatMap(([s,t])=>[
    [`upperarm_${s}`,`braco_${t}`,`lowerarm_${s}`,`antebraco_${t}`],
    [`lowerarm_${s}`,`antebraco_${t}`,`hand_${s}`,`articulacao_mao_${t}`],
    [`hand_${s}`,`articulacao_mao_${t}`],
    [`thigh_${s}`,`perna_${t}`,`calf_${s}`,`canela_${t}`],
    [`calf_${s}`,`canela_${t}`,`foot_${s}`,`articulacao_pe_${t}`],
    [`foot_${s}`,`articulacao_pe_${t}`]
  ])
]);
export function retargetAnatomyR18(T, donor, target) {
  const source=donor.scene, bones=bonesOf(source), rest=restOf(bones);
  const getSource=n=>{const b=bones.get(n)?.[0];if(!b)throw Error(`R18: osso do dummy ausente: ${n}`);return b;};
  const getTarget=n=>{const b=target.getObjectByName(n);if(!b)throw Error(`R18: articulação anatômica ausente: ${n}`);return b;};
  const q=o=>o.getWorldQuaternion(new T.Quaternion());
  const p=o=>o.getWorldPosition(new T.Vector3());
  source.updateMatrixWorld(true);target.updateMatrixWorld(true);
  // The GLB feet point +Z (verified from their geometry). Establish anterior
  // direction from the donor's metatarsal joints, not its left/right labels.
  const horizontal=v=>{v.y=0;return v;};
  const srcForward=new T.Vector3();
  for(const side of ["l","r"]){
    const toe=getSource("ball_"+side),ankle=getSource("foot_"+side);
    srcForward.add(horizontal(p(toe).sub(p(ankle))));
  }
  if(srcForward.lengthSq()<1e-8)throw Error("R18.2: frente do dummy degenerada");
  srcForward.normalize();
  const dstForward=new T.Vector3(0,0,1);
  const frame=new T.Quaternion().setFromUnitVectors(srcForward,dstForward);
  const frameInv=frame.clone().invert();
  const srcSide=horizontal(p(getSource("thigh_l")).sub(p(getSource("thigh_r")))).applyQuaternion(frame);
  const dstSide=horizontal(p(getTarget("perna_esq")).sub(p(getTarget("perna_dir"))));
  if(srcSide.lengthSq()<1e-8||dstSide.lengthSq()<1e-8)throw Error("R18.2: lateralidade degenerada");
  // A disagreement of anatomical labels must not turn both knees backwards.
  // Correspondence is physical left/right in the common anterior frame.
  const sideDot=srcSide.normalize().dot(dstSide.normalize());
  if(Math.abs(sideDot)<.75)throw Error("R18.2: eixos laterais incompatíveis");
  const swapped=sideDot<0;
  const donorName=n=>swapped?n.replace(/_([lr])$/,(_,side)=>side==="l"?"_r":"_l"):n;
  const pairs=anatomyMapR18.map(([sn,tn,sc,tc])=>{
    const a=getSource(donorName(sn)),b=getTarget(tn),restQ=q(b),donorInv=q(a).invert();
    // Align distal segment directions in the common anterior frame, including wrists.
    let u,v;
    if(sc&&tc){u=p(getTarget(tc)).sub(p(b));v=p(getSource(donorName(sc))).sub(p(a)).applyQuaternion(frame);}
    else if(sn.startsWith("hand_")){
      const finger=bones.get(donorName("middle_01_"+sn.at(-1)))?.[0];
      if(finger){u=new T.Vector3(0,-1,0).applyQuaternion(restQ);v=p(finger).sub(p(a)).applyQuaternion(frame);}
    }
    if(u&&v&&u.lengthSq()>1e-10&&v.lengthSq()>1e-10)restQ.premultiply(new T.Quaternion().setFromUnitVectors(u.normalize(),v.normalize()));
    return {a,b,donorInv,restQ,local:b.quaternion.clone()};
  });
  for(const n of requiredClips)if(!donor.animations.some(c=>c.name===n))throw Error(`R18.2: clipe obrigatório ausente: ${n}`);
  // Keep the original locomotion and combat clips; other actions are not enabled yet.
  const selected=donor.animations.filter(c=>requiredClips.includes(c.name));
  for(const c of selected)if(!(c.duration>0&&c.duration<=30))throw Error(`R18.2: clipe inválido: ${c.name}`);
  console.info("R18.2 rig",{sourceForward:srcForward.toArray(),targetForward:dstForward.toArray(),sideDot,swapped,clips:selected.map(c=>c.name),pairs:pairs.map(({a,b})=>[a.name,b.name])});
  const pelvis=pairs[0],pelvisRest=pelvis.b.position.clone(),sourcePelvisY=p(pelvis.a).y;
  const legLength=(get,upper,lower,foot)=>p(get(upper)).distanceTo(p(get(lower)))+p(get(lower)).distanceTo(p(get(foot)));
  const ratio=legLength(getTarget,"perna_esq","canela_esq","articulacao_pe_esq")/legLength(getSource,donorName("thigh_l"),donorName("calf_l"),donorName("foot_l"));
  if(!Number.isFinite(ratio)||ratio<=0)throw Error("R18.2: proporção de membros inválida");
  const pelvisWorldRest=p(pelvis.b);
  // Sample original dummy rotations and relative vertical pelvis motion.
  // Game physics retains authority over root translation and collision.
  const results=[];
  try {
    for(const c of selected){
      restoreRest(rest);source.updateMatrixWorld(true);
      const mixer=new T.AnimationMixer(source), action=mixer.clipAction(c);
      action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
      const count=Math.max(2,Math.ceil(c.duration*30)+1),times=[],values=pairs.map(()=>[]),pelvisValues=[];
      for(let i=0;i<count;i++){
        const time=c.duration*i/(count-1);times.push(time);mixer.setTime(time);source.updateMatrixWorld(true);
        // Preserve local hip bob/flexion without copying world-horizontal root motion.
        const hip=pelvisWorldRest.clone();hip.y+=(p(pelvis.a).y-sourcePelvisY)*ratio;
        pelvis.b.position.copy(pelvis.b.parent.worldToLocal(hip));pelvis.b.updateWorldMatrix(false,true);
        pelvisValues.push(...pelvis.b.position.toArray());
        for(let j=0;j<pairs.length;j++){
          const {a,b,donorInv,restQ}=pairs[j];
          const world=q(a).multiply(donorInv).premultiply(frame).multiply(frameInv).multiply(restQ);
          const local=q(b.parent).invert().multiply(world).normalize();
          const v=values[j];if(v.length&&local.x*v.at(-4)+local.y*v.at(-3)+local.z*v.at(-2)+local.w*v.at(-1)<0){local.x*=-1;local.y*=-1;local.z*=-1;local.w*=-1;}
          v.push(local.x,local.y,local.z,local.w);b.quaternion.copy(local);b.updateWorldMatrix(false,true);
        }
      }
      mixer.stopAllAction();mixer.uncacheRoot(source);
      // Name bindings remain valid when a cached GLB scene is cloned.
      const clip=new T.AnimationClip(c.name,c.duration,[...pairs.map(({b},i)=>new T.QuaternionKeyframeTrack(b.name+".quaternion",times,values[i])),new T.VectorKeyframeTrack(pelvis.b.name+".position",times,pelvisValues)]);
      clip.rdStrideSpeed=Number(c.rdStrideSpeed)||0;results.push(clip);
      pelvis.b.position.copy(pelvisRest);for(const {b,local} of pairs)b.quaternion.copy(local);target.updateMatrixWorld(true);
    }
  } finally {restoreRest(rest);source.updateMatrixWorld(true);pelvis.b.position.copy(pelvisRest);for(const {b,local} of pairs)b.quaternion.copy(local);target.updateMatrixWorld(true);}
  return results;
}
// Preserve every native Fox clip. Additional air poses are derived from native Run
// channels; no replacement skeleton, no new skin, no changes to the original GLB.
export function foxClipsR18(T, clips){
  const originals=Array.isArray(clips)?clips:[];
  for(const n of ["Survey","Walk","Run"])if(!originals.some(c=>c.name===n))throw Error(`R18: clipe nativo da raposa ausente: ${n}`);
  const run=originals.find(c=>c.name==="Run");
  const make=(name,duration,phases)=>{
    if(originals.some(c=>c.name===name))return null;
    const times=phases.map((_,i)=>duration*i/(phases.length-1));
    const tracks=run.tracks.filter(t=>t.name.endsWith(".quaternion")).map(t=>{
      const interpolant=t.createInterpolant(),values=[];
      for(const phase of phases)values.push(...interpolant.evaluate(phase*run.duration));
      return new T.QuaternionKeyframeTrack(t.name,times,values);
    });
    if(!tracks.length)throw Error("R18: Run sem canais de rotação");
    return new T.AnimationClip(name,duration,tracks);
  };
  return [...originals,...[make("Jump",.28,[.05,.19,.32]),make("Fall",.32,[.32,.32]),make("Land",.18,[.32,.48,.65])].filter(Boolean)];
}
