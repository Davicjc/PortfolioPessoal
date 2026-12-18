// "Pergunte sobre mim", sem IA: entende a pergunta com o MiniSearch (busca com tolerância a erro de digitação)
// em cima de frases de exemplo e de todo o conteúdo do site, e monta a resposta com o que está escrito aqui.
// Nada sai do navegador. Dados: trabalhos/pergunte.json (gerado por tools/v4/build.mjs a partir de conteudo/*.json).
import MiniSearch from './vendor/minisearch.js';

let RAIZ = '../';

// ---------- texto ----------
const GIRIAS = {
  vc: 'voce', vcs: 'voce', voces: 'voce', ce: 'voce', tb: 'tambem', tbm: 'tambem', tmb: 'tambem', q: 'que', oq: 'o que', oque: 'o que',
  pq: 'por que', porq: 'por que', pra: 'para', pro: 'para o', pros: 'para os', qnt: 'quanto', qnto: 'quanto', qnts: 'quantos',
  mt: 'muito', mto: 'muito', n: 'nao', num: 'nao', ta: 'esta', to: 'estou', td: 'todos', tds: 'todos', cmg: 'comigo', cm: 'com',
  trampo: 'trabalho', trampa: 'trabalha', zap: 'whatsapp', wpp: 'whatsapp', whats: 'whatsapp', zapzap: 'whatsapp', js: 'javascript',
  ts: 'typescript', py: 'python', fb: 'firebase', bd: 'banco de dados', db: 'banco de dados', eh: 'e', dps: 'depois', hj: 'hoje',
  msm: 'mesmo', blz: 'beleza', vlw: 'valeu', obg: 'obrigado', qm: 'quem', qd: 'quando', qdo: 'quando', tbem: 'tambem', faculdad: 'faculdade',
};
const PARADAS = new Set('a o as os um uma uns umas de do da dos das em no na nos nas e ou que para por com se me te eu voce seu sua seus suas meu minha meus minhas isso esse essa este esta aqui ali la ja ao aos the ele ela dele dela tipo algum alguma sobre mais muito bem so tambem entao ai tem ter ha sao foi ser estar teu tua'.split(' '));
const FINAIS = ['amento', 'imento', 'mente', 'acao', 'icao', 'ando', 'endo', 'indo', 'aram', 'eram', 'iram', 'avam', 'ava', 'ado', 'ada', 'ido', 'ida', 'ar', 'er', 'ir', 'ou', 'ei', 'eu', 'o', 'a', 'e'];

const semAcento = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// ' frase normalizada ' (com espaço nas pontas, para buscar palavra inteira com includes)
export function prep(s) {
  const t = semAcento(s).replace(/[^a-z0-9#+]+/g, ' ').trim().split(' ').filter(Boolean)
    .map((w) => GIRIAS[w] ?? w).join(' ');
  return ' ' + t + ' ';
}
function raiz(t) {
  if (t.length <= 3 || /\d|#|\+/.test(t)) return t;
  t = t.replace(/coes$/, 'cao').replace(/oes$/, 'ao').replace(/aes$/, 'ao').replace(/ais$/, 'al').replace(/eis$/, 'el').replace(/ns$/, 'm');
  if (t.length > 4 && t.endsWith('s')) t = t.slice(0, -1);
  for (const f of FINAIS) if (t.endsWith(f) && t.length - f.length >= 3) return t.slice(0, -f.length);
  return t;
}
const termo = (t) => (PARADAS.has(t) ? null : raiz(t));
const termos = (q) => [...new Set(q.trim().split(' ').map(termo).filter(Boolean))];

function distancia(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let menor = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      menor = Math.min(menor, cur[j]);
    }
    if (menor > max) return max + 1;
    ant = cur;
  }
  return ant[b.length];
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const traco = (s) => String(s).replace(/\s+—\s+/g, ', ');
const periodo = (s) => String(s).replace(/\s+—\s+/g, ' a ');
const frases = (s, n) => (String(s).match(/[^.!?]+[.!?]+/g) || [String(s)]).slice(0, n).join('').trim();
const lista = (xs) => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1]);
const sorteia = (xs) => xs[Math.floor(Math.random() * xs.length)];

