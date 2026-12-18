// Fonte de assets/v4/cafe3d.js. Gerar: npx esbuild tools/v4/cafe3d/cena.js --bundle --format=esm --minify --alias:three=./assets/v4/vendor/three/build/three.module.js --outfile=assets/v4/cafe3d.js
// Cena 3D do café: um recipiente por dose (xícara, cappuccino, jarra de vidro, garrafa térmica), líquido que reage ao mouse,
// vapor, uma ficha 3D (logo do Pix ou a moeda da rede escolhida) que pula de dentro do café para a mesa e volta mergulhando
// quando troca, e moedas que caem no café.
import * as THREE from 'three';
import { RoomEnvironment } from '../../../assets/v4/vendor/three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from '../../../assets/v4/vendor/three/examples/jsm/loaders/SVGLoader.js';

const V2 = THREE.Vector2, V3 = THREE.Vector3;
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const saida = (t) => 1 - Math.pow(1 - t, 3);
const entra = (t) => t * t * t;
const quica = (t) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

// ---------- cores e materiais ----------
const C = (h) => new THREE.Color(h);
const ESMALTE = C('#1d6a44'), CREME = C('#f2eadc'), BORDA = C('#e7dcc8'), BARRO = C('#b78a62'), FILETE = C('#1d6a44');
const ceramica = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
const esmalteMat = () => new THREE.MeshPhysicalMaterial({ color: ESMALTE, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });

// curva suave por pontos de controle, com pontos igualmente espaçados
const curva = (ctrl, n) => new THREE.SplineCurve(ctrl.map(([x, y]) => new V2(x, y))).getSpacedPoints(n);
// raio de uma lista de pontos (subindo) na altura y
function raioEm(lista, y) {
  for (let i = 1; i < lista.length; i++) {
    const a = lista[i - 1], b = lista[i];
    if ((y >= a.y && y <= b.y) || (y <= a.y && y >= b.y)) { const t = (y - a.y) / ((b.y - a.y) || 1); return lerp(a.x, b.x, t); }
  }
  return lista[lista.length - 1].x;
}
function pinta(geo, pts, corDe) {
  const n = geo.attributes.position.count, cores = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) corDe(k % pts.length, pts[k % pts.length]).toArray(cores, k * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  return geo;
}

// ---------- vaso de cerâmica com parede, borda arredondada e fundo ----------
function vasoCeramica(ctrl, { esp = 0.05, fundo = 0.1, pe = 0.03, fora = ESMALTE, dentro = CREME } = {}) {
  const ext = curva(ctrl, 56);
  const topo = ext[ext.length - 1];
  const pts = [new V2(0, ext[0].y + 0.014), ...ext];
  const iExt = pts.length;
  const cx = topo.x - esp / 2;
  for (let k = 1; k <= 6; k++) { const a = (Math.PI * k) / 7; pts.push(new V2(cx + (Math.cos(a) * esp) / 2, topo.y + Math.sin(a) * esp * 0.55)); }
  const iBoca = pts.length;
  const int = [];
  for (let i = ext.length - 1; i >= 0; i--) {
    const p = ext[i]; if (p.y < fundo) break;
    int.push(new V2(Math.max(0.02, p.x - esp), p.y));
  }
  const ult = int[int.length - 1];
  int.push(new V2(ult.x * 0.75, fundo - 0.012), new V2(ult.x * 0.35, fundo - 0.02), new V2(0, fundo - 0.022));
  pts.push(...int);
  const g = pinta(new THREE.LatheGeometry(pts, 96), pts, (j, p) => {
    if (j === 0) return BARRO;
    if (j < iExt) return p.y < pe ? BARRO : fora.clone().lerp(BORDA, clamp((p.y - (topo.y - 0.05)) / 0.05, 0, 1) * 0.5);
    if (j < iBoca) return BORDA;
    return dentro;
  });
  // raio de dentro na altura y, para o café
  const dentroSobe = int.slice(0, -3).reverse();
  return { geo: g, ext, topo, fundo, raioDentro: (y) => raioEm(dentroSobe, y) - 0.004, yTopoDentro: topo.y };
}

// alça achatada, presa na parede
function alca(ext, y1, y2, sai, grossura = 0.036) {
  const r = (y) => raioEm(ext, y);
  const ym = (y1 + y2) / 2;
  const c = new THREE.CatmullRomCurve3([
    new V3(r(y1) - 0.03, y1, 0),
    new V3(r(y1) + sai * 0.45, y1 + 0.035, 0),
    new V3(r(ym) + sai, ym + 0.02, 0),
    new V3(r(y2) + sai * 0.55, y2 - 0.03, 0),
    new V3(r(y2) - 0.03, y2, 0),
  ], false, 'centripetal');
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 72, grossura, 14, false), esmalteMat());
  m.scale.z = 1.55; m.castShadow = true;
  return m;
}

// ---------- shaders ----------
const RUIDO = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a*rn(p); p = p*2.03 + 1.7; a *= .5; } return s; }
`;
const N_ONDAS = 10;
const ondas = Array.from({ length: N_ONDAS }, () => new THREE.Vector4(0, 0, -99, 0));
const cafeUni = {
  uT: { value: 0 }, uGiro: { value: 0 }, uOndas: { value: ondas }, uBal: { value: new THREE.Vector2() },
  uCafe: { value: C('#24120a') }, uCrema: { value: C('#b5733c') }, uLeite: { value: C('#efe2cc') },
};
const cafeMat = (arte) => new THREE.ShaderMaterial({
  uniforms: { ...cafeUni, uArte: { value: arte } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `
  uniform float uT, uGiro, uArte; uniform vec2 uBal; uniform vec4 uOndas[${N_ONDAS}]; uniform vec3 uCafe, uCrema, uLeite; varying vec2 vUv;
  ${RUIDO}
  void main(){
    vec2 p = vUv*2. - 1.;
    // ondinhas: cada toque do mouse (ou moeda) abre um anel que se espalha e some
    vec2 grad = vec2(0.); float alt = 0.;
    for (int i = 0; i < ${N_ONDAS}; i++) {
      vec4 o = uOndas[i]; float idade = uT - o.z;
      if (idade < 0. || idade > 3.5) continue;
      vec2 dv = p - o.xy; float d = length(dv) + 1e-4; float fr = idade * .42;
      float env = o.w * exp(-idade * 1.3) * exp(-pow((d - fr) * 3.2, 2.));
      float ph = (d - fr) * 24.;
      alt += sin(ph) * env; grad += cos(ph) * env * (dv / d);
    }
    vec2 pp = p + grad * .06 + uBal * .9;
    float r = length(pp); float a = atan(pp.y, pp.x);
    float ang = a + uGiro * (1.15 - r) * 2.2;
    vec2 q = vec2(cos(ang), sin(ang)) * r;
    float f = fbm(q*3.2 + vec2(uT*.04, -uT*.03));
    float crema = smoothstep(.05, 1., r) * .55 + (f - .3) * .7;
    vec3 col = mix(uCafe, uCrema, clamp(crema, 0., 1.));
    vec2 hp = q * 2.9; hp.y = -hp.y + .25;
    float co = hp.x*hp.x + pow(hp.y*1.1 - pow(abs(hp.x), .6667), 2.);
    float arte = (1. - smoothstep(.7, 1.05, co)) * uArte;
    arte *= .7 + .3 * fbm(q*7. + 2.); arte = min(arte, .92);
    col = mix(col, uLeite, arte);
    // luz batendo nas ondas
    vec2 L = normalize(vec2(-.55, .65));
    float lado = dot(grad, L);
    col *= 1. + lado * .75;
    col += pow(max(0., lado), 2.) * .55 * vec3(1., .93, .82);
    col += pow(max(0., 1. - length(p - vec2(-.34, .42)) * 1.7), 5.) * .2;
    // chacoalhar: um lado sobe e pega luz, o outro afunda na sombra
    col *= 1. + dot(p, vec2(-uBal.x, uBal.y)) * 3.2;
    col *= mix(1., .62, smoothstep(.82, 1., length(p)));
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
});
const vaporMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 }, uForca: { value: 0 }, uSem: { value: Math.random() * 10 }, uVento: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `
  uniform float uT, uForca, uSem, uVento; varying vec2 vUv;
  ${RUIDO}
  void main(){
    float y = vUv.y; float t = uT + uSem;
    float x = (vUv.x*2. - 1.) * 2.;
    float ag = abs(uVento);
    x -= uVento * y * y * 2.2;
    t += ag * y * 1.5;
    x += sin(y*5. - t*1.1) * .16 * y + (fbm(vec2(y*2. - t*.25, uSem)) - .5) * .7 * y;
    float n1 = fbm(vec2(x*2.6, y*2.2 - t*.55));
    float n2 = fbm(vec2(x*5.5 + 3., y*4.6 - t*.85));
    float m = smoothstep(.42, .86, n1*.75 + n2*.4);
    m *= 1. - smoothstep(.12 + y*.55, .3 + y*.8, abs(x));
    m *= smoothstep(0., .16, y) * (1. - smoothstep(.5 - ag * .15, 1. - ag * .2, y));
    gl_FragColor = vec4(vec3(.98, .95, .9), m * .5 * uForca);
  }`,
});

