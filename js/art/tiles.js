// Ladrilhos do mapa em pixel art (16×16), pintados por código numa folha de sprites ao abrir o jogo.
export const TS = 16;

// Legenda dos mapas: caractere → { tile, walk, enc (encontros), ... }
export const LEGEND = {
  '.': { tile: 'grass', walk: true },
  ',': { tile: 'tall', walk: true, enc: 'grass' },
  ':': { tile: 'path', walk: true },
  s: { tile: 'sand', walk: true },
  ';': { tile: 'dune', walk: true, enc: 'grass' },
  f: { tile: 'flowers', walk: true },
  T: { tile: 'tree', walk: false },
  P: { tile: 'pine', walk: false },
  k: { tile: 'cactus', walk: false },
  b: { tile: 'bush', walk: false },
  '~': { tile: 'water', walk: false, water: true },
  '=': { tile: 'bridge', walk: true },
  F: { tile: 'fence', walk: false },
  o: { tile: 'boulder', walk: false },
  H: { tile: 'caverock', walk: false },
  V: { tile: 'lavarock', walk: false },
  '#': { tile: 'cliff', walk: false },
  v: { tile: 'ledge', walk: false, ledge: true },
  '*': { tile: 'snow', walk: true },
  '%': { tile: 'snowtall', walk: true, enc: 'grass' },
  i: { tile: 'ice', walk: true },
  w: { tile: 'swamp', walk: true, enc: 'grass' },
  m: { tile: 'mud', walk: true },
  l: { tile: 'lava', walk: false },
  a: { tile: 'ash', walk: true },
  x: { tile: 'ashtall', walk: true, enc: 'grass' },
  c: { tile: 'cave', walk: true, enc: 'cave' },
  C: { tile: 'cavewall', walk: false },
  I: { tile: 'sign', walk: false, sign: true },
  R: { tile: 'roofR', walk: false, roof: true },
  B: { tile: 'roofB', walk: false, roof: true },
  O: { tile: 'roofO', walk: false, roof: true },
  G: { tile: 'roofG', walk: false, roof: true },
  W: { tile: 'wall', walk: false },
  N: { tile: 'window', walk: false },
  D: { tile: 'door', walk: true, door: true },
  E: { tile: 'cavein', walk: true, door: true },
  _: { tile: 'wood', walk: true },
  '-': { tile: 'stone', walk: true },
  X: { tile: 'iwall', walk: false },
  K: { tile: 'counter', walk: false, counter: true },
  Q: { tile: 'shelf', walk: false },
  L: { tile: 'table', walk: false },
  Z: { tile: 'bed', walk: false },
  p: { tile: 'pot', walk: false },
  M: { tile: 'machine', walk: false },
  h: { tile: 'altar', walk: false },
  '@': { tile: 'carpet', walk: true },
  e: { tile: 'mat', walk: true, door: true },
  '^': { tile: 'stairs', walk: true, door: true },
  t: { tile: 'torch', walk: false },
  u: { tile: 'statue', walk: false },
  g: { tile: 'grave', walk: false },
};

