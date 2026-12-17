// Efeitos de golpe em partículas (canvas 2D por cima da batalha).
// Cada elemento tem três fases: a SAÍDA (energia juntando no atacante), o PERCURSO (bola de fogo,
// jato d'água, raio, pedra…) e o IMPACTO no alvo (explosão, respingo, choque, estilhaços…).
// Energia (fogo, raio, luz) soma luz; matéria (água, pedra, gelo) cai com gravidade.

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const MAX_PARTS = 700;

function rgba(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// sprites pré-desenhados (desenhar gradientes a cada partícula pesa no celular)
const sprites = new Map();
function sprite(kind, color) {
  const key = kind + color;
  let c = sprites.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (kind === 'glow') {
    gr.addColorStop(0, rgba(color, 1));
    gr.addColorStop(0.25, rgba(color, 0.75));
    gr.addColorStop(0.6, rgba(color, 0.18));
    gr.addColorStop(1, rgba(color, 0));
  } else {
    // fumaça/névoa: borda macia, miolo pouco mais denso
    gr.addColorStop(0, rgba(color, 0.55));
    gr.addColorStop(0.5, rgba(color, 0.32));
    gr.addColorStop(1, rgba(color, 0));
  }
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  sprites.set(key, c);
  return c;
}

/** Raio irregular entre dois pontos (deslocamento do ponto médio). */
function jag(x1, y1, x2, y2, rough, depth = 5) {
  let pts = [[x1, y1], [x2, y2]];
  let r = rough;
  for (let d = 0; d < depth; d++) {
    const next = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const off = rnd(-r, r);
      next.push([(ax + bx) / 2 + (-dy / len) * off, (ay + by) / 2 + (dx / len) * off], [bx, by]);
    }
    pts = next;
    r *= 0.55;
  }
  return pts;
}

export class BattleFX {
  constructor(host) {
    this.host = host;
    this.cv = document.createElement('canvas');
    this.cv.className = 'bt-cv';
    host.prepend(this.cv);
    this.ctx = this.cv.getContext('2d');
    this.parts = [];
    this.ems = [];
    this.running = false;
    this.resize();
  }

  resize() {
    const r = this.host.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = r.width || 1;
    this.H = r.height || 1;
    this.u = this.W / 100;
    this.dpr = dpr;
    this.cv.width = Math.round(this.W * dpr);
    this.cv.height = Math.round(this.H * dpr);
  }

  /** Partícula. Velocidades e acelerações em unidades de tela (1u = 1% da largura) por segundo. */
  add(p) {
    if (this.parts.length >= MAX_PARTS) return;
    const u = this.u;
    p.vx = (p.vx || 0) * u;
    p.vy = (p.vy || 0) * u;
    p.ax = (p.ax || 0) * u;
    p.ay = (p.ay || 0) * u;
    p.size = (p.size || 1) * u;
    p.grow = (p.grow || 0) * u;
    p.age = -(p.delay || 0);
    p.life = p.life || 0.5;
    p.alpha = p.alpha ?? 1;
    p.drag = p.drag || 0;
    p.rot = p.rot ?? rnd(0, TAU);
    p.vr = p.vr || 0;
    if (p.shape === 'rock') p.pts = Array.from({ length: 7 }, (_, i) => [(i / 7) * TAU, rnd(0.7, 1.15)]);
    this.parts.push(p);
    this.kick();
  }

  /** Executa fn(t, dt) a cada quadro durante `dur` segundos. */
  emit(dur, fn) {
    return new Promise((res) => {
      const e = { fn, age: 0, dur, res, done: false };
      this.ems.push(e);
      // garante que a batalha não trava se o navegador pausar a animação
      setTimeout(() => this.finish(e), dur * 1000 + 250);
      this.kick();
    });
  }

  finish(e) {
    if (e.done) return;
    e.done = true;
    e.res();
  }

  kick() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  clear() {
    this.parts.length = 0;
    for (const e of this.ems) this.finish(e);
    this.ems.length = 0;
  }

  loop(now) {
    if (!this.cv.isConnected) {
      this.running = false;
      this.clear();
      return;
    }
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    for (const e of this.ems) {
      if (e.done) continue;
      e.age += dt;
      e.fn(Math.min(1, e.age / e.dur), dt);
      if (e.age >= e.dur) this.finish(e);
    }
    this.ems = this.ems.filter((e) => !e.done);
    const P = this.parts;
    for (const p of P) {
      p.age += dt;
      if (p.age < 0) continue;
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx = (p.vx + p.ax * dt) * k;
      p.vy = (p.vy + p.ay * dt) * k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.size = Math.max(0.1, p.size + p.grow * dt);
      if (p.floor != null && p.y > p.floor) {
        // quica e escorrega no chão
        p.y = p.floor;
        p.vy *= -0.35;
        p.vx *= 0.6;
        p.vr *= 0.5;
      }
    }
    this.parts = P.filter((p) => p.age < p.life);
    this.draw();
    if (this.parts.length || this.ems.length) requestAnimationFrame((t) => this.loop(t));
    else {
      this.running = false;
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    }
  }

