// Skyhazy: o assistente flutuante do site.
// Modo IA: /api/skyhazy (Worker na Cloudflare com um modelo da NVIDIA; a chave fica só lá), 10 perguntas por visitante por dia.
// Modo local: a busca sem IA de assets/v4/pergunte.js, no próprio navegador. Entra quando a cota acaba ou a IA falha.
// O 3D é o "Astrolábio de Bruma" do Skyhazy (assets/v4/sky/skyhazy-core.js, paleta verde) e só carrega quando o painel abre.
// Voz (desligada por padrão): o Worker gera o áudio com a voz neural pt-BR-AntonioNeural (Azure Speech). Sem ela, só usa a voz
// pelo Piper (voz masculina aberta, roda no aparelho, baixa ~70 MB uma vez); por último, voz masculina do navegador. Onde existe, o microfone dita a pergunta.

const tag = document.querySelector('script[src*="skyhazy.js"]');
const RAIZ = tag?.dataset.raiz ?? '';
const API = /(^|\.)davicjc\.com$/.test(location.hostname) ? '/api/skyhazy' : 'https://davicjc.com/api/skyhazy';
const LIMITE = 10;
const ORBE = new URL('sky/skyhazy-orbe.webp', import.meta.url).href;
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// estado: cota e voz no localStorage (cota por dia), conversa no sessionStorage (segue de uma página para outra)
const hoje = new Date().toISOString().slice(0, 10);
const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
const guardado = ler('skyhazy', {});
const estado = guardado.dia === hoje ? { usadas: guardado.usadas || 0, local: !!guardado.local } : { usadas: 0, local: false };
const salvarEstado = () => { try { localStorage.setItem('skyhazy', JSON.stringify({ dia: hoje, ...estado })); } catch {} };
let vozLigada = ler('skyhazy-voz', false) === true;
let conversa = (() => { try { return JSON.parse(sessionStorage.getItem('skyhazy-conversa') || '[]'); } catch { return []; } })();
const salvarConversa = () => { try { sessionStorage.setItem('skyhazy-conversa', JSON.stringify(conversa.slice(-30))); } catch {} };

const ICONE = {
  fechar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  enviar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  limpar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10.2 10.5v5.5M13.8 10.5v5.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  vozOn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  vozOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
};
const temFala = 'speechSynthesis' in window;
const Reconhecer = window.SpeechRecognition || window.webkitSpeechRecognition;

// ---------- interface ----------
const raiz = document.createElement('div');
raiz.className = 'sky';
raiz.innerHTML = `
  <button class="sky-botao" type="button" aria-expanded="false" aria-controls="sky-painel">
    <img class="sky-orbe" src="${ORBE}" alt="" width="40" height="40" decoding="async"><span class="sky-rotulo">Pergunte ao Skyhazy</span>
  </button>
  <section class="sky-painel" id="sky-painel" role="dialog" aria-modal="false" aria-labelledby="sky-titulo" hidden>
    <header class="sky-palco">
      <div class="sky-3d" aria-hidden="true"><img src="${ORBE}" alt="" width="128" height="128"></div>
      <div class="sky-info">
        <b id="sky-titulo" aria-label="Skyhazy">Sky <span>Hazy</span></b>
        <span class="sky-estado" aria-live="polite"></span>
      </div>
      <div class="sky-acoes">
        <button class="sky-limpar" type="button" aria-label="Limpar a conversa" title="Limpar a conversa">${ICONE.limpar}</button>
        <button class="sky-voz" type="button" aria-pressed="false" title="Ler as respostas em voz alta" hidden>${ICONE.vozOff}</button>
        <button class="sky-fechar" type="button" aria-label="Fechar">${ICONE.fechar}</button>
      </div>
      <span class="sky-cota"></span>
    </header>
    <p class="sky-aviso" hidden></p>
    <div class="sky-conversa" role="log" aria-live="polite"></div>
    <form class="sky-form" autocomplete="off">
      <input id="sky-campo" type="text" maxlength="300" placeholder="Pergunte sobre o Davi…" enterkeyhint="send" aria-label="Sua pergunta">
      <button class="sky-ajuda" type="button" aria-label="Quem é o Skyhazy?" title="Quem é o Skyhazy?">?</button>
      ${Reconhecer ? `<button class="sky-mic" type="button" aria-label="Falar a pergunta" title="Falar a pergunta">${ICONE.mic}</button>` : ''}
      <button class="sky-enviar" type="submit" aria-label="Enviar">${ICONE.enviar}</button>
    </form>
  </section>`;