// disco de café que acompanha o nível
function liquido(arte) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 72), cafeMat(arte));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1;
  return m;
}

// ---------- bases: pires de porcelana e rodela de madeira ----------
function pires() {
  const ctrl = [[0, 0.016], [0.5, 0.016], [0.56, 0.004], [0.6, 0], [0.68, 0], [0.72, 0.012], [1.05, 0.055], [1.36, 0.11], [1.55, 0.155], [1.62, 0.18]];
  const baixo = ctrl.map(([x, y]) => new V2(x, y));
  const lip = [new V2(1.635, 0.19), new V2(1.63, 0.2), new V2(1.61, 0.203)];
  const cima = curva([[1.6, 0.2], [1.5, 0.18], [1.2, 0.125], [0.9, 0.082], [0.74, 0.07], [0.7, 0.064], [0.66, 0.06]], 24);
  const pts = [...baixo, ...lip, ...cima, new V2(0.4, 0.059), new V2(0, 0.058)];
  const g = pinta(new THREE.LatheGeometry(pts, 128), pts, (j, p) => {
    if (j < baixo.length) return p.y < 0.006 && p.x > 0.55 ? BARRO : CREME.clone().multiplyScalar(0.97);
    if (p.x > 1.585) return FILETE; // filete verde fino na borda
    if (p.x > 1.4 && p.x < 1.43) return FILETE;
    return CREME;
  });
  const m = new THREE.Mesh(g, ceramica());
  m.castShadow = m.receiveShadow = true;
  return { obj: m, topo: 0.058 };
}
function texMadeira() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d'), m = 512;
  const g = x.createRadialGradient(m, m, 0, m, m, 512); g.addColorStop(0, '#9c6a40'); g.addColorStop(0.85, '#7e5130'); g.addColorStop(0.94, '#55341c'); g.addColorStop(1, '#2e1c0f');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let r = 10; r < 470; r += 5 + rnd() * 11) {
    x.beginPath();
    for (let a = 0; a <= 6.3; a += 0.05) {
      const w = r + Math.sin(a * 3 + r * 0.05) * r * 0.025 + Math.sin(a * 7 + r) * 1.6;
      const px = m + Math.cos(a) * w * 1.02, py = m + Math.sin(a) * w;
      a ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.strokeStyle = `rgba(70,38,16,${0.12 + rnd() * 0.22})`; x.lineWidth = 1 + rnd() * 2.2; x.stroke();
  }
  // rachadura e medula
  x.strokeStyle = 'rgba(45,24,10,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(m + 8, m + 4); x.lineTo(m + 150, m + 70); x.lineTo(m + 210, m + 84); x.stroke();
  x.fillStyle = '#6b4022'; x.beginPath(); x.arc(m, m, 7, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// casca do tronco: placas claras em relevo separadas por fissuras escuras; o mesmo desenho serve de relevo (bump)
function texCasca() {
  const W = 512, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const fundo = x.createLinearGradient(0, 0, W, 0);
  fundo.addColorStop(0, '#5e3c22'); fundo.addColorStop(0.5, '#68442a'); fundo.addColorStop(1, '#5e3c22');
  x.fillStyle = fundo; x.fillRect(0, 0, W, H);
  // repete o traço nas bordas para a emenda não aparecer
  const traco = (pts, cor, larg) => {
    for (const dx of [-W, 0, W]) {
      x.strokeStyle = cor; x.lineWidth = larg; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px + dx, py) : x.moveTo(px + dx, py))); x.stroke();
    }
  };
  const fio = (x0, passo, ginga) => { const pts = []; let px = x0; for (let y = -30; y <= H + 30; y += passo) { px += (rnd() - 0.5) * ginga; pts.push([px, y]); } return pts; };
  // placas (cristas claras)
  for (let i = 0; i < 46; i++) traco(fio(rnd() * W, 34, 10), `rgba(150,104,66,${0.2 + rnd() * 0.25})`, 8 + rnd() * 16);
  // fissuras fundas, que às vezes se juntam em diagonal
  for (let i = 0; i < 34; i++) {
    const pts = fio(rnd() * W, 26, 14);
    traco(pts, `rgba(34,18,8,${0.55 + rnd() * 0.3})`, 2 + rnd() * 3.5);
    if (rnd() > 0.5) { const [px, py] = pts[(rnd() * pts.length) | 0]; traco([[px, py], [px + (rnd() - 0.5) * 70, py + 60 + rnd() * 80]], 'rgba(34,18,8,.5)', 2); }
  }
  // rachadinhas na horizontal e um pouco de líquen
  for (let i = 0; i < 40; i++) { const px = rnd() * W, py = rnd() * H; traco([[px, py], [px + 8 + rnd() * 22, py + (rnd() - 0.5) * 6]], 'rgba(30,16,7,.45)', 1.5); }
  for (let i = 0; i < 26; i++) {
    const px = rnd() * W, py = rnd() * H, r = 4 + rnd() * 12;
    x.fillStyle = `rgba(${140 + rnd() * 30},${160 + rnd() * 25},${110 + rnd() * 20},${0.18 + rnd() * 0.2})`;
    x.beginPath(); x.ellipse(px, py, r, r * 0.7, rnd() * 3, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  // na vertical a repetição é espelhada: o desenho de cima não casa com o de baixo e marcaria uma linha no tronco
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(4, 2.2);
  const b = new THREE.CanvasTexture(c); b.wrapS = THREE.RepeatWrapping; b.wrapT = THREE.MirroredRepeatWrapping; b.repeat.copy(t.repeat);
  return { map: t, bump: b };
}
// tubo que afina na ponta, ao longo de uma curva
function galhoGeo(pts, r0, r1, seg = 40) {
  const curva3 = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curva3, seg, 1, 12, false);
  const pos = geo.attributes.position, centro = new V3(), p = new V3();
  for (let i = 0; i <= seg; i++) {
    curva3.getPointAt(i / seg, centro);
    const r = lerp(r0, r1, Math.pow(i / seg, 0.8));
    for (let j = 0; j <= 12; j++) { const k = i * 13 + j; p.fromBufferAttribute(pos, k).sub(centro).multiplyScalar(r).add(centro); pos.setXYZ(k, p.x, p.y, p.z); }
  }
  geo.computeVertexNormals();
  return geo;
}
// folha: duas curvas que se encontram na ponta, com uma dobra leve no meio
function folhaGeo(c = 0.34, l = 0.15) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.quadraticCurveTo(l, c * 0.4, 0, c); sh.quadraticCurveTo(-l, c * 0.4, 0, 0);
  const geo = new THREE.ShapeGeometry(sh, 12), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, -Math.abs(pos.getX(i)) * 0.5);
  geo.computeVertexNormals();
  return geo;
}
// tronco: o tampo com os anéis fica na altura de antes; a casca desce até sair da cena, com um galho de folhas e um toco cortado
function madeira() {
  const TOPO = 0.16, FUNDO = -7, R = 1.5;
  const tex = texCasca();
  const casca = new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bump, bumpScale: 2.2, roughness: 0.92 });
  const topo = new THREE.MeshStandardMaterial({ map: texMadeira(), color: '#cdb9a4', roughness: 0.72 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.08, TOPO - FUNDO, 96, 1), [casca, topo, casca]);
  // a lateral não recebe sombra (o tronco é maior que a área de sombra da luz e marcaria uma linha); só o tampo recebe, para a sombra da caneca
  m.position.y = (TOPO + FUNDO) / 2; m.castShadow = true; m.receiveShadow = false;
  const tampo = new THREE.Mesh(new THREE.CircleGeometry(R, 96).rotateX(-Math.PI / 2), topo);
  tampo.position.y = TOPO + 0.001; tampo.receiveShadow = true;
  const g = new THREE.Group(); g.add(m, tampo);
  // galho saindo pela frente-esquerda e subindo, com um raminho
  const lado = (ang, rr, y) => new V3(Math.cos(ang) * rr, y, Math.sin(ang) * rr);
  const A = 2.15;
  const cascaGalho = casca.clone(); cascaGalho.map = tex.map.clone(); cascaGalho.map.repeat.set(1, 3); cascaGalho.bumpMap = cascaGalho.map;
  const galho = new THREE.Mesh(galhoGeo([lado(A, R - 0.3, -0.62), lado(A, R + 0.3, -0.45), lado(A - 0.06, R + 0.78, -0.08), lado(A - 0.14, R + 0.98, 0.38), lado(A - 0.24, R + 1.02, 0.78)], 0.19, 0.035), cascaGalho);
  const ramo = new THREE.Mesh(galhoGeo([lado(A - 0.05, R + 0.7, -0.14), lado(A + 0.08, R + 1.0, 0.04), lado(A + 0.2, R + 1.3, 0.22)], 0.06, 0.018, 16), cascaGalho);
  galho.castShadow = ramo.castShadow = true;
  g.add(galho, ramo);
  // folhas: verde de folha nova, cada uma balança no seu ritmo
  const verde = new THREE.MeshStandardMaterial({ color: '#6f9a45', roughness: 0.55, side: THREE.DoubleSide });
  const verdeClaro = new THREE.MeshStandardMaterial({ color: '#8fb55a', roughness: 0.55, side: THREE.DoubleSide });
  const folhas = [
    [lado(A - 0.24, R + 1.02, 0.76), 0.15, 0.2, 1.45, verde], [lado(A - 0.24, R + 1.02, 0.76), -0.95, 0.5, 1.2, verdeClaro],
    [lado(A - 0.16, R + 1.0, 0.45), 1.35, -0.3, 1.1, verde], [lado(A + 0.2, R + 1.3, 0.22), 0.6, 0.4, 1.15, verdeClaro],
    [lado(A + 0.2, R + 1.3, 0.22), -0.45, -0.2, 0.95, verde],
  ].map(([p, rz, ry, esc, mat], i) => {
    const pivo = new THREE.Group(); pivo.position.copy(p);
    const f = new THREE.Mesh(folhaGeo(), mat); f.scale.setScalar(esc); f.castShadow = true;
    pivo.add(f); pivo.rotation.set(-0.35, ry + 0.4, rz); pivo.userData = { rz, fase: i * 1.7 };
    g.add(pivo); return pivo;
  });
  // toco de galho cortado do outro lado, mostrando os anéis
  const B = 0.55, toco = new THREE.Group();
  const tocoCorpo = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.34, 32, 1), [casca, topo, casca]);
  tocoCorpo.position.y = 0.17; toco.add(tocoCorpo);
  toco.position.copy(lado(B, R - 0.04, -0.55)); toco.lookAt(lado(B, R + 4, -0.25)); toco.rotateX(Math.PI / 2);
  toco.children[0].castShadow = true; g.add(toco);
  return {
    obj: g, topo: TOPO,
    anima(t) { folhas.forEach((f) => { f.rotation.z = f.userData.rz + Math.sin(t * 1.6 + f.userData.fase) * 0.09; f.rotation.x = -0.35 + Math.sin(t * 1.1 + f.userData.fase) * 0.06; }); },
  };
}