  draw() {
    const g = this.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const p of this.parts) {
      if (p.age < 0) continue;
      const t = p.age / p.life;
      let a = p.alpha * Math.pow(1 - t, p.fade ?? 1);
      if (p.fadeIn) a *= Math.min(1, t / p.fadeIn);
      if (a <= 0.003) continue;
      const col = p.colors ? p.colors[Math.min(p.colors.length - 1, (t * p.colors.length) | 0)] : p.color;
      g.globalAlpha = Math.min(1, a);
      g.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
      const s = p.size;
      switch (p.shape) {
        case 'glow':
        case 'smoke': {
          g.drawImage(sprite(p.shape, col), p.x - s, p.y - s, s * 2, s * 2);
          break;
        }
        case 'spark': {
          // traço na direção do movimento (brasa, faísca, gota rápida)
          const len = p.len ?? 0.035;
          g.strokeStyle = col;
          g.lineWidth = s;
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(p.x - p.vx * len, p.y - p.vy * len);
          g.stroke();
          break;
        }
        case 'drop': {
          const sp = Math.hypot(p.vx, p.vy);
          const ang = Math.atan2(p.vy, p.vx);
          const st = 1 + Math.min(1.6, sp / (this.u * 60));
          g.save();
          g.translate(p.x, p.y);
          g.rotate(ang);
          g.fillStyle = col;
          g.beginPath();
          g.ellipse(0, 0, s * st, s, 0, 0, TAU);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,0.75)';
          g.beginPath();
          g.ellipse(s * 0.3 * st, -s * 0.35, s * 0.35 * st, s * 0.28, 0, 0, TAU);
          g.fill();
          g.restore();
          break;
        }
        case 'bubble': {
          g.strokeStyle = col;
          g.lineWidth = Math.max(0.6, s * 0.18);
          g.beginPath();
          g.arc(p.x, p.y, s, 0, TAU);
          g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.8)';
          g.beginPath();
          g.arc(p.x - s * 0.35, p.y - s * 0.35, s * 0.22, 0, TAU);
          g.fill();
          break;
        }
        case 'shard': {
          // cristal de gelo / lasca de metal: losango comprido com reflexo
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          const L = s * (p.stretch || 2.6);
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(L, 0);
          g.lineTo(0, s * 0.55);
          g.lineTo(-L * 0.45, 0);
          g.lineTo(0, -s * 0.55);
          g.closePath();
          g.fill();
          g.fillStyle = 'rgba(255,255,255,0.85)';
          g.beginPath();
          g.moveTo(L, 0);
          g.lineTo(0, -s * 0.55);
          g.lineTo(-L * 0.1, -s * 0.05);
          g.closePath();
          g.fill();
          g.restore();
          break;
        }
        case 'rock': {
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.beginPath();
          p.pts.forEach(([an, r], i) => (i ? g.lineTo : g.moveTo).call(g, Math.cos(an) * s * r, Math.sin(an) * s * r));
          g.closePath();
          g.fillStyle = col;
          g.fill();
          // sombra embaixo e luz em cima: volume
          g.clip();
          g.fillStyle = 'rgba(0,0,0,0.32)';
          g.fillRect(-s * 1.2, s * 0.15, s * 2.4, s * 1.2);
          g.fillStyle = 'rgba(255,255,255,0.22)';
          g.fillRect(-s * 1.2, -s * 1.2, s * 2.4, s * 0.6);
          g.restore();
          break;
        }
        case 'leaf': {
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.scale(1, Math.abs(Math.cos(p.age * 9 + p.rot)) * 0.8 + 0.2); // vira no ar
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(-s * 1.4, 0);
          g.quadraticCurveTo(0, -s, s * 1.4, 0);
          g.quadraticCurveTo(0, s, -s * 1.4, 0);
          g.fill();
          g.strokeStyle = 'rgba(20,60,20,0.55)';
          g.lineWidth = Math.max(0.5, s * 0.12);
          g.beginPath();
          g.moveTo(-s * 1.4, 0);
          g.lineTo(s * 1.2, 0);
          g.stroke();
          g.restore();
          break;
        }
        case 'ring': {
          g.strokeStyle = col;
          g.lineWidth = Math.max(0.5, (p.width || 1.2) * this.u * (1 - t));
          g.beginPath();
          g.ellipse(p.x, p.y, s, s * (p.flat || 1), 0, 0, TAU);
          g.stroke();
          break;
        }
        case 'crescent': {
          // lâmina de vento / corte
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.strokeStyle = col;
          g.lineWidth = Math.max(0.6, s * 0.22);
          g.beginPath();
          g.arc(0, 0, s, -1.1, 1.1);
          g.stroke();
          g.lineWidth = Math.max(0.4, s * 0.08);
          g.strokeStyle = '#ffffff';
          g.beginPath();
          g.arc(0, 0, s, -0.8, 0.8);
          g.stroke();
          g.restore();
          break;
        }
        case 'bolt': {
          // relâmpago: halo largo colorido e núcleo branco, redesenhado irregular a cada quadro
          const pts = jag(p.x, p.y, p.x2, p.y2, p.rough ?? Math.hypot(p.x2 - p.x, p.y2 - p.y) * 0.22, p.depth || 5);
          const path = () => {
            g.beginPath();
            pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          };
          g.globalCompositeOperation = 'lighter';
          g.strokeStyle = rgba(col, 0.35);
          g.lineWidth = s * 3.2;
          path();
          g.stroke();
          g.strokeStyle = col;
          g.lineWidth = s * 1.3;
          path();
          g.stroke();
          g.strokeStyle = '#ffffff';
          g.lineWidth = s * 0.5;
          path();
          g.stroke();
          break;
        }
        case 'beam': {
          g.globalCompositeOperation = 'lighter';
          const w = s * (1 - t * 0.6);
          for (const [c, k] of [[rgba(col, 0.25), 3], [col, 1.4], ['#ffffff', 0.55]]) {
            g.strokeStyle = c;
            g.lineWidth = w * k;
            g.beginPath();
            g.moveTo(p.x, p.y);
            g.lineTo(p.x2, p.y2);
            g.stroke();
          }
          break;
        }
        case 'star': {
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          g.fillStyle = col;
          g.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 ? s * 0.22 : s;
            const an = (i / 8) * TAU;
            g.lineTo(Math.cos(an) * r, Math.sin(an) * r);
          }
          g.fill();
          g.restore();
          break;
        }
        case 'blade': {
          // estrela de metal girando (shuriken), com brilho metálico
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.rot);
          const gr = g.createLinearGradient(-s, -s, s, s);
          gr.addColorStop(0, '#f8fafc');
          gr.addColorStop(0.5, col);
          gr.addColorStop(1, '#334155');
          g.fillStyle = gr;
          g.beginPath();
          for (let i = 0; i < 8; i++) {
            const r = i % 2 ? s * 0.38 : s;
            const an = (i / 8) * TAU;
            g.lineTo(Math.cos(an) * r, Math.sin(an) * r);
          }
          g.fill();
          g.fillStyle = '#1e293b';
          g.beginPath();
          g.arc(0, 0, s * 0.16, 0, TAU);
          g.fill();
          g.restore();
          break;
        }
        default: {
          g.fillStyle = col;
          g.beginPath();
          g.arc(p.x, p.y, s, 0, TAU);
          g.fill();
        }
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
}

// ------------------------------------------------------------------------------------------- utilidades

/** Ponto num arco de a até b (lift negativo = arco para cima). */
export function arc(a, b, t, lift) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + lift * 4 * t * (1 - t) };
}
const dirOf = (a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l, ang: Math.atan2(dy, dx) };
};
/** Posições em unidades de tela convertidas para pixels a partir de um centro. */
const around = (fx, c, r) => {
  const an = rnd(0, TAU);
  const d = rnd(0, r) * fx.u;
  return { x: c.x + Math.cos(an) * d, y: c.y + Math.sin(an) * d * 0.8, an };
};

