// Texturas realistas do mundo 3D (64×64 por ladrilho), pintadas por código ao abrir o modo 3D.
// Mesma organização da folha de pixel art (atlasEntries), então o mapa escolhe o ladrilho do mesmo jeito.
// Tudo é "costurável": o padrão de base repete exatamente na borda, para não aparecer a grade entre ladrilhos;
// as variações (pedrinhas, flores, manchas) ficam no meio de cada ladrilho.
import { atlasEntries, TS } from '../art/tiles.js';

const N = 64; // pixels por ladrilho
const G = 8; // margem repetida em volta de cada célula (evita “sangrar” a célula vizinha nas mipmaps)
const CELL = N + G * 2;

// ------------------------------------------------------------------------------------------- ruído costurável

function h2(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const wrap = (a, p) => ((a % p) + p) % p;
/** Ruído de valor que se repete a cada `per` unidades. */
function vnoise(x, y, per, s, py = per) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const x0 = wrap(xi, per);
  const x1 = wrap(xi + 1, per);
  const y0 = wrap(yi, py);
  const y1 = wrap(yi + 1, py);
  const a = h2(x0, y0, s);
  const b = h2(x1, y0, s);
  const c = h2(x0, y1, s);
  const d = h2(x1, y1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** fbm em [0,1) do ladrilho (u,v), período base `per` (inteiro). */
function fbm(u, v, per, s, oct = 4, py = per) {
  let t = 0;
  let n = 0;
  let a = 0.5;
  let px = per;
  let pyy = py;
  for (let o = 0; o < oct; o++) {
    t += a * vnoise(u * px, v * pyy, px, s + o * 17, pyy);
    n += a;
    a *= 0.5;
    px *= 2;
    pyy *= 2;
  }
  return t / n;
}
/** Células de Voronoi costuráveis: distância ao centro mais perto (f1), ao segundo (f2) e id da célula. */
function voronoi(u, v, per, s, jit = 0.85) {
  const x = u * per;
  const y = v * per;
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let f1 = 9;
  let f2 = 9;
  let id = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = wrap(xi + i, per);
      const cy = wrap(yi + j, per);
      const px = xi + i + 0.5 + (h2(cx, cy, s) - 0.5) * jit;
      const py = yi + j + 0.5 + (h2(cx, cy, s + 7) - 0.5) * jit;
      const d = Math.hypot(px - x, py - y);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        id = h2(cx, cy, s + 13);
      } else if (d < f2) f2 = d;
    }
  }
  return { f1, f2, id };
}

// ------------------------------------------------------------------------------------------- cores

