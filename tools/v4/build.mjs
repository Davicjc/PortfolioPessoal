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
const situacao = (p) => { const [t, c] = SITUACAO[p.situacao] || ['', '']; return t ? `<span class="situacao ${c}">${t}</span>` : ''; };
const img800 = (src) => { const m = src.replace(/\.webp$/, '-800.webp'); return existsSync(join(RAIZ, m)) ? m : null; };
function foto(src, alt, r, { sizes = '(max-width: 640px) 100vw, 50vw', lazy = true, cls = '' } = {}) {
  if (!src) return '';
  const p = img800(src);
  const srcset = p ? ` srcset="${r}${p} 800w, ${r}${src} 1200w" sizes="${sizes}"` : '';
  return `<img src="${r}${src}"${srcset} alt="${esc(alt)}" width="1200" height="750"${lazy ? ' loading="lazy" decoding="async"' : ''}${cls ? ` class="${cls}"` : ''}>`;
}
const minutos = (p) => Math.max(2, Math.round([p.descricao, p.contexto, p.impacto, p.papel, ...(p.decisoes || []).map((d) => d.texto)].join(' ').split(/\s+/).length / 200));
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
  const cursos = Object.entries(grupos).map(([emissor, lista]) => `<li><details>
      <summary>${esc(emissor)}<span class="qtd">${lista.length} ${lista.length > 1 ? 'cursos' : 'curso'}</span><span class="mais" aria-hidden="true"></span></summary>
      <ul>${lista.map((c) => {
        const pdf = c.links.find((l) => l.label === 'pdf');
        const val = c.links.find((l) => l.label === 'validar');
        return `<li><span>${esc(c.titulo)}</span>${pdf ? `<a href="${r}${esc(pdf.url)}" target="_blank" rel="noopener">ver pdf</a>` : val ? `<a href="${esc(val.url)}" target="_blank" rel="noopener">validar</a>` : ''}</li>`;
      }).join('')}</ul>
    </details></li>`).join('');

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
    <p class="secao-sub">A faculdade e os cursos que fiz por fora. Dá para abrir cada certificado.</p>
    <div class="estudos">
      <div class="escola surge">
        <h3>${esc(f.curso)}</h3>
        <div class="quando">${esc(f.escola)} · ${esc(f.periodo)}</div>
        <div class="premio"><b>1º</b><span>O Face Safety, meu controle de acesso por reconhecimento facial, ficou em primeiro entre 60 projetos do curso. <a href="trabalhos/facesafety/">Ver o projeto</a></span></div>
      </div>
      <ul class="cursos">${cursos}</ul>
    </div>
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
  return pagina({ caminho: '', atual: 'sobre', titulo: 'Davi Castro · desenvolvedor full stack em Uberlândia', descricao: sobre.lead.replace(/\s*\n\s*/g, ' '), corpo, jsonld, scripts: ['inicio.js', 'rosto.js', 'parceiros.js'], classe: 'tem-hero' });
}

