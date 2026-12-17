// Feras em 3D, montadas por código a partir dos mesmos dados do desenho 2D: forma do corpo (plan), cores (pal),
// detalhes (feats) e estágio de evolução (growth). A fera olha para +X; o chão fica em y = 0.
import { SPECIES } from '../data/species.js';
import { ELEMENTS } from '../data/elements.js';
import { skinOf } from './skin.js';
import { THREE, Builder, GEO, mat, between, roundedBox, extruded, starPts, gearPts, BOLT_PTS, mix, lum, hash } from './kit.js';

const OUT = '#1d1b2e';
const S = (x, y, z) => [x, y, z];

// ------------------------------------------------------------------------------------------------ partes comuns

function ellipsoid(B, p, r, color, bucket = 'std', rot = [0, 0, 0]) {
  B.add(GEO.sphere, color, { p, r: rot, s: r });
}
function stick(B, a, b, rad, color, bucket = 'std') {
  B.add(GEO.cyl, color, between(a, b, rad, rad), bucket);
  B.add(GEO.sphereLo, color, { p: a, s: rad }, bucket);
  B.add(GEO.sphereLo, color, { p: b, s: rad }, bucket);
}

/** Peça orgânica: um tubo que segue pontos e muda de grossura (radii, do começo ao fim), com pontas arredondadas.
 * m (opcional) = transformação aplicada depois (posição/escala). Serve para tronco, pescoço, patas, cauda… */
