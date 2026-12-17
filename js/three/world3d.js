// O mundo em 3D. Lê o mesmo mapa de texto do jogo e monta: chão com as texturas dos ladrilhos, árvores, pedras,
// casas com telhado, água, grama alta que balança, móveis, pessoas, feras lendárias e itens. A lógica do jogo
// continua toda em World (world.js); aqui é só o desenho. 1 ladrilho = 1 unidade; o mapa (x, y) vira (x, z).
import { THREE, Builder, GEO, mat, between, roundedBox, extruded, starPts, mix, hash, lowDetail } from './kit.js';
import { TS, LEGEND, tileSource } from '../art/tiles.js';
import { MAPS } from '../world/maps.js';
import { buildHuman, poseHuman } from './human3d.js';
import { buildCreature, poseCreature } from './creature3d.js';
import { SQ_BY_ID } from '../data/sidequests.js';
import { RODS } from '../data/rods.js';
import { buildHDAtlas } from './hdtiles.js';

const DXY = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const ROD_HAND = [0.15, 0.66, 0.24];
const ROD_TIP = [0.1, 1.85, 0.95];

const OUT = '#1d1b2e';
const TRUNK = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
const ICO0 = new THREE.IcosahedronGeometry(1, 0);
const DIR_YAW = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };
const TRUNK_TAPER = new THREE.CylinderGeometry(0.62, 1, 1, 7, 3, true);
const PINE_CONE = new THREE.ConeGeometry(1, 1, 9, 2, true);
const ROCK_GEO = new THREE.IcosahedronGeometry(1, 1);

/** Ruído 3D barato (determinístico pela posição: vértices iguais andam igual, sem rachar a malha). */
function n3(x, y, z) {
  return Math.sin(x * 5.3 + Math.sin(z * 3.1)) * Math.sin(y * 4.7 + Math.sin(x * 2.3)) * Math.sin(z * 6.1 + Math.sin(y * 2.9));
}
/**
 * Deixa a natureza menos “geométrica”: copa e pedra com volumes irregulares e sombra por baixo/por dentro
 * (oclusão nas cores dos vértices), lâminas de grama escuras na base e claras na ponta.
 */
function shapeNature(geo, kind) {
  const pos = geo.attributes.position;
  const col = geo.attributes.color;
  if (!pos || !col) return;
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const h = Math.max(0.01, bb.max.y - bb.min.y);
  const cx = (bb.min.x + bb.max.x) / 2;
  const cz = (bb.min.z + bb.max.z) / 2;
  const nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = col.getX(i);
    const g = col.getY(i);
    const b = col.getZ(i);
    const brown = r > g * 1.05; // tronco/galho
    let k = 1;
    if (kind === 'grass') k = 0.45 + 0.75 * Math.min(1, (y - bb.min.y) / h);
    else if (kind === 'boulder' || kind === 'caverock' || kind === 'lavarock') {
      const d = n3(x * 2.2, y * 2.2, z * 2.2) * 0.05 + n3(x * 6, y * 6, z * 6) * 0.018;
      x += nor.getX(i) * d;
      y += nor.getY(i) * d;
      z += nor.getZ(i) * d;
      k = (0.62 + 0.45 * ((y - bb.min.y) / h)) * (0.92 + n3(x * 9, y * 9, z * 9) * 0.1);
    } else if (!brown) {
      // copa: incha e afunda em tufos; mais escura embaixo e no miolo
      const d = n3(x * 3.4, y * 3.4, z * 3.4) * 0.06 + n3(x * 8.5, y * 8.5, z * 8.5) * 0.025;
      x += nor.getX(i) * d;
      y += nor.getY(i) * d;
      z += nor.getZ(i) * d;
      const up = (y - bb.min.y) / h;
      const out = Math.min(1, Math.hypot(x - cx, z - cz) / 0.45);
      k = (0.5 + 0.55 * up) * (0.78 + 0.3 * out) * (1 + d * 2.2);
    } else k = 0.7 + 0.4 * ((y - bb.min.y) / h);
    pos.setXYZ(i, x, y, z);
    col.setXYZ(i, r * k, g * k, b * k);
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  geo.computeBoundingSphere();
}

// altura das caixas (ladrilhos que viram blocos)
const BOX_H = { cliff: 0.95, cavewall: 1.45, iwall: 1.55, wall: 1.3, window: 1.3, counter: 0.55, shelf: 1.15, table: 0.45, bed: 0.3, machine: 0.95, altar: 0.5, ledge: 0.22 };
// ladrilhos que viram modelos (o chão embaixo é o do redor)
const MODEL = new Set(['tree', 'pine', 'cactus', 'bush', 'boulder', 'caverock', 'lavarock', 'fence', 'sign', 'statue', 'grave', 'torch', 'pot']);
const TALL = { tall: '#3f9a3a', snowtall: '#dbe6f3', ashtall: '#6b605d', swamp: '#4f7f60', dune: '#d9bd78' };
const WALL_BASE = 1.3;

function fake(ch) {
  return { rows: [ch + ch, ch + ch], w: 2, h: 2 };
}

export class World3D {
  constructor(world, canvas, atlas) {
    this.w = world;
    this.canvas = canvas;
    this.atlas = atlas;
    const dpr = window.devicePixelRatio || 1;
    // em telas de alta densidade (iPhone) o serrilhado quase não aparece: dispensa o antisserrilhado, que pesa muito
    const r = new THREE.WebGLRenderer({ canvas, antialias: dpr < 2, alpha: false, stencil: false, powerPreference: 'high-performance' });
    // qualidade que se ajusta sozinha: começa na resolução máxima e baixa se o aparelho não der conta de 60 quadros
    this.maxPR = Math.min(dpr, 2);
    this.pr = this.maxPR;
    this.minPR = Math.min(this.maxPR, 0.75);
    this.capPR = this.maxPR;
    this.perf = { last: 0, acc: 0, n: 0, good: 0, bad: 0, capT: 0 };
    r.setPixelRatio(this.pr);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false; // a sombra só é refeita quando algo se mexe
    this.shadowDirty = true;
    this.shadowKey = '';
    this.r = r;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
    // texturas realistas em alta resolução (mesma grade da folha de pixel art)
    this.hd = buildHDAtlas(atlas);
    this.tex = new THREE.CanvasTexture(this.hd.canvas);
    this.tex.magFilter = THREE.LinearFilter;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
    // Lambert: mesma cara fosca, bem mais barato que o material físico
    this.tileMat = new THREE.MeshLambertMaterial({ map: this.tex, vertexColors: true });
    this.lamberts = new Map();
    this.stamp = 0;
    this._goal = new THREE.Vector3();
    this._v = new THREE.Vector3();
    this._ow = 240;
    this._oh = 176;
    this.proj = (wx, wy, h = 0) => {
      const v = this._v.set(wx / TS, h, wy / TS).project(this.camera);
      return [((v.x + 1) / 2) * this._ow, ((1 - v.y) / 2) * this._oh, v.z < 1];
    };
    this.uTime = { value: 0 };
    this.ents = new Map();
    this.items = new Map();
    this.mapGroup = null;
    this.mapId = null;
    this.frame = -1;
    this.camPos = new THREE.Vector3();
    this.camTarget = new THREE.Vector3();
    this.size = [0, 0];
    this.setupLights();
  }