// ---------- 2. Trabalhos ----------
function trabalhos() {
  const r = '../';
  const manchete = projetos.find((p) => p.manchete) || projetos.find((p) => p.destaque) || projetos[0];
  const notas = ['nexusatlas', 'rainbowpub', 'cjctune'].filter((id) => id !== manchete.id).slice(0, 2).map((id) => porId[id]).filter(Boolean);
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
          <div class="meta">${situacao(p)}<span>${esc(CATEGORIAS[p.categoria]?.curto || '')}${p.ano ? ' · ' + esc(p.ano) : ''}</span></div>
        </div>
      </a>
    </li>`).join('');

  const base = {
    total: projetos.filter((p) => !p.contribuicao).length,
    sugestoes: perguntas.sugestoes,
    respostas: perguntas.respostas,
    projetos: projetos.map((p) => ({ id: p.id, t: p.titulo, l: p.tagline, c: CATEGORIAS[p.categoria]?.curto, s: SITUACAO[p.situacao]?.[0], k: p.stack || [], cl: p.cliente || '' })),
  };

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
      <aside class="pergunte" aria-labelledby="pergunte-titulo">
        <header class="pergunte-topo">
          <img src="${r}fotos/me/davi-360.webp" alt="" width="40" height="40">
          <div><h2 id="pergunte-titulo">Pergunte sobre mim</h2><p><span class="online" aria-hidden="true"></span>responde na hora, com o que está neste site</p></div>
        </header>
        <div class="conversa" role="log" aria-live="polite"></div>
        <div class="sugestoes" aria-label="Sugestões de pergunta"></div>
        <form autocomplete="off">
          <label class="pular" for="pergunta">Sua pergunta</label>
          <input id="pergunta" name="pergunta" type="text" placeholder="Escreva sua pergunta…" maxlength="200" enterkeyhint="send">
          <button type="submit" aria-label="Enviar pergunta"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
        </form>
        <script type="application/json" id="base-pergunte">${JSON.stringify(base).replace(/</g, '\\u003c')}</script>
      </aside>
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
  if (p.decisoes?.length) blocos.push(`<h2>Como eu fiz</h2><ol class="decisoes">${p.decisoes.map((d) => `<li><h3>${esc(d.titulo)}</h3><p>${esc(d.texto)}</p></li>`).join('')}</ol>`);
  if (p.metricas?.length) blocos.push(`<h2>Em números</h2><div class="numeros">${p.metricas.map((m) => `<div><b>${esc(m.valor)}</b><span>${esc(m.rotulo)}</span></div>`).join('')}</div>`);
  if (p.papel) blocos.push(`<h2>${ct ? 'De quem é o quê' : 'O que eu fiz'}</h2><p>${esc(p.papel)}</p>`);

  const ficha = `<aside class="ficha">
      <dl>
        ${p.cliente ? `<dt>${ct ? 'projeto de' : 'para'}</dt><dd>${esc(p.cliente)}</dd>` : ''}
        <dt>tipo</dt><dd>${esc(CATEGORIAS[p.categoria]?.nome || '')}</dd>
        <dt>situação</dt><dd>${situacao(p)}</dd>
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
  ${ficha}
</article>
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
  const cards = s.servicos.map((v, i) => `<article class="servico surge${v.id === 'identidade' ? ' marca-servico' : ''}">
      <div class="num">0${i + 1}</div>
      <h3>${esc(v.nome)}</h3>
      <p>${esc(v.resumo)}</p>
      <ul>${v.itens.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="exemplos">${v.exemplos.length ? 'Exemplos: ' + v.exemplos.map((id) => porId[id] ? `<a href="${r}trabalhos/${id}/">${esc(porId[id].titulo)}</a>` : '').filter(Boolean).join(', ') : `Exemplo: a minha <a href="${r}brand/">própria marca</a>`}</div>
    </article>`).join('');
  const passos = s.passos.map((p) => `<li class="surge"><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p></li>`).join('');
  const m = s.manutencao;
  const pix0 = pixPayload({ ...s.pix, valor: 0, txid: '***' });

  const corpo = `
<section class="hero-simples">
  <div class="caixa">
    <p class="chapeu">contratar</p>
    <h1>${esc(s.titulo)}</h1>
    <p class="lead">${esc(s.lead)}</p>
    <div class="botoes"><a class="botao" href="#pedido">Contar o meu projeto ${SETA}</a><a class="botao leve" href="mailto:contato@davicjc.com">contato@davicjc.com</a></div>
  </div>
</section>

<section class="secao" style="padding-top:0" aria-label="Serviços">
  <div class="caixa"><div class="servicos">${cards}</div></div>
</section>

<section class="secao" aria-labelledby="como">
  <div class="caixa">
    <p class="chapeu">como funciona</p>
    <h2 class="secao-titulo" id="como">Do primeiro oi ao site no ar</h2>
    <p class="secao-sub">Sem mistério e sem sumir no meio do caminho.</p>
    <ol class="passos">${passos}</ol>
  </div>
</section>

<section class="secao faixa" id="pedido" aria-labelledby="conte">
  <div class="caixa pedido">
    <div>
      <p class="chapeu">pedido</p>
      <h2 class="secao-titulo" id="conte">Me conta o que você precisa</h2>
      <p class="secao-sub">Não precisa saber termo técnico. Escreva do seu jeito, e a mensagem sai pronta no seu e-mail.</p>
    </div>
    <form class="formulario" id="form-pedido" novalidate>
      <fieldset class="campo">
        <legend>O que você quer fazer?</legend>
        <div class="escolhas">
          <label><input type="checkbox" name="tipo" value="Site"><span>Site</span></label>
          <label><input type="checkbox" name="tipo" value="Sistema"><span>Sistema</span></label>
          <label><input type="checkbox" name="tipo" value="Identidade visual"><span>Identidade visual</span></label>
          <label><input type="checkbox" name="tipo" value="Manutenção mensal"><span>Manutenção</span></label>
        </div>
      </fieldset>
      <fieldset class="campo">
        <legend>A sua marca já tem identidade visual?</legend>
        <p class="ajuda">Logo, cores e fontes definidos. Se ainda não tem, eu posso criar junto com o projeto.</p>
        <div class="escolhas">
          <label><input type="radio" name="marca" value="Já tenho identidade visual"><span>Já tenho</span></label>
          <label><input type="radio" name="marca" value="Quero criar a identidade visual junto"><span>Quero criar junto</span></label>
          <label><input type="radio" name="marca" value="Ainda não sei sobre identidade visual"><span>Não sei</span></label>
        </div>
      </fieldset>
      <div class="campo">
        <label for="f-ideia">Conte a ideia</label>
        <textarea id="f-ideia" name="ideia" maxlength="2000" placeholder="Ex.: tenho uma clínica e quero um site com agendamento pelo WhatsApp."></textarea>
      </div>
      <div class="duas">
        <div class="campo"><label for="f-nome">Seu nome</label><input id="f-nome" name="nome" type="text" autocomplete="name" maxlength="80"></div>
        <div class="campo"><label for="f-empresa">Empresa ou projeto <span style="font-weight:400;color:var(--tinta-3)">(opcional)</span></label><input id="f-empresa" name="empresa" type="text" autocomplete="organization" maxlength="80"></div>
      </div>
      <div class="campo">
        <label for="f-prazo">Para quando?</label>
        <select id="f-prazo" name="prazo">
          <option value="">Sem pressa definida</option>
          <option>O quanto antes</option>
          <option>Em até 1 mês</option>
          <option>Em 2 ou 3 meses</option>
        </select>
      </div>
      <p class="erro-form" id="erro-pedido" role="alert" hidden></p>
      <div class="envio">
        <button class="botao verde" type="submit">Enviar por e-mail ${SETA}</button>
        <p class="aviso">Nada fica salvo aqui: o texto abre pronto no seu e-mail para você conferir e enviar.</p>
      </div>
    </form>
  </div>
</section>

<section class="secao" aria-labelledby="manut">
  <div class="caixa">
    <div class="manutencao surge">
      <div>
        <p class="chapeu">assinatura</p>
        <h2 id="manut">${esc(m.titulo)}</h2>
        <p>${esc(m.texto)}</p>
      </div>
      <ul>${m.itens.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </div>
  </div>
</section>

<section class="secao" id="pagar" aria-labelledby="pague">
  <div class="caixa">
    <div class="pagar" data-pix='${esc(JSON.stringify(s.pix))}' data-txid-prefixo="PROPOSTA">
      <div>
        <p class="chapeu">pagamento</p>
        <h2 id="pague">Já tem uma proposta? Pague por aqui</h2>
        <p class="sub">Digite o valor da parcela ou da mensalidade que está na proposta e o número dela. O QR Code sai na hora, com o valor já preenchido no app do banco.</p>
        <div class="duas" style="max-width:460px">
          <div class="campo"><label for="p-valor">Valor</label><div class="valor"><span>R$</span><input id="p-valor" type="text" inputmode="decimal" placeholder="0,00" maxlength="12"></div></div>
          <div class="campo"><label for="p-codigo">Nº da proposta <span style="font-weight:400;color:var(--tinta-3)">(opcional)</span></label><input id="p-codigo" type="text" maxlength="12" placeholder="Ex.: 2026-014" style="font:400 16px var(--texto);padding:12px 14px;border-radius:12px;border:1.5px solid var(--linha-forte);background:var(--papel)"></div>
        </div>
        <div class="copiar"><button class="botao" type="button" data-copiar>Copiar Pix copia e cola</button><span class="copiado" aria-live="polite"></span></div>
      </div>
      <div class="qr">
        <div data-qr>${qrSvg(pix0, { rotulo: 'QR Code do Pix', escuro: '#1f1c17' })}</div>
        <div class="valor-qr" data-valor-qr>Valor livre</div>
        <div class="chave">Pix · ${esc(s.pix.chave)}</div>
      </div>
    </div>
  </div>
</section>`;
  return pagina({ caminho: 'contratar/', atual: 'contratar', titulo: 'Contratar · Davi Castro', descricao: 'Site, sistema e identidade visual feitos do começo ao fim por Davi Castro, com manutenção mensal e pagamento por Pix.', corpo, scripts: ['contratar.js', 'pagar.js'] });
}

