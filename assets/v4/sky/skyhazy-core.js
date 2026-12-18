import * as THREE from '../vendor/three/build/three.module.js';
import { OrbitControls } from '../vendor/three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from '../vendor/three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from '../vendor/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/examples/jsm/postprocessing/OutputPass.js';

/**
 * Skyhazy 3D Core — "Astrolábio de Bruma"
 * Modelo 3D escultural e interativo criado para a IA Skyhazy.
 * Arquitetura reutilizável: funciona em tela cheia (estúdio) ou modo compacto (avatar).
 * Cópia do davicjc.com: os estados idle, listening, thinking e speaking usam a paleta verde do site.
 */

const STATE_PRESETS = {
  idle: {
    coreDeep: new THREE.Color('#04251A'),
    coreA: new THREE.Color('#0E8A55'),
    coreB: new THREE.Color('#34D399'),
    coreHot: new THREE.Color('#DCFCE7'),
    filament: new THREE.Color('#4ADE80'),
    hazeA: new THREE.Color('#0B6B45'),
    hazeB: new THREE.Color('#2DD4A0'),
    ringSpeed: 0.95,
    noiseSpeed: 0.42,
    noiseAmp: 0.075,
    pulseFreq: 1.15,
    hazeOpacity: 0.52,
    bladeSpread: 1.0,
    alignFront: 0.0,
    bloomStrength: 0.28,
    satSpeed: 0.55,
    waveGain: 0.14,
  },
  listening: {
    coreDeep: new THREE.Color('#032A24'),
    coreA: new THREE.Color('#0D9488'),
    coreB: new THREE.Color('#5EEAD4'),
    coreHot: new THREE.Color('#E6FFFA'),
    filament: new THREE.Color('#5EEAD4'),
    hazeA: new THREE.Color('#0F766E'),
    hazeB: new THREE.Color('#2DD4BF'),
    ringSpeed: 0.65,
    noiseSpeed: 0.72,
    noiseAmp: 0.06,
    pulseFreq: 2.1,
    hazeOpacity: 0.58,
    bladeSpread: 0.93,
    alignFront: 0.85,
    bloomStrength: 0.3,
    satSpeed: 0.85,
    waveGain: 0.58,
  },
  thinking: {
    coreDeep: new THREE.Color('#0B2A12'),
    coreA: new THREE.Color('#15803D'),
    coreB: new THREE.Color('#A3E635'),
    coreHot: new THREE.Color('#F7FEE7'),
    filament: new THREE.Color('#BEF264'),
    hazeA: new THREE.Color('#3F7F1A'),
    hazeB: new THREE.Color('#84CC16'),
    ringSpeed: 3.0,
    noiseSpeed: 1.5,
    noiseAmp: 0.092,
    pulseFreq: 3.4,
    hazeOpacity: 0.64,
    bladeSpread: 0.97,
    alignFront: 0.15,
    bloomStrength: 0.34,
    satSpeed: 2.35,
    waveGain: 0.42,
  },
  speaking: {
    coreDeep: new THREE.Color('#032417'),
    coreA: new THREE.Color('#059669'),
    coreB: new THREE.Color('#22E58B'),
    coreHot: new THREE.Color('#D8FDE9'),
    filament: new THREE.Color('#34D399'),
    hazeA: new THREE.Color('#047857'),
    hazeB: new THREE.Color('#10D981'),
    ringSpeed: 1.4,
    noiseSpeed: 1.0,
    noiseAmp: 0.086,
    pulseFreq: 2.8,
    hazeOpacity: 0.6,
    bladeSpread: 1.06,
    alignFront: 0.42,
    bloomStrength: 0.32,
    satSpeed: 1.15,
    waveGain: 1.0,
  },
  alert: {
    coreDeep: new THREE.Color('#3A120A'),
    coreA: new THREE.Color('#D97706'),
    coreB: new THREE.Color('#F87171'),
    coreHot: new THREE.Color('#FEF3C7'),
    filament: new THREE.Color('#FBBF24'),
    hazeA: new THREE.Color('#B45309'),
    hazeB: new THREE.Color('#F87171'),
    ringSpeed: 1.9,
    noiseSpeed: 1.25,
    noiseAmp: 0.085,
    pulseFreq: 4.2,
    hazeOpacity: 0.58,
    bladeSpread: 1.04,
    alignFront: 0.3,
    bloomStrength: 0.34,
    satSpeed: 1.5,
    waveGain: 0.65,
  },
  danger: {
    coreDeep: new THREE.Color('#2B0305'),
    coreA: new THREE.Color('#DC1424'),
    coreB: new THREE.Color('#FF2A3C'),
    coreHot: new THREE.Color('#FFD1D6'),
    filament: new THREE.Color('#FF3B4E'),
    hazeA: new THREE.Color('#8B0F1A'),
    hazeB: new THREE.Color('#EF233C'),
    ringSpeed: 2.45,
    noiseSpeed: 1.55,
    noiseAmp: 0.086,
    pulseFreq: 4.8,
    hazeOpacity: 0.64,
    bladeSpread: 1.07,
    alignFront: 0.45,
    bloomStrength: 0.38,
    satSpeed: 1.9,
    waveGain: 0.85,
  },
  warning: {
    coreDeep: new THREE.Color('#3A1D06'),
    coreA: new THREE.Color('#D97706'),
    coreB: new THREE.Color('#FBBF24'),
    coreHot: new THREE.Color('#FEF3C7'),
    filament: new THREE.Color('#FCD34D'),
    hazeA: new THREE.Color('#B45309'),
    hazeB: new THREE.Color('#F59E0B'),
    ringSpeed: 1.75,
    noiseSpeed: 1.1,
    noiseAmp: 0.095,
    pulseFreq: 3.1,
    hazeOpacity: 0.58,
    bladeSpread: 1.03,
    alignFront: 0.35,
    bloomStrength: 0.33,
    satSpeed: 1.35,
    waveGain: 0.62,
  },
  success: {
    coreDeep: new THREE.Color('#032417'),
    coreA: new THREE.Color('#059669'),
    coreB: new THREE.Color('#22E58B'),
    coreHot: new THREE.Color('#D8FDE9'),
    filament: new THREE.Color('#34D399'),
    hazeA: new THREE.Color('#047857'),
    hazeB: new THREE.Color('#10D981'),
    ringSpeed: 1.15,
    noiseSpeed: 0.72,
    noiseAmp: 0.08,
    pulseFreq: 1.85,
    hazeOpacity: 0.56,
    bladeSpread: 1.04,
    alignFront: 0.4,
    bloomStrength: 0.31,
    satSpeed: 0.95,
    waveGain: 0.68,
  },
  excited: {
    coreDeep: new THREE.Color('#2E0938'),
    coreA: new THREE.Color('#C026D3'),
    coreB: new THREE.Color('#F472B6'),
    coreHot: new THREE.Color('#FCE7F3'),
    filament: new THREE.Color('#F0ABFC'),
    hazeA: new THREE.Color('#9333EA'),
    hazeB: new THREE.Color('#EC4899'),
    ringSpeed: 2.1,
    noiseSpeed: 1.25,
    noiseAmp: 0.1,
    pulseFreq: 3.2,
    hazeOpacity: 0.62,
    bladeSpread: 1.08,
    alignFront: 0.48,
    bloomStrength: 0.36,
    satSpeed: 1.65,
    waveGain: 0.92,
  },
  curious: {
    coreDeep: new THREE.Color('#062834'),
    coreA: new THREE.Color('#0891B2'),
    coreB: new THREE.Color('#2DD4BF'),
    coreHot: new THREE.Color('#CCFBF1'),
    filament: new THREE.Color('#5EEAD4'),
    hazeA: new THREE.Color('#0E7490'),
    hazeB: new THREE.Color('#14B8A6'),
    ringSpeed: 1.55,
    noiseSpeed: 0.95,
    noiseAmp: 0.088,
    pulseFreq: 2.3,
    hazeOpacity: 0.57,
    bladeSpread: 1.0,
    alignFront: 0.55,
    bloomStrength: 0.31,
    satSpeed: 1.25,
    waveGain: 0.66,
  },
};

