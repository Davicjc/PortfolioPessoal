// Rosto em 3D feito de partículas, montado a partir da foto (fotos/me/davi.webp), em WebGL2 puro.
// A foto tem fundo branco: o fundo sai por preenchimento a partir das bordas, a profundidade vem de um
// elipsoide por linha (a cabeça é "redonda") mais um pouco da luz da própria foto. Pontos escuros ficam
// maiores, como meio-tom. As partículas chegam espalhadas e se juntam; de tempos em tempos viram o logo D e voltam.
// O ritmo.js limita os quadros se o aparelho não acompanhar.
// Sem WebGL2 fica a foto. Com "reduzir movimento", desenha o rosto pronto, parado.

import { aoMudar, aparelhoFraco } from './ritmo.js';

const caixa = document.querySelector('.rosto-3d');
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

// sem WebGL (ou se der erro) volta a foto de sempre
const semRosto = () => { caixa.classList.remove('rosto-ligado'); caixa.classList.add('rosto-sem'); };
if (caixa) iniciar().then((ok) => { if (ok === false) semRosto(); }).catch(semRosto);

async function iniciar() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
  if (!gl) return false;

  const img = new Image();
  img.decoding = 'async';
  img.src = caixa.dataset.foto;
  await img.decode();

  const celular = matchMedia('(max-width: 820px)').matches;
  const pontos = amostrar(img, celular || aparelhoFraco ? 140 : 210);
  if (!pontos) return false;

  // ---------- shaders ----------
  const vs = `#version 300 es
  in vec3 aAlvo; in vec3 aInicio; in vec2 aInfo; in vec4 aLogo; // info: escuro, semente · logo: posição e se é o ponto verde
  uniform float uTempo, uEntrada, uPx, uLogo, uLinha, uMouseForca;
  // tudo em pixels do canvas (que cobre o topo inteiro): rosto ancorado em uCentro, uUnid px por unidade
  uniform vec2 uTela, uCentro, uMouse; uniform float uUnid;
  // onda quando a foto real aparece: onde (px) e há quanto tempo (s)
  uniform vec2 uOndaPos; uniform float uOnda;
  // linha de D na divisa do topo: altura y, px por unidade do D pequeno, largura de cada trecho, quantos D
  uniform float uLinhaY, uDpx, uSlot, uNumD;
  out float vEscuro; out float vSemente; out float vAlfa; out float vLogo; out float vVerde;
  float suave(float t) { t = clamp(t, 0.0, 1.0); return 1.0 + 2.2 * pow(t - 1.0, 3.0) + 1.2 * pow(t - 1.0, 2.0); }
  void main() {
    float atraso = aInfo.y * 0.55 + (1.0 - aAlvo.y) * 0.12;
    float k = suave((uEntrada - atraso) / 0.9);
    vec3 p = mix(aInicio, aAlvo, k);
    // respiração: cada ponto oscila um pouco
    p += 0.006 * vec3(sin(uTempo * 1.3 + aInfo.y * 40.0), cos(uTempo * 1.1 + aInfo.y * 31.0), sin(uTempo * 0.9 + aInfo.y * 23.0)) * k;
    // desfazendo: na roupa, mais forte nos cantos de baixo, os pontos se soltam, fogem e somem, em ciclo
    float lado = smoothstep(0.3, 0.75, abs(aAlvo.x));
    float zona = smoothstep(-0.5, -0.95, aAlvo.y) * lado;
    // ombros: as beiradas de cima da roupa também se soltam um pouco
    float ombro = smoothstep(0.42, 0.72, abs(aAlvo.x)) * smoothstep(0.02, -0.25, aAlvo.y);
    zona = max(zona, ombro * 0.85);
    float solto = step(1.0 - zona * 0.4, fract(aInfo.y * 7.31)); // poucos pontos, só nos cantos
    float fase = fract(uTempo * (0.05 + 0.06 * fract(aInfo.y * 13.7)) + aInfo.y * 3.17);
    float voo = fase * fase * solto * k;
    float ang = (fract(aInfo.y * 29.3) - 0.5) * 1.6;
    vec3 rumo = normalize(vec3(sign(aAlvo.x + 1e-4) * (0.7 + lado), -0.35 + ang + ombro * 0.55, (fract(aInfo.y * 5.9) - 0.5) * 1.2));
    p += rumo * voo * (0.1 + 0.16 * fract(aInfo.y * 17.1));
    p.y += voo * 0.03 * sin(uTempo * 1.5 + aInfo.y * 50.0);
    // rosto → logo: cada ponto sai na sua hora, faz uma curva e pousa no D
    float m = smoothstep(0.0, 1.0, clamp(uLogo * 1.6 - aInfo.y * 0.6, 0.0, 1.0));
    float giroM = aInfo.y * 6.2832 + uTempo * 0.8;
    vec3 curva = vec3(cos(giroM), sin(giroM), sin(giroM * 1.7)) * sin(m * 3.14159) * (0.25 + 0.3 * fract(aInfo.y * 9.1));
    vec3 pl = aLogo.xyz + 0.004 * vec3(sin(uTempo * 1.7 + aInfo.y * 60.0), cos(uTempo * 1.3 + aInfo.y * 44.0), 0.0);
    p = mix(p, pl, m) + curva;
    // perspectiva → pixels (y para baixo)
    float cam = 3.2;
    float persp = cam / (cam - p.z);
    vec2 px = uCentro + vec2(p.x, -p.y) * persp * uUnid;
    // o cursor afasta os pontos por perto
    vec2 d = (px - uMouse) / uUnid;
    float empurra = uMouseForca * exp(-dot(d, d) / 0.031) * 0.118 * uUnid;
    px += normalize(d + 1e-5) * empurra;
    // a foto aparece e os pontos reagem: um anel sai dela e empurra os pontos de leve, como pedra na água
    if (uOnda >= 0.0 && uOnda < 1.6) {
      vec2 o = (px - uOndaPos) / uUnid;
      float dist = length(o);
      float anel = exp(-pow((dist - uOnda * 1.5) / 0.14, 2.0)) * (1.0 - uOnda / 1.6);
      px += normalize(o + 1e-5) * anel * 0.07 * uUnid;
    }
    // ao rolar: o pó desce e vira a linha de D que divide o topo do resto da página
    float l = smoothstep(0.0, 1.0, clamp(uLinha * 1.7 - fract(aInfo.y * 3.71) * 0.7, 0.0, 1.0));
    bool traco = fract(aInfo.y * 53.3) < 0.28;
    float r = fract(aInfo.y * 91.7);
    vec2 pd;
    float dentro = 0.0;
    if (traco) {
      // fio contínuo de ponta a ponta, cravado na divisa; para um tico antes do pacote e volta um tico depois da curva
      float x = fract(aInfo.y * 37.9 + aInfo.x * 0.13) * uTela.x;
      float loc = (x - (floor(x / uSlot) + 0.5) * uSlot) / uDpx;
      dentro = step(-0.71, loc) * step(loc, 0.67); // ~4 px de folga antes do pacote e depois da curva
      pd = vec2(x, uLinhaY + (fract(aInfo.y * 7.7) - 0.5) * 0.5 * uPx);
    } else {
      float idx = floor(r * uNumD);
      pd = vec2((idx + 0.5) * uSlot + (aLogo.x - 0.04) * uDpx, uLinhaY - (aLogo.y + 0.08) * uDpx);
    }
    float g = aInfo.y * 6.2832;
    vec2 poeira = vec2(cos(g) * 0.5, 0.35 + 0.65 * abs(sin(g))) * sin(l * 3.14159) * uUnid * (0.3 + 0.4 * fract(aInfo.y * 9.1));
    px = mix(px, pd, l) + poeira;
    // só parte dos pontos fica na linha; o resto se desfaz no caminho
    float fica = traco ? 1.0 - dentro : step(fract(aInfo.y * 71.1), 0.8);
    vec2 tela = px / uTela * 2.0 - 1.0;
    tela.y = -tela.y;
    gl_Position = vec4(tela, 0.0, 1.0);
    float escuro = mix(aInfo.x, 0.5, m);
    float tamanho = mix(mix(1.0, 3.4, pow(escuro, 1.6)) * persp, traco ? 1.7 : 1.2, l);
    gl_PointSize = tamanho * uPx * mix(1.8, 1.0, k);
    vEscuro = mix(escuro, traco ? 0.85 : 0.9, l); vSemente = aInfo.y; vLogo = max(m, l); vVerde = aLogo.w * max(m, l) * (traco ? 0.0 : 1.0);
    // o corpo some suave embaixo, sem corte reto; quem se solta vai sumindo enquanto foge
    float baixo = smoothstep(-1.0, -0.62, aAlvo.y);
    float someVoo = 1.0 - smoothstep(0.05, 0.8, fase) * solto;
    float rostoAlfa = mix(baixo, 1.0, 1.0 - k) * mix(1.0, someVoo, k);
    vAlfa = smoothstep(0.0, 0.25, uEntrada - atraso) * mix(rostoAlfa, 1.0, m);
    vAlfa *= mix(1.0, fica, smoothstep(0.55, 1.0, l)) * (1.0 - (1.0 - fica) * sin(l * 3.14159) * 0.5);
    gl_PointSize *= 1.0 - voo * 0.3 * (1.0 - max(m, l));
  }`;
  const fs = `#version 300 es
  precision mediump float;
  in float vEscuro; in float vSemente; in float vAlfa; in float vLogo; in float vVerde;
  out vec4 cor;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    float a = smoothstep(0.5, 0.36, r) * vAlfa;
    vec3 tinta = vec3(0.122, 0.110, 0.090);
    vec3 verde = vec3(0.118, 0.482, 0.282);
    bool acento = vSemente > 0.965 && vEscuro < 0.6;
    vec3 base = acento ? verde : mix(vec3(0.30, 0.36, 0.31), tinta, smoothstep(0.1, 0.65, vEscuro));
    float alfa = a * mix(0.5, 0.95, vEscuro);
    if (acento) alfa = a;
    // no logo: tinta firme, e o ponto verde (o "pacote") aceso
    base = mix(base, tinta, vLogo * (acento ? 0.0 : 1.0));
    base = mix(base, verde, vVerde);
    alfa = mix(alfa, a * 0.92, vLogo);
    cor = vec4(base * alfa, alfa);
  }`;

  const prog = programa(gl, vs, fs);
  gl.useProgram(prog);
  const n = pontos.alvo.length / 3;
  const buf = (dados, nome, tam) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, nome);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, tam, gl.FLOAT, false, 0, 0);
  };
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  buf(pontos.alvo, 'aAlvo', 3);
  buf(pontos.inicio, 'aInicio', 3);
  buf(pontos.info, 'aInfo', 2);
  buf(pontos.logo, 'aLogo', 4);
  const u = {};
  for (const nome of ['uTempo', 'uEntrada', 'uPx', 'uLogo', 'uLinha', 'uMouseForca', 'uTela', 'uCentro', 'uMouse', 'uUnid', 'uLinhaY', 'uDpx', 'uSlot', 'uNumD', 'uOndaPos', 'uOnda']) u[nome] = gl.getUniformLocation(prog, nome);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  // ---------- pó da foto real: branco e da cor da pele, junta para formar a bolinha e se desfaz ----------
  const vsPo = `#version 300 es
  in vec2 aDisco; in vec3 aCor; in float aSem;
  uniform vec2 uTela, uMini; uniform float uRaio, uForma, uDesfaz, uPx, uTempo;
  out vec3 vCor; out float vA;
  void main() {
    vec2 alvo = uMini + aDisco * uRaio;
    float g = aSem * 6.2832;
    vec2 dir = vec2(cos(g), sin(g));
    vec2 p = alvo; float a = 0.0;
    if (uForma >= 0.0) {
      // chega de longe, cada grão na sua hora, e assenta no círculo
      float k = clamp(uForma * 1.45 - fract(aSem * 7.3) * 0.45, 0.0, 1.0);
      k = 1.0 - pow(1.0 - k, 3.0);
      vec2 longe = alvo + (dir * (1.6 + 2.2 * fract(aSem * 3.1)) + vec2(0.0, 0.8)) * uRaio;
      p = mix(longe, alvo, k);
      a = smoothstep(0.0, 0.35, k) * (1.0 - smoothstep(0.82, 1.0, uForma));
    } else if (uDesfaz >= 0.0) {
      // se solta das bordas para dentro, sobe e se espalha até sumir
      float borda = length(aDisco);
      float k = clamp(uDesfaz * 1.5 - (1.0 - borda) * 0.35 - fract(aSem * 5.7) * 0.15, 0.0, 1.0);
      vec2 voo = (dir * 1.4 + vec2(0.35, -1.6)) * uRaio * k * (0.6 + 0.8 * fract(aSem * 11.3));
      voo += vec2(sin(uTempo * 3.0 + aSem * 40.0), cos(uTempo * 2.6 + aSem * 30.0)) * uRaio * 0.12 * k;
      p = alvo + voo;
      a = smoothstep(0.0, 0.08, uDesfaz) * (1.0 - smoothstep(0.35, 1.0, k));
    }
    vec2 tela = p / uTela * 2.0 - 1.0;
    gl_Position = vec4(tela.x, -tela.y, 0.0, 1.0);
    gl_PointSize = uPx * (2.0 + 1.3 * fract(aSem * 13.1));
    vCor = aCor; vA = a;
  }`;
  const fsPo = `#version 300 es
  precision mediump float;
  in vec3 vCor; in float vA; out vec4 cor;
  void main() {
    float a = smoothstep(0.5, 0.3, length(gl_PointCoord - 0.5)) * vA;
    cor = vec4(vCor * a, a);
  }`;
  const progPo = programa(gl, vsPo, fsPo);
  const po = poDaFoto(img, aparelhoFraco ? 600 : 1100);
  const vaoPo = gl.createVertexArray();
  gl.bindVertexArray(vaoPo);
  for (const [dados, nome, tam] of [[po.disco, 'aDisco', 2], [po.cor, 'aCor', 3], [po.sem, 'aSem', 1]]) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(progPo, nome);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, tam, gl.FLOAT, false, 0, 0);
  }
  const uPo = {};
  for (const nome of ['uTela', 'uMini', 'uRaio', 'uForma', 'uDesfaz', 'uPx', 'uTempo']) uPo[nome] = gl.getUniformLocation(progPo, nome);
  gl.useProgram(prog);
  gl.bindVertexArray(vao);

  // o canvas cobre o topo inteiro: o rosto fica ancorado no lugar da foto e, ao rolar, desce até a divisa
  const hero = caixa.closest('.hero') || caixa;
  // fica no <main>, por cima da borda do topo: o topo corta o que passa dele, e a linha fica metade em cada lado
  canvas.className = 'rosto-tela';
  hero.after(canvas);
  const SOBRA = 48;
  // a foto de verdade inteira, bem pequena e redonda, no canto de baixo à direita do rosto de pixel
  const mini = document.createElement('span');
  mini.className = 'rosto-mini';
  mini.setAttribute('aria-hidden', 'true');
  mini.style.backgroundImage = `url("${caixa.dataset.foto}")`;
  hero.appendChild(mini);
  caixa.classList.add('rosto-ligado');

  // ---------- medidas (só no resize, nunca a cada quadro) ----------
  let largura = 1, altura = 1, px = 1, centro = [0, 0], unid = 1, ptam = 1;
  let linhaY = 0, dpx = 1, slot = 1, numD = 1, rostoCentro = 0;
  const medir = () => {
    const rh = hero.getBoundingClientRect(), rf = caixa.getBoundingClientRect();
    px = Math.min(devicePixelRatio || 1, aparelhoFraco ? 1.25 : 2);
    canvas.style.top = hero.offsetTop + 'px';
    canvas.style.height = rh.height + SOBRA + 'px';
    largura = Math.max(1, Math.round(rh.width * px));
    altura = Math.max(1, Math.round((rh.height + SOBRA) * px));
    canvas.width = largura; canvas.height = altura;
    gl.viewport(0, 0, largura, altura);
    rostoCentro = rf.top + scrollY + rf.height / 2;
    // mesmas proporções de antes: 1 unidade do rosto = 0,76 × 62% da altura da foto
    centro = [(rf.left - rh.left + rf.width / 2) * px, (rf.top - rh.top + rf.height / 2) * px];
    unid = 0.76 * 0.62 * rf.height * px;
    ptam = px * (rf.width * 1.4 > 380 ? 1.15 : 0.95);
    // linha: exatamente na divisa entre o topo e o resto; D de 30 px (26 no celular), espaçados como contas num fio
    const estreito = rh.width < 700;
    dpx = ((estreito ? 26 : 30) / 1.195) * px;
    numD = Math.max(3, Math.round(rh.width / (estreito ? 120 : 175)));
    slot = largura / numD;
    linhaY = rh.height * px;
    // bolinha da foto: no canto de baixo à direita do rosto de pontos
    mini.style.left = (centro[0] + 0.74 * unid) / px + 'px';
    mini.style.top = (centro[1] + 0.9 * unid) / px + 'px';
    ultimoLugar = lugarDoRosto();
    rolar();
  };
  // o rosto pode mudar de lugar sem mudar de tamanho (fonte do título carregando, barra de rolagem…):
  // confere de vez em quando e remede, para o rosto e o D ficarem sempre centrados
  let ultimoLugar = '';
  const lugarDoRosto = () => {
    const rh = hero.getBoundingClientRect(), rf = caixa.getBoundingClientRect();
    return [rf.left - rh.left, rf.top - rh.top, rf.width, rh.width, rh.height].map(Math.round).join();
  };
  setInterval(() => { if (visivel && lugarDoRosto() !== ultimoLugar) medir(); }, 700);
  document.fonts?.ready.then(() => medir());
  addEventListener('load', () => medir());
  // gatilho, não acompanha a rolagem: passou do ponto, o rosto vai inteiro para a divisa sozinho;
  // voltou para antes do ponto, ele volta a ser rosto (com folga entre os dois pontos para não ficar indo e vindo)
  let linha = 0, alvoLinha = 0;
  const rolar = () => {
    // pelo próprio rosto: quando já está meio saindo por cima (15% da tela) vai; desceu abaixo de 27%, volta (igual no celular e no PC)
    const y = rostoCentro - scrollY;
    if (y < innerHeight * 0.15) alvoLinha = 1;
    else if (y > innerHeight * 0.27) alvoLinha = 0;
  };
  addEventListener('scroll', rolar, { passive: true });
  new ResizeObserver(medir).observe(hero);
  new ResizeObserver(medir).observe(caixa);
  medir();

  // ---------- interação ----------
  const mouse = [-1e5, -1e5]; // o rosto fica de frente, sem girar
  let forca = 0, forcaAlvo = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return; // no celular o dedo não mexe nos pontos
    const r = canvas.getBoundingClientRect();
    mouse[0] = (e.clientX - r.left) * px; mouse[1] = (e.clientY - r.top) * px;
    forcaAlvo = Math.hypot(mouse[0] - centro[0], mouse[1] - centro[1]) < unid * 1.8 ? 1 : 0;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { forcaAlvo = 0; });

  let visivel = true;
  new IntersectionObserver((e) => { visivel = e.some((x) => x.isIntersecting); }).observe(canvas);

  let meioQuadro = false;
  aoMudar((nivel) => { meioQuadro = nivel >= 3; });
  const inicio = performance.now();
  const ENTRADA = reduz ? 0 : 3.2;
  // ciclo depois da entrada: rosto 7 s → vira logo (1,8 s) → logo 3 s → volta (1,8 s)
  const logo = (t) => {
    const c = t - 5;
    if (c < 0) return 0;
    const f = c % 13.6;
    if (f < 7) return 0;
    if (f < 8.8) return (f - 7) / 1.8;
    if (f < 11.8) return 1;
    return 1 - (f - 11.8) / 1.8;
  };

  let antes = 0;
  function desenhar(agora) {
    const t = (agora - inicio) / 1000;
    const dt = antes ? Math.min(0.1, (agora - antes) / 1000) : 0;
    antes = agora;
    // a viagem leva ~1,6 s (cada ponto sai na sua hora no shader)
    linha += Math.sign(alvoLinha - linha) * Math.min(Math.abs(alvoLinha - linha), dt / 1.6);
    const entrada = reduz ? 2 : Math.min(2, t / ENTRADA * 1.6);
    forca += (forcaAlvo - forca) * 0.08;

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.uTempo, reduz ? 0 : t);
    gl.uniform1f(u.uEntrada, entrada);
    gl.uniform1f(u.uPx, ptam);
    gl.uniform2f(u.uTela, largura, altura);
    gl.uniform2f(u.uCentro, centro[0], centro[1]);
    gl.uniform1f(u.uUnid, unid);
    gl.uniform2f(u.uMouse, mouse[0], mouse[1]);
    gl.uniform1f(u.uMouseForca, reduz ? 0 : forca * (1 - linha));
    gl.uniform1f(u.uLogo, reduz ? 0 : logo(t));
    gl.uniform1f(u.uLinha, reduz ? 0 : linha);
    gl.uniform1f(u.uLinhaY, linhaY);
    gl.uniform1f(u.uDpx, dpx);
    gl.uniform1f(u.uSlot, slot);
    gl.uniform1f(u.uNumD, numD);
    gl.uniform2f(u.uOndaPos, centro[0] + 0.74 * unid, centro[1] + 0.9 * unid);
    gl.uniform1f(u.uOnda, t - ondaInicio);
    gl.drawArrays(gl.POINTS, 0, n);
    // foto real: aparece (o pó se junta) quando o rosto já se montou e se desfaz em pó antes de virar o D
    const c = t - 5, f = c < 0 ? -1 : c % 13.6;
    const mostra = reduz || (linha === 0 && alvoLinha === 0 && (c < 0 ? t > 4.0 : f < 5.9 && (c < 13.6 || f > 0.8)));
    if (mostra !== miniVisivel) {
      miniVisivel = mostra;
      if (mostra) { formaInicio = t; desfazInicio = -99; ondaInicio = t + FORMA * 0.8; }
      else { desfazInicio = t; formaInicio = -99; }
    }
    if (reduz) { mini.style.opacity = '1'; return; }
    const forma = t - formaInicio < FORMA ? (t - formaInicio) / FORMA : -1;
    const desfaz = t - desfazInicio < DESFAZ ? (t - desfazInicio) / DESFAZ : -1;
    // a foto em si só aparece no fim da junção e some logo no começo do pó
    const op = miniVisivel ? (forma >= 0 ? Math.max(0, (forma - 0.72) / 0.28) : 1) : (desfaz >= 0 ? Math.max(0, 1 - desfaz / 0.18) : 0);
    mini.style.opacity = op.toFixed(3);
    mini.style.transform = `scale(${(0.92 + 0.08 * op).toFixed(3)})`;
    if (forma >= 0 || desfaz >= 0) {
      gl.useProgram(progPo);
      gl.bindVertexArray(vaoPo);
      gl.uniform2f(uPo.uTela, largura, altura);
      gl.uniform2f(uPo.uMini, centro[0] + 0.74 * unid, centro[1] + 0.9 * unid);
      gl.uniform1f(uPo.uRaio, (mini.offsetWidth / 2) * px);
      gl.uniform1f(uPo.uForma, forma);
      gl.uniform1f(uPo.uDesfaz, desfaz);
      gl.uniform1f(uPo.uPx, px);
      gl.uniform1f(uPo.uTempo, t);
      gl.drawArrays(gl.POINTS, 0, po.n);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
    }
  }
  const FORMA = 1.0, DESFAZ = 1.5;
  let miniVisivel = false, ondaInicio = -99, formaInicio = -99, desfazInicio = -99;

  if (reduz) { desenhar(performance.now()); new ResizeObserver(() => requestAnimationFrame(desenhar)).observe(hero); return; }
  let impar = false;
  const laco = (agora) => {
    requestAnimationFrame(laco);
    impar = !impar;
    if (visivel && !(meioQuadro && impar)) desenhar(agora);
  };
  requestAnimationFrame(laco);
}