// ---------- 5. Café ----------
const XICARAS = {
  7: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 18h14v4a7 7 0 0 1-14 0z"/><path d="M25 19h2a3 3 0 0 1 0 6h-2.5"/></svg>',
  15: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 15h18v8a9 9 0 0 1-18 0z"/><path d="M27 17h2a3.5 3.5 0 0 1 0 7h-2.5"/><path d="M15 6c-1.5 2 1.5 3 0 5M21 6c-1.5 2 1.5 3 0 5"/></svg>',
  30: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8h16l-4 9h-8z"/><path d="M14 20h12v12a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z"/></svg>',
  60: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 5h8v4h-8z"/><path d="M14 9h12l1 4v20a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2V13z"/><path d="M13 19h14"/></svg>',
};
function cafePagina() {
  const r = '../';
  const padrao = cafe.doses.find((d) => d.padrao) || cafe.doses[0];
  const doses = cafe.doses.map((d) => `<label><input type="radio" name="dose" value="${d.valor}"${d === padrao ? ' checked' : ''}><span>${XICARAS[d.valor] || ''}<b>R$ ${d.valor}</b><small>${esc(d.pt)}</small></span></label>`).join('');
  const pix0 = pixPayload({ ...cafe.pix, valor: padrao.valor });
  const carteiras = cafe.carteiras.map((c) => `<div class="carteira">
      <div class="mini-qr">${qrSvg(c.uri + c.endereco, { rotulo: `QR Code da carteira ${c.rede_pt}`, escuro: '#1f1c17' })}</div>
      <div>
        <h3>${esc(c.rede_pt)}</h3>
        <code>${esc(c.endereco)}</code>
        <p>${esc(c.aviso_pt)}${c.redes ? ' Redes: ' + esc(c.redes.join(', ')) + '.' : ''}</p>
        <button class="botao leve mini" type="button" data-copiar-texto="${esc(c.endereco)}">Copiar endereço</button>
      </div>
    </div>`).join('');
  const corpo = `
<section class="hero-simples">
  <div class="caixa">
    <p class="chapeu">café</p>
    <h1>Me paga um café?</h1>
    <p class="lead">Boa parte do que eu faço é aberta e gratuita, como o CJC Tune, o CotaBar e o ROAs Monitor. Se algo te ajudou, um café me ajuda a continuar.</p>
  </div>
</section>
<section class="secao" style="padding-top:0" aria-label="Pagar o café">
  <div class="caixa">
    <div class="pagar" data-pix='${esc(JSON.stringify(cafe.pix))}'>
      <div>
        <h2>Escolha o tamanho</h2>
        <p class="sub">O QR Code já sai com o valor. É só abrir o app do banco e apontar a câmera.</p>
        <div class="doses" role="radiogroup" aria-label="Tamanho do café">${doses}</div>
        <label class="outro-valor">Outro valor: R$ <input type="text" inputmode="decimal" id="c-outro" placeholder="0,00" maxlength="8"></label>
        <div class="copiar"><button class="botao" type="button" data-copiar>Copiar Pix copia e cola</button><span class="copiado" aria-live="polite"></span></div>
      </div>
      <div class="qr">
        <div data-qr>${qrSvg(pix0, { rotulo: 'QR Code do Pix', escuro: '#1f1c17' })}</div>
        <div class="valor-qr" data-valor-qr>R$ ${padrao.valor},00</div>
        <div class="chave">Pix · ${esc(cafe.pix.chave)}</div>
      </div>
    </div>
    <details class="cripto">
      <summary>Prefere cripto?</summary>
      <div class="carteiras">${carteiras}</div>
    </details>
  </div>
</section>`;
  return pagina({ caminho: 'cafe/', atual: 'cafe', titulo: 'Me paga um café? · Davi Castro', descricao: 'Apoie os projetos abertos de Davi Castro com um café por Pix ou cripto.', corpo, scripts: ['pagar.js'] });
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
  ...['sanctorum', 'capile', 'barbearia'].flatMap((id) => [`/projetos/${id}/ /trabalhos/ 301`, `/trabalhos/${id}/ /trabalhos/ 301`]),
];
writeFileSync(join(RAIZ, '_redirects'), redirects.join('\n') + '\n');

const urls = ['', 'trabalhos/', ...projetos.map((p) => `trabalhos/${p.id}/`), 'contratar/', 'cafe/', 'Curriculo/', 'brand/'];
writeFileSync(join(RAIZ, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}/${u}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`v${VERSAO}: ${gravados.length} páginas, ${redirects.length} redirecionamentos, ${urls.length} URLs no sitemap.`);
