// Estúdio de retratos: um único renderizador 3D, fora da tela, que fotografa feras e pessoas e devolve imagens
// (data URL) para a batalha e os menus. Cada retrato é feito uma vez e guardado.
import { THREE } from './kit.js';
import { buildCreature, poseCreature } from './creature3d.js';
import { buildHuman } from './human3d.js';
import { SPECIES } from '../data/species.js';

let R = null;
const cache = new Map();

function studio() {
  if (R) return R;
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xf2f8ff, 0x9a8a78, 1.85));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfdcff, 1.3);
  rim.position.set(-4, 3, -3);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe6c4, 0.9);
  fill.position.set(-2, 1, 4);
  scene.add(fill);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  R = { renderer, scene, camera };
  return R;
}

export function shoot(obj, size, { yaw = 0, pitch = 0.12, pad = 1.08, ground = true, frames = 0, pose = null } = {}) {
  const { renderer, scene, camera } = studio();
  renderer.setSize(size, size, false);
  const holder = new THREE.Group();
  holder.add(obj);
  obj.rotation.y = yaw;
  scene.add(holder);
  let shadow = null;
  const box = new THREE.Box3().setFromObject(obj);
  // quem voa fica enquadrado pelo próprio corpo (antes, o chão lá embaixo deixava a fera minúscula)
  const flying = obj.userData && obj.userData.float && box.min.y > 0.3;
  if (ground && !flying) box.min.y = Math.min(box.min.y, 0);
  const ctr = box.getCenter(new THREE.Vector3());
  const sz = box.getSize(new THREE.Vector3());
  if (ground) {
    shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(ctr.x, Math.max(0.001, box.min.y - 0.002), ctr.z);
    shadow.scale.set(Math.max(sz.x, sz.z) * 0.55, Math.max(sz.x, sz.z) * 0.4, 1);
    if (box.min.y > 0.15) {
      shadow.position.y = 0.001;
      shadow.material.opacity = 0.14;
    }
    holder.add(shadow);
  }
  // enquadra: a fera ocupa a parte de baixo da imagem (pés perto da base, como no desenho 2D)
  const radius = Math.max(sz.y * 0.62, sz.x * 0.55, sz.z * 0.55) * pad;
  const dist = radius / Math.tan((camera.fov * Math.PI) / 360);
  const target = new THREE.Vector3(ctr.x, ctr.y + sz.y * 0.04, ctr.z);
  camera.position.set(target.x, target.y + Math.sin(pitch) * dist, target.z + Math.cos(pitch) * dist);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  let url;
  if (frames > 1 && pose) {
    // tira uma foto por quadro da animação e junta numa tira (a batalha passa os quadros em sequência)
    const strip = document.createElement('canvas');
    strip.width = size * frames;
    strip.height = size;
    const g2 = strip.getContext('2d');
    for (let k = 0; k < frames; k++) {
      pose(k / frames);
      renderer.render(scene, camera);
      g2.drawImage(renderer.domElement, k * size, 0, size, size);
    }
    url = strip.toDataURL('image/png');
  } else {
    renderer.render(scene, camera);
    url = renderer.domElement.toDataURL('image/png');
  }
  scene.remove(holder);
  holder.traverse((o) => {
    if (o.geometry && o !== obj) o.geometry.dispose?.();
  });
  return url;
}

/** Retrato de uma fera. back: de costas/espelhada (a fera do jogador, olhando para a direita). */
export function creaturePortrait(speciesId, { back = false, shiny = false, size = 320 } = {}) {
  const key = `c|${speciesId}|${back ? 1 : 0}|${shiny ? 1 : 0}|${size}`;
  if (cache.has(key)) return cache.get(key);
  const model = buildCreature(speciesId, { shiny });
  // de frente: olha para a esquerda e um pouco para a câmera; de costas: para a direita, mostrando as costas
  const yaw = back ? 0.62 : -(Math.PI - 0.62);
  const sp = SPECIES[speciesId];
  const g = sp ? (sp.legendary ? 1.05 : sp.growth) : 1;
  const url = shoot(model, size, { yaw, pitch: back ? 0.22 : 0.14, pad: 1.6 - 0.52 * g });
  model.traverse((o) => o.geometry && o.geometry.dispose());
  cache.set(key, url);
  return url;
}

/** Quantos quadros tem a batida de asas desta espécie (0 = não bate asas). */
export const FLAP_FRAMES = 8;
const flapCache = new Map();
export function flaps(speciesId) {
  if (!flapCache.has(speciesId)) {
    const m = buildCreature(speciesId);
    flapCache.set(speciesId, m.userData.slither ? 'snake' : m.userData.flap ? (m.userData.bugWings ? 'bug' : 'bird') : null);
    m.traverse((o) => o.geometry && o.geometry.dispose());
  }
  return flapCache.get(speciesId);
}

/** Tira com os quadros da batida de asas (mesmo enquadramento do retrato parado). */
export function creatureFlapStrip(speciesId, { back = false, shiny = false, size = 320 } = {}) {
  const key = `f|${speciesId}|${back ? 1 : 0}|${shiny ? 1 : 0}|${size}`;
  if (cache.has(key)) return cache.get(key);
  const model = buildCreature(speciesId, { shiny });
  const yaw = back ? 0.62 : -(Math.PI - 0.62);
  const sp = SPECIES[speciesId];
  const g = sp ? (sp.legendary ? 1.05 : sp.growth) : 1;
  const url = shoot(model, size, {
    yaw, pitch: back ? 0.22 : 0.14, pad: (1.6 - 0.52 * g) * 1.08, frames: FLAP_FRAMES,
    pose: (f) => poseCreature(model, model.userData.slither ? { slither: f * Math.PI * 2 } : { flap: f * Math.PI * 2 }),
  });
  model.traverse((o) => o.geometry && o.geometry.dispose());
  cache.set(key, url);
  return url;
}

/** Retrato de uma pessoa (domador), de frente ou de costas. */
export function humanPortrait(look, { back = false, size = 256 } = {}) {
  const key = `h|${look}|${back ? 1 : 0}|${size}`;
  if (cache.has(key)) return cache.get(key);
  const model = buildHuman(look);
  const url = shoot(model, size, { yaw: back ? Math.PI + 0.45 : 0.4, pitch: 0.1, pad: 1.0 });
  cache.set(key, url);
  return url;
}