// ---------- foto → pontos ----------
function amostrar(img, colunas) {
  const linhas = Math.round(colunas * img.naturalHeight / img.naturalWidth);
  const c = document.createElement('canvas');
  c.width = colunas; c.height = linhas;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, colunas, linhas);
  const px = ctx.getImageData(0, 0, colunas, linhas).data;
  const N = colunas * linhas;
  const lum = new Float32Array(N);
  const claro = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    lum[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    claro[i] = lum[i] > 0.9 && sat < 28 ? 1 : 0;
  }
  // fundo = claro e ligado à borda (preenchimento), para não apagar o branco dos olhos
  const fundo = new Uint8Array(N);
  const fila = [];
  for (let x = 0; x < colunas; x++) { fila.push(x, (linhas - 1) * colunas + x); }
  for (let y = 0; y < linhas; y++) { fila.push(y * colunas, y * colunas + colunas - 1); }
  while (fila.length) {
    const i = fila.pop();
    if (fundo[i] || !claro[i]) continue;
    fundo[i] = 1;
    const x = i % colunas, y = (i / colunas) | 0;
    if (x > 0) fila.push(i - 1);
    if (x < colunas - 1) fila.push(i + 1);
    if (y > 0) fila.push(i - colunas);
    if (y < linhas - 1) fila.push(i + colunas);
  }
  // extensão de cada linha (centro e meia largura), suavizada
  const centro = new Float32Array(linhas), meia = new Float32Array(linhas);
  for (let y = 0; y < linhas; y++) {
    let a = -1, b = -1;
    for (let x = 0; x < colunas; x++) if (!fundo[y * colunas + x]) { if (a < 0) a = x; b = x; }
    centro[y] = a < 0 ? colunas / 2 : (a + b) / 2;
    meia[y] = a < 0 ? 0 : (b - a) / 2 + 0.5;
  }
  const suavizar = (v, raio) => { const o = new Float32Array(v.length); for (let i = 0; i < v.length; i++) { let s = 0, q = 0; for (let j = -raio; j <= raio; j++) { const k = i + j; if (k >= 0 && k < v.length && v[k] > 0) { s += v[k]; q++; } } o[i] = q ? s / q : 0; } return o; };
  const meiaS = suavizar(meia, 4), centroS = suavizar(centro, 4);

  // níveis: estica o contraste entre os percentis 4% e 96% do que não é fundo
  const vals = [];
  for (let i = 0; i < N; i++) if (!fundo[i]) vals.push(lum[i]);
  vals.sort((a, b) => a - b);
  const lo = vals[Math.floor(vals.length * 0.04)] ?? 0, hi = vals[Math.floor(vals.length * 0.96)] ?? 1;
  const nivel = (v) => Math.max(0, Math.min(1, (v - lo) / Math.max(0.05, hi - lo)));
  const escala = linhas / 2;
  const alvo = [], inicio = [], info = [];
  let semente = 1337;
  const aleatorio = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
  for (let y = 0; y < linhas; y++) {
    for (let x = 0; x < colunas; x++) {
      const i = y * colunas + x;
      if (fundo[i]) continue;
      let escuro = Math.pow(1 - nivel(lum[i]), 1.1);
      // contorno: perto do fundo o ponto escurece um pouco, para o rosto não se perder no verde
      const x0 = Math.max(0, x - 2), x1 = Math.min(colunas - 1, x + 2), y0 = Math.max(0, y - 2), y1 = Math.min(linhas - 1, y + 2);
      if (fundo[y * colunas + x0] || fundo[y * colunas + x1] || fundo[y0 * colunas + x] || fundo[y1 * colunas + x]) escuro = Math.max(escuro, 0.5);
      // pontilhado: quanto mais escuro, mais chance de virar ponto (os traços do rosto aparecem)
      if (aleatorio() > 0.3 + 0.7 * escuro) continue;
      const jx = (aleatorio() - 0.5) * 0.5, jy = (aleatorio() - 0.5) * 0.5;
      const w = Math.max(1, meiaS[y]);
      const u = Math.max(-1, Math.min(1, (x - centroS[y]) / w));
      const prof = Math.sqrt(Math.max(0, 1 - u * u)) * Math.min(w, colunas * 0.3) / escala;
      const z = prof * 0.85 + (lum[i] - 0.45) * 0.05;
      alvo.push((x + jx - colunas / 2) / escala, -(y + jy - linhas / 2) / escala, z);
      // começo: uma nuvem larga em volta, mais para os lados e para trás
      const ang = aleatorio() * Math.PI * 2, raio = 0.55 + aleatorio() * 0.55, alt = (aleatorio() - 0.5) * 1.9;
      inicio.push(Math.cos(ang) * raio, alt, Math.sin(ang) * raio * 1.4 - 0.4);
      info.push(escuro, aleatorio());
    }
  }
  if (!alvo.length) return null;
  const logo = pontosDoLogo(alvo.length / 3, aleatorio);
  return { alvo: new Float32Array(alvo), inicio: new Float32Array(inicio), info: new Float32Array(info), logo };
}

