import * as THREE from "three";

const PALETTES = Object.freeze({
  "studio-blue": Object.freeze({
    room: 0x101826,
    floor: 0x18253a,
    ceiling: 0x263f61,
    key: 0xb9dcff,
    fill: 0x4f8fd8,
    rim: 0x8ce7ff
  }),
  "studio-neutral": Object.freeze({
    room: 0x24272b,
    floor: 0x34383d,
    ceiling: 0x5d6268,
    key: 0xffffff,
    fill: 0xb8c0ca,
    rim: 0xdce8f5
  }),
  "studio-warm": Object.freeze({
    room: 0x241914,
    floor: 0x3b2a20,
    ceiling: 0x6a4932,
    key: 0xffe2bd,
    fill: 0xd9864d,
    rim: 0xffc98b
  })
});

export function createViewerEnvironmentTexture(
  renderer,
  preset = "studio-blue"
) {
  if (preset === "outdoor-valley") return createOutdoorValleyEnvironment(renderer);
  const palette = PALETTES[preset] ?? PALETTES["studio-blue"];
  const scene = new THREE.Scene();
  const resources = [];

  const room = new THREE.Mesh(
    new THREE.BoxGeometry(24, 16, 24),
    new THREE.MeshBasicMaterial({
      color: palette.room,
      side: THREE.BackSide
    })
  );
  resources.push(room.geometry, room.material);
  scene.add(room);

  addPanel(scene, resources, {
    color: palette.floor,
    size: [18, 12],
    position: [0, -7.8, 0],
    rotation: [-Math.PI / 2, 0, 0]
  });
  addPanel(scene, resources, {
    color: palette.ceiling,
    size: [16, 10],
    position: [0, 7.7, 0],
    rotation: [Math.PI / 2, 0, 0]
  });
  addPanel(scene, resources, {
    color: palette.key,
    size: [5, 10],
    position: [-8.5, 1.5, -2],
    rotation: [0, Math.PI / 2, 0]
  });
  addPanel(scene, resources, {
    color: palette.fill,
    size: [4, 7],
    position: [7.5, -1, 3],
    rotation: [0, -Math.PI / 2, 0]
  });
  addPanel(scene, resources, {
    color: palette.rim,
    size: [7, 3],
    position: [0, 3, -9],
    rotation: [0, 0, 0]
  });

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.04, 0.1, 100);
  pmrem.dispose();
  for (const resource of resources) resource.dispose?.();
  scene.clear();
  return target;
}

function addPanel(scene, resources, {
  color,
  size,
  position,
  rotation
}) {
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(size[0], size[1]),
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      toneMapped: false
    })
  );
  panel.position.fromArray(position);
  panel.rotation.fromArray(rotation);
  resources.push(panel.geometry, panel.material);
  scene.add(panel);
}

// Static equirectangular horizon, shared by background and lighting through the existing PMREM owner.
function createOutdoorValleyEnvironment(renderer) {
  const width=512,height=256, data=new Uint8Array(width*height*4);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const az=2*Math.PI*(x+.5)/width, el=Math.PI*((y+.5)/height-.5);
    const h=Math.sin(el), ridge=.035+.037*Math.sin(az*3+.5)+.018*Math.sin(az*7+1.7)+.009*Math.cos(az*13);
    let c=mix([207,221,225],[60,118,179],smooth(0,1,h));
    const cloud= smooth(.42,.78,.52*Math.sin(az*5+7*h)+.28*Math.sin(az*11-13*h)+.20*Math.sin(az*19+21*h))*smooth(.08,.19,h)*(1-smooth(.38,.72,h));
    c=mix(c,[238,242,236],cloud*.68);
    const sun=Math.max(0,Math.cos(el)*Math.cos(.48)*Math.cos(az-1.4)+h*Math.sin(.48));
    c=mix(c,[255,244,210],Math.pow(sun,110)*.72);
    if(h<ridge)c=mix([62,78,61],[132,155,140],smooth(-.18,ridge,h));
    const i=(y*width+x)*4;data.set([...c.map(v=>Math.round(v)),255],i);
  }
  const texture=new THREE.DataTexture(data,width,height,THREE.RGBAFormat);
  texture.colorSpace=THREE.SRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;
  texture.needsUpdate=true;const pmrem=new THREE.PMREMGenerator(renderer);
  try{return pmrem.fromEquirectangular(texture);}finally{pmrem.dispose();texture.dispose();}
}