// ---------- apelidos ----------
const APELIDOS = {
  nexusatlas: ['nexus', 'atlas', 'nexus atlas'], audicomhub: ['hub', 'audicom hub'], giro: ['giro', 'catraca', 'catracas'],
  rainbowpub: ['rainbow', 'jukebox', 'rainbow pub'], cards2u: ['cards 2u', 'cards2u', 'cards to you'], cjctune: ['cjc tune', 'cjctune', 'tune'],
  fxsound: ['fxsound', 'fx sound'], toquepad: ['toquepad', 'toque pad', 'touchpad'], claudeagy: ['claude agy', 'claudeagy', 'agy'],
  ms912x: ['ms912x', 'ms912', 'macrosilicon', 'driver'], speedtest: ['speedtest', 'speed test', 'teste de velocidade', 'velocidade'],
  popmanager: ['popmanager', 'pop manager'], telemetry: ['telemetry', 'telemetria', 'telemetry portal'], roasmonitor: ['roas', 'roa', 'roas monitor'],
  ecolyra: ['ecolyra', 'eco lyra'], facesafety: ['face safety', 'facesafety', 'face safe'], elora: ['elora', 'instituto elora'],
  alpa: ['valoria', 'alpa', 'valoria crm', 'alpa solutions'], cooperbant: ['cooperbant'], diariodoverdao: ['minha historia no verdao', 'diario do verdao', 'historias do verdao'],
  uec: ['uberlandia esporte clube', 'uec', 'site do verdao', 'site do clube'], socioverdao: ['socio verdao', 'socio torcedor', 'carteirinha'],
  cotabar: ['cotabar', 'cota bar'], verso: ['verso'], banda: ['banda'], audicomtecnologia: ['audicom tecnologia'], audicomtelecom: ['site da audicom', 'site audicom', 'site audicom telecom'],
  quizturma: ['quiz', 'quiz da turma'], gestorapi: ['gestor de api', 'gestor api', 'gestorapi'], footer: ['footer', 'rodape'], ddwilber: ['dennis', 'dennis wilber', 'wilber'],
  audicomreuniao: ['sala de reuniao', 'painel da sala', 'sala de reunioes'], qrcodeaudicom: ['qr code', 'qrcode', 'qr codes'], confra: ['confra', 'confraternizacao'],
  patricia: ['patricia', 'patricia moura', 'lash', 'cilios'], redepessoal: ['rede pessoal', 'servidor em casa', 'homelab', 'proxmox', 'servidor proprio', 'servidor de casa'],
  fitia: ['fitai', 'fit ai', 'fitia'], cronologia: ['cronologia', 'pokemon', 'cronologia pokemon'],
};
// palavras que pedem vários projetos de uma vez
const GRUPOS = { verdao: ['uec', 'diariodoverdao', 'socioverdao'], equalizador: ['cjctune', 'fxsound'], audicom: null };
const EMPRESAS = [
  { k: ['algar', 'algar telecom'], e: 'Algar' },
  { k: ['callink', 'bradesco'], e: 'Callink' },
  { k: ['web para voce', 'wpv'], e: 'Web pra' },
  { k: ['audicom', 'audicom telecom'], e: 'Audicom' },
];
const GENERICO = new Set(['api', 'web', 'auth', 'rules', 'pages', 'functions', 'bot', 'manifest', 'v3', 'v1', 'identidade', 'identidade visual', 'chart', 'firebase firestore', 'cloudflare pages functions', 'html5', 'css3']);
const CANON = { html5: 'html', css3: 'css', 'three js': 'three', 'node js': 'node', 'tauri 2': 'tauri', 'firestore rules': 'firestore', 'firebase auth': 'firebase', 'firebase firestore': 'firestore' };
const TEC_APELIDO = {
  '3d': ['three'], webgl: ['three'], threejs: ['three'], nodejs: ['node'], chartjs: ['chart js'], mapa: ['leaflet'], mapas: ['leaflet'],
  'visao computacional': ['opencv', 'mediapipe'], 'reconhecimento facial': ['opencv', 'yunet'], 'banco de dados': ['firestore', 'sqlite', 'postgresql', 'cloudflare d1'],
  'tempo real': ['webrtc', 'websocket'], postgres: ['postgresql'], csharp: ['c#'], 'c sharp': ['c#'], tailwindcss: ['tailwind'], cloud: ['cloudflare', 'firebase'],
  sql: ['sqlite', 'postgresql'], html: ['html'], css: ['css'], ebpf: ['ebpf'], kernel: ['kernel linux'], workers: ['cloudflare workers'], d1: ['cloudflare d1'], openai: ['openai'], gemini: ['gemini'],
};
// setores: "tem projeto pra clínica?"
const SETORES = [
  [/\b(clinica|saude|estetica|medic\w*|beleza|cilios)\b/, 'saúde e estética', ['elora', 'patricia']],
  [/\b(futebol|clube|esporte|time|torcedor)\b/, 'futebol', ['uec', 'diariodoverdao', 'socioverdao']],
  [/\b(bar|restaurante|pub|balada)\b/, 'bar', ['rainbowpub']],
  [/\b(cooperativa|credito|financeir\w*)\b/, 'cooperativa de crédito', ['cooperbant']],
  [/\b(escola|professor|educacao|aula|alunos?|ensino)\b/, 'educação', ['quizturma', 'facesafety']],
  [/\b(provedor|isp|telecom|fibra)\b/, 'provedor de internet', ['nexusatlas', 'audicomhub', 'speedtest', 'popmanager', 'telemetry', 'roasmonitor']],
  [/\b(jogos?|games?|gamer|videogame)\b/, 'jogos', ['toquepad', 'cronologia']],
  [/\b(musica|audio|som|equalizador|spotify)\b/, 'música e som', ['rainbowpub', 'cjctune', 'fxsound', 'ecolyra', 'verso']],
  [/\b(academia|treino|fitness|exercicio\w*)\b/, 'treino', ['fitia']],
  [/\b(evento|festa|confraternizacao)\b/, 'eventos', ['confra']],
];
// palavras que sozinhas não dizem o assunto
const FRACOS = new Set(['projet', 'trabalh', 'faz', 'fez', 'fac', 'algo', 'coisa', 'qual', 'quai', 'com', 'pod', 'quer', 'sab', 'conhec', 'mostr', 'atend']);
const CATEG = [
  [/\b(clientes?)\b/, 'cliente'], [/\b(empresa|empresas|corporativo|internos?)\b/, 'corporativo'], [/\b(open source|codigo aberto|abertos?)\b/, 'open-source'],
  [/\b(pessoais|pessoal|meus)\b/, 'pessoal'], [/\b(faculdade|academicos?)\b/, 'academico'], [/\b(produtos?)\b/, 'produto'],
];
const SLOTS = [
  ['parecido', /\b(parecid\w*|semelhante\w*|similar\w*|outro igual|outros assim|mais algum|outro desse tipo)\b/],
  ['repo', /\b(github|repositorio|repo|codigo fonte|codigo aberto|open source)\b/],
  ['papel', /\b(seu papel|sua parte|o que voce fez|voce fez o que|fez sozinho|fez tudo|quem fez|qual foi sua)\b/],
  ['porque', /\b(por que|problema|motivo|objetivo|para que serve|serve para|para que|nasceu|surgiu|ideia)\b/],
  ['resultado', /\b(resultados?|impacto|numeros?|metricas?|deu certo|ajudou|mudou|quantas? linhas|quantos usuarios)\b/],
  ['decisoes', /\b(decis\w*|desafios?|dificil|dificuldades?|como funciona|como foi feito|como fez|como voce fez|por dentro|tecnic\w*|detalhes)\b/],
  ['cliente', /\b(para quem|clientes?|quem pediu|de quem|quem usa|dono)\b/],
  ['quando', /\b(quando|que ano|qual ano|epoca|periodo|data|quanto tempo|demorou)\b/],
  ['situacao', /\b(status|situacao|pronto|terminado|terminou|funcionando|em desenvolvimento|parado|ativo)\b/],
  ['link', /\b(link|ver|vejo|acessar|abrir|demo|online|endereco|url|testar|entrar|no ar|onde fica|site dele|site dela|usar)\b/],
  ['stack', /\b(tecnologias?|stack|linguage\w*|feit[oa] (com|em)|usa o que|usou|framework\w*|ferramentas?|construid\w*|programad\w*|banco de dados|usa)\b/],
];
const PRONOME = /\b(dele|dela|desse|dessa|nesse|nessa|nele|nela|esse|essa|isso|deste|desta|o mesmo|ele|ela)\b/;
const META = /\b(voce|isso|aqui|esse chat|este chat)\s+(e|esta|eh)\s+(um |uma )?(ia|robo|bot|chatbot|real|humano|gente|pessoa|chatgpt|gpt|inteligencia artificial)\b|\bquem (esta|que esta) respondendo\b|\bcomo (esse|este|o) chat\b|\bque ia e essa\b|\bfala com (uma )?ia\b/;