function organic(B, pts, radii, color, { seg = 24, rad = 14, m = null, bucket = 'std', caps = true } = {}) {
  const vs = pts.map((q) => new THREE.Vector3(...q));
  const curve = new THREE.CatmullRomCurve3(vs, false, 'centripetal');
  const tube = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const p = tube.attributes.position;
  const v = new THREE.Vector3();
  const at = (t) => {
    const f = t * (radii.length - 1);
    const i = Math.min(radii.length - 2, Math.floor(f));
    const k = f - i;
    const e = k * k * (3 - 2 * k);
    return radii[i] + (radii[i + 1] - radii[i]) * e;
  };
  for (let i = 0; i < p.count; i++) {
    const ring = Math.floor(i / (rad + 1));
    const t = ring / seg;
    const c = curve.getPoint(t);
    v.fromBufferAttribute(p, i).sub(c).multiplyScalar(at(t)).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  tube.computeVertexNormals();
  const M = m ? mat(m) : null;
  B.add(tube, color, M || {}, bucket);
  if (caps) {
    for (const [q, r] of [[vs[0], radii[0]], [vs[vs.length - 1], radii[radii.length - 1]]]) {
      const cap = new THREE.Matrix4().compose(q, new THREE.Quaternion(), new THREE.Vector3(r, r, r));
      if (M) cap.premultiply(M);
      B.add(GEO.sphere, color, cap, bucket);
    }
  }
}

/** Pedra irregular (icosaedro amassado), sempre igual para a mesma semente. */
function rock(seed) {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const key = `${v.x.toFixed(3)}|${v.y.toFixed(3)}|${v.z.toFixed(3)}`;
    if (!seen.has(key)) {
      const n = Math.sin(v.x * 3.1 + seed * 7) * Math.cos(v.y * 2.7 + seed * 3) + Math.sin(v.z * 3.7 + seed * 11) * 0.6;
      seen.set(key, 0.86 + n * 0.09 + (Math.abs(v.y) > 0.8 ? -0.12 : 0));
    }
    v.multiplyScalar(seen.get(key));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Olho realista: globo escuro, íris colorida com anel, pupila, córnea brilhante e pálpebra na cor da pele. */
function eye(B, p, r, iris, dir, fierce, lid, slit) {
  const d = new THREE.Vector3(...dir).normalize();
  const at = (k) => [p[0] + d.x * r * k, p[1] + d.y * r * k, p[2] + d.z * r * k];
  const yaw = Math.atan2(-d.z, d.x);
  B.add(GEO.sphere, mix(iris, '#f1ece2', 0.55), { p, r: [0, yaw, 0], s: [r, r, r] }, 'gloss');
  B.add(GEO.sphere, mix(iris, OUT, 0.45), { p: at(0.6), r: [0, yaw, 0], s: [r * 0.42, r * 0.84, r * 0.84] }, 'gloss');
  B.add(GEO.sphere, mix(iris, '#ffffff', 0.12), { p: at(0.68), r: [0, yaw, 0], s: [r * 0.36, r * 0.74, r * 0.74] }, 'gloss');
  B.add(GEO.sphere, '#0b0a12', { p: at(0.82), r: [0, yaw, 0], s: slit ? [r * 0.2, r * 0.56, r * 0.13] : [r * 0.2, r * 0.34, r * 0.34] }, 'gloss');
  
  B.add(GEO.sphereLo, '#ffffff', { p: [p[0] + d.x * r * 0.92, p[1] + r * 0.34, p[2] + d.z * r * 0.92 - d.x * r * 0.12], s: r * 0.12 }, 'glow');
  // pálpebra de cima (mais fechada e inclinada nas feras bravas) e de baixo
  if (lid === false) {
    // corpo sem pálpebra (gosmas, espíritos): só uma sobrancelha fina nas bravas
    if (fierce) B.add(GEO.sphere, OUT, { p: [p[0] + d.x * r * 0.5, p[1] + r * 0.95, p[2] + d.z * r * 0.5], r: [Math.sign(p[2] || 1) * 0.35, yaw, 0.25], s: [r * 0.22, r * 0.16, r * 0.9] });
    return;
  }
  const up = fierce ? 0.62 : 0.8;
  B.add(GEO.sphere, lid, { p: [p[0] - d.x * r * 0.05, p[1] + r * up, p[2] - d.z * r * 0.05], r: [0, yaw, fierce ? 0.25 : 0.08], s: [r * 1.1, r * 0.42, r * 1.12] });
  B.add(GEO.sphere, lid, { p: [p[0] - d.x * r * 0.05, p[1] - r * 0.88, p[2] - d.z * r * 0.05], r: [0, yaw, 0], s: [r * 1.04, r * 0.3, r * 1.06] });
}

function face(B, a, g, seed, legendary, iris, c) {
  const h = a.head;
  const r = h.r;
  const fierce = legendary || g >= 0.85;
  const lid = a.lid !== undefined ? a.lid : a.eyes ? c.main : false;
  if (a.eyes) {
    for (const z of [1, -1]) eye(B, [a.eyes.p[0], a.eyes.p[1], z * a.eyes.p[2]], a.eyes.r, iris, [a.eyes.dir[0], a.eyes.dir[1], z * a.eyes.dir[2]], fierce, lid, a.eyes.slit);
  } else {
    // feras sem cabeça separada (gosmas, espíritos, plantas): olhos na frente do corpo
    // olhos encaixados na superfície do corpo (meio afundados), olhando para a frente
    const er = r * (0.2 - 0.04 * g);
    for (const z of [1, -1]) {
      const n = new THREE.Vector3(0.82, 0.16, z * 0.46).normalize();
      const q = [h.p[0] + n.x * (r - er * 0.6), h.p[1] + n.y * (r - er * 0.6), n.z * (r - er * 0.6)];
      eye(B, q, er, iris, [n.x, n.y * 0.5, n.z], fierce, lid);
    }
  }
  if (a.mouth === false) return;
  if (a.jaw) {
    // boca: linha escura ao longo do focinho e, nas bravas, presas
    const [x0, y0, x1, y1, w] = a.jaw;
    for (const z of [1, -1]) organic(B, [[x0, y0, z * w], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.004, z * w * 0.8], [x1, y1, z * w * 0.25]], [r * 0.025, r * 0.022, r * 0.018], '#2a1a22', { seg: 8, rad: 6 });
    if (fierce && seed > 0.35) for (const z of [1, -1]) B.add(GEO.cone, '#f5f0e6', { p: [x1 - r * 0.12, y1 - r * 0.06, z * w * 0.45], r: [Math.PI, 0, 0], s: [r * 0.04, r * 0.13, r * 0.04] }, 'gloss');
    return;
  }
  const m = a.mouth || [h.p[0] + r * 0.93, h.p[1] - r * 0.35, 0];
  B.add(GEO.sphere, '#2a1a22', { p: m, s: [r * 0.05, r * 0.05, r * 0.3] });
}

// ------------------------------------------------------------------------------------------------ formas

/** Cabeça de mamífero/réptil: crânio, focinho afinando, nariz, queixo. Devolve âncoras (olhos, boca). */
function snoutHead(B, hp, hr, len, c, { nose = OUT, droop = 0.35, flat = 1, eyeK = 0.3, slit = false } = {}) {
  ellipsoid(B, hp, [hr * 1.05, hr * 0.92 * flat, hr * 0.95], c.main);
  const tip = [hp[0] + hr * (0.6 + len), hp[1] - hr * droop, 0];
  organic(B, [[hp[0] + hr * 0.2, hp[1] - hr * 0.05, 0], [hp[0] + hr * (0.45 + len * 0.5), hp[1] - hr * (0.15 + droop * 0.5), 0], tip], [hr * 0.66 * flat, hr * 0.5 * flat, hr * 0.32 * flat], c.main, { seg: 16 });
  // queixo/maxilar mais claro
  organic(B, [[hp[0] + hr * 0.1, hp[1] - hr * 0.45, 0], [tip[0] - hr * 0.2, tip[1] - hr * 0.2, 0]], [hr * 0.42 * flat, hr * 0.2 * flat], c.detail, { seg: 10 });
  B.add(GEO.sphere, nose, { p: [tip[0] + hr * 0.2, tip[1] + hr * 0.08, 0], s: [hr * 0.15, hr * 0.12, hr * 0.2] }, 'gloss');
  return {
    eyes: { p: [hp[0] + hr * 0.5, hp[1] + hr * 0.2, hr * 0.58], r: hr * eyeK, dir: [0.75, 0.05, 0.66], slit },
    jaw: [hp[0] + hr * 0.15, hp[1] - hr * 0.42, tip[0] + hr * 0.05, tip[1] - hr * 0.2, hr * 0.3],
  };
}

const PLANS = {
  // quadrúpede: peito e quadril, pescoço, cabeça com focinho, patas dianteiras retas e traseiras com jarrete
  quad(B, g, c) {
    const s = 0.85 + 0.4 * g;
    const by = 0.5 * s;
    const young = 1.3 - 0.3 * g;
    organic(B, [[-0.42 * s, by + 0.03 * s, 0], [-0.15 * s, by, 0], [0.18 * s, by + 0.02 * s, 0], [0.36 * s, by + 0.07 * s, 0]], [0.19 * s, 0.22 * s, 0.24 * s, 0.2 * s], c.main);
    // barriga e peito mais claros
    ellipsoid(B, [0.05 * s, by - 0.1 * s, 0], [0.3 * s, 0.13 * s, 0.17 * s], c.detail);
    ellipsoid(B, [0.36 * s, by + 0.02 * s, 0], [0.12 * s, 0.15 * s, 0.14 * s], c.detail);
    const hr = 0.15 * s * young;
    const hp = [0.6 * s, by + 0.36 * s, 0];
    organic(B, [[0.3 * s, by + 0.06 * s, 0], [0.47 * s, by + 0.2 * s, 0], [hp[0] - hr * 0.3, hp[1] - hr * 0.2, 0]], [0.17 * s, 0.13 * s, hr * 0.8], c.main, { seg: 14 });
    const H = snoutHead(B, hp, hr, 0.55 - 0.15 * (1 - g), c);
    const legs = [];
    for (const z of [0.13 * s, -0.13 * s]) {
      const fx = 0.3 * s;
      const side = z > 0 ? 'L' : 'R';
      B.group('legF' + side, [fx, by, z], () => {
        organic(B, [[fx, by + 0.02, z], [fx + 0.03 * s, by * 0.55, z * 1.05], [fx, 0.06 * s, z]], [0.1 * s, 0.06 * s, 0.05 * s], c.main, { seg: 12 });
        ellipsoid(B, [fx + 0.035 * s, 0.035 * s, z], [0.075 * s, 0.04 * s, 0.06 * s], c.shade);
      });
      const hx = -0.32 * s;
      B.group('legB' + side, [hx, by, z], () => {
        organic(B, [[hx, by + 0.03, z], [hx + 0.08 * s, by * 0.6, z * 1.08], [hx - 0.06 * s, by * 0.3, z * 1.05], [hx - 0.02 * s, 0.06 * s, z]], [0.14 * s, 0.09 * s, 0.05 * s, 0.045 * s], c.main, { seg: 16 });
        ellipsoid(B, [hx + 0.02 * s, 0.035 * s, z], [0.075 * s, 0.04 * s, 0.06 * s], c.shade);
      });
      legs.push([fx + 0.06 * s, z]);
    }
    return {
      head: { p: hp, r: hr }, body: { p: [0, by, 0], r: [0.44 * s, 0.24 * s, 0.24 * s] }, ...H,
      top: [hp[0] - hr * 0.1, hp[1] + hr * 0.85, 0], tail: [-0.5 * s, by + 0.06 * s, 0], back: [-0.05 * s, by + 0.22 * s, 0], feet: legs,
    };
  },

  // bípede (répteis e anfíbios): tronco inclinado, cauda grossa, coxas fortes, braços curtos com mãos
  biped(B, g, c) {
    const s = 0.85 + 0.4 * g;
    const young = 1.25 - 0.25 * g;
    organic(B, [[-0.16 * s, 0.5 * s, 0], [0.02 * s, 0.62 * s, 0], [0.16 * s, 0.8 * s, 0], [0.2 * s, 0.92 * s, 0]], [0.21 * s, 0.24 * s, 0.2 * s, 0.15 * s], c.main);
    ellipsoid(B, [0.13 * s, 0.68 * s, 0], [0.14 * s, 0.22 * s, 0.16 * s], c.detail, 'std', [0, 0, -0.35]);
    // cauda grossa de réptil
    organic(B, [[-0.12 * s, 0.52 * s, 0], [-0.36 * s, 0.42 * s, 0], [-0.6 * s, 0.28 * s, 0], [-0.78 * s, 0.2 * s, 0]], [0.17 * s, 0.12 * s, 0.07 * s, 0.03 * s], c.main);
    const hr = 0.16 * s * young;
    const hp = [0.3 * s, 0.98 * s + hr * 0.4, 0];
    organic(B, [[0.18 * s, 0.86 * s, 0], [hp[0] - hr * 0.3, hp[1] - hr * 0.3, 0]], [0.13 * s, hr * 0.8], c.main, { seg: 10 });
    const H = snoutHead(B, hp, hr, 0.5, c, { nose: mix(c.main, OUT, 0.5), droop: 0.2, flat: 0.85, slit: true });
    const feet = [];
    for (const z of [0.16 * s, -0.16 * s]) {
      const side = z > 0 ? 'L' : 'R';
      B.group('leg' + side, [-0.02 * s, 0.52 * s, z], () => {
        organic(B, [[-0.02 * s, 0.52 * s, z], [0.12 * s, 0.34 * s, z * 1.1], [-0.02 * s, 0.15 * s, z * 1.05], [0.04 * s, 0.05 * s, z]], [0.13 * s, 0.09 * s, 0.055 * s, 0.05 * s], c.main, { seg: 16 });
        ellipsoid(B, [0.1 * s, 0.035 * s, z], [0.12 * s, 0.035 * s, 0.065 * s], c.shade);
        for (const dz of [-0.04, 0, 0.04]) B.add(GEO.cone, '#f1ece0', { p: [0.22 * s, 0.03 * s, z + dz * s], r: [0, 0, -1.45], s: [0.016 * s, 0.05 * s, 0.016 * s] }, 'gloss');
      });
      B.group('arm' + side, [0.17 * s, 0.82 * s, z * 1.05], () => {
        organic(B, [[0.17 * s, 0.82 * s, z * 1.05], [0.25 * s, 0.68 * s, z * 1.3], [0.36 * s, 0.64 * s, z * 1.15]], [0.055 * s, 0.042 * s, 0.035 * s], c.main, { seg: 10 });
        ellipsoid(B, [0.39 * s, 0.63 * s, z * 1.1], [0.045 * s, 0.03 * s, 0.04 * s], c.shade);
      });
      feet.push([0.16 * s, z]);
    }
    return {
      head: { p: hp, r: hr }, body: { p: [0.02 * s, 0.66 * s, 0], r: [0.24 * s, 0.3 * s, 0.22 * s] }, ...H,
      top: [hp[0] - hr * 0.1, hp[1] + hr * 0.85, 0], tail: [-0.78 * s, 0.2 * s, 0], back: [-0.08 * s, 0.82 * s, 0], feet,
    };
  },

  // planta: bulbo com casca de folha, folhas de verdade nos lados e raízes como pés
  plant(B, g, c) {
    const s = 0.8 + 0.4 * g;
    const r = 0.46 * s;
    const body = { p: S(0, r + 0.14, 0), r: [r, r * 0.95, r] };
    ellipsoid(B, body.p, [r, r * 0.95, r], c.main);
    ellipsoid(B, [r * 0.35, body.p[1] - r * 0.3, 0], [r * 0.6, r * 0.5, r * 0.74], c.detail);
    const leafShape = [[0, 0], [0.18, 0.1], [0.42, 0.12], [0.7, 0.05], [0.9, 0], [0.7, -0.07], [0.42, -0.12], [0.18, -0.1]];
    for (const z of [1, -1]) {
      B.add(extruded(leafShape, 0.02, 0.01), mix(c.main, '#14532d', 0.25), { p: [0.02, body.p[1] - r * 0.1, z * r * 0.85], r: [z * -1.2, z * -1.35, 0], s: (0.42 + 0.2 * g) * s });
      for (let i = 0; i < 3; i++) organic(B, [[0.02 * z + i * 0.08 - 0.08, 0.1, z * r * 0.35], [i * 0.12 - 0.12, 0.02, z * r * 0.55]], [0.05 * s, 0.025 * s], mix(c.shade, '#3f2a14', 0.5), { seg: 6, rad: 8 });
    }
    const head = { p: [body.p[0] + 0.02, body.p[1] + r * 0.12, 0], r: r * 0.95 };
    return { head, body, top: [0, body.p[1] + r * 0.9, 0], tail: [-r, body.p[1], 0], back: [-r * 0.3, body.p[1] + r * 0.7, 0], feet: [[0.1, 0.22 * s], [0.1, -0.22 * s]] };
  },

  // ave: corpo em gota, pescoço, bico em duas partes, asas de penas (fechadas ou abertas), cauda em leque, pernas finas
  bird(B, g, c, flying) {
    const s = 0.8 + 0.4 * g;
    const by = flying ? 0.95 * s : 0.5 * s;
    const young = 1.25 - 0.25 * g;
    organic(B, [[-0.32 * s, by + 0.04 * s, 0], [-0.08 * s, by, 0], [0.14 * s, by + 0.05 * s, 0], [0.24 * s, by + 0.15 * s, 0]], [0.08 * s, 0.21 * s, 0.2 * s, 0.13 * s], c.main);
    ellipsoid(B, [0.1 * s, by - 0.04 * s, 0], [0.2 * s, 0.16 * s, 0.15 * s], c.detail);
    const hr = 0.13 * s * young;
    const hp = [0.3 * s, by + 0.27 * s, 0];
    ellipsoid(B, hp, [hr * 1.1, hr, hr * 0.95], c.main);
    const beak = mix('#f59e0b', c.detail, 0.15);
    B.add(GEO.cone, beak, { p: [hp[0] + hr * 1.25, hp[1] - hr * 0.05, 0], r: [0, 0, -Math.PI / 2 - 0.15], s: [hr * 0.3, hr * 0.85, hr * 0.26] }, 'gloss');
    B.add(GEO.cone, mix(beak, OUT, 0.25), { p: [hp[0] + hr * 1.12, hp[1] - hr * 0.28, 0], r: [0, 0, -Math.PI / 2 + 0.1], s: [hr * 0.2, hr * 0.6, hr * 0.2] }, 'gloss');
    const feather = (p, len, wid, rz, ry, col) => B.add(GEO.sphere, col, { p, r: [0, ry, rz], s: [len, 0.012 * s, wid] });
    for (const z of [1, -1]) B.group((flying ? 'wing' : 'wingFold') + (z > 0 ? 'L' : 'R'), flying ? [0.08 * s, by + 0.12 * s, z * 0.1 * s] : [-0.04 * s, by + 0.07 * s, z * 0.18 * s], () => {
      if (flying) {
        // asa aberta: forma de asa com a borda de trás recortada em penas, e uma camada de penas menores por cima
        const W = [[0, 0], [0.06, 0.3], [0.02, 0.62], [-0.22, 1.0], [-0.3, 0.92], [-0.42, 0.8], [-0.36, 0.72], [-0.5, 0.6], [-0.42, 0.52], [-0.52, 0.4], [-0.42, 0.3], [-0.48, 0.18], [-0.36, 0.08], [-0.3, 0]];
        const span = 0.62 * s;
        const rx = z * (Math.PI / 2 - 1.05);
        B.add(extruded(W, 0.02, 0.012), c.shade, { p: [0.08 * s, by + 0.12 * s, z * 0.1 * s], r: [rx, 0, 0], s: [span, span, 1] });
        B.add(extruded(W.map(([x, y]) => [x * 0.75, y * 0.55]), 0.02, 0.012), mix(c.shade, c.main, 0.5), { p: [0.08 * s, by + 0.14 * s, z * 0.1 * s], r: [rx, 0, 0], s: [span, span, 1.4] });
        B.add(extruded(W.map(([x, y]) => [x * 0.3, 1 - (1 - y) * 0.35]), 0.02, 0.012), mix(c.shade, c.detail, 0.45), { p: [0.08 * s, by + 0.115 * s, z * 0.1 * s], r: [rx, 0, 0], s: [span, span, 1] });
      } else {
        // asa fechada: penas deitadas ao longo do corpo
        for (let i = 0; i < 5; i++) {
          const col = mix(c.shade, c.detail, i * 0.07);
          feather([-0.06 * s - i * 0.05 * s, by + 0.06 * s - i * 0.012 * s, z * (0.19 - i * 0.012) * s], (0.2 - i * 0.015) * s, 0.06 * s, 0.25 + i * 0.04, z * 0.08, col);
        }
      }
    });
    // cauda em leque
    for (let k = -3; k <= 3; k++) feather([-0.42 * s, by + 0.06 * s, k * 0.025 * s], 0.2 * s, 0.05 * s, 0.3, k * 0.18, mix(c.shade, OUT, Math.abs(k) * 0.05));
    if (!flying) {
      for (const z of [0.07 * s, -0.07 * s]) B.group(z > 0 ? 'legL' : 'legR', [0.02, by - 0.12 * s, z], () => {
        organic(B, [[0.02, by - 0.12 * s, z], [0.03 * s, 0.03, z]], [0.022 * s, 0.016 * s], beak, { seg: 6, rad: 8, bucket: 'gloss' });
        for (const [ry, l] of [[0, 0.08], [0.6, 0.06], [-0.6, 0.06], [Math.PI, 0.05]]) {
          B.add(GEO.cyl, beak, between([0.03 * s, 0.015, z], [0.03 * s + Math.cos(ry) * l * s, 0.008, z + Math.sin(ry) * l * s], 0.01 * s, 0.006 * s), 'gloss');
        }
      });
    }
    return {
      head: { p: hp, r: hr }, body: { p: [0, by, 0], r: [0.36 * s, 0.22 * s, 0.2 * s] }, mouth: false, float: flying,
      eyes: { p: [hp[0] + hr * 0.45, hp[1] + hr * 0.2, hr * 0.62], r: hr * 0.26, dir: [0.55, 0.05, 0.83] },
      top: [hp[0], hp[1] + hr * 0.9, 0], tail: [-0.55 * s, by, 0], back: [-0.1, by + 0.22 * s, 0],
    };
  },

  // inseto: cabeça, tórax e abdômen; seis patas articuladas; mandíbulas
  bug(B, g, c) {
    const s = 0.8 + 0.4 * g;
    const by = 0.3 * s;
    ellipsoid(B, [-0.28 * s, by + 0.04 * s, 0], [0.3 * s, 0.17 * s, 0.2 * s], c.main);
    for (let i = 1; i <= 4; i++) B.add(GEO.torus, mix(c.main, OUT, 0.35), { p: [-0.28 * s - (i - 2.5) * 0.1 * s, by + 0.04 * s, 0], r: [0, Math.PI / 2, 0], s: [0.165 * s * Math.sqrt(1 - ((i - 2.5) / 3.2) ** 2), 0.155 * s * Math.sqrt(1 - ((i - 2.5) / 3.2) ** 2), 0.12] });
    ellipsoid(B, [0.06 * s, by + 0.03 * s, 0], [0.14 * s, 0.12 * s, 0.13 * s], c.shade);
    const hr = 0.13 * s * (1.2 - 0.2 * g);
    const hp = [0.24 * s, by + 0.06 * s, 0];
    ellipsoid(B, hp, [hr, hr * 0.9, hr * 0.95], c.main);
    for (const z of [1, -1]) {
      B.add(GEO.cone, mix(c.shade, OUT, 0.4), { p: [hp[0] + hr * 0.95, hp[1] - hr * 0.45, z * hr * 0.3], r: [z * 0.5, 0, -2.1], s: [hr * 0.1, hr * 0.42, hr * 0.1] }, 'gloss');
      for (const [i, fx] of [[0, 0.12], [1, 0.03], [2, -0.07]].map(([i, x]) => [i, x * s])) {
        const sp = (i - 1) * 0.35;
        const knee = [fx + Math.sin(sp) * 0.1 * s, by + 0.12 * s, z * 0.26 * s];
        const foot = [fx + Math.sin(sp) * 0.22 * s, 0.01, z * 0.36 * s];
        B.group(`leg${i}${z > 0 ? 'L' : 'R'}`, [fx, by - 0.02 * s, z * 0.08 * s], () => {
          organic(B, [[fx, by - 0.02 * s, z * 0.08 * s], knee], [0.028 * s, 0.022 * s], mix(c.shade, OUT, 0.45), { seg: 6, rad: 8, bucket: 'gloss' });
          organic(B, [knee, foot], [0.02 * s, 0.01 * s], mix(c.shade, OUT, 0.45), { seg: 6, rad: 8, bucket: 'gloss' });
        });
      }
    }
    return {
      head: { p: hp, r: hr }, body: { p: [-0.28 * s, by + 0.04 * s, 0], r: [0.55 * s, 0.2 * s, 0.22 * s] }, mouth: false,
      eyes: { p: [hp[0] + hr * 0.45, hp[1] + hr * 0.25, hr * 0.6], r: hr * 0.34, dir: [0.6, 0.1, 0.8] },
      top: [hp[0], hp[1] + hr * 0.8, 0], tail: [-0.6 * s, by + 0.04 * s, 0], back: [-0.2 * s, by + 0.22 * s, 0],
    };
  },

  // gosma: massa que escorre e se espalha no chão
  blob(B, g, c) {
    const s = 0.8 + 0.45 * g;
    const r = 0.5 * s;
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const y = t * 1.5;
      const w = t < 0.1 ? 1.06 - t * 0.2 : Math.max(0.001, Math.sqrt(Math.max(0, 1 - ((y - 0.62) / 0.88) ** 2)) * 1.08);
      pts.push(new THREE.Vector2(w, y));
    }
    pts.push(new THREE.Vector2(0.001, 1.5));
    B.add(new THREE.LatheGeometry(pts, 32), c.main, { s: [r, r * 0.95, r * 0.92] });
    ellipsoid(B, [r * 0.3, r * 0.45, 0], [r * 0.6, r * 0.4, r * 0.7], c.detail);
    const body = { p: [0, r * 0.75, 0], r: [r * 1.1, r * 0.75, r] };
    const head = { p: [0.05, body.p[1] + r * 0.05, 0], r: r * 0.95 };
    return { head, body, top: [0, r * 1.4, 0], tail: [-r, body.p[1], 0], back: [-r * 0.3, body.p[1] + r * 0.6, 0] };
  },

  wisp(B, g, c) {
    const s = 0.8 + 0.45 * g;
    const r = 0.36 * s;
    const y = 0.75 * s + 0.25;
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const rr = t < 0.55 ? Math.sin((t / 0.55) * Math.PI * 0.5) : Math.cos(((t - 0.55) / 0.45) * Math.PI * 0.5) ** 0.7;
      pts.push(new THREE.Vector2(Math.max(0.001, rr), 1 - t * 2.1));
    }
    const lathe = new THREE.LatheGeometry(pts, 24);
    B.add(lathe, c.main, { p: [0, y - r * 0.15, 0], r: [0, 0, 0.35], s: [r, r, r] });
    const body = { p: [0, y, 0], r: [r, r, r] };
    const head = { p: [0.02, y + r * 0.15, 0], r: r * 0.98 };
    const er = r * (0.22 - 0.04 * g);
    return {
      head, body, float: true,
      eyes: { p: [r * 0.74, y - r * 0.02, r * 0.38], r: er, dir: [0.85, 0.05, 0.5] }, lid: false, mouth: [r * 0.86, y - r * 0.4, 0],
      top: [0, y + r * 0.95, 0], tail: [-r * 0.9, y - r * 1.4, 0], back: [-r * 0.4, y + r * 0.5, 0],
    };
  },

  // golem: de pedra, montado com rochas irregulares; de metal, placas com juntas
  golem(B, g, c, feats, sp) {
    const s = 0.85 + 0.45 * g;
    const by = 0.68 * s;
    const metal = sp && sp.types.includes('metal');
    const seed = sp ? hash(sp.id) * 10 : 1;
    const part = (p, sz, col, k) => {
      if (metal) B.add(roundedBox(sz[0] * 2, sz[1] * 2, sz[2] * 2, Math.min(...sz) * 0.35), col, { p });
      else B.add(rock(seed + k), col, { p, r: [k * 0.4, k * 0.9, k * 0.2], s: sz });
    };
    part([0, by, 0], [0.37 * s, 0.38 * s, 0.32 * s], c.main, 1);
    part([0.12 * s, by - 0.05 * s, 0], [0.2 * s, 0.22 * s, 0.26 * s], c.detail, 2);
    part([-0.02 * s, by - 0.36 * s, 0], [0.26 * s, 0.12 * s, 0.24 * s], c.shade, 3);
    for (const z of [1, -1]) {
      part([0, 0.2 * s, z * 0.17 * s], [0.14 * s, 0.24 * s, 0.14 * s], c.shade, 4 + z);
      part([0.02 * s, by + 0.14 * s, z * 0.38 * s], [0.17 * s, 0.16 * s, 0.16 * s], c.main, 6 + z);
      part([0.05 * s, by - 0.1 * s, z * 0.44 * s], [0.13 * s, 0.2 * s, 0.13 * s], c.shade, 8 + z);
      part([0.09 * s, by - 0.33 * s, z * 0.45 * s], [0.15 * s, 0.12 * s, 0.14 * s], c.main, 10 + z);
      if (metal) B.add(GEO.cyl, mix(c.shade, OUT, 0.4), { p: [0.03 * s, by + 0.02 * s, z * 0.47 * s], r: [Math.PI / 2, 0, 0], s: [0.07 * s, 0.12 * s, 0.07 * s] }, 'gloss');
    }
    const hr = 0.22 * s;
    const hp = [0.05 * s, by + 0.3 * s + hr * 0.6, 0];
    part(hp, [hr * 1.0, hr * 0.85, hr * 0.95], c.main, 12);
    if (metal) B.add(roundedBox(0.05 * s, hr * 0.4, hr * 1.5, 0.02), mix(c.shade, OUT, 0.5), { p: [hp[0] + hr * 0.95, hp[1] + hr * 0.15, 0] }, 'gloss');
    return {
      head: { p: hp, r: hr * 1.02 }, body: { p: [0, by, 0], r: [0.35 * s, 0.36 * s, 0.31 * s] },
      eyes: { p: [hp[0] + hr * 0.82, hp[1] + hr * 0.15, hr * 0.38], r: hr * 0.2, dir: [1, 0, 0.25] }, lid: mix(c.main, OUT, 0.2),
      mouth: [hp[0] + hr * 0.95, hp[1] - hr * 0.38, 0],
      top: [hp[0], hp[1] + hr * 0.85, 0], tail: [-0.35 * s, by, 0], back: [-0.1, by + 0.36 * s, 0], feet: [[0.1 * s, 0.18 * s], [0.1 * s, -0.18 * s]],
    };
  },

  // peixe: corpo fusiforme achatado dos lados, guelras, nadadeiras e cauda bifurcada
  fish(B, g, c) {
    const s = 0.8 + 0.4 * g;
    const y = 0.7;
    organic(B, [[-0.5 * s, 0, 0], [-0.25 * s, 0.01 * s, 0], [0.05 * s, 0.02 * s, 0], [0.32 * s, 0, 0], [0.45 * s, -0.03 * s, 0]], [0.06 * s, 0.2 * s, 0.3 * s, 0.24 * s, 0.1 * s], c.main, { m: { p: [0, y, 0], s: [1, 1, 0.55] }, rad: 18 });
    ellipsoid(B, [0.05 * s, y - 0.14 * s, 0], [0.34 * s, 0.13 * s, 0.13 * s], c.detail);
    for (const z of [1, -1]) {
      B.add(GEO.torus, mix(c.main, OUT, 0.4), { p: [0.24 * s, y, z * 0.1 * s], r: [0, z * 0.5, 0], s: [0.18 * s, 0.22 * s, 0.25] });
      B.add(extruded([[0, 0], [-0.2, 0.08], [-0.24, -0.04]], 0.015, 0.008), c.shade, { p: [0.18 * s, y - 0.1 * s, z * 0.14 * s], r: [z * 0.6, 0, 0.3], s }, 'gloss');
    }
    B.add(extruded([[0, 0], [-0.3, 0.36], [-0.2, 0.02], [-0.3, -0.36]], 0.03, 0.012), c.shade, { p: [-0.48 * s, y, 0], s: [s, s, 1] }, 'gloss');
    B.add(extruded([[0.18, 0], [-0.25, 0], [-0.18, 0.22], [0.05, 0.16]], 0.025, 0.01), c.shade, { p: [0, y + 0.22 * s, 0], s: [s, s, 1] }, 'gloss');
    const head = { p: [0.28 * s, y + 0.03, 0], r: 0.26 * s };
    return {
      head, body: { p: [0, y, 0], r: [0.5 * s, 0.3 * s, 0.17 * s] }, float: true,
      eyes: { p: [0.34 * s, y + 0.06 * s, 0.11 * s], r: 0.06 * s, dir: [0.35, 0, 0.94] }, lid: mix(c.main, OUT, 0.15),
      mouth: [0.47 * s, y - 0.04 * s, 0],
      top: [0.1, y + 0.3 * s, 0], tail: [-0.6 * s, y, 0], back: [0, y + 0.3 * s, 0],
    };
  },

  // serpente: corpo longo que afina, cabeça em cunha achatada, língua bifurcada
  serpent(B, g, c) {
    const s = 0.8 + 0.45 * g;
    const path = [[-0.78, 0.07, 0.22], [-0.45, 0.1, -0.22], [-0.05, 0.12, 0.18], [0.25, 0.2, 0.02], [0.36, 0.5, 0], [0.32, 0.86, 0]].map(([x, y, z]) => [x * s, y * s, z * s]);
    organic(B, path, [0.02 * s, 0.09 * s, 0.13 * s, 0.15 * s, 0.13 * s, 0.11 * s], c.main, { seg: 64, rad: 16 });
    organic(B, [[0.37 * s, 0.38 * s, 0], [0.43 * s, 0.62 * s, 0], [0.4 * s, 0.82 * s, 0]], [0.085 * s, 0.08 * s, 0.07 * s], c.detail, { seg: 14 });
    const hr = 0.17 * s * (1.2 - 0.2 * g);
    const hp = [0.42 * s, 0.95 * s, 0];
    organic(B, [[hp[0] - hr * 0.5, hp[1] - hr * 0.1, 0], [hp[0] + hr * 0.3, hp[1], 0], [hp[0] + hr * 1.2, hp[1] - hr * 0.12, 0]], [hr * 0.8, hr * 0.95, hr * 0.45], c.main, { m: { p: [0, 0, 0], s: [1, 1, 1] }, seg: 14 });
    // língua
    if (g >= 0.5) {
      const tp = [hp[0] + hr * 1.6, hp[1] - hr * 0.25, 0];
      organic(B, [[hp[0] + hr * 1.2, hp[1] - hr * 0.22, 0], tp], [hr * 0.04, hr * 0.03], '#be123c', { seg: 4, rad: 6, bucket: 'gloss' });
      for (const z of [1, -1]) organic(B, [tp, [tp[0] + hr * 0.25, tp[1] - hr * 0.05, z * hr * 0.12]], [hr * 0.03, hr * 0.015], '#be123c', { seg: 4, rad: 6, bucket: 'gloss' });
    }
    return {
      head: { p: hp, r: hr }, body: { p: [0, 0.2 * s, 0], r: [0.55 * s, 0.15 * s, 0.3 * s] },
      eyes: { p: [hp[0] + hr * 0.35, hp[1] + hr * 0.38, hr * 0.62], r: hr * 0.22, dir: [0.6, 0.15, 0.78], slit: true },
      jaw: [hp[0] - hr * 0.2, hp[1] - hr * 0.35, hp[0] + hr * 1.2, hp[1] - hr * 0.3, hr * 0.42],
      top: [hp[0], hp[1] + hr * 0.8, 0], tail: [-0.78 * s, 0.07 * s, 0.22 * s], back: [0.3 * s, 0.7 * s, 0],
    };
  },
};

