// davicjc.com v4 — gera o site a partir de conteudo/*.json. Sem painel, sem banco, sem dependências.
// Uso: node tools/v4/build.mjs   (Node 20+)
// Páginas: / (sobre), /trabalhos/, /trabalhos/<id>/, /contratar/, /cafe/, 404.html, sitemap.xml e _redirects.

import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { pixPayload, qrSvg } from '../../assets/v4/qr.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
// carimbo de versão pelo conteúdo: arquivo mudou, o navegador baixa de novo
const ver = (arq) => createHash('sha1').update(readFileSync(join(RAIZ, 'assets/v4', arq))).digest('hex').slice(0, 8);
const asset = (r, arq) => `${r}assets/v4/${arq}?v=${ver(arq)}`;
const ler = (f) => JSON.parse(readFileSync(join(RAIZ, 'conteudo', f), 'utf8'));
const sobre = ler('sobre.json');
const projetos = ler('projetos.json');
const skyhazy = ler('skyhazy.json');
const parceiros = ler('parceiros.json');
const servicos = ler('servicos.json');
const cafe = ler('cafe.json');
const perguntas = ler('perguntas.json');

const SITE = 'https://davicjc.com';
const VERSAO = '4.0.0';
const FOOTER = '<script src="https://footer.davicjc.com/projetos/footer-davi/footer_davicjc.js"></script>';

// ---------- utilidades ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const porId = Object.fromEntries(projetos.map((p) => [p.id, p]));
const CATEGORIAS = {
  corporativo: { nome: 'Na empresa', curto: 'na empresa' },
  cliente: { nome: 'Clientes', curto: 'cliente' },
  'open-source': { nome: 'Open source', curto: 'open source' },
  produto: { nome: 'Produtos', curto: 'produto' },
  academico: { nome: 'Faculdade', curto: 'faculdade' },
  pessoal: { nome: 'Projetos pessoais', curto: 'pessoal' },
};
const SITUACAO = {
  no_ar: ['No ar', ''],
  desenvolvimento: ['Em desenvolvimento', 'dev'],
  aguardando: ['Esperando o cliente', 'dev'],
  historico: ['Projeto da faculdade', 'parado'],
  abandonado: ['Parado', 'parado'],
  prototipo: ['Protótipo', 'dev'],
};
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const dataCurta = (iso) => { const [a, m, d] = iso.split('-'); return `${+d} ${MESES[m - 1]} ${a}`; };
const situacao = (p) => p.atualizado ? `<span class="situacao">atualizado em ${dataCurta(p.atualizado)}</span>` : '';
const img800 = (src) => { const m = src.replace(/\.webp$/, '-800.webp'); return existsSync(join(RAIZ, m)) ? m : null; };
function foto(src, alt, r, { sizes = '(max-width: 640px) 100vw, 50vw', lazy = true, cls = '' } = {}) {
  if (!src) return '';
  const p = img800(src);
  const srcset = p ? ` srcset="${r}${p} 800w, ${r}${src} 1200w" sizes="${sizes}"` : '';
  return `<img src="${r}${src}"${srcset} alt="${esc(alt)}" width="1200" height="750"${lazy ? ' loading="lazy" decoding="async"' : ''}${cls ? ` class="${cls}"` : ''}>`;
}
const minutos = (p) => Math.max(2, Math.round([p.descricao, p.contexto, p.impacto, p.papel, ...(p.decisoes || []).map((d) => d.texto), ...(p.sistemas || []).map((s) => [s.texto, ...(s.itens || [])].join(' ')), ...(p.funcoes || []).flatMap((g) => g.itens)].join(' ').split(/\s+/).length / 200));
const hoje = new Date();
const dataLonga = hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });

const MONO = `<svg viewBox="12 6.5 79.5 87" aria-hidden="true"><path d="M30 39V22H48A28 28 0 0 1 48 78H30V61" fill="none" stroke="currentColor" stroke-width="9" stroke-linejoin="round"/><circle cx="30" cy="50" r="7" fill="#1E7B48"/></svg>`;
const SETA = '<span class="seta" aria-hidden="true">→</span>';

// ---------- moldura comum ----------
const MENU = [
  ['', 'Sobre mim', 'sobre'],
  ['trabalhos/', 'Trabalhos', 'trabalhos'],
  ['contratar/', 'Contratar', 'contratar'],
  ['cafe/', 'Café', 'cafe'],
];