document.body.append(raiz);

const $ = (s) => raiz.querySelector(s);
const botao = $('.sky-botao');
const painel = $('.sky-painel');
const lista = $('.sky-conversa');
const campo = $('#sky-campo');
const form = $('.sky-form');
const cota = $('.sky-cota');
const aviso = $('.sky-aviso');
const rotuloEstado = $('.sky-estado');
const botaoVoz = $('.sky-voz');
const botaoMic = $('.sky-mic');

// ---------- 3D (Astrolábio de Bruma, verde) ----------
let nucleo = null;
let tentou3d = false;
function iniciar3d() {
  if (tentou3d) return;
  tentou3d = true;
  const palco = $('.sky-3d');
  const teste = document.createElement('canvas');
  if (!(teste.getContext('webgl2') || teste.getContext('webgl'))) return; // fica a imagem parada
  import('./sky/skyhazy-core.js').then(({ createSkyhazyCore }) => {
    nucleo = createSkyhazyCore(palco, { theme: 'dark', compact: false, interactive: false, cameraZ: 8.6, reducedMotion: reduz });
    // câmera deslocada para a direita: o orbe fica à esquerda do palco e o nome à direita
    nucleo.setCamera(3.15, 0.5, 8.6, 3.15, 0, 0);
    palco.classList.add('vivo');
    modo(raiz.dataset.modo || 'pronto');
    if (painel.hidden) nucleo.setPaused?.(true);
  }).catch(() => {});
}
const ESTADOS = { pronto: ['idle', ''], pensando: ['thinking', 'pensando…'], ouvindo: ['listening', 'ouvindo você…'], falando: ['speaking', 'falando…'] };
function modo(nome) {
  const [s3d, texto] = ESTADOS[nome] || ESTADOS.pronto;
  nucleo?.setState(s3d);
  rotuloEstado.textContent = texto;
  raiz.dataset.modo = nome;
}

// ---------- cota e avisos ----------
function mostrarCota() {
  if (estado.local) {
    cota.textContent = 'modo local';
    cota.className = 'sky-cota local';
    cota.title = 'A IA acabou por hoje. Respondendo com a busca do site, sem IA.';
  } else {
    cota.textContent = `IA ${estado.usadas}/${LIMITE}`;
    cota.className = 'sky-cota';
    cota.title = `Perguntas respondidas pela IA hoje: ${estado.usadas} de ${LIMITE}`;
  }
}
function avisar(texto) {
  aviso.textContent = texto;
  aviso.hidden = !texto;
}
function entrarModoLocal(motivo) {
  estado.local = true;
  salvarEstado();
  mostrarCota();
  if (!raiz.dataset.modo || raiz.dataset.modo === 'pronto') modo('pronto');
  avisar(motivo === 'global'
    ? 'A IA atingiu o limite do dia no site. Modo local ativo: respondo com a busca do site, sem IA.'
    : 'Uso da IA bloqueado por excesso de perguntas (10 por dia). Modo local ativo: respondo com a busca do site, sem IA.');
}

const rolar = () => lista.scrollTo({ top: lista.scrollHeight, behavior: reduz ? 'auto' : 'smooth' });
function bolha(quem, html, { selo = '', guardar = true } = {}) {
  const m = document.createElement('div');
  m.className = 'msg ' + quem;
  if (quem === 'voce') m.textContent = html; else m.innerHTML = html + (selo ? `<span class="sky-selo">${selo}</span>` : '');
  lista.append(m);
  if (guardar) { conversa.push({ q: quem, h: quem === 'voce' ? html : m.innerHTML }); salvarConversa(); }
  rolar();
  return m;
}

