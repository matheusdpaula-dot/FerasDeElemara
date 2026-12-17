// Cenários realistas das batalhas (modo 3D): céu com nuvens, paisagem ao fundo com perspectiva aérea
// (o que está longe fica mais claro e azulado) e chão em perspectiva. Pintados por código uma vez por tipo
// de lugar e guardados como imagem.

const W = 480;
const H = Math.round(W * 1.7); // alto o bastante para telas compridas (o horizonte fica a 19,5% da largura, como no resto da batalha)
const HOR = Math.round(W * 0.195); // linha do horizonte (19,5% da largura)

function h2(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vn(x, y, s) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = h2(xi, yi, s);
  const b = h2(xi + 1, yi, s);
  const c = h2(xi, yi + 1, s);
  const d = h2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, oct = 4) {
  let t = 0;
  let a = 0.5;
  let n = 0;
  for (let o = 0; o < oct; o++) {
    t += vn(x, y, s + o * 31) * a;
    n += a;
    x *= 2.03;
    y *= 2.03;
    a *= 0.5;
  }
  return t / n;
}
const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function ramp(cols, t) {
  t = Math.max(0, Math.min(0.9999, t)) * (cols.length - 1);
  const i = Math.floor(t);
  return lerp(cols[i], cols[i + 1], t - i);
}

// paleta de cada lugar: céu (topo, horizonte), camadas ao fundo (silhuetas) e chão (cores do perto)
const SCENES = {
  grass: { sky: ['#4f9ee0', '#cfe8f7'], clouds: 0.5, far: [['hills', '#7fa77a', 0.5], ['trees', '#3f6e3a', 0.75]], ground: ['#3f7a2c', '#5b9a3e', '#7fb352'], tex: 'grass' },
  forest: { sky: ['#6fa8c8', '#d6ecdf'], clouds: 0.3, far: [['trees', '#557f5c', 0.35], ['trees', '#2f5530', 0.7]], ground: ['#2f5e22', '#456f2c', '#5f8a3a'], tex: 'grass' },
  beach: { sky: ['#3f9ae0', '#d9f1fb'], clouds: 0.35, far: [['sea', '#2f86b8', 0]], ground: ['#d9bd84', '#e6cf9c', '#f1e0b6'], tex: 'sand' },
  cave: { sky: ['#140f0b', '#2a2018'], clouds: 0, far: [['rocks', '#3b2f25', 0.2], ['rocks', '#2a2119', 0.6]], ground: ['#3e3328', '#54463a', '#6b5a48'], tex: 'rock', dark: true },
  mountain: { sky: ['#5f9ad6', '#dbe9f5'], clouds: 0.45, far: [['peaks', '#8a9bb0', 0.3], ['peaks', '#6f6656', 0.7]], ground: ['#7d6a52', '#958067', '#ab977c'], tex: 'rock' },
  snow: { sky: ['#8fb2d6', '#eef4fb'], clouds: 0.6, far: [['peaks', '#c9d6e6', 0.3], ['pines', '#3f5a52', 0.7]], ground: ['#c3d1e2', '#e1e9f4', '#f7fafe'], tex: 'snow' },
  desert: { sky: ['#e8955a', '#fce2b8'], clouds: 0.15, far: [['dunes', '#d9a464', 0.35], ['dunes', '#c98d4c', 0.7]], ground: ['#c9995c', '#dcb277', '#ebc993'], tex: 'sand' },
  ruins: { sky: ['#2c2118', '#6a4e32'], clouds: 0, far: [['columns', '#5c4a36', 0.4]], ground: ['#7a6040', '#94784f', '#a68a60'], tex: 'rock', dark: true },
  swamp: { sky: ['#6f8a86', '#c3d2c4'], clouds: 0.55, far: [['trees', '#5b6f60', 0.35], ['trees', '#34463a', 0.7]], ground: ['#2f3f2c', '#3f553a', '#56704a'], tex: 'grass', fog: '#b8c6b8' },
  volcano: { sky: ['#2a1210', '#a8442a'], clouds: 0.4, far: [['peaks', '#3a2420', 0.3], ['rocks', '#241513', 0.7]], ground: ['#2e2420', '#463833', '#5e4e48'], tex: 'rock', glow: '#ff6a1a' },
  inside: { sky: ['#c9b48e', '#e4d4b4'], clouds: 0, far: [['wall', '#d8c7a4', 0]], ground: ['#8a5a30', '#a8743f', '#c08a52'], tex: 'wood' },
  temple: { sky: ['#2a2440', '#6e6290'], clouds: 0, far: [['columns', '#8d86a8', 0.4]], ground: ['#7d7a90', '#9895ab', '#b4b1c4'], tex: 'tiles' },
};

