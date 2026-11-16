// Currículo (/Curriculo/ em PT, /Curriculo/en.html em EN), gerado dos mesmos dados do site.
// Pensado para quem contrata: a primeira página se sustenta sozinha (quem é, o que faz, com quais números) e o
// texto sai linear e selecionável no PDF, para ATS como Gupy e LinkedIn lerem na ordem certa.
// Na tela é uma folha branca sobre o fundo escuro; na impressão o texto flui em páginas A4 (tools/pdf.mjs).
// Cargos e datas vêm de dados.experiencias, que seguem o ORCID. Os tópicos de cada empresa e a linha de cada
// projeto ficam aqui; número só entra se estiver registrado (métricas dos projetos no banco, ou o GitHub).
import { esc, c, rotas, monograma, pessoaLD, publicados, partesData, DOMINIO } from './comum.mjs';

export const PDF_CV = { pt: '/Curriculo/Davi-Castro-Curriculo.pdf', en: '/Curriculo/Davi-Castro-Resume.pdf' };

const X = {
  pt: {
    lang: 'pt-BR', titulo: 'Currículo — Davi Castro Jorge da Costa',
    descricao: 'Currículo de Davi Castro: desenvolvedor full stack em Uberlândia, Programador Júnior na Audicom Telecom e estudante de Sistemas de Informação na Uniube.',
    voltar: 'davicjc.com', baixar: 'Baixar PDF', outra: 'English', cargo: 'Desenvolvedor full stack',
    sub: 'Programador Júnior na Audicom Telecom · Sistemas de Informação na Uniube, conclusão em dez 2026',
    local: 'Uberlândia, MG · Brasil',
    resumo_t: 'Resumo',
    resumo: 'Desenvolvedor full stack com sistemas em produção. Na Audicom Telecom, provedor de internet de Uberlândia, entrei pelo suporte e fui promovido a Programador Júnior em 11 meses; hoje crio e mantenho os sistemas que a operação usa todos os dias, da interface e do banco de dados aos apps de Windows e Android e ao deploy. Como autônomo, entrego sistemas completos para clientes, e publico projetos open source. Inglês avançado: um ano e meio atendendo operadoras internacionais na Algar Telecom.',
    competencias: 'Competências', experiencia: 'Experiência', projetos: 'Projetos para clientes e open source', formacao: 'Formação',
    idiomas: 'Idiomas', certificacoes: 'Certificações', antes: 'Antes',
    tag: { cliente: 'Cliente', aberto: 'Open source', proprio: 'Produto próprio' },
    idiomas_lista: [['Português', 'nativo'], ['Inglês', 'avançado · Wizard by Pearson (2019); um ano e meio de atendimento B2B e artigos técnicos em inglês'], ['Espanhol', 'básico']],
    certs: [
      ['Microsoft Learn', '13 conquistas: migração de cargas e de SQL Server para o Azure, bancos de dados, Linux e Java no Azure, IA e GitHub Copilot.'],
      ['Alura', 'Formação Python para desenvolvimento e automação (100 h).'],
      ['Algar Telecom', 'Lei Geral de Proteção de Dados, LGPD (121 h).'],
      ['Hacker Rangers', 'Segurança da Informação.']
    ],
    rodape: 'Sistemas no ar e estudos de caso em', orcid: 'Cargos e datas conferíveis no', atualizado: 'Atualizado em',
    meses: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
    sit: { no_ar: 'no ar', desenvolvimento: 'em desenvolvimento', prototipo: 'protótipo', aguardando: 'aguardando o cliente', abandonado: 'descontinuado', historico: 'histórico' }
  },
  en: {
    lang: 'en', titulo: 'Résumé — Davi Castro Jorge da Costa',
    descricao: 'Résumé of Davi Castro: full-stack developer in Uberlândia, Brazil, Junior Programmer at Audicom Telecom and Information Systems student at Uniube.',
    voltar: 'davicjc.com', baixar: 'Download PDF', outra: 'Português', cargo: 'Full-stack developer',
    sub: 'Junior Programmer at Audicom Telecom · B.S. in Information Systems at Uniube, graduating Dec 2026',
    local: 'Uberlândia, MG · Brazil',
    resumo_t: 'Summary',
    resumo: 'Full-stack developer with systems in production. At Audicom Telecom, an internet provider in Uberlândia, Brazil, I started in support and was promoted to Junior Programmer within 11 months; today I build and run the systems its operations use every day, from the interface and the database to the Windows and Android apps and the deploy. As a freelancer I deliver complete systems to clients, and I publish open-source projects. Advanced English: a year and a half supporting international carriers at Algar Telecom.',
    competencias: 'Skills', experiencia: 'Experience', projetos: 'Client and open-source projects', formacao: 'Education',
    idiomas: 'Languages', certificacoes: 'Certifications', antes: 'Earlier',
    tag: { cliente: 'Client', aberto: 'Open source', proprio: 'Own product' },
    idiomas_lista: [['Portuguese', 'native'], ['English', 'advanced · Wizard by Pearson (2019); a year and a half of B2B support and technical articles in English'], ['Spanish', 'basic']],
    certs: [
      ['Microsoft Learn', '13 achievements: migrating workloads and SQL Server to Azure, databases, Linux and Java on Azure, AI and GitHub Copilot.'],
      ['Alura', 'Python for development and automation track (100 h).'],
      ['Algar Telecom', 'Brazilian data protection law, LGPD (121 h).'],
      ['Hacker Rangers', 'Information security.']
    ],
    rodape: 'Live systems and case studies at', orcid: 'Roles and dates verifiable on', atualizado: 'Updated',
    meses: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    sit: { no_ar: 'live', desenvolvimento: 'in development', prototipo: 'prototype', aguardando: 'awaiting client', abandonado: 'discontinued', historico: 'archived' }
  }
};

