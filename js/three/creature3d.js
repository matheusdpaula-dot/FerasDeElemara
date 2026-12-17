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

/** Olho: esclera, íris na cor do elemento, pupila e brilhos. dir = para onde o olho aponta (vetor). */
function eye(B, p, r, iris, dir, fierce) {
  const d = new THREE.Vector3(...dir).normalize();
  const at = (k) => [p[0] + d.x * r * k, p[1] + d.y * r * k, p[2] + d.z * r * k];
  const yaw = Math.atan2(-d.z, d.x);
  B.add(GEO.sphere, '#ffffff', { p, r: [0, yaw, 0], s: [r * 0.55, r * 1.05, r * 0.85] }, 'gloss');
  B.add(GEO.sphere, iris, { p: at(0.42), r: [0, yaw, 0], s: [r * 0.22, r * 0.72, r * 0.6] }, 'gloss');
  B.add(GEO.sphere, OUT, { p: at(0.55), r: [0, yaw, 0], s: [r * 0.14, r * 0.46, r * 0.38] }, 'gloss');
  const up = [p[0] + d.x * r * 0.62, p[1] + r * 0.38, p[2] + d.z * r * 0.62 - d.x * r * 0.18];
  B.add(GEO.sphereLo, '#ffffff', { p: up, s: r * 0.17 }, 'glow');
  B.add(GEO.sphereLo, '#ffffff', { p: [p[0] + d.x * r * 0.62, p[1] - r * 0.28, p[2] + d.z * r * 0.62 + d.x * r * 0.15], s: r * 0.08 }, 'glow');
  if (fierce) {
    // sobrancelha brava
    const side = Math.sign(p[2]) || 1;
    B.add(GEO.box, OUT, { p: [p[0] + d.x * r * 0.4, p[1] + r * 1.05, p[2]], r: [side * -0.45, yaw, 0], s: [r * 0.3, r * 0.22, r * 1.2] });
  }
}

function face(B, a, g, seed, legendary, iris) {
  const h = a.head;
  const r = h.r;
  const fierce = legendary || g >= 0.85;
  const er = r * (0.3 - 0.07 * g);
  const fx = h.p[0] + r * 0.78;
  const fy = h.p[1] + r * 0.12;
  const spread = r * 0.42;
  eye(B, [fx, fy, spread], er, iris, [0.85, 0, 0.5], fierce);
  eye(B, [fx, fy, -spread], er, iris, [0.85, 0, -0.5], fierce);
  if (a.mouth !== false) {
    const m = a.mouth || [h.p[0] + r * 0.93, h.p[1] - r * 0.35, 0];
    if (fierce && seed > 0.5) {
      B.add(GEO.sphere, '#7f1d1d', { p: m, s: [r * 0.08, r * 0.12, r * 0.24] });
      B.add(GEO.cone, '#ffffff', { p: [m[0] + r * 0.02, m[1] + r * 0.06, r * 0.12], r: [Math.PI, 0, 0], s: [r * 0.05, r * 0.12, r * 0.05] });
      B.add(GEO.cone, '#ffffff', { p: [m[0] + r * 0.02, m[1] + r * 0.06, -r * 0.12], r: [Math.PI, 0, 0], s: [r * 0.05, r * 0.12, r * 0.05] });
    } else {
      B.add(GEO.torus, OUT, { p: m, r: [0, Math.PI / 2, Math.PI], s: [r * 0.16, r * 0.12, r * 0.4] });
    }
  }
  if (g < 0.5) {
    B.add(GEO.sphereLo, '#fb7185', { p: [fx - r * 0.12, fy - r * 0.38, r * 0.66], s: [r * 0.08, r * 0.09, r * 0.14] });
    B.add(GEO.sphereLo, '#fb7185', { p: [fx - r * 0.12, fy - r * 0.38, -r * 0.66], s: [r * 0.08, r * 0.09, r * 0.14] });
  }
}

// ------------------------------------------------------------------------------------------------ formas