function silhouette(g, kind, color, depth, seed) {
  const base = HOR + 2;
  const c = rgb(color);
  const top = (x) => {
    switch (kind) {
      case 'hills':
        return base - 10 - fbm(x / 90, 0, seed, 3) * 26;
      case 'peaks':
        return base - 18 - Math.pow(fbm(x / 70, 0, seed, 5), 1.6) * 70;
      case 'dunes':
        return base - 6 - (Math.sin(x / 60 + seed) * 0.5 + 0.5) * 14 - fbm(x / 40, 0, seed, 3) * 8;
      case 'rocks':
        return base - 8 - fbm(x / 30, 0, seed, 4) * 40;
      default:
        return base;
    }
  };
  if (kind === 'trees' || kind === 'pines') {
    // copas recortadas (cada árvore um tufo), mais perto = maior e mais escura
    const sz = 6 + depth * 10;
    g.fillStyle = `rgb(${c.join(',')})`;
    g.fillRect(0, base - sz * 0.7, W, H - base + sz);
    for (let x = -sz; x < W + sz; x += sz * (0.55 + h2(x | 0, 1, seed) * 0.4)) {
      const hgt = sz * (1.3 + h2(x | 0, 2, seed) * 1.4);
      const k = 0.85 + h2(x | 0, 3, seed) * 0.3;
      g.fillStyle = `rgb(${(c[0] * k) | 0},${(c[1] * k) | 0},${(c[2] * k) | 0})`;
      g.beginPath();
      if (kind === 'pines') {
        g.moveTo(x - sz * 0.5, base);
        g.lineTo(x, base - hgt * 1.3);
        g.lineTo(x + sz * 0.5, base);
      } else g.ellipse(x, base - hgt * 0.55, sz * 0.62, hgt * 0.6, 0, 0, Math.PI * 2);
      g.fill();
    }
    return;
  }
  if (kind === 'sea') {
    const gr = g.createLinearGradient(0, HOR - 4, 0, HOR + 30);
    gr.addColorStop(0, '#8ec9e8');
    gr.addColorStop(0.25, color);
    gr.addColorStop(1, '#1f6f9c');
    g.fillStyle = gr;
    g.fillRect(0, HOR - 4, W, 40);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 70; i++) {
      const y = HOR - 2 + Math.pow(h2(i, 5, seed), 1.5) * 34;
      g.fillRect(h2(i, 6, seed) * W, y, 3 + (y - HOR) * 0.3, 0.8);
    }
    return;
  }
  if (kind === 'wall') {
    const gr = g.createLinearGradient(0, 0, 0, HOR + 20);
    gr.addColorStop(0, '#b39a72');
    gr.addColorStop(1, color);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, HOR + 20);
    for (let x = 30; x < W; x += 120) {
      g.fillStyle = '#4a3220';
      g.fillRect(x, 14, 56, 44);
      const gw = g.createLinearGradient(x, 14, x + 56, 58);
      gw.addColorStop(0, '#cfe9fb');
      gw.addColorStop(1, '#5f93b8');
      g.fillStyle = gw;
      g.fillRect(x + 4, 18, 48, 36);
      g.fillStyle = '#4a3220';
      g.fillRect(x + 27, 18, 2, 36);
    }
    g.fillStyle = '#6b4a2b';
    g.fillRect(0, HOR + 12, W, 8);
    return;
  }
  if (kind === 'columns') {
    for (let x = 20; x < W; x += 70 + h2(x, 1, seed) * 30) {
      const hgt = 60 + h2(x, 2, seed) * 40;
      const gr = g.createLinearGradient(x, 0, x + 26, 0);
      gr.addColorStop(0, color);
      gr.addColorStop(0.4, lerp(rgb(color), [255, 255, 255], 0.25).map((v) => v | 0).reduce((s, v) => s + v.toString(16).padStart(2, '0'), '#'));
      gr.addColorStop(1, lerp(rgb(color), [0, 0, 0], 0.4).map((v) => v | 0).reduce((s, v) => s + v.toString(16).padStart(2, '0'), '#'));
      g.fillStyle = gr;
      g.fillRect(x, HOR + 6 - hgt, 26, hgt);
      g.fillRect(x - 5, HOR + 6 - hgt - 6, 36, 7);
      g.fillRect(x - 4, HOR, 34, 7);
    }
    return;
  }
  g.fillStyle = `rgb(${c.join(',')})`;
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 3) g.lineTo(x, top(x));
  g.lineTo(W, H);
  g.fill();
  // luz de cima nas encostas
  if (kind === 'peaks' || kind === 'rocks' || kind === 'hills') {
    const gr = g.createLinearGradient(0, base - 90, 0, base);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 3) g.lineTo(x, top(x));
    g.lineTo(W, H);
    g.fill();
    if (kind === 'peaks' && depth < 0.5) {
      // neve nos picos distantes
      g.fillStyle = 'rgba(250,252,255,0.85)';
      g.beginPath();
      for (let x = 0; x <= W; x += 3) {
        const t = top(x);
        if (t < base - 50) {
          g.moveTo(x, t);
          g.lineTo(x + 3, top(x + 3));
          g.lineTo(x + 3, t + (base - 50 - t) * 0.5);
          g.lineTo(x, t + (base - 50 - t) * 0.5);
        }
      }
      g.fill();
    }
  }
}