// ------------------------------------------------------------------------------------------------ detalhes

function flame(B, p, k) {
  B.add(GEO.cone, '#f97316', { p: [p[0], p[1] + 0.12 * k, p[2]], s: [0.13 * k, 0.36 * k, 0.13 * k] }, 'glow');
  B.add(GEO.cone, '#fde047', { p: [p[0], p[1] + 0.07 * k, p[2]], s: [0.075 * k, 0.22 * k, 0.075 * k] }, 'glow');
  B.add(GEO.sphereLo, '#fb923c', { p: [p[0], p[1] - 0.04 * k, p[2]], s: 0.12 * k }, 'glow');
}

const FEATS = {
  ears(B, a, c, g) {
    const { p, r } = a.head;
    for (const z of [1, -1]) {
      const base = [p[0] - r * 0.15, p[1] + r * 0.75, z * r * 0.5];
      const h = r * (0.75 + 0.5 * g);
      B.add(GEO.cone, c.main, { p: [base[0], base[1] + h * 0.45, base[2] * 1.1], r: [z * 0.3, 0, 0.15], s: [r * 0.3, h, r * 0.2] });
      B.add(GEO.cone, c.detail, { p: [base[0] + r * 0.06, base[1] + h * 0.4, base[2] * 1.12], r: [z * 0.3, 0, 0.15], s: [r * 0.17, h * 0.7, r * 0.1] });
    }
  },
  tail(B, a, c, g) {
    const t = a.tail;
    const k = 0.7 + 0.5 * g;
    const pts = [t, [t[0] - 0.25 * k, t[1] + 0.05, 0], [t[0] - 0.42 * k, t[1] + 0.25 * k, 0], [t[0] - 0.45 * k, t[1] + 0.48 * k, 0]].map((q) => new THREE.Vector3(...q));
    B.group('tail', t, () => {
      B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.07 * k, 10), c.main, {});
      ellipsoid(B, pts[3].toArray(), [0.11 * k, 0.13 * k, 0.11 * k], c.detail);
      // a chama da ponta da cauda acompanha o balanço
      if (a.feats && a.feats.includes('flame')) flame(B, [pts[3].x, pts[3].y + 0.05, pts[3].z], 0.8 + 0.6 * g);
    });
    a.tailTip = pts[3].toArray();
    a.tailFlame = !!(a.feats && a.feats.includes('flame'));
  },
  flame(B, a, c, g) {
    if (a.tailFlame) return;
    const at = a.tailTip || (a.float ? a.top : a.tail);
    flame(B, [at[0], at[1] + 0.05, at[2]], 0.8 + 0.6 * g);
  },
  fins(B, a, c, g) {
    const b = a.back;
    B.add(extruded([[0, 0], [0.35, 0], [-0.1, 0.4 + 0.2 * g]], 0.04, 0.015), c.shade, { p: [b[0] - 0.1, b[1] - 0.05, 0] });
    for (const z of [1, -1]) B.add(GEO.cone, c.shade, { p: [a.body.p[0], a.body.p[1], z * a.body.r[2] * 1.05], r: [z * 1.3, 0, -0.6], s: [0.06, 0.28, 0.12] });
  },
  leaf(B, a, c, g) {
    const t = a.top;
    const lc = '#4ade80';
    for (const k of [-1, 1]) B.add(GEO.sphere, lc, { p: [t[0] - 0.02, t[1] + 0.12, k * 0.1], r: [k * 0.7, 0, 0.2], s: [0.07, 0.24 + 0.1 * g, 0.12] });
    stick(B, [t[0], t[1] - 0.04, 0], [t[0], t[1] + 0.1, 0], 0.025, '#15803d');
  },
  petals(B, a, c, g) {
    const t = a.top;
    const n = 6;
    const R = 0.15 + 0.1 * g;
    const pc = lum(c.detail) > 0.6 ? c.detail : '#fde68a';
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      B.add(GEO.sphere, pc, { p: [t[0] + Math.cos(ang) * R, t[1] + 0.08, Math.sin(ang) * R], r: [0, -ang, 0.25], s: [R * 0.8, 0.05, R * 0.45] });
    }
    ellipsoid(B, [t[0], t[1] + 0.1, 0], [R * 0.45, R * 0.35, R * 0.45], '#facc15');
  },
  crest(B, a, c, g) {
    const { p, r } = a.head;
    const n = 3 + Math.round(g * 2);
    for (let i = 0; i < n; i++) {
      const ang = 0.3 + (i / n) * 1.6;
      const x = p[0] - Math.cos(ang) * r * 0.2 - i * r * 0.18;
      B.add(GEO.cone, c.detail, { p: [x, p[1] + r * (0.95 + 0.15 * Math.sin(i)), 0], r: [0, 0, 0.35 + i * 0.12], s: [r * 0.14, r * (0.55 + 0.25 * g), r * 0.07] });
    }
  },
  teeth(B, a) {
    const { p, r } = a.head;
    for (const z of [0.12, -0.12]) B.add(GEO.cone, '#ffffff', { p: [p[0] + r * 0.9, p[1] - r * 0.52, z * r * 2], r: [Math.PI, 0, 0], s: [r * 0.07, r * 0.2, r * 0.07] }, 'gloss');
  },
  antenna(B, a, c) {
    const { p, r } = a.head;
    for (const z of [1, -1]) {
      const tip = [p[0] + r * 0.2, p[1] + r * 1.7, z * r * 0.55];
      stick(B, [p[0], p[1] + r * 0.75, z * r * 0.3], tip, r * 0.045, OUT);
      B.add(GEO.sphereLo, c.detail, { p: tip, s: r * 0.16 }, 'gloss');
    }
  },
  bolts(B, a, c, g) {
    const { p, r } = a.head;
    for (const [dx, dy, z, rot] of [[-0.9, 0.6, 0.9, 0.3], [-1.3, -0.1, -0.8, -0.4]]) {
      B.add(extruded(BOLT_PTS, 0.06, 0.02), '#facc15', { p: [p[0] + dx * r, p[1] + dy * r, z * r], r: [0, 0.4, rot], s: 0.16 + 0.08 * g }, 'glow');
    }
  },
  crystal(B, a, c, g) {
    const b = a.back;
    const col = mix(c.detail, '#a5f3fc', 0.35);
    const n = 2 + Math.round(g * 2);
    for (let i = 0; i < n; i++) {
      const x = b[0] + 0.15 - i * 0.16;
      B.add(GEO.octa, col, { p: [x, b[1] + 0.1 + 0.05 * (i % 2), (i % 2 ? 0.08 : -0.08)], r: [0.2 * i, 0, -0.3 + i * 0.1], s: [0.08, 0.22 + 0.06 * (i % 2) + 0.1 * g, 0.08] }, 'gloss');
    }
  },
  drops(B, a, c) {
    const { p, r } = a.head;
    for (const [dx, dy, z] of [[-1.1, 0.5, 0.8], [-0.7, 1.2, -0.7], [-1.5, -0.2, -0.4]]) {
      const q = [p[0] + dx * r, p[1] + dy * r, z * r];
      B.add(GEO.sphereLo, '#7dd3fc', { p: q, s: r * 0.14 }, 'gloss');
      B.add(GEO.cone, '#7dd3fc', { p: [q[0], q[1] + r * 0.17, q[2]], s: [r * 0.12, r * 0.22, r * 0.12] }, 'gloss');
    }
  },
  spots(B, a, c) {
    const { p, r } = a.body;
    const col = lum(c.main) > 0.5 ? mix(c.shade, OUT, 0.15) : c.detail;
    for (const [u, v, k] of [[0.3, 0.6, 0.16], [-0.3, 0.75, 0.13], [-0.6, 0.35, 0.11], [0.05, 0.85, 0.1]]) {
      for (const z of [1, -1]) {
        const q = [p[0] + u * r[0], p[1] + v * r[1] * 0.6, z * r[2] * Math.sqrt(Math.max(0.05, 1 - u * u - (v * 0.6) ** 2))];
        B.add(GEO.sphereLo, col, { p: q, s: [k * r[0] * 0.7, k * r[1], k * 0.4] });
      }
    }
  },
  smoke(B, a) {
    const t = a.tail;
    for (let i = 0; i < 4; i++) B.add(GEO.sphereLo, i % 2 ? '#a8a29e' : '#d6d3d1', { p: [t[0] - 0.1 - i * 0.12, t[1] + i * 0.13, (i % 2 ? 0.05 : -0.05)], s: 0.07 + i * 0.03 }, 'clear');
  },
  horns(B, a, c, g) {
    const { p, r } = a.head;
    const col = lum(c.detail) > 0.5 ? c.detail : '#f5f5f4';
    for (const z of [1, -1]) {
      const pts = [[p[0] + r * 0.1, p[1] + r * 0.7, z * r * 0.45], [p[0] + r * 0.05, p[1] + r * 1.1, z * r * 0.6], [p[0] - r * 0.3, p[1] + r * (1.35 + 0.3 * g), z * r * 0.6]].map((q) => new THREE.Vector3(...q));
      B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r * 0.1, 8), col, {}, 'gloss');
      B.add(GEO.cone, col, { p: pts[2].toArray(), r: [0, 0, 0.9], s: [r * 0.1, r * 0.2, r * 0.1] }, 'gloss');
    }
  },
  halo(B, a) {
    const t = a.top;
    B.add(GEO.torus, '#fde047', { p: [t[0], t[1] + 0.22, 0], r: [Math.PI / 2, 0, 0.15], s: [0.2, 0.2, 0.3] }, 'glow');
  },
  stars(B, a, c, g) {
    const { p, r } = a.head;
    for (const [dx, dy, z, k] of [[-1.2, 0.9, 0.8, 0.13], [0.6, 1.3, -0.9, 0.1], [-1.6, -0.2, -0.6, 0.09]]) {
      B.add(extruded(starPts(4, 1, 0.35), 0.05, 0.015), '#fef3c7', { p: [p[0] + dx * r, p[1] + dy * r, z * r], r: [0, 0.6, 0], s: k + 0.05 * g }, 'glow');
    }
  },
  frost(B, a, c, g) {
    const b = a.back;
    for (let i = 0; i < 4; i++) B.add(GEO.cone4, '#e0f2fe', { p: [b[0] + 0.15 - i * 0.12, b[1] + 0.08, (i % 2 ? 0.07 : -0.07)], r: [(i % 2 ? 0.3 : -0.3), 0, 0.2], s: [0.05, 0.2 + 0.1 * g, 0.05] }, 'gloss');
  },
  gears(B, a, c) {
    const { p, r } = a.body;
    B.add(extruded(gearPts(8, 1, 0.75), 0.25, 0.03), '#facc15', { p: [p[0] - r[0] * 0.15, p[1] + r[1] * 0.1, r[2] * 1.02], s: [r[1] * 0.45, r[1] * 0.45, 0.2] }, 'gloss');
    B.add(GEO.cyl, OUT, { p: [p[0] - r[0] * 0.15, p[1] + r[1] * 0.1, r[2] * 1.06], r: [Math.PI / 2, 0, 0], s: [r[1] * 0.14, 0.04, r[1] * 0.14] });
  },
  cap(B, a, c) {
    const t = a.top;
    const R = a.head.r * 1.25;
    B.add(GEO.hemi, c.main, { p: [t[0], t[1] - 0.05, 0], s: [R, R * 0.7, R] });
    for (const [u, w] of [[0.3, 0.4], [-0.4, 0.2], [0.1, -0.5], [-0.2, -0.3]]) B.add(GEO.sphereLo, '#ffffff', { p: [t[0] + u * R, t[1] + R * 0.45, w * R], s: [R * 0.14, R * 0.08, R * 0.14] });
  },
  wings(B, a, c, g) {
    const b = a.back;
    for (const z of [1, -1]) B.group(z > 0 ? 'featWingL' : 'featWingR', [b[0] + 0.05, b[1], z * 0.12], () => {
      B.add(extruded([[0, 0], [-0.2, 0.55], [-0.6, 0.75], [-0.75, 0.35], [-0.5, 0.05]], 0.03, 0.01), mix(c.detail, '#ffffff', 0.2), { p: [b[0] + 0.05, b[1], z * 0.12], r: [z * -0.5, 0, 0], s: 0.8 + 0.5 * g }, 'clear');
    });
  },
  mane(B, a, c) {
    const { p, r } = a.head;
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      B.add(GEO.sphereLo, c.detail, { p: [p[0] - r * 0.45, p[1] + Math.sin(ang) * r * 0.9, Math.cos(ang) * r * 0.9], s: r * 0.35 });
    }
  },
  shell(B, a, c) {
    const { p, r } = a.body;
    B.add(GEO.hemi, c.shade, { p: [p[0] - r[0] * 0.1, p[1] + r[1] * 0.2, 0], s: [r[0] * 0.95, r[1] * 1.0, r[2] * 1.1] });
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      B.add(GEO.sphereLo, mix(c.shade, c.detail, 0.5), { p: [p[0] - r[0] * 0.1 + Math.cos(ang) * r[0] * 0.45, p[1] + r[1] * 0.95, Math.sin(ang) * r[2] * 0.5], s: [r[0] * 0.18, r[1] * 0.12, r[2] * 0.2] });
    }
  },
  spikes(B, a, c, g) {
    const b = a.back;
    for (let i = 0; i < 4; i++) B.add(GEO.cone, c.detail, { p: [b[0] + 0.2 - i * 0.16, b[1] + 0.06, 0], r: [0, 0, 0.35], s: [0.06, 0.2 + 0.06 * g, 0.06] }, 'gloss');
  },
  mask(B, a) {
    const { p, r } = a.head;
    B.add(GEO.torus, OUT, { p: [p[0], p[1] + r * 0.12, 0], r: [Math.PI / 2, 0, 0], s: [r * 1.0, r * 1.0, r * 0.9] });
  },
  claws(B, a) {
    if (!a.feet) return;
    for (const [x, z] of a.feet) for (const dz of [-0.05, 0, 0.05]) B.add(GEO.cone, '#ffffff', { p: [x + 0.06, 0.03, z + dz], r: [0, 0, -1.3], s: [0.025, 0.08, 0.025] }, 'gloss');
  },
  cloud(B, a) {
    const t = a.tail;
    for (const [dx, dy, k] of [[0, 0, 0.18], [-0.18, 0.08, 0.15], [-0.08, 0.2, 0.13]]) B.add(GEO.sphere, '#f8fafc', { p: [t[0] + dx, t[1] + dy, 0], s: k });
  },
  tentacles(B, a, c) {
    const { p, r } = a.body;
    for (let i = 0; i < 5; i++) {
      const z = (i - 2) * r[2] * 0.4;
      const pts = [[p[0] + 0.05, p[1] - r[1] * 0.6, z], [p[0] + 0.12, p[1] - r[1] * 1.3, z * 1.1], [p[0] - 0.05, p[1] - r[1] * 2, z * 1.2]].map((q) => new THREE.Vector3(...q));
      B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.035, 8), c.shade, {});
    }
  },
  blade(B, a) {
    const t = a.tail;
    B.add(extruded([[0, 0], [0.12, 0.05], [0.5, 0.45], [0.05, 0.12]], 0.02, 0.008), '#e2e8f0', { p: [t[0] - 0.1, t[1], 0], r: [0, 0, 1.4] }, 'gloss');
  },
};