// ---------- cérebro ----------
export function criar(base, raizSite = '../') {
  RAIZ = raizSite;
  const P = base.projetos;
  const porId = Object.fromEntries(P.map((p) => [p.id, p]));
  const curto = (c) => base.categorias[c]?.curto || '';
  const intencoes = Object.fromEntries(base.intencoes.map((i) => [i.id, i]));
  const html = (s) => String(s).replace(/\{raiz\}/g, RAIZ).replace(/\{total\}/g, base.total);

  // intenções: uma entrada por frase de exemplo
  const idxI = new MiniSearch({ fields: ['f'], storeFields: ['i', 'n'], processTerm: termo, tokenize: (s) => s.trim().split(' ') });
  let n = 0;
  for (const i of base.intencoes) for (const f of i.frases) idxI.add({ id: n++, i: i.id, f: prep(f), n: termos(prep(f)).length || 1 });

  // conteúdo do site, para a busca livre e para achar projetos parecidos
  const docs = [];
  for (const p of P) docs.push({ id: 'p:' + p.id, tipo: 'p', ref: p.id, t: p.t, k: p.k.join(' '), cl: p.cl, x: [p.l, p.d, p.cx, p.im, p.pa, ...p.de.map((d) => d.t + '. ' + d.x), ...(p.fu || []).map((g) => g.g + ': ' + g.i.join('. '))].join(' ') });
  base.trajetoria.forEach((t, i) => docs.push({ id: 't:' + i, tipo: 't', ref: i, t: t.e + ' ' + t.c, k: '', cl: '', x: t.x }));
  base.depoimentos.forEach((d, i) => docs.push({ id: 'd:' + i, tipo: 'd', ref: i, t: d.n + ' ' + d.c, k: '', cl: '', x: d.x }));
  base.certificados.forEach((c, i) => docs.push({ id: 'c:' + i, tipo: 'c', ref: i, t: c.t, k: c.e, cl: '', x: '' }));
  base.servicos.forEach((s) => docs.push({ id: 's:' + s.id, tipo: 's', ref: s.id, t: s.n, k: '', cl: '', x: s.r + ' ' + s.i.join('. ') }));
  const textoDoc = Object.fromEntries(docs.map((d) => [d.id, d]));
  // vocabulário conhecido: palavra fora dele em "você usa X?" vira "não tenho projeto com X"
  const VOCAB = new Set();
  for (const t of [...base.intencoes.flatMap((i) => i.frases), ...docs.map((d) => [d.t, d.k, d.cl, d.x].join(' '))]) for (const w of prep(t).trim().split(' ')) VOCAB.add(w);
  const idxC = new MiniSearch({
    fields: ['t', 'k', 'cl', 'x'], storeFields: ['tipo', 'ref'], processTerm: termo, tokenize: (s) => prep(s).trim().split(' '),
    searchOptions: { boost: { t: 3, k: 2, cl: 2 }, fuzzy: (t) => (t.length > 5 ? 0.2 : null), prefix: (t) => t.length > 3 },
  });
  idxC.addAll(docs);

  // tecnologias a partir das stacks
  const TEC = new Map();
  const addTec = (chave, rotulo, p) => {
    chave = CANON[chave] || chave;
    if (!chave || GENERICO.has(chave)) return;
    if (!TEC.has(chave)) TEC.set(chave, { rotulo, ps: new Set() });
    TEC.get(chave).ps.add(p);
  };
  for (const p of P) for (const s of p.k) {
    for (const parte of s.replace(/\(.*?\)/g, ' ').split(/[·/]/).map((x) => x.trim()).filter(Boolean)) {
      const nn = prep(parte).trim();
      addTec(nn, parte, p);
      const pri = nn.split(' ')[0];
      if (nn.includes(' ') && pri.length >= 3 && !GENERICO.has(pri)) addTec(pri, parte.split(' ')[0], p);
    }
  }
  const chavesTec = [...TEC.keys()].sort((a, b) => b.length - a.length);
  const maisUsadas = [...TEC.entries()].filter(([k]) => !['html', 'css'].includes(k)).sort((a, b) => b[1].ps.size - a[1].ps.size);

  // apelidos dos projetos já normalizados
  const apelidos = [];
  for (const p of P) for (const a of new Set([prep(p.t).trim(), p.id, ...(APELIDOS[p.id] || []).map((x) => prep(x).trim())])) apelidos.push([a, p.id]);
  apelidos.sort((a, b) => b[0].length - a[0].length);

  // ---------- entender ----------
  function acharProjetos(q) {
    const achados = new Set();
    let resto = q;
    for (const [a, id] of apelidos) if (resto.includes(' ' + a + ' ')) { achados.add(id); resto = resto.replace(' ' + a + ' ', ' '); }
    for (const [g, ids] of Object.entries(GRUPOS)) if (ids && resto.includes(' ' + g + ' ')) ids.forEach((id) => achados.add(id));
    if (!achados.size) {
      // erro de digitação: só em apelidos de uma palavra e longos
      for (const w of resto.trim().split(' ')) {
        if (w.length < 6) continue;
        for (const [a, id] of apelidos) {
          if (a.includes(' ') || a.length < 6) continue;
          if (distancia(w, a, a.length >= 9 ? 2 : 1) <= (a.length >= 9 ? 2 : 1)) { achados.add(id); break; }
        }
      }
    }
    return [...achados].map((id) => porId[id]);
  }
  function acharTecs(q) {
    const achadas = [];
    let resto = q;
    for (const [a, ks] of Object.entries(TEC_APELIDO)) if (resto.includes(' ' + a + ' ')) { for (const k of ks) if (TEC.has(k)) achadas.push(k); resto = resto.replace(' ' + a + ' ', ' '); }
    for (const k of chavesTec) {
      if (!resto.includes(' ' + k + ' ')) continue;
      if (k.length === 1 && !new RegExp(`\\b(em|com|linguagem|sabe|usa|programa\\w*)\\s+${k}\\b`).test(resto)) continue;
      achadas.push(k);
      resto = resto.replace(' ' + k + ' ', ' ');
    }
    return [...new Set(achadas)];
  }
  const acharEmpresa = (q) => EMPRESAS.find((e) => e.k.some((k) => q.includes(' ' + k + ' ')));
  const acharPessoa = (q) => base.depoimentos.findIndex((d) => q.includes(' ' + prep(d.n).trim().split(' ')[0] + ' '));
  const acharSlot = (q) => SLOTS.find(([, re]) => re.test(q))?.[0] || null;

  function intencao(q) {
    const qs = termos(q);
    if (!qs.length) return null;
    const rs = idxI.search(q.trim(), { fuzzy: (t) => (t.length > 4 ? 0.2 : null), prefix: (t) => t.length > 3, tokenize: (s) => s.trim().split(' ') });
    const porIntencao = new Map();
    for (const r of rs) {
      const cobre = r.queryTerms.length / qs.length;
      const fortes = r.queryTerms.filter((t) => !FRACOS.has(t)).length;
      const atual = porIntencao.get(r.i);
      const nota = cobre + Math.min(1, r.terms.length / r.n) * 0.15 + Math.min(r.score, 20) / 200;
      if (!atual || nota > atual.nota) porIntencao.set(r.i, { id: r.i, nota, cobre, fortes });
    }
    return [...porIntencao.values()].sort((a, b) => b.nota - a.nota)[0] || null;
  }

  // ---------- montar ----------
  const cartao = (p) => `<a class="r-card" href="${RAIZ}trabalhos/${p.id}/">${p.img ? `<img src="${RAIZ}${p.img}" alt="" loading="lazy">` : '<i></i>'}<span><b>${esc(p.t)}</b><small>${esc(p.ct ? 'contribuição' : curto(p.c))}${p.a ? ' · ' + p.a : ''}</small></span></a>`;
  const cartoes = (ps, max = 5) => `<div class="r-cards">${ps.slice(0, max).map(cartao).join('')}</div>${ps.length > max ? `<p class="r-mais">e mais ${ps.length - max}. Use os filtros da galeria para ver todos.</p>` : ''}`;
  const tags = (xs) => `<span class="r-tags">${xs.map((x) => `<i>${esc(x)}</i>`).join('')}</span>`;
  const link = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t || u.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>`;
  const nomeP = (p) => `<a href="${RAIZ}trabalhos/${p.id}/">${esc(p.t)}</a>`;
  const depoDe = (p) => base.depoimentos.find((d) => p.cl && prep(p.cl).includes(prep(d.n).trim()));
  const citacao = (d) => `<blockquote class="r-cita">“${esc(d.x)}”<cite>${esc(d.n)}, ${esc(d.c)}</cite></blockquote>`;

  function parecidos(p) {
    const rs = idxC.search(p.k.concat(p.t, curto(p.c)).join(' '), { filter: (r) => r.tipo === 'p' && r.ref !== p.id, fuzzy: false, prefix: false });
    return rs.slice(0, 3).map((r) => porId[r.ref]);
  }

  function sobreProjeto(p, slot) {
    let txt = '';
    let extra = '';
    switch (slot) {
      case 'stack': txt = `O ${nomeP(p)} usa:`; break;
      case 'cliente': txt = p.cl ? (p.ct ? `É uma contribuição minha: o projeto é de ${esc(p.cl)}.` : `Foi feito para ${esc(p.cl)}.`) : `É um projeto meu, ${p.c === 'open-source' ? 'aberto para qualquer um usar' : 'feito por conta própria'}. ${esc(frases(p.cx, 1))}`; break;
      case 'quando': txt = `${p.pe ? `Foi de ${esc(periodo(p.pe))}` : `É de ${esc(p.a)}`}.`; break;
      case 'situacao': txt = `${p.up ? `Último update em ${esc(p.up)}.` : ''}${p.url ? ` Dá para ver em ${link(p.url)}.` : ' O acesso é restrito, então as telas da página do projeto são o que dá para mostrar.'}`; break;
      case 'link': case 'repo':
        if (slot === 'repo' && !p.repo) txt = `O código do ${nomeP(p)} não é aberto${p.c === 'corporativo' ? ': é um sistema da empresa' : ''}.`;
        else if (p.url || p.repo) txt = [p.url && slot !== 'repo' ? `No ar: ${link(p.url)}` : '', p.repo ? `Código: ${link(p.repo, 'GitHub')}` : ''].filter(Boolean).join(' · ');
        else txt = `O ${nomeP(p)} não tem link público${p.c === 'corporativo' ? ' (é de uso interno da empresa)' : ''}, mas a matéria tem as telas e a explicação.`;
        break;
      case 'porque': txt = esc(p.cx || p.l); break;
      case 'resultado': txt = esc(p.im || p.l) + (p.m.length ? `<ul class="r-num">${p.m.map((m) => `<li><b>${esc(m.v)}</b> ${esc(m.r)}</li>`).join('')}</ul>` : ''); break;
      case 'papel': txt = esc(p.pa || `Fiz o projeto inteiro: ${p.l.toLowerCase()}.`); break;
      case 'decisoes': txt = p.de.length ? `Algumas decisões do ${nomeP(p)}:<ul>${p.de.map((d) => `<li><b>${esc(d.t)}.</b> ${esc(d.x)}</li>`).join('')}</ul>` : esc(p.d); break;
      case 'parecido': {
        const ps = parecidos(p);
        return { html: `Parecidos com o ${nomeP(p)}, pela tecnologia e pelo tipo:${cartoes(ps)}`, segue: ps.slice(0, 2).map((x) => `O que é o ${x.t}?`) };
      }
      default: {
        txt = `<b>${esc(p.t)}</b>: ${esc(p.l)}. ${esc(frases(p.d, 2))}`;
        const d = depoDe(p);
        if (d) extra = citacao(d);
      }
    }
    const segue = [
      slot !== 'stack' && `Que tecnologias o ${p.t} usa?`,
      slot !== 'resultado' && p.im && `Qual foi o resultado do ${p.t}?`,
      slot !== 'decisoes' && p.de.length && `Quais foram os desafios do ${p.t}?`,
      slot !== 'link' && (p.url || p.repo) && `Onde vejo o ${p.t}?`,
      slot !== 'parecido' && `Tem algum parecido com o ${p.t}?`,
    ].filter(Boolean).slice(0, 3);
    return { html: `${txt}${slot === 'stack' ? tags(p.k) : ''}${extra}${!slot || ['link', 'situacao', 'quando', 'cliente'].includes(slot) ? cartoes([p], 1) : ''}`, segue };
  }

  function sobreTecs(ks, q) {
    const nomes = ks.map((k) => TEC.get(k).rotulo);
    let ps;
    let txt;
    if (ks.length > 1 && /\b(e|com|mais)\b/.test(q)) {
      ps = P.filter((p) => ks.every((k) => TEC.get(k).ps.has(p)));
      if (ps.length) txt = `Com ${esc(lista(nomes))} juntos, tenho ${ps.length === 1 ? 'este' : 'estes'}:`;
    }
    if (!ps || !ps.length) {
      ps = [...new Set(ks.flatMap((k) => [...TEC.get(k).ps]))];
      txt = ks.length > 1 ? `Uso ${esc(lista(nomes))}, sim. Os projetos que usam:` : `Uso ${esc(nomes[0])}, sim. ${ps.length === 1 ? 'Está neste projeto' : `Está em ${ps.length} projetos daqui`}:`;
    }
    ps.sort((a, b) => (b.sc === 'no_ar') - (a.sc === 'no_ar'));
    return { html: txt + cartoes(ps), segue: [`Que tecnologias o ${ps[0].t} usa?`, 'Quais linguagens você mais usa?', ps[1] && `O que é o ${ps[1].t}?`].filter(Boolean) };
  }

  function sobreEmpresa(e) {
    const ts = base.trajetoria.filter((t) => t.e.startsWith(e.e));
    let h = ts.map((t) => `<p><b>${esc(t.c)}</b>, ${esc(periodo(t.p))}. ${esc(traco(t.x))}</p>`).join('');
    const segue = ['Como foi sua trajetória?'];
    if (e.e === 'Audicom') { h += `Os sistemas que fiz lá:${cartoes(P.filter((p) => p.c === 'corporativo'), 4)}`; segue.push('Você mexe com redes?'); }
    if (e.e === 'Algar') segue.push('Você fala inglês?');
    const d = base.depoimentos.find((d) => d.c.includes(e.e.split(' ')[0]));
    if (d) h += citacao(d);
    return { html: h, segue };
  }

  const ACOES = {
    trajetoria: () => ({
      html: `Do mais recente para o começo:<ol class="r-linha">${base.trajetoria.map((t) => `<li><b>${esc(t.e)}</b><span>${esc(t.c)}</span><small>${esc(periodo(t.p))}</small></li>`).join('')}</ol>Tem os detalhes de cada um <a href="${RAIZ}">na página Sobre</a> e no <a href="${RAIZ}Curriculo/">currículo</a>.`,
    }),
    audicom: () => ({ html: `Na Audicom fiz os sistemas que a operação usa todo dia:${cartoes(P.filter((p) => p.c === 'corporativo'), 6)}` }),
    tecnologias: () => ({
      html: `No dia a dia: JavaScript (com e sem framework), HTML e CSS, Python, C#, Rust, C e Bash. Para dados e login, quase sempre Firebase; para publicar, Cloudflare e GitHub Pages. Contando os projetos daqui, as que mais aparecem:${tags(maisUsadas.slice(0, 10).map(([, v]) => `${v.rotulo} · ${v.ps.size}`))}Pergunte por uma, tipo "Python" ou "Three.js", que eu mostro onde usei.`,
    }),
    passos: () => ({ html: `É assim:<ol class="r-passos">${base.passos.map((s) => `<li><b>${esc(s.titulo)}.</b> ${esc(s.texto)}</li>`).join('')}</ol><a href="${RAIZ}contratar/">Começar pela página Contratar</a>.` }),
    certificados: () => {
      const por = {};
      for (const c of base.certificados) por[c.e] = (por[c.e] || 0) + 1;
      const ord = Object.entries(por).sort((a, b) => b[1] - a[1]);
      return { html: `São ${base.certificados.length} certificados: ${esc(lista(ord.map(([e, n]) => `${n} ${e === 'Microsoft' ? 'da Microsoft (Azure, GitHub Copilot e IA)' : `de ${e}`}`)))}. Estão todos, com link para validar, <a href="${RAIZ}#estudos">na página Sobre</a>.` };
    },
    opensource: () => {
      const meus = P.filter((p) => p.c === 'open-source' && !p.ct);
      const contrib = P.filter((p) => p.ct);
      return { html: `Tenho ${meus.length} projetos abertos no <a href="https://github.com/Davicjc" target="_blank" rel="noopener">GitHub</a>, e contribuí com ${lista(contrib.map(nomeP))}. Alguns:${cartoes(meus, 4)}` };
    },
    contagem: () => {
      const por = {};
      for (const p of P) if (!p.ct) por[p.c] = (por[p.c] || 0) + 1;
      const partes = Object.entries(por).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${n} ${{ corporativo: 'na empresa', cliente: 'de clientes', 'open-source': 'open source', pessoal: 'pessoais', academico: 'da faculdade', produto: 'produtos meus' }[c] || c}`);
      return { html: `São ${base.total} projetos aqui: ${esc(lista(partes))}. Fora isso, ${P.filter((p) => p.ct).length} contribuições em projetos de outras pessoas.` };
    },
    clientes: () => {
      const ps = P.filter((p) => p.c === 'cliente');
      const nomes = [...new Set(ps.map((p) => p.cl).filter(Boolean))];
      return { html: `Já fiz projetos para ${esc(lista(nomes))}, além dos sistemas da Audicom Telecom e da Audicom Tecnologia. Alguns:${cartoes(ps, 4)}` };
    },
    recentes: () => {
      const ps = P.filter((p) => ['desenvolvimento', 'aguardando', 'prototipo'].includes(p.sc));
      return { html: `No que estou mexendo agora (${ps.length} em andamento):${cartoes(ps, 5)}` };
    },
    depoimentos: () => {
      const ds = [...base.depoimentos].sort(() => Math.random() - 0.5).slice(0, 2);
      return { html: `Tem ${base.depoimentos.length} depoimentos, de gestores, colegas e clientes. Dois deles:${ds.map(citacao).join('')}O resto está <a href="${RAIZ}#depoimentos">na página Sobre</a>.`, segue: ['Tem mais depoimentos?', 'Quais clientes você já atendeu?'] };
    },
    meta: () => ({
      html: `Agora estou no modo local do Skyhazy: sem IA, e quem responde também não é o Davi ao vivo. É uma busca escrita à mão: o MiniSearch roda aqui no seu navegador, entende jeitos diferentes de perguntar e erros de digitação e procura em ${base.intencoes.length} assuntos e em tudo o que está no site (${P.length} projetos, trajetória, depoimentos e certificados). O que você escreve não sai do seu computador.`,
    }),
  };

  function buscaLivre(q) {
    const qs = new Set(termos(q));
    if (!qs.size) return null;
    const rs = idxC.search(q.trim()).filter((r) => r.score > 4);
    if (!rs.length) return null;
    const vistos = new Set();
    const itens = [];
    for (const r of rs) {
      const d = textoDoc[r.id];
      const chave = d.tipo + (d.tipo === 'p' ? d.ref : '');
      if (vistos.has(chave) && d.tipo !== 'p') continue;
      vistos.add(chave);
      itens.push(d);
      if (itens.length === 3) break;
    }
    const trecho = (txt) => {
      const sents = String(txt).match(/[^.!?]+[.!?]*/g) || [];
      let melhor = '';
      let pontos = 0;
      for (const s of sents) {
        const n = s.split(/\s+/).filter((w) => qs.has(raiz(prep(w).trim()))).length;
        if (n > pontos) { pontos = n; melhor = s; }
      }
      return esc(traco(melhor.trim() || sents[0] || '')).replace(/[\p{L}\d]+/gu, (w) => (qs.has(raiz(prep(w).trim())) ? `<mark>${w}</mark>` : w));
    };
    const h = itens.map((d) => {
      if (d.tipo === 'p') { const p = porId[d.ref]; return `<li>${nomeP(p)}: ${trecho(d.x)}</li>`; }
      if (d.tipo === 't') { const t = base.trajetoria[d.ref]; return `<li><b>${esc(t.e)}</b> (${esc(periodo(t.p))}): ${trecho(t.x)}</li>`; }
      if (d.tipo === 'd') { const x = base.depoimentos[d.ref]; return `<li>${esc(x.n)} disse: “${trecho(x.x)}”</li>`; }
      if (d.tipo === 'c') { const c = base.certificados[d.ref]; return `<li>Certificado: ${esc(c.t)} (${esc(c.e)})</li>`; }
      const s = base.servicos.find((x) => x.id === d.ref);
      return `<li><a href="${RAIZ}contratar/">${esc(s.n)}</a>: ${trecho(d.x)}</li>`;
    });
    const p1 = itens.find((d) => d.tipo === 'p');
    return { html: `Não tenho uma resposta pronta para isso, mas o site fala disso aqui:<ul class="r-achados">${h.join('')}</ul>`, segue: p1 ? [`O que é o ${porId[p1.ref].t}?`] : [] };
  }

  function naoSei(q) {
    const m = q.match(/\b(usa|sabe|conhece|mexe com|trabalha com|programa em|tem projeto com|projeto com|projetos com)\s+([a-z0-9#+]+)/);
    if (m && !PARADAS.has(m[2])) {
      return { html: `Não tenho projeto com ${esc(m[2])} aqui no site. As que mais uso:${tags(maisUsadas.slice(0, 6).map(([, v]) => v.rotulo))}Se o seu projeto pede ${esc(m[2])}, me conta no <a href="mailto:contato@davicjc.com">e-mail</a> que a gente vê.` };
    }
    return { html: `Essa eu não sei responder por aqui. Me pergunta direto no <a href="mailto:contato@davicjc.com">e-mail</a> que eu respondo.`, segue: ['O que você sabe responder?'] };
  }

  const responderIntencao = (id) => {
    const i = intencoes[id];
    const r = i.acao ? ACOES[i.acao]() : { html: html(i.resposta) };
    return { ...r, segue: r.segue || i.segue || [] };
  };

  // ---------- responder ----------
  const responder = function responder(texto, ctx = {}) {
    const q = prep(texto);
    const novo = { ...ctx };
    const fim = (r, tipo) => ({ ...r, tipo, ctx: novo });
    if (!q.trim()) return null;
    if (/\b(o que voce sabe responder|o que posso perguntar|ajuda|help|menu)\b/.test(q)) {
      return fim({ html: `Pode perguntar de qualquer projeto pelo nome (tipo "NexusAtlas" ou "ToquePad"), de uma tecnologia ("tem projeto com Python?"), da minha trajetória, de quanto custa um site, dos meus clientes, certificados e depoimentos. Dá para emendar também: "e quais tecnologias ele usa?".`, segue: base.sugestoes.slice(0, 3) }, 'ajuda');
    }
    if (META.test(q)) return fim(responderIntencao('meta'), 'meta');
    if (/\b(quantos anos (voce )?(tem|faz)|sua idade|qual (a )?(sua )?idade)\b/.test(q) && !/experiencia|carreira|programa/.test(q)) return fim(responderIntencao('privado'), 'intencao:privado');

    const projs = acharProjetos(q);
    const slot = acharSlot(q);
    const emenda = /^ e (o|a|os|as|do|da|no|na|sobre|quanto|quais|qual)? ?/.test(q) && q.trim().split(' ').length <= 5;
    const pron = PRONOME.test(q);

    // 1. projeto citado
    if (projs.length === 1) {
      const p = projs[0];
      const s = slot || (emenda ? ctx.slot : null);
      novo.proj = p.id; novo.slot = s;
      return fim(sobreProjeto(p, s), 'projeto:' + p.id);
    }
    if (projs.length > 1) {
      novo.lista = projs.map((p) => p.id);
      return fim({ html: `Achei ${projs.length}:${cartoes(projs)}`, segue: projs.slice(0, 3).map((p) => `O que é o ${p.t}?`) }, 'lista');
    }

    // 2. continuação da conversa ("e quais tecnologias ele usa?", "tem algum parecido?")
    const curta = q.trim().split(' ').length <= 6;
    if (ctx.proj && slot && (pron || emenda || (curta && ['parecido', 'resultado', 'decisoes', 'papel', 'repo'].includes(slot)))) {
      novo.slot = slot;
      return fim(sobreProjeto(porId[ctx.proj], slot), 'seguir:' + ctx.proj);
    }

    // 3. pessoa dos depoimentos
    const pi = acharPessoa(q);
    const it = intencao(q);
    if (pi >= 0 && !(it && it.cobre >= 0.9)) {
      const d = base.depoimentos[pi];
      return fim({ html: `${esc(d.n)} é ${esc(d.c.replace(' · ', ' na '))}. O que disse:${citacao(d)}`, segue: ['Tem mais depoimentos?'] }, 'pessoa');
    }

    // 4. assunto pronto com boa certeza
    if (it && it.cobre >= 0.75) { novo.proj = null; return fim(responderIntencao(it.id), 'intencao:' + it.id); }

    // 5. tecnologia
    const tecs = acharTecs(q);
    if (tecs.length) { novo.tec = tecs; return fim(sobreTecs(tecs, q), 'tec:' + tecs.join('+')); }

    // 5b. setor ("projeto pra clínica", "tem algum jogo?")
    const setor = SETORES.find(([re]) => re.test(q));
    if (setor && !(it && it.cobre >= 0.9)) {
      const ps = setor[2].map((id) => porId[id]).filter(Boolean);
      return fim({ html: `Na área de ${setor[1]}, tenho ${ps.length === 1 ? 'este' : 'estes'}:${cartoes(ps)}`, segue: ps.slice(0, 2).map((p) => `O que é o ${p.t}?`).concat('Como te contratar?') }, 'setor');
    }
    if (/\b(loja virtual|ecommerce|e commerce|loja online)\b/.test(q)) {
      return fim({ html: `Loja virtual eu ainda não tenho aqui no portfólio. Se é o que você precisa, me conta <a href="${RAIZ}contratar/">na página Contratar</a> que eu digo como faria.`, segue: ['Quanto custa?', 'Você faz sistema?'] }, 'loja');
    }

    // 6. empresa
    const e = acharEmpresa(q);
    if (e) return fim(sobreEmpresa(e), 'empresa:' + e.e);

    // 7. tipo de projeto ("projetos de clientes", "projetos pessoais")
    if (/\b(projetos?|trabalhos?|sistemas?|sites?|apps?|feitos?|fez)\b/.test(q)) {
      const c = CATEG.find(([re]) => re.test(q));
      if (c) {
        const ps = P.filter((p) => p.c === c[1] && !p.ct);
        if (ps.length) return fim({ html: `${base.categorias[c[1]].nome} (${ps.length}):${cartoes(ps, 6)}` }, 'categoria:' + c[1]);
      }
    }

    // 8. continuação só com o assunto ("e o resultado?")
    if (ctx.proj && slot && q.trim().split(' ').length <= 5) return fim(sobreProjeto(porId[ctx.proj], slot), 'seguir:' + ctx.proj);

    // 9. tecnologia que não aparece em lugar nenhum do site
    const desconhecida = q.match(/\b(usa|usando|sabe|conhece|mexe com|trabalha com|programa em|em|no|tem projeto com|projeto com|projetos com)\s+([a-z0-9#+]{3,})/);
    if (desconhecida && !VOCAB.has(desconhecida[2]) && !PARADAS.has(desconhecida[2])) return fim(naoSei(q), 'naosei');

    // 10. assunto pronto com certeza média
    if (it && it.cobre >= 0.5 && it.fortes > 0) return fim(responderIntencao(it.id), 'intencao:' + it.id);

    // 11. busca livre em tudo o que está no site
    const livre = buscaLivre(q);
    if (livre) return fim(livre, 'busca');
    return fim(naoSei(q), 'naosei');
  };
  // para a Skyhazy: achar projetos citados numa resposta da IA e mostrar os cartões
  responder.projetos = P;
  responder.cartoes = (ps, max) => cartoes(ps, max);
  responder.citados = (texto) => {
    const t = prep(texto);
    return apelidos.filter(([a]) => a.length >= 4 && t.includes(' ' + a + ' ')).map(([, id]) => porId[id]).filter((p, i, xs) => xs.indexOf(p) === i);
  };
  return responder;
}