/** Energia juntando no atacante (genérico, cor do elemento). */
function gather(fx, c, colors, n = 16, add = true, shape = 'glow') {
  for (let i = 0; i < n; i++) {
    const an = rnd(0, TAU);
    const r = rnd(9, 15);
    const life = rnd(0.28, 0.4);
    fx.add({ shape, add, x: c.x + Math.cos(an) * r * fx.u, y: c.y + Math.sin(an) * r * fx.u * 0.8, vx: (-Math.cos(an) * r) / life, vy: (-Math.sin(an) * r * 0.8) / life, size: rnd(0.8, 1.6), color: pick(colors), life, fadeIn: 0.3, fade: 0.6 });
  }
  fx.add({ shape: 'glow', add, x: c.x, y: c.y, size: 4, grow: 22, color: colors[0], life: 0.38, fadeIn: 0.6, alpha: 0.8 });
}

// ------------------------------------------------------------------------------------------- elementos
// cada um: cast(fx, a, b) · travel(fx, a, b, dur) → Promise · impact(fx, b, k, a)
// k: força (1 = golpe; 0,5 = golpe de status). b.floor: altura do chão sob o alvo.

const FIRE = ['#fff7c2', '#fde047', '#fb923c', '#f97316', '#dc2626', '#7f1d1d'];