// ------------------------------------------------------------------------------------------------ animação

/**
 * Põe a fera numa pose: walk = fase do passo (radianos) e quanto anda (0 parada … 1 andando);
 * flap = fase da batida de asas (radianos). Mexe só nas peças móveis (patas, asas, cauda).
 */
/**
 * Rastejo da serpente: uma onda lateral corre da cabeça para a cauda (deforma os vértices do corpo).
 * A parte do corpo no chão ondula inteira; o pescoço erguido e a cabeça quase não se mexem, como numa cobra de verdade.
 */
function slitherPose(model, phase) {
  const S = model.userData.slither;
  if (!S.meshes) {
    S.meshes = [];
    const seen = new Map();
    const box = new THREE.Box3();
    for (const o of model.children) {
      if (!o.isMesh) continue;
      const pos = o.geometry.attributes.position;
      if (!seen.has(o.geometry)) seen.set(o.geometry, { pos, orig: pos.array.slice() });
      box.expandByObject(o);
    }
    S.meshes = [...seen.values()];
    S.minX = box.min.x;
    S.len = Math.max(0.01, box.max.x - box.min.x);
    S.y0 = box.min.y;
    S.h = Math.max(0.01, box.max.y - box.min.y);
  }
  const amp = S.len * 0.075;
  const k = (Math.PI * 2) / (S.len * 0.62);
  for (const { pos, orig } of S.meshes) {
    const a = pos.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = orig[i];
      const y = orig[i + 1];
      // peso: 1 no chão, some ao subir pelo pescoço; a ponta da cauda balança um pouco mais
      const up = (y - S.y0) / S.h;
      let w = up < 0.3 ? 1 : up > 0.62 ? 0 : 1 - (up - 0.3) / 0.32;
      w *= 1 + Math.max(0, 0.25 - (x - S.minX) / S.len) * 1.6;
      a[i + 2] = orig[i + 2] + Math.sin(k * x + phase) * amp * w;
    }
    pos.needsUpdate = true;
  }
}