// Experiência agrupada por empresa: os cargos da mesma empresa ficam juntos (a promoção aparece na linha do
// tempo) e os tópicos falam do que foi entregue lá. Experiência nova cadastrada no /adm, fora daqui, aparece
// sozinha com a descrição do banco.
const EMPRESAS = [
  {
    nome: 'Audicom Telecom', cargos: ['exp-audicom-prog', 'exp-audicom'],
    onde: { pt: 'Provedor de internet · Uberlândia, MG', en: 'Internet service provider · Uberlândia, Brazil' },
    topicos: {
      pt: [
        '<strong>NexusAtlas</strong> (<a href="https://nexusatlas.com.br/">nexusatlas.com.br</a>): criei e mantenho sozinho o SaaS de ordens de serviço em campo que gestores, técnicos e NOC usam todos os dias, com agenda, mapa e rotas em tempo real, chat com vídeo e assinatura do cliente, na web e em apps de Windows e Android. São 63 mil linhas e 354 commits em 5 meses, com ≈ R$ 1 por mês de nuvem.',
        '<strong>Audicom Hub</strong>: portal interno com 10 módulos (chamados, rondas técnicas, frota, estoque) e permissões por função aplicadas nas regras do Firestore, não só na interface; 34 mil linhas.',
        '<strong>Teste de velocidade do provedor</strong>: reescrevi do zero em Node.js, com WebSocket, WebRTC e SQLite. Mediu 938,7/468,8 Mbps numa linha de 940/470, tem 24 testes automáticos e vai de uma VM crua ao ar em ≈ 1 min; a base é open source (<a href="https://github.com/Davicjc/Speed-CJC">Speed CJC</a>).',
        '<strong>Monitoramento da rede</strong>: vizinhos OSPF e sessões BFD dos MikroTik (Python e Flask), validade RPKI dos prefixos (Bash) e inventário dos POPs (FastAPI e PostgreSQL), com alertas no Telegram.',
        '<strong>Acesso e sistemas de apoio</strong>: integrei biometria e reconhecimento facial às catracas (Python e C#), implantei um LMS com login único (SSO via SAML/OIDC) e fiz o <a href="https://audicomtelecom.com.br/">site institucional</a> em três idiomas.',
        '<strong>Infraestrutura</strong>: administro VMware ESXi, túneis WireGuard e equipamentos MikroTik, Cisco, Ubiquiti e Datacom, monitorados em Grafana e Zabbix, e apoio a supervisão das equipes de NOC, HelpDesk e CGR.'
      ],
      en: [
        '<strong>NexusAtlas</strong> (<a href="https://nexusatlas.com.br/">nexusatlas.com.br</a>): I created and solely maintain the field-service SaaS that managers, technicians and the NOC use every day, with scheduling, a live map and routes, video chat and on-site customer signatures, on the web and in Windows and Android apps. 63k lines and 354 commits in 5 months, running on ≈ R$ 1 of cloud a month.',
        '<strong>Audicom Hub</strong>: internal portal with 10 modules (tickets, technical patrols, fleet, stock) and role-based permissions enforced in the Firestore rules, not just in the UI; 34k lines.',
        '<strong>ISP speed test</strong>: rewrote it from scratch in Node.js with WebSocket, WebRTC and SQLite. It measured 938.7/468.8 Mbps on a 940/470 line, has 24 automated tests and goes from a bare VM to live in ≈ 1 min; the core is open source (<a href="https://github.com/Davicjc/Speed-CJC">Speed CJC</a>).',
        '<strong>Network monitoring</strong>: OSPF neighbors and BFD sessions on MikroTik routers (Python, Flask), RPKI validity of the prefixes (Bash) and a POP inventory (FastAPI, PostgreSQL), with Telegram alerts.',
        '<strong>Access control and internal tools</strong>: wired biometrics and facial recognition into the turnstiles (Python, C#), rolled out an LMS with single sign-on (SAML/OIDC) and built the <a href="https://audicomtelecom.com.br/">company website</a> in three languages.',
        '<strong>Infrastructure</strong>: I run VMware ESXi, WireGuard tunnels and MikroTik, Cisco, Ubiquiti and Datacom gear, monitored in Grafana and Zabbix, and help supervise the NOC, HelpDesk and network management teams.'
      ]
    }
  },
  {
    nome: 'Algar Telecom', cargos: ['exp-algar'],
    onde: { pt: 'Operadora de telecomunicações', en: 'Telecom carrier' },
    topicos: {
      pt: [
        'Atendi em inglês, por um ano e meio, operadoras internacionais do atacado, como Verizon, BT e China Telecom.',
        'Conduzi incidentes críticos de conectividade até a resolução e acompanhei os circuitos desses clientes em Grafana e Zabbix.'
      ],
      en: [
        'Supported international wholesale carriers such as Verizon, BT and China Telecom in English for a year and a half.',
        'Drove critical connectivity incidents to resolution and monitored these customers\' circuits in Grafana and Zabbix.'
      ]
    }
  }
];
const ANTERIORES = ['exp-callink', 'exp-wpv'];