// ---------- modo local (carrega só quando precisa) ----------
let dadosLocais = null;
let cerebro = null;
const carregarLocal = () => (cerebro ??= Promise.all([
  import(new URL(tag.dataset.motor, location.href).href),
  fetch(tag.dataset.dados).then((r) => r.json()),
]).then(([m, dados]) => { dadosLocais = dados; return m.criar(dados, RAIZ); }));
let ctxLocal = {};
async function respostaLocal(texto) {
  const responder = await carregarLocal();
  const r = responder(texto, ctxLocal) || { html: 'Escreve aí a sua pergunta.' };
  ctxLocal = r.ctx || ctxLocal;
  return r.html;
}

// ---------- quem é o Skyhazy (texto pronto, não gasta pergunta) ----------
const SOBRE_MIM = /^(quem (e|eh) (vc|voce|tu|o skyhazy|skyhazy|o sky hazy)|o que (e|eh) (o )?sky ?hazy|quem (te|o) (criou|fez)|voce e quem|se apresent)/;
const normal = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[?!.,]/g, '').trim();
async function quemSou() {
  await carregarLocal().catch(() => {});
  const p = dadosLocais?.skyhazy?.quem || ['Eu sou o Skyhazy, o assistente de IA que o Davi criou.'];
  return p.map((x) => `<p>${esc(x)}</p>`).join('');
}

// ---------- modo IA ----------
const textoPuro = (html) => { const d = document.createElement('div'); d.innerHTML = html; d.querySelectorAll('.sky-selo, .r-cards, .sky-sugestao').forEach((x) => x.remove()); d.querySelectorAll('p, br, li').forEach((x) => x.after(' ')); return d.textContent.replace(/\s+/g, ' ').trim(); };
async function respostaIA() {
  const historico = conversa.slice(-5).map((m) => ({ r: m.q === 'voce' ? 'u' : 'a', t: m.q === 'voce' ? m.h : textoPuro(m.h) }));
  const r = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mensagens: historico }),
    signal: AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined,
  });
  const d = await r.json().catch(() => ({ ok: false, motivo: 'ia' }));
  if (typeof d.usadas === 'number') { estado.usadas = d.usadas; salvarEstado(); mostrarCota(); }
  if (!d.ok) return { erro: d.motivo || 'ia' };
  // texto da IA vira HTML seguro: escapa, quebra parágrafos, liga os nomes de projeto às matérias
  let html = esc(d.resposta).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
  html = html.replace(/contato@davicjc\.com/g, '<a href="mailto:contato@davicjc.com">contato@davicjc.com</a>');
  try {
    const responder = await carregarLocal();
    const ps = responder.citados(d.resposta).slice(0, 3);
    for (const p of ps) html = html.replace(new RegExp(`(?<![\\w>])(${p.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\w<])`), `<a href="${RAIZ}trabalhos/${p.id}/">$1</a>`);
    if (ps.length) html += responder.cartoes(ps, 3);
  } catch {}
  return { html };
}

// ---------- voz: ler a resposta (desligada por padrão) ----------
// o Skyhazy é homem: voz neural do Antônio pelo Worker; reserva só com voz masculina do próprio navegador
const temPiper = typeof WebAssembly === 'object' && !!navigator.storage?.getDirectory;
let vozNeural = false;
let vozMasculina = null;
const MASCULINAS = /ant[oô]nio|daniel|felipe|ricardo|humberto|f[aá]bio|j[uú]lio|donato|val[eé]rio|nicolau|leonardo|thiago|macerio/i;
function escolherVoz() {
  vozMasculina = speechSynthesis.getVoices().find((v) => (/^pt(-|_)?BR/i.test(v.lang) || /brasil/i.test(v.name)) && MASCULINAS.test(v.name)) || null;
  liberarVoz();
}
function liberarVoz() {
  if (botaoVoz) botaoVoz.hidden = !(vozNeural || temPiper || vozMasculina);
}
if (temFala) { escolherVoz(); speechSynthesis.addEventListener?.('voiceschanged', escolherVoz); }