const C = {
  g1: '#7ccf6b', g2: '#6bbf5c', g3: '#4f9e48', gl: '#a6e38f',
  t1: '#3f8f3a', t2: '#5fb34f', t3: '#2d6e2b',
  p1: '#e6cf98', p2: '#cfb27a', p3: '#f3e2b5',
  s1: '#f4e3a6', s2: '#e3c982', s3: '#fff3c9',
  w1: '#4aa3e8', w2: '#8fd0ff', w3: '#2f7fc4',
  tr1: '#2f8a3a', tr2: '#43a84a', tr3: '#1f5f2a', trk: '#7a4b2a',
  cl1: '#a7865f', cl2: '#7a5f43', cl3: '#c9a979', cl4: '#5a4532',
  sn1: '#f4f8ff', sn2: '#d6e2f2', sn3: '#b8c8e0',
  sw1: '#5f8a5a', sw2: '#4a7468', sw3: '#76a36a',
  mu1: '#8a7550', mu2: '#6e5c3e',
  la1: '#ff6a1a', la2: '#ffc23a', la3: '#c0380f',
  as1: '#6f6461', as2: '#857a77', as3: '#564c4a',
  cv1: '#7a6852', cv2: '#5f4f3e', cv3: '#8e7b62', cw1: '#3f342b', cw2: '#57493b', cw3: '#2a221c',
  rr1: '#d9534f', rr2: '#a83a37', rb1: '#4a7fd6', rb2: '#335fa8', ro1: '#f08a3c', ro2: '#c0652a', rg1: '#8590a8', rg2: '#5f6880',
  wa1: '#f4ead2', wa2: '#d8c9a8', wa3: '#b9a782',
  wd1: '#d9a86a', wd2: '#bf8f55', wd3: '#e9c08a',
  st1: '#c9c9d3', st2: '#a9a9b8', st3: '#dedee6',
  iw1: '#efe3c8', iw2: '#c9b590', iw3: '#a58f66',
  out: '#2a2238',
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Pintores: cada um desenha um ladrilho em (0,0)-(16,16) do contexto já transladado.
function fill(c, col) {
  c.fillStyle = col;
  c.fillRect(0, 0, 16, 16);
}
function px(c, x, y, col, w = 1, h = 1) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function speckle(c, r, cols, count) {
  for (let i = 0; i < count; i++) px(c, Math.floor(r() * 16), Math.floor(r() * 16), cols[i % cols.length]);
}
function grass(c, r) {
  fill(c, C.g1);
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(r() * 14) + 1;
    const y = Math.floor(r() * 14) + 1;
    px(c, x, y, C.g3);
    px(c, x + 1, y - 1, C.g3);
    px(c, x + 2, y, C.g2);
  }
  speckle(c, r, [C.gl], 3);
}
function tall(c, r, f, base = [C.t1, C.t2, C.t3], under = grass) {
  under(c, r);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const ox = col * 8 + (row ? 0 : 0);
      const oy = row * 8;
      // tufo em "V"
      px(c, ox + 1, oy + 2, base[2], 1, 5);
      px(c, ox + 2, oy + 1, base[0], 1, 6);
      px(c, ox + 3, oy + 3, base[0], 1, 4);
      px(c, ox + 4, oy + 0 + (f ? 1 : 0), base[1], 1, 7);
      px(c, ox + 5, oy + 2, base[0], 1, 5);
      px(c, ox + 6, oy + 1, base[1], 1, 6);
      px(c, ox + 7, oy + 3, base[2], 1, 4);
      px(c, ox + 1, oy + 7, base[2], 7, 1);
    }
  }
}
function path(c, r) {
  fill(c, C.p1);
  speckle(c, r, [C.p2, C.p3, C.p2], 14);
}
function sand(c, r) {
  fill(c, C.s1);
  speckle(c, r, [C.s2, C.s3], 12);
}
function dune(c, r) {
  sand(c, r);
  for (const [x, y] of [
    [2, 4],
    [9, 10],
    [10, 2],
    [1, 12],
  ]) {
    px(c, x, y, C.s2, 5, 1);
    px(c, x + 1, y - 1, C.s3, 3, 1);
  }
  px(c, 4, 7, '#c9a24f', 1, 3);
  px(c, 3, 8, '#c9a24f');
  px(c, 5, 8, '#c9a24f');
  px(c, 12, 12, '#c9a24f', 1, 3);
  px(c, 11, 13, '#c9a24f');
}
function flowers(c, r) {
  grass(c, r);
  const cols = ['#ffffff', '#ffd23f', '#ff7aa8', '#ffffff'];
  for (let i = 0; i < 4; i++) {
    const x = 2 + (i % 2) * 7 + Math.floor(r() * 3);
    const y = 2 + Math.floor(i / 2) * 7 + Math.floor(r() * 3);
    const col = cols[Math.floor(r() * cols.length)];
    px(c, x, y - 1, col);
    px(c, x - 1, y, col);
    px(c, x + 1, y, col);
    px(c, x, y + 1, col);
    px(c, x, y, '#f59e0b');
  }
}
function tree(c, r) {
  grass(c, r);
  px(c, 6, 11, C.trk, 4, 4);
  px(c, 6, 14, C.cl4, 4, 1);
  px(c, 2, 2, C.tr1, 12, 9);
  px(c, 3, 1, C.tr1, 10, 11);
  px(c, 1, 3, C.tr1, 14, 7);
  px(c, 4, 2, C.tr2, 5, 3);
  px(c, 3, 4, C.tr2, 3, 2);
  px(c, 9, 4, C.tr2, 3, 2);
  px(c, 2, 9, C.tr3, 12, 2);
  px(c, 4, 11, C.tr3, 8, 1);
  px(c, 5, 3, '#6fcf6a', 2, 1);
  // contorno
  px(c, 3, 0, C.out, 10, 1);
  px(c, 1, 2, C.out, 1, 8);
  px(c, 14, 2, C.out, 1, 8);
  px(c, 2, 1, C.out);
  px(c, 13, 1, C.out);
  px(c, 2, 10, C.out);
  px(c, 13, 10, C.out);
  px(c, 3, 11, C.out);
  px(c, 12, 11, C.out);
}
function pine(c, r) {
  snow(c, r);
  px(c, 7, 12, C.trk, 2, 3);
  for (let i = 0; i < 4; i++) {
    const w = 4 + i * 3;
    px(c, 8 - w / 2, 1 + i * 3, i % 2 ? '#1f6f4a' : '#2a8a5a', w, 3);
  }
  px(c, 6, 1, '#ffffff', 4, 1);
  px(c, 4, 4, '#ffffff', 3, 1);
  px(c, 9, 7, '#ffffff', 3, 1);
  px(c, 2, 10, '#ffffff', 4, 1);
  px(c, 1, 12, C.out, 14, 1);
}
function cactus(c, r) {
  sand(c, r);
  px(c, 6, 2, '#3f9a4a', 4, 13);
  px(c, 7, 2, '#5fbf5f', 1, 12);
  px(c, 2, 6, '#3f9a4a', 3, 2);
  px(c, 2, 3, '#3f9a4a', 2, 4);
  px(c, 11, 8, '#3f9a4a', 3, 2);
  px(c, 12, 4, '#3f9a4a', 2, 5);
  px(c, 5, 14, C.out, 6, 1);
  px(c, 8, 1, '#ff7aa8', 1, 1);
}
function bush(c, r) {
  grass(c, r);
  px(c, 2, 4, C.tr1, 12, 10);
  px(c, 1, 6, C.tr1, 14, 6);
  px(c, 3, 5, C.tr2, 4, 2);
  px(c, 9, 6, C.tr2, 3, 2);
  px(c, 2, 12, C.tr3, 12, 2);
  px(c, 2, 3, C.out, 12, 1);
  px(c, 0, 6, C.out, 1, 6);
  px(c, 15, 6, C.out, 1, 6);
  px(c, 2, 14, C.out, 12, 1);
}
function water(c, r, f) {
  fill(c, C.w1);
  const off = f ? 4 : 0;
  for (let y = 2; y < 16; y += 5) {
    const x = (y * 3 + off) % 12;
    px(c, x, y, C.w2, 4, 1);
    px(c, (x + 8) % 14, y + 2, C.w3, 3, 1);
  }
}
function bridge(c) {
  fill(c, '#a8743f');
  for (let x = 0; x < 16; x += 4) px(c, x, 0, '#7a4f28', 1, 16);
  px(c, 0, 0, '#5f3b1c', 16, 2);
  px(c, 0, 14, '#5f3b1c', 16, 2);
  px(c, 0, 2, '#c99159', 16, 1);
}
function fence(c, r) {
  grass(c, r);
  px(c, 0, 5, '#c08a4a', 16, 2);
  px(c, 0, 10, '#c08a4a', 16, 2);
  px(c, 2, 3, '#a06a32', 3, 11);
  px(c, 11, 3, '#a06a32', 3, 11);
  px(c, 0, 7, '#7a4f28', 16, 1);
  px(c, 0, 12, '#7a4f28', 16, 1);
  px(c, 2, 2, '#d9a86a', 3, 1);
  px(c, 11, 2, '#d9a86a', 3, 1);
}
function boulder(c, r, f, under = grass) {
  under(c, r);
  px(c, 2, 4, '#9a948c', 12, 10);
  px(c, 3, 3, '#9a948c', 10, 12);
  px(c, 4, 4, '#bdb7ae', 5, 3);
  px(c, 3, 11, '#6f6a63', 10, 3);
  px(c, 3, 2, C.out, 10, 1);
  px(c, 1, 4, C.out, 1, 10);
  px(c, 14, 4, C.out, 1, 10);
  px(c, 3, 15, C.out, 10, 1);
  px(c, 2, 3, C.out);
  px(c, 13, 3, C.out);
  px(c, 2, 14, C.out);
  px(c, 13, 14, C.out);
}
function cliffTop(c, r) {
  fill(c, C.cl3);
  speckle(c, r, [C.cl1, '#d8bd8f'], 12);
}
function cliffFace(c, r) {
  fill(c, C.cl1);
  for (let x = 1; x < 16; x += 4) px(c, x + Math.floor(r() * 2), 0, C.cl2, 1, 16);
  px(c, 0, 0, C.cl3, 16, 2);
  px(c, 0, 14, C.cl4, 16, 2);
  speckle(c, r, [C.cl2], 6);
}
function ledge(c, r) {
  grass(c, r);
  px(c, 0, 10, C.cl1, 16, 3);
  px(c, 0, 13, C.cl2, 16, 2);
  px(c, 0, 9, C.g3, 16, 1);
}
function snow(c, r) {
  fill(c, C.sn1);
  speckle(c, r, [C.sn2, C.sn3, C.sn2], 10);
}
function snowtall(c, r, f) {
  tall(c, r, f, ['#a8c8e0', '#d6e8f6', '#7fa6c4'], snow);
}
function ice(c, r) {
  fill(c, '#cfeaff');
  px(c, 2, 3, '#ffffff', 5, 1);
  px(c, 3, 4, '#ffffff', 2, 1);
  px(c, 9, 10, '#ffffff', 4, 1);
  speckle(c, r, ['#b0d8f5'], 6);
}
function swamp(c, r, f) {
  fill(c, C.sw2);
  for (let y = 1; y < 16; y += 4) px(c, (y * 5 + (f ? 3 : 0)) % 12, y, '#6a9a8a', 4, 1);
  px(c, 2, 9, C.sw3, 1, 5);
  px(c, 3, 8, C.sw3, 1, 6);
  px(c, 11, 3, C.sw3, 1, 5);
  px(c, 12, 2, C.sw3, 1, 6);
  px(c, 7, 12, '#3f6a4a', 5, 2);
}
function mud(c, r) {
  fill(c, C.mu1);
  speckle(c, r, [C.mu2, '#9a8560'], 14);
}
function lava(c, r, f) {
  fill(c, C.la1);
  for (let y = 1; y < 16; y += 5) px(c, (y * 7 + (f ? 5 : 0)) % 12, y, C.la2, 4, 2);
  px(c, (f ? 9 : 3), 9, C.la3, 3, 1);
}
function ash(c, r) {
  fill(c, C.as1);
  speckle(c, r, [C.as2, C.as3], 14);
}
function ashtall(c, r, f) {
  tall(c, r, f, ['#8a5a4a', '#a8735f', '#5f3a30'], ash);
}
function cave(c, r) {
  fill(c, C.cv1);
  speckle(c, r, [C.cv2, C.cv3], 16);
}
function caveTop(c, r) {
  fill(c, C.cw1);
  speckle(c, r, [C.cw3, C.cw2], 10);
}
function caveFace(c, r) {
  fill(c, C.cw2);
  for (let x = 2; x < 16; x += 5) px(c, x + Math.floor(r() * 2), 1, C.cw1, 1, 14);
  px(c, 0, 0, C.cw1, 16, 2);
  px(c, 0, 14, C.cw3, 16, 2);
}
function sign(c, r, f, base = grass) {
  base(c, r, 0);
  px(c, 7, 9, '#7a4f28', 2, 6);
  px(c, 2, 3, '#c08a4a', 12, 7);
  px(c, 3, 4, '#d9a86a', 10, 1);
  px(c, 4, 6, '#7a4f28', 8, 1);
  px(c, 4, 8, '#7a4f28', 6, 1);
  px(c, 2, 2, C.out, 12, 1);
  px(c, 1, 3, C.out, 1, 7);
  px(c, 14, 3, C.out, 1, 7);
  px(c, 2, 10, C.out, 12, 1);
}
function roof(c1, c2) {
  return (c, r, f, edge) => {
    fill(c, c1);
    for (let y = 1; y < 16; y += 4) {
      px(c, 0, y + 2, c2, 16, 1);
      for (let x = (y % 8 === 1 ? 0 : 4); x < 16; x += 8) px(c, x, y - 1, c2, 1, 3);
    }
    if (edge) {
      px(c, 0, 12, c2, 16, 2);
      px(c, 0, 14, C.out, 16, 2);
    }
  };
}
function wall(c) {
  fill(c, C.wa1);
  for (let x = 0; x < 16; x += 4) px(c, x, 0, C.wa2, 1, 16);
  px(c, 0, 15, C.wa3, 16, 1);
}
function windowT(c) {
  wall(c);
  px(c, 3, 3, C.out, 10, 9);
  px(c, 4, 4, '#8fd0ff', 8, 7);
  px(c, 5, 5, '#d6f0ff', 3, 2);
  px(c, 7, 4, C.out, 1, 7);
  px(c, 4, 7, C.out, 8, 1);
}
function door(c) {
  wall(c);
  px(c, 3, 2, C.out, 10, 14);
  px(c, 4, 3, '#8a5a32', 8, 13);
  px(c, 4, 3, '#a8743f', 8, 2);
  px(c, 10, 9, '#ffd23f', 1, 2);
}
function cavein(c, r) {
  cliffFace(c, r);
  px(c, 3, 3, '#1a1410', 10, 13);
  px(c, 4, 2, '#1a1410', 8, 1);
  px(c, 2, 5, '#1a1410', 1, 11);
  px(c, 13, 5, '#1a1410', 1, 11);
}
function wood(c) {
  fill(c, C.wd1);
  for (let y = 0; y < 16; y += 4) px(c, 0, y + 3, C.wd2, 16, 1);
  px(c, 5, 0, C.wd2, 1, 3);
  px(c, 12, 4, C.wd2, 1, 3);
  px(c, 3, 8, C.wd2, 1, 3);
  px(c, 10, 12, C.wd2, 1, 3);
}
function stone(c) {
  fill(c, C.st1);
  px(c, 0, 7, C.st2, 16, 1);
  px(c, 0, 15, C.st2, 16, 1);
  px(c, 7, 0, C.st2, 1, 7);
  px(c, 15, 8, C.st2, 1, 7);
  px(c, 1, 1, C.st3, 4, 1);
  px(c, 9, 9, C.st3, 4, 1);
}
function iwall(c) {
  fill(c, C.iw1);
  px(c, 0, 0, C.iw3, 16, 3);
  px(c, 0, 12, C.iw2, 16, 4);
  px(c, 0, 12, C.iw3, 16, 1);
  for (let x = 2; x < 16; x += 6) px(c, x, 4, C.iw2, 2, 7);
}
function counter(c) {
  wood(c);
  px(c, 0, 2, '#8a5a32', 16, 13);
  px(c, 0, 2, '#c08a4a', 16, 4);
  px(c, 0, 6, '#5f3b1c', 16, 1);
  px(c, 0, 14, C.out, 16, 1);
}
function shelf(c) {
  fill(c, '#7a4f28');
  for (let y = 1; y < 16; y += 5) {
    px(c, 1, y, '#5f3b1c', 14, 4);
    const cols = ['#d9534f', '#4a7fd6', '#ffd23f', '#5fb34f', '#a855f7'];
    for (let x = 2; x < 14; x += 2) px(c, x, y, cols[(x + y) % 5], 1, 4);
  }
}
function table(c) {
  wood(c);
  px(c, 1, 3, '#a8743f', 14, 8);
  px(c, 1, 3, '#c99159', 14, 2);
  px(c, 2, 11, '#5f3b1c', 2, 4);
  px(c, 12, 11, '#5f3b1c', 2, 4);
  px(c, 1, 10, '#7a4f28', 14, 1);
}
function bed(c) {
  wood(c);
  px(c, 1, 0, '#7a4f28', 14, 16);
  px(c, 2, 1, '#ffffff', 12, 4);
  px(c, 2, 5, '#4a7fd6', 12, 10);
  px(c, 2, 5, '#6a9ff0', 12, 2);
}
function pot(c) {
  wood(c);
  px(c, 4, 9, '#c0652a', 8, 6);
  px(c, 3, 8, '#d9822f', 10, 2);
  px(c, 3, 2, '#3fa548', 10, 6);
  px(c, 5, 0, '#5fbf5f', 6, 4);
  px(c, 6, 3, '#2d7a35', 4, 2);
}
function machine(c) {
  stone(c);
  px(c, 2, 1, '#475569', 12, 14);
  px(c, 3, 2, '#64748b', 10, 6);
  px(c, 4, 3, '#67e8f9', 8, 4);
  px(c, 5, 3, '#cffafe', 3, 2);
  px(c, 4, 10, '#22c55e', 2, 2);
  px(c, 7, 10, '#facc15', 2, 2);
  px(c, 10, 10, '#ef4444', 2, 2);
}
function altar(c) {
  stone(c);
  px(c, 1, 4, '#e2e8f0', 14, 11);
  px(c, 1, 4, '#ffffff', 14, 2);
  for (let i = 0; i < 3; i++) {
    px(c, 3 + i * 4, 6, '#a5f3fc', 3, 3);
    px(c, 3 + i * 4, 6, '#ffffff', 1, 1);
  }
  px(c, 1, 14, C.out, 14, 1);
}
function carpet(c) {
  fill(c, '#c0394b');
  px(c, 1, 1, '#d9586a', 14, 14);
  px(c, 2, 2, '#c0394b', 12, 12);
  px(c, 7, 7, '#ffd23f', 2, 2);
}
function mat(c) {
  wood(c);
  px(c, 2, 4, '#7f1d1d', 12, 9);
  px(c, 3, 5, '#b91c1c', 10, 7);
}
function stairs(c) {
  stone(c);
  for (let y = 0; y < 16; y += 4) {
    px(c, 1, y, '#8a8a99', 14, 3);
    px(c, 1, y + 3, '#5f5f6e', 14, 1);
  }
}
function torch(c, r, f) {
  cave(c, r);
  px(c, 7, 7, '#7a4f28', 2, 8);
  px(c, 6, 3 + (f ? 1 : 0), '#ff8a1a', 4, 4);
  px(c, 7, 2 + (f ? 1 : 0), '#ffd23f', 2, 3);
}
function statue(c) {
  stone(c);
  px(c, 3, 11, '#8a8a99', 10, 4);
  px(c, 5, 3, '#b8b8c8', 6, 8);
  px(c, 4, 1, '#b8b8c8', 8, 4);
  px(c, 5, 2, '#dcdce6', 3, 2);
}
function grave(c, r, f, base = grass) {
  base(c, r, 0);
  px(c, 4, 3, '#9a9aa8', 8, 11);
  px(c, 5, 2, '#9a9aa8', 6, 1);
  px(c, 7, 5, '#5f5f6e', 2, 6);
  px(c, 5, 7, '#5f5f6e', 6, 2);
  if (base === grass) px(c, 3, 14, '#3f8f3a', 10, 1);
}
// placas e túmulos também em outros chãos (areia, neve, cinza, lama, caverna, pedra, trilha)
const OVER_BASES = { sand, snow, ash, mud, cave, stone, path };