  setupLights() {
    this.hemi = new THREE.HemisphereLight(0xe8f4ff, 0x7a8a5a, 1.5);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff4e0, 2.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera;
    sc.left = -13;
    sc.right = 13;
    sc.top = 13;
    sc.bottom = -13;
    sc.near = 1;
    sc.far = 40;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    // a lanterna só entra na cena quando acesa (cada luz presente pesa em todo o desenho)
    this.lamp = new THREE.PointLight(0xffd9a0, 0, 7, 1.6);
  }

  resize() {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    if (w === this.size[0] && h === this.size[1]) return;
    this.size = [w, h];
    this.r.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setPR(pr) {
    if (Math.abs(pr - this.pr) < 0.01) return;
    this.pr = pr;
    this.r.setPixelRatio(pr);
    this.size = [0, 0];
    this.resize();
  }

  /** Mede o tempo real entre quadros e ajusta a resolução: cai rápido quando pesa, sobe devagar quando sobra. */
  adapt(now) {
    const P = this.perf;
    const fdt = P.last ? (now - P.last) / 1000 : 0;
    P.last = now;
    if (fdt <= 0 || fdt > 0.25) return; // aba escondida, batalha, troca de mapa: não conta
    P.acc += fdt;
    P.n++;
    if (P.acc < 1.2) return;
    const avg = P.acc / P.n;
    P.acc = 0;
    P.n = 0;
    if (now > P.capT) this.capPR = this.maxPR;
    if (avg > 1 / 50) {
      P.good = 0;
      if (this.pr > this.minPR + 0.01) {
        // não volta a esse nível por um tempo (evita ficar oscilando)
        this.capPR = this.pr - 0.25;
        P.capT = now + 25000;
        this.setPR(Math.max(this.minPR, this.pr - (avg > 1 / 35 ? 0.5 : 0.25)));
      } else if (this.sun.castShadow && avg > 1 / 45 && ++P.bad >= 3) {
        this.sun.castShadow = false; // último recurso (lento mesmo na menor resolução): sem sombras
      }
    } else if (avg < 1 / 57) {
      P.bad = 0;
      if (++P.good >= 4 && this.pr < Math.min(this.maxPR, this.capPR) - 0.01) {
        P.good = 0;
        this.setPR(Math.min(this.maxPR, this.capPR, this.pr + 0.25));
      }
    }
  }

  /** Versão Lambert (mais barata) de um material do kit, para os objetos do cenário. */
  lambert(mtl) {
    if (!mtl || mtl.isMeshLambertMaterial || mtl.isMeshBasicMaterial || mtl.transparent) return mtl;
    let l = this.lamberts.get(mtl);
    if (!l) {
      l = new THREE.MeshLambertMaterial({ vertexColors: mtl.vertexColors, color: mtl.color, emissive: mtl.emissive, emissiveIntensity: mtl.emissiveIntensity });
      l.userData.shared = true;
      this.lamberts.set(mtl, l);
    }
    return l;
  }

  // ------------------------------------------------------------------------------------------- montagem do mapa

  charAt(m, x, y) {
    if (x >= 0 && y >= 0 && x < m.w && y < m.h) return m.rows[y][x];
    return m.border || null;
  }

  /** Chão que fica embaixo de um modelo: o ladrilho andável mais comum em volta. */
  baseChar(m, x, y) {
    const count = {};
    for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const c = this.charAt(m, x + dx, y + dy);
      const d = c && LEGEND[c];
      if (d && d.walk && !d.door && !d.enc && d.tile !== 'bridge') count[c] = (count[c] || 0) + 1;
    }
    const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    if (best) return best[0];
    return m.ground || (m.interior ? '_' : '.');
  }