function programa(gl, vsrc, fsrc) {
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vsrc));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fsrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

// ---------- logo (o D da marca com o ponto verde) → pontos ----------
// Mesmo desenho de brand/d-monograma.svg: haste e curva do D em traço de 9 e o "pacote" (círculo) no meio.
function pontosDoLogo(n, aleatorio) {
  const L = 220, esc = L / 87;
  const c = document.createElement('canvas');
  c.width = L; c.height = L;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(esc, 0, 0, esc, L / 2 - 53 * esc, L / 2 - 50 * esc); // centro do D (53, 50) no meio
  ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000';
  ctx.stroke(new Path2D('M30 39V22H48A28 28 0 0 1 48 78H30V61'));
  ctx.fillStyle = '#f00';
  ctx.beginPath(); ctx.arc(30, 50, 7, 0, Math.PI * 2); ctx.fill();
  const d = ctx.getImageData(0, 0, L, L).data;
  const traco = [], bola = [];
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const i = (y * L + x) * 4;
    if (d[i + 3] < 128) continue;
    (d[i] > 128 ? bola : traco).push(x, y);
  }
  const out = new Float32Array(n * 4);
  // ~9% dos pontos vão para o círculo verde, o resto desenha o D
  for (let i = 0; i < n; i++) {
    const verde = aleatorio() < 0.09 && bola.length;
    const lista = verde ? bola : traco;
    const j = Math.floor(aleatorio() * (lista.length / 2)) * 2;
    const x = lista[j] + aleatorio() - 0.5, y = lista[j + 1] + aleatorio() - 0.5;
    out[i * 4] = (x / L - 0.5) * 1.6 + 0.04; // centro ótico: o pacote pesa à esquerda
    out[i * 4 + 1] = -(y / L - 0.5) * 1.6 - 0.08; // centro ótico do rosto fica mais para baixo
    out[i * 4 + 2] = (aleatorio() - 0.5) * 0.12;
    out[i * 4 + 3] = verde ? 1 : 0;
  }
  return out;
}