// saída de áudio única e já aquecida: o contexto abre quando a voz é ligada ou a pergunta é enviada,
// então a saída de som já está acordada quando a fala fica pronta (nada de cortar o começo)
let audioCtx = null;
let analisador = null;
let fonteAtual = null;
let pulso = 0;
function saidaDeSom() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analisador = audioCtx.createAnalyser();
    analisador.fftSize = 512;
    analisador.connect(audioCtx.destination);
  }
  if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  return audioCtx;
}
function medirVolume() {
  // volume real do áudio move o 3D enquanto ele fala
  cancelAnimationFrame(pulso);
  const dados = new Uint8Array(analisador.fftSize);
  const passo = () => {
    if (!fonteAtual) { nucleo?.setAudioLevel(null); return; }
    analisador.getByteTimeDomainData(dados);
    let soma = 0;
    for (const v of dados) soma += ((v - 128) / 128) ** 2;
    nucleo?.setAudioLevel(Math.min(1, Math.sqrt(soma / dados.length) * 4.2));
    pulso = requestAnimationFrame(passo);
  };
  pulso = requestAnimationFrame(passo);
}
// Piper: voz masculina aberta (pt_BR faber) rodando no aparelho do visitante, num Web Worker (a página não congela).
// Na primeira vez baixa o modelo (~60 MB, fica no OPFS); enquanto carrega, o painel mostra o aviso com a barra.
let vozWorker = null;
let vozPronta = false;
let pedidos = 0;
const esperando = new Map();
function abrirWorker() {
  if (vozWorker) return vozWorker;
  vozWorker = new Worker(new URL('sky/voz-worker.js', import.meta.url), { type: 'module' });
  vozWorker.onmessage = ({ data }) => {
    if (data.tipo === 'progresso') { mostrarCarga(data.carregado / data.total); return; }
    const p = esperando.get(data.id);
    if (!p) return;
    esperando.delete(data.id);
    if (data.tipo === 'erro') p.rej(new Error(data.erro)); else p.res(data);
  };
  vozWorker.onerror = () => { esperando.forEach((p) => p.rej(new Error('worker'))); esperando.clear(); vozWorker = null; vozPronta = false; };
  return vozWorker;
}
const pedir = (tipo, texto) => new Promise((res, rej) => { const id = ++pedidos; esperando.set(id, { res, rej }); abrirWorker().postMessage({ id, tipo, texto }); });
let prepararVoz = null;
function carregarPiper() {
  if (vozPronta) return Promise.resolve();
  prepararVoz ??= (mostrarCarga(null), pedir('iniciar'))
    .then(() => { vozPronta = true; esconderCarga(); })
    .catch((e) => { prepararVoz = null; esconderCarga(); avisar('Não consegui carregar a voz agora. As respostas continuam em texto.'); throw e; });
  return prepararVoz;
}
function cancelarVoz() {
  vozWorker?.terminate();
  vozWorker = null;
  vozPronta = false;
  prepararVoz = null;
  esperando.forEach((p) => p.rej(new Error('cancelado')));
  esperando.clear();
  esconderCarga();
}