// Skyhazy (assistente flutuante): conhecimento do modo local + contexto público da IA
function gerarConhecimento() {
  // "Pergunte sobre mim": o conhecimento vai num JSON à parte (carregado quando a página fica ociosa)
  const conhecimento = {
    skyhazy: { pergunta: skyhazy.pergunta, quem: skyhazy.quem },
    total: projetos.filter((p) => !p.contribuicao).length,
    sugestoes: perguntas.sugestoes,
    intencoes: perguntas.intencoes,
    categorias: CATEGORIAS,
    projetos: projetos.map((p) => ({
      id: p.id, t: p.titulo, l: p.tagline, d: p.descricao || '', cx: p.contexto || '', im: p.impacto || '', pa: p.papel || '',
      de: (p.decisoes || []).map((x) => ({ t: x.titulo, x: x.texto })), k: p.stack || [], cl: p.cliente || '',
      c: p.categoria, up: p.atualizado ? dataCurta(p.atualizado) : '', sc: p.situacao, a: p.ano || '', pe: p.periodo || '',
      img: p.imagem ? (img800(p.imagem) || p.imagem) : '', url: p.demo || p.url || '', repo: p.repo || '', ct: !!p.contribuicao,
      m: (p.metricas || []).map((x) => ({ v: x.valor, r: x.rotulo })),
      fu: (p.funcoes || []).map((g) => ({ g: g.grupo, i: g.itens })),
    })),
    trajetoria: sobre.trajetoria.map((t) => ({ e: t.empresa, c: t.cargo, p: t.periodo, x: t.texto, pr: t.progressao || '', at: !!t.atual })),
    formacao: sobre.formacao,
    depoimentos: sobre.depoimentos.map((d) => ({ n: d.nome, c: d.cargo, x: d.texto || d.citacao || '' })),
    certificados: sobre.certificados.map((c) => ({ t: c.titulo, e: c.emissor })),
    servicos: servicos.servicos.map((x) => ({ id: x.id, n: x.nome, r: x.resumo, i: x.itens })),
    passos: servicos.passos,
    parceiros: parceiros.parceiros.map((x) => x.nome),
  };
  // contexto público da Skyhazy (a IA do site): curto, só fatos que já estão no site
  const semHtml = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/\{raiz\}/g, '').replace(/\{total\}/g, conhecimento.total).replace(/\s+—\s+/g, ', ').replace(/\s+/g, ' ').trim();
  const certPor = {};
  for (const c of sobre.certificados) certPor[c.emissor] = (certPor[c.emissor] || 0) + 1;
  const linhasSky = [
    `# Sobre o Skyhazy (você)`,
    ...skyhazy.quem,
    ``,
    `# Davi Castro`,
    `${sobre.cargo} em ${sobre.local}. ${semHtml(sobre.lead)}`,
    ...sobre.resumo.map(semHtml),
    ...sobre.fatos.map((f) => `${f.rotulo}: ${f.valor}`),
    `Site: https://davicjc.com · e-mail contato@davicjc.com · GitHub Davicjc · LinkedIn in/davicjc · currículo em PT e EN no site (/Curriculo/).`,
    `# Trajetória (mais recente primeiro)`,
    ...sobre.trajetoria.map((t) => `- ${t.empresa}: ${t.cargo} (${t.periodo.replace(/\s+—\s+/g, ' a ')}). ${semHtml(t.texto)}`),
    `# Formação`,
    ...sobre.formacao.map((x) => `- ${x.curso}, ${x.escola} (${x.periodo.replace(/\s+—\s+/g, ' a ')}).`),
    `Certificados: ${sobre.certificados.length} (${Object.entries(certPor).map(([e, n]) => `${n} ${e}`).join(', ')}).`,
    `# Serviços para clientes`,
    ...servicos.servicos.map((x) => `- ${x.nome}: ${x.resumo} ${x.itens.join('; ')}.`),
    `Como funciona: ${servicos.passos.map((p) => p.titulo).join(' > ')}. Valor e prazo saem numa proposta por escrito. Manutenção mensal opcional, paga por Pix. Pedido pela página /contratar/.`,
    `# Projetos (${conhecimento.total}, mais ${projetos.filter((p) => p.contribuicao).length} contribuições)`,
    ...projetos.map((p) => `- ${p.titulo} [${p.contribuicao ? 'contribuição, ' : ''}${CATEGORIAS[p.categoria]?.curto}, ${p.ano || ''}${p.cliente ? `, para ${p.cliente}` : ''}]: ${p.tagline}. Stack: ${(p.stack || []).slice(0, 5).join(', ')}.`),
    `# Depoimentos`,
    ...sobre.depoimentos.map((d) => `- ${d.nome} (${d.cargo}): "${semHtml(d.texto || d.citacao || '').split(/(?<=[.!?])\s/)[0]}"`),
    `# Respostas prontas do Davi`,
    ...perguntas.intencoes.filter((i) => i.resposta && ['trabalho', 'experiencia', 'redes', 'linux', 'ia', 'favorito', 'forte', 'api', 'equipe', 'identidade', 'app', 'ingles', 'mora', 'vaga'].includes(i.id)).map((i) => `- ${i.frases[0]}: ${semHtml(i.resposta)}`),
  ];
  writeFileSync(join(RAIZ, 'assets/v4/skyhazy.txt'), linhasSky.join('\n') + '\n');
  const jsonConhecimento = JSON.stringify(conhecimento);
  writeFileSync(join(RAIZ, 'assets/v4/pergunte.json'), jsonConhecimento);
  return createHash('sha1').update(jsonConhecimento).digest('hex').slice(0, 8);
}
const VERSAO_PERGUNTE = gerarConhecimento();