// ---------- foto → grãos de pó (posição no círculo e cor: branco e tons de pele da própria foto) ----------
function poDaFoto(img, n) {
  const W = 48, H = Math.round(48 * img.naturalHeight / img.naturalWidth);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  // pele: média dos pixels de meio-tom da região do rosto
  let r = 0, g = 0, b = 0, k = 0;
  for (let y = Math.round(H * 0.12); y < H * 0.32; y++) for (let x = Math.round(W * 0.36); x < W * 0.64; x++) {
    const i = (y * W + x) * 4, l = (d[i] + d[i + 1] + d[i + 2]) / 765;
    if (l > 0.28 && l < 0.85) { r += d[i]; g += d[i + 1]; b += d[i + 2]; k++; }
  }
  const pele = k ? [r / k / 255, g / k / 255, b / k / 255] : [0.72, 0.52, 0.4];
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const disco = new Float32Array(n * 2), cor = new Float32Array(n * 3), sem = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, raio = Math.sqrt(rnd());
    disco[i * 2] = Math.cos(a) * raio; disco[i * 2 + 1] = Math.sin(a) * raio;
    const branco = rnd() < 0.42, v = 0.88 + rnd() * 0.24;
    const base = branco ? [0.98, 0.97, 0.94] : pele.map((x) => Math.min(1, x * v));
    cor.set(base, i * 3);
    sem[i] = rnd();
  }
  return { disco, cor, sem, n };
}
