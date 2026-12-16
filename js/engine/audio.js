// Música chiptune e efeitos sonoros gerados com WebAudio (nenhum arquivo de áudio).
// Cada faixa tem canais escritos como notas em colcheias: "C5" toca, "-" segura, "." pausa, "|" é só separador.
const TRACKS = {
  title: {
    bpm: 112,
    lead: 'C5 - G4 - C5 E5 G5 - | A5 - G5 - E5 - C5 - | F5 - E5 - D5 - G5 - | E5 - - - . . . . | C5 - G4 - C5 E5 G5 - | C6 - B5 - A5 - G5 - | F5 - A5 - G5 - B4 - | C5 - - - . . . .',
    bass: 'C3 . G3 . C3 . G3 . | F3 . C4 . F3 . C4 . | D3 . A3 . G3 . D4 . | C3 . G3 . C3 . G3 . | C3 . G3 . C3 . G3 . | A2 . E3 . F3 . C4 . | D3 . F3 . G3 . G2 . | C3 . G3 . C3 . . .',
  },
  town: {
    bpm: 100,
    lead: 'F5 - A5 - C6 - A5 - | G5 - Bb5 - A5 - F5 - | E5 - G5 - C6 - Bb5 - | A5 - - - . . . . | F5 - A5 - D6 - C6 - | Bb5 - A5 - G5 - F5 - | G5 - E5 - C5 - E5 - | F5 - - - . . . .',
    bass: 'F3 . C4 . F3 . C4 . | Bb2 . F3 . Bb2 . F3 . | C3 . G3 . C3 . G3 . | F3 . C4 . F3 . C4 . | D3 . A3 . D3 . A3 . | Bb2 . F3 . Bb2 . F3 . | C3 . G3 . C3 . E3 . | F3 . C4 . F3 . . .',
  },
  route: {
    bpm: 132,
    lead: 'G5 . B5 D6 - B5 G5 . | A5 . C6 E6 - C6 A5 . | B5 . D6 G6 - F#6 E6 D6 | E6 - D6 - B5 - . . | C6 . E6 G6 - E6 C6 . | B5 . D6 G6 - D6 B5 . | A5 . F#5 A5 D6 C6 B5 A5 | G5 - - - . . . .',
    bass: 'G3 . D4 . G3 . D4 . | A3 . E4 . A3 . E4 . | G3 . D4 . B3 . D4 . | C4 . G3 . C4 . G3 . | C3 . G3 . C3 . G3 . | G3 . D4 . G3 . D4 . | D3 . A3 . D3 . F#3 . | G3 . D4 . G3 . . .',
  },
  cave: {
    bpm: 84,
    lead: 'A4 - - C5 E5 - - D5 | C5 - B4 - A4 - - - | F4 - - A4 C5 - - B4 | A4 - G#4 - E4 - - - | A4 - - C5 E5 - - G5 | F5 - E5 - D5 - C5 - | B4 - C5 - D5 - B4 - | A4 - - - . . . .',
    bass: 'A2 - - - E3 - - - | A2 - - - E3 - - - | F2 - - - C3 - - - | E2 - - - B2 - - - | A2 - - - E3 - - - | D3 - - - A2 - - - | E2 - - - G#2 - - - | A2 - - - . . . .',
  },
  snow: {
    bpm: 92,
    lead: 'E5 - G5 - B5 - - A5 | G5 - F#5 - E5 - - - | C5 - E5 - G5 - - F#5 | E5 - D5 - B4 - - - | E5 - G5 - B5 - - D6 | C6 - B5 - A5 - G5 - | F#5 - G5 - A5 - F#5 - | E5 - - - . . . .',
    bass: 'E3 . B3 . E4 . B3 . | C3 . G3 . C4 . G3 . | A2 . E3 . A3 . E3 . | B2 . F#3 . B3 . F#3 . | E3 . B3 . E4 . B3 . | A2 . E3 . A3 . E3 . | D3 . A3 . B2 . F#3 . | E3 . B3 . E3 . . .',
  },
  desert: {
    bpm: 108,
    lead: 'D5 - Eb5 - F#5 - G5 - | A5 - G5 F#5 Eb5 - D5 - | G5 - A5 - Bb5 - A5 - | F#5 - - - . . . . | D5 - Eb5 - F#5 - A5 - | C6 - Bb5 A5 G5 - F#5 - | Eb5 - F#5 - Eb5 - C5 - | D5 - - - . . . .',
    bass: 'D3 . A3 . D3 . A3 . | D3 . A3 . D3 . A3 . | G2 . D3 . G2 . D3 . | D3 . A3 . D3 . A3 . | D3 . A3 . D3 . A3 . | C3 . G3 . C3 . G3 . | Eb3 . Bb3 . C3 . A2 . | D3 . A3 . D3 . . .',
  },
  spooky: {
    bpm: 76,
    lead: 'E5 - - F5 E5 - - B4 | C5 - - - B4 - - - | E5 - - F5 G5 - - F5 | E5 - - - . . . . | A5 - - G5 F5 - - E5 | D5 - - - C5 - - - | B4 - C5 - D#5 - B4 - | E5 - - - . . . .',
    bass: 'E2 - - - - - - - | A2 - - - - - - - | E2 - - - - - - - | E2 - - - - - - - | F2 - - - - - - - | D2 - - - - - - - | B1 - - - - - - - | E2 - - - - - - -',
  },
  volcano: {
    bpm: 138,
    lead: 'A4 . C5 . E5 . A5 G5 | F5 . E5 . D5 . E5 . | A4 . C5 . E5 . B5 A5 | G#5 - - - E5 - - - | F5 . A5 . C6 . A5 . | G5 . B5 . D6 . B5 . | C6 . B5 . A5 . G#5 . | A5 - - - . . . .',
    bass: 'A2 A2 A3 A2 A2 A3 A2 A3 | D3 D3 D4 D3 D3 D4 D3 D4 | A2 A2 A3 A2 A2 A3 A2 A3 | E3 E3 E4 E3 E3 E4 E3 E4 | F2 F2 F3 F2 F2 F3 F2 F3 | G2 G2 G3 G2 G2 G3 G2 G3 | A2 A2 E3 E3 E2 E2 G#2 G#2 | A2 A2 A3 A2 A2 . . .',
  },
  temple: {
    bpm: 104,
    lead: 'C5 . E5 . G5 . C6 . | B5 . G5 . D5 . G5 . | A5 . F5 . C5 . F5 . | G5 - - - . . . . | C5 . E5 . G5 . E6 . | D6 . B5 . G5 . D6 . | C6 . A5 . F5 . D5 . | G5 - - - B4 - - -',
    bass: 'C3 - - - G3 - - - | G2 - - - D3 - - - | F2 - - - C3 - - - | G2 - - - D3 - - - | C3 - - - G3 - - - | G2 - - - D3 - - - | F2 - - - D3 - - - | G2 - - - G2 - - -',
  },
  battle: {
    bpm: 160,
    lead: 'E5 . E5 G5 . E5 B5 . | A5 . G5 F#5 . E5 D5 . | E5 . E5 G5 . B5 E6 . | D6 . C6 B5 . A5 B5 . | C6 . B5 A5 . G5 A5 . | B5 . A5 G5 . F#5 G5 . | A5 . G5 F#5 . E5 F#5 . | D#5 - B4 - D#5 - F#5 -',
    bass: 'E3 E3 E4 E3 E3 E4 E3 E4 | D3 D3 D4 D3 D3 D4 D3 D4 | E3 E3 E4 E3 E3 E4 E3 E4 | G3 G3 G4 G3 B3 B3 B4 B3 | C3 C3 C4 C3 C3 C4 C3 C4 | G3 G3 G4 G3 G3 G4 G3 G4 | A3 A3 A4 A3 A3 A4 A3 A4 | B2 B2 B3 B2 B2 B3 B2 B3',
  },
  trainer: {
    bpm: 168,
    lead: 'D5 . F5 A5 . D6 . C6 | Bb5 . A5 G5 . A5 . . | D5 . F5 A5 . D6 . E6 | F6 . E6 D6 . C6 . . | Bb5 . D6 F6 . D6 Bb5 . | A5 . C#6 E6 . C#6 A5 . | G5 . Bb5 D6 . Bb5 G5 . | A5 - C#6 - E6 - A6 -',
    bass: 'D3 D3 D4 D3 D3 D4 D3 D4 | G2 G2 G3 G2 G2 G3 G2 G3 | D3 D3 D4 D3 D3 D4 D3 D4 | Bb2 Bb2 Bb3 Bb2 C3 C3 C4 C3 | Bb2 Bb2 Bb3 Bb2 Bb2 Bb3 Bb2 Bb3 | A2 A2 A3 A2 A2 A3 A2 A3 | G2 G2 G3 G2 G2 G3 G2 G3 | A2 A2 A3 A2 A2 A3 A2 A3',
  },
  eclipse: {
    bpm: 120,
    lead: 'C5 . . Eb5 . . G5 . | F#5 . . G5 . . Eb5 . | C5 . . Eb5 . . Ab5 . | G5 - - - . . . . | Ab5 . . G5 . . F5 . | Eb5 . . D5 . . C5 . | B4 . . D5 . . F5 . | G5 - - - B4 - - -',
    bass: 'C3 . C3 . C3 . C3 . | C3 . C3 . C3 . C3 . | Ab2 . Ab2 . Ab2 . Ab2 . | G2 . G2 . G2 . G2 . | F2 . F2 . F2 . F2 . | Eb2 . Eb2 . Eb2 . Eb2 . | G2 . G2 . G2 . G2 . | G2 . G2 . B2 . D3 .',
  },
  boss: {
    bpm: 176,
    lead: 'A5 . A5 C6 . A5 E6 . | D6 . C6 B5 . A5 G#5 . | A5 . A5 C6 . E6 A6 . | G#6 . F6 E6 . D6 E6 . | F6 . E6 D6 . C6 D6 . | E6 . D6 C6 . B5 C6 . | D6 . C6 B5 . A5 B5 . | G#5 - E5 - G#5 - B5 -',
    bass: 'A2 A2 A3 A2 A2 A3 A2 A3 | F2 F2 F3 F2 F2 F3 F2 F3 | A2 A2 A3 A2 A2 A3 A2 A3 | E2 E2 E3 E2 E2 E3 E2 E3 | D2 D2 D3 D2 D2 D3 D2 D3 | C2 C2 C3 C2 C2 C3 C2 C3 | D2 D2 D3 D2 D2 D3 D2 D3 | E2 E2 E3 E2 E2 E3 E2 E3',
  },
  ending: {
    bpm: 96,
    lead: 'C5 - E5 - G5 - C6 - | B5 - - - G5 - - - | A5 - G5 - F5 - E5 - | D5 - - - . . . . | F5 - A5 - C6 - F6 - | E6 - - - C6 - - - | D6 - C6 - B5 - D6 - | C6 - - - - - - -',
    bass: 'C3 - G3 - C4 - G3 - | G2 - D3 - G3 - D3 - | F2 - C3 - F3 - C3 - | G2 - D3 - G3 - D3 - | F2 - C3 - F3 - C3 - | C3 - G3 - C4 - G3 - | G2 - D3 - G3 - D3 - | C3 - G3 - C4 - - -',
  },
};

