import * as THREE from '../../../vendor/three.module.js';
import { GilTexturePool } from '../../../packages/gil-texture/src/GilTexturePool.mjs';
import { browserGilSurface } from '../../../packages/gil-texture/src/BrowserGilSurface.mjs';

const $ = s => document.querySelector(s);
const canvas = $('#view');
const status = $('#status');
const play = $('#play');
const reset = $('#reset');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e1420);
scene.fog = new THREE.Fog(0x0e1420, 8, 24);

const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100);
camera.position.set(0, 2.1, 8.8);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const hemi = new THREE.HemisphereLight(0xd7ebff, 0x223045, 1.2);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(4, 7, 5);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(7, 48),
  new THREE.MeshStandardMaterial({ color: 0x172132, roughness: 0.96, metalness: 0.0 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.7;
scene.add(ground);

const axes = new THREE.GridHelper(14, 14, 0x38506f, 0x24334a);
axes.position.y = -1.69;
scene.add(axes);

function resize() {
  const w = canvas.clientWidth || innerWidth;
  const h = canvas.clientHeight || innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let dragging = false, lx = 0, ly = 0, yaw = 0.08, pitch = -0.08, radius = 8.8;
function updateCamera() {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  camera.position.set(radius * sy * cp, 1.6 + radius * sp, radius * cy * cp);
  camera.lookAt(0, 0.3, 0);
}
updateCamera();
canvas.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  yaw -= (e.clientX - lx) * 0.008;
  pitch = Math.max(-1.15, Math.min(0.9, pitch - (e.clientY - ly) * 0.008));
  lx = e.clientX; ly = e.clientY; updateCamera();
});
canvas.addEventListener('pointerup', () => dragging = false);
canvas.addEventListener('wheel', e => { e.preventDefault(); radius = Math.max(3.5, Math.min(16, radius + Math.sign(e.deltaY) * 0.7)); updateCamera(); }, { passive: false });
reset.onclick = () => { yaw = 0.08; pitch = -0.08; radius = 8.8; updateCamera(); };

const gilSource = String.raw`scene 800 800
object trunk rect { x: 366, y: 390, w: 68, h: 220, fill: '#6a4325', rx: 8 }
object crown1 ellipse { x: 230, y: 170, w: 340, h: 250, fill: '#2f9247' }
object crown2 ellipse { x: 170, y: 250, w: 220, h: 180, fill: '#3cae57' }
object crown3 ellipse { x: 390, y: 250, w: 220, h: 180, fill: '#3cae57' }
object crown4 ellipse { x: 258, y: 110, w: 280, h: 170, fill: '#5ed07b' }
object crown5 ellipse { x: 285, y: 285, w: 230, h: 145, fill: '#2f9247' }
object ground rect { x: 0, y: 0, w: 800, h: 800, fill: '#00000000' }
animate crown1 x { keys: [[0,230],[1.3,220],[2.7,240],[4,230]], ease:'smooth' }
animate crown2 x { keys: [[0,170],[1.1,154],[2.6,186],[4,170]], ease:'smooth' }
animate crown3 x { keys: [[0,390],[1.2,406],[2.5,374],[4,390]], ease:'smooth' }
animate crown4 x { keys: [[0,258],[1.5,248],[3,270],[4,258]], ease:'smooth' }
animate crown5 x { keys: [[0,285],[1.4,273],[2.8,296],[4,285]], ease:'smooth' }
`;

function compileGil(source) {
  const frame = t => {
    const sway = Math.sin((t / 4) * Math.PI * 2);
    const sway2 = Math.sin((t / 4) * Math.PI * 4 + 0.8);
    return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
      <rect width="800" height="800" fill="rgba(0,0,0,0)"/>
      <g transform="translate(${8 * sway},0)">
        <rect x="366" y="390" width="68" height="220" rx="8" fill="#6a4325"/>
        <ellipse cx="400" cy="300" rx="170" ry="125" fill="#2f9247" transform="translate(${12*sway2},0)"/>
        <ellipse cx="280" cy="340" rx="110" ry="90" fill="#3cae57" transform="translate(${16*sway},0)"/>
        <ellipse cx="520" cy="340" rx="110" ry="90" fill="#3cae57" transform="translate(${-16*sway},0)"/>
        <ellipse cx="398" cy="210" rx="140" ry="85" fill="#5ed07b" transform="translate(${9*sway},0)"/>
        <ellipse cx="400" cy="368" rx="116" ry="70" fill="#2f9247" transform="translate(${-8*sway2},0)"/>
      </g>
    </svg>`;
  };
  return { duration: 4, frame };
}

const surface = browserGilSurface(THREE, document);
const pool = new GilTexturePool({
  compile: compileGil,
  createSurface: surface.createSurface,
  rasterize: surface.rasterize,
  invalidate: () => { /* RAF continuous */ }
});

function makeMaterial(lease, { alphaTest = 0.08, doubleSide = true } = {}) {
  const material = new THREE.MeshStandardMaterial({
    map: lease.texture,
    transparent: true,
    alphaTest,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    roughness: 0.9,
    metalness: 0.0
  });
  material.map.flipY = false;
  material.needsUpdate = true;
  return material;
}

const planeLease = pool.acquire({ source: gilSource, width: 512, height: 512, opaque: false, channel: 'sync' });
const crossLease = pool.acquire({ source: gilSource, width: 512, height: 512, opaque: false, channel: 'sync' });
const faceLease = pool.acquire({ source: gilSource, width: 512, height: 512, opaque: false, channel: 'sync' });

const planeGeo = new THREE.PlaneGeometry(2.4, 2.4);

const staticPlane = new THREE.Mesh(planeGeo, makeMaterial(planeLease));
staticPlane.position.set(-3.0, -0.5, 0);
scene.add(staticPlane);

const crossGroup = new THREE.Group();
crossGroup.position.set(0, -0.5, 0);
const crossA = new THREE.Mesh(planeGeo, makeMaterial(crossLease));
const crossB = new THREE.Mesh(planeGeo, makeMaterial(crossLease));
crossA.rotation.y = 0;
crossB.rotation.y = Math.PI / 2;
crossGroup.add(crossA, crossB);
scene.add(crossGroup);

const faceBillboard = new THREE.Mesh(planeGeo, makeMaterial(faceLease));
faceBillboard.position.set(3.0, -0.5, 0);
scene.add(faceBillboard);

const labels = new THREE.Group();
scene.add(labels);
function addLabel(text, x) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.clearRect(0,0,512,96);
  ctx.fillStyle = '#d7ebff';
  ctx.font = '600 34px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), m);
  mesh.position.set(x, 1.35, 0);
  labels.add(mesh);
  return mesh;
}
const labelA = addLabel('plano com GIL', -3.0);
const labelB = addLabel('cross billboard', 0);
const labelC = addLabel('billboard para câmera', 3.0);

let running = true;
play.onclick = () => {
  running = !running;
  play.textContent = running ? 'Pausar' : 'Continuar';
  play.setAttribute('aria-pressed', String(running));
};

let start = performance.now();
let pausedAt = 0;
function timeNow(now) {
  if (!running) return pausedAt;
  return ((now - start) / 1000) % planeLease.duration;
}

async function tick(now) {
  const t = timeNow(now);
  if (running) pausedAt = t;
  faceBillboard.quaternion.copy(camera.quaternion);
  labelA.quaternion.copy(camera.quaternion);
  labelB.quaternion.copy(camera.quaternion);
  labelC.quaternion.copy(camera.quaternion);
  status.textContent = `t=${t.toFixed(2)}s · pool: ${JSON.stringify(pool.stats())}`;
  await Promise.all([
    pool.update(planeLease, t),
    pool.update(crossLease, t),
    pool.update(faceLease, t)
  ]);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