// pop-up "carregando a voz" dentro do painel
const carga = document.createElement('div');
carga.className = 'sky-carga';
carga.hidden = true;
carga.setAttribute('role', 'status');
carga.innerHTML = `<div class="sky-carga-caixa">
  <img src="${ORBE}" alt="" width="64" height="64">
  <b>Carregando a voz do Skyhazy</b>
  <p>Só na primeira vez. Depois ele fala na hora.</p>
  <div class="sky-carga-barra"><i></i></div>
  <span class="sky-carga-pct">preparando…</span>
  <button type="button">Cancelar</button>
</div>`;
painel.append(carga);
const barra = carga.querySelector('.sky-carga-barra');
const pct = carga.querySelector('.sky-carga-pct');
function mostrarCarga(frac) {
  carga.hidden = false;
  if (frac == null || !isFinite(frac)) { barra.classList.add('indefinida'); return; }
  barra.classList.remove('indefinida');
  barra.firstElementChild.style.width = `${Math.round(frac * 100)}%`;
  pct.textContent = frac >= 0.999 ? 'preparando a voz…' : `${Math.round(frac * 100)}%`;
  if (frac >= 0.999) barra.classList.add('indefinida');
}
function esconderCarga() { carga.hidden = true; pct.textContent = 'preparando…'; barra.firstElementChild.style.width = '0%'; }
carga.querySelector('button').addEventListener('click', () => {
  cancelarVoz();
  vozLigada = false;
  try { localStorage.setItem('skyhazy-voz', 'false'); } catch {}
  mostrarVoz();
  modo('pronto');
});

let geracao = 0;
// toca um áudio e só resolve quando ele termina (ou é interrompido); 'ultimo' devolve o estado "online" no fim
async function tocar(blob, minha, ultimo = true) {
  if (minha !== geracao) return;
  const ctx = saidaDeSom();
  let buf;
  try {
    if (ctx.state !== 'running') await ctx.resume();
    buf = await ctx.decodeAudioData(await blob.arrayBuffer());
  } catch { return; }
  if (minha !== geracao) return;
  await new Promise((fim) => {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(analisador);
    fonteAtual = src;
    src.onended = () => {
      if (fonteAtual === src) fonteAtual = null;
      nucleo?.setAudioLevel(null);
      if ((ultimo || minha !== geracao) && raiz.dataset.modo === 'falando') modo('pronto');
      fim();
    };
    modo('falando');
    if (!reduz) medirVolume();
    src.start(ctx.currentTime + 0.06);
  });
}
// frases de até ~180 caracteres: a primeira sai rápido e as próximas são geradas enquanto ele fala
function emFrases(texto) {
  const frases = texto.match(/[^.!?…]+[.!?…]*\s*/g) || [texto];
  const partes = [];
  let atual = '';
  for (const f of frases) {
    if (atual && (atual + f).length > 180) { partes.push(atual.trim()); atual = ''; }
    atual += f;
  }
  if (atual.trim()) partes.push(atual.trim());
  return partes;
}
async function falar(html) {
  if (!vozLigada) return;
  const base = textoPuro(html).replace(/davicjc\.com/g, 'davi cê jota cê ponto com').replace(/\bIA\b/g, 'i a').replace(/\bNVIDIA\b/g, 'envídia').slice(0, 700);
  if (!base) return;
  calar();
  const minha = ++geracao;
  if (vozNeural) {
    try {
      const r = await fetch(API + '/voz', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: base.replace(/Skyhazy/g, 'Sky Hazy') }), signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined });
      if (r.ok && (r.headers.get('content-type') || '').includes('audio')) { await tocar(await r.blob(), minha); return; }
    } catch {}
  }
  if (temPiper) {
    try {
      await carregarPiper();
      if (minha !== geracao) return;
      rotuloEstado.textContent = 'preparando a voz…';
      const partes = emFrases(base.replace(/Skyhazy/g, 'Scai Rêizi'));
      let proxima = pedir('falar', partes[0]);
      for (let i = 0; i < partes.length; i++) {
        const { wav } = await proxima;
        if (minha !== geracao) return;
        if (i + 1 < partes.length) proxima = pedir('falar', partes[i + 1]);
        await tocar(wav, minha, i === partes.length - 1);
        if (minha !== geracao) return;
      }
      return;
    } catch (e) {
      if (minha === geracao) modo(raiz.dataset.modo === 'falando' ? 'falando' : 'pronto');
    }
  }
  if (!vozMasculina || minha !== geracao) return;
  const u = new SpeechSynthesisUtterance(base);
  u.lang = 'pt-BR';
  u.voice = vozMasculina;
  u.rate = 1.04;
  u.onstart = () => modo('falando');
  u.onboundary = () => nucleo?.pulse?.();
  u.onend = u.onerror = () => { if (raiz.dataset.modo === 'falando') modo('pronto'); };
  speechSynthesis.speak(u);
}
function calar() {
  geracao++;
  cancelAnimationFrame(pulso);
  if (fonteAtual) { const src = fonteAtual; fonteAtual = null; try { src.stop(); } catch {} }
  if (temFala) speechSynthesis.cancel();
  nucleo?.setAudioLevel(null);
}
function mostrarVoz() {
  if (!botaoVoz) return;
  botaoVoz.setAttribute('aria-pressed', String(vozLigada));
  botaoVoz.setAttribute('aria-label', vozLigada ? 'Voz ligada: desligar a leitura em voz alta' : 'Voz desligada: ler as respostas em voz alta');
  botaoVoz.title = vozLigada ? 'Voz ligada' : 'Ler as respostas em voz alta';
  botaoVoz.innerHTML = vozLigada ? ICONE.vozOn : ICONE.vozOff;
}
botaoVoz?.addEventListener('click', () => {
  vozLigada = !vozLigada;
  try { localStorage.setItem('skyhazy-voz', JSON.stringify(vozLigada)); } catch {}
  mostrarVoz();
  if (vozLigada) {
    // ligar só prepara a voz (e acorda a saída de som); ele fala a partir da próxima resposta
    saidaDeSom();
    if (!vozNeural && temPiper) carregarPiper().catch(() => {});
  } else { calar(); if (!vozPronta) cancelarVoz(); modo('pronto'); }
});