// tile → [pintor, variantes]
const PAINTERS = {
  ...Object.fromEntries(
    Object.entries(OVER_BASES).flatMap(([b, fn]) => [
      [`sign_${b}`, [(c, r, f) => sign(c, r, f, fn), 1]],
      [`grave_${b}`, [(c, r, f) => grave(c, r, f, fn), 1]],
    ]),
  ),
  grass: [grass, 4],
  tall: [tall, 1, 2],
  path: [path, 3],
  sand: [sand, 3],
  dune: [dune, 1],
  flowers: [flowers, 3],
  tree: [tree, 1],
  pine: [pine, 1],
  cactus: [cactus, 1],
  bush: [bush, 1],
  water: [water, 1, 2],
  bridge: [bridge, 1],
  fence: [fence, 1],
  boulder: [boulder, 1],
  caverock: [(c, r, f) => boulder(c, r, f, cave), 1],
  lavarock: [(c, r, f) => boulder(c, r, f, ash), 1],
  cliff: [cliffTop, 2],
  cliffFace: [cliffFace, 2],
  ledge: [ledge, 1],
  snow: [snow, 3],
  snowtall: [snowtall, 1, 2],
  ice: [ice, 1],
  swamp: [swamp, 1, 2],
  mud: [mud, 2],
  lava: [lava, 1, 2],
  ash: [ash, 2],
  ashtall: [ashtall, 1, 2],
  cave: [cave, 3],
  cavewall: [caveTop, 2],
  caveFace: [caveFace, 2],
  sign: [sign, 1],
  roofR: [roof(C.rr1, C.rr2), 1],
  roofRe: [(c, r, f) => roof(C.rr1, C.rr2)(c, r, f, true), 1],
  roofB: [roof(C.rb1, C.rb2), 1],
  roofBe: [(c, r, f) => roof(C.rb1, C.rb2)(c, r, f, true), 1],
  roofO: [roof(C.ro1, C.ro2), 1],
  roofOe: [(c, r, f) => roof(C.ro1, C.ro2)(c, r, f, true), 1],
  roofG: [roof(C.rg1, C.rg2), 1],
  roofGe: [(c, r, f) => roof(C.rg1, C.rg2)(c, r, f, true), 1],
  wall: [wall, 1],
  window: [windowT, 1],
  door: [door, 1],
  cavein: [cavein, 1],
  wood: [wood, 1],
  stone: [stone, 1],
  iwall: [iwall, 1],
  counter: [counter, 1],
  shelf: [shelf, 1],
  table: [table, 1],
  bed: [bed, 1],
  pot: [pot, 1],
  machine: [machine, 1],
  altar: [altar, 1],
  carpet: [carpet, 1],
  mat: [mat, 1],
  stairs: [stairs, 1],
  torch: [torch, 1, 2],
  statue: [statue, 1],
  grave: [grave, 1],
};

