// Pessoas em 3D (o jogador e os NPCs), com proporções de gente de verdade (cabeça ~1/6 da altura). As cores vêm das mesmas paletas da
// arte 2D (LOOKS); cada tipo ganha seus acessórios. A pessoa olha para +Z; os pés ficam em y = 0.
import { LOOKS } from '../art/sprites.js';
import { THREE, Builder, GEO, mat, between, roundedBox, mix } from './kit.js';

const OUT = '#1d1b2e';

const CAPE = new Set(['brisa', 'marina', 'helio', 'duna', 'morvan', 'ignea', 'grao', 'celeste', 'ferro', 'umbra', 'nyx']);
const ROBE = new Set(['elder', 'mystic', 'morvan', 'umbra', 'nyx', 'scientist']);

const TORSO_GEO = new THREE.LatheGeometry(
  [[0, 0.5], [0.122, 0.5], [0.13, 0.56], [0.118, 0.66], [0.13, 0.76], [0.146, 0.85], [0.152, 0.91], [0.146, 0.955], [0.122, 0.99], [0.08, 1.008], [0, 1.014]].map(([r, y]) => new THREE.Vector2(r, y)),
  22,
);

function part(fn) {
  const B = new Builder();
  fn(B);
  return B.build();
}

/** Monta a pessoa. Devolve um Group com userData.rig (pernas e braços que balançam). */
export function buildHuman(lookId) {
  const L = LOOKS[lookId] || LOOKS.man;
  const kid = lookId === 'kid';
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  // as peças são desenhadas na medida antiga (boneco) e esticadas aqui para a proporção real
  const hipY = 0.32;
  const shY = 0.6;
  const LEG = 1.6; // pernas mais longas
  const TORSO = 1.45; // tronco mais alto
  const T0 = 0.3; // base do tronco no desenho
  const torsoY = (y) => hipY * LEG + (y - T0) * TORSO; // altura real de um ponto do tronco
  const fit = L.outfit || null; // roupa do jogador (guarda-roupa)
  const robe = ROBE.has(lookId) || !!(fit && fit.robe);
  const pack = lookId === 'player' || !!fit;

  // pernas (pivô no quadril)
  const legs = [];
  for (const x of [0.075, -0.075]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, hipY * LEG, 0);
    const leg = part((B) => {
      B.add(GEO.capsule, L.p, between([0, 0, 0], [0, -0.22, 0], 0.13, 0.13));
      B.add(roundedBox(0.11, 0.045, 0.16, 0.02), L.b, { p: [0, -hipY + 0.0225, 0.025] });
    });
    leg.scale.y = LEG;
    pivot.add(leg);
    body.add(pivot);
    legs.push(pivot);
  }

  // tronco
  const torso = part((B) => {
    if (robe) B.add(new THREE.CylinderGeometry(0.15, 0.24, 0.32, 20, 1, true), lookId === 'scientist' ? '#f8fafc' : L.c, { p: [0, 0.28, 0] });
    // cinto
    if (!robe) B.add(GEO.cyl, mix(L.p, OUT, 0.35), { p: [0, 0.345, 0], s: [0.135, 0.035, 0.115] });
    // mochila do trilheiro
    if (lookId === 'hiker' || pack) B.add(roundedBox(0.2, 0.22, 0.1, 0.035), pack ? (fit && fit.cape ? mix(fit.cape, OUT, 0.3) : '#f5b301') : '#92400e', { p: [0, 0.5, -0.14] });
    if (CAPE.has(lookId)) B.add(new THREE.CylinderGeometry(0.17, 0.28, 0.5, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8), mix(L.c, OUT, 0.25), { p: [0, 0.37, -0.02] });
    if (fit && fit.cape) {
      const capeGeo = new THREE.CylinderGeometry(0.185, 0.31, 0.52, 20, 1, true, Math.PI * 0.42, Math.PI * 1.16);
      B.add(capeGeo, fit.cape, { p: [0, 0.36, -0.03] });
      B.add(GEO.torus, mix(fit.cape, '#ffffff', 0.25), { p: [0, 0.6, 0], r: [Math.PI / 2, 0, 0], s: [0.15, 0.13, 0.5] }, 'gloss');
    }
    // detalhes brilhantes (armadura de brasa, capa astral)
    if (fit && fit.glow) {
      B.add(GEO.torus, fit.glow, { p: [0, 0.345, 0], r: [Math.PI / 2, 0, 0], s: [0.14, 0.12, 0.4] }, 'glow');
      B.add(GEO.octa, fit.glow, { p: [0, 0.5, 0.115], s: 0.04 }, 'glow');
    }
    if (fit && fit.id === 'ajudante') for (const x of [0.07, -0.07]) B.add(GEO.box, fit.p, { p: [x, 0.52, 0.1], r: [0.15, 0, 0], s: [0.035, 0.2, 0.02] });
  });
  torso.scale.set(1.12, TORSO, 1.05);
  torso.position.y = torsoY(0) ;
  body.add(torso);
  // pescoço e ombros: uma linha reta de ombro a ombro, onde os braços se encaixam
  // tronco de verdade: quadril, cintura, peito e ombros arredondados que descem até o pescoço (perfil girado,
  // achatado na frente e atrás); os braços saem das laterais, logo abaixo da curva do ombro
  const SHX = 0.162;
  const SHY = 0.935;
  const shirt = lookId === 'scientist' ? '#f8fafc' : L.c;
  body.add(part((B) => {
    B.add(GEO.cyl, L.s, { p: [0, 1.03, 0], s: [0.05, 0.09, 0.05] });
    B.add(TORSO_GEO, shirt, { s: [1.2, 1, 0.74] });
  }));

  // braços (pivô no ombro)
  const arms = [];
  for (const x of [0.175, -0.175]) {
    const pivot = new THREE.Group();
    pivot.position.set(Math.sign(x) * SHX, SHY, 0);
    const arm = part((B) => {
      B.add(GEO.capsule, shirt, between([0, -0.045, 0], [x * 0.12, -0.16, 0], 0.1, 0.095));
      B.add(GEO.capsule, L.s, between([x * 0.15, -0.17, 0], [x * 0.2, -0.24, 0.01], 0.055, 0.055));
      B.add(GEO.sphereLo, L.s, { p: [x * 0.21, -0.265, 0.01], s: [0.04, 0.045, 0.03] });
    });
    arm.scale.set(0.85, 1.62, 0.85);
    pivot.add(arm);
    body.add(pivot);
    arms.push(pivot);
  }

  // cabeça
  const head = new THREE.Group();
  head.position.set(0, torsoY(0.64) + 0.165, 0);
  head.scale.setScalar(kid ? 0.8 : 0.66);
  head.add(part((B) => {
    // crânio um pouco mais alto que largo, queixo e maxilar
    B.add(GEO.sphere, L.s, { s: [0.19, 0.215, 0.2] });
    B.add(GEO.sphere, L.s, { p: [0, -0.1, 0.05], s: [0.13, 0.12, 0.14] });
    // olhos: branco, íris e pálpebra; sobrancelhas; nariz; boca
    for (const x of [0.07, -0.07]) {
      B.add(GEO.sphere, '#f8f5f0', { p: [x, 0.0, 0.168], s: [0.036, 0.024, 0.02] });
      B.add(GEO.sphere, '#3b2a1e', { p: [x, 0.0, 0.183], s: [0.016, 0.019, 0.008] }, 'gloss');
      B.add(GEO.sphereLo, '#ffffff', { p: [x + 0.006, 0.007, 0.19], s: 0.004 }, 'glow');
      B.add(GEO.sphere, mix(L.s, OUT, 0.12), { p: [x, 0.018, 0.168], s: [0.04, 0.012, 0.024] });
      B.add(GEO.box, mix(L.h, OUT, 0.2), { p: [x, 0.055, 0.178], r: [0, 0, x > 0 ? -0.15 : 0.15], s: [0.06, 0.012, 0.012] });
    }
    B.add(GEO.sphere, mix(L.s, '#7f3b2a', 0.08), { p: [0, -0.04, 0.2], s: [0.024, 0.036, 0.026] });
    B.add(GEO.sphere, mix(L.s, '#9f3a3a', 0.4), { p: [0, -0.115, 0.178], s: [0.04, 0.01, 0.012] });
    for (const x of [0.19, -0.19]) B.add(GEO.sphere, mix(L.s, OUT, 0.08), { p: [x, -0.01, 0.0], s: [0.025, 0.045, 0.03] });
    // cabelo: calota que cobre topo e nuca
    const cap = new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
    B.add(cap, L.h, { p: [0, 0.02, -0.01], r: [-0.35, 0, 0], s: [0.225, 0.22, 0.225] });
    B.add(GEO.sphere, L.h, { p: [0, -0.02, -0.06], s: [0.215, 0.19, 0.17] });
    // franja
    B.add(GEO.sphere, L.h, { p: [0.06, 0.13, 0.13], r: [0.3, 0, 0.4], s: [0.09, 0.05, 0.06] });
    B.add(GEO.sphere, L.h, { p: [-0.07, 0.14, 0.12], r: [0.3, 0, -0.5], s: [0.08, 0.05, 0.06] });
    if (L.long) B.add(GEO.capsule, L.h, { p: [0, -0.16, -0.1], s: [0.36, 0.14, 0.12] });
    if (lookId === 'lia') B.add(GEO.capsule, L.h, { p: [0, 0.02, -0.25], r: [-0.9, 0, 0], s: [0.1, 0.09, 0.1] });
    if (lookId === 'oldman' || lookId === 'grao') B.add(GEO.sphere, L.h, { p: [0, -0.12, 0.13], s: [0.11, 0.07, 0.07] });
    if (fit) outfitHat(B, fit);
    else accessory(B, lookId, L);
  }));
  body.add(head);

  if (kid) root.scale.setScalar(0.85);
  root.userData.rig = { legs, arms, body, head };
  return root;
}