// ---------- voz: ditar a pergunta ----------
let escuta = null;
botaoMic?.addEventListener('click', () => {
  if (escuta) { escuta.stop(); return; }
  calar();
  escuta = new Reconhecer();
  escuta.lang = 'pt-BR';
  escuta.interimResults = true;
  escuta.maxAlternatives = 1;
  let final = '';
  escuta.onstart = () => { botaoMic.classList.add('ativo'); botaoMic.setAttribute('aria-label', 'Parar de ouvir'); modo('ouvindo'); };
  escuta.onresult = (e) => {
    let parcial = '';
    for (const r of e.results) { if (r.isFinal) final = r[0].transcript; else parcial += r[0].transcript; }
    campo.value = (final || parcial).trim();
  };
  escuta.onerror = () => {};
  escuta.onend = () => {
    botaoMic.classList.remove('ativo');
    botaoMic.setAttribute('aria-label', 'Falar a pergunta');
    escuta = null;
    if (raiz.dataset.modo === 'ouvindo') modo('pronto');
    if (campo.value.trim()) perguntar(campo.value);
  };
  try { escuta.start(); } catch { escuta = null; }
});

// ---------- perguntar ----------
let ocupado = false;
async function perguntar(texto) {
  texto = texto.trim().slice(0, 300);
  if (!texto || ocupado) return;
  ocupado = true;
  calar();
  if (vozLigada) saidaDeSom();
  campo.value = '';
  lista.querySelector('.sky-sugestao')?.remove();
  bolha('voce', texto);
  const digitando = bolha('davi digitando', '<i></i><i></i><i></i>', { guardar: false });
  digitando.setAttribute('aria-label', 'Skyhazy está escrevendo');
  modo('pensando');
  const inicio = performance.now();
  let html;
  let selo = '';
  try {
    if (SOBRE_MIM.test(normal(texto))) { html = await quemSou(); }
    if (!html && !estado.local) {
      let r;
      try { r = await respostaIA(); } catch { r = { erro: 'ia' }; }
      if (r.html) { html = r.html; selo = 'IA'; }
      else if (r.erro === 'limite' || r.erro === 'global') { entrarModoLocal(r.erro); }
      else { selo = 'modo local · a IA não respondeu agora'; }
    }
    if (!html) { html = await respostaLocal(texto); selo ||= 'modo local'; }
  } catch {
    html = 'Não consegui responder agora. Escreve para <a href="mailto:contato@davicjc.com">contato@davicjc.com</a> que o Davi responde.';
  }
  const espera = reduz ? 0 : Math.max(0, 450 - (performance.now() - inicio));
  setTimeout(() => {
    digitando.remove();
    bolha('davi', html, { selo });
    ocupado = false;
    modo('pronto');
    falar(html);
  }, espera);
}