function pagina({ caminho, titulo, descricao, atual, corpo, scripts = [], imagemOg = 'brand/og.png', jsonld = null, semContato = false, classe = '' }) {
  const prof = caminho ? caminho.split('/').filter(Boolean).length : 0;
  const r = '../'.repeat(prof);
  const url = SITE + '/' + caminho;
  const menu = MENU.map(([h, t, id]) => `<li${id === 'cafe' ? ' class="cafe-link"' : ''}><a href="${r}${h}"${id === atual ? ' aria-current="page"' : ''}>${t}</a></li>`).join('');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="darkreader-lock">
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#f6f1e7">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Davi Castro">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/${imagemOg}">
<meta name="twitter:card" content="summary_large_image">
<meta name="author" content="Davi Castro">
<meta name="generator" content="davicjc v${VERSAO}">
<link rel="icon" href="${r}brand/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${r}favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="${r}brand/apple-touch-icon.png">
<link rel="manifest" href="${r}site.webmanifest">
<link rel="preload" href="${r}assets/v4/fonts/bricolage-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${r}assets/v4/fonts/plex-sans-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset(r, 'v4.css')}">
<script>document.documentElement.classList.add('js')</script>
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head>
<body${classe ? ` class="${classe}"` : ''}>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo">
  <div class="caixa">
    <a class="marca" href="${r}" aria-label="Davi Castro, página inicial">${MONO}<span>Davi Castro</span></a>
    <nav aria-label="Principal">
      <button class="abrir-menu" type="button" aria-expanded="false" aria-controls="menu"><span aria-hidden="true"></span>Menu</button>
      <ul class="menu" id="menu">${menu}</ul>
    </nav>
  </div>
</header>
<main id="conteudo">
${corpo}
</main>
${semContato ? '' : contato(r)}
<script type="module" src="${asset(r, 'site.js')}"></script>
${scripts.map((s) => `<script type="module" src="${asset(r, s)}"></script>`).join('\n')}
<script type="module" src="${asset(r, 'skyhazy.js')}" data-raiz="${r}" data-motor="${asset(r, 'pergunte.js')}" data-dados="${r}assets/v4/pergunte.json?v=${VERSAO_PERGUNTE}"></script>
${FOOTER}
</body>
</html>
`;
}

function contato(r) {
  const canais = sobre.contatos.map((c) => `<a href="${esc(c.url)}"${c.url.startsWith('http') ? ' rel="me noopener" target="_blank"' : ''}><span>${esc(c.rotulo)}</span><b>${esc(c.valor)}</b></a>`).join('');
  return `<footer class="contato" id="contato">
  <div class="caixa">
    <h2>Bora conversar?</h2>
    <p class="sub">Seja para um projeto ou só para trocar uma ideia, me chama por onde for mais fácil.</p>
    <nav class="canais" aria-label="Contato">${canais}</nav>
    <div class="rodape">
      <span>© ${hoje.getFullYear()} ${esc(sobre.nome_completo)} · ${esc(sobre.local)}</span>
      <span><a href="${r}Curriculo/">Currículo</a> · <a href="${r}brand/">Manual da marca</a> · <a href="${esc(sobre.orcid)}" rel="me noopener" target="_blank">ORCID</a></span>
    </div>
  </div>
</footer>`;
}


// Faixa "Parceiros": marcas que passam devagar; cada uma abre um cartão (dialog) com como foi e os projetos.
function parceirosSecao() {
  // "rotulo": logo que é só ícone ganha o nome da empresa escrito ao lado.
  const marca = (p) => p.logo
    ? `<img src="${p.logo}" alt="" loading="lazy" decoding="async">${p.rotulo ? `<span class="marca-nome">${esc(p.rotulo)}</span>` : ''}`
    : `<span class="marca-texto ${p.fonte === 'serif' ? 'serif' : 'display'}">${esc(p.marca || p.nome)}</span>`;
  const botao = (p, copia) => `<li${copia ? ' aria-hidden="true"' : ''}><button type="button" class="parceiro" data-parceiro="${p.id}"${copia ? ' tabindex="-1"' : ''} aria-label="${esc(p.nome)}: ver como foi">${marca(p)}</button></li>`;
  // Só entra o que já foi aprovado ou está no ar/em beta: projeto "aguardando" (cliente ainda não aprovou)
  // ou "abandonado" não aparece, e o parceiro que só tem projetos assim sai da faixa.
  const visivel = (x) => !['aguardando', 'abandonado'].includes(x.situacao);
  // "sempre": parceiro que o Davi quer na faixa mesmo com projeto fora do ar.
  const projsDe = (p) => (p.projetos || []).map((id) => projetos.find((x) => x.id === id)).filter((x) => x && (p.sempre || visivel(x)));
  const lista = parceiros.parceiros.filter((p) => !(p.projetos || []).length || projsDe(p).length);
  const cartoes = lista.map((p) => {
    const projs = projsDe(p);
    const capa = projs.find((x) => x.imagem);
    const itens = projs.map((x) => `<li><a href="trabalhos/${x.id}/"${x.imagem ? ` data-foto="${x.imagem}" data-titulo="${esc(x.titulo)}"` : ''}>${x.imagem ? `<img src="${x.imagem.replace(/\.webp$/, '-800.webp')}" onerror="this.onerror=null;this.src='${x.imagem}'" alt="" loading="lazy">` : '<i></i>'}<span><b>${esc(x.titulo)}</b><small>${esc(x.tagline)}</small></span>${SETA}</a></li>`).join('');
    const vitrine = capa
      ? `<figure class="cp-vitrine"><img src="${capa.imagem}" alt="Tela do projeto ${esc(capa.titulo)}" class="cp-foto"></figure>`
      : `<div class="cp-vitrine sem-foto"><div class="cp-logo">${marca(p)}</div></div>`;
    return `<template id="parceiro-${p.id}">
      <article class="cartao-parceiro${itens ? '' : ' sem-projetos'}" style="--marca:${esc(p.cor || '#1f1c17')}">
        ${vitrine}
        <div class="cp-corpo">
          <div class="cp-sobre">
            <header class="cp-cab">
              ${capa ? `<div class="cp-selo">${marca(p)}</div>` : ''}
              <div><h3 id="cp-titulo">${esc(p.nome)}</h3><p class="cp-meta">${esc(p.relacao)}<span aria-hidden="true">·</span>${esc(p.quando)}</p></div>
            </header>
            <p class="cp-texto">${esc(p.texto)}</p>
          </div>
          ${itens ? `<div class="cp-entregas"><h4 class="cp-sub">${projs.length > 1 ? `Projetos <span>${projs.length}</span>` : 'Projeto'}</h4><ul class="cp-projetos">${itens}</ul></div>` : ''}
        </div>
      </article>
    </template>`;
  }).join('');
  return `<section class="secao parceiros" aria-labelledby="parceiros-t">
  <div class="caixa parceiros-cab">
    <div>
      <p class="chapeu">parceiros</p>
      <h2 class="secao-titulo" id="parceiros-t">${esc(parceiros.titulo)}</h2>
      <p class="secao-sub">${esc(parceiros.sub)}</p>
    </div>
    <button type="button" class="ver-grade" aria-pressed="false" aria-controls="trilho-parceiros" aria-label="Ver todas as marcas" title="Ver todas as marcas"><span class="ico-grade" aria-hidden="true">${'<i></i>'.repeat(9)}</span></button>
  </div>
  <div class="faixa-marcas">
    <ul class="trilho" id="trilho-parceiros">${lista.map((p) => botao(p)).join('')}${lista.map((p) => botao(p, true)).join('')}</ul>
  </div>
  ${cartoes}
  <dialog class="dialogo-parceiro" aria-labelledby="cp-titulo">
    <button type="button" class="cp-fechar" aria-label="Fechar">×</button>
    <div class="cp-alvo"></div>
  </dialog>
</section>`;
}

// ---------- 1. Sobre mim (home) ----------
function home() {
  const r = '';
  const fatos = sobre.fatos.map((f) => `<div><dt>${esc(f.rotulo)}</dt><dd>${esc(f.valor)}</dd></div>`).join('');
  const resumo = sobre.resumo.map((p) => `<p>${esc(p)}</p>`).join('');
  // Trajetória agrupada por empresa: logo e período total na esquerda, cargos (e os degraus dentro de cada um) na direita.
  const periodo = (t) => esc(t).replace(/\s*—\s*/g, ' – ');
  const empresas = [];
  for (const e of sobre.trajetoria) {
    const ultima = empresas[empresas.length - 1];
    if (ultima && ultima.empresa === e.empresa) ultima.cargos.push(e);
    else empresas.push({ empresa: e.empresa, logo: e.logo, cargos: [e] });
  }
  const sigla = (nome) => nome.split(/\s+/).filter((w) => /^[A-ZÀ-Ú]/.test(w)).slice(0, 2).map((w) => w[0]).join('');
  const trajetoria = empresas.map((g) => {
    const fim = g.cargos[0].periodo.split('—').pop().trim();
    const inicio = g.cargos[g.cargos.length - 1].periodo.split('—')[0].trim();
    const total = g.cargos.length > 1 ? `${inicio} — ${fim}` : g.cargos[0].periodo;
    const [nome, detalhe] = g.empresa.split(' · ');
    const logo = g.logo
      ? `<img src="${g.logo}" alt="Logo da ${esc(nome)}" loading="lazy" decoding="async">`
      : `<span aria-hidden="true">${esc(sigla(nome))}</span>`;
    const cargos = g.cargos.map((c) => {
      const degraus = c.progressao
        ? `<ol class="degraus" aria-label="Como foi a evolução">${c.progressao.split('→').map((d, i, a) => `<li${i === a.length - 1 ? ' class="fim"' : ''}>${esc(d.trim())}</li>`).join('')}</ol>`
        : '';
      return `<li class="cargo${c.atual ? ' atual' : ''}">
          <div class="cargo-topo"><h4>${esc(c.cargo)}</h4><span class="quando">${periodo(c.periodo)}</span>${c.atual ? '<span class="agora">agora</span>' : ''}</div>
          ${degraus}
          <p>${esc(c.texto)}</p>
        </li>`;
    }).join('');
    return `<li class="empresa surge">
      <div class="empresa-cab">
        <div class="empresa-logo${g.logo ? '' : ' sigla'}">${logo}</div>
        <div>
          <h3>${esc(nome)}</h3>
          ${detalhe ? `<div class="empresa-detalhe">${esc(detalhe)}</div>` : ''}
          <div class="quando">${periodo(total)}</div>
        </div>
      </div>
      <ol class="cargos">${cargos}</ol>
    </li>`;
  }).join('');

  const [primeiro, ...resto] = sobre.depoimentos;
  const dep = (d, grande) => {
    const proj = d.projeto && projetos.find((p) => p.titulo === d.projeto);
    return `<figure class="depoimento surge${grande ? ' grande' : ''}">
      <blockquote>${esc(d.texto)}</blockquote>
      <figcaption>
        <img src="${r}${esc(d.foto)}" alt="" width="44" height="44" loading="lazy">
        <div>${d.linkedin ? `<a href="${esc(d.linkedin)}" rel="noopener" target="_blank"><b>${esc(d.nome)}</b></a>` : `<b>${esc(d.nome)}</b>`}<span>${esc(d.cargo)}</span>
        ${proj ? `<a class="ligado" href="${r}trabalhos/${proj.id}/">ver o projeto →</a>` : ''}</div>
      </figcaption>
    </figure>`;
  };
  const depoimentos = dep(primeiro, true) + resto.map((d) => dep(d, false)).join('');

  const grupos = {};
  for (const c of sobre.certificados) (grupos[c.emissor] ||= []).push(c);
  // Certificado abre num pop-up com as prévias em webp (tools/v4/previas-certificados.py); o PDF fica para baixar.
  const medidasCert = existsSync(join(RAIZ, 'tools/v4/previas-certificados.json')) ? JSON.parse(readFileSync(join(RAIZ, 'tools/v4/previas-certificados.json'), 'utf8')) : {};
  const slugCert = (url) => decodeURIComponent(url).replace(/^certificados\//, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\.pdf$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const cursos = Object.entries(grupos).map(([emissor, lista]) => `<li><details>
      <summary>${esc(emissor)}<span class="qtd">${lista.length} ${lista.length > 1 ? 'cursos' : 'curso'}</span><span class="mais" aria-hidden="true"></span></summary>
      <ul>${lista.map((c) => {
        const pdf = c.links.find((l) => l.label === 'pdf');
        const val = c.links.find((l) => l.label === 'validar');
        const fol = pdf && medidasCert[slugCert(pdf.url)];
        if (pdf && fol) {
          const slug = slugCert(pdf.url);
          const previas = fol.map(([w, h], i) => `certificados/previas/${slug}-${i + 1}.webp ${w}x${h}`).join('|');
          return `<li class="cert"><span>${esc(c.titulo)}</span><a class="cert-ver" href="${r}${esc(pdf.url)}" target="_blank" rel="noopener" data-previas="${esc(previas)}" data-titulo="${esc(c.titulo)}" data-emissor="${esc(emissor)}"${val ? ` data-validar="${esc(val.url)}"` : ''} aria-label="Ver o certificado: ${esc(c.titulo)}">ver</a></li>`;
        }
        return `<li><span>${esc(c.titulo)}</span>${pdf ? `<a href="${r}${esc(pdf.url)}" target="_blank" rel="noopener">ver pdf</a>` : val ? `<a href="${esc(val.url)}" target="_blank" rel="noopener">validar</a>` : ''}</li>`;
      }).join('')}</ul>
    </details></li>`).join('');
  const dialogoCert = `<dialog class="dialogo-cert" aria-labelledby="cert-titulo">
      <header class="cert-topo">
        <div class="cert-cab"><p class="cert-emissor"></p><h3 id="cert-titulo"></h3></div>
        <div class="cert-acoes">
          <a class="cert-validar" target="_blank" rel="noopener">Validar</a>
          <a class="cert-pdf" download>Baixar PDF</a>
          <button type="button" class="cp-fechar cert-fechar" aria-label="Fechar">×</button>
        </div>
      </header>
      <div class="cert-folhas" tabindex="-1"></div>
      <footer class="cert-pe">
        <button type="button" class="cert-passo" data-passo="-1" aria-label="Certificado anterior">←</button>
        <span class="cert-pos"></span>
        <button type="button" class="cert-passo" data-passo="1" aria-label="Próximo certificado">→</button>
      </footer>
    </dialog>`;

  const f = sobre.formacao[0];
  const corpo = `
<section class="hero" aria-labelledby="oi">
  <div class="hero-fundo" aria-hidden="true"></div>
  <div class="caixa">
    <div class="hero-texto">
      <p class="chapeu">${esc(sobre.cargo)} · ${esc(sobre.local)}</p>
      <h1 id="oi">Oi, eu sou o Davi<span class="aceno" aria-hidden="true">.</span></h1>
      <p class="lead">${sobre.lead.split('\n').map(esc).join('<br>')}</p>
      <div class="botoes">
        <a class="botao" href="trabalhos/">Ver meus trabalhos ${SETA}</a>
        <a class="botao leve" href="contratar/">Contratar</a>
      </div>
    </div>
    <dl class="fatos">${fatos}</dl>
    <figure class="retrato rosto-3d" data-foto="fotos/me/davi.webp">
      <span class="fita" aria-hidden="true"></span>
      <div class="moldura">
        <img src="fotos/me/davi.webp" srcset="fotos/me/davi-360.webp 360w, fotos/me/davi.webp 539w" sizes="(max-width: 820px) 280px, 360px" alt="Foto do Davi Castro, de camiseta preta e mochila" width="539" height="718" fetchpriority="high">
        <figcaption><b>Davi Castro</b><span>Uberlândia, 2026</span></figcaption>
      </div>
    </figure>
  </div>
</section>

<section class="secao" aria-labelledby="quem">
  <div class="estreita">
    <p class="chapeu">quem sou</p>
    <h2 class="secao-titulo" id="quem">Um pouco mais sobre mim</h2>
    <div class="sobre-texto surge">${resumo}</div>
  </div>
</section>

<section class="secao" aria-labelledby="caminho">
  <div class="caixa">
    <p class="chapeu">trajetória</p>
    <h2 class="secao-titulo" id="caminho">Por onde eu passei</h2>
    <p class="secao-sub">Passei por suporte, relacionamento com clientes e desenvolvimento. Cada lugar me ensinou a ouvir quem usa o sistema.</p>
    <ol class="linha-tempo">${trajetoria}</ol>
  </div>
</section>

${parceirosSecao()}

<section class="secao faixa" id="depoimentos" aria-labelledby="dizem">
  <div class="caixa">
    <p class="chapeu">depoimentos</p>
    <h2 class="secao-titulo" id="dizem">O que dizem do meu trabalho</h2>
    <p class="secao-sub">Gente com quem eu trabalhei: gestores, colegas e clientes.</p>
    <div class="depoimentos">${depoimentos}</div>
  </div>
</section>

<section class="secao" id="estudos" aria-labelledby="estudo">
  <div class="caixa">
    <p class="chapeu">escolas e cursos</p>
    <h2 class="secao-titulo" id="estudo">Onde eu estudei</h2>
    <p class="secao-sub">A faculdade e os cursos que fiz por fora. Clique em qualquer curso para ver o certificado.</p>
    <div class="estudos">
      <div class="escola surge">
        <h3>${esc(f.curso)}</h3>
        <div class="quando">${esc(f.escola)} · ${esc(f.periodo)}</div>
      </div>
      <ul class="cursos">${cursos}</ul>
    </div>
    ${dialogoCert}
  </div>
</section>`;

  const jsonld = {
    '@context': 'https://schema.org', '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person', name: sobre.nome, alternateName: 'davicjc', jobTitle: sobre.cargo, url: SITE + '/',
      image: SITE + '/fotos/me/davi.webp', address: { '@type': 'PostalAddress', addressLocality: 'Uberlândia', addressRegion: 'MG', addressCountry: 'BR' },
      worksFor: { '@type': 'Organization', name: 'Audicom Telecom' },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidade de Uberaba (Uniube)' },
      sameAs: ['https://github.com/Davicjc', 'https://linkedin.com/in/davicjc', sobre.orcid],
    },
  };
  return pagina({ caminho: '', atual: 'sobre', titulo: 'Davi Castro · desenvolvedor full stack em Uberlândia', descricao: sobre.lead.replace(/\s*\n\s*/g, ' '), corpo, jsonld, scripts: ['inicio.js', 'rosto.js', 'parceiros.js', 'certificados.js'], classe: 'tem-hero' });
}

// ---------- 2. Trabalhos ----------
function trabalhos() {
  const r = '../';
  const manchete = projetos.find((p) => p.manchete) || projetos.find((p) => p.destaque) || projetos[0];
  const notas = ['nexusatlas', 'rainbowpub', 'cjctune', 'toquepad'].filter((id) => id !== manchete.id).slice(0, 3).map((id) => porId[id]).filter(Boolean);
  const contagem = {};
  for (const p of projetos) contagem[p.categoria] = (contagem[p.categoria] || 0) + 1;
  const filtros = [['todos', 'Todos', projetos.length], ...Object.entries(CATEGORIAS).filter(([k]) => contagem[k]).map(([k, v]) => [k, v.nome, contagem[k]])]
    .map(([k, t, n], i) => `<button type="button" data-filtro="${k}" aria-pressed="${i === 0}">${t}<span class="n">${n}</span></button>`).join('');
  const cards = projetos.map((p) => `<li data-cat="${p.categoria}" class="surge">
      <a class="card" href="${p.id}/">
        <div class="foto">${foto(p.imagem, `Tela do ${p.titulo}`, r)}${p.contribuicao ? '<span class="etiqueta">contribuição</span>' : ''}</div>
        <div>
          <h3>${esc(p.titulo)}</h3>
          <p>${esc(p.tagline)}</p>
          <div class="meta"><span>${esc(CATEGORIAS[p.categoria]?.curto || '')}${p.ano ? ' · ' + esc(p.ano) : ''}</span>${situacao(p)}</div>
        </div>
      </a>
    </li>`).join('');


  const corpo = `
<div class="caixa">
  <header class="cabecalho-jornal">
    <div class="titulo">
      <h1>Trabalhos</h1>
      <p class="lema">Tudo o que eu construí, contado como notícia: o que é, para quem e o que mudou.</p>
    </div>
    <div class="edicao"><span>${esc(dataLonga)}</span><span>${projetos.filter((p) => !p.contribuicao).length} projetos</span><span>Uberlândia, MG</span></div>
  </header>

  <section class="capa" aria-label="Destaques">
    <article class="manchete">
      <a href="${manchete.id}/">
        <div class="foto">${foto(manchete.imagem, `Tela do ${manchete.titulo}`, r, { sizes: '(max-width: 980px) 100vw, 60vw', lazy: false })}</div>
        <p class="chapeu">manchete · ${esc(CATEGORIAS[manchete.categoria]?.curto)}</p>
        <h2>${esc(manchete.titulo)}: ${esc(manchete.tagline.charAt(0).toLowerCase() + manchete.tagline.slice(1))}</h2>
        <p class="linha-fina">${esc(manchete.impacto || manchete.descricao)}</p>
        <div class="assina">${situacao(manchete)}<span>${minutos(manchete)} min de leitura</span><span class="ler">Ler a matéria →</span></div>
      </a>
    </article>
    <div class="coluna">
      ${notas.map((p) => `<article class="nota">
        <a href="${p.id}/">
          <div>
            <p class="chapeu">${esc(CATEGORIAS[p.categoria]?.curto)}</p>
            <h3>${esc(p.titulo)}</h3>
            <p>${esc(p.tagline)}</p>
          </div>
          ${foto(p.imagem, '', r, { sizes: '112px' })}
        </a>
      </article>`).join('')}
    </div>
  </section>
</div>

<section class="secao faixa" aria-labelledby="todos">
  <div class="caixa">
    <div class="galeria-topo">
      <div>
        <p class="chapeu">galeria</p>
        <h2 class="secao-titulo" id="todos" style="margin:0">Todos os trabalhos</h2>
      </div>
      <div class="filtros" role="group" aria-label="Filtrar por tipo">${filtros}</div>
    </div>
    <ul class="grade">${cards}</ul>
  </div>
</section>`;
  return pagina({ caminho: 'trabalhos/', atual: 'trabalhos', titulo: 'Trabalhos · Davi Castro', descricao: `${projetos.filter((p) => !p.contribuicao).length} projetos de Davi Castro: sistemas, sites, apps e ferramentas open source, cada um contado como notícia.`, corpo, scripts: ['trabalhos.js'] });
}

// ---------- 3. Página de cada projeto ----------
function projeto(p, i) {
  const r = '../../';
  const ant = projetos[(i - 1 + projetos.length) % projetos.length];
  const prox = projetos[(i + 1) % projetos.length];
  const cat = CATEGORIAS[p.categoria]?.curto || '';
  const links = p.links ? p.links.map((l, k) => `<a class="botao ${k ? 'leve' : 'verde'}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.rotulo)} ↗</a>`).join('') : [
    p.demo && `<a class="botao verde" href="${esc(p.demo)}" target="_blank" rel="noopener">Ver no ar ↗</a>`,
    p.repo && `<a class="botao leve" href="${esc(p.repo)}" target="_blank" rel="noopener">Código no GitHub ↗</a>`,
  ].filter(Boolean).join('');
  const ct = !!p.contribuicao;

  const blocos = [];
  blocos.push(`<h2>${ct ? 'O projeto' : 'Para que serve'}</h2><p class="abre">${esc(p.descricao)}</p>`);
  if (p.contexto) blocos.push(`<h2>${ct ? 'Por que eu entrei' : 'O problema'}</h2><p>${esc(p.contexto)}</p>`);
  if (p.impacto) blocos.push(`<p class="destaque-frase">${esc(p.impacto)}</p>`);
  if (p.funcoes?.length) {
    const total = p.funcoes.reduce((n, g) => n + g.itens.length, 0);
    blocos.push(`<h2>O que faz</h2><div class="fn-topo"><p class="fn-resumo">${total} funções em ${p.funcoes.length} áreas.</p>${p.funcoes.length > 1 ? '<button class="fn-todas" type="button" aria-pressed="false">Abrir todas</button>' : ''}</div><div class="funcoes">${p.funcoes.map((g, k) => `<details class="fn-grupo"${k === 0 ? ' open' : ''}><summary><h3>${esc(g.grupo)}</h3><span>${g.itens.length}</span></summary><ul>${g.itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></details>`).join('')}</div>`);
  }
  if (p.decisoes?.length) blocos.push(`<h2>Como eu fiz</h2><ol class="decisoes">${p.decisoes.map((d) => `<li><h3>${esc(d.titulo)}</h3><p>${esc(d.texto)}</p></li>`).join('')}</ol>`);
  if (p.metricas?.length) blocos.push(`<h2>Em números</h2><div class="numeros">${p.metricas.map((m) => `<div><b>${esc(m.valor)}</b><span>${esc(m.rotulo)}</span></div>`).join('')}</div>`);
  if (p.papel) blocos.push(`<h2>${ct ? 'De quem é o quê' : 'O que eu fiz'}</h2><p>${esc(p.papel)}</p>`);

  const ficha = `<aside class="ficha">
      <dl>
        ${p.cliente ? `<dt>${ct ? 'projeto de' : 'para'}</dt><dd>${esc(p.cliente)}</dd>` : ''}
        <dt>tipo</dt><dd>${esc(CATEGORIAS[p.categoria]?.nome || '')}</dd>
        ${p.atualizado ? `<dt>último update</dt><dd>${dataCurta(p.atualizado)}</dd>` : ''}
        ${p.periodo || p.ano ? `<dt>quando</dt><dd>${esc(p.periodo || p.ano)}</dd>` : ''}
        ${p.stack?.length ? `<dt>feito com</dt><dd><ul class="pilha">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></dd>` : ''}
      </dl>
      ${links ? `<div class="botoes">${links}</div>` : `<p style="margin:0;color:var(--tinta-3);font-size:15px">Sistema interno ou de cliente: o acesso é restrito, então as telas daqui são o que dá para mostrar.</p>`}
    </aside>`;

  // "linha": página contada em fotos numa linha do tempo que corre para o lado (usada na Rede pessoal)
  const linha = p.linha?.length ? `<section class="linha-fotos" aria-label="${esc(p.titulo)} em fotos">
    <p class="lf-dica" aria-hidden="true">arraste para o lado →</p>
    <ol class="lf-trilho" tabindex="0">${p.linha.map((f, i) => `<li class="lf-item"><span class="lf-ponto" aria-hidden="true"></span><figure>${foto(f.src, f.titulo, r, { sizes: '(max-width: 640px) 86vw, 620px', lazy: i > 1 })}<figcaption><span class="lf-n">${String(i + 1).padStart(2, '0')}</span><b>${esc(f.titulo)}</b><span>${esc(f.texto)}</span></figcaption></figure></li>`).join('')}</ol>
  </section>` : '';
  // "sistemas": um bloco por sistema, foto de um lado e explicação do outro, alternando (usada na Rede pessoal)
  const sistemas = p.sistemas?.length ? `<section class="sistemas" aria-label="Sistema por sistema">
    <div class="estreita"><h2 class="sistemas-titulo">Sistema por sistema</h2></div>
    ${p.sistemas.map((s, i) => `<section class="sistema" aria-labelledby="s-${i}">
      <figure class="sistema-foto">${foto(s.src, s.titulo, r, { sizes: '(max-width: 860px) 100vw, 620px', lazy: i > 0 })}</figure>
      <div class="sistema-texto">
        <p class="sistema-n"><b>${String(i + 1).padStart(2, '0')}</b> ${esc(s.chapeu)}</p>
        <h3 id="s-${i}">${esc(s.titulo)}</h3>
        <p>${esc(s.texto)}</p>
        ${s.itens?.length ? `<ul class="sistema-itens">${s.itens.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        ${s.stack?.length ? `<ul class="pilha">${s.stack.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      </div>
    </section>`).join('\n    ')}
  </section>` : '';
  const galeria = p.galeria?.length ? `<section class="galeria-materia" aria-label="Mais telas">
      <h2>Mais telas</h2>
      ${p.galeria.map((g) => `<figure>${foto(g.src, g.legenda, r, { sizes: '(max-width: 640px) 100vw, 520px' })}<figcaption>${esc(g.legenda)}</figcaption></figure>`).join('')}
    </section>` : '';

  const corpo = `
<div class="estreita">
  <nav class="migalhas" aria-label="Você está em"><a href="../">Trabalhos</a> / ${esc(CATEGORIAS[p.categoria]?.nome || '')}</nav>
  <header class="materia-topo">
    <p class="chapeu">${ct ? 'contribuição · ' : ''}${esc(cat)}${p.ano ? ' · ' + esc(p.ano) : ''}</p>
    <h1>${esc(p.titulo)}</h1>
    <p class="linha-fina">${esc(p.tagline)}</p>
    <div class="assina"><span class="autor"><img src="${r}fotos/me/davi-360.webp" alt="" width="28" height="28">por Davi Castro</span><span>${minutos(p)} min de leitura</span>${situacao(p)}</div>
  </header>
</div>
${linha || `<figure class="capa-materia">${foto(p.imagem, `Tela do ${p.titulo}`, r, { sizes: '(max-width: 1080px) 100vw, 1040px', lazy: false })}${p.nota_demo ? `<figcaption>${esc(p.nota_demo)}</figcaption>` : ''}</figure>`}
<article class="estreita materia">
  ${blocos.join('\n  ')}
  ${sistemas ? '' : ficha}
</article>
${sistemas}
${sistemas ? `<article class="estreita materia">${ficha}</article>` : ''}
${galeria}
<div class="estreita">
  <nav class="vizinhos" aria-label="Outros trabalhos">
    <a href="../${ant.id}/"><span>← anterior</span><b>${esc(ant.titulo)}</b></a>
    <a class="prox" href="../${prox.id}/"><span>próximo →</span><b>${esc(prox.titulo)}</b></a>
  </nav>
</div>`;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: `${p.titulo}: ${p.tagline}`, description: p.descricao,
    image: SITE + '/' + p.imagem, author: { '@type': 'Person', name: sobre.nome, url: SITE + '/' }, inLanguage: 'pt-BR',
  };
  return pagina({ caminho: `trabalhos/${p.id}/`, atual: 'trabalhos', titulo: `${p.titulo} · Trabalhos de Davi Castro`, descricao: `${p.tagline}. ${p.descricao}`.slice(0, 300), corpo, imagemOg: p.imagem, jsonld });
}

// ---------- 4. Contratar ----------
function contratar() {
  const s = servicos;
  const r = '../';

  const exemplos = { clinica: ['elora', 'patricia'], restaurante: ['rainbowpub'], loja: ['cards2u'], provedor: ['nexusatlas', 'speedtest', 'audicomhub'], servicos: ['alpa', 'cooperbant'], academia: ['uec', 'socioverdao', 'fitia'], escola: ['quizturma'] };
  const exJson = JSON.stringify(Object.fromEntries(Object.entries(exemplos).map(([k, ids]) => [k, ids.filter((id) => porId[id]).map((id) => [id, porId[id].titulo])])));

  const corpo = `
<section class="estudio" id="estudio" data-projetos='${esc(exJson)}' data-passos='${esc(JSON.stringify(s.passos))}' data-orbe="${r}assets/v4/sky/skyhazy-orbe.webp" aria-labelledby="est-titulo">
  <div class="est-corpo">
    <div class="est-painel">
      <header class="est-topo">
        <div class="est-linha"><p class="est-contagem">Estúdio do Davi</p><button type="button" class="est-reset" data-acao="recomecar" hidden><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>Resetar</button></div>
        <h1 id="est-titulo">Vamos tirar a sua ideia do papel?</h1>
        <div class="est-segs"></div>
      </header>
      <div class="est-sky">
        <img class="est-orbe" src="${r}assets/v4/sky/skyhazy-orbe.webp" alt="" width="44" height="44" decoding="async">
        <div class="est-falas">
          <p class="est-voce" hidden></p>
          <p class="est-fala" aria-live="polite"></p>
          <div class="est-respostas"></div>
        </div>
        <button class="est-conv" type="button" data-acao="conversa" aria-label="Ver a conversa inteira" title="Ver a conversa"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg></button>
      </div>
      <div class="est-passo"><div class="est-cartao"><noscript><p>O estúdio precisa de JavaScript. Escreva direto para <a href="mailto:contato@davicjc.com">contato@davicjc.com</a> contando o que precisa.</p></noscript></div></div>
      <nav class="est-nav" aria-label="Passos">
        <button type="button" class="est-volta" data-acao="voltar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg> Voltar</button>
        <span class="e-ok-geral" aria-live="polite"></span>
        <button type="button" class="botao est-segue" data-acao="seguir">Próximo</button>
      </nav>
      <form class="est-campo" autocomplete="off">
        <input type="text" maxlength="400" enterkeyhint="send" placeholder="Ex.: quero um site para a minha pizzaria com cardápio e WhatsApp" aria-label="Escreva para o Skyhazy">
        <button type="button" class="est-mic" hidden aria-label="Falar em vez de escrever"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>
        <button type="submit" class="est-envia" aria-label="Enviar para o Skyhazy"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
      </form>
      <div class="est-historico" hidden><div class="est-hist-topo"><b>Conversa com o Skyhazy</b><button type="button" data-acao="fecha-conversa" aria-label="Fechar">×</button></div><div class="est-lista"></div></div>
    </div>
    <div class="est-palco-lugar">
      <div class="est-palco">
        <div class="est-barra">
          <span class="est-pontos" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="est-url"></span>
          <div class="est-abas"></div>
          <button type="button" class="est-tour" data-acao="tour" aria-label="Passear pela prévia" title="Passear pela prévia"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>Passear</span></button>
          <div class="est-disp" role="group" aria-label="Ver como"><button type="button" data-disp="pc" aria-label="Ver no computador"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M8.5 20h7M12 16.5V20"/></svg></button><button type="button" data-disp="cel" aria-label="Ver no celular"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/></svg></button></div>
        </div>
        <div class="est-molde" aria-hidden="true"><div class="est-tela"></div></div>
      </div>
    </div>
  </div>
</section>
`;
  return pagina({ caminho: 'contratar/', atual: 'contratar', titulo: 'Contratar · Davi Castro', descricao: 'Site, sistema e identidade visual feitos do começo ao fim por Davi Castro, com manutenção mensal e pagamento por Pix.', corpo, scripts: ['contratar.js'], classe: 'pg-estudio' });
}

// ---------- 5. Café ----------
const XICARAS = {
  7: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 18h14v4a7 7 0 0 1-14 0z"/><path d="M25 19h2a3 3 0 0 1 0 6h-2.5"/></svg>',
  15: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 15h18v8a9 9 0 0 1-18 0z"/><path d="M27 17h2a3.5 3.5 0 0 1 0 7h-2.5"/><path d="M15 6c-1.5 2 1.5 3 0 5M21 6c-1.5 2 1.5 3 0 5"/></svg>',
  30: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12h16v18a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z"/><path d="M26 16h2.5a4 4 0 0 1 0 8H26"/><path d="M15 5c-1.5 2 1.5 3 0 5M21 5c-1.5 2 1.5 3 0 5"/></svg>',
  60: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 5h8v4h-8z"/><path d="M14 9h12l1 4v20a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2V13z"/><path d="M13 19h14"/></svg>',
};
function cafePagina() {
  const padrao = cafe.doses.find((d) => d.padrao) || cafe.doses[0];
  const brl = (v) => 'R$ ' + Number(v).toFixed(2).replace('.', ',');
  const doses = cafe.doses.map((d) => `<label><input type="radio" name="dose" value="${d.valor}" data-nome="${esc(d.pt)}"${d === padrao ? ' checked' : ''}><span>${XICARAS[d.valor] || ''}<b>${esc(d.pt)}</b><small>R$ ${d.valor}</small></span></label>`).join('');
  const NOTAS = { sol: 'SOL e USDC', evm: 'Ethereum, Base, Polygon e mais', btc: 'Taproot ou SegWit' };
  const NOMES = { sol: 'Solana', evm: 'Ethereum<span class="cafe-largo"> e EVM</span>', btc: 'Bitcoin' };
  const redes = ['sol', 'evm', 'btc'].map((id, i) => `<label><input type="radio" name="rede" value="${id}"${i === 0 ? ' checked' : ''}><span><i class="moedinha moedinha-${id}" aria-hidden="true"></i><b>${NOMES[id]}</b><small>${NOTAS[id]}</small></span></label>`).join('');
  const sol = cafe.carteiras.find((c) => c.id === 'sol');
  const pix0 = pixPayload({ ...cafe.pix, valor: padrao.valor });
  const carteiras = Object.fromEntries(cafe.carteiras.map((c) => [c.id, { uri: c.uri, endereco: c.endereco, nome: c.rede_pt, aviso: c.aviso_pt, redes: c.redes || null }]));
  const corpo = `
<section class="cafe" data-modo="pix" data-v3d="${ver('cafe3d.js')}" data-pix='${esc(JSON.stringify(cafe.pix))}' data-carteiras='${esc(JSON.stringify(carteiras))}' aria-labelledby="cafe-titulo">
  <div class="cafe-texto">
    <p class="cafe-chapeu">café · apoio aos projetos abertos</p>
    <h1 id="cafe-titulo">Me paga um <em>café</em>?</h1>
    <p class="cafe-lead">Boa parte do que eu faço é aberta e gratuita, como o CJC Tune, o CotaBar e o ROAs Monitor. Se algo te ajudou, um café me ajuda a continuar.</p>
    <div class="cafe-modos" role="group" aria-label="Como pagar">
      <button type="button" data-modo="pix" aria-pressed="true"><svg class="pix-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.283 18.36a3.505 3.505 0 0 0 2.493-1.032l3.6-3.6a.684.684 0 0 1 .946 0l3.613 3.613a3.504 3.504 0 0 0 2.493 1.032h.71l-4.56 4.56a3.647 3.647 0 0 1-5.156 0L4.85 18.36ZM18.428 5.627a3.505 3.505 0 0 0-2.493 1.032l-3.613 3.614a.67.67 0 0 1-.946 0l-3.6-3.6A3.505 3.505 0 0 0 5.283 5.64h-.434l4.573-4.572a3.646 3.646 0 0 1 5.156 0l4.559 4.559ZM1.068 9.422 3.79 6.699h1.492a2.483 2.483 0 0 1 1.744.722l3.6 3.6a1.73 1.73 0 0 0 2.443 0l3.614-3.613a2.482 2.482 0 0 1 1.744-.723h1.767l2.737 2.737a3.646 3.646 0 0 1 0 5.156l-2.736 2.736h-1.768a2.482 2.482 0 0 1-1.744-.722l-3.613-3.613a1.77 1.77 0 0 0-2.444 0l-3.6 3.6a2.483 2.483 0 0 1-1.744.722H3.791l-2.723-2.723a3.646 3.646 0 0 1 0-5.156"/></svg>Pix</button>
      <button type="button" data-modo="cripto" aria-pressed="false">Cripto</button>
    </div>
    <div class="cafe-escolha" data-painel="pix">
      <div class="cafe-doses" role="radiogroup" aria-label="Tamanho do café">${doses}</div>
      <label class="cafe-outro">Outro valor <span>R$</span><input type="text" inputmode="decimal" id="c-outro" placeholder="0,00" maxlength="8" autocomplete="off"></label>
    </div>
    <div class="cafe-escolha" data-painel="cripto" hidden>
      <div class="cafe-redes" role="radiogroup" aria-label="Rede">${redes}</div>
    </div>
  </div>
  <div class="cafe-palco">
    <div class="cafe-3d" aria-hidden="true"></div>
    <p class="cafe-dica" aria-hidden="true">arraste a xícara · toque para mexer o café</p>
  </div>
  <div class="comanda">
    <div class="comanda-giro">
      <div class="comanda-face frente" role="region" aria-label="Pagar com Pix">
        <div class="papel">
          <p class="comanda-topo"><b>Comanda</b><span data-hora></span></p>
          <p class="comanda-item"><span data-item>1× ${esc(padrao.pt)}</span><span data-preco>${brl(padrao.valor)}</span></p>
          <div class="comanda-qr" data-qr>${qrSvg(pix0, { rotulo: 'QR Code do Pix', escuro: '#1f1c17' })}</div>
          <div class="comanda-info">
            <p class="comanda-total"><span>Total</span><b data-valor-qr>${brl(padrao.valor)}</b></p>
            <p class="comanda-chave">Pix · ${esc(cafe.pix.chave)}</p>
            <button class="comanda-botao" type="button" data-copiar>Copiar Pix copia e cola</button>
            <p class="comanda-ok" aria-live="polite"></p>
          </div>
        </div>
      </div>
      <div class="comanda-face verso" role="region" aria-label="Pagar com cripto" inert>
        <div class="papel">
          <p class="comanda-topo"><b>Carteira</b><span data-rede-nome>${esc(sol.rede_pt)}</span></p>
          <div class="comanda-btc" role="group" aria-label="Tipo de endereço Bitcoin" hidden>
            <button type="button" data-btc="btc" aria-pressed="true">Taproot</button>
            <button type="button" data-btc="btcsw" aria-pressed="false">SegWit</button>
          </div>
          <div class="comanda-qr" data-qr-cripto>${qrSvg(sol.uri + sol.endereco, { rotulo: 'QR Code da carteira Solana', escuro: '#1f1c17' })}</div>
          <div class="comanda-info">
            <code data-endereco>${esc(sol.endereco)}</code>
            <p class="comanda-aviso" data-aviso>${esc(sol.aviso_pt)}</p>
            <button class="comanda-botao" type="button" data-copiar-cripto>Copiar endereço</button>
            <p class="comanda-ok" aria-live="polite"></p>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`;
  return pagina({ caminho: 'cafe/', atual: 'cafe', titulo: 'Me paga um café? · Davi Castro', descricao: 'Apoie os projetos abertos de Davi Castro com um café por Pix ou cripto.', corpo, scripts: ['cafe.js'], classe: 'pg-cafe', semContato: true });
}

// ---------- 404 ----------
function naoAchei() {
  const corpo = `<section class="perdido"><div class="caixa"><p class="chapeu">erro 404</p><h1>Essa página sumiu.</h1><p style="color:var(--tinta-2);margin-bottom:28px">Talvez ela tenha mudado de lugar na versão nova do site.</p><div class="botoes" style="justify-content:center"><a class="botao" href="/">Ir para o início</a><a class="botao leve" href="/trabalhos/">Ver os trabalhos</a></div></div></section>`;
  // 404 é servido em qualquer caminho: usa endereços absolutos.
  return pagina({ caminho: '', atual: '', titulo: 'Página não encontrada · Davi Castro', descricao: 'Essa página não existe mais.', corpo, semContato: true })
    .replace(/(href|src|srcset)="(?!https?:|\/|#|mailto:|data:)([^"]*)"/g, (_, a, v) => `${a}="/${v}"`);
}

