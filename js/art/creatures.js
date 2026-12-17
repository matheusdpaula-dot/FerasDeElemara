// Desenho das feras em SVG, gerado a partir da forma do corpo (plan), das cores (pal), dos detalhes (feats) e do
// estágio de evolução (growth). Tudo vetorial: fica nítido em qualquer tela. As feras olham para a esquerda;
// a fera do jogador é espelhada para olhar para a direita.
import { SPECIES } from '../data/species.js';
import { ELEMENTS } from '../data/elements.js';
import { skinOf } from '../data/skins.js';

const OUT = '#1d1b2e';
const SW = 1.7;
const n = (v) => Math.round(v * 10) / 10;

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}
function rgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export function mix(a, b, t) {
  const pa = rgb(a);
  const pb = rgb(b);
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const lum = (h) => {
  const [r, g, b] = rgb(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const st = (w = SW) => `stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${st()} ${x}/>`;
const Pn = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
const E = (cx, cy, rx, ry, fill, x = '') => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${st()} ${x}/>`;
const En = (cx, cy, rx, ry, fill, x = '') => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${x}/>`;
const R = (x, y, w, h, rx, fill, xx = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" fill="${fill}" ${st()} ${xx}/>`;
const L = (d, color, w, x = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const rot = (a, x, y) => `transform="rotate(${n(a)} ${n(x)} ${n(y)})"`;

// asas que batem: rotate em volta da raiz. WING.anim = animação contínua (batalha); WING.angle = pose parada (mapa)
const WING = { anim: false, angle: 0 };
function wingGroup(x, y, inner) {
  const base = WING.angle ? ` transform="rotate(${WING.angle} ${x} ${y})"` : '';
  const anim = WING.anim
    ? `<animateTransform attributeName="transform" type="rotate" values="-8 ${x} ${y};50 ${x} ${y};-8 ${x} ${y}" keyTimes="0;0.42;1" calcMode="spline" keySplines="0.5 0 0.6 1;0.4 0 0.5 1" dur="0.6s" repeatCount="indefinite"/>`
    : '';
  return `<g class="crt-wing"${base}>${inner}${anim}</g>`;
}

// ------------------------------------------------------------------------------------------------ formas
// Cada forma devolve as partes (atrás do corpo, corpo, cabeça) e os pontos de apoio para os detalhes.

function quad(g, c) {
  const brx = 19 + 7 * g;
  const bry = 11.5 + 3.5 * g;
  const bx = 53;
  const by = 86 - 9 - 4 * g - bry * 0.5;
  const hr = 14 - 0.5 * g;
  const hx = bx - brx * 0.8;
  const hy = by - bry - hr * 0.25 - 3 * g;
  const lw = 6.5 + 3 * g;
  const top = by + bry * 0.1;
  const leg = (x, fill) => R(x - lw / 2, top, lw, 87.5 - top, lw * 0.45, fill);
  const behind = leg(bx + brx * 0.72, c.shade) + leg(bx - brx * 0.28, c.shade);
  const body =
    E(bx, by, brx, bry, c.main) +
    En(bx - brx * 0.15, by + bry * 0.42, brx * 0.55, bry * 0.42, c.detail, 'opacity="0.9"') +
    leg(bx + brx * 0.42, c.main) +
    leg(bx - brx * 0.6, c.main);
  const sx = hx - hr * 0.72;
  const sy = hy + hr * 0.38;
  const head =
    E(hx, hy, hr, hr * 0.94, c.main) +
    E(sx, sy, hr * 0.5, hr * 0.36, c.detail) +
    En(sx - hr * 0.38, sy - hr * 0.12, hr * 0.13, hr * 0.1, OUT);
  return {
    behind,
    body,
    head,
    a: {
      head: { x: hx, y: hy - hr * 0.08, r: hr },
      mouth: { x: sx + hr * 0.05, y: sy + hr * 0.2 },
      body: { x: bx, y: by, rx: brx, ry: bry },
      top: { x: hx + hr * 0.1, y: hy - hr * 0.9 },
      tail: { x: bx + brx * 0.92, y: by - bry * 0.2 },
      back: { x: bx + brx * 0.15, y: by - bry * 0.95 },
      feet: [bx - brx * 0.6, bx + brx * 0.42],
    },
  };
}

function biped(g, c) {
  const brx = 12.5 + 5.5 * g;
  const bry = 14 + 6 * g;
  const bx = 52;
  const by = 81 - bry;
  const hr = 14.5 - 1.5 * g;
  const hx = bx - 3 - 2 * g;
  const hy = by - bry - hr * 0.5;
  const behind =
    E(bx + brx * 0.55, 85.5, 6 + 2 * g, 4, c.shade) + E(bx + brx * 0.9, by - bry * 0.05, 4 + 1.5 * g, 8 + 3 * g, c.shade, rot(-28, bx + brx * 0.9, by - bry * 0.05));
  const body =
    E(bx, by, brx, bry, c.main) +
    En(bx - brx * 0.12, by + bry * 0.18, brx * 0.62, bry * 0.66, c.detail, 'opacity="0.95"') +
    E(bx - brx * 0.45, 86, 6.5 + 2 * g, 4.2, c.main) +
    E(bx - brx * 0.88, by - bry * 0.05, 4 + 1.5 * g, 8 + 3 * g, c.main, rot(28, bx - brx * 0.88, by - bry * 0.05));
  const head = E(hx, hy, hr, hr * 0.95, c.main);
  return {
    behind,
    body,
    head,
    a: {
      head: { x: hx, y: hy, r: hr },
      body: { x: bx, y: by, rx: brx, ry: bry },
      top: { x: hx + hr * 0.1, y: hy - hr * 0.92 },
      tail: { x: bx + brx * 0.75, y: by + bry * 0.55 },
      back: { x: bx + brx * 0.5, y: by - bry * 0.75 },
      feet: [bx - brx * 0.45],
    },
  };
}

function plant(g, c) {
  const brx = 17 + 7 * g;
  const bry = 15 + 6 * g;
  const bx = 50;
  const by = 84 - bry;
  const leafC = lum(c.main) < 0.6 && /#[0-9a-f]{2}[89a-f]/.test(c.main) ? c.main : '#4ade80';
  let behind = E(bx + brx * 0.5, 86, 5.5 + g, 3.6, c.shade);
  if (g >= 0.5) {
    behind += P(`M ${n(bx + brx * 0.8)} ${n(by)} Q ${n(bx + brx + 14)} ${n(by - 14)} ${n(bx + brx + 16)} ${n(by - 4)} Q ${n(bx + brx + 8)} ${n(by + 8)} ${n(bx + brx * 0.8)} ${n(by)} Z`, '#16a34a');
  }
  let body = E(bx, by, brx, bry, c.main) + En(bx - brx * 0.1, by + bry * 0.4, brx * 0.6, bry * 0.4, c.detail, 'opacity="0.55"') + E(bx - brx * 0.5, 86.5, 5.5 + g, 3.6, c.shade);
  if (g >= 0.5) {
    body += P(`M ${n(bx - brx * 0.85)} ${n(by + 2)} Q ${n(bx - brx - 15)} ${n(by - 10)} ${n(bx - brx - 17)} ${n(by + 2)} Q ${n(bx - brx - 8)} ${n(by + 12)} ${n(bx - brx * 0.85)} ${n(by + 2)} Z`, leafC);
  }
  const r = Math.min(brx, bry) * 0.86;
  return {
    behind,
    body,
    head: '',
    a: {
      head: { x: bx - brx * 0.18, y: by - bry * 0.12, r },
      body: { x: bx, y: by, rx: brx, ry: bry },
      top: { x: bx - brx * 0.05, y: by - bry * 0.97 },
      tail: { x: bx + brx * 0.9, y: by + bry * 0.3 },
      back: { x: bx + brx * 0.4, y: by - bry * 0.85 },
      feet: [bx - brx * 0.5],
    },
  };
}

function bird(g, c, flying) {
  const brx = 15 + 6 * g;
  const bry = 12.5 + 3.5 * g;
  const bx = 56;
  const by = flying ? 59 : 66 - 3 * g;
  const hr = 11 + 1.5 * g;
  const hx = bx - brx * 0.82;
  const hy = by - bry - hr * 0.3;
  const legC = '#f59e0b';
  let behind = '';
  if (flying) {
    behind += wingGroup(n(bx - 2), n(by - bry * 0.5), P(
      `M ${n(bx - 2)} ${n(by - bry * 0.5)} Q ${n(bx + brx * 0.1)} ${n(by - bry - 20 - 5 * g)} ${n(bx + brx + 3 + 3 * g)} ${n(by - bry - 23 - 5 * g)} Q ${n(bx + brx + 1)} ${n(by - bry * 0.6)} ${n(bx + brx * 0.7)} ${n(by - bry * 0.1)} Z`,
      c.shade,
    ));
  }
  for (const dy of [-7, 0, 7]) {
    behind += P(`M ${n(bx + brx * 0.7)} ${n(by - 2)} Q ${n(bx + brx + 8)} ${n(by - 4 + dy)} ${n(bx + brx + 12 + 5 * g)} ${n(by - 3 + dy * 1.5)} Q ${n(bx + brx + 4)} ${n(by + 2 + dy * 0.6)} ${n(bx + brx * 0.6)} ${n(by + 3)} Z`, dy === 0 ? c.main : c.shade);
  }
  let legs = '';
  if (!flying) {
    for (const lx of [bx - 4, bx + 5]) {
      legs += L(`M ${n(lx)} ${n(by + bry * 0.8)} L ${n(lx - 1)} 86.5 M ${n(lx - 5)} 87 L ${n(lx + 3)} 87`, OUT, 4.6) + L(`M ${n(lx)} ${n(by + bry * 0.8)} L ${n(lx - 1)} 86.5 M ${n(lx - 5)} 87 L ${n(lx + 3)} 87`, legC, 2.4);
    }
  }
  const wing = P(
    `M ${n(bx - brx * 0.35)} ${n(by - bry * 0.35)} Q ${n(bx + brx * 0.55)} ${n(by - bry * 0.95)} ${n(bx + brx * 1.02)} ${n(by + bry * 0.15)} Q ${n(bx + brx * 0.25)} ${n(by + bry * 0.6)} ${n(bx - brx * 0.35)} ${n(by - bry * 0.35)} Z`,
    c.shade,
  );
  const body = legs + E(bx, by, brx, bry, c.main) + En(bx - brx * 0.3, by + bry * 0.35, brx * 0.55, bry * 0.5, c.detail, 'opacity="0.9"') + wing;
  const head =
    E(hx, hy, hr, hr, c.main) +
    P(`M ${n(hx - hr * 0.75)} ${n(hy - 1)} L ${n(hx - hr - 7 - 3 * g)} ${n(hy + 2.5)} L ${n(hx - hr * 0.7)} ${n(hy + 5)} Z`, '#fbbf24');
  return {
    behind,
    body,
    head,
    a: {
      head: { x: hx + 1, y: hy - 1, r: hr },
      mouth: null,
      body: { x: bx, y: by, rx: brx, ry: bry },
      top: { x: hx + hr * 0.15, y: hy - hr * 0.9 },
      tail: { x: bx + brx, y: by - 2 },
      back: { x: bx + brx * 0.1, y: by - bry * 0.9 },
      float: flying,
      wingsBuiltIn: true,
    },
  };
}

function bug(g, c, feats) {
  if (feats.includes('shell')) {
    const bx = 54;
    const by = 72 - 2 * g;
    const brx = 20 + 6 * g;
    const bry = 13 + 3 * g;
    const hr = 9 + 1.5 * g;
    const hx = bx - brx * 0.95;
    const hy = by + 1;
    let legs = '';
    for (const lx of [bx - brx * 0.5, bx, bx + brx * 0.5]) legs += L(`M ${n(lx)} ${n(by + bry * 0.6)} L ${n(lx - 4)} 87`, OUT, 3);
    const body =
      legs +
      E(bx, by, brx, bry, c.shade) +
      P(`M ${n(bx - brx)} ${n(by + 1)} Q ${n(bx - brx)} ${n(by - bry - 6)} ${n(bx)} ${n(by - bry - 6)} Q ${n(bx + brx + 2)} ${n(by - bry - 6)} ${n(bx + brx + 1)} ${n(by + 2)} Z`, c.main) +
      L(`M ${n(bx - 2)} ${n(by - bry - 5)} L ${n(bx + 4)} ${n(by + 1)}`, OUT, 1.8) +
      En(bx - brx * 0.35, by - bry * 0.65, brx * 0.3, bry * 0.25, '#ffffff', 'opacity="0.35"');
    return {
      behind: '',
      body,
      head: E(hx, hy, hr, hr * 0.92, c.main),
      a: { head: { x: hx, y: hy, r: hr }, body: { x: bx, y: by - 3, rx: brx, ry: bry }, top: { x: hx + 2, y: hy - hr * 0.9 }, tail: { x: bx + brx, y: by }, back: { x: bx, y: by - bry - 4 }, noShell: true },
    };
  }
  if (g < 0.5) {
    const segs = [
      [34, 70, 14],
      [49, 75, 11],
      [61, 78, 9.5],
      [71, 80.5, 8],
    ];
    let body = '';
    for (let i = segs.length - 1; i >= 1; i--) {
      const [x, y, r] = segs[i];
      body += E(x, 86.5, 3, 2.2, c.shade) + E(x, y, r, r, i % 2 ? c.main : mix(c.main, c.shade, 0.25));
    }
    body += E(30, 86.5, 3.2, 2.3, c.shade);
    const [hx, hy, hr] = segs[0];
    return {
      behind: '',
      body,
      head: E(hx, hy, hr, hr, c.main),
      a: { head: { x: hx - 1, y: hy, r: hr }, body: { x: 55, y: 77, rx: 18, ry: 8 }, top: { x: hx + 1, y: hy - hr * 0.9 }, tail: { x: 78, y: 80 }, back: { x: 55, y: 68 } },
    };
  }
  // adulto com asas
  const bx = 54;
  const by = 58;
  const wc = mix(c.detail, '#ffffff', 0.15);
  const ws = 1 + 0.25 * g;
  const wing = (dx, dy, sx, sy, a) =>
    P(`M ${bx} ${by - 4} Q ${n(bx + dx * 0.4 * sx)} ${n(by + dy * 1.2 * sy)} ${n(bx + dx * sx)} ${n(by + dy * sy)} Q ${n(bx + dx * 1.15 * sx)} ${n(by + dy * 0.2 * sy)} ${bx} ${by + 2} Z`, wc, `opacity="0.92" ${rot(a, bx, by)}`);
  const behind =
    wing(30 * ws, -30 * ws, 1, 1, 0) +
    wing(-24 * ws, -28 * ws, 1, 1, 6) +
    wing(24 * ws, 12 * ws, 1, 1, 0) +
    En(bx + 18 * ws, by - 18 * ws, 4, 4, c.main, 'opacity="0.8"') +
    En(bx - 14 * ws, by - 18 * ws, 3.4, 3.4, c.main, 'opacity="0.8"');
  const body = E(bx, by + 6, 8 + 2 * g, 15 + 3 * g, c.main, rot(-18, bx, by + 6)) + L(`M ${bx - 3} ${by + 4} L ${bx + 6} ${by + 2} M ${bx - 1} ${by + 11} L ${bx + 8} ${by + 9}`, c.shade, 2);
  const hr = 10 + g;
  return {
    behind,
    body,
    head: E(bx - 11, by - 12, hr, hr, c.main),
    a: { head: { x: bx - 11, y: by - 12, r: hr }, body: { x: bx, y: by + 6, rx: 8, ry: 15 }, top: { x: bx - 10, y: by - 12 - hr * 0.9 }, tail: { x: bx + 6, y: by + 20 }, back: { x: bx + 2, y: by - 6 }, float: true, wingsBuiltIn: true },
  };
}

function blob(g, c, feats) {
  if (feats.includes('cloud')) {
    const cy = 62;
    const s = 1 + 0.35 * g;
    const puffs = [
      [-16, 4, 11],
      [-6, -6, 13],
      [8, -8, 12],
      [18, 2, 10],
      [4, 6, 13],
      [-10, 8, 10],
    ].map(([x, y, r]) => [50 + x * s, cy + y * s, r * s]);
    let body = puffs.map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c.main}" stroke="${OUT}" stroke-width="${SW * 2}"/>`).join('');
    body += puffs.map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c.main}"/>`).join('');
    body += En(50 + 2 * s, cy + 8 * s, 20 * s, 5 * s, c.shade, 'opacity="0.35"');
    return { behind: '', body, head: '', a: { head: { x: 48, y: cy - 1, r: 12 * s }, body: { x: 50, y: cy, rx: 24 * s, ry: 14 * s }, top: { x: 48, y: cy - 18 * s }, tail: { x: 50 + 24 * s, y: cy }, back: { x: 55, y: cy - 16 * s }, float: true } };
  }
  const w = 32 + 14 * g;
  const h = 28 + 14 * g;
  const cx = 50;
  const top = 87 - h;
  const d = `M ${n(cx - w / 2)} 85 C ${n(cx - w / 2)} ${n(top + h * 0.35)} ${n(cx - w * 0.28)} ${n(top)} ${cx} ${n(top)} C ${n(cx + w * 0.3)} ${n(top)} ${n(cx + w / 2)} ${n(top + h * 0.35)} ${n(cx + w / 2 + 2)} 85 Q ${cx} 90 ${n(cx - w / 2)} 85 Z`;
  const body = P(d, c.main) + En(cx - w * 0.2, top + h * 0.28, w * 0.13, h * 0.1, '#ffffff', 'opacity="0.45"') + En(cx + 2, 84, w * 0.36, 3, c.shade, 'opacity="0.5"');
  return {
    behind: '',
    body,
    head: '',
    a: { head: { x: cx - 2, y: top + h * 0.5, r: w * 0.36 }, body: { x: cx, y: top + h * 0.6, rx: w * 0.45, ry: h * 0.4 }, top: { x: cx, y: top + 1 }, tail: { x: cx + w / 2, y: 80 }, back: { x: cx + w * 0.2, y: top + 3 } },
  };
}

function wisp(g, c, feats) {
  const r = 13 + 5 * g;
  const cx = 50;
  const cy = 46;
  let behind = '';
  let d;
  if (feats.includes('tentacles')) {
    for (let i = 0; i < 4; i++) {
      const x = cx - r * 0.6 + i * r * 0.4;
      const path = `M ${n(x)} ${n(cy + r * 0.3)} q ${n(-4)} ${n(r * 0.6)} ${n(2)} ${n(r * 1.1)} q 5 ${n(r * 0.5)} -1 ${n(r * 0.9)}`;
      behind += L(path, OUT, 6.4) + L(path, i % 2 ? c.shade : c.main, 3.4);
    }
    d = `M ${n(cx - r)} ${n(cy + r * 0.35)} A ${n(r)} ${n(r * 0.95)} 0 0 1 ${n(cx + r)} ${n(cy + r * 0.35)} Q ${cx} ${n(cy + r * 0.7)} ${n(cx - r)} ${n(cy + r * 0.35)} Z`;
  } else {
    d = `M ${n(cx - r)} ${cy} A ${n(r)} ${n(r)} 0 0 1 ${n(cx + r)} ${cy} C ${n(cx + r)} ${n(cy + r * 0.9)} ${n(cx + r * 0.3)} ${n(cy + r * 1.05)} ${n(cx + r * 0.95)} ${n(cy + r * 1.85)} C ${n(cx - r * 0.25)} ${n(cy + r * 1.6)} ${n(cx - r * 1.05)} ${n(cy + r * 0.95)} ${n(cx - r)} ${cy} Z`;
  }
  const arms = feats.includes('tentacles') ? '' : E(cx - r - 2, cy + r * 0.35, 3.5, 5.5, c.main, rot(30, cx - r - 2, cy + r * 0.35)) + E(cx + r + 1, cy + r * 0.3, 3.5, 5.5, c.shade, rot(-30, cx + r + 1, cy + r * 0.3));
  const body = arms + P(d, c.main) + En(cx - r * 0.4, cy - r * 0.45, r * 0.25, r * 0.17, '#ffffff', 'opacity="0.5"');
  return {
    behind,
    body,
    head: '',
    a: { head: { x: cx - 1, y: cy - 1, r: r * 0.95 }, body: { x: cx, y: cy, rx: r, ry: r }, top: { x: cx, y: cy - r * 0.95 }, tail: { x: cx + r * 0.9, y: cy + r * 1.7 }, back: { x: cx + r * 0.5, y: cy - r * 0.8 }, float: true },
  };
}

function golem(g, c) {
  if (g < 0.3) {
    const d = 'M 30 84 Q 26 70 34 60 Q 42 50 54 52 Q 68 54 72 66 Q 76 78 70 85 Q 50 90 30 84 Z';
    const body = E(27, 74, 4, 6, c.main, rot(30, 27, 74)) + P(d, c.main) + L('M 60 62 L 64 68 L 61 74', c.shade, 2) + En(42, 60, 5, 3, '#ffffff', 'opacity="0.35"') + E(74, 74, 4, 6, c.shade, rot(-30, 74, 74));
    return { behind: '', body, head: '', a: { head: { x: 49, y: 69, r: 15 }, body: { x: 51, y: 70, rx: 21, ry: 16 }, top: { x: 52, y: 53 }, tail: { x: 72, y: 74 }, back: { x: 60, y: 55 } } };
  }
  const w = 28 + 12 * g;
  const h = 24 + 12 * g;
  const x0 = 52 - w / 2;
  const y0 = 80 - h;
  const hw = 16 + 3 * g;
  const hh = 14 + 2 * g;
  const hx = 45;
  const hy = y0 - hh / 2 + 4;
  const behind = R(x0 + w - 4, y0 + 4, 11 + 3 * g, 22 + 6 * g, 5, c.shade) + R(x0 + w * 0.6, 76, 9 + 2 * g, 11, 3, c.shade);
  const body =
    R(x0, y0, w, h, 8, c.main) +
    R(x0 + w * 0.12, 76, 9 + 2 * g, 11, 3, c.main) +
    L(`M ${n(x0 + w * 0.7)} ${n(y0 + 6)} l 4 6 l -3 6 M ${n(x0 + w * 0.25)} ${n(y0 + h - 8)} l 5 -3`, c.shade, 2) +
    En(x0 + w * 0.3, y0 + h * 0.45, w * 0.22, h * 0.25, c.detail, 'opacity="0.35"') +
    R(x0 - 8 - 2 * g, y0 + 4, 11 + 3 * g, 22 + 6 * g, 5, c.main);
  const head = R(hx - hw / 2, hy - hh / 2, hw, hh, 6, c.main);
  return {
    behind,
    body,
    head,
    a: { head: { x: hx, y: hy + 1, r: hh * 0.62 }, body: { x: 52, y: y0 + h / 2, rx: w / 2, ry: h / 2 }, top: { x: hx, y: hy - hh / 2 + 1 }, tail: { x: x0 + w, y: y0 + h * 0.7 }, back: { x: x0 + w * 0.7, y: y0 + 1 } },
  };
}

function fish(g, c) {
  const bx = 50;
  const by = 56;
  const rx = 20 + 4 * g;
  const ry = 13 + 3 * g;
  const behind =
    P(`M ${n(bx + rx * 0.8)} ${by} L ${n(bx + rx + 12 + 4 * g)} ${n(by - 12 - 3 * g)} Q ${n(bx + rx + 6)} ${by} ${n(bx + rx + 12 + 4 * g)} ${n(by + 12 + 3 * g)} Z`, c.shade) +
    P(`M ${n(bx - rx * 0.35)} ${n(by - ry * 0.8)} Q ${n(bx)} ${n(by - ry - 13 - 4 * g)} ${n(bx + rx * 0.5)} ${n(by - ry * 0.6)} Z`, c.shade);
  const body =
    E(bx, by, rx, ry, c.main) +
    Pn(`M ${n(bx - rx * 0.9)} ${n(by + ry * 0.2)} Q ${bx} ${n(by + ry * 1.25)} ${n(bx + rx * 0.85)} ${n(by + ry * 0.2)} Q ${bx} ${n(by + ry * 0.55)} ${n(bx - rx * 0.9)} ${n(by + ry * 0.2)} Z`, c.detail, 'opacity="0.9"') +
    L(`M ${n(bx + rx * 0.25)} ${n(by - ry * 0.75)} Q ${n(bx + rx * 0.05)} ${by} ${n(bx + rx * 0.25)} ${n(by + ry * 0.75)}`, c.shade, 2) +
    P(`M ${n(bx - rx * 0.05)} ${n(by + ry * 0.15)} l 9 4 l -7 5 Z`, c.detail) +
    L(`M 30 84 q 6 -3 12 0 q 6 3 12 0 M 52 88 q 6 -3 12 0 q 6 3 12 0`, '#7dd3fc', 2.2, 'opacity="0.8"');
  return {
    behind,
    body,
    head: '',
    a: { head: { x: bx - rx * 0.55, y: by - ry * 0.2, r: ry * 0.85 }, side: true, body: { x: bx, y: by, rx, ry }, top: { x: bx - rx * 0.4, y: by - ry * 0.9 }, tail: { x: bx + rx, y: by }, back: { x: bx, y: by - ry }, float: true },
  };
}

function serpent(g, c) {
  const W = 10 + 5 * g;
  const hy = 44 - 3 * g;
  const d = `M 88 84 C 76 92 56 90 56 80 C 56 70 74 70 70 58 C 66 48 50 54 44 ${n(hy + 10)}`;
  let body = L(d, OUT, W + 4.4) + L(d, c.main, W) + L(d, c.detail, W * 0.3, 'opacity="0.75" stroke-dasharray="3 3"');
  if (WING.anim) {
    // rastejo: uma onda corre pelo corpo da cauda até o pescoço; a cabeça fica firme
    const P = [[88, 84], [76, 92], [56, 90], [56, 80], [56, 70], [74, 70], [70, 58], [66, 48], [50, 54], [44, hy + 10]];
    const dOf = (ph) => {
      const q = P.map(([x, y], i) => {
        const k = Math.max(0, 1 - i / 8.6) * (i === 0 ? 1.4 : 1);
        return `${n(x + 3.2 * k * Math.sin(ph - i * 0.8))} ${n(y + 2.4 * k * Math.cos(ph - i * 0.8))}`;
      });
      return `M ${q[0]} C ${q[1]} ${q[2]} ${q[3]} C ${q[4]} ${q[5]} ${q[6]} C ${q[7]} ${q[8]} ${q[9]}`;
    };
    const vals = [0, 1, 2, 3, 4, 5, 0].map((i) => dOf((i * Math.PI) / 3)).join(';');
    const d0 = dOf(0);
    const LA = (col, w, x = '') => L(d0, col, w, x).replace(/\/>$/, `><animate attributeName="d" values="${vals}" dur="1.15s" repeatCount="indefinite"/></path>`);
    body = LA(OUT, W + 4.4) + LA(c.main, W) + LA(c.detail, W * 0.3, 'opacity="0.75" stroke-dasharray="3 3"');
  }
  const hr = 11 + 2 * g;
  const hx = 40;
  const head = E(hx, hy, hr * 1.1, hr * 0.92, c.main) + E(hx - hr * 0.85, hy + hr * 0.3, hr * 0.48, hr * 0.32, c.main) + En(hx - hr * 1.12, hy + hr * 0.18, 1.2, 0.9, OUT);
  return {
    behind: '',
    body,
    head,
    a: { head: { x: hx, y: hy - 1, r: hr }, mouth: { x: hx - hr * 0.75, y: hy + hr * 0.55 }, body: { x: 64, y: 76, rx: 18, ry: 10 }, top: { x: hx + 2, y: hy - hr * 0.85 }, tail: { x: 86, y: 84 }, back: { x: 66, y: 58 } },
  };
}

// ------------------------------------------------------------------------------------------------ rosto

function eye(x, y, er, fierce, near, iris = '#3b2f5c') {
  // esclera, íris colorida (pela cor do elemento), pupila e dois brilhos
  let s = E(x, y, er * 0.82, er, '#ffffff', `stroke-width="1.6"`);
  s += En(x - er * 0.22, y + er * 0.06, er * 0.58, er * 0.74, iris);
  s += En(x - er * 0.22, y + er * 0.34, er * 0.46, er * 0.34, mix(iris, '#ffffff', 0.35), 'opacity="0.7"');
  s += En(x - er * 0.25, y + er * 0.06, er * 0.34, er * 0.48, OUT);
  s += En(x - er * 0.42, y - er * 0.3, er * 0.24, er * 0.24, '#ffffff');
  s += En(x - er * 0.02, y + er * 0.36, er * 0.1, er * 0.1, '#ffffff', 'opacity="0.85"');
  if (fierce) {
    const d = near ? `M ${n(x - er * 1.0)} ${n(y - er * 0.55)} L ${n(x + er * 0.95)} ${n(y - er * 1.15)}` : `M ${n(x - er * 0.95)} ${n(y - er * 1.15)} L ${n(x + er * 0.9)} ${n(y - er * 0.55)}`;
    s += L(d, OUT, 2.4);
  } else {
    // cílio/pálpebra superior suave
    s += L(`M ${n(x - er * 0.78)} ${n(y - er * 0.5)} Q ${n(x)} ${n(y - er * 1.22)} ${n(x + er * 0.78)} ${n(y - er * 0.5)}`, OUT, 1.3, 'opacity="0.55"');
  }
  return s;
}

function face(a, g, seed, legendary, iris) {
  const { x, y, r } = a.head;
  const fierce = legendary || g >= 0.85;
  if (a.side) {
    const er = r * 0.42;
    return eye(x, y, er, fierce, true, iris) + L(`M ${n(x - r * 0.9)} ${n(y + r * 0.6)} q 3 1.5 5 -0.5`, OUT, 1.6);
  }
  const er = r * (0.27 - 0.07 * g);
  const ey = y - r * 0.08;
  let s = eye(x - r * 0.5, ey, er * 0.88, fierce, false, iris) + eye(x + r * 0.15, ey, er, fierce, true, iris);
  const m = a.mouth || { x: x - r * 0.18, y: y + r * 0.45 };
  if (a.mouth === null) {
    // bico: sem boca desenhada
  } else if (fierce && seed > 0.5) {
    s += P(`M ${n(m.x - 4)} ${n(m.y - 1)} Q ${n(m.x)} ${n(m.y + 4)} ${n(m.x + 4)} ${n(m.y - 1)} Z`, '#7f1d1d', 'stroke-width="1.6"');
  } else if (seed > 0.3) {
    s += L(`M ${n(m.x - 3.2)} ${n(m.y)} Q ${n(m.x)} ${n(m.y + 3.2)} ${n(m.x + 3.2)} ${n(m.y)}`, OUT, 1.7);
  } else {
    s += P(`M ${n(m.x - 3)} ${n(m.y - 0.5)} Q ${n(m.x)} ${n(m.y + 4.5)} ${n(m.x + 3)} ${n(m.y - 0.5)} Z`, '#be123c', 'stroke-width="1.6"');
  }
  if (g < 0.5) s += En(x + r * 0.45, y + r * 0.35, r * 0.17, r * 0.1, '#fb7185', 'opacity="0.55"');
  return s;
}

// ------------------------------------------------------------------------------------------------ detalhes

function flameShape(x, y, s, a = 0) {
  return (
    P(`M ${n(x)} ${n(y + 6 * s)} C ${n(x - 7 * s)} ${n(y + 4 * s)} ${n(x - 6 * s)} ${n(y - 6 * s)} ${n(x - 1 * s)} ${n(y - 13 * s)} C ${n(x)} ${n(y - 7 * s)} ${n(x + 3 * s)} ${n(y - 9 * s)} ${n(x + 3 * s)} ${n(y - 12 * s)} C ${n(x + 8 * s)} ${n(y - 5 * s)} ${n(x + 7 * s)} ${n(y + 4 * s)} ${n(x)} ${n(y + 6 * s)} Z`, '#fb923c', rot(a, x, y)) +
    Pn(`M ${n(x)} ${n(y + 4 * s)} C ${n(x - 3.5 * s)} ${n(y + 3 * s)} ${n(x - 3 * s)} ${n(y - 2 * s)} ${n(x)} ${n(y - 6 * s)} C ${n(x + 3.5 * s)} ${n(y - 2 * s)} ${n(x + 3.5 * s)} ${n(y + 3 * s)} ${n(x)} ${n(y + 4 * s)} Z`, '#fde047', rot(a, x, y))
  );
}
function spark(x, y, s, color) {
  return Pn(`M ${n(x)} ${n(y - 4 * s)} Q ${n(x + 0.8 * s)} ${n(y - 0.8 * s)} ${n(x + 4 * s)} ${n(y)} Q ${n(x + 0.8 * s)} ${n(y + 0.8 * s)} ${n(x)} ${n(y + 4 * s)} Q ${n(x - 0.8 * s)} ${n(y + 0.8 * s)} ${n(x - 4 * s)} ${n(y)} Q ${n(x - 0.8 * s)} ${n(y - 0.8 * s)} ${n(x)} ${n(y - 4 * s)} Z`, color, `stroke="${OUT}" stroke-width="1"`);
}
function bolt(x, y, s, a = 0) {
  return P(`M ${n(x)} ${n(y - 7 * s)} L ${n(x - 4 * s)} ${n(y + 1 * s)} L ${n(x)} ${n(y + 0.5 * s)} L ${n(x - 2 * s)} ${n(y + 7 * s)} L ${n(x + 4.5 * s)} ${n(y - 1.5 * s)} L ${n(x + 0.5 * s)} ${n(y - 1 * s)} Z`, '#facc15', `stroke-width="1.6" ${rot(a, x, y)}`);
}
function crystal(x, y, s, color, a = 0) {
  return (
    P(`M ${n(x)} ${n(y - 12 * s)} L ${n(x + 4 * s)} ${n(y - 6 * s)} L ${n(x + 3 * s)} ${n(y + 2 * s)} L ${n(x - 3 * s)} ${n(y + 2 * s)} L ${n(x - 4 * s)} ${n(y - 6 * s)} Z`, color, rot(a, x, y)) +
    Pn(`M ${n(x)} ${n(y - 11 * s)} L ${n(x + 1.5 * s)} ${n(y - 6 * s)} L ${n(x)} ${n(y + 1 * s)} Z`, '#ffffff', `opacity="0.5" ${rot(a, x, y)}`)
  );
}
function gear(x, y, r, color) {
  let d = '';
  const teeth = 8;
  for (let i = 0; i < teeth * 2; i++) {
    const ang = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r * 1.3;
    d += `${i ? 'L' : 'M'} ${n(x + Math.cos(ang) * rr)} ${n(y + Math.sin(ang) * rr)} `;
  }
  return P(d + 'Z', color, 'stroke-width="1.6"') + `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.4)}" fill="${OUT}"/>`;
}

const FEATS = {
  ears: {
    back(a, c, g) {
      const { x, y, r } = a.head;
      const h = r * (0.75 + 0.45 * g);
      const ear = (ex, lean, fill) =>
        P(`M ${n(ex - r * 0.3)} ${n(y - r * 0.6)} L ${n(ex + lean)} ${n(y - r * 0.55 - h)} L ${n(ex + r * 0.35)} ${n(y - r * 0.5)} Z`, fill) +
        Pn(`M ${n(ex - r * 0.12)} ${n(y - r * 0.62)} L ${n(ex + lean * 0.8)} ${n(y - r * 0.6 - h * 0.7)} L ${n(ex + r * 0.2)} ${n(y - r * 0.58)} Z`, c.detail);
      return ear(x - r * 0.45, -r * 0.25, c.shade) + ear(x + r * 0.35, r * 0.15, c.main);
    },
  },
  tail: {
    back(a, c, g) {
      const { x, y } = a.tail;
      const len = 12 + 8 * g;
      const w = 4 + 3 * g;
      const tx = x + len * 0.7;
      const ty = y - len;
      return P(`M ${n(x - 2)} ${n(y - w)} Q ${n(x + len)} ${n(y - 2)} ${n(tx)} ${n(ty)} Q ${n(tx + w * 1.6)} ${n(ty + w)} ${n(x + len * 0.9)} ${n(y + 2)} Q ${n(x + len * 0.4)} ${n(y + w * 1.2)} ${n(x - 2)} ${n(y + w)} Z`, c.main) + En(tx + 1, ty + 2, w * 0.7, w * 0.6, c.detail);
    },
  },
  flame: {
    back(a, c, g, f) {
      if (f.includes('tail')) {
        const { x, y } = a.tail;
        const len = 12 + 8 * g;
        return flameShape(x + len * 0.7 + 1, y - len - 2, 0.8 + 0.5 * g, 15);
      }
      return flameShape(a.top.x + 2, a.top.y + 2, 0.9 + 0.5 * g, 0);
    },
  },
  fins: {
    back(a, c, g) {
      const { x, y } = a.back;
      const { x: hx, y: hy, r } = a.head;
      return (
        P(`M ${n(x - 7)} ${n(y + 3)} Q ${n(x)} ${n(y - 12 - 6 * g)} ${n(x + 9)} ${n(y - 8 - 6 * g)} Q ${n(x + 6)} ${n(y)} ${n(x + 7)} ${n(y + 5)} Z`, c.detail) +
        P(`M ${n(hx + r * 0.6)} ${n(hy - r * 0.2)} Q ${n(hx + r * 1.6)} ${n(hy - r * 0.9)} ${n(hx + r * 1.5)} ${n(hy + r * 0.2)} Z`, c.shade)
      );
    },
  },
  leaf: {
    back(a, c, g) {
      const { x, y } = a.top;
      const s = 1 + 0.5 * g;
      const green = '#4ade80';
      return (
        L(`M ${n(x)} ${n(y + 3)} Q ${n(x + 1)} ${n(y - 5 * s)} ${n(x + 3)} ${n(y - 7 * s)}`, OUT, 4) +
        L(`M ${n(x)} ${n(y + 3)} Q ${n(x + 1)} ${n(y - 5 * s)} ${n(x + 3)} ${n(y - 7 * s)}`, '#15803d', 2) +
        P(`M ${n(x + 2)} ${n(y - 6 * s)} Q ${n(x + 6 * s)} ${n(y - 18 * s)} ${n(x + 16 * s)} ${n(y - 12 * s)} Q ${n(x + 10 * s)} ${n(y - 3 * s)} ${n(x + 2)} ${n(y - 6 * s)} Z`, green) +
        P(`M ${n(x + 1)} ${n(y - 5 * s)} Q ${n(x - 4 * s)} ${n(y - 15 * s)} ${n(x - 12 * s)} ${n(y - 9 * s)} Q ${n(x - 6 * s)} ${n(y - 2 * s)} ${n(x + 1)} ${n(y - 5 * s)} Z`, '#22c55e')
      );
    },
  },
  petals: {
    back(a, c, g, f, plan) {
      if (plan === 'wisp') {
        const { x, y } = a.top;
        let s = '';
        for (const ang of [-50, -20, 10, 40]) s += E(x + Math.sin((ang * Math.PI) / 180) * 9, y - 4 + Math.abs(ang) / 12, 4.5, 9, c.detail, rot(ang, x + Math.sin((ang * Math.PI) / 180) * 9, y - 4 + Math.abs(ang) / 12));
        return s;
      }
      const { x, y } = plan === 'plant' ? a.back : a.top;
      const r = 6 + 6 * g;
      let s = '';
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        s += E(x + Math.cos(ang) * r, y - r * 0.6 + Math.sin(ang) * r, r * 0.62, r * 0.42, c.detail, rot((ang * 180) / Math.PI, x + Math.cos(ang) * r, y - r * 0.6 + Math.sin(ang) * r));
      }
      return s + E(x, y - r * 0.6, r * 0.5, r * 0.5, '#facc15');
    },
  },
  crest: {
    back(a, c, g) {
      const { x, y } = a.top;
      const s = 0.8 + 0.6 * g;
      let out = '';
      for (const [dx, h, lean] of [
        [-2, 12, -5],
        [2, 15, 2],
        [6, 11, 8],
      ]) {
        out += P(`M ${n(x + dx - 2.5)} ${n(y + 4)} Q ${n(x + dx + lean * 0.3 * s)} ${n(y - h * 0.6 * s)} ${n(x + dx + lean * s)} ${n(y - h * s)} Q ${n(x + dx + 2 + lean * 0.2)} ${n(y - h * 0.4 * s)} ${n(x + dx + 3)} ${n(y + 4)} Z`, c.shade);
      }
      return out;
    },
  },
  teeth: {
    front(a) {
      const m = a.mouth || { x: a.head.x - a.head.r * 0.18, y: a.head.y + a.head.r * 0.45 };
      return P(`M ${n(m.x - 3)} ${n(m.y + 0.5)} l 1.5 3.5 l 1.5 -3.5 Z`, '#ffffff', 'stroke-width="1.2"') + P(`M ${n(m.x + 0.8)} ${n(m.y + 0.6)} l 1.5 3.5 l 1.5 -3.5 Z`, '#ffffff', 'stroke-width="1.2"');
    },
  },
  antenna: {
    back(a, c) {
      const { x, y } = a.top;
      return (
        L(`M ${n(x - 3)} ${n(y + 3)} Q ${n(x - 8)} ${n(y - 8)} ${n(x - 12)} ${n(y - 12)} M ${n(x + 3)} ${n(y + 3)} Q ${n(x + 6)} ${n(y - 9)} ${n(x + 4)} ${n(y - 15)}`, OUT, 2) +
        E(x - 12, y - 12, 2.8, 2.8, c.detail) +
        E(x + 4, y - 15, 2.8, 2.8, c.detail)
      );
    },
  },
  bolts: {
    front(a, c, g) {
      const { x, y, rx, ry } = a.body;
      const s = 0.9 + 0.4 * g;
      return bolt(x + rx + 6, y - ry - 4, s, 15) + bolt(x - rx - 8, y - ry * 0.2, s * 0.8, -15);
    },
  },
  crystal: {
    back(a, c, g) {
      const { x, y } = a.back;
      const s = 0.8 + 0.5 * g;
      const col = mix(c.detail, '#a5f3fc', 0.3);
      return crystal(x - 6, y + 4, s * 0.8, col, -25) + crystal(x + 2, y + 2, s, col, 0) + crystal(x + 9, y + 5, s * 0.75, col, 25);
    },
  },
  drops: {
    front(a, c) {
      const { x, y, rx, ry } = a.body;
      const drop = (dx, dy, s) => P(`M ${n(dx)} ${n(dy - 5 * s)} Q ${n(dx + 3.5 * s)} ${n(dy)} ${n(dx)} ${n(dy + 2.5 * s)} Q ${n(dx - 3.5 * s)} ${n(dy)} ${n(dx)} ${n(dy - 5 * s)} Z`, c.detail, 'stroke-width="1.4"');
      return drop(x + rx + 6, y - ry * 0.3, 1) + drop(x - rx - 6, y + ry * 0.2, 0.8);
    },
  },
  spots: {
    mid(a, c) {
      const { x, y, rx, ry } = a.body;
      const col = lum(c.main) > 0.55 ? c.shade : mix(c.detail, c.main, 0.25);
      return [
        [0.35, -0.3, 0.18],
        [-0.1, -0.45, 0.13],
        [0.6, 0.1, 0.12],
      ]
        .map(([dx, dy, s]) => En(x + dx * rx, y + dy * ry, rx * s, rx * s * 0.8, col, 'opacity="0.9"'))
        .join('');
    },
  },
  smoke: {
    back(a) {
      const { x, y } = a.tail;
      let s = '';
      [
        [4, -6, 5.5],
        [9, -13, 4.5],
        [12, -20, 3.5],
      ].forEach(([dx, dy, r]) => (s += `<circle cx="${n(x + dx)}" cy="${n(y + dy)}" r="${r}" fill="#64748b" opacity="0.45"/>`));
      return s;
    },
  },
  horns: {
    back(a, c, g) {
      const { x, y, r } = a.head;
      const h = 8 + 8 * g;
      const col = lum(c.detail) > 0.5 ? c.detail : '#f5f5f4';
      const horn = (hx, lean) => P(`M ${n(hx - 3)} ${n(y - r * 0.7)} Q ${n(hx + lean * 0.3)} ${n(y - r * 0.8 - h)} ${n(hx + lean)} ${n(y - r * 0.7 - h)} Q ${n(hx + 1)} ${n(y - r * 0.85 - h * 0.3)} ${n(hx + 3.5)} ${n(y - r * 0.6)} Z`, col);
      return horn(x - r * 0.35, -6) + horn(x + r * 0.4, 7);
    },
  },
  halo: {
    front(a) {
      const { x, y } = a.top;
      return `<ellipse cx="${n(x)}" cy="${n(y - 7)}" rx="11" ry="3.4" fill="none" stroke="${OUT}" stroke-width="4.6"/><ellipse cx="${n(x)}" cy="${n(y - 7)}" rx="11" ry="3.4" fill="none" stroke="#fde047" stroke-width="2.4"/>`;
    },
  },
  stars: {
    front(a, c) {
      const { x, y, rx, ry } = a.body;
      return spark(x + rx + 7, y - ry - 6, 1.2, '#fef08a') + spark(x - rx - 6, y - ry * 0.4, 0.9, '#fef08a') + spark(x + rx * 0.6, y + ry + 4, 0.7, c.detail);
    },
  },
  frost: {
    back(a, c, g) {
      const { x, y } = a.back;
      const s = 0.7 + 0.5 * g;
      return crystal(x - 5, y + 4, s * 0.7, '#e0f2fe', -30) + crystal(x + 3, y + 3, s * 0.9, '#bae6fd', 5) + crystal(x + 10, y + 6, s * 0.6, '#e0f2fe', 35);
    },
    front(a) {
      const { x, y, rx, ry } = a.body;
      return spark(x - rx - 5, y - ry, 0.9, '#e0f2fe') + spark(x + rx + 5, y + ry * 0.2, 0.7, '#e0f2fe');
    },
  },
  gears: {
    mid(a, c, g, f, plan) {
      const { x, y, rx, ry } = a.body;
      return plan === 'blob' ? gear(x + rx * 0.5, y + ry * 0.55, 3.5 + rx * 0.08, c.detail) : gear(x - rx * 0.1, y + 2, 4 + rx * 0.12, c.detail);
    },
  },
  cap: {
    front(a, c) {
      const { x, y, r } = a.head;
      const w = r * 1.55;
      const top = y - r * 1.55;
      return (
        P(`M ${n(x - w)} ${n(y - r * 0.45)} Q ${n(x - w)} ${n(top)} ${n(x)} ${n(top)} Q ${n(x + w)} ${n(top)} ${n(x + w)} ${n(y - r * 0.45)} Q ${n(x)} ${n(y - r * 0.2)} ${n(x - w)} ${n(y - r * 0.45)} Z`, c.main) +
        En(x - w * 0.45, y - r * 1.0, r * 0.25, r * 0.2, c.detail) +
        En(x + w * 0.3, y - r * 1.15, r * 0.3, r * 0.22, c.detail) +
        En(x + w * 0.75, y - r * 0.65, r * 0.16, r * 0.13, c.detail)
      );
    },
  },
  wings: {
    back(a, c, g) {
      if (a.wingsBuiltIn) return '';
      const { x, y } = a.back;
      const s = 0.8 + 0.6 * g;
      return wingGroup(n(x), n(y + 4), P(
        `M ${n(x - 4)} ${n(y + 4)} Q ${n(x)} ${n(y - 22 * s)} ${n(x + 22 * s)} ${n(y - 26 * s)} Q ${n(x + 16 * s)} ${n(y - 16 * s)} ${n(x + 24 * s)} ${n(y - 12 * s)} Q ${n(x + 14 * s)} ${n(y - 6 * s)} ${n(x + 20 * s)} ${n(y)} Q ${n(x + 8 * s)} ${n(y)} ${n(x + 4)} ${n(y + 6)} Z`,
        c.shade,
      ));
    },
  },
  mane: {
    back(a, c, g) {
      const { x, y, r } = a.head;
      const col = c.shade;
      let s = '';
      const k = 9;
      for (let i = 0; i < k; i++) {
        const ang = Math.PI * (0.55 + (i / (k - 1)) * 1.5);
        const rr = r * (1.05 + 0.15 * g);
        s += `<circle cx="${n(x + 2 + Math.cos(ang) * rr)}" cy="${n(y + Math.sin(ang) * rr)}" r="${n(r * 0.42)}" fill="${col}" stroke="${OUT}" stroke-width="${SW}"/>`;
      }
      return s;
    },
  },
  shell: {
    mid(a, c) {
      if (a.noShell) return '';
      const { x, y, rx, ry } = a.body;
      return (
        P(`M ${n(x - rx * 0.75)} ${n(y)} Q ${n(x - rx * 0.6)} ${n(y - ry * 1.5)} ${n(x + rx * 0.15)} ${n(y - ry * 1.45)} Q ${n(x + rx * 0.95)} ${n(y - ry * 1.3)} ${n(x + rx * 0.9)} ${n(y + ry * 0.1)} Q ${n(x)} ${n(y + ry * 0.35)} ${n(x - rx * 0.75)} ${n(y)} Z`, c.shade) +
        L(`M ${n(x - rx * 0.35)} ${n(y - ry * 0.9)} L ${n(x + rx * 0.05)} ${n(y - ry * 0.5)} L ${n(x + rx * 0.5)} ${n(y - ry * 0.95)} M ${n(x + rx * 0.05)} ${n(y - ry * 0.5)} L ${n(x + rx * 0.1)} ${n(y)}`, c.detail, 1.8)
      );
    },
  },
  spikes: {
    back(a, c, g) {
      const { x, y } = a.back;
      let s = '';
      const k = 4;
      for (let i = 0; i < k; i++) {
        const sx = x - 10 + i * 7;
        const h = 7 + 5 * g - Math.abs(i - 1.5) * 1.5;
        s += P(`M ${n(sx - 3.5)} ${n(y + 4)} L ${n(sx + 1)} ${n(y - h)} L ${n(sx + 4)} ${n(y + 4)} Z`, c.detail, 'stroke-width="1.8"');
      }
      return s;
    },
  },
  mask: {
    under(a) {
      const { x, y, r } = a.head;
      return Pn(`M ${n(x - r * 0.95)} ${n(y - r * 0.35)} Q ${n(x - r * 0.2)} ${n(y - r * 0.5)} ${n(x + r * 0.55)} ${n(y - r * 0.35)} L ${n(x + r * 0.5)} ${n(y + r * 0.15)} Q ${n(x - r * 0.2)} ${n(y + r * 0.05)} ${n(x - r * 0.9)} ${n(y + r * 0.15)} Z`, OUT, 'opacity="0.85"');
    },
  },
  claws: {
    front(a) {
      if (!a.feet) return '';
      return a.feet
        .map((fx) => [-2.5, 0, 2.5].map((d) => P(`M ${n(fx + d - 1)} 86 l 0.6 3 l 1.4 -3 Z`, '#ffffff', 'stroke-width="1"')).join(''))
        .join('');
    },
  },
  cloud: {
    back(a) {
      if (a.float && a.body.rx > 20) return '';
      const { x, y } = a.tail;
      return `<circle cx="${n(x + 4)}" cy="${n(y - 2)}" r="6" fill="#f8fafc" stroke="${OUT}" stroke-width="${SW}"/><circle cx="${n(x + 10)}" cy="${n(y + 2)}" r="5" fill="#f8fafc" stroke="${OUT}" stroke-width="${SW}"/>`;
    },
  },
  tentacles: {},
  blade: {
    front(a, c) {
      const { x, y, rx, ry } = a.body;
      let s = '';
      for (let i = 0; i < 3; i++) s += P(`M ${n(x + i * 5 - 2)} ${n(y - ry * 0.4 + i * 3)} l ${n(rx * 0.8)} ${n(-2 - i)} l ${n(-rx * 0.55)} 5 Z`, '#e2e8f0', 'stroke-width="1.5"');
      return s + L(`M ${n(x + rx * 0.2)} ${n(y - ry * 0.55)} l ${n(rx * 0.6)} -2`, c.detail, 2);
    },
  },
};

// ------------------------------------------------------------------------------------------------ montagem

const PLANS = { quad, biped, plant, bird, bug, blob, wisp, golem, fish, serpent };
const cache = new Map();
let uid = 0;

// Volume: gradientes radiais (luz vinda de cima/frente) para as três cores da paleta.
function gradDefs(id, c) {
  const rg = (name, col, lightT, darkCol, darkT) =>
    `<radialGradient id="${name}-${id}" cx="0.36" cy="0.3" r="0.78" fx="0.3" fy="0.24">` +
    `<stop offset="0" stop-color="${mix(col, '#ffffff', lightT)}"/>` +
    `<stop offset="0.5" stop-color="${col}"/>` +
    `<stop offset="1" stop-color="${mix(col, darkCol, darkT)}"/></radialGradient>`;
  return rg('gm', c.main, 0.32, c.shade, 0.6) + rg('gs', c.shade, 0.22, OUT, 0.35) + rg('gd', c.detail, 0.38, c.shade, 0.3);
}

// Marcas na pelagem (manchas ou listras), definidas pela espécie.
function markings(a, c, plan, seed2, g) {
  if (!['quad', 'biped', 'serpent', 'fish'].includes(plan) || !a.body) return '';
  const { x, y, rx, ry } = a.body;
  const col = lum(c.main) > 0.5 ? mix(c.shade, OUT, 0.15) : mix(c.main, OUT, 0.35);
  const clip = `<clipPath id="mk-§"><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx - 1)}" ry="${n(ry - 1)}"/></clipPath>`;
  const wrap = (inner) => `${clip}<g clip-path="url(#mk-§)">${inner}</g>`;
  if (seed2 < 0.34) {
    const spots = [[0.25, -0.45, 0.13], [0.55, -0.2, 0.1], [0.05, -0.62, 0.08], [0.72, -0.5, 0.07]];
    return wrap(spots.map(([dx, dy, r]) => En(x + rx * dx, y + ry * dy, rx * r, rx * r * 0.75, col, 'opacity="0.55"')).join(''));
  }
  if (seed2 < 0.62) {
    const k = 3 + Math.round(g);
    let s = '';
    for (let i = 0; i < k; i++) {
      const sx = x - rx * 0.1 + i * rx * (0.75 / k);
      s += Pn(`M ${n(sx - 1.6)} ${n(y - ry * 1.2)} Q ${n(sx + 1.5)} ${n(y - ry * 0.55)} ${n(sx - 0.2)} ${n(y - ry * 0.22)} Q ${n(sx + 3)} ${n(y - ry * 0.6)} ${n(sx + 1.8)} ${n(y - ry * 1.2)} Z`, col, 'opacity="0.6"');
    }
    return wrap(s);
  }
  return '';
}

// Brilho especular e sombra de contato (dão volume sem mudar a silhueta).
function gloss(a, plan) {
  let s = '';
  if (a.body && plan !== 'wisp') {
    const { x, y, rx, ry } = a.body;
    s += En(x - rx * 0.22, y - ry * 0.58, rx * 0.32, ry * 0.16, '#ffffff', `opacity="0.28" ${rot(-12, x - rx * 0.22, y - ry * 0.58)}`);
  }
  return s;
}
function headGloss(a) {
  if (!a.head || a.side) return '';
  const { x, y, r } = a.head;
  return En(x - r * 0.12, y - r * 0.66, r * 0.34, r * 0.14, '#ffffff', `opacity="0.4" ${rot(-14, x - r * 0.12, y - r * 0.66)}`);
}

// Dedos nas patas da frente (para quem não tem garras).
function toes(a, plan, feats) {
  if (!a.feet || feats.includes('claws') || !['quad', 'biped', 'plant'].includes(plan)) return '';
  return a.feet.map((fx) => L(`M ${n(fx - 1.4)} 87.6 l 0 -1.8 M ${n(fx + 1.4)} 87.6 l 0 -1.8`, OUT, 1, 'opacity="0.7"')).join('');
}

// Emblema do elemento no peito das formas finais e lendárias.
function emblem(a, types, plan, g, legendary) {
  if (!(g >= 0.85 || legendary) || !['quad', 'biped', 'golem', 'serpent', 'blob'].includes(plan) || !a.body) return '';
  const e = ELEMENTS[types[0]];
  if (!e) return '';
  const { x, y, rx, ry } = a.body;
  const cx = plan === 'blob' ? x + rx * 0.45 : x + rx * 0.3;
  const cy = plan === 'blob' ? y + ry * 0.25 : y - ry * 0.12;
  const k = Math.min(rx, ry) * 0.2;
  return (
    P(`M ${n(cx)} ${n(cy - k * 1.4)} L ${n(cx + k)} ${n(cy)} L ${n(cx)} ${n(cy + k * 1.4)} L ${n(cx - k)} ${n(cy)} Z`, e.color, 'stroke-width="1.2"') +
    Pn(`M ${n(cx)} ${n(cy - k * 1.0)} L ${n(cx + k * 0.4)} ${n(cy - k * 0.1)} L ${n(cx)} ${n(cy)} Z`, '#ffffff', 'opacity="0.7"')
  );
}

// Textura da pele (pelo, escamas, penas…) por cima das partes do corpo: um padrão repetido, sem contorno.
function skinPattern(skin, c, seed) {
  const dk = mix(c.shade, OUT, 0.35);
  const lt = '#ffffff';
  const pat = (w, h, body, extra = '') => `<pattern id="tx-§" patternUnits="userSpaceOnUse" width="${w}" height="${h}" ${extra}>${body}</pattern>`;
  const ln = (d, col, w, op) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  switch (skin) {
    case 'fur': {
      // fios curtos e curvos em duas camadas (sombra e brilho), inclinados como pelo assentado
      let b = '';
      const strands = [[0.6, 1.2], [3.1, 0.4], [5.2, 2.1], [1.8, 3.6], [4.3, 4.6], [0.4, 5.4], [2.9, 6.3], [5.6, 6.9]];
      for (const [x, y] of strands) {
        b += ln(`M ${x} ${y} q 0.5 1.3 1.9 2.2`, dk, 0.45, 0.42);
        b += ln(`M ${x + 0.8} ${y + 0.1} q 0.4 1 1.5 1.7`, lt, 0.35, 0.36);
        b += ln(`M ${x + 1.6} ${y - 0.4} q 0.3 0.8 1.1 1.3`, dk, 0.3, 0.3);
      }
      return pat(6.4, 7.6, b, `patternTransform="rotate(${Math.round(-25 + seed * 20)})"`);
    }
    case 'scale': {
      // escamas em fileiras desencontradas: sulco escuro embaixo, brilho em cima
      const sc = (x, y) => ln(`M ${x - 2.3} ${y} a 2.3 2.1 0 0 0 4.6 0`, dk, 0.5, 0.42) + ln(`M ${x - 1.2} ${y - 0.5} a 1.3 1 0 0 1 2.4 0`, lt, 0.4, 0.32);
      return pat(4.6, 4.2, sc(2.3, 1.2) + sc(0, 3.3) + sc(4.6, 3.3));
    }
    case 'feather': {
      // penas: pontas arredondadas com haste clara e barbas
      const fe = (x, y) =>
        ln(`M ${x - 3} ${y} q 3 3.6 6 0`, dk, 0.55, 0.45) + ln(`M ${x} ${y + 1.6} L ${x} ${y - 3}`, lt, 0.35, 0.4) +
        ln(`M ${x - 1.8} ${y - 0.4} L ${x} ${y + 0.6} L ${x + 1.8} ${y - 0.4} M ${x - 1.6} ${y - 1.6} L ${x} ${y - 0.6} L ${x + 1.6} ${y - 1.6}`, dk, 0.25, 0.28);
      return pat(6, 6.4, fe(3, 2.2) + fe(0, 5.4) + fe(6, 5.4), 'patternTransform="rotate(-12)"');
    }
    case 'chitin':
      return pat(12, 12, ln('M 0 6 L 12 6', dk, 0.35, 0.22) + ln('M 0 5.2 L 12 5.2', lt, 0.6, 0.18) + `<circle cx="3" cy="2" r="0.35" fill="${dk}" opacity="0.25"/><circle cx="9" cy="9.5" r="0.3" fill="${dk}" opacity="0.25"/>`, 'patternTransform="rotate(80)"');
    case 'stone':
      return pat(
        12,
        11,
        ln('M 0 3 L 3.5 3.6 L 5 1.4 L 9 2 L 12 0.8 M 5 1.4 L 6 0 M 3.5 3.6 L 3 7.5 L 7.5 8.5 L 9.5 6 L 12 6.5 M 7.5 8.5 L 8 11 M 0 9 L 3 7.5', dk, 0.5, 0.45) +
          [[2, 5.5], [7, 4.5], [10, 9.5], [5, 10], [10.5, 3.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.45" fill="${dk}" opacity="0.4"/>`).join('') +
          ln('M 4 4.6 L 6.5 5', lt, 0.4, 0.25),
      );
    case 'metal':
      return pat(
        10,
        10,
        ln('M 0 1.5 L 10 1.5 M 0 4 L 10 4 M 0 6.5 L 10 6.5 M 0 9 L 10 9', lt, 0.25, 0.22) +
          ln('M 0 0.2 L 10 0.2', dk, 0.45, 0.4) +
          `<circle cx="2" cy="2.6" r="0.6" fill="${dk}" opacity="0.5"/><circle cx="1.8" cy="2.4" r="0.25" fill="${lt}" opacity="0.6"/>`,
      );
    case 'leaf':
      return pat(8, 8, ln('M 0 8 L 8 0', dk, 0.45, 0.3) + ln('M 2 6 L 0.5 3.5 M 4 4 L 2.5 1.5 M 2 6 L 4.5 7.5 M 4 4 L 6.5 5.5', dk, 0.3, 0.25) + ln('M 0.6 7.6 L 7.6 0.6', lt, 0.25, 0.25));
    default:
      // pele lisa e úmida: manchinhas e reflexos
      return pat(
        9,
        8,
        [[2, 2, 0.9, dk, 0.16], [6.5, 5.5, 1.2, dk, 0.13], [6, 1.6, 0.5, lt, 0.35], [2.6, 6, 0.4, lt, 0.3]]
          .map(([x, y, r, f, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" opacity="${o}"/>`)
          .join(''),
      );
  }
}

/** Repete cada parte pintada com a cor do corpo, por cima, com a textura da pele (sem contorno). */
function applySkin(svg) {
  return svg.replace(/<(path|ellipse|rect)\b([^>]*?)fill="url\(#g([ms])-§\)"([^>]*?)\/>/g, (m, tag, a, _k, b) => {
    const attrs = (a + b).replace(/\s(stroke|stroke-width|stroke-linejoin|stroke-linecap|opacity)="[^"]*"/g, '');
    return `${m}<${tag}${attrs} fill="url(#tx-§)" stroke="none"/>`;
  });
}

/** O desenho de uma espécie como texto SVG. opts.back espelha (fera do jogador). */
/** Tira atributos repetidos numa mesma etiqueta (fica o primeiro, como o navegador já mostrava): SVG com atributo
 * repetido não abre como imagem. */
function dedupeAttrs(svg) {
  return svg.replace(/<[a-zA-Z][^>]*>/g, (tag) => {
    const seen = new Set();
    return tag.replace(/\s([a-zA-Z-:]+)="[^"]*"/g, (m, name) => {
      if (seen.has(name)) return '';
      seen.add(name);
      return m;
    });
  });
}

export function creatureSVG(speciesId, opts = {}) {
  const key = `${speciesId}|${opts.back ? 1 : 0}|${opts.shiny ? 1 : 0}|${opts.cls || ''}|${opts.anim ? 1 : 0}|${opts.wing || 0}`;
  // cada cópia na página recebe ids próprios (gradientes em SVG ocultos deixam de valer em alguns navegadores)
  if (cache.has(key)) return cache.get(key).replaceAll('§', 'c' + ++uid);
  const sp = SPECIES[speciesId];
  if (!sp) return '';
  const seed = hash(sp.id);
  const seed2 = hash(sp.id + '#pele');
  let [main, shade, detail] = sp.pal;
  if (opts.shiny) {
    main = mix(main, '#f0abfc', 0.55);
    shade = mix(shade, '#7e22ce', 0.5);
  }
  const c = { main, shade, detail };
  const g = sp.growth;
  const feats = sp.feats;
  const flying = sp.plan === 'bird' && (g >= 0.85 || sp.legendary || sp.types.includes('vento') && g >= 0.5);
  const fn = PLANS[sp.plan] || PLANS.blob;
  WING.anim = !!opts.anim;
  WING.angle = opts.wing || 0;
  const part = fn(g, c, sp.plan === 'bird' ? flying : feats);
  const a = part.a;
  const layer = (name) => feats.map((f) => (FEATS[f] && FEATS[f][name] ? FEATS[f][name](a, c, g, feats, sp.plan) : '')).join('');
  const scale = sp.legendary ? 1.04 : 0.74 + 0.26 * g;
  const shadowW = a.float ? 14 + 6 * g : 22 + 10 * g;
  const el = ELEMENTS[sp.types[0]];
  const iris = el ? mix(el.dark, OUT, 0.15) : '#3b2f5c';
  let inner = '';
  if (sp.legendary) {
    inner += `<circle cx="50" cy="56" r="40" fill="url(#aura-§)" opacity="0.55"/>`;
  }
  inner += `<g transform="translate(50 90) scale(${n(scale)}) translate(-50 -90)">`;
  inner += `<g class="crt-body">`;
  inner +=
    layer('back') + part.behind + part.body + markings(a, c, sp.plan, seed2, g) + gloss(a, sp.plan) + emblem(a, sp.types, sp.plan, g, sp.legendary) + toes(a, sp.plan, feats) +
    layer('mid') + part.head + headGloss(a) + layer('under') + face(a, g, seed, sp.legendary, iris) + layer('front');
  inner += `</g></g>`;
  // troca as cores lisas pelos gradientes de volume
  const fills = [[main, 'gm'], [shade, 'gs']];
  if (!/^#?f{3,6}$/i.test(detail)) fills.push([detail, 'gd']);
  for (const [col, gid] of fills) inner = inner.split(`fill="${col}"`).join(`fill="url(#${gid}-§)"`);
  // contorno no tom escuro da própria cor (mais natural que o traço preto)
  inner = inner
    .split(`fill="url(#gm-§)" stroke="${OUT}"`).join(`fill="url(#gm-§)" stroke="${mix(main, OUT, 0.62)}"`)
    .split(`fill="url(#gs-§)" stroke="${OUT}"`).join(`fill="url(#gs-§)" stroke="${mix(shade, OUT, 0.6)}"`)
    .split(`fill="url(#gd-§)" stroke="${OUT}"`).join(`fill="url(#gd-§)" stroke="${mix(detail, OUT, 0.55)}"`);
  inner = applySkin(inner);
  let defs = gradDefs('§', c) + skinPattern(skinOf(sp), c, seed);
  if (sp.legendary) defs += `<radialGradient id="aura-§"><stop offset="0" stop-color="${detail}"/><stop offset="1" stop-color="${detail}" stop-opacity="0"/></radialGradient>`;
  const shadow = `<ellipse class="crt-shadow" cx="50" cy="90" rx="${n(shadowW)}" ry="${n(a.float ? 3 : 4)}" fill="url(#sh-§)"/>`;
  defs += `<radialGradient id="sh-§"><stop offset="0" stop-color="#000" stop-opacity="0.32"/><stop offset="0.7" stop-color="#000" stop-opacity="0.16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;
  const flip = opts.back ? ` transform="translate(100 0) scale(-1 1)"` : '';
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="crt ${a.float ? 'crt-float' : ''} ${opts.cls || ''}" role="img" aria-label="${sp.name}"><defs>${defs}</defs>${shadow}<g${flip}>${inner}</g></svg>`;
  cache.set(key, (svg = dedupeAttrs(svg)));
  return svg.replaceAll('§', 'c' + ++uid);
}

/** Ícone pequeno de um elemento (para listas). */
export function elementBadge(el, ELEMENTS) {
  const e = ELEMENTS[el];
  return `<span class="el-badge" style="--el:${e.color};--el-dark:${e.dark}">${e.name}</span>`;
}