const JINGLES = {
  victory: { bpm: 150, lead: 'C5 E5 G5 C6 - - G5 . A5 - B5 - C6 - - -', bass: 'C3 . G3 . C3 . E3 . F3 - G3 - C3 - - -' },
  heal: { bpm: 140, lead: 'C5 E5 G5 E5 C6 - - - G5 - C6 - - - - -', bass: 'C3 - - - G3 - - - C3 - - - - - - -' },
  item: { bpm: 150, lead: 'G5 . G5 . G5 . C6 - - - E6 - - -', bass: 'C3 . . . E3 . G3 - - - C4 - - -' },
  selo: { bpm: 120, lead: 'C5 E5 G5 C6 E6 - G6 - - - E6 - G6 - - - - -', bass: 'C3 - G3 - C4 - E3 - - - G3 - C4 - - - - -' },
  evolve: { bpm: 130, lead: 'E5 G5 B5 E6 D6 B5 G5 B5 E6 - - - G6 - - -', bass: 'E3 - B3 - E3 - B3 - E3 - - - E4 - - -' },
  caught: { bpm: 150, lead: 'G5 A5 B5 D6 - - B5 . D6 - G6 - - -', bass: 'G3 . D4 . G3 . D4 . G3 - G2 - - -' },
};

const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function freq(tok) {
  const m = /^([A-G](?:#|b)?)(\d)$/.exec(tok);
  if (!m) return 0;
  const midi = (+m[2] + 1) * 12 + NOTE[m[1]];
  return 440 * Math.pow(2, (midi - 69) / 12);
}
function parse(str) {
  return str.split(/\s+/).filter((t) => t && t !== '|');
}

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.current = null;
    this.timer = null;
    this.musicOn = true;
    this.sfxOn = true;
    this.pending = null;
  }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.5;
      this.sfxGain.connect(this.master);
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) this.ctx.suspend();
        else this.ctx.resume();
      });
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.pending) {
      const p = this.pending;
      this.pending = null;
      this.play(p, true);
    }
  }
  setMusic(on) {
    this.musicOn = on;
    if (this.musicGain) this.musicGain.gain.value = on ? 0.22 : 0;
  }
  setSfx(on) {
    this.sfxOn = on;
  }
  tone(type, f, t, dur, vol, dest, slide) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.setValueAtTime(vol, t + Math.max(0.02, dur - 0.05));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  /** Toca uma faixa em loop (ou retoma se já for a atual). */
  play(name, force = false) {
    if (!TRACKS[name]) return;
    if (!this.ctx) {
      this.pending = name;
      return;
    }
    if (this.current && this.current.name === name && !force) return;
    this.stop();
    const tr = TRACKS[name];
    const lead = parse(tr.lead);
    const bass = parse(tr.bass);
    const step = 60 / tr.bpm / 2;
    const st = { name, lead, bass, step, i: 0, t: this.ctx.currentTime + 0.08 };
    this.current = st;
    const tick = () => {
      if (this.current !== st) return;
      while (st.t < this.ctx.currentTime + 0.2) {
        this.scheduleStep(st, st.i, st.t);
        st.i = (st.i + 1) % lead.length;
        st.t += step;
      }
    };
    tick();
    this.timer = setInterval(tick, 40);
  }
  scheduleStep(st, i, t) {
    const chans = [
      [st.lead, 'square', 0.32],
      [st.bass, 'triangle', 0.55],
    ];
    for (const [notes, type, vol] of chans) {
      const tok = notes[i % notes.length];
      if (!tok || tok === '-' || tok === '.') continue;
      let len = 1;
      while (notes[(i + len) % notes.length] === '-' && len < notes.length) len++;
      const f = freq(tok);
      if (f) this.tone(type, f, t, st.step * len * 0.95, vol, this.musicGain);
    }
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.current = null;
  }
  /** Melodia curta que toca uma vez (vitória, cura, item). Devolve a duração em ms. */
  jingle(name) {
    const j = JINGLES[name];
    if (!j || !this.ctx) return 0;
    const resume = this.current ? this.current.name : null;
    this.stop();
    const lead = parse(j.lead);
    const bass = parse(j.bass);
    const step = 60 / j.bpm / 2;
    const st = { lead, bass, step };
    const t0 = this.ctx.currentTime + 0.05;
    for (let i = 0; i < lead.length; i++) this.scheduleStep(st, i, t0 + i * step);
    const ms = lead.length * step * 1000 + 150;
    if (resume) setTimeout(() => !this.current && this.play(resume), ms);
    return ms;
  }
  sfx(name) {
    if (!this.ctx || !this.sfxOn) return;
    const t = this.ctx.currentTime + 0.01;
    const d = this.sfxGain;
    switch (name) {
      case 'blip':
        this.tone('square', 880, t, 0.05, 0.25, d);
        break;
      case 'voice':
        this.tone('square', 520 + Math.random() * 120, t, 0.025, 0.05, d);
        break;
      case 'select':
        this.tone('square', 660, t, 0.05, 0.25, d);
        this.tone('square', 990, t + 0.05, 0.07, 0.25, d);
        break;
      case 'back':
        this.tone('square', 520, t, 0.06, 0.2, d, 330);
        break;
      case 'bump':
        this.tone('triangle', 110, t, 0.08, 0.5, d, 70);
        break;
      case 'door':
        this.tone('square', 300, t, 0.08, 0.2, d, 600);
        this.tone('square', 600, t + 0.08, 0.1, 0.18, d, 300);
        break;
      case 'jump':
        this.tone('square', 300, t, 0.15, 0.25, d, 900);
        break;
      case 'hit':
        this.noise(t, 0.12, 0.6);
        this.tone('square', 160, t, 0.1, 0.3, d, 60);
        break;
      case 'super':
        this.noise(t, 0.2, 0.8);
        this.tone('sawtooth', 300, t, 0.2, 0.3, d, 50);
        break;
      case 'weak':
        this.noise(t, 0.08, 0.35);
        break;
      case 'faint':
        this.tone('square', 600, t, 0.5, 0.3, d, 80);
        break;
      case 'shake':
        this.tone('triangle', 220, t, 0.06, 0.5, d);
        this.tone('triangle', 180, t + 0.08, 0.06, 0.5, d);
        break;
      case 'throw':
        this.tone('square', 400, t, 0.25, 0.2, d, 1200);
        break;
      case 'heal':
        [523, 659, 784, 1046].forEach((f, i) => this.tone('square', f, t + i * 0.07, 0.08, 0.2, d));
        break;
      case 'stat':
        [400, 500, 600, 800].forEach((f, i) => this.tone('square', f, t + i * 0.05, 0.06, 0.18, d));
        break;
      case 'statdown':
        [800, 600, 500, 400].forEach((f, i) => this.tone('square', f, t + i * 0.05, 0.06, 0.18, d));
        break;
      case 'level':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone('square', f, t + i * 0.06, 0.08, 0.22, d));
        break;
      case 'alert':
        this.tone('square', 1200, t, 0.08, 0.25, d);
        this.tone('square', 1500, t + 0.09, 0.12, 0.25, d);
        break;
      case 'save':
        [784, 988, 1175].forEach((f, i) => this.tone('square', f, t + i * 0.08, 0.1, 0.2, d));
        break;
      case 'run':
        this.tone('square', 500, t, 0.2, 0.2, d, 150);
        break;
      case 'buy':
        this.tone('square', 1318, t, 0.06, 0.2, d);
        this.tone('square', 1760, t + 0.07, 0.12, 0.2, d);
        break;
      default:
        break;
    }
  }
  noise(t, dur, vol) {
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
  }
}

export const Audio = new AudioEngine();
export const TRACK_NAMES = Object.keys(TRACKS);