// ---------- recipientes ----------
function xicaraDe(ctrl, op, alcaOp, escBase = 1) {
  const g = new THREE.Group();
  const v = vasoCeramica(ctrl, op);
  const corpo = new THREE.Mesh(v.geo, ceramica()); corpo.castShadow = corpo.receiveShadow = true;
  g.add(corpo, alca(v.ext, ...alcaOp));
  const liq = liquido(op.arte ?? 1); g.add(liq);
  const nivelMax = op.nivel ?? 0.82;
  return {
    g, liq, base: 'pires', arte: op.arte ?? 1, escBase,
    alto: v.topo.y, largura: 1.62 * escBase + 0.12,
    nivel(n) {
      const y = lerp(v.fundo, v.fundo + (v.topo.y - v.fundo) * nivelMax, n);
      liq.position.y = y; liq.userData.r = Math.max(0.02, v.raioDentro(y)); liq.scale.setScalar(liq.userData.r); liq.visible = n > 0.01;
    },
    vapor: () => liq.getWorldPosition(new V3()),
  };
}

function espresso() {
  return xicaraDe([[0.24, 0], [0.28, 0.012], [0.3, 0.05], [0.38, 0.12], [0.44, 0.24], [0.47, 0.38], [0.48, 0.5], [0.5, 0.6]],
    { esp: 0.06, fundo: 0.12, nivel: 0.78, arte: 0 }, [0.48, 0.2, 0.2, 0.032], 0.6);
}
function cappuccino() {
  return xicaraDe([[0.3, 0], [0.34, 0.012], [0.36, 0.05], [0.47, 0.13], [0.6, 0.27], [0.71, 0.45], [0.77, 0.6], [0.8, 0.7]],
    { esp: 0.05, fundo: 0.1, nivel: 0.84, arte: 1 }, [0.58, 0.24, 0.27, 0.038], 0.74);
}