export function poseCreature(model, { walk = 0, amount = 0, flap = null, t = 0, slither = null } = {}) {
  if (slither != null && model.userData.slither) slitherPose(model, slither);
  const A = model.userData.anim || {};
  const sw = (k, off = 0) => Math.sin(walk + off) * k * amount;
  // quadrúpede: passo cruzado (dianteira esquerda com traseira direita)
  if (A.legFL) A.legFL.rotation.z = sw(0.55);
  if (A.legBR) A.legBR.rotation.z = sw(0.5);
  if (A.legFR) A.legFR.rotation.z = sw(0.55, Math.PI);
  if (A.legBL) A.legBL.rotation.z = sw(0.5, Math.PI);
  // bípede e aves: pernas alternadas, braços ao contrário
  if (A.legL) A.legL.rotation.z = sw(0.6);
  if (A.legR) A.legR.rotation.z = sw(0.6, Math.PI);
  if (A.armL) A.armL.rotation.z = sw(0.45, Math.PI);
  if (A.armR) A.armR.rotation.z = sw(0.45);
  // inseto: trípode alternado
  for (let i = 0; i < 3; i++) {
    const l = A[`leg${i}L`];
    const r = A[`leg${i}R`];
    if (l) l.rotation.y = sw(0.45, i % 2 ? Math.PI : 0);
    if (r) r.rotation.y = sw(0.45, i % 2 ? 0 : Math.PI);
  }
  if (A.tail) A.tail.rotation.y = Math.sin(t * 2.2) * 0.18 + Math.sin(walk) * 0.12 * amount;
  if (flap != null) {
    // asas: descida rápida e subida mais lenta, como uma batida de verdade
    const f = Math.sin(flap) * 0.62 + Math.sin(flap * 2) * 0.12;
    if (A.wingL) A.wingL.rotation.x = f;
    if (A.wingR) A.wingR.rotation.x = -f;
    const k = model.userData.bugWings ? 0.5 : 0.42;
    if (A.featWingL) A.featWingL.rotation.x = Math.sin(flap) * k;
    if (A.featWingR) A.featWingR.rotation.x = -Math.sin(flap) * k;
  }
}