// --- GLSL Noise Helpers (Simplex 3D) ---
const SIMPLEX_GLSL = /* glsl */ `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

float snoise(vec3 v){
  const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
  const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy) );
  vec3 x0 = v - i + dot(i, C.xxx) ;
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min( g.xyz, l.zxy );
  vec3 i2 = max( g.xyz, l.zxy );
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0 );
  vec4 p = permute( permute( permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
  float n_ = 1.0/7.0;
  vec3  ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_ );
  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4( x.xy, y.xy );
  vec4 b1 = vec4( x.zw, y.zw );
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
  vec3 p0 = vec3(a0.xy,h.x);
  vec3 p1 = vec3(a0.zw,h.y);
  vec3 p2 = vec3(a1.xy,h.z);
  vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
}

float fbm(vec3 p) {
  float value = 0.0;
  float amp = 0.52;
  for (int i = 0; i < 4; i++) {
    value += amp * snoise(p);
    p = p * 2.04 + vec3(13.7, -7.1, 4.3);
    amp *= 0.48;
  }
  return value;
}
`;

// --- Inner Atmospheric Plasma Core Shader ---
const CORE_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uNoiseAmp;
uniform float uAudio;
varying vec3 vNormal;
varying vec3 vViewPos;
varying float vDisp;
varying vec3 vLocalPos;

${SIMPLEX_GLSL}

void main() {
  vLocalPos = position;
  vec3 nPos = normalize(position);
  float n1 = snoise(nPos * 2.1 + vec3(uTime * 0.45, -uTime * 0.32, uTime * 0.25));
  float n2 = snoise(nPos * 4.4 - vec3(uTime * 0.65, uTime * 0.4, -uTime * 0.3));
  float harmonic = sin(nPos.y * 5.0 - uTime * 3.0) * 0.032 * uAudio;
  float disp = (n1 * 0.65 + n2 * 0.35) * (uNoiseAmp + uAudio * 0.045) + harmonic;
  vDisp = n1 * 0.6 + n2 * 0.4;

  vec3 displaced = position + normal * disp;
  vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
  vViewPos = -mvPos.xyz;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPos;
}
`;

const CORE_FRAGMENT = /* glsl */ `
uniform vec3 uColorDeep;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorHot;
uniform float uTime;
uniform float uAudio;
uniform float uLightMode;
varying vec3 vNormal;
varying vec3 vViewPos;
varying float vDisp;
varying vec3 vLocalPos;

${SIMPLEX_GLSL}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vViewPos);
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 2.4);

  vec3 dir = normalize(vLocalPos);
  float swirl = fbm(dir * 2.8 + vec3(uTime * 0.22, -uTime * 0.18, uTime * 0.14));
  float veins = abs(fbm(dir * 4.2 - vec3(0.0, uTime * 0.32, uTime * 0.2)));
  float filamentRidge = smoothstep(0.66, 0.94, 1.0 - veins * 2.4);

  // Rich high-contrast atmospheric orb: abyssal indigo depths -> electric violet -> luminous cyan rim & neural veins
  vec3 col = mix(uColorDeep, uColorA, smoothstep(-0.45, 0.45, swirl + vDisp * 0.65));
  col = mix(col, uColorB, clamp(fresnel * 1.15 + filamentRidge * 0.72, 0.0, 1.0));

  // Focused inner starlight glow at center + hot energy veins (never washed-out white)
  float starCore = pow(ndotv, 4.2) * (0.48 + uAudio * 0.32);
  col = mix(col, uColorHot, clamp(starCore + filamentRidge * 0.38, 0.0, 0.85));

  // Subtle contour luminance ripples
  float strata = 0.5 + 0.5 * sin(vLocalPos.y * 13.0 + swirl * 5.0 - uTime * 1.4);
  col += uColorB * pow(strata, 3.0) * 0.18 * (1.0 - uLightMode * 0.35);

  float intensity = mix(1.08, 0.94, uLightMode);
  gl_FragColor = vec4(col * intensity, 1.0);
}
`;

// --- Faceted Obsidian-Quartz Crystal Shell Shader (crisp prism facets without milky whiteout) ---
const SHELL_VERTEX = /* glsl */ `
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying vec3 vLocalPos;

void main() {
  vLocalPos = position;
  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
  vViewDir = normalize(-mvPos.xyz);
  vWorldNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPos;
}
`;

const SHELL_FRAGMENT = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uLightMode;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
varying vec3 vLocalPos;

void main() {
  // Flat faceted normal via screen-space derivatives for crisp diamond planes
  vec3 fN = normalize(cross(dFdx(vViewDir), dFdy(vViewDir)));
  vec3 V = normalize(vViewDir);
  float ndotv = clamp(abs(dot(fN, V)), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 2.2);

  // Specular glint from studio key light
  vec3 L1 = normalize(vec3(0.55, 0.72, 0.65));
  vec3 L2 = normalize(vec3(-0.7, 0.25, -0.45));
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  float spec1 = pow(max(dot(fN, H1), 0.0), 42.0);
  float spec2 = pow(max(dot(fN, H2), 0.0), 24.0);

  vec3 tint = mix(uColorA, uColorB, 0.35 + 0.65 * fresnel);
  vec3 col = tint * (0.32 + fresnel * 0.95) + vec3(0.92, 0.97, 1.0) * spec1 * 0.75 + uColorB * spec2 * 0.45;

  float alpha = clamp(0.06 + fresnel * 0.34 + spec1 * 0.42 + spec2 * 0.16, 0.0, 0.68);
  alpha *= mix(1.0, 0.78, uLightMode);
  gl_FragColor = vec4(col, alpha);
}
`;

// --- Volumetric Haze Ribbon Shader ("Hazy" signature) ---
const HAZE_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uPhase;
uniform float uAudio;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vec3 pos = position;
  float wave = sin(uv.x * 12.56637 + uTime * 1.15 + uPhase) * (0.045 + uAudio * 0.04);
  float flutter = cos(uv.x * 18.84955 - uTime * 0.85 + uPhase * 1.7) * 0.025;
  pos += normal * (wave + flutter);
  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  vViewDir = normalize(-mvPos.xyz);
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPos;
}
`;

const HAZE_FRAGMENT = /* glsl */ `
uniform vec3 uHazeA;
uniform vec3 uHazeB;
uniform float uTime;
uniform float uOpacity;
uniform float uPhase;
uniform float uLightMode;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;