const EL = {
  fogo: {
    cast(fx, a) {
      // chamas subindo dos pés e brasas
      fx.emit(0.36, () => {
        for (let i = 0; i < 2; i++) {
          const x = a.x + rnd(-a.w * 0.45, a.w * 0.45);
          fx.add({ shape: 'glow', add: true, x, y: a.y + a.h * 0.35, vx: rnd(-3, 3), vy: rnd(-34, -22), size: rnd(1.6, 3), grow: -3, colors: FIRE.slice(1), life: rnd(0.35, 0.55) });
        }
        if (Math.random() < 0.5) fx.add({ shape: 'spark', add: true, x: a.x + rnd(-a.w * 0.4, a.w * 0.4), y: a.y + a.h * 0.2, vx: rnd(-8, 8), vy: rnd(-50, -30), size: 0.35, color: '#fde047', life: 0.5, len: 0.02 });
      });
      gather(fx, a, ['#fde047', '#fb923c'], 10);
    },
    travel(fx, a, b, dur) {
      const lift = -Math.abs(b.x - a.x) * 0.1;
      const d = dirOf(a, b);
      return fx.emit(dur, (t) => {
        const h = arc(a, b, t, lift);
        const s = 1 + t * 0.6;
        fx.add({ shape: 'glow', add: true, x: h.x, y: h.y, size: 3.6 * s, color: '#fff7c2', life: 0.07 });
        for (let i = 0; i < 4; i++)
          fx.add({ shape: 'glow', add: true, x: h.x + rnd(-1, 1) * fx.u, y: h.y + rnd(-1, 1) * fx.u, vx: -d.x * rnd(10, 30) + rnd(-6, 6), vy: -d.y * rnd(10, 30) + rnd(-10, 2), size: rnd(1.8, 3.2) * s, grow: -2, colors: FIRE.slice(1, 5), life: rnd(0.2, 0.38) });
        if (Math.random() < 0.45) fx.add({ shape: 'smoke', x: h.x, y: h.y, vx: rnd(-4, 4), vy: rnd(-12, -6), size: 1.6, grow: 6, color: '#57534e', life: 0.7, alpha: 0.5 });
        if (Math.random() < 0.6) fx.add({ shape: 'spark', add: true, x: h.x, y: h.y, vx: rnd(-20, 20), vy: rnd(-20, 10), ay: 40, size: 0.3, color: '#fde047', life: 0.4 });
      });
    },
    impact(fx, b, k) {
      fx.add({ shape: 'glow', add: true, x: b.x, y: b.y, size: 6, grow: 70 * k, color: '#fff7c2', life: 0.22 });
      fx.add({ shape: 'ring', x: b.x, y: b.y + b.h * 0.3, size: 2, grow: 60 * k, color: '#fb923c', life: 0.35, width: 1.4, flat: 0.4, add: true });
      for (let i = 0; i < 34 * k; i++) {
        const an = rnd(0, TAU);
        const sp = rnd(15, 45);
        fx.add({ shape: 'glow', add: true, x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.7 - 10, ay: -30, drag: 3, size: rnd(2, 4), grow: -1.5, colors: FIRE.slice(0, 5), life: rnd(0.45, 0.8) });
      }
      for (let i = 0; i < 14 * k; i++) fx.add({ shape: 'spark', add: true, x: b.x, y: b.y, vx: rnd(-50, 50), vy: rnd(-60, -10), ay: 90, size: 0.35, color: pick(['#fde047', '#fb923c']), life: rnd(0.5, 0.9), floor: b.floor });
      for (let i = 0; i < 10 * k; i++) fx.add({ shape: 'smoke', x: b.x + rnd(-3, 3) * fx.u, y: b.y, vx: rnd(-6, 6), vy: rnd(-16, -8), drag: 0.6, size: rnd(2, 3.2), grow: 7, color: pick(['#44403c', '#57534e', '#292524']), life: rnd(1, 1.5), alpha: 0.55, delay: rnd(0.08, 0.25), fadeIn: 0.2 });
      // o alvo continua queimando um pouco
      fx.emit(0.8 * k, () => {
        if (Math.random() < 0.7)
          fx.add({ shape: 'glow', add: true, x: b.x + rnd(-b.w * 0.4, b.w * 0.4), y: b.y + rnd(-b.h * 0.1, b.h * 0.35), vy: rnd(-26, -14), size: rnd(1.3, 2.4), grow: -2, colors: FIRE.slice(1, 5), life: rnd(0.3, 0.5) });
      });
    },
  },

  agua: {
    cast(fx, a) {
      for (let i = 0; i < 12; i++) {
        const p = around(fx, a, 10);
        fx.add({ shape: 'bubble', x: p.x, y: p.y + a.h * 0.2, vx: rnd(-3, 3), vy: rnd(-18, -8), size: rnd(0.6, 1.3), color: pick(['#bae6fd', '#e0f2fe']), life: rnd(0.4, 0.6), delay: rnd(0, 0.15) });
      }
      gather(fx, a, ['#7dd3fc', '#38bdf8', '#e0f2fe'], 14, false, 'drop');
    },
    travel(fx, a, b, dur) {
      // jato contínuo: as gotas saem da boca e seguem o jato com leve queda
      const d = dirOf(a, b);
      const dist = Math.hypot(b.x - a.x, b.y - a.y) / fx.u;
      const speed = dist / (dur * 0.75);
      return fx.emit(dur, (t) => {
        if (t > 0.8) return;
        for (let i = 0; i < 5; i++) {
          const sp = speed * rnd(0.9, 1.1);
          fx.add({ shape: 'drop', x: a.x + rnd(-1, 1) * fx.u, y: a.y + rnd(-1, 1) * fx.u, vx: d.x * sp + rnd(-3, 3), vy: d.y * sp + rnd(-4, 2), ay: 14, size: rnd(0.55, 1.1), color: pick(['#38bdf8', '#7dd3fc', '#0ea5e9', '#e0f2fe']), life: dur * 0.75, alpha: 0.9, fade: 0.2 });
        }
        fx.add({ shape: 'glow', add: true, x: a.x, y: a.y, size: 3, color: '#bae6fd', life: 0.08, alpha: 0.6 });
      });
    },
    impact(fx, b, k) {
      // respingo: gotas voam para cima e caem no chão, névoa e onda
      for (let i = 0; i < 40 * k; i++) {
        const an = rnd(-Math.PI * 0.95, -Math.PI * 0.05);
        const sp = rnd(18, 55);
        fx.add({ shape: 'drop', x: b.x + rnd(-2, 2) * fx.u, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, ay: 140, size: rnd(0.5, 1.2), color: pick(['#38bdf8', '#7dd3fc', '#0ea5e9', '#e0f2fe']), life: rnd(0.6, 0.95), floor: b.floor, fade: 0.5 });
      }
      for (let i = 0; i < 8 * k; i++) fx.add({ shape: 'smoke', x: b.x + rnd(-4, 4) * fx.u, y: b.y + rnd(-2, 3) * fx.u, vx: rnd(-6, 6), vy: rnd(-6, 0), size: rnd(2.5, 4), grow: 8, color: '#e0f2fe', life: rnd(0.6, 0.9), alpha: 0.5 });
      for (let i = 0; i < 10 * k; i++) {
        const p = around(fx, b, 7);
        fx.add({ shape: 'bubble', x: p.x, y: p.y, vy: rnd(-14, -6), size: rnd(0.5, 1.4), color: '#e0f2fe', life: rnd(0.5, 0.9), delay: rnd(0, 0.2) });
      }
      fx.add({ shape: 'ring', x: b.x, y: b.floor ?? b.y + b.h * 0.4, size: 2, grow: 40, color: '#e0f2fe', life: 0.5, width: 0.8, flat: 0.3 });
      fx.add({ shape: 'ring', x: b.x, y: b.floor ?? b.y + b.h * 0.4, size: 1, grow: 28, color: '#7dd3fc', life: 0.6, width: 0.6, flat: 0.3, delay: 0.12 });
    },
  },

  eletrico: {
    cast(fx, a) {
      // faíscas estalando em volta do corpo
      fx.emit(0.36, () => {
        if (Math.random() < 0.55) {
          const p = around(fx, a, 9);
          const q = around(fx, a, 9);
          fx.add({ shape: 'bolt', x: p.x, y: p.y, x2: q.x, y2: q.y, size: 0.25, color: '#fde047', life: 0.08, depth: 3 });
        }
      });
      gather(fx, a, ['#fef08a', '#facc15', '#ffffff'], 12);
    },
    travel(fx, a, b, dur) {
      // o raio “cresce” até o alvo e estala várias vezes
      return fx.emit(dur, (t) => {
        const h = arc(a, b, Math.min(1, t * 1.6), 0);
        if (Math.random() < 0.8) fx.add({ shape: 'bolt', x: a.x, y: a.y, x2: h.x, y2: h.y, size: 0.5, color: '#facc15', life: 0.06 });
        if (Math.random() < 0.35) fx.add({ shape: 'bolt', x: a.x, y: a.y, x2: h.x + rnd(-6, 6) * fx.u, y2: h.y + rnd(-6, 6) * fx.u, size: 0.25, color: '#fef08a', life: 0.05 });
        fx.add({ shape: 'glow', add: true, x: h.x, y: h.y, size: 4, color: '#fef9c3', life: 0.06 });
      });
    },
    impact(fx, b, k) {
      fx.add({ shape: 'glow', add: true, x: b.x, y: b.y, size: 8, grow: 60 * k, color: '#ffffff', life: 0.18 });
      // eletrocussão: arcos saindo do alvo por um tempo
      fx.emit(0.55 * k + 0.15, () => {
        for (let i = 0; i < 2; i++) {
          if (Math.random() < 0.6) {
            const an = rnd(0, TAU);
            const r = rnd(5, 13) * fx.u;
            fx.add({ shape: 'bolt', x: b.x + rnd(-1, 1) * fx.u, y: b.y, x2: b.x + Math.cos(an) * r, y2: b.y + Math.sin(an) * r * 0.85, size: rnd(0.25, 0.45), color: pick(['#facc15', '#fde047', '#a5f3fc']), life: 0.07, depth: 4 });
          }
        }
        if (Math.random() < 0.5) fx.add({ shape: 'glow', add: true, x: b.x + rnd(-b.w * 0.4, b.w * 0.4), y: b.y + rnd(-b.h * 0.4, b.h * 0.3), size: rnd(1.5, 3), color: '#fef08a', life: 0.08 });
      });
      for (let i = 0; i < 22 * k; i++) {
        const an = rnd(0, TAU);
        const sp = rnd(25, 70);
        fx.add({ shape: 'spark', add: true, x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 15, ay: 120, size: 0.32, color: pick(['#fef08a', '#ffffff', '#facc15']), life: rnd(0.35, 0.7), floor: b.floor, len: 0.03 });
      }
    },
  },

  planta: {
    cast(fx, a) {
      for (let i = 0; i < 14; i++) {
        const an = (i / 14) * TAU;
        fx.add({ shape: 'leaf', x: a.x + Math.cos(an) * 9 * fx.u, y: a.y + a.h * 0.3, vx: -Math.sin(an) * 22, vy: rnd(-30, -18), drag: 1.5, size: rnd(0.8, 1.3), vr: rnd(-8, 8), color: pick(['#4ade80', '#22c55e', '#86efac', '#15803d']), life: 0.45 });
      }
      gather(fx, a, ['#bbf7d0', '#4ade80'], 8);
    },
    travel(fx, a, b, dur) {
      // tempestade de folhas girando em espiral rumo ao alvo
      const d = dirOf(a, b);
      const lift = -Math.abs(b.x - a.x) * 0.08;
      return fx.emit(dur, (t) => {
        for (let i = 0; i < 3; i++) {
          const tt = Math.max(0, t - i * 0.08);
          const h = arc(a, b, tt, lift);
          const sw = Math.sin(tt * 14 + i * 2) * 4 * fx.u;
          fx.add({ shape: 'leaf', x: h.x - d.y * sw, y: h.y + d.x * sw, vx: -d.x * 6 + rnd(-6, 6), vy: rnd(-4, 8), size: rnd(0.9, 1.4), vr: rnd(-14, 14), color: pick(['#4ade80', '#22c55e', '#a3e635', '#15803d']), life: rnd(0.25, 0.4) });
        }
        if (Math.random() < 0.4) {
          const h = arc(a, b, t, lift);
          fx.add({ shape: 'glow', add: true, x: h.x, y: h.y, vy: rnd(-8, -2), size: 0.9, color: '#d9f99d', life: 0.5 });
        }
      });
    },
    impact(fx, b, k) {
      // cortes de folhas afiadas, folhas espalhadas caindo e esporos
      for (let i = 0; i < 3; i++)
        fx.add({ shape: 'crescent', x: b.x + rnd(-3, 3) * fx.u, y: b.y + rnd(-3, 3) * fx.u, size: rnd(5, 8), rot: rnd(0, TAU), color: '#4ade80', life: 0.25, delay: i * 0.07, add: true });
      for (let i = 0; i < 30 * k; i++) {
        const an = rnd(0, TAU);
        const sp = rnd(15, 45);
        fx.add({ shape: 'leaf', x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 15, ay: 30, drag: 2.2, size: rnd(0.8, 1.5), vr: rnd(-10, 10), color: pick(['#4ade80', '#22c55e', '#a3e635', '#15803d', '#166534']), life: rnd(0.9, 1.4), floor: b.floor });
      }
      for (let i = 0; i < 12 * k; i++) {
        const p = around(fx, b, 8);
        fx.add({ shape: 'glow', add: true, x: p.x, y: p.y, vx: rnd(-4, 4), vy: rnd(-10, -3), size: rnd(0.6, 1.1), color: '#ecfccb', life: rnd(0.7, 1.1), delay: rnd(0, 0.3), fadeIn: 0.2 });
      }
    },
  },

  rocha: {
    cast(fx, a) {
      // pedrinhas sobem do chão e poeira
      for (let i = 0; i < 9; i++)
        fx.add({ shape: 'rock', x: a.x + rnd(-a.w * 0.6, a.w * 0.6), y: a.y + a.h * 0.4, vy: rnd(-30, -18), drag: 3.5, size: rnd(0.6, 1.2), vr: rnd(-3, 3), color: pick(['#a8a29e', '#b08968', '#78716c']), life: 0.45, fade: 0.3 });
      for (let i = 0; i < 6; i++) fx.add({ shape: 'smoke', x: a.x + rnd(-a.w * 0.5, a.w * 0.5), y: a.y + a.h * 0.4, vx: rnd(-8, 8), vy: rnd(-5, -1), size: 2, grow: 5, color: '#d6c3a5', life: 0.6, alpha: 0.5 });
    },
    travel(fx, a, b, dur) {
      // uma pedra grande em arco alto, girando, soltando poeira
      const lift = -Math.abs(b.x - a.x) * 0.32 - 8 * fx.u;
      const rock = { shape: 'rock', x: a.x, y: a.y, size: 4, vr: 8, color: '#a8a29e', life: dur + 0.02, fade: 0 };
      fx.add(rock);
      return fx.emit(dur, (t) => {
        const h = arc(a, b, t * t * 0.4 + t * 0.6, lift); // acelera na descida
        rock.x = h.x;
        rock.y = h.y;
        if (Math.random() < 0.6) fx.add({ shape: 'smoke', x: h.x, y: h.y, vx: rnd(-3, 3), vy: rnd(-3, 3), size: 1.4, grow: 4, color: '#d6c3a5', life: 0.4, alpha: 0.4 });
        if (Math.random() < 0.25) fx.add({ shape: 'rock', x: h.x, y: h.y, vx: rnd(-8, 8), vy: rnd(-6, 0), ay: 90, size: 0.4, color: '#78716c', life: 0.5 });
      });
    },
    impact(fx, b, k) {
      // pedra estoura: estilhaços com gravidade que quicam no chão + nuvem de poeira
      for (let i = 0; i < 22 * k; i++) {
        const an = rnd(-Math.PI, 0.3);
        const sp = rnd(20, 60);
        fx.add({ shape: 'rock', x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, ay: 160, size: rnd(0.5, 1.6), vr: rnd(-12, 12), color: pick(['#a8a29e', '#b08968', '#78716c', '#57534e']), life: rnd(0.8, 1.2), floor: b.floor, fade: 0.35 });
      }
      for (let i = 0; i < 14 * k; i++) fx.add({ shape: 'smoke', x: b.x + rnd(-4, 4) * fx.u, y: b.y + rnd(0, 4) * fx.u, vx: rnd(-14, 14), vy: rnd(-10, -2), drag: 1.5, size: rnd(2.5, 4), grow: 7, color: pick(['#d6c3a5', '#a8a29e', '#c4b49a']), life: rnd(0.9, 1.4), alpha: 0.6 });
      fx.add({ shape: 'ring', x: b.x, y: b.floor ?? b.y + b.h * 0.4, size: 3, grow: 50, color: '#d6c3a5', life: 0.4, width: 1.5, flat: 0.3 });
    },
  },

  vento: {
    cast(fx, a) {
      fx.emit(0.36, (t) => {
        const an = t * 14;
        fx.add({ shape: 'crescent', x: a.x + Math.cos(an) * 7 * fx.u, y: a.y + Math.sin(an) * 5 * fx.u, size: 3, rot: an + Math.PI / 2, color: '#cffafe', life: 0.15, alpha: 0.7, add: true });
      });
    },
    travel(fx, a, b, dur) {
      // lâminas de vento em leque, girando, com linhas de corrente de ar
      const d = dirOf(a, b);
      const blades = [-1, 0, 1].map((o) => ({ shape: 'crescent', x: a.x, y: a.y, size: 5, rot: d.ang, vr: 0, color: '#a5f3fc', life: dur + 0.03, fade: 0, add: true, o }));
      blades.forEach((bl) => fx.add(bl));
      return fx.emit(dur, (t) => {
        for (const bl of blades) {
          const h = arc(a, b, t, bl.o * Math.abs(b.x - a.x) * 0.14);
          bl.x = h.x;
          bl.y = h.y;
          bl.rot = d.ang + Math.sin(t * 8 + bl.o) * 0.3;
        }
        if (Math.random() < 0.7) {
          const h = arc(a, b, t, 0);
          const off = rnd(-6, 6) * fx.u;
          fx.add({ shape: 'spark', x: h.x - d.y * off, y: h.y + d.x * off, vx: d.x * 70, vy: d.y * 70, size: 0.22, color: '#ecfeff', life: 0.18, alpha: 0.8, len: 0.06, add: true });
        }
      });
    },
    impact(fx, b, k) {
      // cortes cruzados e redemoinho de poeira
      for (let i = 0; i < 4; i++)
        fx.add({ shape: 'crescent', x: b.x + rnd(-2, 2) * fx.u, y: b.y + rnd(-2, 2) * fx.u, size: rnd(6, 9), rot: (i * Math.PI) / 2 + rnd(-0.4, 0.4), color: '#a5f3fc', life: 0.28, delay: i * 0.06, add: true });
      fx.emit(0.6 * k, (t) => {
        for (let i = 0; i < 2; i++) {
          const an = t * 18 + i * Math.PI;
          const r = (4 + t * 8) * fx.u;
          fx.add({ shape: 'smoke', x: b.x + Math.cos(an) * r, y: b.y + b.h * 0.2 - t * 10 * fx.u + Math.sin(an) * r * 0.35, size: 1.6, grow: 3, color: '#e7e5e4', life: 0.35, alpha: 0.45 });
          fx.add({ shape: 'spark', x: b.x + Math.cos(an) * r, y: b.y + Math.sin(an) * r * 0.35, vx: -Math.sin(an) * 60, vy: Math.cos(an) * 20, size: 0.2, color: '#ecfeff', life: 0.15, add: true, len: 0.05 });
        }
      });
    },
  },

  gelo: {
    cast(fx, a) {
      gather(fx, a, ['#e0f2fe', '#bae6fd', '#ffffff'], 14, true, 'star');
      for (let i = 0; i < 6; i++) fx.add({ shape: 'smoke', x: a.x + rnd(-a.w * 0.5, a.w * 0.5), y: a.y + rnd(0, a.h * 0.3), vx: rnd(-4, 4), vy: rnd(2, 6), size: 2, grow: 4, color: '#e0f2fe', life: 0.6, alpha: 0.45 });
    },
    travel(fx, a, b, dur) {
      // rajada de estacas de gelo, apontadas para o alvo, deixando brilho e névoa fria
      const d = dirOf(a, b);
      const shards = Array.from({ length: 5 }, (_, i) => ({ shape: 'shard', x: a.x, y: a.y, size: rnd(1.1, 1.6), rot: d.ang, color: pick(['#bae6fd', '#e0f2fe', '#7dd3fc']), life: dur + 0.03, fade: 0, off: rnd(-4, 4) * fx.u, lag: i * 0.06 }));
      shards.forEach((s) => fx.add(s));
      return fx.emit(dur, (t) => {
        for (const s of shards) {
          const tt = Math.max(0, Math.min(1, (t - s.lag) / (1 - 0.24)));
          const h = arc(a, b, tt, 0);
          s.x = h.x - d.y * s.off;
          s.y = h.y + d.x * s.off;
          s.alpha = tt > 0 ? 1 : 0;
          if (tt > 0 && Math.random() < 0.35) fx.add({ shape: 'star', add: true, x: s.x, y: s.y, vx: rnd(-4, 4), vy: rnd(-4, 4), size: 0.8, color: '#ffffff', life: 0.3 });
        }
        if (Math.random() < 0.5) {
          const h = arc(a, b, t, 0);
          fx.add({ shape: 'smoke', x: h.x, y: h.y, vy: rnd(2, 6), size: 1.5, grow: 4, color: '#e0f2fe', life: 0.5, alpha: 0.35 });
        }
      });
    },
    impact(fx, b, k) {
      // cristais se formam em volta do alvo… e estilhaçam
      const n = Math.round(9 * k) + 3;
      for (let i = 0; i < n; i++) {
        const an = (i / n) * TAU + rnd(-0.2, 0.2);
        const r = rnd(2, 5) * fx.u;
        fx.add({ shape: 'shard', x: b.x + Math.cos(an) * r, y: b.y + Math.sin(an) * r * 0.8, rot: an, size: 0.3, grow: 4, stretch: 2.2, color: pick(['#bae6fd', '#e0f2fe']), life: 0.32, fade: 0, alpha: 0.95 });
      }
      fx.add({ shape: 'glow', add: true, x: b.x, y: b.y, size: 4, grow: 20, color: '#e0f2fe', life: 0.32, fadeIn: 0.7 });
      setTimeout(() => {
        fx.add({ shape: 'glow', add: true, x: b.x, y: b.y, size: 10, grow: 40, color: '#ffffff', life: 0.15 });
        for (let i = 0; i < 26 * k; i++) {
          const an = rnd(0, TAU);
          const sp = rnd(25, 65);
          fx.add({ shape: 'shard', x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 15, ay: 130, rot: an, vr: rnd(-15, 15), size: rnd(0.5, 1.1), stretch: rnd(1.4, 2.4), color: pick(['#bae6fd', '#e0f2fe', '#7dd3fc', '#ffffff']), life: rnd(0.6, 1), floor: b.floor, fade: 0.6 });
        }
        for (let i = 0; i < 14 * k; i++) fx.add({ shape: 'star', add: true, x: b.x + rnd(-6, 6) * fx.u, y: b.y + rnd(-6, 4) * fx.u, size: rnd(0.6, 1.3), vr: 3, color: '#ffffff', life: rnd(0.4, 0.8), delay: rnd(0, 0.2) });
        for (let i = 0; i < 6 * k; i++) fx.add({ shape: 'smoke', x: b.x + rnd(-4, 4) * fx.u, y: b.y, vx: rnd(-6, 6), vy: rnd(1, 5), size: 2.6, grow: 6, color: '#e0f2fe', life: 0.9, alpha: 0.5 });
      }, 300);
    },
  },

  veneno: {
    cast(fx, a) {
      for (let i = 0; i < 12; i++) {
        const p = around(fx, a, 8);
        fx.add({ shape: 'bubble', x: p.x, y: p.y + a.h * 0.2, vy: rnd(-20, -10), size: rnd(0.6, 1.4), color: pick(['#c084fc', '#a855f7', '#d8b4fe']), life: rnd(0.35, 0.55), delay: rnd(0, 0.15) });
      }
      gather(fx, a, ['#c084fc', '#7e22ce'], 10, false, 'smoke');
    },
    travel(fx, a, b, dur) {
      // bolha de veneno pastosa em arco, pingando gotas
      const lift = -Math.abs(b.x - a.x) * 0.2;
      return fx.emit(dur, (t) => {
        const h = arc(a, b, t, lift);
        fx.add({ shape: 'glow', x: h.x, y: h.y, size: 3.8, color: '#a855f7', life: 0.06, alpha: 0.9 });
        fx.add({ shape: 'dot', x: h.x, y: h.y, size: 1.9, color: '#581c87', life: 0.05 });
        fx.add({ shape: 'dot', x: h.x - 0.6 * fx.u, y: h.y - 0.7 * fx.u, size: 0.5, color: '#f3e8ff', life: 0.05 });
        if (Math.random() < 0.5) fx.add({ shape: 'drop', x: h.x + rnd(-1, 1) * fx.u, y: h.y, vx: rnd(-3, 3), vy: rnd(0, 6), ay: 120, size: rnd(0.4, 0.7), color: pick(['#a855f7', '#7e22ce']), life: 0.5 });
        if (Math.random() < 0.3) fx.add({ shape: 'smoke', x: h.x, y: h.y, vy: rnd(-4, 0), size: 1.4, grow: 4, color: '#a855f7', life: 0.5, alpha: 0.35 });
      });
    },
    impact(fx, b, k) {
      // esparrama, gotas pegajosas caem e fica uma nuvem tóxica
      for (let i = 0; i < 26 * k; i++) {
        const an = rnd(-Math.PI, 0);
        const sp = rnd(15, 45);
        fx.add({ shape: 'drop', x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, ay: 120, size: rnd(0.5, 1.2), color: pick(['#a855f7', '#7e22ce', '#c084fc']), life: rnd(0.7, 1), floor: b.floor });
      }
      for (let i = 0; i < 16 * k; i++) fx.add({ shape: 'smoke', x: b.x + rnd(-5, 5) * fx.u, y: b.y + rnd(-3, 4) * fx.u, vx: rnd(-5, 5), vy: rnd(-6, -1), drag: 0.8, size: rnd(2.5, 4), grow: 5, color: pick(['#a855f7', '#7e22ce', '#86198f', '#65a30d']), life: rnd(1.1, 1.6), alpha: 0.5, fadeIn: 0.25, delay: rnd(0, 0.2) });
      fx.emit(0.7 * k, () => {
        if (Math.random() < 0.5) {
          const p = around(fx, b, 7);
          fx.add({ shape: 'bubble', x: p.x, y: p.y, vy: rnd(-10, -4), size: rnd(0.6, 1.2), color: '#d8b4fe', life: rnd(0.3, 0.5) });
        }
      });
    },
  },

  metal: {
    cast(fx, a) {
      for (let i = 0; i < 6; i++) {
        const p = around(fx, a, 7);
        fx.add({ shape: 'star', add: true, x: p.x, y: p.y, size: rnd(1, 2.2), vr: 4, color: '#ffffff', life: 0.35, delay: rnd(0, 0.2), fadeIn: 0.4 });
      }
      gather(fx, a, ['#e2e8f0', '#94a3b8'], 10);
    },
    travel(fx, a, b, dur) {
      // estrela de aço girando, com rastro metálico
      const d = dirOf(a, b);
      const st = { shape: 'blade', x: a.x, y: a.y, size: 2.6, vr: 28, color: '#94a3b8', life: dur + 0.03, fade: 0 };
      fx.add(st);
      return fx.emit(dur, (t) => {
        const h = arc(a, b, t, -Math.abs(b.x - a.x) * 0.05);
        st.x = h.x;
        st.y = h.y;
        fx.add({ shape: 'spark', add: true, x: h.x, y: h.y, vx: d.x * 50, vy: d.y * 50, size: 1.2, color: '#cbd5e1', life: 0.1, alpha: 0.4, len: 0.08 });
        if (Math.random() < 0.3) fx.add({ shape: 'star', add: true, x: h.x + rnd(-2, 2) * fx.u, y: h.y + rnd(-2, 2) * fx.u, size: 1.1, color: '#ffffff', life: 0.2 });
      });
    },
    impact(fx, b, k) {
      // pancada de metal: faíscas quentes voando, clarão e lascas
      fx.add({ shape: 'glow', add: true, x: b.x, y: b.y, size: 5, grow: 50, color: '#ffffff', life: 0.14 });
      fx.add({ shape: 'star', add: true, x: b.x, y: b.y, size: 4, grow: 50, color: '#ffffff', life: 0.18 });
      fx.add({ shape: 'ring', x: b.x, y: b.y, size: 2, grow: 55, color: '#e2e8f0', life: 0.3, width: 1.1, add: true });
      for (let i = 0; i < 36 * k; i++) {
        const an = rnd(0, TAU);
        const sp = rnd(35, 90);
        fx.add({ shape: 'spark', add: true, x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 20, ay: 170, drag: 0.8, size: rnd(0.25, 0.45), colors: ['#ffffff', '#fef08a', '#fb923c', '#dc2626'], life: rnd(0.4, 0.8), floor: b.floor, len: 0.025 });
      }
      for (let i = 0; i < 8 * k; i++) {
        const an = rnd(0, TAU);
        const sp = rnd(20, 45);
        fx.add({ shape: 'shard', x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 10, ay: 120, rot: an, vr: rnd(-15, 15), size: rnd(0.4, 0.7), color: '#94a3b8', life: 0.8, floor: b.floor });
      }
    },
  },

  sombra: {
    cast(fx, a) {
      // fiapos escuros sendo puxados para dentro
      gather(fx, a, ['#2e1f47', '#4c1d95', '#1e1b2e'], 16, false, 'smoke');
      gather(fx, a, ['#a78bfa'], 6);
    },
    travel(fx, a, b, dur) {
      // orbe sombria: núcleo escuro, halo roxo e fiapos ondulando atrás
      const d = dirOf(a, b);
      const lift = -Math.abs(b.x - a.x) * 0.06;
      return fx.emit(dur, (t) => {
        const h = arc(a, b, t, lift);
        fx.add({ shape: 'glow', add: true, x: h.x, y: h.y, size: 5, color: '#7c3aed', life: 0.06, alpha: 0.7 });
        fx.add({ shape: 'smoke', x: h.x, y: h.y, size: 3.4, color: '#0f0a1a', life: 0.06, alpha: 1 });
        fx.add({ shape: 'dot', x: h.x, y: h.y, size: 1.6, color: '#0b0712', life: 0.05 });
        for (let i = 0; i < 2; i++) {
          const w = Math.sin(t * 20 + i * 3) * 3;
          fx.add({ shape: 'smoke', x: h.x, y: h.y, vx: -d.x * 20 - d.y * w * 4, vy: -d.y * 20 + d.x * w * 4, drag: 1.5, size: rnd(1.4, 2.2), grow: 2, color: pick(['#2e1f47', '#1e1b2e', '#4c1d95']), life: rnd(0.4, 0.6), alpha: 0.75 });
        }
      });
    },
    impact(fx, b, k) {
      // a sombra envolve o alvo: tentáculos de fumaça escura e faíscas roxas em espiral
      for (let i = 0; i < 7; i++) {
        const an = (i / 7) * TAU;
        fx.emit(0.4, (t) => {
          const r = (2 + t * 11) * fx.u;
          const a2 = an + t * 2.4;
          fx.add({ shape: 'smoke', x: b.x + Math.cos(a2) * r, y: b.y + Math.sin(a2) * r * 0.7, size: 1.8 * (1 - t) + 0.6, color: '#1e1b2e', life: 0.4, alpha: 0.8 });
        });
      }
      for (let i = 0; i < 12 * k; i++) fx.add({ shape: 'smoke', x: b.x + rnd(-3, 3) * fx.u, y: b.y + rnd(-3, 3) * fx.u, size: rnd(2.5, 4), grow: 6, color: pick(['#1e1b2e', '#2e1f47', '#3b0764']), life: rnd(0.8, 1.2), alpha: 0.75, fadeIn: 0.15 });
      for (let i = 0; i < 18 * k; i++) {
        const an = rnd(0, TAU);
        const r = rnd(10, 16);
        fx.add({ shape: 'glow', add: true, x: b.x + Math.cos(an) * r * fx.u, y: b.y + Math.sin(an) * r * fx.u * 0.8, vx: -Math.cos(an) * r * 1.6 - Math.sin(an) * 20, vy: -Math.sin(an) * r * 1.3 + Math.cos(an) * 16, size: rnd(0.7, 1.2), color: pick(['#a78bfa', '#c4b5fd']), life: 0.55, delay: rnd(0, 0.25), fadeIn: 0.3 });
      }
    },
  },

  luz: {
    cast(fx, a) {
      gather(fx, a, ['#fef9c3', '#fde68a', '#ffffff'], 14);
      fx.add({ shape: 'ring', add: true, x: a.x, y: a.y, size: 14, grow: -30, color: '#fde68a', life: 0.38, width: 0.8, fadeIn: 0.4 });
    },
    travel(fx, a, b, dur) {
      // feixe de luz que cresce até o alvo, com brilhos no caminho
      return fx.emit(dur, (t) => {
        const h = arc(a, b, Math.min(1, t * 1.5), 0);
        fx.add({ shape: 'beam', x: a.x, y: a.y, x2: h.x, y2: h.y, size: 1.6, color: '#fde68a', life: 0.06 });
        fx.add({ shape: 'glow', add: true, x: h.x, y: h.y, size: 4.5, color: '#fffbeb', life: 0.06 });
        if (Math.random() < 0.7) {
          const q = arc(a, b, Math.random() * Math.min(1, t * 1.5), 0);
          fx.add({ shape: 'star', add: true, x: q.x + rnd(-2, 2) * fx.u, y: q.y + rnd(-2, 2) * fx.u, size: rnd(0.8, 1.5), vr: 3, color: '#ffffff', life: 0.3 });
        }
      });
    },
    impact(fx, b, k) {
      // clarão: raios em volta, anel e estrelinhas
      fx.add({ shape: 'glow', add: true, x: b.x, y: b.y, size: 10, grow: 80 * k, color: '#fffbeb', life: 0.3 });
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * TAU + rnd(-0.1, 0.1);
        const sp = rnd(60, 90);
        fx.add({ shape: 'spark', add: true, x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, drag: 4, size: rnd(0.6, 1), color: '#fde68a', life: 0.4, len: 0.12 });
      }
      fx.add({ shape: 'ring', add: true, x: b.x, y: b.y, size: 3, grow: 60, color: '#fde68a', life: 0.4, width: 1.2 });
      for (let i = 0; i < 16 * k; i++) {
        const p = around(fx, b, 10);
        fx.add({ shape: 'star', add: true, x: p.x, y: p.y, vy: rnd(-8, -2), size: rnd(0.8, 1.8), vr: 4, color: pick(['#ffffff', '#fef9c3']), life: rnd(0.5, 0.9), delay: rnd(0, 0.25), fadeIn: 0.2 });
      }
    },
  },

  comum: {
    cast(fx, a) {
      gather(fx, a, ['#ffffff', '#f5f5f4'], 12);
    },
    travel(fx, a, b, dur) {
      const lift = -Math.abs(b.x - a.x) * 0.1;
      return fx.emit(dur, (t) => {
        const h = arc(a, b, t, lift);
        fx.add({ shape: 'glow', add: true, x: h.x, y: h.y, size: 3.4, color: '#ffffff', life: 0.06 });
        fx.add({ shape: 'glow', add: true, x: h.x, y: h.y, size: rnd(1.2, 2), color: '#e7e5e4', life: 0.3, grow: -3 });
      });
    },
    impact(fx, b, k) {
      fx.add({ shape: 'glow', add: true, x: b.x, y: b.y, size: 5, grow: 50 * k, color: '#ffffff', life: 0.18 });
      fx.add({ shape: 'ring', add: true, x: b.x, y: b.y, size: 2, grow: 50, color: '#ffffff', life: 0.32, width: 1.2 });
      for (let i = 0; i < 10 * k; i++) {
        const an = rnd(0, TAU);
        const sp = rnd(30, 60);
        fx.add({ shape: 'star', add: true, x: b.x, y: b.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, drag: 4, size: rnd(1, 2), vr: 5, color: pick(['#ffffff', '#fef3c7']), life: 0.45 });
      }
      for (let i = 0; i < 8 * k; i++) fx.add({ shape: 'smoke', x: b.x + rnd(-3, 3) * fx.u, y: b.y + rnd(0, 4) * fx.u, vx: rnd(-10, 10), vy: rnd(-6, -1), size: 2, grow: 5, color: '#e7e5e4', life: 0.7, alpha: 0.45 });
    },
  },
};

export function elementFX(el) {
  return EL[el] || EL.comum;
}

/** Cor do “banho” rápido no alvo atingido (filtro CSS). */
export const REACT = {
  fogo: 'brightness(1.5) sepia(0.6) saturate(3) hue-rotate(-20deg)',
  agua: 'brightness(1.15) saturate(1.4) hue-rotate(160deg)',
  eletrico: 'brightness(2.2) saturate(0.4) contrast(1.4)',
  planta: 'brightness(1.1) sepia(0.4) saturate(2) hue-rotate(50deg)',
  rocha: 'brightness(0.8) sepia(0.5) contrast(1.2)',
  vento: 'brightness(1.3) saturate(0.6)',
  gelo: 'brightness(1.5) saturate(0.25) hue-rotate(180deg)',
  veneno: 'brightness(0.9) sepia(0.4) saturate(2.4) hue-rotate(230deg)',
  metal: 'brightness(1.6) saturate(0.2) contrast(1.3)',
  sombra: 'brightness(0.35) saturate(0.6)',
  luz: 'brightness(2.4) saturate(0.5)',
  comum: 'brightness(1.8) saturate(0.6)',
};