let atlas = null;
const ENTRIES = [];
/** Lista das células da folha (nome, variante, quadro, posição) — o 3D usa para pintar a versão em alta resolução. */
export function atlasEntries() {
  return ENTRIES;
}
const index = {}; // `${tile}:${variant}:${frame}` → [sx, sy]

/** Monta a folha de ladrilhos (uma vez). */
export function buildAtlas(doc = document) {
  if (atlas) return atlas;
  const entries = [];
  for (const [name, [fn, variants, frames = 1]] of Object.entries(PAINTERS)) {
    for (let v = 0; v < variants; v++) for (let f = 0; f < frames; f++) entries.push([name, v, f, fn]);
  }
  const cols = 16;
  const rows = Math.ceil(entries.length / cols);
  atlas = doc.createElement('canvas');
  atlas.width = cols * TS;
  atlas.height = rows * TS;
  const ctx = atlas.getContext('2d');
  entries.forEach(([name, v, f, fn], i) => {
    const sx = (i % cols) * TS;
    const sy = Math.floor(i / cols) * TS;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.beginPath();
    ctx.rect(0, 0, TS, TS);
    ctx.clip();
    fn(ctx, rng(1000 + v * 7919 + name.length * 31), f);
    ctx.restore();
    index[`${name}:${v}:${f}`] = [sx, sy];
    ENTRIES.push({ name, v, f, sx, sy });
  });
  return atlas;
}