// ---------- abrir e fechar ----------
let jaAbriu = false;
function saudacao() {
  const m = bolha('davi', 'Oi! Eu sou o Skyhazy, o assistente do Davi. Pode perguntar dos projetos, das tecnologias, da trajetória dele ou de como contratar.', { guardar: false });
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'sky-sugestao';
  b.textContent = 'Quem é o Skyhazy?';
  b.addEventListener('click', () => perguntar('Quem é o Skyhazy?'));
  m.append(b);
}
function abrir() {
  painel.hidden = false;
  void painel.offsetWidth; // sai do display:none antes da transição de entrada
  raiz.classList.add('aberta');
  botao.setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => painel.classList.add('visivel'));
  iniciar3d();
  nucleo?.setPaused?.(false);
  if (!jaAbriu) {
    jaAbriu = true;
    if (!lista.children.length) saudacao();
    // contador certo vindo do servidor
    fetch(API).then((r) => r.json()).then((d) => {
      if (typeof d.usadas === 'number') { estado.usadas = d.usadas; salvarEstado(); mostrarCota(); }
      if (d.voz) { vozNeural = true; liberarVoz(); }
      if (d.esgotado && !estado.local) entrarModoLocal(d.usadas >= LIMITE ? 'limite' : 'global');
    }).catch(() => {});
    carregarLocal().catch(() => {});
  }
  setTimeout(() => campo.focus({ preventScroll: true }), reduz ? 0 : 180);
  rolar();
}
function fechar() {
  calar();
  escuta?.abort?.();
  painel.classList.remove('visivel');
  raiz.classList.remove('aberta');
  botao.setAttribute('aria-expanded', 'false');
  setTimeout(() => { painel.hidden = true; nucleo?.setPaused?.(true); }, reduz ? 0 : 220);
  botao.focus({ preventScroll: true });
}
botao.addEventListener('click', () => (painel.hidden ? abrir() : fechar()));
$('.sky-fechar').addEventListener('click', fechar);
$('.sky-limpar').addEventListener('click', () => {
  if (ocupado) return;
  calar();
  escuta?.abort?.();
  conversa = [];
  salvarConversa();
  ctxLocal = {};
  lista.replaceChildren();
  modo('pronto');
  saudacao();
  campo.focus({ preventScroll: true });
});
$('.sky-ajuda').addEventListener('click', () => perguntar('Quem é o Skyhazy?'));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !painel.hidden) fechar(); });
form.addEventListener('submit', (e) => { e.preventDefault(); perguntar(campo.value); });
addEventListener('pagehide', calar);

// conversa de outra página volta junto
for (const m of conversa) bolha(m.q, m.h, { guardar: false });
mostrarCota();
mostrarVoz();
modo('pronto');
if (estado.local) entrarModoLocal('limite');

// no celular, o botão só aparece depois de rolar um pouco (no topo ele cobriria os botões do começo da página)
const celular = matchMedia('(max-width: 640px)');
const conferirRolagem = () => raiz.classList.toggle('escondida', celular.matches && scrollY < innerHeight * 0.45);
addEventListener('scroll', conferirRolagem, { passive: true });
celular.addEventListener?.('change', conferirRolagem);
conferirRolagem();

// não cobre o selo do rodapé (davicjc-footer) quando ele aparece no fim da página
const subirSobreRodape = () => {
  const selo = document.getElementById('davicjc-footer');
  if (!selo || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([e]) => raiz.classList.toggle('acima', e.isIntersecting)).observe(selo);
};
if (document.readyState === 'complete') subirSobreRodape(); else addEventListener('load', subirSobreRodape);