// Projetos fora do emprego: clientes primeiro, depois open source. A linha do currículo é mais curta que a do
// site e fala do resultado; sem linha aqui, vale a tagline do banco.
const PROJETOS_CV = ['alpa', 'rainbowpub', 'elora', 'cjctune', 'cotabar', 'banda'];
const LINHAS = {
  alpa: {
    pt: 'ERP de operações de campo white-label, do orçamento à nota fiscal, com estoque, compras e financeiro; nome e marca vêm da configuração.',
    en: 'White-label field-operations ERP, from quote to invoice, with stock, purchasing and finance; name and brand come from configuration.'
  },
  rainbowpub: {
    pt: 'Cardápio no celular com pedido da mesa, posição conferida no navegador e nas regras do banco, e painel ao vivo para a equipe do bar.',
    en: 'Phone menu with table ordering, location checked in the browser and in the database rules, and a live panel for the bar staff.'
  },
  elora: {
    pt: 'Site, área do cliente com chat e painel administrativo para uma clínica de estética.',
    en: 'Website, client area with chat and an admin panel for an aesthetics clinic.'
  },
  cjctune: {
    pt: 'Equalizador para todo o som do Linux em Rust e Tauri, com interface em React; a CI roda 47 verificações de ponta a ponta em PipeWire e PulseAudio reais.',
    en: 'System-wide equalizer for Linux in Rust and Tauri with a React UI; CI runs 47 end-to-end checks against real PipeWire and PulseAudio servers.'
  },
  cotabar: {
    pt: 'Applet do Linux Mint com os limites do Claude Code, Codex, Antigravity e Copilot; Python sem dependências e artigo em inglês no dev.to.',
    en: 'Linux Mint applet showing Claude Code, Codex, Antigravity and Copilot limits; dependency-free Python and an English write-up on dev.to.'
  },
  banda: {
    pt: 'Monitor de rede por aplicativo: coletor eBPF em C no kernel (≈ 5 MB), histórico em SQLite e interface web local.',
    en: 'Per-app network monitor: an eBPF collector in C in the kernel (≈ 5 MB), SQLite history and a local web UI.'
  }
};