// ---------- gravar ----------
const gravados = [];
function gravar(caminho, html) {
  const f = join(RAIZ, caminho);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, html);
  gravados.push(caminho);
}

gravar('index.html', home());
// limpa páginas de projetos que saíram do conteúdo
const pastaT = join(RAIZ, 'trabalhos');
if (existsSync(pastaT)) for (const d of readdirSync(pastaT, { withFileTypes: true })) if (d.isDirectory() && !porId[d.name]) rmSync(join(pastaT, d.name), { recursive: true });
gravar('trabalhos/index.html', trabalhos());
projetos.forEach((p, i) => gravar(`trabalhos/${p.id}/index.html`, projeto(p, i)));
gravar('contratar/index.html', contratar());
gravar('cafe/index.html', cafePagina());
gravar('404.html', naoAchei());

// endereços antigos → novos (Cloudflare Pages lê _redirects)
const redirects = [
  '/coffee /cafe/ 301', '/coffee/ /cafe/ 301',
  '/projetos /trabalhos/ 301', '/projetos/ /trabalhos/ 301',
  ...projetos.map((p) => `/projetos/${p.id}/ /trabalhos/${p.id}/ 301`),
  '/pedido/ /contratar/ 301',
  '/depoimento/ /#depoimentos 301',
  '/adm/* / 301',
  // projetos que saíram da vitrine (não aprovados pelo cliente)
  ...['sanctorum', 'capile', 'barbearia', 'brunofilho'].flatMap((id) => [`/projetos/${id}/ /trabalhos/ 301`, `/trabalhos/${id}/ /trabalhos/ 301`]),
];
writeFileSync(join(RAIZ, '_redirects'), redirects.join('\n') + '\n');

const urls = ['', 'trabalhos/', ...projetos.map((p) => `trabalhos/${p.id}/`), 'contratar/', 'cafe/', 'Curriculo/', 'brand/'];
writeFileSync(join(RAIZ, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}/${u}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`v${VERSAO}: ${gravados.length} páginas, ${redirects.length} redirecionamentos, ${urls.length} URLs no sitemap.`);