  build(m) {
    if (this.mapGroup) {
      this.scene.remove(this.mapGroup);
      this.mapGroup.traverse((o) => {
        if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
        if (o.material && o.material.userData.own) {
          if (o.material.map && o.material.map !== this.tex) o.material.map.dispose();
          o.material.dispose();
        }
      });
    }
    for (const o of this.ents.values()) {
      this.scene.remove(o.obj);
      if (o.line) this.scene.remove(o.line, o.bobber);
    }
    this.ents.clear();
    for (const o of this.items.values()) this.scene.remove(o);
    this.items.clear();
    this.mapId = m.id;
    this.map = m;
    const G = new THREE.Group();
    this.mapGroup = G;
    const indoor = !m.border && m.w <= 16 && m.h <= 14 && /[_\-@X]/.test(m.rows.join(''));
    this.indoor = indoor;
    const snowy = /[*%i]/.test(m.rows.join(''));
    const margin = m.border ? 9 : 0;

    // quads do chão/blocos com textura do atlas
    const pos = [];
    const nor = [];
    const uv = [];
    const col = [];
    this.anim = [];
    const uvOf = (src) => this.hd.uv(src);
    // manchas grandes de luz e cor espalhadas pelo chão (quebram a repetição dos ladrilhos)
    const patch = (x, z) => {
      const n = Math.sin(x * 0.31 + Math.sin(z * 0.17) * 2.1) * Math.sin(z * 0.27 + Math.sin(x * 0.13) * 1.7);
      const n2 = Math.sin(x * 0.83 + z * 0.61) * Math.sin(z * 0.97 - x * 0.41);
      return 0.93 + n * 0.07 + n2 * 0.025;
    };
    // quad: 4 cantos (a,b,c,d em sentido anti-horário visto de fora), normal, uv do ladrilho, brilho
    // flat: chão e telhado (a textura fica “deitada” com o norte para cima, sem girar 90°)
    const PICK = [0, 1, 2, 0, 2, 3];
    const PICK_FLAT = [0, 3, 2, 0, 2, 1];
    const quad = (a, b, c, d, n, src, shade = 1, animSrc = null, flat = false) => {
      const start = uv.length;
      for (const p of [a, b, c, a, c, d]) pos.push(...p);
      for (let i = 0; i < 6; i++) nor.push(...n);
      const q = uvOf(src);
      const pick = flat ? PICK_FLAT : PICK;
      for (const k of pick) uv.push(q[k * 2], q[k * 2 + 1]);
      for (const p of [a, b, c, a, c, d]) {
        const k = shade * patch(p[0], p[2]);
        col.push(k, k * 1.005, k * 0.99);
      }
      if (animSrc) this.anim.push({ start, srcs: animSrc, pick });
    };
    const top = (x, y, h, src, shade = 1, anim = null) => quad([x, h, y], [x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y], [0, 1, 0], src, shade, anim, true);
    // faces laterais de um bloco de altura h0→h1 onde o vizinho é mais baixo
    const sides = (x, y, h0, h1, srcFront, srcSide, heightAt) => {
      const S = srcSide || srcFront;
      if (heightAt(x, y + 1) < h1 - 0.001) quad([x, h0, y + 1], [x + 1, h0, y + 1], [x + 1, h1, y + 1], [x, h1, y + 1], [0, 0, 1], srcFront, 0.92);
      if (heightAt(x, y - 1) < h1 - 0.001) quad([x + 1, h0, y], [x, h0, y], [x, h1, y], [x + 1, h1, y], [0, 0, -1], S, 0.6);
      if (heightAt(x - 1, y) < h1 - 0.001) quad([x, h0, y], [x, h0, y + 1], [x, h1, y + 1], [x, h1, y], [-1, 0, 0], S, 0.72);
      if (heightAt(x + 1, y) < h1 - 0.001) quad([x + 1, h0, y + 1], [x + 1, h0, y], [x + 1, h1, y], [x + 1, h1, y + 1], [1, 0, 0], S, 0.8);
    };

    // altura de cada ladrilho (para lados e telhados)
    const H = (x, y) => {
      const c = this.charAt(m, x, y);
      if (c == null) return -5;
      const d = LEGEND[c] || LEGEND['.'];
      if (d.water) return -0.14;
      if (d.tile === 'lava') return -0.1;
      if (d.roof) return WALL_BASE;
      if (BOX_H[d.tile] != null) return BOX_H[d.tile];
      if (!d.walk && !MODEL.has(d.tile) && !d.roof) return 1.0;
      return 0;
    };

    const B = new Builder(); // modelos únicos (cercas, placas, portas…)
    const inst = {}; // modelos repetidos: tipo → lista de matrizes
    const addInst = (kind, x, y, extra = {}) => (inst[kind] = inst[kind] || []).push({ x, y, ...extra });
    const signs3d = [];

    for (let y = -margin; y < m.h + margin; y++) {
      for (let x = -margin; x < m.w + margin; x++) {
        const ch = this.charAt(m, x, y);
        if (ch == null) continue;
        const d = LEGEND[ch] || LEGEND['.'];
        const inside = x >= 0 && y >= 0 && x < m.w && y < m.h;
        const src = inside ? tileSource(m, x, y, 0) : tileSource(fake(ch), 0, 0, 0);
        const src1 = inside ? tileSource(m, x, y, 1) : tileSource(fake(ch), 0, 0, 1);
        const anim = src1[0] !== src[0] || src1[1] !== src[1] ? [src, src1] : null;
        const h = H(x, y);
        const seed = hash(`${x},${y}`);
        if (d.water || d.tile === 'lava') {
          top(x, y, h, src, 1, anim);
          continue;
        }
        if (MODEL.has(d.tile)) {
          const bc = this.baseChar(m, x, y);
          top(x, y, 0, tileSource(fake(bc), 0, 0, 0));
          if (['tree', 'pine', 'cactus', 'bush', 'boulder', 'caverock', 'lavarock'].includes(d.tile)) addInst(d.tile, x, y, { seed });
          else this.prop(B, d.tile, x, y, m, signs3d);
          continue;
        }
        if (d.roof) {
          this.roofTile(quad, top, sides, H, m, x, y, ch, src);
          continue;
        }
        if (d.tile === 'door') {
          this.door(B, quad, top, m, x, y, src);
          continue;
        }
        if (h > 0) {
          const topSrc = tileSource(fake(ch), 0, 0, 0);
          top(x, y, h, ['wall', 'window'].includes(d.tile) ? tileSource(fake('W'), 0, 0, 0) : topSrc, 1.0);
          sides(x, y, 0, h, src, ['cliff', 'cavewall'].includes(d.tile) ? topSrc : src, H);
          continue;
        }
        // chão (terra, areia e neve ganham a grama invadindo pelas bordas)
        let gsrc = src;
        if (!anim && (d.tile === 'path' || d.tile === 'sand' || d.tile === 'snow')) {
          const cls = (xx, yy) => {
            const t = LEGEND[this.charAt(m, xx, yy)]?.tile;
            if (t === 'grass' || t === 'flowers' || t === 'tall' || t === 'tree' || t === 'bush' || t === 'ledge') return 'grass';
            if (t === 'snow' || t === 'snowtall' || t === 'pine') return d.tile === 'path' ? 'snow' : null;
            if (t === 'ash' || t === 'ashtall') return d.tile === 'path' ? 'ash' : null;
            return null;
          };
          const nb = [cls(x, y - 1), cls(x + 1, y), cls(x, y + 1), cls(x - 1, y)];
          const cnt = {};
          for (const c of nb) if (c) cnt[c] = (cnt[c] || 0) + 1;
          const over = Object.keys(cnt).sort((p1, p2) => cnt[p2] - cnt[p1])[0];
          if (over) {
            const mask = nb.reduce((acc, c, i) => acc | (c === over ? 1 << i : 0), 0);
            gsrc = this.hd.blend(d.tile, over, mask) || src;
          }
        }
        top(x, y, 0, gsrc, 1, anim);
        if (d.enc && TALL[d.tile]) addInst('grass', x, y, { seed, color: TALL[d.tile] });
        // borda do chão junto à água
        sides(x, y, -0.14, 0, src, src, H);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const ground = new THREE.Mesh(geo, this.tileMat);
    ground.receiveShadow = true;
    ground.castShadow = true;
    G.add(ground);
    this.groundGeo = geo;
    this.uvOf = uvOf;

    // brilho da água por cima
    const waterTiles = [];
    for (let y = -margin; y < m.h + margin; y++) for (let x = -margin; x < m.w + margin; x++) if (LEGEND[this.charAt(m, x, y)]?.water) waterTiles.push([x, y]);
    if (waterTiles.length) G.add(this.waterSheet(waterTiles));

    // em blocos de 6×6 ladrilhos: o que está fora da tela (e da sombra) nem vai para a placa de vídeo
    for (const [kind, list] of Object.entries(inst)) {
      const chunks = new Map();
      for (const it of list) {
        const k = `${Math.floor(it.x / 6)},${Math.floor(it.y / 6)}`;
        if (!chunks.has(k)) chunks.set(k, []);
        chunks.get(k).push(it);
      }
      for (const part of chunks.values()) G.add(...this.instanced(kind, part, snowy));
    }
    const props = B.build();
    props.traverse((o) => {
      if (o.isMesh) {
        o.receiveShadow = true;
        o.material = this.lambert(o.material);
      }
    });
    G.add(props);
    for (const s of signs3d) G.add(s);
    this.buildSignboards(G, m);
    this.scene.add(G);

    // céu, neblina e luz por tipo de lugar
    const dark = !!m.dark;
    const cave = /[cC]/.test(m.rows.join('')) && !indoor;
    const sky = indoor ? 0x0c0918 : cave ? 0x1a140f : snowy ? 0xdde8f5 : 0x9fd3f5;
    this.scene.background = new THREE.Color(sky);
    this.scene.fog = indoor ? null : new THREE.Fog(sky, 16, 34);
    this.hemi.intensity = indoor ? 1.45 : cave ? 1.6 : 1.45;
    this.hemi.color.set(indoor ? 0xfff1dc : cave ? 0xd9c2a0 : 0xe8f4ff);
    this.hemi.groundColor.set(indoor ? 0x6b5640 : cave ? 0x3a2e22 : snowy ? 0xb8c8e0 : 0x7a8a5a);
    this.sun.intensity = indoor ? 1.3 : cave ? 1.4 : 2.5;
    this.lamp.intensity = dark || cave ? 6 : indoor ? 1.5 : 0;
    if (this.lamp.intensity > 0) this.scene.add(this.lamp);
    else this.scene.remove(this.lamp);
    // o cenário não se mexe: calcula as posições uma vez só
    G.updateMatrixWorld(true);
    G.traverse((o) => {
      o.matrixAutoUpdate = false;
      o.matrixWorldAutoUpdate = false;
    });
    this.frame = -1;
    this.shadowDirty = true;
    this.perf.last = 0; // a montagem demora: não conta como quadro lento
  }

  /** Telhado: caixa até a altura da parede + rampa em duas águas no sentido norte–sul. */
  roofTile(quad, top, sides, H, m, x, y, ch, src) {
    const isRoof = (xx, yy) => LEGEND[this.charAt(m, xx, yy)]?.roof;
    let r0 = y;
    while (isRoof(x, r0 - 1)) r0--;
    let r1 = y;
    while (isRoof(x, r1 + 1)) r1++;
    const n0 = r0 - 0.18;
    const n1 = r1 + 1 + 0.42; // beiral sobre a fachada
    const span = n1 - n0;
    const peak = Math.min(1.1, 0.35 + span * 0.22);
    const hAt = (z) => WALL_BASE - 0.05 + peak * (1 - Math.abs((2 * (z - n0)) / span - 1));
    const wallSrc = tileSource(fake('W'), 0, 0, 0);
    // corpo do prédio sob o telhado
    sides(x, y, 0, WALL_BASE, wallSrc, wallSrc, H);
    // rampa: divide no meio para formar a cumeeira
    const za = y === r0 ? n0 : y;
    const zb = y === r1 ? n1 : y + 1;
    const mid = (n0 + n1) / 2;
    const segs = za < mid && zb > mid ? [[za, mid], [mid, zb]] : [[za, zb]];
    const ox = 0.06;
    const xl = isRoof(x - 1, y) ? x : x - ox;
    const xr = isRoof(x + 1, y) ? x + 1 : x + 1 + ox;
    for (const [z0, z1] of segs) {
      const h0 = hAt(z0);
      const h1 = hAt(z1);
      const up = h1 > h0;
      const n = new THREE.Vector3(0, z1 - z0, -(h1 - h0)).normalize().toArray();
      quad([xl, h0, z0], [xl, h1, z1], [xr, h1, z1], [xr, h0, z0], n, src, up ? 0.82 : 1.05, null, true);
    }
    // oitão (triângulo de parede) nas pontas do prédio
    for (const [side, xx, nx] of [[-1, x, -1], [1, x + 1, 1]]) {
      if (isRoof(x + side, y)) continue;
      for (const [z0, z1] of segs) {
        const zA = Math.max(z0, y);
        const zB = Math.min(z1, y + 1);
        if (zB <= zA) continue;
        const a = [xx, WALL_BASE, zA];
        const b = [xx, WALL_BASE, zB];
        const c = [xx, hAt(zB), zB];
        const d = [xx, hAt(zA), zA];
        if (nx < 0) quad(a, b, c, d, [-1, 0, 0], wallSrc, 0.7);
        else quad(b, a, d, c, [1, 0, 0], wallSrc, 0.8);
      }
    }
  }

  door(B, quad, top, m, x, y, src) {
    const bc = this.baseChar(m, x, y + 1);
    top(x, y, 0, tileSource(fake(':'), 0, 0, 0));
    const wallSrc = tileSource(fake('W'), 0, 0, 0);
    // verga sobre a porta e laterais
    const z = y + 0.86;
    quad([x, 1.02, y + 1], [x + 1, 1.02, y + 1], [x + 1, WALL_BASE, y + 1], [x, WALL_BASE, y + 1], [0, 0, 1], wallSrc, 0.92);
    quad([x, WALL_BASE, y], [x, WALL_BASE, y + 1], [x + 1, WALL_BASE, y + 1], [x + 1, WALL_BASE, y], [0, 1, 0], wallSrc, 1);
    quad([x, 1.02, y + 1], [x + 1, 1.02, y + 1], [x + 1, 1.02, y], [x, 1.02, y], [0, -1, 0], wallSrc, 0.5);
    // a folha da porta (textura do ladrilho de porta)
    quad([x + 0.06, 0, z], [x + 0.94, 0, z], [x + 0.94, 1.02, z], [x + 0.06, 1.02, z], [0, 0, 1], src, 1);
    for (const sx of [x + 0.02, x + 0.98]) B.add(GEO.box, '#6b4a2b', { p: [sx, 0.52, z + 0.04], s: [0.06, 1.04, 0.1] });
    // capacho
    B.add(roundedBox(0.7, 0.025, 0.32, 0.01), '#b45309', { p: [x + 0.5, 0.012, y + 1.12] });
    void bc;
  }

  /** Peças únicas: cerca, placa, estátua, túmulo, tocha, vaso. */
  prop(B, tile, x, y, m, signs3d) {
    const cx = x + 0.5;
    const cz = y + 0.5;
    const L = (xx, yy) => LEGEND[this.charAt(m, xx, yy)]?.tile;
    if (tile === 'fence') {
      const wood = '#a0713f';
      B.add(roundedBox(0.12, 0.62, 0.12, 0.03), wood, { p: [cx, 0.31, cz] });
      B.add(GEO.cone4, mix(wood, '#000000', 0.15), { p: [cx, 0.66, cz], r: [0, Math.PI / 4, 0], s: [0.09, 0.08, 0.09] });
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (L(x + dx, y + dy) !== 'fence') continue;
        for (const hh of [0.22, 0.46]) B.add(roundedBox(dx ? 1 : 0.06, 0.07, dy ? 1 : 0.06, 0.02), wood, { p: [cx + dx * 0.5, hh, cz + dy * 0.5] });
      }
    } else if (tile === 'sign') {
      B.add(roundedBox(0.08, 0.5, 0.08, 0.02), '#7a4b2a', { p: [cx, 0.25, cz] });
      B.add(roundedBox(0.62, 0.36, 0.07, 0.03), '#c08a52', { p: [cx, 0.58, cz + 0.02] });
      B.add(roundedBox(0.5, 0.26, 0.02, 0.01), '#f3e2b5', { p: [cx, 0.58, cz + 0.06] });
      for (const k of [-1, 0, 1]) B.add(GEO.box, '#7a4b2a', { p: [cx - 0.05 * k, 0.6 - k * 0.05, cz + 0.075], s: [0.32 - Math.abs(k) * 0.08, 0.025, 0.005] });
    } else if (tile === 'statue') {
      B.add(roundedBox(0.7, 0.3, 0.7, 0.05), '#a8a29e', { p: [cx, 0.15, cz] });
      B.add(roundedBox(0.5, 0.25, 0.5, 0.04), '#d6d3d1', { p: [cx, 0.42, cz] });
      B.add(GEO.sphere, '#e7e5e4', { p: [cx, 0.85, cz], s: [0.26, 0.3, 0.24] }, 'gloss');
      B.add(GEO.sphere, '#e7e5e4', { p: [cx, 1.2, cz + 0.04], s: 0.18 }, 'gloss');
      B.add(GEO.cone, '#e7e5e4', { p: [cx - 0.1, 1.38, cz], s: [0.05, 0.14, 0.05] }, 'gloss');
      B.add(GEO.cone, '#e7e5e4', { p: [cx + 0.1, 1.38, cz], s: [0.05, 0.14, 0.05] }, 'gloss');
    } else if (tile === 'grave') {
      B.add(roundedBox(0.5, 0.55, 0.14, 0.08), '#9ca3af', { p: [cx, 0.27, cz] });
      B.add(GEO.box, '#6b7280', { p: [cx, 0.36, cz + 0.075], s: [0.05, 0.22, 0.01] });
      B.add(GEO.box, '#6b7280', { p: [cx, 0.4, cz + 0.075], s: [0.18, 0.05, 0.01] });
      B.add(roundedBox(0.56, 0.06, 0.5, 0.02), '#57534e', { p: [cx, 0.03, cz + 0.2] });
    } else if (tile === 'torch') {
      B.add(GEO.cyl, '#57534e', { p: [cx, 0.4, cz], s: [0.05, 0.8, 0.05] });
      B.add(GEO.cyl, '#3f3a36', { p: [cx, 0.82, cz], s: [0.12, 0.08, 0.12] });
      B.add(GEO.cone, '#f97316', { p: [cx, 0.98, cz], s: [0.09, 0.26, 0.09] }, 'glow');
      B.add(GEO.cone, '#fde047', { p: [cx, 0.94, cz], s: [0.05, 0.15, 0.05] }, 'glow');
      // poucas luzes por mapa (cada luz pesa em todo o desenho)
      if (signs3d.filter((o) => o.isLight).length < 3) {
        const light = new THREE.PointLight(0xffa040, 2.2, 4.5, 1.8);
        light.position.set(cx, 1.1, cz);
        signs3d.push(light);
      }
    } else if (tile === 'pot') {
      const p = new THREE.LatheGeometry([[0, 0], [0.18, 0.02], [0.25, 0.18], [0.22, 0.36], [0.14, 0.44], [0.16, 0.5], [0, 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
      B.add(p, '#c2703d', { p: [cx, 0, cz] });
      B.add(GEO.torus, '#7c2d12', { p: [cx, 0.27, cz], r: [Math.PI / 2, 0, 0], s: [0.245, 0.245, 0.4] });
    }
  }

  /** Modelos repetidos (árvores, pedras, grama…) como malhas instanciadas. */
  instanced(kind, list, snowy) {
    const parts = this.kindParts(kind, snowy);
    const out = [];
    const m4 = new THREE.Matrix4();
    const color = new THREE.Color();
    const pv = new THREE.Vector3();
    const qv = new THREE.Quaternion();
    const ev = new THREE.Euler();
    const sv = new THREE.Vector3();
    for (const { geo, mat: material, cast } of parts) {
      const mesh = new THREE.InstancedMesh(geo, material, list.length);
      list.forEach((it, i) => {
        const s = it.seed;
        const jitter = kind === 'grass' ? 0.06 : 0.12;
        const sc = kind === 'grass' ? 0.85 + s * 0.35 : 0.88 + ((s * 7) % 1) * 0.3;
        m4.compose(
          pv.set(it.x + 0.5 + (s - 0.5) * jitter, 0, it.y + 0.5 + (((s * 13) % 1) - 0.5) * jitter),
          qv.setFromEuler(ev.set(0, s * Math.PI * 2, 0)),
          sv.set(sc, sc * (kind === 'tree' || kind === 'pine' ? 0.9 + ((s * 3) % 1) * 0.25 : 1), sc),
        );
        mesh.setMatrixAt(i, m4);
        if (it.color) mesh.setColorAt(i, color.set(it.color));
        else mesh.setColorAt(i, color.setRGB(0.9 + ((s * 5) % 1) * 0.2, 0.9 + ((s * 11) % 1) * 0.2, 0.9 + ((s * 17) % 1) * 0.15));
      });
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      out.push(mesh);
    }
    return out;
  }

  kindParts(kind, snowy) {
    const key = `${kind}|${snowy ? 1 : 0}`;
    this.kindCache = this.kindCache || {};
    if (this.kindCache[key]) return this.kindCache[key];
    const B = new Builder();
    if (kind === 'tree') {
      // tronco que afina com galhos e copa feita de vários tufos de folhas (a forma fica irregular, como de verdade)
      B.add(TRUNK_TAPER, '#5e3b22', { p: [0, 0.34, 0], s: [0.1, 0.68, 0.1] });
      B.add(TRUNK_TAPER, '#5e3b22', { p: [0.12, 0.72, 0.02], r: [0, 0, -0.7], s: [0.04, 0.34, 0.04] });
      B.add(TRUNK_TAPER, '#5e3b22', { p: [-0.1, 0.78, -0.05], r: [0.3, 0, 0.75], s: [0.035, 0.3, 0.035] });
      const g1 = snowy ? '#2f5f40' : '#2e6b2a';
      const g2 = snowy ? '#4a7f5c' : '#3f8a34';
      const g3 = snowy ? '#5f9470' : '#5aa245';
      B.add(GEO.ico, g1, { p: [0, 0.86, 0], s: [0.44, 0.36, 0.44] });
      B.add(GEO.ico, g2, { p: [0.2, 1.02, 0.1], s: [0.3, 0.27, 0.3] });
      B.add(GEO.ico, g2, { p: [-0.2, 1.0, -0.08], s: [0.29, 0.26, 0.29] });
      B.add(GEO.ico, g1, { p: [0.05, 0.98, -0.24], s: [0.27, 0.24, 0.27] });
      B.add(GEO.ico, g3, { p: [-0.04, 1.22, 0.06], s: [0.3, 0.25, 0.3] });
      B.add(GEO.ico, g3, { p: [0.12, 1.38, -0.04], s: [0.18, 0.16, 0.18] });
      if (snowy) B.add(GEO.ico, '#f4f8ff', { p: [0, 1.4, 0], s: [0.2, 0.08, 0.2] });
    } else if (kind === 'pine') {
      B.add(TRUNK_TAPER, '#4e3220', { p: [0, 0.3, 0], s: [0.075, 0.6, 0.075] });
      for (const [y, r, h] of [[0.45, 0.46, 0.4], [0.68, 0.4, 0.38], [0.9, 0.32, 0.36], [1.1, 0.24, 0.34], [1.3, 0.15, 0.3]]) {
        B.add(PINE_CONE, '#1f4f2c', { p: [0, y, 0], s: [r, h, r] });
        if (snowy) B.add(GEO.cone, '#f4f8ff', { p: [0, y + h * 0.22, 0], s: [r * 0.55, h * 0.45, r * 0.55] });
      }
    } else if (kind === 'cactus') {
      B.add(GEO.capsule, '#3f9a52', { p: [0, 0.45, 0], s: [0.3, 0.32, 0.3] });
      B.add(GEO.capsule, '#3f9a52', { p: [0.2, 0.5, 0], r: [0, 0, -0.2], s: [0.16, 0.12, 0.16] });
      B.add(GEO.capsule, '#3f9a52', { p: [-0.19, 0.6, 0], r: [0, 0, 0.2], s: [0.15, 0.1, 0.15] });
      B.add(GEO.sphereLo, '#f472b6', { p: [0, 0.94, 0], s: 0.07 });
    } else if (kind === 'bush') {
      B.add(GEO.ico, '#2f6b2a', { p: [0, 0.26, 0], s: [0.4, 0.28, 0.4] });
      B.add(GEO.ico, '#3f8a34', { p: [0.17, 0.36, 0.1], s: [0.24, 0.2, 0.24] });
      B.add(GEO.ico, '#3a7f30', { p: [-0.16, 0.34, -0.08], s: [0.24, 0.19, 0.24] });
      B.add(GEO.sphereLo, '#ef4444', { p: [0.2, 0.45, 0.25], s: 0.04 });
      B.add(GEO.sphereLo, '#ef4444', { p: [-0.25, 0.35, 0.18], s: 0.04 });
    } else if (kind === 'boulder' || kind === 'caverock' || kind === 'lavarock') {
      const c = kind === 'boulder' ? '#9a948c' : kind === 'caverock' ? '#7a6852' : '#4a3f3b';
      B.add(ROCK_GEO, c, { p: [0, 0.24, 0], r: [0.3, 0.5, 0.2], s: [0.44, 0.32, 0.4] });
      B.add(ROCK_GEO, mix(c, '#ffffff', 0.08), { p: [0.2, 0.36, 0.08], r: [0.8, 0.1, 0.4], s: [0.22, 0.17, 0.2] });
      B.add(ROCK_GEO, mix(c, '#000000', 0.1), { p: [-0.26, 0.1, 0.18], r: [0.2, 1.3, 0.1], s: [0.14, 0.1, 0.13] });
      if (kind === 'lavarock') B.add(GEO.box, '#ff6a1a', { p: [0.1, 0.32, 0.36], r: [0, 0.3, 0.6], s: [0.02, 0.25, 0.02] }, 'glow');
    } else if (kind === 'grass') {
      // tufo: lâminas finas em leque (cor dada por instância)
      const blade = new THREE.ConeGeometry(0.028, 0.42, 3);
      blade.translate(0, 0.21, 0);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + (i % 2) * 0.3;
        const r = 0.06 + ((i * 7) % 5) * 0.06;
        B.add(blade, '#ffffff', { p: [Math.cos(a) * r, 0, Math.sin(a) * r], r: [Math.sin(a) * 0.35, a, Math.cos(a) * 0.35], s: [1, 0.6 + ((i * 3) % 5) * 0.12, 1] });
      }
    }
    const group = B.build();
    const parts = [];
    group.children.forEach((mesh) => {
      let material = this.lambert(mesh.material);
      shapeNature(mesh.geometry, kind);
      if (kind === 'grass') material = this.grassMaterial();
      else if (kind === 'tree' || kind === 'pine' || kind === 'bush') material = this.foliageMaterial();
      mesh.geometry.userData.shared = true;
      parts.push({ geo: mesh.geometry, mat: material, cast: kind !== 'grass' });
    });
    this.kindCache[key] = parts;
    return parts;
  }

  /** Folhagem: pontinhos de luz e sombra das folhas pela posição no mundo (barato, sem textura). */
  foliageMaterial() {
    if (this._folMat) return this._folMat;
    const mtl = new THREE.MeshLambertMaterial({ vertexColors: true });
    mtl.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec3 vLeaf;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = (instanceMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = 'varying vec3 vLeaf;\n' + sh.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 lc = floor(vLeaf * 26.0);
        float lf = fract(sin(dot(lc, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float lf2 = fract(sin(dot(floor(vLeaf * 9.0), vec3(39.3, 11.7, 83.1))) * 24634.63);
        diffuseColor.rgb *= 0.78 + lf * 0.28 + lf2 * 0.12;`,
      );
    };
    mtl.userData.shared = true;
    this._folMat = mtl;
    return mtl;
  }

  grassMaterial() {
    if (this._grassMat) return this._grassMat;
    const mtl = new THREE.MeshLambertMaterial({ vertexColors: true });
    const uTime = this.uTime;
    mtl.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wp = instanceMatrix * vec4(position, 1.0);
        float sway = sin(uTime * 2.2 + wp.x * 1.7 + wp.z * 1.3) * 0.07 * position.y * 2.4;
        transformed.x += sway;
        transformed.z += sway * 0.6;`,
      );
    };
    mtl.userData.shared = true;
    this._grassMat = mtl;
    return mtl;
  }

  waterSheet(tiles) {
    const pos = [];
    for (const [x, y] of tiles) pos.push(x, -0.06, y, x, -0.06, y + 1, x + 1, -0.06, y + 1, x, -0.06, y, x + 1, -0.06, y + 1, x + 1, -0.06, y);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const mtl = this._waterMat || new THREE.MeshStandardMaterial({ color: 0x7cc8ff, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.15, depthWrite: false });
    this._waterMat = mtl;
    mtl.userData.shared = true;
    const uTime = this.uTime;
    if (!mtl.onBeforeCompile.wired) mtl.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'uniform float uTime;\nvarying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;\ntransformed.y += sin(uTime*1.6 + position.x*1.3 + position.z*0.9)*0.02;');
      sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vW;\n' + sh.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        float sp = pow(max(0.0, sin(vW.x*3.1 + uTime*1.2) * sin(vW.z*2.7 - uTime*0.9)), 12.0);
        gl_FragColor.rgb += vec3(sp * 0.55);
        gl_FragColor.a += sp * 0.4;`,
      );
    };
    mtl.onBeforeCompile.wired = true;
    const mesh = new THREE.Mesh(g, mtl);
    mesh.receiveShadow = true;
    return mesh;
  }

  /** Placas com o nome dos prédios (em cima da porta), como letreiros de verdade. */
  buildSignboards(G, m) {
    const at = (x, y) => (m.rows[y] ? m.rows[y][x] : undefined);
    for (const w of m.warps || []) {
      if (at(w.x, w.y) !== 'D') continue;
      const dest = MAPS[w.to];
      const name = String((dest && dest.name) || '').replace(/\s+—.*$/, '');
      if (!name || !LEGEND[at(w.x, w.y - 1)]?.roof) continue;
      const posto = /^Posto/.test(name);
      const cv = document.createElement('canvas');
      const ctx = cv.getContext('2d');
      ctx.font = 'bold 44px system-ui, sans-serif';
      const tw = Math.ceil(ctx.measureText(name).width) + (posto ? 70 : 36);
      cv.width = tw;
      cv.height = 72;
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.fillStyle = posto ? '#e2e8f0' : '#7c4a1e';
      ctx.strokeStyle = posto ? '#7f1d1d' : '#3b1d06';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(3, 3, tw - 6, 66, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = posto ? '#b91c1c' : '#fde68a';
      ctx.textBaseline = 'middle';
      ctx.fillText((posto ? '✚ ' : '') + name, 18, 38);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const hgt = 0.46;
      const mtl = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
      mtl.userData.own = true;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry((hgt * tw) / 72, hgt), mtl);
      mesh.position.set(w.x + 0.5, WALL_BASE + 0.05, w.y + 1.08);
      G.add(mesh);
    }
  }

  // ------------------------------------------------------------------------------------------- pessoas e itens

  entityObj(e) {
    let rec = this.ents.get(e);
    if (rec && rec.look === e.look) return rec;
    if (rec) {
      this.scene.remove(rec.obj);
      if (rec.line) this.scene.remove(rec.line, rec.bobber);
    }
    let obj;
    const look = e.look || 'man';
    if (typeof look === 'string' && look.startsWith('mon:')) {
      const c = lowDetail(() => buildCreature(look.slice(4)));
      c.rotation.y = -Math.PI / 2; // o modelo olha para +X; aqui "baixo" é olhar para a câmera
      if (e.follower) {
        // acompanhante: normaliza pelo tamanho real do modelo (feras grandes não ficam gigantes)
        const size = new THREE.Box3().setFromObject(c).getSize(new THREE.Vector3());
        c.scale.multiplyScalar(Math.min(0.78 / Math.max(0.01, size.y), 0.92 / Math.max(0.01, size.x, size.z)));
      } else c.scale.multiplyScalar(1.15);
      obj = new THREE.Group();
      obj.add(c);
      obj.userData.float = c.userData.float;
      obj.userData.creature = c;
    } else if (look === 'none') {
      obj = new THREE.Group();
    } else {
      obj = lowDetail(() => buildHuman(look));
      obj.scale.multiplyScalar(1.08);
    }
    obj.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    // inclina um pouco para a câmera (rostos visíveis vistos de cima); o giro fica no modelo de dentro
    const model = obj;
    obj = new THREE.Group();
    obj.add(model);
    obj.rotation.x = 0.3;
    // marcador “!” de missão nova (fica escondido até ser preciso)
    const q = SQ_BY_ID[e.id];
    let mark = null;
    if (q) {
      mark = new THREE.Group();
      mark.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 4, 8), markMat()));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), markMat());
      dot.position.y = -0.2;
      mark.add(dot);
      mark.position.y = 1.62;
      model.add(mark);
    }
    this.scene.add(obj);
    rec = { obj, model, look: e.look, mark, q };
    this.ents.set(e, rec);
    return rec;
  }

  itemObj(it) {
    let o = this.items.get(it.id);
    if (o) return o;
    if (!this._itemProto) {
      const B = new Builder();
      B.add(GEO.sphere, '#7dd3fc', { s: 0.17 }, 'gloss');
      B.add(GEO.torus, '#f5b301', { r: [Math.PI / 2, 0, 0], s: [0.175, 0.175, 0.35] }, 'gloss');
      B.add(GEO.sphereLo, '#ffffff', { p: [-0.06, 0.08, 0.1], s: 0.04 }, 'glow');
      this._itemProto = B.build();
      this._itemProto.traverse((c) => (c.castShadow = false));
    }
    o = this._itemProto.clone(); // mesma geometria, sem montar de novo
    o.position.set(it.x + 0.5, 0.25, it.y + 0.5);
    this.scene.add(o);
    this.items.set(it.id, o);
    return o;
  }

  // ------------------------------------------------------------------------------------------- pesca

  /** Vara (uma por nível: cor, carretel e ponta; a lendária brilha). */
  rodModel(lv) {
    this._rods = this._rods || {};
    if (this._rods[lv]) return this._rods[lv].clone();
    const r = RODS.find((x) => x.lv === lv) || RODS[0];
    const B = new Builder();
    const mid = ROD_HAND.map((v, i) => v + (ROD_TIP[i] - v) * 0.22);
    B.add(GEO.cyl, '#3f2a14', between(ROD_HAND, mid, 0.028, 0.028)); // cabo
    B.add(GEO.cyl, r.color, between(mid, ROD_TIP, 0.024, 0.024), "gloss");
    for (const k of [0.45, 0.7, 0.9]) {
      const q = ROD_HAND.map((v, i) => v + (ROD_TIP[i] - v) * k);
      B.add(GEO.torus, r.tip, { p: q, r: [Math.PI / 2 - 0.7, 0, 0], s: [0.025, 0.025, 0.4] }, 'gloss');
    }
    const reel = ROD_HAND.map((v, i) => v + (ROD_TIP[i] - v) * 0.12);
    B.add(GEO.cyl, '#cbd5e1', { p: [reel[0] - 0.05, reel[1], reel[2]], r: [0, 0, Math.PI / 2], s: [0.05, 0.03, 0.05] }, 'gloss');
    B.add(GEO.sphereLo, r.tip, { p: ROD_TIP, s: 0.025 }, r.glow ? 'glow' : 'gloss');
    if (r.glow) B.add(GEO.octa, '#fde68a', { p: [ROD_TIP[0], ROD_TIP[1] + 0.06, ROD_TIP[2]], s: 0.04 }, 'glow');
    const inner = B.build();
    inner.traverse((c) => (c.castShadow = true));
    inner.position.set(-ROD_HAND[0], -ROD_HAND[1], -ROD_HAND[2]);
    // o giro do arremesso acontece na mão
    const g = new THREE.Group();
    g.position.set(...ROD_HAND);
    g.add(inner);
    this._rods[lv] = g;
    return g.clone();
  }

  /** Braços segurando a vara, linha até a água e boia (que afunda quando a fera morde). */
  poseFishing(e, rec, dt, time) {
    const f = e.fishing;
    const rig = rec.model.userData.rig;
    if (!f) {
      if (rec.rod) rec.rod.visible = false;
      if (rec.line) rec.line.visible = rec.bobber.visible = false;
      return;
    }
    f.t = (f.t || 0) + dt;
    if (!rec.rod || rec.rodLv !== f.rod) {
      if (rec.rod) rec.model.remove(rec.rod);
      rec.rod = this.rodModel(f.rod);
      rec.rodLv = f.rod;
      rec.model.add(rec.rod);
    }
    rec.rod.visible = true;
    // arremesso: vara vai para trás e desce para a frente
    const k = Math.min(1, f.t / 0.45);
    const swing = k < 0.4 ? -0.9 * (k / 0.4) : -0.9 + 0.9 * ((k - 0.4) / 0.6);
    rec.rod.rotation.x = swing + (f.bite ? Math.sin(time * 30) * 0.06 - 0.12 : Math.sin(time * 2) * 0.015);
    rig.arms[0].rotation.x = -1.05 + swing * 0.5;
    rig.arms[1].rotation.x = -0.95 + swing * 0.5;
    rig.arms[1].rotation.z = -0.35;
    if (!rec.line) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(10 * 3), 3));
      rec.line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 }));
      rec.line.frustumCulled = false;
      const B = new Builder();
      B.add(GEO.sphereLo, '#ef4444', { p: [0, 0.03, 0], s: 0.06 }, 'gloss');
      B.add(GEO.sphereLo, '#f8fafc', { p: [0, -0.02, 0], s: [0.06, 0.04, 0.06] }, 'gloss');
      B.add(GEO.cyl, '#111827', { p: [0, 0.1, 0], s: [0.008, 0.08, 0.008] });
      rec.bobber = B.build();
      this.scene.add(rec.line, rec.bobber);
    }
    const show = f.t > 0.4;
    rec.line.visible = rec.bobber.visible = show;
    if (!show) return;
    const [dx, dy] = DXY[e.dir] || [0, 1];
    const bx = e.px / TS + 0.5 + dx * 1.05;
    const bz = e.py / TS + 0.5 + dy * 1.05;
    const by = f.bite ? -0.1 + Math.sin(time * 26) * 0.04 : -0.04 + Math.sin(time * 3) * 0.015;
    rec.bobber.position.set(bx, by, bz);
    rec.model.updateWorldMatrix(true, true);
    const tip = this._v.set(...ROD_TIP).applyMatrix4(rec.rod.children[0].matrixWorld);
    const arr = rec.line.geometry.attributes.position;
    for (let i = 0; i < 10; i++) {
      const u = i / 9;
      const sag = Math.sin(u * Math.PI) * (f.bite ? 0.02 : 0.18);
      arr.setXYZ(i, tip.x + (bx - tip.x) * u, tip.y + (by + 0.1 - tip.y) * u - sag, tip.z + (bz - tip.z) * u);
    }
    arr.needsUpdate = true;
  }

  // ------------------------------------------------------------------------------------------- quadro a quadro

  /** Desenha o mundo. Devolve a função de projeção (pixels do mundo → pixels do canvas 2D por cima). */
  render(dt, overlayW, overlayH) {
    const w = this.w;
    const m = w.map;
    const p = w.player;
    if (!m || !p) return null;
    if (this.mapId !== m.id || this.mapRef !== m) {
      this.mapRef = m;
      lowDetail(() => this.build(m));
    }
    this.adapt(performance.now());
    this.resize();
    this._ow = overlayW;
    this._oh = overlayH;
    let shadow = this.shadowDirty;
    const time = w.time;
    this.uTime.value = time;
    // ladrilhos animados (água, lava…)
    const frame = Math.floor(time * 2) % 2;
    if (frame !== this.frame && this.anim.length) {
      this.frame = frame;
      const uvA = this.groundGeo.attributes.uv;
      for (const a of this.anim) {
        const q = this.uvOf(a.srcs[frame]);
        a.pick.forEach((k, i) => uvA.setXY(a.start / 2 + i, q[k * 2], q[k * 2 + 1]));
      }
      uvA.needsUpdate = true;
    }
    // pessoas
    const stamp = ++this.stamp;
    const st = w.st;
    const fl = (st && st.flags) || {};
    const list = w.follower && !w.followerHidden() ? [...w.npcs, w.follower] : w.npcs;
    for (let i = 0; i <= list.length; i++) {
      const e = i < list.length ? list[i] : p;
      const known = this.ents.has(e);
      const rec = this.entityObj(e);
      rec.stamp = stamp;
      if (!known || e.moving || e.hop) shadow = true;
      const o = rec.model;
      rec.obj.position.set(e.px / TS + 0.5, (e.hop || 0) / TS, e.py / TS + 0.5);
      const want = DIR_YAW[e.dir] ?? 0;
      let d = want - o.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) > 0.002) {
        o.rotation.y += d * Math.min(1, dt * 16);
        shadow = true;
      }
      if (o.userData.rig) {
        poseHuman(o, e.moving, e.t || 0, e.alt, time + (e === p ? 0 : e.x * 0.37 + e.y * 0.61));
        // de frente para a câmera, a cabeça levanta um pouco (o rosto aparece visto de cima)
        o.userData.rig.head.rotation.x = -0.3 * Math.max(0, Math.cos(o.rotation.y));
        this.poseFishing(e, rec, dt, time);
        if (e.fishing) shadow = true;
      }
      else if (o.userData.creature) {
        // feras no mapa: patas, asas e cauda animadas; flutuantes pairam
        const c = o.userData.creature;
        const ph = time + e.x * 0.31 + e.y * 0.53;
        const walking = !!(e.moving || e.hop);
        const snake = !!c.userData.slither;
        poseCreature(c, { walk: time * 11, amount: walking ? 1 : 0, flap: c.userData.flap || c.userData.bugWings ? time * (c.userData.bugWings ? 30 : 10) : null, t: ph, slither: snake ? (rec.slPh = (rec.slPh || 0) + dt * (walking ? 9 : 1.6)) : null });
        if (o.userData.float) o.position.y = 0.15 + Math.sin(time * 2.4) * 0.06;
        else o.position.y = walking && !snake ? Math.abs(Math.sin(time * 11)) * 0.06 : 0;
        if (walking || o.userData.float || c.userData.flap) shadow = true;
      }
      if (rec.mark) {
        const q = rec.q;
        rec.mark.visible = !fl[`${q.id}_on`] && !fl[`${q.id}_ok`] && (!q.req || fl[q.req]) && w.g.lock === 0;
        rec.mark.position.y = 1.62 + Math.sin(time * 4) * 0.04;
        rec.mark.rotation.y = -o.rotation.y;
      }
    }
    for (const [e, rec] of this.ents) {
      if (rec.stamp !== stamp) {
        this.scene.remove(rec.obj);
        if (rec.line) this.scene.remove(rec.line, rec.bobber);
        this.ents.delete(e);
        shadow = true;
      }
    }
    // itens
    for (const it of m.items || []) {
      if (it.hidden) continue;
      const taken = st && st.taken && st.taken[it.id];
      if (taken) {
        const o = this.items.get(it.id);
        if (o) {
          this.scene.remove(o);
          this.items.delete(it.id);
        }
        continue;
      }
      const o = this.itemObj(it);
      o.position.y = 0.22 + Math.sin(time * 3 + it.x) * 0.04;
      o.rotation.y = time * 1.5;
    }
    // câmera: segue o jogador; salas pequenas ficam paradas
    const small = !m.border && m.w <= 15 && m.h <= 12;
    const tx = small ? m.w / 2 : p.px / TS + 0.5;
    const tz = small ? m.h / 2 + 0.3 : p.py / TS + 0.5;
    const aspect = this.camera.aspect;
    const viewW = small ? Math.max(m.w + 2, (m.h + 1.5) * aspect) : 10.5;
    const fovH = 2 * Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * aspect);
    const dist = viewW / 2 / Math.tan(fovH / 2);
    const pitch = small ? 0.92 : 0.8; // inclinação (rad acima do horizonte)
    const goal = this._goal.set(tx, 0, tz);
    if (!this.camInit || this.camMap !== m.id) {
      this.camTarget.copy(goal);
      this.camInit = true;
      this.camMap = m.id;
    } else {
      this.camTarget.lerp(goal, Math.min(1, dt * 10));
      if (this.camTarget.distanceToSquared(goal) < 1e-6) this.camTarget.copy(goal);
    }
    const t = this.camTarget;
    if (this.scene.fog) {
      this.scene.fog.near = dist * 1.05;
      this.scene.fog.far = dist * 2.1;
    }
    this.camera.far = this.scene.fog ? dist * 2.15 : dist * 3; // além da neblina nada aparece: nem desenha
    this.camera.updateProjectionMatrix();
    this.camera.position.set(t.x, t.y + Math.sin(pitch) * dist, t.z + Math.cos(pitch) * dist);
    this.camera.lookAt(t.x, t.y, t.z);
    this.camera.updateMatrixWorld();
    // sol acompanha a câmera (sombras sempre perto)
    this.sun.position.set(t.x - 6, 12, t.z + 4);
    this.sun.target.position.set(t.x, 0, t.z);
    this.sun.target.updateMatrixWorld();
    this.lamp.position.set(p.px / TS + 0.5, 1.6, p.py / TS + 0.5);
    // sombra: refeita só quando a câmera anda ou alguém se mexe (parado, reaproveita a do quadro anterior)
    const key = `${t.x.toFixed(3)},${t.z.toFixed(3)}`;
    if (key !== this.shadowKey) {
      this.shadowKey = key;
      shadow = true;
    }
    this.r.shadowMap.needsUpdate = shadow;
    this.shadowDirty = false;
    this.r.render(this.scene, this.camera);
    // projeção para o canvas 2D (mesmo tamanho lógico de antes)
    return this.proj;
  }

  dispose() {
    this.r.dispose();
  }
}

let _markMat = null;
function markMat() {
  if (!_markMat) _markMat = new THREE.MeshBasicMaterial({ color: 0xfde047, toneMapped: false });
  return _markMat;
}