// Grupos pensados para quem contrata full stack; cada tecnologia aparece em algum projeto publicado.
const COMPETENCIAS = [
  [{ pt: 'Linguagens', en: 'Languages' }, ['JavaScript', 'TypeScript', 'Python', 'Rust', 'C#', 'C', 'SQL', 'Bash']],
  [{ pt: 'Front-end', en: 'Front end' }, ['React', 'HTML5', 'CSS3', 'Tailwind CSS', 'PWA', 'Canvas', 'Three.js', 'Chart.js', 'Leaflet']],
  [{ pt: 'Back-end e dados', en: 'Back end and data' }, ['Node.js', 'FastAPI', 'Flask', 'REST', 'WebSocket', 'WebRTC', 'Firebase (Auth, Firestore, Security Rules)', 'PostgreSQL', 'SQLite']],
  [{ pt: 'Apps e desktop', en: 'Apps and desktop' }, ['Tauri', 'Android (WebView)', 'C# WebView2', 'extensões do Chrome (Manifest V3)']],
  [{ pt: 'DevOps e infraestrutura', en: 'DevOps and infrastructure' }, ['Git', 'GitHub Actions', 'Docker', 'Linux', 'Nginx', 'systemd', 'Cloudflare (Pages, Workers)', 'VMware ESXi', 'WireGuard']],
  [{ pt: 'Redes de provedor', en: 'ISP networking' }, ['MikroTik (RouterOS)', 'Cisco', 'Ubiquiti', 'Datacom', 'BGP', 'OSPF', 'BFD', 'RPKI', 'Zabbix', 'Grafana']],
  [{ pt: 'IA e visão computacional', en: 'AI and computer vision' }, ['OpenCV', 'APIs do Gemini e da OpenAI', 'Claude Code']]
];
const EN_TERMOS = { 'extensões do Chrome (Manifest V3)': 'Chrome extensions (Manifest V3)', 'APIs do Gemini e da OpenAI': 'Gemini and OpenAI APIs' };