const cache = new Map();

/** URL da imagem de fundo realista para o tipo de lugar da batalha. */
export function battleBackdrop(bg) {
  if (cache.has(bg)) return cache.get(bg);
  const S = SCENES[bg] || SCENES.grass;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  // céu
  const sky = g.createLinearGradient(0, 0, 0, HOR + 10);
  sky.addColorStop(0, S.sky[0]);
  sky.addColorStop(1, S.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, HOR + 12);
  if (S.clouds) {
    const img = g.getImageData(0, 0, W, HOR + 12);
    const d = img.data;
    for (let y = 0; y < HOR + 12; y++) {
      for (let x = 0; x < W; x++) {
        const n = fbm(x / 70, y / 22, 7, 5);
        const c = Math.max(0, Math.min(1, (n - (1 - S.clouds * 0.55)) * 3.2)) * (1 - (y / (HOR + 12)) * 0.4);
        if (c <= 0) continue;
        const k = (y * W + x) * 4;
        const shade = 0.86 + fbm(x / 30, y / 12, 9, 3) * 0.2;
        const cl = S.dark ? [90, 70, 60] : S.glow ? [120, 70, 60] : [255 * shade, 255 * shade, 255 * Math.min(1, shade + 0.03)];
        d[k] = d[k] * (1 - c) + cl[0] * c;
        d[k + 1] = d[k + 1] * (1 - c) + cl[1] * c;
        d[k + 2] = d[k + 2] * (1 - c) + cl[2] * c;
      }
    }
    g.putImageData(img, 0, 0);
  }
  // paisagem ao fundo (de longe para perto)
  S.far.forEach(([kind, color, depth], i) => silhouette(g, kind, color, depth, 11 + i * 7));
  // névoa no horizonte (perspectiva aérea)
  const haze = g.createLinearGradient(0, HOR - 30, 0, HOR + 14);
  haze.addColorStop(0, 'rgba(0,0,0,0)');
  haze.addColorStop(0.75, S.fog || S.sky[1]);
  haze.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = S.dark ? 0.25 : 0.55;
  g.fillStyle = haze;
  g.fillRect(0, HOR - 30, W, 44);
  g.globalAlpha = 1;
  // chão em perspectiva: o padrão encolhe perto do horizonte
  const top = HOR + (bg === 'beach' ? 32 : bg === 'inside' ? 20 : 4);
  const img = g.getImageData(0, top, W, H - top);
  const d = img.data;
  const cols = S.ground.map(rgb);
  for (let y = 0; y < H - top; y++) {
    const dist = 26 / (y + 6); // distância aproximada
    const fade = Math.min(1, (y + 4) / 50); // perto do horizonte puxa para a névoa
    for (let x = 0; x < W; x++) {
      const wx = (x - W / 2) * dist * 0.06;
      const wz = dist * 21;
      let t = fbm(wx * 0.6, wz * 0.6, 21, 5) * 0.75 + vn(wx * 7, wz * 7, 23) * 0.28 * fade + (vn(wx * 30, wz * 30, 24) - 0.5) * 0.12 * fade;
      if (S.tex === 'sand') t += Math.sin(wz * 3 + fbm(wx, wz, 25, 2) * 4) * 0.08;
      if (S.tex === 'wood') t = 0.35 + Math.sin(wx * 0.4) * 0.05 + vn(wx * 0.5, wz * 8, 27) * 0.4 - ((wx * 1.2 + 100) % 1 < 0.04 ? 0.3 : 0);
      if (S.tex === 'tiles') t = 0.45 + vn(wx, wz, 29) * 0.3 - (((wx * 0.8 + 100) % 1 < 0.04 || (wz * 0.8) % 1 < 0.04) ? 0.35 : 0);
      if (S.tex === 'grass') t += (vn(wx * 18, wz * 30, 31) - 0.5) * 0.35 * fade; // folhinhas
      let c = ramp(cols, t);
      c = lerp(S.dark ? [20, 15, 12] : rgb(S.fog || S.sky[1]), c, 0.55 + fade * 0.45);
      const shade = 0.82 + (y / (H - top)) * 0.25; // um pouco mais claro perto
      const k = (y * W + x) * 4;
      d[k] = c[0] * shade;
      d[k + 1] = c[1] * shade;
      d[k + 2] = c[2] * shade;
      d[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, top);
  if (S.glow) {
    // brilho de lava no horizonte e rachaduras no chão
    const gl = g.createLinearGradient(0, HOR - 40, 0, HOR + 30);
    gl.addColorStop(0, 'rgba(255,106,26,0)');
    gl.addColorStop(0.6, 'rgba(255,106,26,0.35)');
    gl.addColorStop(1, 'rgba(255,106,26,0)');
    g.fillStyle = gl;
    g.fillRect(0, HOR - 40, W, 70);
    g.strokeStyle = 'rgba(255,140,40,0.7)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) {
      let x = h2(i, 1, 3) * W;
      let y = top + 20 + h2(i, 2, 3) * (H - top - 30);
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (h2(i, k, 4) - 0.5) * 40;
        y += (h2(i, k, 5) - 0.3) * 10;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  // escurece as bordas (vinheta leve) para dar profundidade
  const vg = g.createRadialGradient(W / 2, H * 0.55, H * 0.3, W / 2, H * 0.55, W * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  const url = cv.toDataURL('image/jpeg', 0.88);
  cache.set(bg, url);
  return url;
}