const PLANS = {
  quad(B, g, c) {
    const L = 0.55 + 0.22 * g;
    const by = 0.5 + 0.18 * g;
    const body = { p: S(0, by, 0), r: [L, 0.3 + 0.08 * g, 0.3 + 0.06 * g] };
    ellipsoid(B, body.p, body.r, c.main);
    ellipsoid(B, [0.12, by - 0.12, 0], [L * 0.62, 0.2, 0.25], c.detail);
    const lw = 0.11 + 0.04 * g;
    const legs = [[L * 0.55, 0.2], [L * 0.55, -0.2], [-L * 0.6, 0.2], [-L * 0.6, -0.2]];
    for (const [x, z] of legs) {
      stick(B, [x, by - 0.05, z], [x, lw, z], lw, x > 0 ? c.main : c.shade);
      ellipsoid(B, [x + 0.04, lw * 0.7, z], [lw * 1.3, lw * 0.75, lw * 1.15], c.shade);
    }
    const hr = 0.33 - 0.02 * g;
    const head = { p: S(L * 0.95, by + 0.3 + 0.08 * g, 0), r: hr };
    ellipsoid(B, head.p, [hr, hr * 0.95, hr * 0.95], c.main);
    ellipsoid(B, [head.p[0] + hr * 0.72, head.p[1] - hr * 0.3, 0], [hr * 0.45, hr * 0.32, hr * 0.42], c.detail);
    ellipsoid(B, [head.p[0] + hr * 1.12, head.p[1] - hr * 0.22, 0], [hr * 0.1, hr * 0.08, hr * 0.13], OUT, 'gloss');
    return {
      head, body,
      mouth: [head.p[0] + hr * 1.05, head.p[1] - hr * 0.5, 0],
      top: [head.p[0] - hr * 0.1, head.p[1] + hr * 0.8, 0],
      tail: [-L * 0.95, by + 0.08, 0],
      back: [-0.05, by + body.r[1] * 0.9, 0],
      feet: legs.slice(0, 2).map(([x, z]) => [x + 0.1, z]),
    };
  },

  biped(B, g, c) {
    const s = 0.85 + 0.35 * g;
    const by = 0.6 * s;
    const body = { p: S(0, by, 0), r: [0.38 * s, 0.45 * s, 0.38 * s] };
    ellipsoid(B, body.p, body.r, c.main);
    ellipsoid(B, [0.14 * s, by - 0.04, 0], [0.26 * s, 0.34 * s, 0.3 * s], c.detail);
    for (const z of [0.2 * s, -0.2 * s]) {
      stick(B, [0, by - 0.25 * s, z], [0.03, 0.12 * s, z], 0.11 * s, c.main);
      ellipsoid(B, [0.08 * s, 0.07 * s, z], [0.17 * s, 0.08 * s, 0.12 * s], c.shade);
      stick(B, [0.02, by + 0.18 * s, z * 1.85], [0.2 * s, by - 0.08 * s, z * 2.05], 0.08 * s, c.main);
    }
    const hr = 0.36 * s;
    const head = { p: S(0.04, by + 0.45 * s + hr * 0.55, 0), r: hr };
    ellipsoid(B, head.p, [hr, hr * 0.94, hr], c.main);
    ellipsoid(B, [head.p[0] + hr * 0.72, head.p[1] - hr * 0.34, 0], [hr * 0.36, hr * 0.28, hr * 0.5], c.detail);
    return {
      head, body,
      top: [head.p[0], head.p[1] + hr * 0.85, 0],
      tail: [-0.34 * s, by - 0.15 * s, 0],
      back: [-0.25 * s, by + 0.2 * s, 0],
      feet: [[0.12 * s, 0.2 * s], [0.12 * s, -0.2 * s]],
    };
  },

  plant(B, g, c) {
    const s = 0.8 + 0.4 * g;
    const r = 0.48 * s;
    const body = { p: S(0, r + 0.12, 0), r: [r, r * 0.95, r] };
    ellipsoid(B, body.p, body.r, c.main);
    ellipsoid(B, [r * 0.35, body.p[1] - r * 0.28, 0], [r * 0.62, r * 0.55, r * 0.75], c.detail);
    for (const z of [0.22 * s, -0.22 * s]) ellipsoid(B, [0.08, 0.1, z], [0.15 * s, 0.09 * s, 0.13 * s], c.shade);
    const head = { p: [body.p[0] + 0.02, body.p[1] + r * 0.12, 0], r: r * 0.95 };
    return { head, body, top: [0, body.p[1] + r * 0.9, 0], tail: [-r, body.p[1], 0], back: [-r * 0.3, body.p[1] + r * 0.7, 0], feet: [[0.1, 0.22 * s], [0.1, -0.22 * s]] };
  },

  bird(B, g, c, flying) {
    const s = 0.8 + 0.4 * g;
    const by = flying ? 0.95 * s : 0.55 * s;
    const body = { p: S(0, by, 0), r: [0.42 * s, 0.32 * s, 0.3 * s] };
    ellipsoid(B, body.p, body.r, c.main, 'std', [0, 0, 0.25]);
    ellipsoid(B, [0.15 * s, by - 0.08 * s, 0], [0.25 * s, 0.22 * s, 0.22 * s], c.detail);
    const hr = 0.26 * s;
    const head = { p: S(0.36 * s, by + 0.3 * s, 0), r: hr };
    ellipsoid(B, head.p, [hr, hr, hr * 0.95], c.main);
    // bico
    B.add(GEO.cone, '#f59e0b', { p: [head.p[0] + hr * 1.12, head.p[1] - hr * 0.15, 0], r: [0, 0, -Math.PI / 2], s: [hr * 0.28, hr * 0.7, hr * 0.24] }, 'gloss');
    // asas
    for (const side of [1, -1]) {
      if (flying) {
        // asas abertas, para os lados e um pouco para cima, com pontas mais claras
        B.add(GEO.sphere, c.shade, { p: [-0.05 * s, by + 0.2 * s, side * 0.55 * s], r: [side * -0.45, 0, 0.12], s: [0.3 * s, 0.05 * s, 0.5 * s] });
        B.add(GEO.sphere, mix(c.shade, c.detail, 0.45), { p: [-0.12 * s, by + 0.36 * s, side * 0.92 * s], r: [side * -0.6, 0, 0.2], s: [0.22 * s, 0.04 * s, 0.26 * s] });
      } else {
        B.add(GEO.sphere, c.shade, { p: [-0.06 * s, by + 0.02 * s, side * 0.27 * s], r: [0, 0, 0.35], s: [0.36 * s, 0.2 * s, 0.06 * s] });
      }
    }
    // cauda em leque
    for (const k of [-1, 0, 1]) B.add(GEO.sphere, c.shade, { p: [-0.48 * s, by + 0.05 * s, k * 0.08 * s], r: [k * 0.3, 0, 0.35], s: [0.26 * s, 0.05 * s, 0.09 * s] });
    if (!flying) for (const z of [0.1 * s, -0.1 * s]) stick(B, [0.04, by - 0.28 * s, z], [0.07, 0.03, z], 0.035 * s, '#f59e0b');
    return { head, body, mouth: false, float: flying, top: [head.p[0], head.p[1] + hr * 0.9, 0], tail: [-0.55 * s, by, 0], back: [-0.1, by + 0.3 * s, 0] };
  },

  bug(B, g, c, feats) {
    const s = 0.8 + 0.4 * g;
    const by = 0.32 * s;
    const n = 3;
    for (let i = 0; i < n; i++) {
      const x = -0.32 * s * i;
      const r = (0.26 - i * 0.02) * s;
      ellipsoid(B, [x, by + 0.02 * Math.sin(i), 0], [r, r * 0.9, r * 0.95], i % 2 ? c.shade : c.main);
      for (const z of [1, -1]) stick(B, [x, by - 0.05, z * r * 0.7], [x + 0.06, 0.02, z * r * 1.6], 0.025 * s, OUT);
    }
    const hr = 0.27 * s;
    const head = { p: S(0.3 * s, by + 0.12 * s, 0), r: hr };
    ellipsoid(B, head.p, [hr, hr * 0.95, hr], c.main);
    const body = { p: [-0.32 * s, by, 0], r: [0.6 * s, 0.24 * s, 0.25 * s] };
    return { head, body, top: [head.p[0], head.p[1] + hr * 0.8, 0], tail: [-0.85 * s, by, 0], back: [-0.25 * s, by + 0.25 * s, 0] };
  },

  blob(B, g, c) {
    const s = 0.8 + 0.45 * g;
    const r = 0.5 * s;
    const body = { p: S(0, r * 0.78, 0), r: [r * 1.1, r * 0.8, r * 1.05] };
    ellipsoid(B, body.p, body.r, c.main);
    ellipsoid(B, [r * 0.35, body.p[1] - r * 0.25, 0], [r * 0.6, r * 0.45, r * 0.75], c.detail);
    const head = { p: [0.05, body.p[1] + r * 0.05, 0], r: r * 0.95 };
    return { head, body, top: [0, body.p[1] + r * 0.75, 0], tail: [-r, body.p[1], 0], back: [-r * 0.3, body.p[1] + r * 0.6, 0] };
  },

  wisp(B, g, c) {
    const s = 0.8 + 0.45 * g;
    const r = 0.36 * s;
    const y = 0.75 * s + 0.25;
    // gota: esfera + cauda torcida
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
    return { head, body, float: true, top: [0, y + r * 0.95, 0], tail: [-r * 0.9, y - r * 1.4, 0], back: [-r * 0.4, y + r * 0.5, 0] };
  },

  golem(B, g, c) {
    const s = 0.85 + 0.45 * g;
    const by = 0.68 * s;
    B.add(roundedBox(0.7 * s, 0.72 * s, 0.62 * s, 0.12 * s), c.main, { p: [0, by, 0] });
    B.add(roundedBox(0.36 * s, 0.4 * s, 0.5 * s, 0.08 * s), c.detail, { p: [0.2 * s, by - 0.02, 0] });
    for (const z of [0.18 * s, -0.18 * s]) B.add(roundedBox(0.22 * s, 0.34 * s, 0.22 * s, 0.06 * s), c.shade, { p: [0, 0.17 * s, z] });
    for (const z of [0.47 * s, -0.47 * s]) B.add(roundedBox(0.22 * s, 0.58 * s, 0.22 * s, 0.07 * s), c.shade, { p: [0.04, by - 0.1 * s, z], r: [z > 0 ? 0.12 : -0.12, 0, 0] });
    const hr = 0.25 * s;
    const head = { p: S(0.05, by + 0.36 * s + hr * 0.75, 0), r: hr };
    B.add(roundedBox(hr * 1.9, hr * 1.7, hr * 1.9, 0.07 * s), c.main, { p: head.p });
    // rachaduras
    B.add(GEO.box, mix(c.shade, OUT, 0.4), { p: [0.36 * s, by + 0.12 * s, 0.12 * s], r: [0.5, 0, 0], s: [0.01, 0.2 * s, 0.025 * s] });
    const body = { p: [0, by, 0], r: [0.35 * s, 0.36 * s, 0.31 * s] };
    return { head: { p: head.p, r: hr * 1.02 }, body, top: [head.p[0], head.p[1] + hr * 0.85, 0], tail: [-0.35 * s, by, 0], back: [-0.1, by + 0.36 * s, 0], feet: [[0.1 * s, 0.18 * s], [0.1 * s, -0.18 * s]] };
  },

  fish(B, g, c) {
    const s = 0.8 + 0.4 * g;
    const y = 0.7;
    const body = { p: [0, y, 0], r: [0.5 * s, 0.32 * s, 0.2 * s] };
    ellipsoid(B, body.p, body.r, c.main);
    ellipsoid(B, [0.05, y - 0.1 * s, 0], [0.38 * s, 0.18 * s, 0.17 * s], c.detail);
    B.add(extruded([[0, 0], [-0.45, 0.38], [-0.35, 0], [-0.45, -0.38]], 0.05 * s, 0.02), c.shade, { p: [-0.42 * s, y, 0], s: [s, s, 1] });
    B.add(extruded([[0, 0], [0.3, 0], [-0.1, 0.32]], 0.04, 0.015), c.shade, { p: [0, y + 0.26 * s, 0], s: [s, s, 1] });
    const head = { p: [0.22 * s, y + 0.05, 0], r: 0.3 * s };
    return { head, body, float: true, top: [0.1, y + 0.3 * s, 0], tail: [-0.6 * s, y, 0], back: [0, y + 0.3 * s, 0] };
  },

  serpent(B, g, c) {
    const s = 0.8 + 0.45 * g;
    const pts = [
      [-0.7, 0.14, 0.15], [-0.35, 0.16, -0.2], [0.05, 0.18, 0.15], [0.3, 0.3, 0.05], [0.38, 0.62, 0], [0.32, 0.92, 0],
    ].map(([x, y, z]) => new THREE.Vector3(x * s, y * s, z * s));
    const curve = new THREE.CatmullRomCurve3(pts);
    const r0 = 0.15 * s;
    const tube = new THREE.TubeGeometry(curve, 60, r0, 14, false);
    // afina a cauda
    const p = tube.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const seg = Math.floor(i / 15) / 60;
      const k = 0.35 + 0.65 * Math.min(1, seg * 2.2);
      const cpt = curve.getPoint(Math.min(1, seg));
      v.sub(cpt).multiplyScalar(k).add(cpt);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    tube.computeVertexNormals();
    B.add(tube, c.main, {});
    // barriga clara ao longo do pescoço
    ellipsoid(B, [0.42 * s, 0.6 * s, 0], [0.09 * s, 0.28 * s, 0.11 * s], c.detail);
    const hr = 0.26 * s;
    const head = { p: [0.42 * s, 1.0 * s + hr * 0.3, 0], r: hr };
    ellipsoid(B, head.p, [hr * 1.15, hr * 0.9, hr * 0.95], c.main);
    const body = { p: [0, 0.2 * s, 0], r: [0.55 * s, 0.15 * s, 0.3 * s] };
    return { head, body, top: [head.p[0], head.p[1] + hr * 0.8, 0], tail: [-0.72 * s, 0.14 * s, 0.15 * s], back: [0.3 * s, 0.75 * s, 0] };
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
    B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.07 * k, 10), c.main, {});
    ellipsoid(B, pts[3].toArray(), [0.11 * k, 0.13 * k, 0.11 * k], c.detail);
    a.tailTip = pts[3].toArray();
  },
  flame(B, a, c, g) {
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
    for (const z of [1, -1]) {
      B.add(extruded([[0, 0], [-0.2, 0.55], [-0.6, 0.75], [-0.75, 0.35], [-0.5, 0.05]], 0.03, 0.01), mix(c.detail, '#ffffff', 0.2), { p: [b[0] + 0.05, b[1], z * 0.12], r: [z * -0.5, 0, 0], s: 0.8 + 0.5 * g }, 'clear');
    }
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
  const a = fn(B, g, c, sp.plan === 'bird' ? flying : sp.feats);
  B.skin = null;
  for (const f of sp.feats) if (FEATS[f] && f !== 'flame') FEATS[f](B, a, c, g);
  if (sp.feats.includes('flame')) FEATS.flame(B, a, c, g);
  const el = ELEMENTS[sp.types[0]];
  const iris = el ? mix(el.dark, OUT, 0.15) : '#3b2f5c';
  face(B, a, g, seed, sp.legendary, iris);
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
  group.userData = { float: !!a.float, species: sp.id };
  return group;
}