const host = u => (u || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
const secao = (titulo, corpo, classe = '') => `<section class="cv__secao${classe ? ' ' + classe : ''}"><h2 class="cv__titulo">${esc(titulo)}</h2>${corpo}</section>`;

function cabeca(dados, lang, x) {
  const ct = id => (dados.contatos || []).find(k => k.id === id) || {};
  const email = ct('ct-email');
  const tel = ct('ct-whatsapp');
  const links = [
    ['https://davicjc.com' + (lang === 'en' ? '/en/' : '/'), 'davicjc.com'],
    ['https://github.com/Davicjc', 'github.com/Davicjc'],
    ['https://www.linkedin.com/in/davicjc', 'linkedin.com/in/davicjc'],
    ['https://dev.to/davicjc', 'dev.to/davicjc']
  ];
  // O link do e-mail sai do próprio endereço exibido: o que a pessoa lê é o que ela recebe.
  return `<header class="cv__cabeca">
    <div class="cv__marca">${monograma('cv__d')}<span>davi castro</span></div>
    <h1 class="cv__nome">Davi Castro Jorge da Costa</h1>
    <p class="cv__cargo">${esc(x.cargo)}</p>
    <p class="cv__sub">${esc(x.sub)}</p>
    <ul class="cv__contatos">
      <li>${esc(x.local)}</li>
      ${email.valor ? `<li><a href="mailto:${esc(email.valor)}">${esc(email.valor)}</a></li>` : ''}
      ${tel.valor ? `<li><a href="${esc(tel.url)}">${esc(tel.valor)}</a></li>` : ''}
      ${links.map(([u, t]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}
    </ul>
  </header>`;
}

function competencias(lang) {
  return `<dl class="cv__competencias">${COMPETENCIAS.map(([t, lista]) => `<div><dt>${esc(t[lang])}</dt><dd>${lista.map(x => esc(lang === 'en' ? EN_TERMOS[x] || x : x)).join(' · ')}</dd></div>`).join('')}</dl>`;
}

// "set 2025 — jul 2026" + "jul 2026 — hoje" → "set 2025 — hoje"
function periodoTotal(cargos, lang) {
  const inicio = c(cargos[cargos.length - 1], 'periodo', lang).split(' — ')[0];
  const fim = c(cargos[0], 'periodo', lang).split(' — ').pop();
  return cargos.length > 1 ? `${inicio} — ${fim}` : c(cargos[0], 'periodo', lang);
}

function empresa(g, cargos, lang) {
  const linha = cargos.length > 1
    ? `<ol class="cv__cargos">${cargos.map(e => `<li class="cv__cargo-item"><h4>${esc(c(e, 'cargo', lang))}</h4><p class="cv__periodo">${esc(c(e, 'periodo', lang))}</p></li>`).join('')}</ol>`
    : `<div class="cv__cargo-unico"><h4>${esc(c(cargos[0], 'cargo', lang))}</h4>${c(cargos[0], 'area', lang) ? `<p class="cv__area">${esc(c(cargos[0], 'area', lang))}</p>` : ''}</div>`;
  return `<article class="cv__empresa">
      <header class="cv__item-cabeca">
        <h3>${esc(g.nome)}</h3>
        <p class="cv__periodo">${esc(periodoTotal(cargos, lang))}</p>
      </header>
      <p class="cv__onde">${esc(g.onde[lang])}</p>
      ${linha}
      <ul class="cv__topicos">${g.topicos[lang].map(t => `<li>${t}</li>`).join('')}</ul>
    </article>`;
}

function experiencias(dados, lang, x) {
  const lista = (dados.experiencias || []).filter(e => e.tipo !== 'formacao' && e.publicado !== false).sort((a, b) => (a.ordem ?? 9) - (b.ordem ?? 9));
  const usados = new Set([...EMPRESAS.flatMap(g => g.cargos), ...ANTERIORES]);
  const blocos = EMPRESAS.map(g => {
    const cargos = g.cargos.map(id => lista.find(e => e.id === id)).filter(Boolean);
    return cargos.length ? empresa(g, cargos, lang) : '';
  });
  // Experiência que ainda não tem bloco aqui: entra com a descrição do banco, para nada sumir do currículo.
  const outras = lista.filter(e => !usados.has(e.id)).map(e => `<article class="cv__empresa">
      <header class="cv__item-cabeca"><h3>${esc(c(e, 'empresa', lang))}</h3><p class="cv__periodo">${esc(c(e, 'periodo', lang))}</p></header>
      <div class="cv__cargo-unico"><h4>${esc(c(e, 'cargo', lang))}</h4></div>
      <p>${esc(c(e, 'descricao', lang))}</p>
    </article>`);
  const antes = ANTERIORES.map(id => lista.find(e => e.id === id)).filter(Boolean);
  return [...blocos, ...outras].join('') + (antes.length ? `<div class="cv__antes"><h3>${esc(x.antes)}</h3><ul>${antes.map(e => `<li><strong>${esc(c(e, 'cargo', lang))}</strong> · ${esc(c(e, 'empresa', lang))} · <span class="cv__periodo">${esc(c(e, 'periodo', lang))}</span></li>`).join('')}</ul></div>` : '');
}

function projetos(dados, lang, x) {
  const pub = publicados(dados.projetos);
  return `<ul class="cv__projetos">${PROJETOS_CV.map(id => pub.find(p => p.id === id)).filter(Boolean).map(p => {
    const url = p.demo || p.repo || DOMINIO + rotas.projeto(lang, p.id);
    // "Cliente: Alpa Solutions", mas só "Cliente" quando o projeto leva o nome do próprio cliente.
    const doCliente = p.cliente && p.cliente !== c(p, 'titulo', lang) ? `${x.tag.cliente}: ${p.cliente}` : x.tag.cliente;
    const tag = p.origem === 'cliente' ? doCliente : p.categoria === 'open-source' ? x.tag.aberto : x.tag.proprio;
    const linha = LINHAS[p.id]?.[lang] || c(p, 'tagline', lang) + '.';
    return `<li>
      <p class="cv__projeto-cabeca"><span><strong>${esc(c(p, 'titulo', lang))}</strong><span class="cv__tag">${esc(tag)}</span></span><span class="cv__sit">${esc(x.sit[p.situacao || 'no_ar'])}${p.ano ? ` · ${esc(p.ano)}` : ''}</span></p>
      <p>${esc(linha)}</p>
      <p class="cv__stack">${(p.stack || []).slice(0, 5).map(esc).join(' · ')} — <a href="${esc(url)}">${esc(host(url))}</a></p>
    </li>`;
  }).join('')}</ul>`;
}

function formacao(dados, lang) {
  return (dados.experiencias || []).filter(e => e.tipo === 'formacao').map(e => `<article class="cv__empresa">
      <header class="cv__item-cabeca"><h3>${esc(c(e, 'cargo', lang))}</h3><p class="cv__periodo">${esc(c(e, 'periodo', lang))}</p></header>
      <p class="cv__onde">${esc(c(e, 'empresa', lang))}</p>
      <p>${esc(c(e, 'descricao', lang))}</p>
    </article>`).join('');
}

export function paginaCurriculo(ctx) {
  const { dados, lang } = ctx;
  const x = X[lang];
  const outra = lang === 'en' ? 'pt' : 'en';
  const caminho = rotas.cv(lang);
  const data = partesData(dados._build.ts);
  const quando = `${x.atualizado} ${lang === 'en' ? `${x.meses[data.mes]} ${data.ano}` : `${x.meses[data.mes]} de ${data.ano}`}`;
  const v = dados._build.versoes;
  const orcid = dados.site.orcid;
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'ProfilePage', url: DOMINIO + caminho, name: x.titulo, inLanguage: x.lang, mainEntity: { '@id': DOMINIO + '/#davi' } },
    pessoaLD(dados, lang)
  ] };
  return `<!doctype html>
<html lang="${x.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="darkreader-lock">
<title>${esc(x.titulo)}</title>
<meta name="description" content="${esc(x.descricao)}">
<link rel="canonical" href="${DOMINIO + caminho}">
<link rel="alternate" hreflang="pt-BR" href="${DOMINIO + rotas.cv('pt')}">
<link rel="alternate" hreflang="en" href="${DOMINIO + rotas.cv('en')}">
<link rel="alternate" hreflang="x-default" href="${DOMINIO + rotas.cv('pt')}">
<meta name="author" content="Davi Castro">
<meta name="theme-color" content="#090C10">
<meta name="robots" content="index, follow">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(x.titulo)}">
<meta property="og:description" content="${esc(x.descricao)}">
<meta property="og:url" content="${DOMINIO + caminho}">
<meta property="og:image" content="${DOMINIO}/assets/og/${lang === 'en' ? 'inicio-en' : 'inicio'}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/archivo-500_700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/ibm-plex-sans-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/curriculo.css?v=${v.cv || '1'}">
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<nav class="cv-barra" aria-label="${lang === 'en' ? 'Résumé' : 'Currículo'}">
  <a href="${rotas.inicio(lang)}">← ${esc(x.voltar)}</a>
  <span class="cv-barra__acoes"><a href="${rotas.cv(outra)}" hreflang="${outra === 'en' ? 'en' : 'pt-BR'}">${esc(x.outra)}</a><a class="cv-barra__pdf" href="${PDF_CV[lang]}" download>${esc(x.baixar)}</a></span>
</nav>
<main class="cv">
  <article class="cv__folha">
    ${cabeca(dados, lang, x)}
    ${secao(x.resumo_t, `<p class="cv__resumo">${esc(x.resumo)}</p>`)}
    ${secao(x.competencias, competencias(lang))}
    ${secao(x.experiencia, experiencias(dados, lang, x))}
    ${secao(x.projetos, projetos(dados, lang, x))}
    ${secao(x.formacao, formacao(dados, lang))}
    <div class="cv__duas">
      ${secao(x.idiomas, `<ul class="cv__lista">${x.idiomas_lista.map(([l, n]) => `<li><strong>${esc(l)}</strong> · ${esc(n)}</li>`).join('')}</ul>`)}
      ${secao(x.certificacoes, `<ul class="cv__lista">${x.certs.map(([q, t]) => `<li><strong>${esc(q)}</strong> · ${esc(t)}</li>`).join('')}</ul>`, 'cv__secao--certs')}
    </div>
    <footer class="cv__rodape"><span>${esc(x.rodape)} <a href="https://davicjc.com${lang === 'en' ? '/en/' : '/'}">davicjc.com</a></span>${orcid ? `<span>${esc(x.orcid)} <a href="https://orcid.org/${esc(orcid)}">ORCID ${esc(orcid)}</a></span>` : ''}<span>${esc(quando)}</span></footer>
  </article>
</main>
</body>
</html>
`;
}
