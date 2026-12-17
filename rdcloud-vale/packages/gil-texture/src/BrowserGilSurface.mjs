// SpatialSeed — browser resource adapter; reuses the host Three.js instance.
export function browserGilSurface(THREE, doc=globalThis.document){
  return {
    createSurface(width,height){const canvas=doc.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas 2D unavailable');const texture=new THREE.CanvasTexture(canvas);if(THREE.SRGBColorSpace)texture.colorSpace=THREE.SRGBColorSpace;return {canvas,ctx,texture,dispose(){texture.dispose();canvas.width=canvas.height=0;}};},
    snapshotFrame(surface){return new Promise(resolve=>surface.canvas.toBlob(resolve,'image/webp',0.95));},
    async restoreFrame(surface,blob,{isAlive}){
      const url=URL.createObjectURL(blob);try{const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('GIL cached frame decode failed'));image.src=url;});if(isAlive()){surface.ctx.clearRect(0,0,surface.canvas.width,surface.canvas.height);surface.ctx.drawImage(image,0,0,surface.canvas.width,surface.canvas.height);}}finally{URL.revokeObjectURL(url);}
    },
    async rasterize(surface,svg,{opaque,width,height,isAlive}){
      const parsed=new DOMParser().parseFromString(svg,'image/svg+xml');const root=parsed.documentElement;
      if(root.localName!=='svg'||parsed.querySelector('parsererror'))throw Error('Invalid GIL SVG');
      // Same background convention as SVG Studio gil-native.mjs.
      if(!opaque&&root.firstElementChild?.localName==='rect')root.firstElementChild.remove();
      root.setAttribute('width',String(width));root.setAttribute('height',String(height));
      const blob=new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml;charset=utf-8'});
      const url=URL.createObjectURL(blob);try{const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('GIL SVG rasterization failed'));image.src=url;});if(isAlive()){surface.ctx.clearRect(0,0,width,height);surface.ctx.drawImage(image,0,0,width,height);}}finally{URL.revokeObjectURL(url);}
    }
  };
}