/** Chapéus e enfeites de cabeça das roupas do jogador. */
function outfitHat(B, o) {
  const a = o.a;
  const brim = (y, r, color) => B.add(GEO.cyl, color, { p: [0, y, 0.0], s: [r, 0.015, r] });
  switch (o.hat) {
    case 'cap':
      B.add(GEO.hemi, a, { p: [0, 0.07, 0], s: [0.228, 0.17, 0.228] });
      B.add(GEO.cyl, a, { p: [0, 0.075, 0.18], r: [0.15, 0, 0], s: [0.12, 0.015, 0.1] });
      B.add(GEO.sphereLo, mix(a, '#ffffff', 0.6), { p: [0, 0.2, 0.12], s: [0.04, 0.03, 0.02] });
      break;
    case 'band':
      B.add(GEO.torus, a, { p: [0, 0.08, 0], r: [Math.PI / 2 - 0.25, 0, 0], s: [0.215, 0.215, 0.45] });
      B.add(GEO.cone, a, { p: [0, 0.06, -0.24], r: [-1.2, 0, 0.3], s: [0.035, 0.12, 0.02] });
      break;
    case 'sailor':
      B.add(GEO.cyl, a, { p: [0, 0.18, 0], s: [0.17, 0.07, 0.17] });
      brim(0.15, 0.23, a);
      B.add(GEO.cyl, '#1e3a8a', { p: [0, 0.2, 0], s: [0.172, 0.02, 0.172] });
      break;
    case 'beanie':
      B.add(GEO.hemi, a, { p: [0, 0.06, 0], s: [0.235, 0.22, 0.235] });
      B.add(GEO.torus, mix(a, '#7dd3fc', 0.4), { p: [0, 0.07, 0], r: [Math.PI / 2, 0, 0], s: [0.225, 0.225, 0.6] });
      B.add(GEO.sphere, '#7dd3fc', { p: [0, 0.3, 0], s: 0.06 });
      break;
    case 'turban':
      B.add(GEO.sphere, a, { p: [0, 0.14, 0], s: [0.245, 0.15, 0.245] });
      B.add(GEO.torus, mix(a, '#b45309', 0.4), { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0], s: [0.23, 0.23, 0.6] });
      B.add(GEO.octa, '#f97316', { p: [0, 0.14, 0.23], s: 0.035 }, 'gloss');
      break;
    case 'hood':
      B.add(GEO.cone, a, { p: [0, 0.25, -0.03], r: [-0.2, 0, 0], s: [0.25, 0.42, 0.25] });
      break;
    case 'helmet':
      B.add(GEO.hemi, mix(a, '#7f1d1d', 0.3), { p: [0, 0.06, 0], s: [0.24, 0.21, 0.24] }, 'gloss');
      B.add(GEO.cone, a, { p: [0, 0.3, -0.02], s: [0.04, 0.14, 0.08] }, 'glow');
      B.add(GEO.torus, '#facc15', { p: [0, 0.07, 0], r: [Math.PI / 2, 0, 0], s: [0.235, 0.235, 0.3] }, 'gloss');
      break;
    case 'wide':
      B.add(GEO.cyl, a, { p: [0, 0.17, 0], s: [0.17, 0.09, 0.17] });
      brim(0.13, 0.32, mix(a, OUT, 0.2));
      break;
    case 'top':
      B.add(GEO.cyl, a, { p: [0, 0.27, 0], s: [0.14, 0.22, 0.14] }, 'gloss');
      brim(0.16, 0.22, a);
      B.add(GEO.cyl, '#b91c1c', { p: [0, 0.19, 0], s: [0.142, 0.04, 0.142] });
      break;
    case 'visor':
      B.add(roundedBox(0.34, 0.07, 0.06, 0.03), '#0ea5e9', { p: [0, 0.03, 0.19] }, 'gloss');
      B.add(GEO.torus, a, { p: [0, 0.03, 0], r: [Math.PI / 2, 0, 0], s: [0.215, 0.215, 0.4] });
      break;
    case 'star':
      B.add(GEO.torus, a, { p: [0, 0.13, 0], r: [Math.PI / 2, 0, 0], s: [0.2, 0.2, 0.35] }, 'gloss');
      B.add(GEO.octa, a, { p: [0, 0.26, 0.12], s: 0.06 }, 'glow');
      break;
    case 'crown':
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2;
        B.add(GEO.cone4, a, { p: [Math.sin(t) * 0.13, 0.25, Math.cos(t) * 0.13], s: [0.03, 0.08, 0.03] }, 'gloss');
      }
      B.add(GEO.cyl, a, { p: [0, 0.2, 0], s: [0.14, 0.04, 0.14] }, 'gloss');
      B.add(GEO.octa, '#e11d48', { p: [0, 0.2, 0.14], s: 0.025 }, 'glow');
      break;
    case 'circlet':
      B.add(GEO.torus, a, { p: [0, 0.13, 0], r: [Math.PI / 2, 0, 0], s: [0.2, 0.2, 0.4] }, 'gloss');
      B.add(GEO.octa, '#c084fc', { p: [0, 0.14, 0.2], s: 0.03 }, 'glow');
      break;
    default:
      break;
  }
}

