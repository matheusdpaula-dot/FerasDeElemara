// Pele das feras em 3D: pelo (com camadas de fios), escamas, penas, carapaça, pedra, metal, folha e pele lisa.
// Tudo procedural no shader, a partir da posição no próprio modelo: não precisa de imagem nem de UV.
import * as THREE from '../vendor/three.min.js';
export { skinOf } from '../data/skins.js';

export const SKINS = { fur: 1, scale: 2, feather: 3, chitin: 4, stone: 5, metal: 6, leaf: 7, smooth: 8 };
// [aspereza, metal, força do relevo, brilho de borda (fios/penas)]
const LOOK = {
  fur: [0.88, 0.0, 0.35, 0.4],
  scale: [0.38, 0.05, 0.55, 0.0],
  feather: [0.72, 0.0, 0.4, 0.25],
  chitin: [0.2, 0.15, 0.3, 0.0],
  stone: [0.95, 0.0, 0.7, 0.0],
  metal: [0.3, 0.7, 0.35, 0.0],
  leaf: [0.6, 0.0, 0.3, 0.1],
  smooth: [0.18, 0.0, 0.15, 0.06],
};
/** Camadas de fios por cima do corpo nas feras de pelo (mais camadas = pelo mais cheio). */
export const FUR_SHELLS = 7;
const FUR_LEN = 0.045;

const NOISE = /* glsl */ `
varying vec3 vSkinPos;
float sk_h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
vec3 sk_h3(vec3 p) { return vec3(sk_h(p), sk_h(p + 17.13), sk_h(p + 31.71)); }
float sk_n(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(mix(sk_h(i), sk_h(i + vec3(1, 0, 0)), f.x), mix(sk_h(i + vec3(0, 1, 0)), sk_h(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(sk_h(i + vec3(0, 0, 1)), sk_h(i + vec3(1, 0, 1)), f.x), mix(sk_h(i + vec3(0, 1, 1)), sk_h(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
vec2 sk_vor(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); float d1 = 8.0; float d2 = 8.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int k = -1; k <= 1; k++) {
    vec3 o = vec3(float(k), float(y), float(z));
    vec3 r = o + sk_h3(i + o) * 0.7 + 0.15 - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  return vec2(sqrt(d1), sqrt(d2));
}
// quanto um padrão de frequência f ainda aparece nítido neste tamanho de tela (some em vez de virar chuvisco)
float sk_aa(float f) { return clamp(1.6 - length(fwidth(vSkinPos)) * f * 2.2, 0.0, 1.0); }
// relevo (h, 0..1) e tom (multiplica a cor) de cada pele
void sk_skin(vec3 p, out float h, out float tone) {
  h = 0.5; tone = 1.0;
#if SKIN == 1
  // pelo: fios finos que seguem o corpo, mechas e um subpelo mais escuro
  vec3 q = p + vec3(0.0, sk_n(p * 6.0) * 0.06, 0.0);
  float fine = mix(0.5, sk_n(q * vec3(95.0, 24.0, 95.0)), sk_aa(95.0));
  float mid = mix(0.5, sk_n(q * vec3(30.0, 9.0, 30.0)), sk_aa(30.0));
  float clump = sk_n(p * 5.0);
  h = fine * 0.55 + mid * 0.45;
  tone = (0.86 + 0.24 * h) * (0.93 + 0.12 * clump);
#elif SKIN == 2
  // escamas: placas arredondadas, com sulcos escuros entre elas e brilho no centro
  vec2 v = sk_vor(p * vec3(13.0, 16.0, 13.0));
  float w = sk_aa(16.0);
  float plate = smoothstep(0.02, 0.3, v.y - v.x);
  float dome = 1.0 - v.x * 0.6;
  h = mix(0.5, plate * dome, w);
  tone = mix(1.0, 0.8 + 0.26 * plate * dome, w) * (0.95 + 0.08 * sk_n(p * 4.0));
#elif SKIN == 3
  // penas: fileiras sobrepostas com haste clara e barbas finas
  vec2 uv = vec2(-p.x * 8.0 + p.y * 2.0, p.y * 10.0 + p.z * 7.0);
  float row = floor(uv.x);
  vec2 c = fract(vec2(uv.x, uv.y + mod(row, 2.0) * 0.5));
  float d = length((c - vec2(0.0, 0.5)) * vec2(1.0, 1.35));
  float tip = 1.0 - smoothstep(0.6, 0.92, d);
  float barbs = mix(0.5, 0.5 + 0.5 * sin((c.y - 0.5) * 40.0 + c.x * 9.0), sk_aa(60.0));
  float shaft = (1.0 - smoothstep(0.0, 0.045, abs(c.y - 0.5))) * sk_aa(40.0);
  float w = sk_aa(11.0);
  h = mix(0.5, tip * (0.8 + 0.2 * barbs), w);
  tone = mix(1.0, 0.78 + 0.26 * tip + 0.05 * barbs + 0.1 * shaft * tip, w);
#elif SKIN == 4
  // carapaça: segmentos lisos e brilhantes
  float seg = smoothstep(0.0, 0.3, abs(sin(p.x * 18.0)));
  h = mix(0.5, seg, sk_aa(18.0));
  tone = 0.84 + 0.18 * h;
#elif SKIN == 5
  // pedra: blocos com rachaduras e grão
  vec2 v = sk_vor(p * 7.0);
  float crack = smoothstep(0.0, 0.08, v.y - v.x);
  float grain = mix(0.5, sk_n(p * 26.0), sk_aa(26.0)) * 0.5 + sk_n(p * 9.0) * 0.5;
  h = crack * (0.7 + 0.3 * grain);
  tone = (0.68 + 0.36 * crack) * (0.86 + 0.24 * grain);
#elif SKIN == 6
  // metal: placas com emendas e escovado
  float brush = mix(0.5, sk_n(p * vec3(160.0, 3.0, 160.0)), sk_aa(160.0));
  vec2 v = sk_vor(p * 5.0);
  float seam = smoothstep(0.0, 0.05, v.y - v.x);
  h = seam * (0.85 + 0.15 * brush);
  tone = (0.76 + 0.26 * seam) * (0.93 + 0.12 * brush);
#elif SKIN == 7
  // folha/casca vegetal: nervuras e células
  float vein = (1.0 - smoothstep(0.0, 0.07, abs(sin(p.y * 9.0 + sin(p.x * 7.0) * 1.2 + p.z * 4.0)))) * sk_aa(9.0);
  vec2 v = sk_vor(p * 22.0);
  float cell = mix(0.5, smoothstep(0.0, 0.25, v.y - v.x), sk_aa(22.0));
  h = cell * 0.6 + (1.0 - vein) * 0.4;
  tone = (0.88 + 0.14 * cell) * (1.0 + 0.16 * vein);
#elif SKIN == 8
  // pele lisa e úmida: manchas suaves
  float m = sk_n(p * 7.0) * 0.8 + mix(0.5, sk_n(p * 18.0), sk_aa(18.0)) * 0.2;
  h = m;
  tone = 0.92 + 0.12 * m;
#endif
}
`;