// ------------------------------------------------------------------------------------------------ montagem

/** Modelo 3D de uma espécie (Group). Altura aproximada em unidades: ~1 a 2. */
export function buildCreature(speciesId, opts = {}) {
  const sp = SPECIES[speciesId];
  const B = new Builder();
  if (!sp) {
    ellipsoid(B, [0, 0.4, 0], [0.4, 0.4, 0.4], '#a8a29e');
    return B.build();
  }
  const seed = hash(sp.id);
  let [main, shade, detail] = sp.pal;
  if (opts.shiny) {
    main = mix(main, '#f0abfc', 0.55);
    shade = mix(shade, '#7e22ce', 0.5);
  }
  const c = { main, shade, detail };
  const g = sp.growth;
  const flying = sp.plan === 'bird' && (g >= 0.85 || sp.legendary || (sp.types.includes('vento') && g >= 0.5));
  const fn = PLANS[sp.plan] || PLANS.blob;
  B.skin = skinOf(sp);
  const a = fn(B, g, c, sp.plan === 'bird' ? flying : sp.feats, sp);
  B.skin = null;
  a.feats = sp.feats;
  for (const f of sp.feats) if (FEATS[f] && f !== 'flame') FEATS[f](B, a, c, g);
  if (sp.feats.includes('flame')) FEATS.flame(B, a, c, g);
  const el = ELEMENTS[sp.types[0]];
  const iris = el ? mix(el.dark, OUT, 0.15) : '#3b2f5c';
  face(B, a, g, seed, sp.legendary, iris, c);
  // emblema do elemento no peito das formas finais
  if ((g >= 0.85 || sp.legendary) && el && a.body && !['bird', 'wisp', 'fish', 'bug'].includes(sp.plan)) {
    const { p, r } = a.body;
    B.add(GEO.octa, el.color, { p: [p[0] + r[0] * 0.92, p[1] + r[1] * 0.1, 0], r: [0, 0, 0], s: [0.03, r[1] * 0.22, r[1] * 0.16] }, 'glow');
  }
  const group = B.build();
  if (sp.legendary) {
    const aura = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: detail, transparent: true, opacity: 0.16, depthWrite: false }));
    const box = new THREE.Box3().setFromObject(group);
    const ctr = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    aura.position.copy(ctr);
    aura.scale.setScalar(Math.max(size.x, size.y, size.z) * 0.7);
    group.add(aura);
  }
  const scale = sp.legendary ? 1.25 : 1;
  group.scale.setScalar(scale);
  Object.assign(group.userData, { float: !!a.float, species: sp.id, flap: !!(B.groups.wingL || B.groups.featWingL), bugWings: sp.plan === 'bug', slither: sp.plan === 'serpent' ? {} : null });
  return group;
}
