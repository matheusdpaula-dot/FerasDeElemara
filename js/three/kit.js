// Ferramentas comuns dos modelos 3D: montagem de peças coloridas num só desenho (poucas chamadas à placa de
// vídeo) e materiais compartilhados.
import * as THREE from '../vendor/three.min.js';
import { skinMaterial, FUR_SHELLS } from './skin.js';

export { THREE };

const tmpColor = new THREE.Color();

/**
 * Montador de modelo. Cada peça vai para um "balde" (std: fosco, gloss: brilhante, glow: brilha sozinho),
 * já posicionada e pintada; no fim, cada balde vira uma malha só.
 */
export class Builder {
  constructor() {
    this.parts = { std: [], gloss: [], glow: [], clear: [] };
    this.main = this.parts;
    /** Peças móveis (patas, asas, cauda): nome → { pivot, parts }. Ver group(). */
    this.groups = {};
    /** Pele das peças foscas que vierem a seguir (null = lisa comum). Ver skin.js. */
    this.skin = null;
  }

  /** geo: geometria (será clonada); color: '#hex'; m: Matrix4 (ou objeto {p:[x,y,z], r:[x,y,z], s:[x,y,z]}). */
  add(geo, color, m, bucket = 'std') {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m instanceof THREE.Matrix4 ? m : mat(m));
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    tmpColor.set(color);
    tmpColor.convertSRGBToLinear();
    for (let i = 0; i < n; i++) {
      col[i * 3] = tmpColor.r;
      col[i * 3 + 1] = tmpColor.g;
      col[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
    if (bucket === 'std' && this.skin && !LOW) bucket = 'skin:' + this.skin;
    (this.parts[bucket] ||= []).push(g);
    return g;
  }

  /** Tudo o que fn() acrescentar vira uma peça móvel com esse nome, que gira em torno de pivot. */
  group(name, pivot, fn) {
    const prev = this.parts;
    const g = (this.groups[name] ||= { pivot, parts: {} });
    this.parts = g.parts;
    try {
      fn();
    } finally {
      this.parts = prev;
    }
  }

  meshes(parts, into) {
    for (const [bucket, list] of Object.entries(parts)) {
      if (!list.length) continue;
      const geo = merge(list);
      const skin = bucket.startsWith('skin:') ? bucket.slice(5) : null;
      const mesh = new THREE.Mesh(geo, skin ? skinMaterial(skin) : MATS[bucket]());
      mesh.castShadow = bucket !== 'glow' && bucket !== 'clear';
      into.add(mesh);
      // pelo: camadas de fios por cima do corpo
      if (skin === 'fur') for (let k = 1; k <= FUR_SHELLS; k++) into.add(new THREE.Mesh(geo, skinMaterial('fur', k)));
    }
  }

  build() {
    const group = new THREE.Group();
    this.meshes(this.main, group);
    const anim = {};
    for (const [name, g] of Object.entries(this.groups)) {
      // a peça gira em volta do pivô; a malha fica no lugar original (a textura da pele não escorrega)
      const piv = new THREE.Group();
      piv.position.set(...g.pivot);
      piv.name = name;
      const inner = new THREE.Group();
      inner.position.set(-g.pivot[0], -g.pivot[1], -g.pivot[2]);
      this.meshes(g.parts, inner);
      piv.add(inner);
      group.add(piv);
      anim[name] = piv;
    }
    group.userData.anim = anim;
    return group;
  }
}

/** Junta geometrias sem índice que têm position, normal e color. */
export function merge(list) {
  let total = 0;
  for (const g of list) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
/** Matriz a partir de posição, rotação (radianos, ordem XYZ) e escala. */
export function mat({ p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  _e.set(r[0], r[1], r[2]);
  _q.setFromEuler(_e);
  const sc = typeof s === 'number' ? [s, s, s] : s;
  return new THREE.Matrix4().compose(new THREE.Vector3(...p), _q, new THREE.Vector3(...sc));
}

/** Matriz que leva o eixo Y da peça a apontar de a para b (para cilindros/cones entre dois pontos). */
export function between(a, b, rx = 1, rz = rx) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const len = d.length() || 0.0001;
  _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return _m.clone().compose(A.clone().add(B).multiplyScalar(0.5), _q.clone(), new THREE.Vector3(rx, len, rz));
}

// geometrias base (unitárias) reaproveitadas
export const GEO = {
  sphere: new THREE.SphereGeometry(1, 28, 20),
  sphereLo: new THREE.SphereGeometry(1, 14, 10),
  hemi: new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  cone: new THREE.ConeGeometry(1, 1, 18),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(1, 0.12, 10, 36),
  octa: new THREE.OctahedronGeometry(1, 0),
  ico: new THREE.IcosahedronGeometry(1, 1),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  capsule: new THREE.CapsuleGeometry(0.5, 1, 8, 16),
};

// versões com menos polígonos, para o que aparece pequeno no mapa (na batalha e nos menus vale a versão cheia)
const GEO_LOW = {
  sphere: new THREE.SphereGeometry(1, 14, 10),
  sphereLo: new THREE.SphereGeometry(1, 8, 6),
  hemi: new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 8),
  torus: new THREE.TorusGeometry(1, 0.12, 6, 18),
  capsule: new THREE.CapsuleGeometry(0.5, 1, 3, 8),
};
const GEO_HIGH = { ...GEO };

/** Monta modelos com a versão leve das formas básicas. */
let LOW = false;
export function lowDetail(fn) {
  Object.assign(GEO, GEO_LOW);
  LOW = true;
  try {
    return fn();
  } finally {
    Object.assign(GEO, GEO_HIGH);
    LOW = false;
  }
}

/** Caixa arredondada simples (cantos suaves), útil para golens e móveis. */
export function roundedBox(w, h, d, r = 0.12, seg = 3) {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  const hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = new THREE.Vector3(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z)));
    const dir = v.clone().sub(c);
    if (dir.lengthSq() > 0) v.copy(c.add(dir.normalize().multiplyScalar(r)));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Forma plana extrudada (estrela, raio, engrenagem…). pts: [[x,y]…] */
export function extruded(pts, depth = 0.1, bevel = 0.02) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function starPts(n = 5, r1 = 1, r2 = 0.45) {
  const out = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? r2 : r1;
    out.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return out;
}

export function gearPts(teeth = 8, r1 = 1, r2 = 0.78) {
  const out = [];
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? r1 : r2;
    out.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return out;
}

export const BOLT_PTS = [[0, 1], [-0.45, 0.05], [-0.05, 0.08], [-0.3, -1], [0.45, 0.15], [0.05, 0.12], [0.3, 1]];

// materiais (um de cada tipo para tudo)
let _mats = null;
function mats() {
  if (_mats) return _mats;
  _mats = {
    std: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02 }),
    gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.08 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    clear: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }),
  };
  return _mats;
}
const MATS = { std: () => mats().std, gloss: () => mats().gloss, glow: () => mats().glow, clear: () => mats().clear };

/** Mistura de cores '#rrggbb'. */
export function mix(a, b, t) {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  return '#' + ca.lerp(cb, t).getHexString();
}
export function lum(h) {
  const c = new THREE.Color(h);
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
}
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/** O WebGL funciona neste aparelho? */
let _gl = null;
export function webglOK() {
  if (_gl !== null) return _gl;
  try {
    const c = document.createElement('canvas');
    _gl = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    _gl = false;
  }
  return _gl;
}