function accessory(B, id, L) {
  const brim = (y, r, color) => B.add(GEO.cyl, color, { p: [0, y, 0.0], s: [r, 0.015, r] });
  switch (id) {
    case 'player':
      B.add(GEO.hemi, L.c, { p: [0, 0.07, 0], s: [0.225, 0.17, 0.225] });
      B.add(GEO.cyl, L.c, { p: [0, 0.075, 0.18], r: [0.15, 0, 0], s: [0.12, 0.015, 0.1] });
      B.add(GEO.sphereLo, '#ffffff', { p: [0, 0.2, 0.12], s: [0.04, 0.03, 0.02] });
      break;
    case 'guard':
      B.add(GEO.cyl, '#1e3a8a', { p: [0, 0.16, 0], s: [0.2, 0.09, 0.2] });
      B.add(GEO.cyl, '#111827', { p: [0, 0.11, 0.16], r: [0.2, 0, 0], s: [0.13, 0.012, 0.09] });
      B.add(GEO.sphereLo, '#facc15', { p: [0, 0.17, 0.2], s: 0.025 }, 'gloss');
      break;
    case 'sailor':
      B.add(GEO.cyl, '#f8fafc', { p: [0, 0.18, 0], s: [0.17, 0.07, 0.17] });
      brim(0.15, 0.23, '#f8fafc');
      break;
    case 'miner':
      B.add(GEO.hemi, '#facc15', { p: [0, 0.07, 0], s: [0.24, 0.21, 0.24] }, 'gloss');
      brim(0.075, 0.27, '#eab308');
      B.add(GEO.cyl, '#fef9c3', { p: [0, 0.16, 0.2], r: [Math.PI / 2, 0, 0], s: [0.045, 0.04, 0.045] }, 'glow');
      break;
    case 'fisher':
    case 'ranger':
    case 'hiker':
      B.add(GEO.cyl, id === 'fisher' ? '#facc15' : '#a16207', { p: [0, 0.17, 0], s: [0.17, 0.09, 0.17] });
      brim(0.13, 0.3, id === 'fisher' ? '#eab308' : '#854d0e');
      break;
    case 'healer':
      B.add(roundedBox(0.2, 0.08, 0.12, 0.02), '#ffffff', { p: [0, 0.2, 0.04] });
      B.add(GEO.box, '#e11d48', { p: [0, 0.2, 0.105], s: [0.05, 0.015, 0.005] }, 'glow');
      B.add(GEO.box, '#e11d48', { p: [0, 0.2, 0.105], s: [0.015, 0.05, 0.005] }, 'glow');
      break;
    case 'noble':
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        B.add(GEO.cone4, '#facc15', { p: [Math.sin(a) * 0.13, 0.25, Math.cos(a) * 0.13], s: [0.03, 0.08, 0.03] }, 'gloss');
      }
      B.add(GEO.cyl, '#facc15', { p: [0, 0.2, 0], s: [0.14, 0.04, 0.14] }, 'gloss');
      break;
    case 'mystic':
      B.add(GEO.sphere, '#7c3aed', { p: [0, 0.14, 0], s: [0.24, 0.14, 0.24] });
      B.add(GEO.octa, '#f0abfc', { p: [0, 0.16, 0.22], s: 0.035 }, 'glow');
      break;
    case 'morvan':
    case 'umbra':
      B.add(GEO.cone, mix(L.c, '#000000', 0.2), { p: [0, 0.25, -0.03], r: [-0.2, 0, 0], s: [0.25, 0.42, 0.25] });
      break;
    case 'grunt':
    case 'rasgo':
    case 'cinza':
      B.add(GEO.hemi, '#2e1065', { p: [0, 0.05, 0], s: [0.235, 0.2, 0.235] });
      B.add(GEO.torus, '#a78bfa', { p: [0, 0.03, 0.0], r: [Math.PI / 2, 0, 0], s: [0.215, 0.215, 0.5] }, 'glow');
      break;
    case 'elder':
      B.add(GEO.torus, '#facc15', { p: [0, 0.13, 0], r: [Math.PI / 2, 0, 0], s: [0.2, 0.2, 0.4] }, 'gloss');
      break;
    case 'celeste':
    case 'brisa':
      B.add(GEO.sphere, '#e0f2fe', { p: [0.15, 0.15, 0.05], r: [0, 0, 0.6], s: [0.09, 0.03, 0.05] });
      break;
    case 'ignea':
      for (const [x, k] of [[0, 1], [0.08, 0.7], [-0.08, 0.7]]) B.add(GEO.cone, '#f97316', { p: [x, 0.26, -0.02], s: [0.05 * k, 0.16 * k, 0.05 * k] }, 'glow');
      break;
    default:
      break;
  }
}

/** Anima a pessoa: passo (0..1 dentro de um ladrilho) e se está andando. */
export function poseHuman(root, moving, t, alt, time) {
  const rig = root.userData.rig;
  if (!rig) return;
  if (moving) {
    const sw = Math.sin(t * Math.PI) * 0.75 * (alt ? 1 : -1);
    rig.legs[0].rotation.x = sw;
    rig.legs[1].rotation.x = -sw;
    rig.arms[0].rotation.x = -sw * 0.8;
    rig.arms[1].rotation.x = sw * 0.8;
    rig.body.position.y = Math.abs(Math.sin(t * Math.PI)) * 0.035;
  } else {
    for (const l of rig.legs) l.rotation.x *= 0.6;
    for (const a of rig.arms) a.rotation.x *= 0.6;
    rig.arms[0].rotation.z = 0.06 + Math.sin(time * 2) * 0.03;
    rig.arms[1].rotation.z = -0.06 - Math.sin(time * 2) * 0.03;
    rig.body.position.y = Math.sin(time * 2.2) * 0.006;
  }
}