function cellHash(x, y) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Qual pedaço da folha desenhar para o caractere `ch` em (x,y), considerando os vizinhos. */
export function tileSource(map, x, y, frame) {
  const ch = map.rows[y][x];
  const def = LEGEND[ch] || LEGEND['.'];
  let name = def.tile;
  const below = y + 1 < map.h ? map.rows[y + 1][x] : ch;
  if (ch === '#' && below !== '#') name = 'cliffFace';
  else if (ch === 'C' && below !== 'C') name = 'caveFace';
  else if (def.roof && !(LEGEND[below] && LEGEND[below].roof)) name += 'e';
  else if (name === 'sign' || name === 'grave') {
    // pinta por cima do chão que estiver em volta
    const count = {};
    for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
      const n = map.rows[y + dy] && map.rows[y + dy][x + dx];
      const t = n && LEGEND[n] && LEGEND[n].walk ? LEGEND[n].tile : null;
      if (t) count[t] = (count[t] || 0) + 1;
    }
    const base = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    if (base && PAINTERS[`${name}_${base[0]}`]) name = `${name}_${base[0]}`;
  }
  const p = PAINTERS[name];
  const variants = p ? p[1] : 1;
  const frames = p ? p[2] || 1 : 1;
  const v = variants > 1 ? cellHash(x, y) % variants : 0;
  const f = frames > 1 ? frame % frames : 0;
  return index[`${name}:${v}:${f}`] || index['grass:0:0'];
}

export function isWaterChar(ch) {
  return ch === '~';
}