// caneca: alta, creme, com alça grande, apoiada na rodela de madeira (a mesma do coado, sem o coador)
function caneca() {
  const g = new THREE.Group();
  const v = vasoCeramica([[0.4, 0], [0.44, 0.012], [0.46, 0.05], [0.47, 0.35], [0.48, 0.7], [0.49, 0.98]], { esp: 0.05, fundo: 0.1, fora: C('#ece2d0') });
  const corpo = new THREE.Mesh(v.geo, ceramica()); corpo.castShadow = corpo.receiveShadow = true;
  const asa = alca(v.ext, 0.78, 0.24, 0.32, 0.045);
  asa.material = new THREE.MeshPhysicalMaterial({ color: '#ece2d0', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
  const liq = liquido(0);
  g.add(corpo, asa, liq);
  return {
    g, liq, base: 'madeira', arte: 0, alto: v.topo.y, largura: 1.1, escBase: 0.6,
    nivel(n) {
      const y = lerp(v.fundo, v.fundo + (v.topo.y - v.fundo) * 0.84, n);
      liq.position.y = y; liq.userData.r = Math.max(0.02, v.raioDentro(y)); liq.scale.setScalar(liq.userData.r); liq.visible = n > 0.01;
    },
    vapor: () => liq.getWorldPosition(new V3()),
  };
}

// garrafa térmica com a tampa virada de copo, servida ao lado
function garrafa() {
  const g = new THREE.Group();
  const corpoPts = [new V2(0, 0), ...curva([[0.37, 0], [0.41, 0.02], [0.425, 0.08], [0.425, 1.4], [0.41, 1.54], [0.34, 1.65], [0.26, 1.7], [0.23, 1.73]], 40), new V2(0.23, 1.75), new V2(0, 1.75)];
  const corpo = new THREE.Mesh(new THREE.LatheGeometry(corpoPts, 96), new THREE.MeshPhysicalMaterial({ color: ESMALTE, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 }));
  const aco = new THREE.MeshStandardMaterial({ color: '#c9c6bf', metalness: 1, roughness: 0.28 });
  const anel = (y0, y1, r) => {
    const p = [new V2(r - 0.01, y0), new V2(r + 0.012, y0 + 0.01), new V2(r + 0.012, y1 - 0.01), new V2(r - 0.01, y1)];
    return new THREE.Mesh(new THREE.LatheGeometry(p, 96), aco);
  };
  const tampa = new THREE.Mesh(new THREE.LatheGeometry([new V2(0, 1.93), ...curva([[0.18, 1.93], [0.235, 1.9], [0.25, 1.84], [0.25, 1.74]], 12), new V2(0.22, 1.74)], 64),
    new THREE.MeshStandardMaterial({ color: '#23201c', roughness: 0.45 }));
  const garr = new THREE.Group(); garr.add(corpo, anel(0, 0.12, 0.425), anel(1.7, 1.76, 0.245), tampa); garr.position.set(-0.3, 0, -0.08);
  // tampa-copo de aço com café
  const copoV = vasoCeramica([[0.26, 0], [0.28, 0.01], [0.3, 0.06], [0.32, 0.22], [0.34, 0.34]], { esp: 0.025, fundo: 0.04, pe: 0 });
  const copo = new THREE.Mesh(copoV.geo, new THREE.MeshPhysicalMaterial({ color: '#d3d0c9', metalness: 0.9, roughness: 0.26, side: THREE.DoubleSide }));
  const copoG = new THREE.Group(); copoG.add(copo); copoG.position.set(0.5, 0, 0.36);
  const liq = liquido(0); copoG.add(liq);
  [corpo, tampa, copo].forEach((m) => (m.castShadow = m.receiveShadow = true));
  garr.children.forEach((m) => (m.castShadow = true));
  g.add(garr, copoG);
  Object.assign(garr.userData, { k: 26, c: 5.6, a: 0.55 }); Object.assign(copoG.userData, { k: 62, c: 6.5, a: 1.15 });
  return {
    g, liq, base: 'madeira', arte: 0, alto: 1.93, largura: 1.25, escBase: 0.74, pecas: [garr, copoG],
    nivel(n) { const y = lerp(0.05, 0.27, n); liq.position.y = y; liq.userData.r = copoV.raioDentro(y); liq.scale.setScalar(liq.userData.r); liq.visible = n > 0.01; },
    vapor: () => liq.getWorldPosition(new V3()),
  };
}
const FABRICAS = [espresso, cappuccino, caneca, garrafa];
// ---------- moedas ----------
const MOEDAS = {
  pix: { fundo: ['#e6c56d', '#b58a2e'], miolo: ['#e4e6ea', '#9fa4ad'], tinta: '#3c3a36', marca: 'R$' },
  sol: { fundo: ['#3a3b44', '#17171c'], tinta: '#8fe3c7', marca: 'sol' },
  evm: { fundo: ['#e2e5ec', '#9097a6'], tinta: '#2c3040', marca: 'eth' },
  btc: { fundo: ['#f0c15a', '#b97f18'], tinta: '#6b4206', marca: 'btc' },
};
function texturaMoeda(id) {
  const d = MOEDAS[id], c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d'), m = 256;
  const grad = (cores, r0, r1) => { const g = x.createRadialGradient(m - 90, m - 110, r0, m, m, r1); g.addColorStop(0, cores[0]); g.addColorStop(1, cores[1]); return g; };
  x.fillStyle = grad(d.fundo, 10, 270); x.beginPath(); x.arc(m, m, 256, 0, 7); x.fill();
  if (d.miolo) { x.fillStyle = grad(d.miolo, 6, 190); x.beginPath(); x.arc(m, m, 172, 0, 7); x.fill(); }
  // aro com serrilha
  x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 6; x.beginPath(); x.arc(m, m, 226, 0, 7); x.stroke();
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    x.strokeStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.18)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(m + Math.cos(a) * 236, m + Math.sin(a) * 236); x.lineTo(m + Math.cos(a) * 252, m + Math.sin(a) * 252); x.stroke();
  }
  const relevo = (desenha) => {
    x.save(); x.translate(4, 5); x.fillStyle = 'rgba(0,0,0,.35)'; x.strokeStyle = 'rgba(0,0,0,.35)'; desenha(); x.restore();
    x.save(); x.translate(-2, -2); x.fillStyle = 'rgba(255,255,255,.45)'; x.strokeStyle = 'rgba(255,255,255,.45)'; desenha(); x.restore();
    x.fillStyle = d.tinta; x.strokeStyle = d.tinta; desenha();
  };
  if (d.marca === 'R$') relevo(() => { x.font = '800 190px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('R$', m, m + 10); });
  if (d.marca === 'sol') relevo(() => {
    const barra = (y, dir) => { x.beginPath(); const w = 250, h = 46, s = 40 * dir; x.moveTo(m - w / 2 + (dir > 0 ? s : 0), y); x.lineTo(m + w / 2 + (dir > 0 ? 0 : -s), y); x.lineTo(m + w / 2 - (dir > 0 ? s : 0), y + h); x.lineTo(m - w / 2 + (dir > 0 ? 0 : -s), y + h); x.closePath(); x.fill(); };
    barra(m - 122, 1); barra(m - 23, -1); barra(m + 76, 1);
  });
  if (d.marca === 'eth') relevo(() => {
    x.beginPath(); x.moveTo(m, m - 170); x.lineTo(m + 104, m + 8); x.lineTo(m, m + 62); x.lineTo(m - 104, m + 8); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(m, m + 88); x.lineTo(m + 104, m + 32); x.lineTo(m, m + 176); x.lineTo(m - 104, m + 32); x.closePath(); x.fill();
  });
  if (d.marca === 'btc') relevo(() => {
    x.font = '800 260px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.save(); x.translate(m, m + 12); x.rotate(0.24); x.fillText('B', 8, 0);
    x.fillRect(-30, -150, 22, 46); x.fillRect(18, -150, 22, 46); x.fillRect(-30, 104, 22, 46); x.fillRect(18, 104, 22, 46);
    x.restore();
  });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.center.set(0.5, 0.5); tx.rotation = Math.PI / 2;
  return tx;
}
const GEO_MOEDA = new THREE.CylinderGeometry(0.4, 0.4, 0.065, 72, 1).rotateX(Math.PI / 2);
const cacheMat = {};
function matsMoeda(id) {
  if (cacheMat[id]) return cacheMat[id];
  const tx = texturaMoeda(id), d = MOEDAS[id];
  const face = new THREE.MeshStandardMaterial({ map: tx, metalness: 0.82, roughness: 0.34 });
  const lado = new THREE.MeshStandardMaterial({ color: d.fundo[1], metalness: 0.9, roughness: 0.4 });
  return (cacheMat[id] = [lado, face, face]);
}
// ---------- logo do Pix ----------
// símbolo oficial do Pix (Banco Central), extrudado a partir do SVG, na cor da marca
const PIX_D = 'M5.283 18.36a3.505 3.505 0 0 0 2.493-1.032l3.6-3.6a.684.684 0 0 1 .946 0l3.613 3.613a3.504 3.504 0 0 0 2.493 1.032h.71l-4.56 4.56a3.647 3.647 0 0 1-5.156 0L4.85 18.36ZM18.428 5.627a3.505 3.505 0 0 0-2.493 1.032l-3.613 3.614a.67.67 0 0 1-.946 0l-3.6-3.6A3.505 3.505 0 0 0 5.283 5.64h-.434l4.573-4.572a3.646 3.646 0 0 1 5.156 0l4.559 4.559ZM1.068 9.422 3.79 6.699h1.492a2.483 2.483 0 0 1 1.744.722l3.6 3.6a1.73 1.73 0 0 0 2.443 0l3.614-3.613a2.482 2.482 0 0 1 1.744-.723h1.767l2.737 2.737a3.646 3.646 0 0 1 0 5.156l-2.736 2.736h-1.768a2.482 2.482 0 0 1-1.744-.722l-3.613-3.613a1.77 1.77 0 0 0-2.444 0l-3.6 3.6a2.483 2.483 0 0 1-1.744.722H3.791l-2.723-2.723a3.646 3.646 0 0 1 0-5.156';
const PIX_X = 1.3, PIX_Z = 0.35, PIX_ALTO = 1.0, PIX_CONJ = -0.62;
function logoPix() {
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${PIX_D}"/></svg>`);
  const formas = svg.paths.flatMap((p) => SVGLoader.createShapes(p));
  const geo = new THREE.ExtrudeGeometry(formas, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.28, bevelSize: 0.09, bevelSegments: 4, curveSegments: 32 });
  geo.center(); geo.rotateX(Math.PI);
  const s = PIX_ALTO / 23.4; geo.scale(s, s, s); geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: '#179c8e', roughness: 0.32, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  const m = new THREE.Mesh(geo, mat); m.castShadow = true;
  const g = new THREE.Group(); g.add(m); g.userData.malha = m; g.userData.e = 0; g.userData.gira = 0;
  return g;
}
const novaMoeda = (id) => { const m = new THREE.Mesh(GEO_MOEDA, matsMoeda(id)); m.castShadow = true; m.userData.rede = id; return m; };

// ---------- cena ----------
export function iniciar(lugar, op = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  lugar.append(renderer.domElement);

  const cena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.55;
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  const sol = new THREE.DirectionalLight('#ffe6c4', 2.6);
  sol.position.set(-3.2, 6, 3.4); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 5; sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
  Object.assign(sol.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 16 });
  cena.add(sol, new THREE.HemisphereLight('#ffe9cf', '#2a1a10', 0.6));
  const contra = new THREE.DirectionalLight('#f2a55c', 1.4); contra.position.set(4, 2.5, -4); cena.add(contra);

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.42, color: '#0b0503' }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);

  // conjunto: base (pires ou madeira) + recipiente que gira
  const conjunto = new THREE.Group(); cena.add(conjunto);
  const bases = { pires: pires(), madeira: madeira() };
  Object.values(bases).forEach((b) => { b.e = 0; b.s = 0.8; b.obj.visible = false; conjunto.add(b.obj); });
  const balancoG = new THREE.Group(); conjunto.add(balancoG);
  const giro = new THREE.Group(); balancoG.add(giro);
  const modelos = [];
  const pega = (i) => modelos[i] || (modelos[i] = (() => {
    const m = FABRICAS[i](); m.i = i; m.n = 0; m.tn = 1; m.estado = 'fora'; m.t = 0;
    m.g.visible = false; giro.add(m.g); m.nivel(0); return m;
  })());
  const VAPOR = [0.72, 1, 0.95, 0.62];

  const jato = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.046, 1, 14, 1, true).translate(0, -0.5, 0),
    new THREE.MeshStandardMaterial({ color: '#3a1f0f', roughness: 0.15, metalness: 0.1 }));
  jato.visible = false; cena.add(jato);
  const vapores = [0, 1, 2].map((i) => {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.3).translate(0, 1.15, 0), vaporMat());
    v.renderOrder = 5; v.userData.desvio = (i - 1) * 0.12; cena.add(v); return v;
  });
  const gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({ color: '#4a2a14', roughness: 0.2 }), 16);
  gotas.visible = false; gotas.frustumCulled = false; cena.add(gotas);
  const gotasD = Array.from({ length: 16 }, () => ({ p: new V3(), v: new V3() }));

  // fichas: a logo do Pix e uma moeda por rede; só a da vez fica na mesa, as outras moram dentro do café
  const fichas = { pix: logoPix() };
  for (const id of ['sol', 'evm', 'btc']) {
    const g = new THREE.Group(), m = novaMoeda(id); m.scale.setScalar(1.25); g.add(m); g.userData.malha = m; fichas[id] = g;
  }
  const ALTO_FICHA = { pix: PIX_ALTO * 0.5 + 0.05, sol: 0.55, evm: 0.55, btc: 0.55 };
  for (const [id, g] of Object.entries(fichas)) {
    Object.assign(g.userData, { id, estado: 'fora', t: 0, gira: 0, pouso: -1, ini: new V3(), espirrou: false });
    g.visible = false; cena.add(g);
  }
  let modo = op.modo || 'pix', rede = op.rede || 'sol', naMesa = null;
  const fichaDaVez = () => (modo === 'cripto' ? rede : 'pix');

  // estado
  let ativo = pega(op.dose ?? 1);
  ativo.estado = reduz ? 'parado' : 'entrando'; ativo.t = -0.45;
  if (reduz) { ativo.n = 1; ativo.nivel(1); ativo.g.visible = true; }
  const relogio = new THREE.Clock();
  let giroCafe = 0, giroAlvo = 0.2, jatoT = -1, jatoDur = 1;
  const voando = [];
  let arrasto = null, velY = 0, rotY = -0.55;
  const inclina = { x: 0, y: 0 }, olhar = { x: 0, y: 0 };
  let iOnda = 0, ultOnda = { x: 9, y: 9, t: 0 };
  const onda = (x, y, forca) => { ondas[iOnda].set(x, y, cafeUni.uT.value, forca); iOnda = (iOnda + 1) % N_ONDAS; };

  // respingo no café: onda, giro e gotas pulando
  function respingo(forca = 1) {
    const lp = ativo.liq.getWorldPosition(new V3());
    onda(0, 0, 1.8 * forca); giroAlvo += 0.6 * forca;
    gotas.visible = true; gotas.userData.t = 0;
    gotasD.forEach((g) => { g.p.copy(lp); const a = Math.random() * 6.28, s = (0.6 + Math.random() * 0.9) * forca; g.v.set(Math.cos(a) * s * 0.5, (1.5 + Math.random() * 1.3) * Math.sqrt(forca), Math.sin(a) * s * 0.5); });
  }
  function servir(m, dur) { m.nDe = m.n; m.nPara = 1; m.tn = 0; m.dur = dur; jatoT = 0; jatoDur = dur; }

  const api = {
    dose(i) {
      const novo = pega(clamp(i, 0, 3));
      if (novo === ativo) return;
      const velho = ativo; ativo = novo;
      if (reduz) { velho.estado = 'fora'; velho.g.visible = false; ativo.estado = 'parado'; ativo.n = 1; ativo.nivel(1); ativo.g.visible = true; return; }
      velho.estado = 'saindo'; velho.t = 0;
      ativo.estado = 'entrando'; ativo.t = -0.3; ativo.n = 0; ativo.tn = 1; ativo.nivel(0); ativo.servido = false;
    },
    modo(m) { modo = m; },
    rede(id) { rede = id; },
    moeda(id = modo === 'cripto' ? rede : 'pix') {
      const m = novaMoeda(id), f = naMesa && fichas[naMesa];
      const ini = f && f.userData.estado === 'parado' ? f.position.clone() : new V3(0.9, 3.6, 0.4);
      m.position.copy(ini);
      cena.add(m); voando.push({ m, ini, t: 0, dur: reduz ? 0.01 : 0.95 });
    },
  };

  // mouse: arrastar gira, passar por cima do café faz onda, clique mexe o café ou escolhe a moeda
  const ray = new THREE.Raycaster(), ponto = new V2();
  const tela = renderer.domElement;
  tela.style.touchAction = 'pan-y';
  const mira = (e) => {
    const b = tela.getBoundingClientRect();
    ponto.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ponto, cam);
  };
  const noCafe = () => {
    if (!ativo.liq.visible) return null;
    const h = ray.intersectObject(ativo.liq, false)[0];
    if (!h) return null;
    const l = ativo.liq.worldToLocal(h.point.clone());
    return { x: l.x, y: l.y };
  };
  const acerta = () => {
    const f = naMesa && fichas[naMesa];
    if (f && f.userData.estado === 'parado' && ray.intersectObject(f.userData.malha, false)[0]) return { ficha: f };
    const c = noCafe(); if (c) return { cafe: c };
    if (ray.intersectObject(ativo.g, true)[0]) return { vaso: true };
    return null;
  };
  tela.addEventListener('pointerdown', (e) => { arrasto = { x: e.clientX, x0: e.clientX, y0: e.clientY }; tela.setPointerCapture(e.pointerId); });
  tela.addEventListener('pointermove', (e) => {
    const b = tela.getBoundingClientRect();
    mira(e);
    if (arrasto) { const dx = e.clientX - arrasto.x; arrasto.x = e.clientX; velY = dx * 0.012; rotY += velY; return; }
    inclina.x = (e.clientX - b.left) / b.width - 0.5; inclina.y = (e.clientY - b.top) / b.height - 0.5;
    const c = noCafe();
    if (c) {
      const t = cafeUni.uT.value, d = Math.hypot(c.x - ultOnda.x, c.y - ultOnda.y);
      if (d > 0.09 || t - ultOnda.t > 0.18) {
        onda(c.x, c.y, clamp(0.35 + d * 2.2, 0.35, 0.9));
        giroAlvo += Math.min(d, 0.3) * 0.35;
        ultOnda = { x: c.x, y: c.y, t };
      }
    }
    tela.style.cursor = c || acerta() ? 'pointer' : 'grab';
  });
  tela.addEventListener('pointerup', (e) => {
    if (!arrasto) return;
    const parado = Math.hypot(e.clientX - arrasto.x0, e.clientY - arrasto.y0) < 6;
    arrasto = null;
    if (!parado) return;
    mira(e);
    const h = acerta();
    if (h?.ficha) { h.ficha.userData.gira += Math.PI * 2; h.ficha.userData.pouso = 0; api.moeda(h.ficha.userData.id); }
    else if (h?.cafe) { onda(h.cafe.x, h.cafe.y, 1.3); giroAlvo += 1.6; }
    else if (h?.vaso) { onda(0, 0, 0.9); giroAlvo += 2.2; }
  });
  tela.addEventListener('pointercancel', () => (arrasto = null));
  tela.addEventListener('pointerleave', () => { inclina.x = inclina.y = 0; });
  // o mouse em qualquer lugar da tela: a xícara se inclina para ele e o movimento vira vento no vapor
  const mouse = { x: 0, y: 0, vx: 0, vy: 0, ult: null, px: -1e4, py: -1e4 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const b = tela.getBoundingClientRect();
    mouse.x = clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1.4, 1.4);
    mouse.y = clamp(((e.clientY - b.top) / b.height) * 2 - 1, -1.4, 1.4);
    mouse.px = e.clientX - b.left; mouse.py = e.clientY - b.top;
    if (mouse.ult) { mouse.vx += (e.clientX - mouse.ult.x) / b.width; mouse.vy += (e.clientY - mouse.ult.y) / b.height; }
    mouse.ult = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = 0; mouse.ult = null; mouse.px = mouse.py = -1e4; });
  const bal = { x: 0, z: 0, vx: 0, vz: 0 }, onda2 = { x: 0, z: 0, vx: 0, vz: 0 };
  let vento = 0;
  const qPai = new THREE.Quaternion(), qQuer = new THREE.Quaternion(), qDeitado = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), eul = new THREE.Euler();

  let aspecto = 1;
  const tam = () => {
    const w = lugar.clientWidth || 1, h = lugar.clientHeight || 1;
    renderer.setSize(w, h, false); aspecto = w / h; cam.aspect = aspecto; cam.updateProjectionMatrix();
  };
  new ResizeObserver(tam).observe(lugar); tam();

  // câmera
  const alvo = new V3(), alvoAgora = new V3(0, 0.7, 0);
  const DIR = new V3(0, 0.6, 1).normalize();
  let distAgora = 9, xConj = PIX_CONJ;
  function enquadra() {
    // a cena abre para caber a xícara (à esquerda) e a ficha na mesa (à direita), igual no Pix e no cripto
    const esq = PIX_CONJ - ativo.largura, dir = PIX_X + PIX_ALTO * 0.62;
    const meiaL = (dir - esq) / 2, cx = (dir + esq) / 2;
    const alto = ativo.alto + (ativo.base === 'madeira' ? 0.16 : 0.06) + 0.95;
    alvo.set(cx, alto * 0.42, 0);
    const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    return Math.max(meiaL / (tv * aspecto), (alto * 0.62) / tv) * 1.4;
  }
  distAgora = enquadra(); alvoAgora.copy(alvo);

  let visivel = true;
  new IntersectionObserver(([e]) => (visivel = e.isIntersecting)).observe(lugar);
  const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(), um = new V3(1, 1, 1), zero = new V3(0.001, 0.001, 0.001);
  const vCam = new V3(), tmp = new V3();

  function quadro() {
    requestAnimationFrame(quadro);
    const dt = Math.min(relogio.getDelta(), 0.05);
    if (!visivel || document.hidden) return;
    const t = relogio.elapsedTime;
    cafeUni.uT.value = t;

    // bases: só a do recipiente ativo fica
    for (const [nome, b] of Object.entries(bases)) {
      const quer = nome === ativo.base ? 1 : 0;
      b.e = reduz ? quer : lerp(b.e, quer, 1 - Math.exp(-dt * 7));
      b.obj.visible = b.e > 0.01;
      if (quer) b.s = b.e < 0.02 ? ativo.escBase : lerp(b.s, ativo.escBase, 1 - Math.exp(-dt * 6));
      b.obj.scale.set(lerp(0.6, 1, b.e) * b.s, Math.max(0.001, b.e), lerp(0.6, 1, b.e) * b.s);
      if (b.obj.visible && !reduz) b.anima?.(t);
    }

    // recipientes entrando e saindo
    for (const m of modelos) {
      if (!m) continue;
      const yBase = bases[m.base].topo * bases[m.base].e;
      if (m.estado === 'entrando') {
        m.t += dt / 0.85;
        const u = clamp(m.t, 0, 1);
        m.g.visible = m.t > 0; m.g.scale.setScalar(1);
        m.g.position.y = yBase + (1 - quica(u)) * 2.8;
        if (u > 0.8 && !m.servido) { m.servido = true; servir(m, t < 3 ? 1.3 : 0.9); }
        if (u >= 1) m.estado = 'parado';
      } else if (m.estado === 'saindo') {
        m.t += dt / 0.35;
        const u = clamp(m.t, 0, 1);
        m.g.scale.setScalar(Math.max(0.001, 1 - entra(u)));
        m.g.position.y = yBase - u * 0.1;
        if (u >= 1) { m.estado = 'fora'; m.g.visible = false; }
      } else if (m.estado === 'parado') m.g.position.y = yBase;
      if (m.tn < 1) { m.tn = Math.min(1, m.tn + dt / m.dur); m.n = lerp(m.nDe, m.nPara, saida(m.tn)); m.nivel(m.n); }
    }

    const lp = ativo.liq.getWorldPosition(tmp).clone();

    // jato servindo
    if (jatoT >= 0) {
      jatoT += dt;
      const topo = lp.y + 3.6, fim = jatoT > jatoDur ? clamp((jatoT - jatoDur) / 0.3, 0, 1) : 0;
      const ini = clamp(jatoT / 0.25, 0, 1);
      const yTopo = lerp(topo, lp.y, fim), yBaixo = lerp(topo, lp.y, ini);
      jato.visible = ini > 0 && fim < 1; jato.position.set(lp.x + 0.04, yTopo, lp.z); jato.scale.y = Math.max(0.001, yTopo - yBaixo);
      if (fim >= 1) jatoT = -1;
    }

    // café girando
    giroCafe = lerp(giroCafe, giroAlvo, 0.03); giroAlvo = lerp(giroAlvo, 0, 0.008);
    cafeUni.uGiro.value = giroCafe + Math.sin(t * 0.3) * 0.08;

    // vento: o movimento do mouse empurra o vapor, e chegar perto dele espalha
    {
      const vpT = ativo.vapor().clone().project(cam);
      const b = tela.getBoundingClientRect();
      const sx = (vpT.x * 0.5 + 0.5) * b.width, sy = (-vpT.y * 0.5 + 0.5) * b.height;
      const dx = sx - mouse.px, perto = mouse.py < sy + 30 && mouse.py > sy - b.height * 0.55 ? clamp(1 - Math.abs(dx) / 140, 0, 1) : 0;
      const alvoV = reduz ? 0 : clamp(mouse.vx * 9 - Math.sign(dx || 1) * perto * 0.7, -1.3, 1.3);
      vento = lerp(vento, alvoV, 1 - Math.exp(-dt * 4));
    }
    // vapor
    const vp = ativo.vapor(), ev = VAPOR[ativo.i];
    const forca = (ativo.estado === 'parado' || ativo.estado === 'entrando' ? 1 : 0) * clamp(ativo.n * 1.6 - 0.4, 0, 1) * ev;
    cam.getWorldPosition(vCam);
    vapores.forEach((v, i) => {
      v.material.uniforms.uT.value = t * (reduz ? 0.15 : 1); v.material.uniforms.uVento.value = vento * (1 + i * 0.15);
      v.material.uniforms.uForca.value = lerp(v.material.uniforms.uForca.value, forca, 0.05);
      v.position.set(vp.x + v.userData.desvio * ev, vp.y + 0.02, vp.z - 0.05 + i * 0.03);
      v.scale.set(ev * 1.05, 0.75 + ev * 0.45, 1);
      v.lookAt(vCam.x, v.position.y, vCam.z);
    });

    // girar o recipiente
    if (!arrasto) { velY *= 0.94; rotY += velY; if (!reduz) rotY += Math.sin(t * 0.5) * 0.0006; }
    giro.rotation.y = rotY;

    // balanço: mola amortecida puxando a xícara para o lado do mouse, com empurrão quando ele passa rápido
    const amort = Math.exp(-dt * 7);
    mouse.vx *= amort; mouse.vy *= amort;
    const pede = reduz ? { x: 0, z: 0 } : {
      z: clamp(-mouse.x * 0.045 - mouse.vx * 0.6, -0.075, 0.075),
      x: clamp(mouse.y * 0.03 + mouse.vy * 0.45, -0.055, 0.055),
    };
    const mola = (st, alvo, k, c) => {
      for (const e of ['x', 'z']) { const v = 'v' + e; st[v] += ((alvo[e] - st[e]) * k - st[v] * c) * dt; st[e] += st[v] * dt; }
    };
    const yb = bases[ativo.base].topo * bases[ativo.base].e;
    balancoG.position.y = yb; giro.position.y = -yb;
    let fonte = bal; const vAntes = { x: bal.vx, z: bal.vz };
    if (ativo.pecas) {
      // cada peça balança sozinha, apoiada na própria base (a inclinação vem do mundo, então desfaz o giro do arrasto)
      balancoG.rotation.set(0, 0, 0);
      const cs = Math.cos(rotY), sn = Math.sin(rotY);
      ativo.pecas.forEach((p) => {
        const st = p.userData.bal || (p.userData.bal = { x: 0, z: 0, vx: 0, vz: 0 });
        const a = p.userData.a ?? 1;
        if (p === ativo.pecas[ativo.pecas.length - 1]) { fonte = st; vAntes.x = st.vx; vAntes.z = st.vz; }
        mola(st, { x: (pede.x * cs - pede.z * sn) * a, z: (pede.x * sn + pede.z * cs) * a }, p.userData.k ?? 46, p.userData.c ?? 7.5);
        p.rotation.x = st.x; p.rotation.z = st.z;
      });
    } else {
      mola(bal, pede, 46, 7.5);
      balancoG.rotation.set(bal.x, 0, bal.z);
    }
    // o líquido fica nivelado, mas atrasa e chacoalha quando a xícara acelera
    for (const e of ['x', 'z']) {
      const v = 'v' + e;
      onda2[v] += (-onda2[e] * 58 - onda2[v] * 2.6) * dt - (fonte[v] - vAntes[e]) * 1.15;
      onda2[e] = clamp(onda2[e] + onda2[v] * dt, -0.1, 0.1);
    }
    {
      cafeUni.uBal.value.set(onda2.z - fonte.z, onda2.x - fonte.x);
      const forcaMexe = Math.hypot(onda2.vx, onda2.vz);
      if (forcaMexe > 0.35 && t - ultOnda.t > 0.12) { onda(-onda2.z * 3, onda2.x * 3, clamp(forcaMexe * 0.25, 0.2, 0.8)); ultOnda.t = t; }
    }

    xConj = lerp(xConj, PIX_CONJ, reduz ? 1 : 0.07); conjunto.position.x = xConj;

    // fichas: a da vez pula de dentro do café, faz um arco e pousa na mesa com um amassadinho;
    // ao trocar, a que está na mesa pula de volta e mergulha no café, e a nova sai logo depois
    {
      const quer = fichaDaVez(), atual = naMesa && fichas[naMesa];
      const cafePronto = ativo.liq.visible && ativo.estado === 'parado' && ativo.n > 0.97 && jatoT < 0;
      if (naMesa !== quer && atual && (atual.userData.estado === 'parado' || atual.userData.estado === 'entrando')) {
        const u = atual.userData; u.estado = 'voltando'; u.t = 0; u.ini.copy(atual.position); u.espirrou = false;
      }
      const livre = !atual || atual.userData.estado === 'fora' || (atual.userData.estado === 'voltando' && atual.userData.t > 0.62);
      if (naMesa !== quer && livre && cafePronto) {
        naMesa = quer; const f = fichas[quer], u = f.userData;
        u.estado = reduz ? 'parado' : 'entrando'; u.t = 0; u.espirrou = false; u.pouso = -1; f.visible = true;
      }
    }
    const fundo = lp.clone(); fundo.y -= 0.2;
    const arco = (a, b, k, alt, out) => {
      const pico = a.clone().lerp(b, 0.5); pico.y = Math.max(a.y, b.y) + alt;
      const i = 1 - k; return out.set(0, 0, 0).addScaledVector(a, i * i).addScaledVector(pico, 2 * i * k).addScaledVector(b, k * k);
    };
    const sway = reduz ? -0.3 : Math.sin(t * 0.7) * 0.42 - 0.28;
    for (const f of Object.values(fichas)) {
      const u = f.userData;
      if (u.estado === 'fora') continue;
      const casa = new V3(PIX_X, ALTO_FICHA[u.id] + (reduz ? 0 : 0.06 + Math.sin(t * 1.3 + 1) * 0.03), PIX_Z);
      let sx = 1, sy = 1, giroExtra = 0;
      if (u.estado === 'entrando') {
        u.t += dt / 1.05; const k = clamp(u.t, 0, 1);
        arco(fundo, casa, saida(k * 0.85) / saida(0.85), 1.35, f.position);
        if (!u.espirrou && k > 0.05) { u.espirrou = true; respingo(0.75); }
        const cresce = lerp(0.18, 1, saida(clamp(k / 0.4, 0, 1)));
        const estica = Math.sin(clamp(k / 0.45, 0, 1) * Math.PI) * 0.28;
        sx = cresce * (1 - estica * 0.45); sy = cresce * (1 + estica);
        giroExtra = -(1 - saida(k)) * Math.PI * 2;
        if (k >= 1) { u.estado = 'parado'; u.pouso = 0; }
      } else if (u.estado === 'parado') {
        f.position.lerp(casa, reduz ? 1 : 0.2);
      } else if (u.estado === 'voltando') {
        u.t += dt / 0.8; const k = clamp(u.t, 0, 1);
        arco(u.ini, fundo, entra(k) * 0.35 + k * 0.65, 1.2, f.position);
        const some = 1 - 0.82 * entra(clamp((k - 0.62) / 0.38, 0, 1));
        const estica = clamp((k - 0.45) / 0.55, 0, 1) * 0.3;
        const agacha = Math.sin(clamp(k / 0.18, 0, 1) * Math.PI) * 0.18;
        sx = some * (1 - estica * 0.4 + agacha * 0.6); sy = some * (1 + estica - agacha);
        giroExtra = saida(k) * Math.PI * 2;
        if (k > 0.9 && !u.espirrou) { u.espirrou = true; respingo(1); }
        if (k >= 1) { u.estado = 'fora'; f.visible = false; continue; }
      }
      // pouso: amassa e desamassa como gelatina
      if (u.pouso >= 0) {
        u.pouso += dt; const q = Math.exp(-u.pouso * 5.5) * Math.sin(u.pouso * 17);
        sx *= 1 + q * 0.16; sy *= 1 - q * 0.22;
        if (u.pouso > 1.4) u.pouso = -1;
      }
      f.scale.set(Math.max(0.001, sx), Math.max(0.001, sy), Math.max(0.001, sx));
      const alvoY = u.gira + sway + giroExtra;
      f.rotation.y = u.estado === 'parado' ? lerp(f.rotation.y, alvoY, reduz ? 1 : 0.07) : alvoY;
      f.rotation.x = lerp(f.rotation.x, reduz ? 0 : olhar.y * 0.15 - (u.estado === 'parado' ? 0 : 0.25), 0.12);
    }

    // moedas caindo no café
    for (let k = voando.length - 1; k >= 0; k--) {
      const v = voando[k]; v.t += dt / v.dur; const u = clamp(v.t, 0, 1);
      const fim = lp.clone(); fim.y += 0.05;
      const meio = v.ini.clone().lerp(fim, 0.5); meio.y = Math.max(v.ini.y, fim.y) + 1.1;
      const a = v.ini.clone().lerp(meio, u), b = meio.clone().lerp(fim, u);
      v.m.position.copy(a.lerp(b, u * u));
      v.m.rotation.x += dt * 9; v.m.rotation.y += dt * 4;
      v.m.scale.setScalar(lerp(1, 0.45, u));
      if (u >= 1) { cena.remove(v.m); voando.splice(k, 1); respingo(1); }
    }
    if (gotas.visible) {
      gotas.userData.t += dt;
      gotasD.forEach((g, i) => {
        g.v.y -= 9 * dt; g.p.addScaledVector(g.v, dt);
        mat4.compose(g.p, q, g.p.y > lp.y - 0.02 ? um : zero); gotas.setMatrixAt(i, mat4);
      });
      gotas.instanceMatrix.needsUpdate = true;
      if (gotas.userData.t > 1.2) gotas.visible = false;
    }

    // câmera suave, com um paralaxe leve e amortecido
    const d = enquadra();
    distAgora = lerp(distAgora, d, reduz ? 1 : 0.05); alvoAgora.lerp(alvo, reduz ? 1 : 0.05);
    const k = 1 - Math.exp(-dt * 1.6);
    olhar.x = lerp(olhar.x, inclina.x, k); olhar.y = lerp(olhar.y, inclina.y, k);
    const dir = DIR.clone().applyAxisAngle(new V3(0, 1, 0), reduz ? 0 : olhar.x * 0.2);
    dir.y += reduz ? 0 : -olhar.y * 0.1;
    cam.position.copy(alvoAgora).addScaledVector(dir.normalize(), distAgora);
    cam.lookAt(alvoAgora);

    renderer.render(cena, cam);
  }
  quadro();
  return api;
}
