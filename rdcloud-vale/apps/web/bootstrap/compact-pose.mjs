// RDcloud compact pose v1. Independent, absolute, little-endian frames.
export const PROFILE=Object.freeze({version:1,slotBits:3,step:0.01,limit:64,heightStep:0.02});
const ANIM=['idle','walk','run','jump','fall','land'];
export function newer(a,b){return b==null||((a-b)&65535)>0&&((a-b)&65535)<32768;}
export function makeCodec(profile=PROFILE){
 const {version,slotBits,step,limit,heightStep}=profile;
 if(version!==1||!Number.isInteger(slotBits)||slotBits<1||slotBits>4||step!==.01||limit!==64||heightStep!==.02)throw Error('Perfil incompatível');
 const mask=(1<<slotBits)-1, flag=1<<(slotBits+3), allowed=(flag<<1)-1;
 function encode(slot,seq,p,checkpoint=false){
  if(!Number.isInteger(slot)||slot<0||slot>mask||!Number.isInteger(seq)||seq<0||seq>65535||!p||!Array.isArray(p.position)||p.position.length!==3||p.position.some(x=>!Number.isFinite(x)||Math.abs(x)>limit)||!Number.isFinite(p.height)||p.height<.2||p.height>4||!Number.isFinite(p.yaw)||Math.abs(p.yaw)>Math.PI+1e-8||!ANIM.includes(p.animation))throw Error('Pose inválida');
  const b=new Uint8Array(11), d=new DataView(b.buffer);
  b[0]=slot|(ANIM.indexOf(p.animation)<<slotBits)|(checkpoint?flag:0);d.setUint16(1,seq,true);
  p.position.forEach((x,i)=>d.setInt16(3+2*i,Math.round(x/step),true));
  b[9]=Math.round((p.yaw+Math.PI)*256/(2*Math.PI))&255;b[10]=Math.round(p.height/heightStep);return b;
 }
 function decode(raw){
  const b=raw instanceof ArrayBuffer?new Uint8Array(raw):ArrayBuffer.isView(raw)?new Uint8Array(raw.buffer,raw.byteOffset,raw.byteLength):null;
  if(!b||b.length!==11||(b[0]&~allowed)||!ANIM[(b[0]>>slotBits)&7])throw Error('Datagrama inválido');
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength),position=[3,5,7].map(i=>d.getInt16(i,true)*step),height=b[10]*heightStep;
  if(position.some(x=>Math.abs(x)>limit)||height<.2||height>4)throw Error('Datagrama fora dos limites');
  return {slot:b[0]&mask,seq:d.getUint16(1,true),checkpoint:!!(b[0]&flag),pose:{position,yaw:b[9]*2*Math.PI/256-Math.PI,height,animation:ANIM[(b[0]>>slotBits)&7]}};
 }
 return {encode,decode};
}
export const codec=makeCodec();
