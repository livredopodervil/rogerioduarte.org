/* Retícula AM: o tom determina a área coberta, não a opacidade de uma textura. */
(()=>{'use strict';
 const observer = new IntersectionObserver(entries=>{
  for(const e of entries){if(e.isIntersecting){render(e.target);observer.unobserve(e.target);}}
 },{rootMargin:'160px'});
 function render(holder){
  const img=holder.querySelector('img');
  if(!img.complete){img.addEventListener('load',()=>render(holder),{once:true});return;}
  if(!img.naturalWidth)return;
  const rect=holder.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const width=Math.round(rect.width),height=Math.round(rect.height);
  const ratio=Math.min(devicePixelRatio||1,2);
  const sample=document.createElement('canvas');sample.width=width;sample.height=height;
  const s=sample.getContext('2d',{willReadFrequently:true});
  // Mesmo enquadramento object-fit:cover da fotografia original.
  const scale=Math.max(width/img.naturalWidth,height/img.naturalHeight);
  const sw=width/scale,sh=height/scale;
  s.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)*.4,sw,sh,0,0,width,height);
  const pixels=s.getImageData(0,0,width,height).data;
  const canvas=holder.querySelector('canvas')||document.createElement('canvas');
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  canvas.setAttribute('aria-hidden','true');const c=canvas.getContext('2d');c.scale(ratio,ratio);
  c.fillStyle=holder.dataset.paper||'#f6f0df';c.fillRect(0,0,width,height);
  c.fillStyle=holder.dataset.ink||'#111110';
  const pitch=Number(holder.dataset.pitch)||6;
  // Grade a 45°; pontos crescem até se unir, preservando as sombras profundas.
  const a=Math.PI/4,cos=Math.cos(a),sin=Math.sin(a),extent=Math.hypot(width,height);
  for(let v=-extent;v<extent;v+=pitch){for(let u=-extent;u<extent;u+=pitch){
   const x=u*cos-v*sin,y=u*sin+v*cos;if(x<-pitch||y<-pitch||x>=width+pitch||y>=height+pitch)continue;
   let sum=0,n=0;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const px=Math.max(0,Math.min(width-1,Math.round(x+dx*pitch/4)));
    const py=Math.max(0,Math.min(height-1,Math.round(y+dy*pitch/4)));
    const i=(py*width+px)*4;sum+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];n++;
   }
   const coverage=Math.max(0,Math.min(1,(1-sum/(n*255)-.025)/.95));
   // A área de interseção de um círculo e sua célula equivale ao tom desejado.
   // Nas sombras os discos se unem e deixam pequenos vazios de papel.
   // LUT numérica cobre de 0 a 100%, inclusive a coalescência dos pontos.
   const r=radius(coverage)*pitch;
   if(r>.025){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
  }}
  holder.appendChild(canvas);holder.dataset.rendered='true';
  holder.setAttribute('role','img');holder.setAttribute('aria-label',img.alt);
 }
 // Cobertura exata da célula quadrada por disco central (AM de ponto redondo).
 function coverage(r){
  if(r<=.5)return Math.PI*r*r;
  if(r>=Math.SQRT1_2)return 1;
  return Math.PI*r*r-4*(r*r*Math.acos(.5/r)-.5*Math.sqrt(r*r-.25));
 }
 const radii=Array.from({length:1001},(_,i)=>{
  let lo=0,hi=Math.SQRT1_2;
  for(let j=0;j<18;j++){const mid=(lo+hi)/2;if(coverage(mid)<i/1000)lo=mid;else hi=mid;}
  return (lo+hi)/2;
 });
 function radius(t){return radii[Math.round(t*1000)];}
 document.querySelectorAll('[data-halftone]').forEach(h=>observer.observe(h));
 let timeout;window.addEventListener('resize',()=>{
  clearTimeout(timeout);timeout=setTimeout(()=>document.querySelectorAll('[data-halftone][data-rendered]').forEach(render),180);
 });
 document.querySelectorAll('[data-load-frame]').forEach(button=>button.addEventListener('click',()=>{
  const frame=document.createElement('iframe');frame.src=button.dataset.loadFrame;
  frame.title=button.dataset.title;frame.loading='lazy';frame.allowFullscreen=true;
  frame.className='rd-studio-iframe';button.closest('.embed-launch').replaceWith(frame);
 }));
})();