const cache = new Map();

/** Material de pele (shell = camada de fios do pelo, 1..FUR_SHELLS; 0 = a superfície). */
export function skinMaterial(name, shell = 0) {
  const key = `${name}|${shell}`;
  if (cache.has(key)) return cache.get(key);
  const id = SKINS[name] || 8;
  const [rough, metal, bump, rim] = LOOK[name] || LOOK.smooth;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal });
  const k = shell / FUR_SHELLS;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSkinPos;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvSkinPos = position;` + (shell ? `\ntransformed += normalize(objectNormal) * ${(FUR_LEN * k).toFixed(4)};` : ''),
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform mat3 normalMatrix;\n#define SKIN ${id}\n${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float skinH; float skinT;
        sk_skin(vSkinPos, skinH, skinT);
        ${
          shell
            ? `float strand = mix(0.55, sk_n(vSkinPos * vec3(120.0, 36.0, 120.0)), sk_aa(120.0)) * 0.75 + sk_n(vSkinPos * 30.0) * 0.25;
               if (strand < 0.3 + ${(0.62 * k).toFixed(3)}) discard;
               diffuseColor.rgb *= ${(0.72 + 0.4 * k).toFixed(3)} * (0.85 + 0.3 * strand);`
            : `diffuseColor.rgb *= skinT;`
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          // relevo calculado na própria superfície (diferenças no espaço do modelo): sem serrilhado de pixel
          float e = 0.004; float h1; float t1;
          sk_skin(vSkinPos + vec3(e, 0.0, 0.0), h1, t1); float gx = h1 - skinH;
          sk_skin(vSkinPos + vec3(0.0, e, 0.0), h1, t1); float gy = h1 - skinH;
          sk_skin(vSkinPos + vec3(0.0, 0.0, e), h1, t1); float gz = h1 - skinH;
          vec3 g = normalMatrix * (vec3(gx, gy, gz) / e);
          g -= dot(g, normal) * normal;
          normal = normalize(normal - g * ${(bump * 0.012 * (shell ? 0.4 : 1)).toFixed(4)});
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        ${rim ? `totalEmissiveRadiance += diffuseColor.rgb * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5) * ${rim.toFixed(2)};` : ''}`,
      );
  };
  m.customProgramCacheKey = () => `skin-${key}`;
  cache.set(key, m);
  return m;
}