${SIMPLEX_GLSL}

void main() {
  // Seamless loop along X (angle around ribbon)
  float angle = vUv.x * 6.2831853;
  vec3 sampleP = vec3(cos(angle) * 1.4, sin(angle) * 1.4, vUv.y * 2.4);
  float flow = fbm(sampleP + vec3(uTime * 0.22, -uTime * 0.15, uPhase));
  float wisps = fbm(sampleP * 2.1 - vec3(uTime * 0.35, uTime * 0.2, -uPhase));

  // Soft edges across ribbon width so it reads as pure mist, never plastic
  float edgeY = sin(vUv.y * 3.14159265);
  edgeY = pow(clamp(edgeY, 0.0, 1.0), 1.65);

  // Soft grazing fade so ribbons never show hard polygon edges
  float viewFade = smoothstep(0.05, 0.55, abs(dot(normalize(vNormal), normalize(vViewDir))));

  float density = smoothstep(-0.32, 0.55, flow * 0.65 + wisps * 0.55);
  float alpha = density * edgeY * (0.35 + 0.65 * viewFade) * uOpacity;

  vec3 col = mix(uHazeA, uHazeB, smoothstep(-0.2, 0.55, wisps + vUv.y * 0.35 - 0.15));
  col *= mix(1.35, 0.85, uLightMode);

  if (alpha < 0.008) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

// --- Star Dust / Orbital Micro-Particles Shader ---
const DUST_VERTEX = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uPixelRatio;
uniform float uAudio;
varying float vAlpha;
varying float vMix;

void main() {
  vec3 pos = position;
  float drift = sin(uTime * 0.55 + aPhase) * 0.06;
  pos.y += drift;
  pos *= 1.0 + uAudio * 0.055 * sin(aPhase * 2.0 + uTime * 2.0);

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPos;
  float twinkle = 0.55 + 0.45 * sin(uTime * 1.7 + aPhase * 3.1);
  vAlpha = twinkle;
  vMix = fract(aPhase * 0.3183);
  gl_PointSize = aSize * uPixelRatio * (18.0 / -mvPos.z);
}
`;

const DUST_FRAGMENT = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uLightMode;
varying float vAlpha;
varying float vMix;

void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  if (d > 0.5) discard;
  float soft = pow(1.0 - d * 2.0, 2.2);
  vec3 col = mix(uColorA, uColorB, vMix);
  col = mix(col, vec3(1.0), soft * 0.45 * (1.0 - uLightMode));
  float alpha = soft * vAlpha * mix(0.82, 0.58, uLightMode);
  gl_FragColor = vec4(col, alpha);
}
`;

/**
 * Builds a beveled sculpted partial arc ("Horizon Blade") — NOT a generic full torus.
 * Profile is chamfered so light catches every metallic ridge cleanly.
 */
function createSculptedArcGeometry({
  radius,
  radialWidth,
  thickness,
  arcAngle,
  startAngle = 0,
  segments = 72,
}) {
  const halfW = radialWidth * 0.5;
  const halfT = thickness * 0.5;
  const bevel = Math.min(halfW, halfT) * 0.36;

  // 8-point chamfered cross-section in (r, y)
  const profile = [
    [-halfW + bevel, -halfT],
    [halfW - bevel, -halfT],
    [halfW, -halfT + bevel],
    [halfW, halfT - bevel],
    [halfW - bevel, halfT],
    [-halfW + bevel, halfT],
    [-halfW, halfT - bevel],
    [-halfW, -halfT + bevel],
  ];

  const pLen = profile.length;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const ang = startAngle + t * arcAngle;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);

    // Taper smoothly at the two tips so the blade looks aerodynamic and machined
    const tipFade = Math.sin(t * Math.PI);
    const taper = 0.28 + 0.72 * Math.pow(tipFade, 0.32);

    for (let j = 0; j < pLen; j++) {
      const dr = profile[j][0] * taper;
      const dy = profile[j][1] * (0.45 + 0.55 * taper);
      const r = radius + dr;
      positions.push(cos * r, dy, sin * r);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < pLen; j++) {
      const nextJ = (j + 1) % pLen;
      const a = i * pLen + j;
      const b = (i + 1) * pLen + j;
      const c = (i + 1) * pLen + nextJ;
      const d = i * pLen + nextJ;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Cap start and end tips cleanly
  const startCenterIdx = positions.length / 3;
  positions.push(Math.cos(startAngle) * radius, 0, Math.sin(startAngle) * radius);
  for (let j = 0; j < pLen; j++) {
    const nextJ = (j + 1) % pLen;
    indices.push(startCenterIdx, nextJ, j);
  }

  const endAngle = startAngle + arcAngle;
  const endCenterIdx = positions.length / 3;
  positions.push(Math.cos(endAngle) * radius, 0, Math.sin(endAngle) * radius);
  const lastRingOffset = segments * pLen;
  for (let j = 0; j < pLen; j++) {
    const nextJ = (j + 1) % pLen;
    indices.push(endCenterIdx, lastRingOffset + j, lastRingOffset + nextJ);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a twisted atmospheric ribbon surface around the core for the volumetric haze shader.
 */
function createHazeRibbonGeometry({
  radius,
  width,
  twistTurns = 1.0,
  verticalWave = 0.24,
  uSegs = 128,
  vSegs = 12,
}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    const theta = u * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    const centerY = Math.sin(theta * 2.0) * verticalWave;
    const twist = theta * twistTurns;

    // Tangent / Radial / Up basis
    const radial = new THREE.Vector3(cosT, 0, sinT);
    const up = new THREE.Vector3(0, 1, 0);

    // Rotated ribbon width vector in radial-up plane
    const dir = new THREE.Vector3()
      .addScaledVector(up, Math.cos(twist))
      .addScaledVector(radial, Math.sin(twist));

    for (let j = 0; j <= vSegs; j++) {
      const v = j / vSegs;
      const offset = (v - 0.5) * width;
      const px = cosT * radius + dir.x * offset;
      const py = centerY + dir.y * offset;
      const pz = sinT * radius + dir.z * offset;
      positions.push(px, py, pz);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * (vSegs + 1) + j;
      const b = (i + 1) * (vSegs + 1) + j;
      const c = (i + 1) * (vSegs + 1) + (j + 1);
      const d = i * (vSegs + 1) + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

const SKYHAZY_BINARY_SIG =
  '01110011 01101011 01111001 01101000 01100001 01111010 01111001 00100000 ' +
  '01100010 01111001 00100000 01100100 01100001 01110110 01101001 01100011 ' +
  '01101010 01100011';

/**
 * Generates a subtle high-DPI laser-engraved binary band texture.
 * Invisible at casual glance, legible when zooming in close to the inner astrolabe collar.
 */
function createBinaryEngravingTexture(binaryStr, lightMode = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Fine hairline border tracks
  ctx.strokeStyle = lightMode ? 'rgba(75, 63, 168, 0.28)' : 'rgba(125, 211, 252, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(canvas.width, 18);
  ctx.moveTo(0, 110);
  ctx.lineTo(canvas.width, 110);
  ctx.stroke();

  // Crisp micro-engraved monospace binary repeating cleanly twice around 360 deg
  ctx.font = '600 28px "JetBrains Mono", Consolas, monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = lightMode ? 'rgba(38, 32, 102, 0.88)' : 'rgba(165, 224, 255, 0.82)';

  const text = `${binaryStr}   ·   `;
  const measured = ctx.measureText(text).width;
  const xStart = Math.max(0, (canvas.width - measured) * 0.5);
  ctx.fillText(text, xStart, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the 3D physical 144-bit binary collar (18 bytes x 8 bits):
 * bit '1' = tall precision notch, bit '0' = subtle short dot-notch, spaced by byte.
 */
function createPhysicalBinaryRing({ radius, binaryStr, matOne, matZero }) {
  const group = new THREE.Group();
  group.name = 'SignatureRing_Binary144';
  group.userData = { signature: binaryStr };

  const bytes = binaryStr.trim().split(/\s+/);
  const totalSlots = bytes.length * 9; // 8 bits + 1 byte-separator gap
  const geoOne = new THREE.BoxGeometry(0.014, 0.056, 0.012);
  const geoZero = new THREE.BoxGeometry(0.014, 0.018, 0.012);

  let slot = 0;
  for (let b = 0; b < bytes.length; b++) {
    const bits = bytes[b];
    for (let i = 0; i < bits.length; i++) {
      const bit = bits[i];
      const ang = (slot / totalSlots) * Math.PI * 2;
      const notch = new THREE.Mesh(bit === '1' ? geoOne : geoZero, bit === '1' ? matOne : matZero);
      notch.position.set(Math.cos(ang) * radius, 0, Math.sin(ang) * radius);
      notch.rotation.y = -ang;
      group.add(notch);
      slot++;
    }
    slot++; // clean gap between bytes so it can actually be decoded visually
  }
  return group;
}

/**
 * Builds a thin curved luminous filament along the inner rim of an arc.
 */
function createArcFilamentGeometry({ radius, arcAngle, startAngle = 0, tubeRadius = 0.011, segments = 64 }) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const ang = startAngle + t * arcAngle;
    pts.push(new THREE.Vector3(Math.cos(ang) * radius, 0, Math.sin(ang) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segments, tubeRadius, 8, false);
}

export function createSkyhazyCore(container, options = {}) {
  const {
    theme: initialTheme = 'dark',
    state: initialState = 'idle',
    interactive = true,
    compact = false,
    cameraZ = null,
    reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  } = options;

  let currentState = STATE_PRESETS[initialState] ? initialState : 'idle';
  let currentTheme = initialTheme === 'light' ? 'light' : 'dark';
  let externalAudio = 0;
  let useExternalAudio = false;
  let isDisposed = false;
  let isPaused = false;

  // --- Renderer ---
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  // --- Scene & Camera ---
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  const baseCamZ = typeof cameraZ === 'number' ? cameraZ : (compact ? 6.0 : 7.55);
  camera.position.set(0, 0.75, baseCamZ);

  // --- Studio Environment Reflections ---
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  // --- Postprocessing (restrained bloom for crisp elegance) ---
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.28, 0.42, 0.84);
  composer.addPass(bloomPass);
  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // --- Lights ---
  const ambientLight = new THREE.AmbientLight('#8A94C8', 0.45);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight('#E6EEFF', 2.4);
  keyLight.position.set(4.5, 5.5, 5.0);
  scene.add(keyLight);

  const rimCyan = new THREE.DirectionalLight('#38BDF8', 2.1);
  rimCyan.position.set(-5.0, 2.0, -3.5);
  scene.add(rimCyan);

  const fillViolet = new THREE.PointLight('#6355D8', 3.4, 14, 1.5);
  fillViolet.position.set(0.0, -2.6, 2.2);
  scene.add(fillViolet);

  const coreLight = new THREE.PointLight('#6C8CFF', 4.5, 8, 1.6);
  coreLight.position.set(0, 0, 0);
  scene.add(coreLight);

  // --- Controls ---
  let controls = null;
  if (interactive) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 2.05;
    controls.maxDistance = 10.5;
    controls.rotateSpeed = 0.7;
  }

  // --- Root Entity Group ---
  const skyhazyRoot = new THREE.Group();
  skyhazyRoot.name = 'SkyhazyCore';
  skyhazyRoot.userData = { signature: SKYHAZY_BINARY_SIG };
  scene.add(skyhazyRoot);

  // 1) INNER KINETIC PLASMA CORE (Organic morphing heart)
  const coreUniforms = {
    uTime: { value: 0 },
    uNoiseAmp: { value: STATE_PRESETS[currentState].noiseAmp },
    uAudio: { value: 0 },
    uColorDeep: { value: STATE_PRESETS[currentState].coreDeep.clone() },
    uColorA: { value: STATE_PRESETS[currentState].coreA.clone() },
    uColorB: { value: STATE_PRESETS[currentState].coreB.clone() },
    uColorHot: { value: STATE_PRESETS[currentState].coreHot.clone() },
    uLightMode: { value: currentTheme === 'light' ? 1.0 : 0.0 },
  };

  const innerCoreMat = new THREE.ShaderMaterial({
    uniforms: coreUniforms,
    vertexShader: CORE_VERTEX,
    fragmentShader: CORE_FRAGMENT,
  });
  const innerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 5), innerCoreMat);
  innerCore.name = 'InnerPlasmaHeart';
  skyhazyRoot.add(innerCore);

  // 2) FACETED QUARTZ SHELL (Distinct geometric prism cage over the living plasma core)
  const crystalGeo = new THREE.IcosahedronGeometry(0.94, 1);
  const crystalUniforms = {
    uColorA: { value: STATE_PRESETS[currentState].coreA.clone() },
    uColorB: { value: STATE_PRESETS[currentState].coreB.clone() },
    uLightMode: { value: currentTheme === 'light' ? 1.0 : 0.0 },
  };
  const crystalMat = new THREE.ShaderMaterial({
    uniforms: crystalUniforms,
    vertexShader: SHELL_VERTEX,
    fragmentShader: SHELL_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const crystalShell = new THREE.Mesh(crystalGeo, crystalMat);
  crystalShell.name = 'FacetedQuartzShell';
  skyhazyRoot.add(crystalShell);

  // Ultra-fine platinum/cyan geodesic seams on the crystal
  const crystalEdgesMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#7DD3FC'),
    transparent: true,
    opacity: 0.36,
  });
  const crystalEdges = new THREE.LineSegments(new THREE.EdgesGeometry(crystalGeo, 1), crystalEdgesMat);
  crystalEdges.scale.setScalar(1.003);
  crystalEdges.name = 'CrystalFacetEdges';
  crystalShell.add(crystalEdges);

  // 3) VOLUMETRIC HAZE RIBBONS ("Sky + Hazy" atmospheric signature)
  const hazeGroup = new THREE.Group();
  hazeGroup.name = 'AtmosphericHaze';
  skyhazyRoot.add(hazeGroup);

  const hazeMaterials = [];
  const hazeSpecs = [
    { radius: 1.16, width: 0.42, twistTurns: 1.0, verticalWave: 0.22, rot: [0.35, 0.0, 0.28], phase: 0.0, speed: 0.26 },
    { radius: 1.31, width: 0.36, twistTurns: -1.5, verticalWave: 0.28, rot: [-0.62, 0.5, -0.42], phase: 2.1, speed: -0.21 },
    { radius: 1.44, width: 0.28, twistTurns: 2.0, verticalWave: 0.18, rot: [1.05, -0.35, 0.52], phase: 4.3, speed: 0.17 },
  ];

  const hazeMeshes = hazeSpecs.map((spec, idx) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: spec.phase },
        uAudio: { value: 0 },
        uHazeA: { value: STATE_PRESETS[currentState].hazeA.clone() },
        uHazeB: { value: STATE_PRESETS[currentState].hazeB.clone() },
        uOpacity: { value: STATE_PRESETS[currentState].hazeOpacity },
        uLightMode: { value: currentTheme === 'light' ? 1.0 : 0.0 },
      },
      vertexShader: HAZE_VERTEX,
      fragmentShader: HAZE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: currentTheme === 'light' ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    hazeMaterials.push(mat);

    const mesh = new THREE.Mesh(
      createHazeRibbonGeometry({
        radius: spec.radius,
        width: spec.width,
        twistTurns: spec.twistTurns,
        verticalWave: spec.verticalWave,
      }),
      mat
    );
    mesh.rotation.set(...spec.rot);
    mesh.userData = { baseRot: spec.rot, speed: spec.speed };
    mesh.name = `HazeRibbon_${idx + 1}`;
    hazeGroup.add(mesh);
    return mesh;
  });

  // 4) SCULPTED HORIZON BLADES (Asymmetric Astrolabe Rings — NOT Jarvis closed circles)
  const metalBladeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2B2F4A'),
    metalness: 0.86,
    roughness: 0.24,
    envMapIntensity: 1.75,
  });

  const accentMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3F456B'),
    metalness: 0.9,
    roughness: 0.2,
    envMapIntensity: 1.9,
  });

  const filamentMat = new THREE.MeshStandardMaterial({
    color: STATE_PRESETS[currentState].filament.clone(),
    emissive: STATE_PRESETS[currentState].filament.clone(),
    emissiveIntensity: 1.05,
    roughness: 0.22,
    metalness: 0.15,
  });

  const tickMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#7DD3FC'),
    transparent: true,
    opacity: 0.62,
  });

  const bladeConfigs = [
    {
      name: 'HorizonAstrolabe_Primary',
      radius: 1.62,
      baseTilt: new THREE.Euler(0.38, 0.0, 0.24),
      spinAxis: 'y',
      spinDir: 1.0,
      spinRate: 0.24,
      arcs: [
        { start: 0.18, length: 2.15, width: 0.135, thick: 0.044, hasTicks: true, mat: metalBladeMat },
        { start: 3.42, length: 1.38, width: 0.105, thick: 0.036, hasTicks: false, mat: metalBladeMat },
      ],
    },
    {
      name: 'HorizonAstrolabe_Counter',
      radius: 1.92,
      baseTilt: new THREE.Euler(-0.72, 0.32, -0.34),
      spinAxis: 'y',
      spinDir: -1.0,
      spinRate: 0.18,
      arcs: [
        { start: 0.6, length: 1.72, width: 0.092, thick: 0.034, hasTicks: true, mat: accentMetalMat },
        { start: 2.95, length: 0.82, width: 0.072, thick: 0.028, hasTicks: false, mat: accentMetalMat },
        { start: 4.45, length: 1.12, width: 0.082, thick: 0.03, hasTicks: false, mat: accentMetalMat },
      ],
    },
    {
      name: 'HorizonAstrolabe_Outer',
      radius: 2.22,
      baseTilt: new THREE.Euler(1.12, -0.22, 0.56),
      spinAxis: 'y',
      spinDir: 1.0,
      spinRate: 0.13,
      arcs: [
        { start: 0.0, length: 1.48, width: 0.068, thick: 0.026, hasTicks: true, mat: metalBladeMat },
        { start: 3.14, length: 1.48, width: 0.068, thick: 0.026, hasTicks: false, mat: metalBladeMat },
      ],
    },
  ];

  const bladeAssemblies = bladeConfigs.map((cfg) => {
    const tiltPivot = new THREE.Group();
    tiltPivot.name = `${cfg.name}_Tilt`;
    tiltPivot.rotation.copy(cfg.baseTilt);
    skyhazyRoot.add(tiltPivot);

    const spinner = new THREE.Group();
    spinner.name = cfg.name;
    tiltPivot.add(spinner);

    // Subtle hairline orbital guide track
    const guideGeo = new THREE.TorusGeometry(cfg.radius, 0.0045, 8, 128);
    guideGeo.rotateX(Math.PI / 2);
    const guideMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#6355D8'),
      transparent: true,
      opacity: 0.22,
    });
    const guideMesh = new THREE.Mesh(guideGeo, guideMat);
    guideMesh.name = `${cfg.name}_Guide`;
    spinner.add(guideMesh);

    cfg.arcs.forEach((arc, idx) => {
      const bladeGeo = createSculptedArcGeometry({
        radius: cfg.radius,
        radialWidth: arc.width,
        thickness: arc.thick,
        arcAngle: arc.length,
        startAngle: arc.start,
      });
      const bladeMesh = new THREE.Mesh(bladeGeo, arc.mat);
      bladeMesh.name = `${cfg.name}_Blade_${idx + 1}`;
      spinner.add(bladeMesh);

      // Razor-fine luminous inner rim filament
      const filGeo = createArcFilamentGeometry({
        radius: cfg.radius - arc.width * 0.45,
        arcAngle: arc.length * 0.88,
        startAngle: arc.start + arc.length * 0.06,
        tubeRadius: 0.0058,
      });
      const filMesh = new THREE.Mesh(filGeo, filamentMat);
      filMesh.name = `${cfg.name}_Filament_${idx + 1}`;
      spinner.add(filMesh);

      // Precision telemetry micro-ticks along primary sculpted arcs
      if (arc.hasTicks) {
        const tickCount = 15;
        const tickGeo = new THREE.BoxGeometry(0.048, 0.009, 0.011);
        for (let t = 1; t < tickCount; t++) {
          const frac = t / tickCount;
          const ang = arc.start + frac * arc.length;
          const isMajor = t % 5 === 0;
          const tick = new THREE.Mesh(tickGeo, tickMat);
          const r = cfg.radius + arc.width * 0.56;
          tick.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
          tick.rotation.y = -ang;
          if (isMajor) tick.scale.set(1.65, 1.35, 1.2);
          spinner.add(tick);
        }
      }
    });

    return {
      tiltPivot,
      spinner,
      guideMat,
      baseTilt: cfg.baseTilt.clone(),
      spinDir: cfg.spinDir,
      spinRate: cfg.spinRate,
    };
  });

  // 5) PRISMATIC SATELLITE NODES (4 connections: Memory, House, Network, Comms)
  const satGroup = new THREE.Group();
  satGroup.name = 'ConnectionSatellites';
  skyhazyRoot.add(satGroup);

  const satGeo = new THREE.OctahedronGeometry(0.065, 0);
  satGeo.scale(0.7, 1.65, 0.7);

  const satNodes = [
    { radius: 1.76, inclination: 0.45, phase: 0.2, speed: 0.75 },
    { radius: 2.04, inclination: -0.68, phase: 1.9, speed: -0.58 },
    { radius: 2.34, inclination: 0.92, phase: 3.7, speed: 0.46 },
    { radius: 1.54, inclination: -0.26, phase: 5.1, speed: -0.88 },
  ].map((s, idx) => {
    const node = new THREE.Group();
    node.name = `SatelliteNode_${idx + 1}`;

    const body = new THREE.Mesh(satGeo, accentMetalMat);
    node.add(body);

    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), filamentMat);
    beacon.position.y = 0.09;
    node.add(beacon);

    satGroup.add(node);
    return { node, ...s };
  });

  // 5B) HIDDEN BINARY SIGNATURE COLLAR (144 physical 3D bits + micro laser-engraved band)
  // Subtly integrated into the primary astrolabe tilt plane: looks like precision calibration
  // from afar, reveals "skyhazy by davicjc" in binary when zoomed in close!
  const sigBitOneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#7DD3FC'),
    emissive: new THREE.Color('#38BDF8'),
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.2,
  });
  const sigBitZeroMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#47557A'),
    emissive: new THREE.Color('#3B337A'),
    emissiveIntensity: 0.35,
    roughness: 0.4,
    metalness: 0.7,
  });

  const binaryCollarGroup = new THREE.Group();
  binaryCollarGroup.name = 'HiddenBinarySignatureCollar';
  binaryCollarGroup.userData = { signature: SKYHAZY_BINARY_SIG };

  const physicalBits = createPhysicalBinaryRing({
    radius: 1.49,
    binaryStr: SKYHAZY_BINARY_SIG,
    matOne: sigBitOneMat,
    matZero: sigBitZeroMat,
  });
  binaryCollarGroup.add(physicalBits);

  // Micro laser-engraved cylindrical ribbon right inside the primary horizon blade (r = 1.545)
  let engravingTex = createBinaryEngravingTexture(SKYHAZY_BINARY_SIG, currentTheme === 'light');
  const engravingMat = new THREE.MeshBasicMaterial({
    map: engravingTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const engravingBandGeo = new THREE.CylinderGeometry(1.545, 1.545, 0.092, 128, 1, true);
  const engravingBand = new THREE.Mesh(engravingBandGeo, engravingMat);
  engravingBand.name = 'MicroEngravedBinaryBand';
  engravingBand.userData = { signature: SKYHAZY_BINARY_SIG };
  binaryCollarGroup.add(engravingBand);

  // Attach to the primary astrolabe spinner so it moves naturally with the sculpture
  bladeAssemblies[0].spinner.add(binaryCollarGroup);

  // 6) EQUATORIAL ACOUSTIC SPECTRUM RING (Subtle in idle, expressive when listening/speaking)
  const waveGroup = new THREE.Group();
  waveGroup.name = 'AcousticSpectrumRing';
  skyhazyRoot.add(waveGroup);

  const waveCount = 64;
  const waveBars = [];
  const waveBarGeo = new THREE.BoxGeometry(0.016, 0.08, 0.016);
  const waveBarMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#38BDF8'),
    transparent: true,
    opacity: 0.55,
  });

  for (let i = 0; i < waveCount; i++) {
    const ang = (i / waveCount) * Math.PI * 2;
    const bar = new THREE.Mesh(waveBarGeo, waveBarMat);
    const r = 1.36;
    bar.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
    bar.rotation.y = -ang;
    waveGroup.add(bar);
    waveBars.push({ bar, ang, index: i });
  }
  waveGroup.rotation.x = 0.22;

  // 7) ORBITAL STAR-DUST CONSTELLATION
  const dustCount = compact ? 110 : 240;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSize = new Float32Array(dustCount);
  const dustPhase = new Float32Array(dustCount);

  for (let i = 0; i < dustCount; i++) {
    const r = 1.35 + Math.pow(Math.random(), 0.72) * 2.25;
    const theta = Math.random() * Math.PI * 2;
    const phi = (Math.random() - 0.5) * Math.PI * 0.78;
    dustPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    dustPos[i * 3 + 1] = Math.sin(phi) * r * 0.72;
    dustPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    dustSize[i] = compact ? (1.0 + Math.random() * 1.9) : (1.8 + Math.random() * 4.2);
    dustPhase[i] = Math.random() * Math.PI * 2;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSize, 1));
  dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhase, 1));

  const dustUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uAudio: { value: 0 },
    uColorA: { value: new THREE.Color('#9F94FF') },
    uColorB: { value: new THREE.Color('#5EEAD4') },
    uLightMode: { value: currentTheme === 'light' ? 1.0 : 0.0 },
  };
  const dustMat = new THREE.ShaderMaterial({
    uniforms: dustUniforms,
    vertexShader: DUST_VERTEX,
    fragmentShader: DUST_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: currentTheme === 'light' ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.name = 'StarDustField';
  skyhazyRoot.add(dustPoints);

  // --- Mouse Parallax (subtle head-tracking feel) ---
  const pointerTarget = new THREE.Vector2(0, 0);
  const pointerCurrent = new THREE.Vector2(0, 0);

  function onPointerMove(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerTarget.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerTarget.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  }
  if (interactive) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  // --- Theme Application ---
  function applyTheme(mode) {
    currentTheme = mode === 'light' ? 'light' : 'dark';
    const isLight = currentTheme === 'light';

    coreUniforms.uLightMode.value = isLight ? 1.0 : 0.0;
    crystalUniforms.uLightMode.value = isLight ? 1.0 : 0.0;
    dustUniforms.uLightMode.value = isLight ? 1.0 : 0.0;

    metalBladeMat.color.set(isLight ? '#383C54' : '#2B2F4A');
    accentMetalMat.color.set(isLight ? '#4E5372' : '#40466C');
    const stCol = STATE_PRESETS[currentState] || STATE_PRESETS.idle;
    crystalEdgesMat.color.copy(isLight ? stCol.coreA : stCol.filament);
    crystalEdgesMat.opacity = isLight ? 0.42 : 0.36;
    tickMat.color.copy(isLight ? stCol.coreA : stCol.filament);
    waveBarMat.color.copy(stCol.coreB);
    rimCyan.color.copy(stCol.coreB);
    dustUniforms.uColorA.value.copy(stCol.coreA);
    dustUniforms.uColorB.value.copy(stCol.coreB);
    bladeAssemblies.forEach((b) => b.guideMat.color.copy(stCol.coreA));

    // Update hidden binary engraving contrast per theme
    sigBitOneMat.color.copy(isLight ? stCol.coreA : stCol.filament);
    sigBitOneMat.emissive.copy(isLight ? stCol.coreA : stCol.filament);
    sigBitOneMat.emissiveIntensity = isLight ? 0.45 : 0.95;
    sigBitZeroMat.color.set(isLight ? '#7B809A' : '#47557A');
    const oldTex = engravingTex;
    engravingTex = createBinaryEngravingTexture(SKYHAZY_BINARY_SIG, isLight);
    engravingMat.map = engravingTex;
    engravingMat.opacity = isLight ? 0.46 : 0.34;
    engravingMat.needsUpdate = true;
    oldTex?.dispose();

    hazeMaterials.forEach((mat) => {
      mat.uniforms.uLightMode.value = isLight ? 1.0 : 0.0;
      mat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      mat.needsUpdate = true;
    });

    dustMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    dustMat.needsUpdate = true;

    bloomPass.threshold = isLight ? 0.92 : 0.84;
    renderer.toneMappingExposure = isLight ? 1.0 : 1.04;
  }

  applyTheme(currentTheme);

  // --- Smoothly Interpolated Live Parameters ---
  const live = {
    ringSpeed: STATE_PRESETS[currentState].ringSpeed,
    noiseSpeed: STATE_PRESETS[currentState].noiseSpeed,
    noiseAmp: STATE_PRESETS[currentState].noiseAmp,
    hazeOpacity: STATE_PRESETS[currentState].hazeOpacity,
    bladeSpread: STATE_PRESETS[currentState].bladeSpread,
    alignFront: STATE_PRESETS[currentState].alignFront,
    bloomStrength: STATE_PRESETS[currentState].bloomStrength,
    satSpeed: STATE_PRESETS[currentState].satSpeed,
    waveGain: STATE_PRESETS[currentState].waveGain,
    audio: 0,
  };

  let simTime = 0;
  let noiseClock = 0;
  let satClock = 0;
  let lastNow = performance.now();
  let rafId = 0;

  // --- Resize Handling (auto-frames for both wide desktop and narrow mobile portrait) ---
  function computeIdealZ(aspect) {
    if (aspect >= 1) return baseCamZ;
    return baseCamZ / Math.max(aspect, 0.44) * 0.88;
  }

  let hasCustomCamera = false;
  if (controls) {
    controls.addEventListener('start', () => {
      hasCustomCamera = true;
    });
  }

  function resize() {
    const w = Math.max(container.clientWidth || 320, 1);
    const h = Math.max(container.clientHeight || 320, 1);
    camera.aspect = w / h;
    if (!hasCustomCamera) {
      camera.position.set(0, 0.75, computeIdealZ(camera.aspect));
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    dustUniforms.uPixelRatio.value = renderer.getPixelRatio();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  // --- Main Render Loop ---
  function animate(now) {
    if (isDisposed) return;
    rafId = requestAnimationFrame(animate);

    const rawDt = Math.max(0, Math.min((now - lastNow) / 1000, 0.05));
    lastNow = now;
    if (isPaused) return;

    const motionScale = reducedMotion ? 0.22 : 1.0;
    const dt = rawDt * motionScale;
    simTime += dt;

    const target = STATE_PRESETS[currentState];
    const lerpK = 1 - Math.exp(-rawDt * 5.8);

    // Interpolate colors & numeric dynamics smoothly between states
    coreUniforms.uColorDeep.value.lerp(target.coreDeep, lerpK);
    coreUniforms.uColorA.value.lerp(target.coreA, lerpK);
    coreUniforms.uColorB.value.lerp(target.coreB, lerpK);
    coreUniforms.uColorHot.value.lerp(target.coreHot, lerpK);
    crystalUniforms.uColorA.value.lerp(target.coreA, lerpK);
    crystalUniforms.uColorB.value.lerp(target.coreB, lerpK);
    filamentMat.color.lerp(target.filament, lerpK);
    filamentMat.emissive.lerp(target.filament, lerpK);
    sigBitOneMat.color.lerp(target.filament, lerpK);
    sigBitOneMat.emissive.lerp(target.filament, lerpK);
    waveBarMat.color.lerp(target.coreB, lerpK);
    tickMat.color.lerp(target.filament, lerpK);
    crystalEdgesMat.color.lerp(target.filament, lerpK);
    rimCyan.color.lerp(target.coreB, lerpK);
    dustUniforms.uColorA.value.lerp(target.coreA, lerpK);
    dustUniforms.uColorB.value.lerp(target.coreB, lerpK);
    bladeAssemblies.forEach((b) => b.guideMat.color.lerp(target.coreA, lerpK));
    coreLight.color.lerp(target.coreB, lerpK);
    fillViolet.color.lerp(target.coreA, lerpK);
    ambientLight.color.lerp(target.filament, lerpK * 0.6);

    hazeMaterials.forEach((mat) => {
      mat.uniforms.uHazeA.value.lerp(target.hazeA, lerpK);
      mat.uniforms.uHazeB.value.lerp(target.hazeB, lerpK);
    });

    live.ringSpeed += (target.ringSpeed - live.ringSpeed) * lerpK;
    live.noiseSpeed += (target.noiseSpeed - live.noiseSpeed) * lerpK;
    live.noiseAmp += (target.noiseAmp - live.noiseAmp) * lerpK;
    live.hazeOpacity += (target.hazeOpacity - live.hazeOpacity) * lerpK;
    live.bladeSpread += (target.bladeSpread - live.bladeSpread) * lerpK;
    live.alignFront += (target.alignFront - live.alignFront) * lerpK;
    live.bloomStrength += (target.bloomStrength - live.bloomStrength) * lerpK;
    live.satSpeed += (target.satSpeed - live.satSpeed) * lerpK;
    live.waveGain += (target.waveGain - live.waveGain) * lerpK;

    // Synthesize natural voice modulation when speaking (or use live mic audio!)
    let targetAudio = 0;
    if (useExternalAudio) {
      targetAudio = externalAudio;
    } else if (currentState === 'speaking') {
      const syllable =
        Math.max(0, Math.sin(simTime * 7.8) * 0.5 + 0.5) *
        (0.45 + 0.55 * Math.sin(simTime * 3.1 + 1.2));
      const cadence = 0.5 + 0.5 * Math.sin(simTime * 1.45);
      targetAudio = Math.min(1, syllable * (0.45 + cadence * 0.65));
    } else if (currentState === 'listening') {
      targetAudio = 0.16 + 0.12 * Math.sin(simTime * 2.8);
    } else if (currentState === 'alert' || currentState === 'danger') {
      targetAudio = 0.22 + 0.32 * Math.pow(0.5 + 0.5 * Math.sin(simTime * 5.2), 2.0);
    } else if (currentState === 'warning' || currentState === 'success' || currentState === 'excited' || currentState === 'curious') {
      targetAudio = 0.16 + 0.16 * Math.sin(simTime * 3.4);
    }
    live.audio += (targetAudio - live.audio) * (1 - Math.exp(-rawDt * 12.0));

    noiseClock += dt * live.noiseSpeed;
    satClock += dt * live.satSpeed;

    // 1) Core & Crystal Shell animation
    coreUniforms.uTime.value = noiseClock;
    coreUniforms.uNoiseAmp.value = live.noiseAmp;
    coreUniforms.uAudio.value = live.audio;

    const breathe = 1.0 + Math.sin(simTime * target.pulseFreq) * 0.025 + live.audio * 0.065;
    innerCore.scale.setScalar(breathe);
    innerCore.rotation.y += dt * 0.25;

    crystalShell.rotation.y -= dt * 0.16 * live.ringSpeed * 0.65;
    crystalShell.rotation.x = Math.sin(simTime * 0.42) * 0.18;
    crystalShell.scale.setScalar(1.0 + live.audio * 0.045);

    // 2) Volumetric Haze Ribbons
    hazeMeshes.forEach((mesh, idx) => {
      const mat = hazeMaterials[idx];
      mat.uniforms.uTime.value = simTime * (0.85 + live.noiseSpeed * 0.45);
      mat.uniforms.uOpacity.value = live.hazeOpacity * (currentTheme === 'light' ? 0.72 : 1.0);
      mat.uniforms.uAudio.value = live.audio;
      mesh.rotation.y += dt * mesh.userData.speed * (0.7 + live.ringSpeed * 0.35);
      mesh.rotation.z = mesh.userData.baseRot[2] + Math.sin(simTime * 0.5 + idx) * 0.09;
    });

    // 3) Sculpted Astrolabe Blades
    const spreadScale = live.bladeSpread + live.audio * 0.045;
    bladeAssemblies.forEach((b, idx) => {
      b.spinner.rotation.y += dt * b.spinRate * b.spinDir * live.ringSpeed;
      b.spinner.scale.setScalar(spreadScale);

      // Listening aligns blades gracefully toward viewer; idle drifts organically
      const targetX = THREE.MathUtils.lerp(
        b.baseTilt.x + Math.sin(simTime * 0.35 + idx * 1.4) * 0.08,
        idx === 0 ? 1.38 : b.baseTilt.x * 0.45,
        live.alignFront
      );
      const targetZ = THREE.MathUtils.lerp(
        b.baseTilt.z + Math.cos(simTime * 0.28 + idx) * 0.06,
        0.0,
        live.alignFront * 0.7
      );
      b.tiltPivot.rotation.x += (targetX - b.tiltPivot.rotation.x) * lerpK;
      b.tiltPivot.rotation.z += (targetZ - b.tiltPivot.rotation.z) * lerpK;
    });

    filamentMat.emissiveIntensity = (currentTheme === 'light' ? 0.9 : 1.08) + live.audio * 0.65;

    // 4) Prismatic Satellites
    satNodes.forEach((s) => {
      const a = satClock * s.speed + s.phase;
      const r = s.radius * spreadScale;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = Math.sin(a * 1.0 + s.phase) * Math.sin(s.inclination) * r * 0.65;
      s.node.position.set(x, y, z);
      s.node.lookAt(0, 0, 0);
      s.node.rotateX(Math.PI * 0.5);
    });

    // 5) Acoustic Spectrum Ring
    waveGroup.rotation.y += dt * 0.14;
    const waveAlpha = Math.min(0.85, 0.12 + live.waveGain * 0.45 + live.audio * 0.5);
    waveBarMat.opacity = waveAlpha;
    for (let i = 0; i < waveCount; i++) {
      const item = waveBars[i];
      const ripple =
        Math.sin(item.ang * 5.0 - simTime * 4.5) * 0.5 +
        Math.cos(item.ang * 9.0 + simTime * 6.2) * 0.3 +
        Math.sin(item.ang * 2.0 + simTime * 2.4) * 0.2;
      const amp = Math.max(0.18, 0.25 + Math.abs(ripple) * (live.waveGain * 0.85 + live.audio * 2.4));
      item.bar.scale.y = amp;
    }

    // 6) Star Dust
    dustUniforms.uTime.value = simTime;
    dustUniforms.uAudio.value = live.audio;
    dustPoints.rotation.y += dt * 0.045 * live.ringSpeed * 0.6;

    // 7) Subtle floating & pointer attention
    pointerCurrent.lerp(pointerTarget, 1 - Math.exp(-rawDt * 4.0));
    skyhazyRoot.position.y = Math.sin(simTime * 1.1) * 0.06;
    if (!controls?.enabled) {
      skyhazyRoot.rotation.y = pointerCurrent.x * 0.22;
      skyhazyRoot.rotation.x = -pointerCurrent.y * 0.14;
    } else {
      skyhazyRoot.rotation.y += (pointerCurrent.x * 0.12 - skyhazyRoot.rotation.y) * 0.04;
      skyhazyRoot.rotation.x += (-pointerCurrent.y * 0.08 - skyhazyRoot.rotation.x) * 0.04;
    }

    // Bloom strength calibrated per theme
    bloomPass.strength = live.bloomStrength * (currentTheme === 'light' ? 0.35 : 1.0);

    if (controls) controls.update();
    composer.render();
  }

  rafId = requestAnimationFrame(animate);

  return {
    setState(nextState, opts = {}) {
      if (!STATE_PRESETS[nextState]) return;
      currentState = nextState;
      if (opts && opts.immediate) {
        const t = STATE_PRESETS[nextState];
        coreUniforms.uColorDeep.value.copy(t.coreDeep);
        coreUniforms.uColorA.value.copy(t.coreA);
        coreUniforms.uColorB.value.copy(t.coreB);
        coreUniforms.uColorHot.value.copy(t.coreHot);
        crystalUniforms.uColorA.value.copy(t.coreA);
        crystalUniforms.uColorB.value.copy(t.coreB);
        filamentMat.color.copy(t.filament);
        filamentMat.emissive.copy(t.filament);
        sigBitOneMat.color.copy(t.filament);
        sigBitOneMat.emissive.copy(t.filament);
        waveBarMat.color.copy(t.coreB);
        tickMat.color.copy(t.filament);
        crystalEdgesMat.color.copy(t.filament);
        rimCyan.color.copy(t.coreB);
        dustUniforms.uColorA.value.copy(t.coreA);
        dustUniforms.uColorB.value.copy(t.coreB);
        bladeAssemblies.forEach((b) => b.guideMat.color.copy(t.coreA));
        coreLight.color.copy(t.coreB);
        fillViolet.color.copy(t.coreA);
        ambientLight.color.copy(t.filament);
        hazeMaterials.forEach((mat) => {
          mat.uniforms.uHazeA.value.copy(t.hazeA);
          mat.uniforms.uHazeB.value.copy(t.hazeB);
        });
      }
    },
    getState() {
      return currentState;
    },
    setTheme(nextTheme) {
      applyTheme(nextTheme);
    },
    getTheme() {
      return currentTheme;
    },
    setAudioLevel(level) {
      if (level == null) {
        useExternalAudio = false;
        externalAudio = 0;
      } else {
        useExternalAudio = true;
        externalAudio = Math.max(0, Math.min(1, level));
      }
    },
    resetCamera() {
      hasCustomCamera = false;
      camera.position.set(0, 0.75, computeIdealZ(camera.aspect));
      if (controls) {
        controls.target.set(0, 0, 0);
        controls.update();
      }
    },
    setCamera(x, y, z, tx = 0, ty = 0, tz = 0) {
      hasCustomCamera = true;
      camera.position.set(x, y, z);
      if (controls) {
        controls.target.set(tx, ty, tz);
        controls.update();
      } else {
        camera.lookAt(tx, ty, tz);
      }
    },
    pulse() {
      live.audio = Math.max(live.audio, 0.85);
    },
    setPaused(paused) {
      isPaused = Boolean(paused);
    },
    dispose() {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (interactive) window.removeEventListener('pointermove', onPointerMove);
      controls?.dispose();
      engravingTex?.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