const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Degradê por uma lista de cores (t em 0..1). */
function ramp(cols, t) {
  t = Math.max(0, Math.min(0.9999, t)) * (cols.length - 1);
  const i = Math.floor(t);
  return lerp(cols[i], cols[i + 1], t - i);
}
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pinta pixel a pixel: fn(u, v, x, y) → [r,g,b]. */
function field(ctx, fn) {
  const img = ctx.createImageData(N, N);
  const d = img.data;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const c = fn((x + 0.5) / N, (y + 0.5) / N, x, y);
      const k = (y * N + x) * 4;
      d[k] = c[0];
      d[k + 1] = c[1];
      d[k + 2] = c[2];
      d[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}
/** Desenha repetindo nas bordas (o que sai de um lado entra pelo outro). */
function wrapped(ctx, fn) {
  for (const ox of [-N, 0, N]) {
    for (const oy of [-N, 0, N]) {
      ctx.save();
      ctx.translate(ox, oy);
      fn();
      ctx.restore();
    }
  }
}

// ------------------------------------------------------------------------------------------- materiais de chão

const GRASS = ['#2f5e22', '#3f7a2c', '#55913a', '#6fa547', '#8db85a'].map(rgb);

function grassBase(ctx, dark = 1, dry = 0) {
  field(ctx, (u, v) => {
    const big = fbm(u, v, 2, 11, 3);
    const mid = fbm(u, v, 6, 23, 3);
    const fine = vnoise(u * 32, v * 32, 32, 5);
    let c = ramp(GRASS, big * 0.55 + mid * 0.35 + fine * 0.25 - 0.05);
    c = lerp(c, rgb('#a59a4f'), Math.max(0, fbm(u, v, 3, 41, 2) - 0.58) * 1.6 + dry);
    return mul(c, dark * (0.92 + fine * 0.12));
  });
  // folhinhas: camada igual em todos os ladrilhos de grama (costura perfeita)
  const r = rng(777);
  ctx.lineCap = 'round';
  wrapped(ctx, () => {
    for (let i = 0; i < 320; i++) {
      const x = r() * N;
      const y = r() * N;
      const len = 2.5 + r() * 4.5;
      const a = -Math.PI / 2 + (r() - 0.5) * 1.1;
      const t = r();
      ctx.strokeStyle = css(t < 0.5 ? mul(ramp(GRASS, 0.15 + t), dark) : mul(ramp(GRASS, 0.55 + t * 0.4), dark), 0.75);
      ctx.lineWidth = 0.7 + r() * 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (r() - 0.5), y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
  });
}
/** Detalhes só no miolo do ladrilho (variam por variante e não cruzam a borda). */
function inner(r, margin = 7) {
  return [margin + r() * (N - margin * 2), margin + r() * (N - margin * 2)];
}
function pebble(ctx, x, y, s, base, r) {
  const c = rgb(base);
  const k = 0.85 + r() * 0.3;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.25, y + s * 0.3, s, s * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x - s * 0.3, y - s * 0.35, s * 0.1, x, y, s);
  g.addColorStop(0, css(mul(c, 1.25 * k)));
  g.addColorStop(1, css(mul(c, 0.7 * k)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, s, s * 0.72, r() * 3, 0, Math.PI * 2);
  ctx.fill();
}
function flower(ctx, x, y, s, col, r) {
  const c = rgb(col);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + r();
    ctx.fillStyle = css(mul(c, 0.85 + r() * 0.25));
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6, s * 0.55, s * 0.35, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f5c518';
  ctx.beginPath();
  ctx.arc(x, y, s * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

const DIRT = ['#7a6142', '#957a55', '#b0956a', '#c7ae82'].map(rgb);
function dirt(ctx, cols = DIRT, s = 3) {
  field(ctx, (u, v) => {
    const t = fbm(u, v, 3, s, 4) * 0.8 + vnoise(u * 48, v * 48, 48, s + 9) * 0.35 - 0.08;
    return ramp(cols, t);
  });
}
function gravel(ctx, n, seed, cols) {
  const r = rng(seed);
  wrapped(ctx, () => {
    for (let i = 0; i < n; i++) pebble(ctx, r() * N, r() * N, 0.6 + r() * 1.4, cols[i % cols.length], r);
  });
}

const P = {
  grass(ctx, r, f, v) {
    grassBase(ctx);
    for (let i = 0; i < 3 + v; i++) {
      const [x, y] = inner(r);
      ctx.fillStyle = css(rgb('#2a4f1c'), 0.25);
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (v === 3) for (let i = 0; i < 3; i++) flower(ctx, ...inner(r), 1.3, '#ffffff', r);
  },
  tall(ctx) {
    grassBase(ctx, 0.82);
  },
  flowers(ctx, r, f, v) {
    grassBase(ctx);
    const cols = [['#f472b6', '#fde047', '#ffffff'], ['#f87171', '#fbbf24', '#ffffff'], ['#a78bfa', '#f9a8d4', '#fef08a']][v % 3];
    for (let i = 0; i < 11; i++) flower(ctx, ...inner(r, 6), 1.4 + r() * 1, cols[i % 3], r);
  },
  path(ctx, r) {
    dirt(ctx);
    gravel(ctx, 34, 91, ['#9a8f80', '#b8ab95', '#7e7466']);
    for (let i = 0; i < 3; i++) pebble(ctx, ...inner(r), 2 + r() * 1.5, '#a59a8a', r);
  },
  sand(ctx, r) {
    field(ctx, (u, v) => ramp(['#cdb27a', '#dcc48e', '#ead5a2', '#f4e4b9'].map(rgb), fbm(u, v, 3, 31, 3) * 0.7 + vnoise(u * 64, v * 64, 64, 3) * 0.45 - 0.1));
    for (let i = 0; i < 2; i++) pebble(ctx, ...inner(r), 0.9, '#e7dcc5', r);
  },
  dune(ctx) {
    field(ctx, (u, v) => {
      const w = Math.sin((v * 5 + fbm(u, v, 2, 8, 3) * 1.2) * Math.PI * 2);
      return mul(ramp(['#c9a96c', '#dcc08a', '#ecd5a4'].map(rgb), fbm(u, v, 3, 9, 3) * 0.6 + 0.3 + w * 0.18), 0.94 + w * 0.06);
    });
  },
  snow(ctx, r) {
    field(ctx, (u, v) => {
      const t = fbm(u, v, 3, 51, 4);
      const sp = vnoise(u * 64, v * 64, 64, 9) > 0.94 ? 18 : 0;
      const drift = Math.sin((u * 2 + v * 3 + fbm(u, v, 2, 52, 3) * 1.5) * Math.PI * 2) * 0.08;
      return ramp(['#a9bad2', '#cfdbec', '#eef3fa', '#ffffff'].map(rgb), t * 1.1 + 0.05 + drift).map((x) => Math.min(255, x + sp));
    });
    for (let i = 0; i < 2; i++) {
      const [x, y] = inner(r);
      ctx.fillStyle = 'rgba(120,140,170,0.18)';
      ctx.beginPath();
      ctx.ellipse(x, y, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  snowtall(ctx, r, f) {
    P.snow(ctx, r, f);
    const rr = rng(5);
    wrapped(ctx, () => {
      for (let i = 0; i < 90; i++) {
        const x = rr() * N;
        const y = rr() * N;
        ctx.strokeStyle = css(rgb(rr() < 0.5 ? '#6b7f5a' : '#8a9a74'), 0.8);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rr() - 0.5) * 2, y - 3 - rr() * 4);
        ctx.stroke();
      }
    });
  },
  ice(ctx) {
    field(ctx, (u, v) => {
      const t = fbm(u, v, 2, 61, 4);
      const vo = voronoi(u, v, 3, 4);
      const crack = vo.f2 - vo.f1 < 0.035 ? 0.82 : 1;
      return mul(ramp(['#8fc3e0', '#b9def0', '#e0f3fb', '#ffffff'].map(rgb), t * 0.8 + 0.25), crack);
    });
  },
  mud(ctx) {
    field(ctx, (u, v) => {
      const t = fbm(u, v, 3, 71, 4);
      const wet = Math.max(0, fbm(u, v, 2, 72, 3) - 0.55) * 2.4;
      return lerp(ramp(['#4a3826', '#5e4730', '#76603f'].map(rgb), t), rgb('#8c7a5c'), wet * 0.6);
    });
  },
  swamp(ctx, r, f) {
    field(ctx, (u, v) => {
      const t = fbm(u + f * 0.03, v, 3, 81, 4);
      const moss = fbm(u, v, 4, 82, 3);
      const water = ramp(['#2c3d2e', '#3d5444', '#4e6a55'].map(rgb), t);
      return lerp(water, ramp(['#3f5f2a', '#56783a'].map(rgb), moss), Math.max(0, Math.min(1, (moss - 0.48) * 4)) * 0.8);
    });
  },
  lava(ctx, r, f) {
    field(ctx, (u, v) => {
      // células distorcidas pelo ruído: crosta irregular boiando sobre a lava
      const wu = u + (fbm(u, v, 2, 94, 3) - 0.5) * 0.25;
      const wv = v + (fbm(u, v, 2, 95, 3) - 0.5) * 0.25;
      const vo = voronoi(((wu % 1) + 1) % 1, ((wv % 1) + 1) % 1, 4, 91);
      const e = (vo.f2 - vo.f1) * (0.7 + vo.id * 0.8);
      const glow = Math.max(0, 1 - e / (0.18 + f * 0.05)) * (0.75 + fbm(u, v, 3, 96 + f, 2) * 0.5);
      const crust = ramp(['#1c0f0b', '#2e1a12', '#43261a'].map(rgb), fbm(u, v, 4, 93, 3));
      return lerp(crust, ramp(['#c2410c', '#f97316', '#fde047'].map(rgb), glow), Math.min(1, glow * 1.4));
    });
  },
  ash(ctx) {
    field(ctx, (u, v) => ramp(['#4b4442', '#625956', '#7c7370', '#958c88'].map(rgb), fbm(u, v, 3, 101, 4) * 0.8 + vnoise(u * 48, v * 48, 48, 2) * 0.3 - 0.05));
    gravel(ctx, 16, 102, ['#3a3432', '#57504d']);
  },
  ashtall(ctx, r, f) {
    P.ash(ctx, r, f);
    const rr = rng(103);
    wrapped(ctx, () => {
      for (let i = 0; i < 120; i++) {
        const x = rr() * N;
        const y = rr() * N;
        ctx.strokeStyle = css(rgb(rr() < 0.5 ? '#3d3634' : '#6b605d'), 0.85);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rr() - 0.5) * 3, y - 3 - rr() * 5);
        ctx.stroke();
      }
    });
  },
  cave(ctx) {
    dirt(ctx, ['#3e3328', '#54463a', '#6b5a48', '#7f6c57'].map(rgb), 111);
    gravel(ctx, 28, 112, ['#5f5246', '#7a6b5c', '#433930']);
  },
  cavewall(ctx) {
    field(ctx, (u, v) => {
      const vo = voronoi(u, v, 3, 121);
      return mul(ramp(['#2a221c', '#3a2f26', '#4d4034'].map(rgb), fbm(u, v, 4, 122, 4) * 0.7 + vo.id * 0.35), vo.f2 - vo.f1 < 0.05 ? 0.7 : 1);
    });
  },
  caveFace: (ctx) => rockFace(ctx, ['#241d18', '#352b23', '#4a3d31', '#5c4d3e'].map(rgb), 131),
  cliff(ctx) {
    // topo do penhasco: terra e pedra com tufos ralos de grama
    field(ctx, (u, v) => {
      const vo = voronoi(u, v, 3, 143, 0.9);
      const rock = mul(ramp(['#6f5a43', '#86705a', '#9c8770', '#b09c84'].map(rgb), fbm(u, v, 4, 142, 4) * 0.7 + vo.id * 0.35), vo.f2 - vo.f1 < 0.05 ? 0.72 : 1);
      return lerp(rock, rgb('#6d7448'), Math.max(0, fbm(u, v, 4, 141, 3) - 0.6) * 1.8);
    });
  },
  cliffFace: (ctx) => rockFace(ctx, ['#5c4632', '#76603f', '#917856', '#a98f6a'].map(rgb), 151),
  ledge(ctx) {
    grassBase(ctx);
    // degrau de pedra na beira de baixo
    const g = ctx.createLinearGradient(0, N - 16, 0, N);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.35, 'rgba(60,45,30,0.55)');
    g.addColorStop(0.45, '#8d7759');
    g.addColorStop(1, '#5f4c37');
    ctx.fillStyle = g;
    ctx.fillRect(0, N - 16, N, 16);
  },
  water(ctx, r, f) {
    field(ctx, (u, v) => {
      const t = fbm(u, v + f * 0.06, 2, 161, 4);
      const c = Math.abs(Math.sin((fbm(u + f * 0.05, v, 3, 162, 3) * 3 + u * 0) * Math.PI * 2));
      const caustic = Math.pow(1 - c, 6);
      return lerp(ramp(['#0f3d5c', '#175a82', '#2479a8'].map(rgb), t), rgb('#8fd3f5'), caustic * 0.45);
    });
  },
  bridge(ctx) {
    planks(ctx, ['#6b4a2b', '#8a6038', '#a3763f'].map(rgb), 4, 171, true);
  },
  wood(ctx) {
    planks(ctx, ['#8a5a30', '#a8743f', '#c08a52', '#d29e66'].map(rgb), 4, 181);
  },
  stone(ctx) {
    field(ctx, (u, v) => {
      const vo = voronoi(u, v, 3, 191, 0.7);
      const mortar = vo.f2 - vo.f1 < 0.055;
      const base = ramp(['#8d8b92', '#a9a7af', '#c4c2c9'].map(rgb), vo.id * 0.7 + fbm(u, v, 4, 192, 3) * 0.4);
      const edge = Math.min(1, (vo.f2 - vo.f1) * 6);
      return mortar ? rgb('#5d5b63') : mul(base, 0.85 + edge * 0.15);
    });
  },
  iwall(ctx) {
    field(ctx, (u, v) => {
      if (v > 0.72) return mul(ramp(['#7a5232', '#94673f'].map(rgb), fbm(u, v, 2, 201, 3, 8)), v < 0.75 ? 0.7 : 1);
      if (v < 0.06) return rgb('#b89a72');
      return mul(ramp(['#e3d4b4', '#efe3c8'].map(rgb), fbm(u, v, 2, 202, 3)), 0.96 + vnoise(u * 64, v * 64, 64, 1) * 0.06);
    });
    ctx.fillStyle = 'rgba(80,55,30,0.35)';
    for (let x = 4; x < N; x += 16) ctx.fillRect(x, 0.72 * N, 1, N);
  },
  wall(ctx) {
    plaster(ctx);
  },
  window(ctx) {
    plaster(ctx);
    // moldura de madeira, vidro com reflexo do céu e peitoril
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(12, 10, 40, 38);
    const g = ctx.createLinearGradient(14, 12, 50, 46);
    g.addColorStop(0, '#cfe9fb');
    g.addColorStop(0.45, '#6fa8d0');
    g.addColorStop(1, '#2d5878');
    ctx.fillStyle = g;
    ctx.fillRect(15, 13, 34, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(17, 15);
    ctx.lineTo(27, 15);
    ctx.lineTo(19, 30);
    ctx.lineTo(17, 30);
    ctx.fill();
    ctx.fillStyle = '#5a3d26';
    ctx.fillRect(31, 13, 2, 32);
    ctx.fillRect(15, 28, 34, 2);
    ctx.fillStyle = '#7a5434';
    ctx.fillRect(9, 47, 46, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(9, 51, 46, 2);
  },
  door(ctx) {
    ctx.fillStyle = '#3a2615';
    ctx.fillRect(0, 0, N, N);
    planks(ctx, ['#5e3d22', '#7a5231', '#8f623c'].map(rgb), 5, 211, false, true, 4, 4, 56, 60);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(4, 20, 56, 3);
    ctx.fillRect(4, 44, 56, 3);
    const k = ctx.createRadialGradient(47, 33, 0.5, 48, 34, 3);
    k.addColorStop(0, '#fff3b0');
    k.addColorStop(1, '#a87a12');
    ctx.fillStyle = k;
    ctx.beginPath();
    ctx.arc(48, 34, 2.6, 0, Math.PI * 2);
    ctx.fill();
  },
  cavein(ctx) {
    rockFace(ctx, ['#5c4632', '#76603f', '#917856', '#a98f6a'].map(rgb), 151);
    const g = ctx.createRadialGradient(32, 44, 4, 32, 40, 26);
    g.addColorStop(0, '#050302');
    g.addColorStop(0.7, '#140d08');
    g.addColorStop(1, 'rgba(20,13,8,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(32, 46, 22, 30, 0, Math.PI, 0);
    ctx.lineTo(54, N);
    ctx.lineTo(10, N);
    ctx.fill();
  },
  carpet(ctx) {
    field(ctx, (u, v, x, y) => {
      const weave = ((x + y) & 1 ? 0.94 : 1.04) * (0.94 + vnoise(u * 64, v * 64, 64, 3) * 0.1);
      const d = Math.abs(((u * 2) % 1) - 0.5) + Math.abs(((v * 2) % 1) - 0.5);
      const motif = Math.abs(d - 0.32) < 0.03 ? rgb('#d4a24c') : rgb('#8f2525');
      return mul(lerp(motif, rgb('#a33030'), fbm(u, v, 2, 221, 2) * 0.3), weave);
    });
  },
  mat(ctx) {
    field(ctx, (u, v, x, y) => mul(ramp(['#7a5530', '#9c7442', '#b8915a'].map(rgb), vnoise(u * 64, v * 16, 64, 231, 16) * 0.6 + ((y >> 2) & 1) * 0.3), (x & 1 ? 0.92 : 1.05)));
  },
  stairs(ctx) {
    field(ctx, (u, v) => {
      const s = (v * 4) % 1;
      const base = ramp(['#8d8b92', '#b1afb7'].map(rgb), fbm(u, v, 3, 241, 3));
      return mul(base, s < 0.62 ? 1.05 : s < 0.7 ? 0.55 : 0.78);
    });
  },
  counter(ctx) {
    planks(ctx, ['#7a4a26', '#94603a', '#a8744a'].map(rgb), 3, 251);
  },
  table(ctx) {
    planks(ctx, ['#8a5a30', '#a8743f', '#bd8850'].map(rgb), 3, 261);
  },
  shelf(ctx) {
    planks(ctx, ['#5e3d22', '#7a5231'].map(rgb), 4, 271);
    const r = rng(272);
    for (let row = 0; row < 4; row++) {
      let x = 2;
      while (x < N - 4) {
        const w = 3 + r() * 4;
        const h = 9 + r() * 4;
        ctx.fillStyle = css(rgb(['#7f1d1d', '#1e3a8a', '#14532d', '#78350f', '#4c1d95', '#a16207'][(r() * 6) | 0]));
        ctx.fillRect(x, row * 16 + 14 - h, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(x + 0.6, row * 16 + 15 - h, 0.8, h - 2);
        x += w + 0.6;
      }
    }
  },
  bed(ctx) {
    field(ctx, (u, v, x, y) => {
      if (v < 0.3) return mul(rgb('#f3f1ea'), 0.95 + fbm(u, v, 3, 281, 3) * 0.1);
      const check = ((x >> 3) + (y >> 3)) & 1;
      return mul(check ? rgb('#3b6fb6') : rgb('#5a8ad0'), (x + y) & 1 ? 0.95 : 1.03);
    });
  },
  machine(ctx) {
    field(ctx, (u, v) => mul(ramp(['#7b8794', '#a6b1bd', '#cbd5df'].map(rgb), u * 0.4 + fbm(u, v, 2, 291, 3, 6) * 0.6), 0.95 + vnoise(u * 64, v * 2, 64, 3, 2) * 0.1));
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(14, 10, 36, 22);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(16, 12, 32, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(16, 12, 32, 5);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#ef4444', '#facc15', '#3b82f6'][i];
      ctx.beginPath();
      ctx.arc(22 + i * 10, 44, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  altar(ctx) {
    P.stone(ctx);
  },
};
// telhados: telhas de barro em fileiras (4 por ladrilho), com sombra da fileira de cima e musgo
for (const [k, col] of Object.entries({ R: '#a8432f', B: '#38619c', O: '#bf6a2c', G: '#66708a' })) {
  const paint = (edge) => (ctx) => {
    const base = rgb(col);
    field(ctx, (u, v, x, y) => {
      const row = Math.floor(v * 4);
      const fv = (v * 4) % 1;
      const off = row % 2 ? 0.125 : 0;
      const cu = (u + off) * 4;
      const ci = Math.floor(cu) % 4;
      const fu = cu % 1;
      const tile = 0.86 + h2(ci, row, k.charCodeAt(0)) * 0.24;
      // telha curva: mais clara no meio, escura nas juntas e embaixo da fileira de cima
      const curve = 0.78 + Math.sin(fu * Math.PI) * 0.3;
      const shade = fv < 0.18 ? 0.55 + fv * 2.2 : 1 - (fv - 0.18) * 0.12;
      const moss = Math.max(0, fbm(u, v, 3, 301, 3) - 0.66) * 2.5;
      let c = mul(base, tile * curve * shade * (0.92 + vnoise(u * 64, v * 64, 64, 4) * 0.14));
      c = lerp(c, rgb('#5f6b3a'), moss);
      if (edge && v > 0.78) c = mul(c, v > 0.88 ? 0.45 : 0.8);
      return c;
    });
  };
  P[`roof${k}`] = paint(false);
  P[`roof${k}e`] = paint(true);
}

function rockFace(ctx, cols, s) {
  field(ctx, (u, v) => {
    // camadas de rocha (estratos) tortas pelo ruído, com rachaduras
    const strata = Math.sin((v * 5 + fbm(u, v, 2, s, 3) * 1.4) * Math.PI * 2) * 0.5 + 0.5;
    const t = fbm(u, v, 4, s + 1, 4) * 0.6 + strata * 0.35;
    const vo = voronoi(u, v, 4, s + 2);
    return mul(ramp(cols, t), vo.f2 - vo.f1 < 0.04 ? 0.6 : 0.9 + strata * 0.15);
  });
}
function plaster(ctx) {
  field(ctx, (u, v) => {
    const t = fbm(u, v, 3, 311, 4);
    let c = mul(ramp(['#d9cdb2', '#e8dec6', '#f2ead6'].map(rgb), t), 0.95 + vnoise(u * 64, v * 64, 64, 6) * 0.08);
    if (v > 0.86) c = mul(ramp(['#7d7468', '#958b7d'].map(rgb), fbm(u, v, 4, 312, 3)), v < 0.88 ? 0.7 : 1); // rodapé de pedra
    return c;
  });
}
/** Tábuas: `rows` fileiras, emendas em pontos diferentes, veio da madeira esticado. */
function planks(ctx, cols, rows, s, cross = false, vertical = false, x0 = 0, y0 = 0, w = N, h = N) {
  const img = ctx.getImageData(0, 0, N, N);
  const d = img.data;
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const u0 = (x + 0.5) / N;
      const v0 = (y + 0.5) / N;
      const [a, b] = vertical ? [v0, u0] : [u0, v0];
      const row = Math.floor(b * rows);
      const fb = (b * rows) % 1;
      const joint = h2(row, 0, s) * 0.9 + 0.05;
      const plank = a < joint ? 0 : 1;
      const tone = 0.86 + h2(row, plank, s + 1) * 0.26;
      const grain = fbm(a + row * 0.37, b, 2, s + 2, 3, rows * 6);
      const ring = Math.sin((grain * 9 + a * 2) * Math.PI) * 0.5 + 0.5;
      let c = mul(ramp(cols, grain * 0.6 + ring * 0.25), tone);
      if (fb < 0.07 || fb > 0.95 || Math.abs(a - joint) < 0.012) c = mul(c, 0.45);
      else if (fb < 0.14) c = mul(c, 0.85);
      if (cross && fb > 0.45 && fb < 0.55 && Math.abs(((a * 2) % 1) - 0.5) < 0.04) c = rgb('#3a3a3a'); // pregos
      const k = (y * N + x) * 4;
      d[k] = c[0];
      d[k + 1] = c[1];
      d[k + 2] = c[2];
      d[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// ------------------------------------------------------------------------------------------- folha

let hd = null;

/** Folha em alta resolução com a mesma grade da folha de pixel art. pixelAtlas: a folha original. */
export function buildHDAtlas(pixelAtlas) {
  if (hd) return hd;
  const entries = atlasEntries();
  const cols = pixelAtlas.width / TS;
  const rows = pixelAtlas.height / TS;
  // linhas extras no fim: bordas de transição (terra/areia com a grama invadindo pelos lados)
  const BLENDS = [['path', 'grass'], ['sand', 'grass'], ['snow', 'grass'], ['path', 'snow'], ['path', 'ash']];
  const extraRows = Math.ceil((BLENDS.length * 16) / cols);
  const cv = document.createElement('canvas');
  cv.width = cols * CELL;
  cv.height = (rows + extraRows) * CELL;
  const out = cv.getContext('2d');
  const tile = document.createElement('canvas');
  tile.width = tile.height = N;
  const ctx = tile.getContext('2d', { willReadFrequently: true });
  for (const e of entries) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, N, N);
    const fn = P[e.name];
    if (fn) fn(ctx, rng(1000 + e.v * 7919 + e.name.length * 31 + e.f), e.f, e.v);
    else {
      // sem versão realista (ladrilhos que viram modelo 3D): amplia o pixel art suavemente
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(pixelAtlas, e.sx, e.sy, TS, TS, 0, 0, N, N);
    }
    const cx = (e.sx / TS) * CELL;
    const cy = (e.sy / TS) * CELL;
    out.save();
    out.beginPath();
    out.rect(cx, cy, CELL, CELL);
    out.clip();
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) out.drawImage(tile, cx + G + ox, cy + G + oy);
    out.restore();
  }
  // grama invadindo a terra: máscara serrilhada pelo ruído, igual dos dois lados de cada borda
  const overData = {};
  for (const [, over] of BLENDS) {
    if (overData[over]) continue;
    const t = document.createElement('canvas');
    t.width = t.height = N;
    const tc = t.getContext('2d');
    if (over === 'grass') grassBase(tc);
    else P[over](tc, rng(4242), 0, 0);
    overData[over] = tc.getImageData(0, 0, N, N).data;
  }
  const blendIndex = {};
  let slot = 0;
  for (const [name, over] of BLENDS) {
    const gData = overData[over];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    P[name](ctx, rng(1000 + name.length * 31), 0, 0);
    const base = ctx.getImageData(0, 0, N, N);
    for (let mask = 0; mask < 16; mask++) {
      const img = new ImageData(new Uint8ClampedArray(base.data), N, N);
      const d = img.data;
      if (mask) {
        for (let y = 0; y < N; y++) {
          for (let x = 0; x < N; x++) {
            const u = (x + 0.5) / N;
            const v = (y + 0.5) / N;
            let a = 0;
            // distância até cada lado com grama, mexida pelo ruído ao longo da borda
            const edge = (dist, along, sd) => Math.max(0, Math.min(1, 1 - (dist * N - 3 - (fbm(along, 0.5, 4, sd, 3) - 0.5) * 14) / 8));
            if (mask & 1) a = Math.max(a, edge(v, u, 501));
            if (mask & 2) a = Math.max(a, edge(1 - u, v, 502));
            if (mask & 4) a = Math.max(a, edge(1 - v, u, 501));
            if (mask & 8) a = Math.max(a, edge(u, v, 502));
            if (!a) continue;
            const k = (y * N + x) * 4;
            // sombra leve na beira da grama (ela fica um pouco acima da terra)
            const sh = a > 0.05 && a < 0.5 ? 0.82 : 1;
            for (let c = 0; c < 3; c++) d[k + c] = (d[k + c] * (1 - a) + gData[k + c] * a) * (a < 0.5 ? sh : 1);
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      const i = rows * cols + slot++;
      const cx = (i % cols) * CELL;
      const cy = Math.floor(i / cols) * CELL;
      out.save();
      out.beginPath();
      out.rect(cx, cy, CELL, CELL);
      out.clip();
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) out.drawImage(tile, cx + G + ox, cy + G + oy);
      out.restore();
      blendIndex[`${name}:${over}:${mask}`] = [(cx / CELL) * TS, (cy / CELL) * TS];
    }
  }
  hd = {
    canvas: cv,
    /** Célula com grama invadindo pelos lados da máscara (1 = norte, 2 = leste, 4 = sul, 8 = oeste). */
    blend(name, over, mask) {
      return blendIndex[`${name}:${over}:${mask}`] || null;
    },
    /** uv dos 4 cantos [u0,v0, u1,v0, u1,v1, u0,v1] para a célula da folha original em src=[sx,sy]. */
    uv(src) {
      const x = (src[0] / TS) * CELL + G;
      const y = (src[1] / TS) * CELL + G;
      const u0 = x / cv.width;
      const u1 = (x + N) / cv.width;
      const v0 = 1 - y / cv.height;
      const v1 = 1 - (y + N) / cv.height;
      return [u0, v0, u1, v0, u1, v1, u0, v1];
    },
  };
  return hd;
}
