// /contratar/: o estúdio. A pessoa monta o projeto conversando com o Skyhazy e a tela ao lado vira o site, o sistema ou a marca dela.
// Tudo roda no navegador; o Skyhazy entende o texto aqui mesmo e só pergunta à IA do site (/api/skyhazy/estudio) o que não entendeu.
// Nada é gravado em servidor: o rascunho fica no aparelho e o pedido sai pronto no e-mail.
(() => {
const raiz = document.getElementById('estudio');
if (!raiz) return;
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EXEMPLOS = JSON.parse(raiz.dataset.projetos || '{}');
const PASSOS_DEPOIS = JSON.parse(raiz.dataset.passos || '[]');
const ORBE = raiz.dataset.orbe || '';
const API = /(^|\.)davicjc\.com$/.test(location.hostname) ? '/api/skyhazy/estudio' : 'https://davicjc.com/api/skyhazy/estudio';
const espera = (ms) => new Promise((ok) => setTimeout(ok, calma ? 0 : ms));
const sem = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/* ---------- ícones (traço 1.8, 24x24) ---------- */
const IC = {
  site: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',
  sistema: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M13 9h5M13 13h5M13 17h3"/>',
  marca: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16M8.5 9.5h.01M15 8.5h.01M16 13h.01"/>',
  agenda: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h3"/>',
  catalogo: '<path d="M5 8h14l-1.2 11a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9.5 9.5c.3 2 2.2 4 4.6 4.6"/>',
  login: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  painel: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  pix: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M8.5 12h7"/>',
  noticias: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  galeria: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 16l5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="9" r="1.4"/>',
  depoimentos: '<path d="M5 18v-4a5 5 0 0 1 5-5M14 18v-4a5 5 0 0 1 5-5"/>',
  mapa: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  faq: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2-2.4 3.6M12 17h.01"/>',
  orcamento: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  planos: '<rect x="3" y="6" width="5.5" height="13" rx="1.5"/><rect x="9.25" y="3.5" width="5.5" height="15.5" rx="1.5"/><rect x="15.5" y="6" width="5.5" height="13" rx="1.5"/>',
  equipeSite: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M2.5 19c.7-2.8 3-4 5.5-4s4.8 1.2 5.5 4M13 15.3c.9-.2 1.8-.3 3-.3 2.5 0 4.8 1.2 5.5 4"/>',
  numeros: '<path d="M5 19V9M10 19V5M15 19v-7M20 19v-4"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10.5 9.5v5l4-2.5z"/>',
  instagram: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.8 7.2h.01"/>',
  newsletter: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
  cookies: '<path d="M20 12a8 8 0 1 1-8-8 3 3 0 0 0 3.5 3.5A3 3 0 0 0 20 12z"/><path d="M9 10h.01M12.5 15h.01M8.5 15h.01"/>',
  idiomas: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.4 5.2 3.4 8.5s-1 6.1-3.4 8.5c-2.4-2.4-3.4-5.2-3.4-8.5s1-6.1 3.4-8.5z"/>',
  os: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  clientes: '<circle cx="9" cy="9" r="3.2"/><path d="M3 19c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5M16 5.5a3 3 0 0 1 0 6M18 14.7c1.5.6 2.6 2 3 4.3"/>',
  estoque: '<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/>',
  financeiro: '<path d="M4 19V5M4 19h16"/><path d="M7 15l4-4 3 3 5-6"/>',
  relatorios: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 17v-3M12 17v-6M15 17v-4"/>',
  equipe: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  campo: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  avisos: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  integra: '<path d="M8 7V3M16 7V3M6 7h12v4a6 6 0 0 1-12 0z"/><path d="M12 17v4"/>',
  rota: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
  contratos: '<path d="M7 3h7l4 4v14H7z"/><path d="M10 16c1-1.5 2-1.5 2.5 0s1.5 1.5 2.5 0"/>',
  cobranca: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 14.5h3"/>',
  notas: '<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 11.5h6M9 15h3"/>',
  crm: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
  ponto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  checklist: '<path d="M4 6.5l1.5 1.5L8.5 5M4 12.5l1.5 1.5 3-3M4 18.5l1.5 1.5 3-3M11 7h9M11 13h9M11 19h9"/>',
  frota: '<path d="M3 15V9h11v6M14 11h4l3 3v1h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  chatinterno: '<path d="M3 5h12v8H7l-4 3zM9 16v1h8l4 3V9h-3"/>',
  tv: '<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16.5V20"/>',
  auditoria: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.5M4 4l2.2 2.2"/>',
  multiempresa: '<path d="M3 20V8l6-4v16M9 20V9l6 2v9M15 20v-7l6 2v5M2 20h20"/>',
  app: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10 6h4M12 13v4M10 15l2 2 2-2"/>',
  manut: '<path d="M14.5 6.5a4 4 0 0 0-5.4 5.2L4 16.8 7.2 20l5.1-5.1a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  cartao: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h5M7 13.5h8"/>',
  timbre: '<path d="M6 3h12v18H6z"/><path d="M6 7h12M9 11h6M9 14h6M9 17h3"/>',
  redes: '<rect x="4" y="4" width="10" height="16" rx="2"/><rect x="14.5" y="8" width="6" height="6" rx="1.5"/>',
  fachada: '<path d="M3 21V9l9-5 9 5v12"/><path d="M3 21h18M9 21v-6h6v6"/>',
  assinatura: '<path d="M3 17c3-5 5-5 6-2s3 3 5-1 4-3 7 0"/><path d="M3 21h18"/>',
  apresentacao: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M7 12l3-3 2 2 4-4"/>',
  manual: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 1 2-2h13v2"/>',
  enviar: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  tour: '<path d="M8 5v14l11-7z"/>',
  voltar: '<path d="M15 6l-6 6 6 6"/>',
  seguir: '<path d="M9 6l6 6-6 6"/>',
  conversa: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  pdf: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 15h6M12 12v6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  recomecar: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;

/* ---------- o que dá para montar ---------- */
const TIPOS = [
  { id: 'site', rot: 'Site', sub: 'Para aparecer bem no Google e no celular' },
  { id: 'sistema', rot: 'Sistema', sub: 'Para tirar o trabalho da planilha e do WhatsApp' },
  { id: 'marca', rot: 'Marca', sub: 'Logo, cores e fontes com a mesma cara em tudo' },
];
const rotTipo = (t) => TIPOS.find((x) => x.id === t)?.rot || t;

// cada ramo: textos do site, números do sistema e o que costuma ter
const RAMOS = {
  clinica: { rot: 'Clínica e saúde', nome: 'Clínica Aurora', paleta: 'ameixa', estilo: 'elegante', titulo: 'Cuidado que dá para sentir', sub: 'Estética avançada e saúde integrativa, com hora marcada e atendimento sem pressa.', cta: 'Agendar avaliação', cat: 'Procedimentos', cli: 'Pacientes', itens: [['Limpeza de pele', 'R$ 180'], ['Drenagem', 'R$ 140'], ['Harmonização', 'sob avaliação']], os: 'Atendimentos', kpis: [['Consultas hoje', '14'], ['Retornos na semana', '32'], ['Faturamento do mês', 'R$ 48,2 mil']], linhas: [['Ana Paula', 'Limpeza de pele', '09:30', 'confirmado'], ['Marcos Lima', 'Avaliação', '10:15', 'chegou'], ['Júlia Reis', 'Drenagem', '11:00', 'pendente']], sis: ['agenda', 'clientes', 'financeiro', 'avisos'], site: ['agenda', 'catalogo', 'depoimentos', 'whatsapp'], kw: /clinic|consultori|estetic|dentist|odonto|psicolog|nutri|fisio|medic|saude|terapia|spa\b|dermato|harmoniza/ },
  restaurante: { rot: 'Restaurante e bar', nome: 'Casa Brasa', paleta: 'terracota', estilo: 'ousado', titulo: 'Brasa acesa, mesa cheia', sub: 'Cardápio no celular, pedido direto da mesa e chope gelado até a meia-noite.', cta: 'Ver cardápio', cat: 'Cardápio', itens: [['Picanha na chapa', 'R$ 89'], ['Fritas da casa', 'R$ 32'], ['Chope artesanal', 'R$ 16']], os: 'Pedidos', kpis: [['Pedidos hoje', '86'], ['Ticket médio', 'R$ 74'], ['Mesas ocupadas', '12 de 20']], linhas: [['Mesa 7', '2 chopes, picanha', '20:41', 'na cozinha'], ['Mesa 3', 'Fritas da casa', '20:38', 'saiu'], ['Balcão', 'Caipirinha', '20:35', 'pago']], sis: ['os', 'estoque', 'financeiro', 'relatorios'], site: ['catalogo', 'galeria', 'mapa', 'whatsapp'], kw: /restaurante|\bbar\b|pizzaria|lanchonete|hamburgu|padaria|cafeteria|delivery|acai|doceria|confeitaria|marmit|churrasc|sorveteria|pastelaria|food|cervejaria|boteco|pub\b/ },
  loja: { rot: 'Loja', nome: 'Ateliê Linho', paleta: 'oceano', estilo: 'leve', titulo: 'Feito à mão, entregue em casa', sub: 'Peças de linho e algodão cru, produzidas em pequenos lotes.', cta: 'Ver a coleção', cat: 'Produtos', itens: [['Camisa de linho', 'R$ 229'], ['Bolsa de algodão', 'R$ 119'], ['Toalha bordada', 'R$ 89']], os: 'Pedidos', kpis: [['Vendas hoje', '23'], ['Para enviar', '9'], ['Faturamento do mês', 'R$ 31,7 mil']], linhas: [['#1042 Carla M.', 'Camisa de linho', 'hoje', 'enviar'], ['#1041 Rafael T.', 'Bolsa de algodão', 'hoje', 'pago'], ['#1040 Lúcia P.', 'Toalha bordada', 'ontem', 'entregue']], sis: ['os', 'estoque', 'clientes', 'financeiro'], site: ['catalogo', 'pix', 'instagram', 'whatsapp'], kw: /\bloja|roupa|moda|boutique|e-?commerce|artesanato|papelaria|presente|joia|calcado|sapat|cosmetic|perfum|brinquedo|vender (online|pela internet)|loja virtual/ },
  provedor: { rot: 'Provedor e telecom', nome: 'Vale Fibra', paleta: 'anil', estilo: 'sobrio', titulo: 'Internet que aguenta a casa toda', sub: 'Fibra óptica com suporte de verdade, técnico na sua porta e teste de velocidade aberto.', cta: 'Ver planos', cat: 'Planos', cli: 'Assinantes', itens: [['500 Mega', 'R$ 99'], ['700 Mega', 'R$ 119'], ['1 Giga', 'R$ 149']], os: 'Ordens de serviço', kpis: [['OS abertas', '27'], ['Técnicos em campo', '8'], ['Resolvidas hoje', '41']], linhas: [['OS 4821', 'Instalação 700 Mega', '08:00', 'em rota'], ['OS 4819', 'Sem sinal na ONU', '09:20', 'em campo'], ['OS 4816', 'Troca de roteador', '10:40', 'fechada']], sis: ['os', 'rota', 'campo', 'equipe'], site: ['planos', 'login', 'pix', 'chat'], kw: /provedor|internet|fibra|telecom|\bisp\b|banda larga|wi-?fi/ },
  servicos: { rot: 'Escritório e serviços', nome: 'Prado Contábil', paleta: 'grafite', estilo: 'sobrio', titulo: 'Seu negócio em dia, sem dor de cabeça', sub: 'Contabilidade e consultoria para pequenas empresas, com portal do cliente e respostas no mesmo dia.', cta: 'Falar com um especialista', cat: 'Serviços', itens: [['Abertura de empresa', 'sob consulta'], ['Contabilidade mensal', 'a partir de R$ 390'], ['Imposto de renda', 'R$ 250']], os: 'Demandas', kpis: [['Demandas abertas', '19'], ['Prazos na semana', '7'], ['Clientes ativos', '146']], linhas: [['Padaria Sol', 'Folha de pagamento', 'sex', 'em andamento'], ['Auto Peças Leão', 'Guia do Simples', 'qua', 'enviado'], ['Studio Nina', 'Abertura de MEI', 'seg', 'concluído']], sis: ['os', 'clientes', 'relatorios', 'equipe'], site: ['depoimentos', 'login', 'noticias', 'whatsapp'], kw: /contab|escritorio|consultori|agencia|marketing|arquitet|engenhari|despachante|seguro|rh\b|recursos humanos|freela|prestador|servico/ },
  advocacia: { rot: 'Advocacia', nome: 'Lemos Advocacia', paleta: 'ameixa', estilo: 'editorial', titulo: 'Direito explicado sem juridiquês', sub: 'Trabalhista, família e empresarial, com o andamento do processo no portal do cliente.', cta: 'Agendar consulta', cat: 'Áreas', itens: [['Trabalhista', ''], ['Família', ''], ['Empresarial', '']], os: 'Processos', kpis: [['Processos ativos', '212'], ['Prazos na semana', '14'], ['Audiências no mês', '9']], linhas: [['Proc. 0821', 'Trabalhista', 'ter', 'prazo'], ['Proc. 0817', 'Família', 'qua', 'audiência'], ['Proc. 0809', 'Empresarial', 'sex', 'petição']], sis: ['os', 'agenda', 'clientes', 'contratos'], site: ['equipeSite', 'faq', 'login', 'whatsapp'], kw: /advoca|advogad|juridic|direito|cartorio|processo/ },
  academia: { rot: 'Academia e esporte', nome: 'Arena Verde', paleta: 'floresta', estilo: 'ousado', titulo: 'Treino sério, ambiente leve', sub: 'Musculação, funcional e lutas, com avaliação física e treino no aplicativo.', cta: 'Agendar aula grátis', cat: 'Modalidades', cli: 'Alunos', itens: [['Musculação', 'R$ 109/mês'], ['Funcional', 'R$ 129/mês'], ['Muay thai', 'R$ 139/mês']], os: 'Check-ins', kpis: [['Check-ins hoje', '212'], ['Alunos ativos', '640'], ['Mensalidades em dia', '93%']], linhas: [['Bruno A.', 'Musculação', '06:12', 'entrou'], ['Carla S.', 'Funcional', '06:30', 'entrou'], ['Diego R.', 'Muay thai', '07:05', 'em atraso']], sis: ['clientes', 'ponto', 'cobranca', 'avisos'], site: ['agenda', 'planos', 'galeria', 'pix'], kw: /academia|crossfit|esporte|clube|time de|futebol|pilates|yoga|luta|natacao|personal|treino|box\b|danca/ },
  escola: { rot: 'Escola e curso', nome: 'Colégio Ipê', paleta: 'floresta', estilo: 'leve', titulo: 'Aprender com quem conhece o aluno', sub: 'Ensino fundamental e médio em turmas pequenas, com acompanhamento de perto.', cta: 'Agendar visita', cat: 'Cursos', cli: 'Alunos', itens: [['Fundamental II', 'manhã'], ['Ensino médio', 'manhã'], ['Reforço', 'tarde']], os: 'Matrículas', kpis: [['Alunos', '384'], ['Matrículas 2027', '92'], ['Presença hoje', '96%']], linhas: [['Lucas M.', '7º ano B', 'hoje', 'documentos'], ['Sofia R.', '1º ano', 'ontem', 'matriculada'], ['Pedro H.', '9º ano A', 'seg', 'entrevista']], sis: ['clientes', 'agenda', 'relatorios', 'avisos'], site: ['noticias', 'galeria', 'login', 'mapa'], kw: /escola|curso|colegio|faculdade|professor|aula|ensino|treinamento|ead|idioma|creche|reforco/ },
  beleza: { rot: 'Barbearia e salão', nome: 'Navalha & Cia', paleta: 'grafite', estilo: 'ousado', titulo: 'Corte na hora certa, sem fila', sub: 'Corte, barba e tratamento com hora marcada pelo celular e lembrete na véspera.', cta: 'Marcar horário', cat: 'Serviços', itens: [['Corte', 'R$ 45'], ['Barba', 'R$ 35'], ['Corte + barba', 'R$ 70']], os: 'Agendamentos', kpis: [['Atendimentos hoje', '31'], ['Cadeiras ocupadas', '4 de 5'], ['Faturamento da semana', 'R$ 6,9 mil']], linhas: [['João P.', 'Corte + barba', '14:00', 'na cadeira'], ['Lucas S.', 'Corte', '14:30', 'confirmado'], ['Thiago M.', 'Barba', '15:00', 'pendente']], sis: ['agenda', 'clientes', 'financeiro', 'avisos'], site: ['agenda', 'catalogo', 'instagram', 'whatsapp'], kw: /barbear|salao|cabeleire|manicure|unha|sobrancelha|cilios|lash|maquiag|beleza|tatu/ },
  pet: { rot: 'Pet shop e veterinária', nome: 'Patas Felizes', paleta: 'oceano', estilo: 'leve', titulo: 'Cuidado de verdade para quem não sabe pedir', sub: 'Banho, tosa e consultas, com busca e entrega do seu pet.', cta: 'Agendar banho', cat: 'Serviços', cli: 'Tutores e pets', itens: [['Banho', 'R$ 60'], ['Tosa', 'R$ 80'], ['Consulta', 'R$ 150']], os: 'Atendimentos', kpis: [['Pets hoje', '22'], ['No banho agora', '3'], ['Vacinas no mês', '48']], linhas: [['Thor (golden)', 'Banho e tosa', '10:00', 'secando'], ['Mel (gata)', 'Consulta', '10:30', 'chegou'], ['Bidu', 'Vacina', '11:00', 'agendado']], sis: ['agenda', 'clientes', 'estoque', 'avisos'], site: ['agenda', 'catalogo', 'galeria', 'whatsapp'], kw: /\bpet|veterinar|cachorro|gato|banho e tosa|animal/ },
  imob: { rot: 'Imobiliária', nome: 'Morada Imóveis', paleta: 'anil', estilo: 'elegante', titulo: 'A casa certa começa aqui', sub: 'Compra, venda e aluguel em Uberlândia, com visita marcada pelo site.', cta: 'Ver imóveis', cat: 'Imóveis', itens: [['Casa 3 quartos', 'R$ 590 mil'], ['Apto no Centro', 'R$ 1.800/mês'], ['Terreno 360 m²', 'R$ 210 mil']], os: 'Visitas', kpis: [['Imóveis ativos', '184'], ['Visitas na semana', '37'], ['Contratos no mês', '9']], linhas: [['Casa Jardim Karaíba', 'Visita', 'sáb 10:00', 'confirmada'], ['Apto 302 Centro', 'Proposta', 'hoje', 'em análise'], ['Sala comercial', 'Vistoria', 'sex', 'agendada']], sis: ['os', 'clientes', 'contratos', 'crm'], site: ['catalogo', 'mapa', 'orcamento', 'whatsapp'], kw: /imobiliar|imove|corretor|aluguel|condominio|loteamento|construtora|incorporad/ },
  oficina: { rot: 'Oficina e autopeças', nome: 'Garagem Ponto Certo', paleta: 'terracota', estilo: 'ousado', titulo: 'Carro revisado, preço combinado antes', sub: 'Mecânica geral, elétrica e revisão, com orçamento por foto antes de mexer.', cta: 'Pedir orçamento', cat: 'Serviços', itens: [['Revisão completa', 'R$ 390'], ['Troca de óleo', 'R$ 180'], ['Alinhamento', 'R$ 90']], os: 'Ordens de serviço', kpis: [['Carros no pátio', '11'], ['OS abertas', '17'], ['Entregues hoje', '6']], linhas: [['Onix QJK2A31', 'Revisão', '08:30', 'no elevador'], ['HB20 RTS9B20', 'Freios', '09:10', 'esperando peça'], ['Strada PQX4C12', 'Óleo', '10:00', 'pronto']], sis: ['os', 'estoque', 'clientes', 'financeiro'], site: ['orcamento', 'depoimentos', 'mapa', 'whatsapp'], kw: /oficina|mecanic|auto ?pecas|autopecas|carro|moto|funilaria|lava ?jato|borracharia|veicul/ },
  igreja: { rot: 'Igreja e associação', nome: 'Comunidade Ipê', paleta: 'floresta', estilo: 'leve', titulo: 'Um lugar para chegar e ficar', sub: 'Cultos, grupos e projetos sociais, com a agenda da semana e doação por Pix.', cta: 'Ver a agenda', cat: 'Encontros', cli: 'Membros', itens: [['Culto de domingo', '18h'], ['Grupo de jovens', 'sáb 19h'], ['Projeto social', 'ter 14h']], os: 'Pedidos de oração', kpis: [['Membros', '420'], ['Grupos ativos', '12'], ['Doações no mês', 'R$ 8,4 mil']], linhas: [['Carla e Paulo', 'Grupo de casais', 'dom', 'novo'], ['Rafael S.', 'Jovens', 'sáb', 'ativo'], ['Dona Lúcia', 'Projeto social', 'ter', 'voluntária']], sis: ['clientes', 'agenda', 'financeiro', 'avisos'], site: ['noticias', 'video', 'pix', 'mapa'], kw: /igreja|ministerio|associacao|\bong\b|instituto|paroquia|templo|comunidade|sindicato|cooperativa/ },
  eventos: { rot: 'Eventos e festas', nome: 'Casa Jardim Eventos', paleta: 'ameixa', estilo: 'elegante', titulo: 'O seu dia, do jeito que você sonhou', sub: 'Casamentos, aniversários e eventos corporativos, com visita guiada e orçamento online.', cta: 'Pedir orçamento', cat: 'Pacotes', itens: [['Casamento', 'até 200 pessoas'], ['Aniversário', 'até 120 pessoas'], ['Corporativo', 'até 300 pessoas']], os: 'Eventos', kpis: [['Eventos no mês', '14'], ['Orçamentos abertos', '23'], ['Datas livres em 2027', '41']], linhas: [['Ana e Pedro', 'Casamento', '14 mar', 'contrato'], ['Empresa Sol', 'Confraternização', '05 dez', 'orçamento'], ['Lívia', '15 anos', '20 jun', 'degustação']], sis: ['agenda', 'crm', 'contratos', 'financeiro'], site: ['galeria', 'orcamento', 'video', 'depoimentos'], kw: /evento|casamento|buffet|festa|fotograf|cerimonial|decorac|formatura|espaco de/ },
  outro: { rot: 'Outro', nome: 'Seu Projeto', paleta: 'floresta', estilo: 'sobrio', titulo: 'A sua ideia, no ar', sub: 'Do jeito que o seu negócio funciona, sem adaptar a sua rotina a um modelo pronto.', cta: 'Saiba mais', cat: 'Serviços', itens: [['Serviço principal', ''], ['Serviço dois', ''], ['Serviço três', '']], os: 'Pedidos', kpis: [['Pedidos abertos', '12'], ['Concluídos no mês', '87'], ['Clientes', '210']], linhas: [['Pedido 118', 'Primeiro item', 'hoje', 'novo'], ['Pedido 117', 'Segundo item', 'hoje', 'em andamento'], ['Pedido 116', 'Terceiro item', 'ontem', 'concluído']], sis: ['os', 'clientes', 'financeiro'], site: ['depoimentos', 'whatsapp'], kw: /$^/ },
};

// funções do site e do sistema, em grupos (para a lista não virar um paredão)
const SITE = [
  { id: 'agenda', g: 'Vender e agendar', rot: 'Agendamento online', kw: /agend|horario|marcar|reserva/ },
  { id: 'catalogo', g: 'Vender e agendar', rot: (r) => r.cat, kw: /cardapio|catalogo|produto|vitrine|colec|imove|menu\b/ },
  { id: 'planos', g: 'Vender e agendar', rot: 'Tabela de planos', kw: /plano|tabela de preco|mensalidade|pacote/ },
  { id: 'orcamento', g: 'Vender e agendar', rot: 'Pedido de orçamento', kw: /orcamento|cotac/ },
  { id: 'pix', g: 'Vender e agendar', rot: 'Pagamento por Pix', kw: /\bpix|pagament|pagar|checkout|carrinho|vender online|venda online/ },
  { id: 'whatsapp', g: 'Atender', rot: 'Botão de WhatsApp', kw: /whats|zap/ },
  { id: 'chat', g: 'Atender', rot: 'Chat no site', kw: /\bchat\b|atendimento online/ },
  { id: 'login', g: 'Atender', rot: 'Área do cliente', kw: /login|area do cliente|portal|area restrita|segunda via|entrar com senha/ },
  { id: 'faq', g: 'Atender', rot: 'Perguntas frequentes', kw: /faq|duvida|pergunta/ },
  { id: 'newsletter', g: 'Atender', rot: 'Cadastro de e-mails', kw: /newsletter|lista de e-?mail|novidades por e-?mail/ },
  { id: 'noticias', g: 'Conteúdo', rot: 'Notícias e blog', kw: /blog|noticia|artigo|novidade/ },
  { id: 'galeria', g: 'Conteúdo', rot: 'Galeria de fotos', kw: /galeria|foto|portfolio|album/ },
  { id: 'video', g: 'Conteúdo', rot: 'Vídeo', kw: /video|youtube|culto ao vivo|transmiss/ },
  { id: 'instagram', g: 'Conteúdo', rot: 'Posts do Instagram', kw: /insta/ },
  { id: 'equipeSite', g: 'Conteúdo', rot: 'Quem somos e equipe', kw: /quem somos|nossa equipe|profissionais|sobre nos/ },
  { id: 'numeros', g: 'Conteúdo', rot: 'Números que impressionam', kw: /numeros|contador|estatistica|resultados/ },
  { id: 'depoimentos', g: 'Confiança', rot: 'Depoimentos', kw: /depoimento|avaliac|estrelas|feedback/ },
  { id: 'mapa', g: 'Confiança', rot: 'Mapa e endereço', kw: /mapa|endereco|localiz|como chegar/ },
  { id: 'idiomas', g: 'Confiança', rot: 'Em outros idiomas', kw: /ingles|espanhol|idioma|bilingue|traduz/ },
  { id: 'cookies', g: 'Confiança', rot: 'Aviso de cookies (LGPD)', kw: /lgpd|cookie|privacidade/ },
  { id: 'painel', g: 'Confiança', rot: 'Painel para eu mesmo editar', kw: /editar|eu mesm|atualizar sozinh|painel|mudar os textos|cms/ },
];
const SIS = [
  { id: 'os', g: 'Operação', rot: (r) => r.os, kw: /ordem de servico|\bos\b|chamado|ticket|pedido|atendimento|processo|demanda/ },
  { id: 'agenda', g: 'Operação', rot: 'Agenda', kw: /agenda|horario|compromisso|calendario/ },
  { id: 'clientes', g: 'Operação', rot: (r) => r.cli || 'Clientes', kw: /cliente|cadastro|paciente|aluno|membro|ficha/ },
  { id: 'estoque', g: 'Operação', rot: 'Estoque', kw: /estoque|produto|material|almoxarif|insumo|peca/ },
  { id: 'checklist', g: 'Operação', rot: 'Checklists', kw: /checklist|vistoria|inspec/ },
  { id: 'campo', g: 'Operação', rot: 'App de campo offline', kw: /campo|offline|sem internet|tecnico na rua|externo/ },
  { id: 'rota', g: 'Operação', rot: 'Mapa e rotas', kw: /rota|gps|roteiriz|mapa/ },
  { id: 'frota', g: 'Operação', rot: 'Frota', kw: /frota|veiculo|combustivel|quilometragem/ },
  { id: 'ponto', g: 'Operação', rot: 'Ponto e check-in', kw: /ponto|check-?in|presenca|catraca|frequencia/ },
  { id: 'financeiro', g: 'Dinheiro', rot: 'Financeiro', kw: /financeiro|caixa|contas a|faturamento|despesa|lucro/ },
  { id: 'cobranca', g: 'Dinheiro', rot: 'Cobrança e mensalidades', kw: /cobranc|boleto|mensalidade|inadimpl|recorrent/ },
  { id: 'notas', g: 'Dinheiro', rot: 'Nota fiscal', kw: /nota fiscal|nfs?-?e|\bnf\b/ },
  { id: 'contratos', g: 'Dinheiro', rot: 'Contratos', kw: /contrato|assinatura digital|assinar/ },
  { id: 'crm', g: 'Dinheiro', rot: 'Funil de vendas', kw: /crm|funil|lead|prospec|vendedor/ },
  { id: 'relatorios', g: 'Gestão', rot: 'Relatórios em PDF', kw: /relatorio|pdf|indicador|dashboard/ },
  { id: 'equipe', g: 'Gestão', rot: 'Equipe e permissões', kw: /permiss|nivel de acesso|funcionari|usuarios|equipe|colaborador/ },
  { id: 'auditoria', g: 'Gestão', rot: 'Histórico de quem fez o quê', kw: /auditoria|historico|log\b|rastre/ },
  { id: 'tv', g: 'Gestão', rot: 'Painel na TV', kw: /\btv\b|telao|televis|monitor da sala/ },
  { id: 'multiempresa', g: 'Gestão', rot: 'Várias unidades', kw: /filia|unidade|varias empresas|franquia|multi/ },
  { id: 'avisos', g: 'Conexões', rot: 'Avisos no WhatsApp', kw: /aviso|notifica|lembrete|alerta/ },
  { id: 'integra', g: 'Conexões', rot: 'Ligar com o que já uso', kw: /integra|\bapi\b|erp|hubsoft|planilha|google sheets|excel|omie|bling/ },
  { id: 'chatinterno', g: 'Conexões', rot: 'Chat da equipe', kw: /chat interno|conversa da equipe|mensagem entre/ },
  { id: 'app', g: 'Conexões', rot: 'App no celular e Windows', kw: /aplicativo|\bapp\b|android|iphone|instalar|windows/ },
];
const MARCA = [
  { id: 'manual', rot: 'Manual da marca' },
  { id: 'cartao', rot: 'Cartão de visita' },
  { id: 'timbre', rot: 'Papel timbrado' },
  { id: 'redes', rot: 'Posts e stories' },
  { id: 'fachada', rot: 'Fachada e uniforme' },
  { id: 'assinatura', rot: 'Assinatura de e-mail' },
  { id: 'apresentacao', rot: 'Apresentação' },
];
const PAGINAS = [
  { id: 'sobre', rot: 'Sobre' }, { id: 'cat', rot: (r) => r.cat }, { id: 'blog', rot: 'Blog' },
  { id: 'contato', rot: 'Contato' }, { id: 'trabalhe', rot: 'Trabalhe conosco' }, { id: 'privacidade', rot: 'Privacidade' },
];
const OBJETIVOS = ['Vender mais', 'Receber agendamentos', 'Passar confiança', 'Aparecer no Google', 'Organizar a equipe', 'Parar de usar planilha', 'Atender mais rápido', 'Ver os números do negócio'];
const PUBLICOS = ['Pessoas da cidade', 'Outras empresas', 'Jovens', 'Famílias', 'Pessoas mais velhas', 'Quem é de fora'];
const INTEGRACOES = ['WhatsApp', 'Pix e banco', 'Google Agenda', 'Planilha', 'E-mail', 'Instagram', 'Sistema que já uso', 'Nota fiscal'];
const TENHO = ['Domínio', 'Logo', 'Textos', 'Fotos', 'Hospedagem', 'Redes sociais', 'Um sistema antigo'];
const ONDE = ['Computador', 'Celular', 'Sem internet', 'TV da empresa'];
const rotulo = (f, r) => (typeof f.rot === 'function' ? f.rot(r) : f.rot);

const PALETAS = {
  floresta: { nome: 'Floresta', a: '#1e7b48', b: '#f2b23f', t: '#1e7b48', on: '#fff', claro: ['#f5f2ea', '#fffdf8', '#1d211c', '#e4ecdf'], escuro: ['#0e1712', '#16241b', '#eef3ec', '#1f3527'], kw: /verde|natureza|floresta/ },
  anil: { nome: 'Anil', a: '#2547c9', b: '#ffcd4a', t: '#2547c9', on: '#fff', claro: ['#f3f4f8', '#ffffff', '#141a2e', '#e1e6f6'], escuro: ['#0b1022', '#131a33', '#eef1fb', '#1d2850'], kw: /azul(?! claro)|marinho|anil/ },
  terracota: { nome: 'Terracota', a: '#c2532c', b: '#2f5e59', t: '#b04a26', on: '#fff', claro: ['#f7efe6', '#fffaf4', '#2a1c15', '#f0dccb'], escuro: ['#1c120d', '#2a1b13', '#f8ece2', '#41281b'], kw: /laranja|vermelh|terracota|tijolo|quente/ },
  ameixa: { nome: 'Ameixa', a: '#7a2d5a', b: '#e7b29b', t: '#7a2d5a', on: '#fff', claro: ['#f8f1f1', '#fffafa', '#2a1622', '#efdde3'], escuro: ['#1a0e15', '#261521', '#f7eaf0', '#3c2034'], kw: /roxo|vinho|rosa|lilas|ameixa|bordo|nude/ },
  grafite: { nome: 'Grafite e limão', a: '#c5f02e', b: '#2b2b2b', t: '#4c6a00', on: '#151515', claro: ['#f1f1ee', '#ffffff', '#151515', '#e2e3dc'], escuro: ['#121212', '#1c1c1c', '#f2f2ee', '#2a2a2a'], kw: /preto|cinza|grafite|limao|neon|amarelo/ },
  oceano: { nome: 'Oceano', a: '#0e7a8a', b: '#ff8a5c', t: '#0b6b79', on: '#fff', claro: ['#eff5f4', '#ffffff', '#10262a', '#d8ebea'], escuro: ['#0a181b', '#102428', '#e9f5f4', '#173a40'], kw: /azul claro|turquesa|agua|oceano|mar\b|ciano|piscina/ },
};
const ESTILOS = {
  sobrio: { nome: 'Sóbrio', fonte: 'IBM Plex Sans', sub: 'direto e confiável', kw: /sobri|serio|corporativ|profission|limpo|minimal|simples|discreto/ },
  elegante: { nome: 'Elegante', fonte: 'Serifada clássica', sub: 'calmo, com respiro', kw: /elegan|sofistic|luxo|fino|chique|premium|delicad/ },
  ousado: { nome: 'Ousado', fonte: 'Bricolage Grotesque', sub: 'forte, chama atenção', kw: /ousad|chamativ|forte|impact|moderno|jovem|radical|marcante/ },
  leve: { nome: 'Leve', fonte: 'Bricolage arredondada', sub: 'simpático e próximo', kw: /leve|simpatic|fofo|suave|acolhed|alegre|divertid|infantil/ },
  tecnico: { nome: 'Técnico', fonte: 'IBM Plex Mono', sub: 'preciso, de engenharia', kw: /tecnic|tech|tecnolog|futurist|digital/ },
  editorial: { nome: 'Editorial', fonte: 'Serifada forte', sub: 'cara de revista', kw: /editorial|revista|jornal|classico|tradicion/ },
};

/* ---------- cor própria: uma paleta inteira a partir de uma cor ---------- */
const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbHex = (r, g, b) => '#' + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
const mistura = (a, b, k) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(...x.map((v, i) => v + (y[i] - v) * k)); };
const luz = (h) => { const [r, g, b] = hexRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
function girar(hex, graus) {
  let [r, g, b] = hexRgb(hex).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  h = (h + graus / 360) % 1; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return s ? rgbHex(f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255) : hex;
}
function paletaDe(hex) {
  const claro = luz(hex) > 0.42;
  return { nome: 'Sua cor', a: hex, b: mistura(girar(hex, 150), '#f2b23f', 0.35), t: claro ? mistura(hex, '#000000', 0.55) : hex, on: claro ? '#151515' : '#ffffff',
    claro: [mistura(hex, '#ffffff', 0.94), '#ffffff', mistura(hex, '#111111', 0.86), mistura(hex, '#ffffff', 0.82)],
    escuro: [mistura(hex, '#0b0b0b', 0.88), mistura(hex, '#141414', 0.8), mistura(hex, '#ffffff', 0.92), mistura(hex, '#141414', 0.62)] };
}

/* ---------- estado ---------- */
const VAZIO = () => ({ modo: '', passo: 0, t: [], r: '', n: '', p: '', cor: '', e: '', m: 'claro', f: [], s: [], mk: ['cartao', 'timbre', 'redes'], pg: ['sobre', 'cat', 'contato'], obj: [], pub: [], usu: 12, onde: ['Computador', 'Celular'], integ: [], tenho: [], refs: ['', ''], refTxt: '', manut: false, quem: '', prazo: '', ideia: '', logo: '', aba: 'site', disp: innerWidth <= 900 ? 'cel' : 'pc', mexeu: { f: false, s: false } });
let S = VAZIO();
const CHAVE = 'estudio-rascunho-v2';
const guardar = () => { try { const { logo, ...resto } = S; localStorage.setItem(CHAVE, JSON.stringify({ ...resto, logo: logo.length < 350000 ? logo : '', quando: Date.now() })); } catch {} };
function carregar(d) {
  const v = VAZIO();
  if (!d || typeof d !== 'object') return v;
  const lista = (x, ok) => (Array.isArray(x) ? x.filter(ok) : null);
  if (['simples', 'normal', 'completa'].includes(d.modo)) v.modo = d.modo;
  v.passo = Number.isInteger(d.passo) ? d.passo : 0;
  v.t = lista(d.t, (x) => TIPOS.some((t) => t.id === x)) || [];
  if (RAMOS[d.r]) v.r = d.r;
  if (typeof d.n === 'string') v.n = d.n.slice(0, 40);
  if (PALETAS[d.p]) v.p = d.p;
  if (/^#[0-9a-f]{6}$/i.test(d.cor || '')) { v.cor = d.cor; v.p = 'sua'; }
  if (ESTILOS[d.e]) v.e = d.e;
  if (d.m === 'escuro') v.m = 'escuro';
  v.f = lista(d.f, (x) => SITE.some((f) => f.id === x)) ?? v.f;
  v.s = lista(d.s, (x) => SIS.some((f) => f.id === x)) ?? v.s;
  v.mk = lista(d.mk, (x) => MARCA.some((f) => f.id === x)) ?? v.mk;
  v.pg = lista(d.pg, (x) => PAGINAS.some((f) => f.id === x)) ?? v.pg;
  v.obj = lista(d.obj, (x) => OBJETIVOS.includes(x)) ?? [];
  v.pub = lista(d.pub, (x) => PUBLICOS.includes(x)) ?? [];
  v.integ = lista(d.integ, (x) => INTEGRACOES.includes(x)) ?? [];
  v.tenho = lista(d.tenho, (x) => TENHO.includes(x)) ?? [];
  v.onde = lista(d.onde, (x) => ONDE.includes(x)) ?? v.onde;
  if (Number.isFinite(d.usu)) v.usu = Math.max(1, Math.min(500, d.usu));
  if (Array.isArray(d.refs)) v.refs = [String(d.refs[0] || '').slice(0, 200), String(d.refs[1] || '').slice(0, 200)];
  for (const k of ['refTxt', 'quem', 'prazo', 'ideia']) if (typeof d[k] === 'string') v[k] = d[k].slice(0, 2000);
  if (typeof d.logo === 'string' && d.logo.startsWith('data:image/')) v.logo = d.logo;
  v.manut = !!d.manut;
  v.mexeu = { f: !!d.mexeu?.f || Array.isArray(d.f), s: !!d.mexeu?.s || Array.isArray(d.s) };
  v.aba = v.t.includes(d.aba) ? d.aba : v.t[0] || 'site';
  return v;
}

const R = () => RAMOS[S.r] || RAMOS.outro;
const nome = () => S.n.trim() || (S.r ? R().nome : 'Seu projeto');
const pal = () => (S.p === 'sua' && S.cor ? paletaDe(S.cor) : PALETAS[S.p || (S.r ? R().paleta : 'floresta')] || PALETAS.floresta);
const est = () => S.e || (S.r ? R().estilo : 'sobrio');
const iniciais = () => { const p = nome().replace(/[^\p{L}\p{N} &]/gu, '').split(/\s+/).filter((w) => w.length > 2 || /^\p{Lu}/u.test(w)); return ((p[0]?.[0] || 'S') + (p[1]?.[0] || '')).toUpperCase(); };
const slug = () => sem(nome()).replace(/[^a-z0-9]+/g, '') || 'seuprojeto';
const logoI = () => (S.logo ? `<i class="com-img"><img src="${S.logo}" alt=""></i>` : `<i>${esc(iniciais())}</i>`);

/* ---------- os caminhos: simples (3 perguntas), normal e completo ---------- */
const MODOS = {
  simples: { rot: 'Simples', sub: '3 perguntas, menos de um minuto', passos: ['tipo', 'negocio', 'fim'] },
  normal: { rot: 'Normal', sub: 'Você escolhe a cara e as funções', passos: ['tipo', 'ramo', 'nome', 'cara', 'site', 'sis', 'marca', 'fim'] },
  completa: { rot: 'Completo', sub: 'Tudo em detalhe, sai quase um briefing', passos: ['tipo', 'ramo', 'nome', 'objetivo', 'cara', 'paginas', 'site', 'sis', 'uso', 'marca', 'integra', 'tenho', 'refs', 'fim'] },
};
const PRECISA = { site: 'site', paginas: 'site', sis: 'sistema', uso: 'sistema', marca: 'marca' };
const fluxo = () => (MODOS[S.modo]?.passos || []).filter((p) => !PRECISA[p] || S.t.includes(PRECISA[p]) || (!S.t.length && p === 'site'));
const passoAtual = () => (S.modo ? fluxo()[Math.min(S.passo, fluxo().length - 1)] : 'modo');

/* ===================== a prévia ===================== */
const pill = (s) => `<span class="pv-pill">${esc(s)}</span>`;
const linhaSk = (w) => `<i class="sk" style="width:${w}"></i>`;
const DEP = { clinica: 'Fui atendida no mesmo dia e voltei outras vezes. Recomendo de olhos fechados.', restaurante: 'A picanha chega no ponto e o chope nunca esquenta. Virou o nosso lugar de sexta.', loja: 'Chegou antes do prazo e o tecido é ainda mais bonito pessoalmente.', provedor: 'Trocar de internet foi fácil e o técnico veio no mesmo dia.', advocacia: 'Me explicaram cada passo do processo sem eu precisar ligar.', oficina: 'Mandaram foto da peça antes de trocar. Primeira oficina em que eu confio.', pet: 'O Thor volta do banho cheiroso e feliz. Buscam e entregam em casa.', beleza: 'Marco pelo celular e sou atendido na hora. Sem fila nenhuma.', imob: 'Achei o apartamento em uma semana e a visita foi no mesmo dia.', escola: 'Os professores conhecem o meu filho pelo nome. Faz toda a diferença.', academia: 'Treino há dois anos e o app me lembra de tudo.', igreja: 'Fui recebido como família desde o primeiro domingo.', eventos: 'Nosso casamento foi exatamente como sonhamos.', outro: 'Atendimento atencioso do começo ao fim. Recomendo.' };

function blocoSite(id, r) {
  switch (id) {
    case 'agenda': {
      const dias = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
      return `<section class="pv-b pv-agenda" data-b="agenda"><div class="pv-bt"><small>Agendamento</small><h3>Escolha o melhor horário</h3></div><div class="pv-cal">${dias.map((d, i) => `<div class="${i === 2 ? 'on' : ''}" data-toque="dia"><small>${d}</small><b>${14 + i}</b></div>`).join('')}</div><div class="pv-horas">${['09:00', '09:30', '10:15', '11:00', '14:00', '15:30'].map((h, i) => `<span class="${i === 1 ? 'x' : i === 3 ? 'on' : ''}" data-toque="hora">${h}</span>`).join('')}</div></section>`;
    }
    case 'catalogo': return `<section class="pv-b pv-cat" data-b="catalogo"><div class="pv-bt"><small>${esc(r.cat)}</small><h3>O que tem por aqui</h3></div><div class="pv-cards">${r.itens.map(([n, v], i) => `<article data-toque="item"><div class="pv-foto f${i}"></div><b>${esc(n)}</b>${v ? `<span>${esc(v)}</span>` : ''}<em class="pv-add">+</em></article>`).join('')}</div></section>`;
    case 'planos': return `<section class="pv-b pv-planos" data-b="planos"><div class="pv-bt"><small>Planos</small><h3>Escolha o seu</h3></div><div class="pv-tabela">${r.itens.map(([n, v], i) => `<article class="${i === 1 ? 'dest' : ''}" data-toque="plano">${i === 1 ? '<em>mais escolhido</em>' : ''}<b>${esc(n)}</b><strong>${esc(v || 'sob consulta')}</strong><ul><li>Atendimento direto</li><li>Sem fidelidade</li>${i ? '<li>Prioridade na agenda</li>' : ''}</ul><span class="pv-btn s">Quero este</span></article>`).join('')}</div></section>`;
    case 'orcamento': return `<section class="pv-b pv-orc" data-b="orcamento"><div><small>Orçamento</small><h3>Conta o que precisa, a gente responde hoje</h3><p>Sem compromisso. Resposta por e-mail ou WhatsApp.</p></div><div class="pv-form"><i>Seu nome</i><i>O que você precisa?</i><i class="alto">Detalhes</i><span class="pv-btn">Pedir orçamento</span></div></section>`;
    case 'login': return `<section class="pv-b pv-login" data-b="login"><div><small>Área do cliente</small><h3>Tudo seu, num lugar só</h3><p>Pedidos, faturas e histórico com login.</p></div><div class="pv-form"><i>e-mail</i><i>senha</i><span class="pv-btn">Entrar</span></div></section>`;
    case 'pix': return `<section class="pv-b pv-pix" data-b="pix"><div><small>Pagamento</small><h3>Pague por Pix, na hora</h3><p>O QR já sai com o valor. Confirmação automática.</p></div><div class="pv-qr">${Array.from({ length: 49 }, (_, i) => `<i class="${(i * 7 + (i % 5) * 3) % 4 === 0 || [0, 1, 7, 8, 5, 6, 12, 13, 42, 43, 35, 36].includes(i) ? 'on' : ''}"></i>`).join('')}</div></section>`;
    case 'faq': return `<section class="pv-b pv-faq" data-b="faq"><div class="pv-bt"><small>Dúvidas</small><h3>Perguntas frequentes</h3></div>${['Como funciona o primeiro atendimento?', 'Quais formas de pagamento vocês aceitam?', 'Dá para remarcar?'].map((q, i) => `<details${i === 0 ? ' open' : ''}><summary>${q}</summary><p>Tudo explicado aqui, sem precisar ligar.</p></details>`).join('')}</section>`;
    case 'noticias': return `<section class="pv-b pv-news" data-b="noticias"><div class="pv-bt"><small>Notícias</small><h3>Novidades</h3></div><div class="pv-posts">${['Horário novo de fim de ano', 'O que mudou por aqui em 2026', 'Como foi o nosso sábado aberto'].map((t, i) => `<article><div class="pv-foto f${i + 1}"></div><small>${12 - i * 3} dez</small><b>${t}</b></article>`).join('')}</div></section>`;
    case 'galeria': return `<section class="pv-b pv-gal" data-b="galeria"><div class="pv-bt"><small>Galeria</small><h3>Por dentro</h3></div><div class="pv-mosaico">${[0, 1, 2, 3, 4].map((i) => `<div class="pv-foto f${i}"></div>`).join('')}</div></section>`;
    case 'video': return `<section class="pv-b pv-video" data-b="video"><div class="pv-tela-video"><div class="pv-foto f3"></div><span class="play" data-toque="play"></span><i class="barra"><b></b></i></div><div><small>Vídeo</small><h3>Conheça em 1 minuto</h3></div></section>`;
    case 'instagram': return `<section class="pv-b pv-insta" data-b="instagram"><div class="pv-bt"><small>@${esc(slug())}</small><h3>No Instagram</h3></div><div class="pv-grid-insta">${[0, 1, 2, 3, 4, 1].map((i) => `<div class="pv-foto f${i}"></div>`).join('')}</div></section>`;
    case 'equipeSite': return `<section class="pv-b pv-time" data-b="equipeSite"><div class="pv-bt"><small>Quem faz</small><h3>A equipe</h3></div><div class="pv-pessoas">${['Ana Souza', 'Bruno Lima', 'Carla Dias', 'Diego Reis'].map((n, i) => `<article><i class="c${i}">${n[0]}</i><b>${n}</b><span>${['Fundadora', 'Atendimento', 'Especialista', 'Especialista'][i]}</span></article>`).join('')}</div></section>`;
    case 'numeros': return `<section class="pv-b pv-numeros" data-b="numeros">${[['12', 'anos de casa'], ['4.800', 'clientes atendidos'], ['4,9', 'nota no Google'], ['98%', 'voltam']].map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</section>`;
    case 'depoimentos': return `<section class="pv-b pv-dep" data-b="depoimentos"><blockquote>“${esc(DEP[S.r] || DEP.outro)}”</blockquote><span><i></i>Cliente desde 2024 · ★★★★★</span></section>`;
    case 'mapa': return `<section class="pv-b pv-mapa" data-b="mapa"><div class="pv-ruas"><i class="pin"></i></div><div><small>Onde fica</small><h3>Av. Rondon Pacheco, 1200</h3><p>Seg a sex, 8h às 18h · Sáb, 8h às 12h</p></div></section>`;
    case 'newsletter': return `<section class="pv-b pv-news-mail" data-b="newsletter"><div><small>Novidades</small><h3>Receba as novidades por e-mail</h3></div><div class="pv-linha-mail"><i>seu@email.com</i><span class="pv-btn">Quero receber</span></div></section>`;
    default: return '';
  }
}
const ORDEM_SITE = ['numeros', 'agenda', 'catalogo', 'planos', 'orcamento', 'video', 'galeria', 'equipeSite', 'depoimentos', 'faq', 'noticias', 'instagram', 'login', 'pix', 'mapa', 'newsletter'];

function previaSite() {
  const r = R(), tem = (x) => S.f.includes(x), vazio = !S.r;
  const nav = PAGINAS.filter((p) => S.pg.includes(p.id)).map((p) => rotulo(p, r)).slice(0, 5);
  return `<div class="pv pv-site${tem('painel') ? ' editando' : ''}">
    ${tem('painel') ? `<div class="pv-edita" data-b="painel">${ic('painel')} Modo edição <span>Arraste os blocos · Publicar</span></div>` : ''}
    <header class="pv-nav"><span class="pv-logo">${logoI()}<b>${esc(nome())}</b></span><nav>${vazio ? linhaSk('180px') : nav.map((x) => `<span>${esc(x)}</span>`).join('')}</nav>${tem('idiomas') ? '<span class="pv-idiomas" data-b="idiomas"><b>PT</b> EN ES</span>' : ''}${tem('login') ? '<span class="pv-btn s">Entrar</span>' : ''}<span class="pv-menu"><i></i><i></i></span></header>
    <section class="pv-hero">
      <div class="pv-hero-txt">${vazio ? `${linhaSk('30%')}${linhaSk('90%')}${linhaSk('70%')}${linhaSk('60%')}` : `<small>${esc(r.rot)}</small><h1>${esc(r.titulo)}</h1><p>${esc(r.sub)}</p><span class="pv-btn" data-toque="cta">${esc(r.cta)}</span>`}</div>
      <div class="pv-arte" aria-hidden="true"><i class="a1"></i><i class="a2"></i><i class="a3"></i>${S.logo ? `<span class="pv-arte-logo"><img src="${S.logo}" alt=""></span>` : `<b>${esc(iniciais())}</b>`}</div>
    </section>
    ${ORDEM_SITE.filter((x) => tem(x)).map((x) => blocoSite(x, r)).join('')}
    <footer class="pv-rodape"><span class="pv-logo">${logoI()}<b>${esc(nome())}</b></span><span>Uberlândia, MG · ${esc(slug())}.com.br</span></footer>
    ${tem('cookies') ? `<div class="pv-cookies" data-b="cookies"><p>Usamos cookies para o site funcionar bem.</p><span class="pv-btn s">Entendi</span></div>` : ''}
    ${tem('chat') ? `<div class="pv-chat" data-b="chat"><b>${esc(nome())}</b><p>Oi! Posso ajudar?</p><span>Digite aqui…</span></div>` : ''}
    ${tem('whatsapp') ? `<span class="pv-zap" data-b="whatsapp">${ic('whatsapp')}</span>` : ''}
  </div>`;
}

function widget(id, r) {
  const h = (n, t, extra = '') => `<h4>${ic(n)}${esc(t)}${extra}</h4>`;
  switch (id) {
    case 'os': return `<section class="pv-w larga" data-b="os">${h('os', r.os, '<span class="pv-novo">+ Novo</span>')}<table>${r.linhas.map((l) => `<tr data-toque="linha"><td><b>${esc(l[0])}</b></td><td>${esc(l[1])}</td><td>${esc(l[2])}</td><td>${pill(l[3])}</td></tr>`).join('')}</table></section>`;
    case 'agenda': return `<section class="pv-w" data-b="agenda">${h('agenda', 'Agenda')}<div class="pv-semana">${['seg', 'ter', 'qua', 'qui', 'sex'].map((d, i) => `<div><small>${d}</small>${[0, 1, 2].map((k) => ((i + k) % 3 ? `<i style="height:${14 + ((i * 7 + k * 5) % 22)}px"></i>` : '')).join('')}</div>`).join('')}</div></section>`;
    case 'clientes': return `<section class="pv-w" data-b="clientes">${h('clientes', r.cli || 'Clientes')}<ul class="pv-lista">${['Ana Paula', 'Marcos Lima', 'Júlia Reis', 'Rafael Torres'].map((n, i) => `<li><i class="c${i}">${n[0]}</i><b>${n}</b><small>${['há 2 dias', 'hoje', 'há 1 semana', 'ontem'][i]}</small></li>`).join('')}</ul></section>`;
    case 'estoque': return `<section class="pv-w" data-b="estoque">${h('estoque', 'Estoque')}<ul class="pv-barras">${r.itens.map(([n], i) => `<li><span>${esc(n)}${i === 1 ? ' <em>repor</em>' : ''}</span><i style="--v:${[72, 18, 54][i]}%" class="${i === 1 ? 'baixo' : ''}"></i></li>`).join('')}</ul></section>`;
    case 'financeiro': return `<section class="pv-w" data-b="financeiro">${h('financeiro', 'Financeiro')}<svg class="pv-graf" viewBox="0 0 220 80" preserveAspectRatio="none"><path class="area" d="M0 62 L30 55 L60 58 L90 40 L120 45 L150 30 L180 24 L220 12 L220 80 L0 80Z"/><path class="linha" d="M0 62 L30 55 L60 58 L90 40 L120 45 L150 30 L180 24 L220 12"/></svg><div class="pv-leg"><span>entrou <b>R$ 52,4 mil</b></span><span>saiu <b>R$ 31,9 mil</b></span></div></section>`;
    case 'relatorios': return `<section class="pv-w" data-b="relatorios">${h('relatorios', 'Relatórios')}<div class="pv-docs">${['Novembro', 'Outubro', 'Setembro'].map((m) => `<div><i>PDF</i><span>${m}</span></div>`).join('')}</div></section>`;
    case 'equipe': return `<section class="pv-w" data-b="equipe">${h('equipe', 'Equipe e permissões')}<ul class="pv-perm">${[['Administrador', 3, 1], ['Equipe', 2, 1], ['Só leitura', 1, 0]].map(([n, k, on]) => `<li><b>${n}</b><span>${'<i></i>'.repeat(k)}</span><em class="${on ? 'on' : ''}" data-toque="chave"></em></li>`).join('')}</ul></section>`;
    case 'campo': return `<section class="pv-w" data-b="campo">${h('campo', 'App de campo')}<div class="pv-cel"><div><small>sem sinal</small><b>3 registros guardados</b><span>Sobem sozinhos quando a rede voltar</span><i></i></div></div></section>`;
    case 'rota': return `<section class="pv-w" data-b="rota">${h('rota', 'Mapa e rotas')}<div class="pv-ruas"><svg viewBox="0 0 200 90" preserveAspectRatio="none"><path d="M10 75 C60 75 50 20 100 30 S150 70 190 15" class="trajeto"/></svg><i class="pin p1"></i><i class="pin p2"></i><i class="pin p3"></i></div></section>`;
    case 'avisos': return `<section class="pv-w" data-b="avisos">${h('avisos', 'Avisos no WhatsApp')}<div class="pv-zapmsg"><p>Olá, Ana! Seu horário amanhã às 9h30 está confirmado.</p><p class="eu">Confirmo, obrigada!</p><small>enviado sozinho · 18:00</small></div></section>`;
    case 'integra': return `<section class="pv-w" data-b="integra">${h('integra', 'Integrações')}<div class="pv-liga"><span>${esc(S.integ.find((x) => x !== 'WhatsApp') || 'Sistema atual')}</span><i></i><span class="eu">${esc(nome())}</span><i></i><span>${esc(S.integ.includes('WhatsApp') ? 'WhatsApp' : 'Planilha')}</span></div></section>`;
    case 'checklist': return `<section class="pv-w" data-b="checklist">${h('checklist', 'Checklist do dia')}<ul class="pv-check">${['Conferir equipamentos', 'Foto do antes', 'Assinatura do cliente', 'Foto do depois'].map((t, i) => `<li class="${i < 2 ? 'on' : ''}" data-toque="check"><i></i>${t}</li>`).join('')}</ul></section>`;
    case 'frota': return `<section class="pv-w" data-b="frota">${h('frota', 'Frota')}<ul class="pv-lista">${[['Fiorino QTX1A22', 'em rota'], ['Strada PRN4C77', 'na base'], ['Saveiro RFD8E10', 'revisão']].map(([v, s], i) => `<li><i class="c${i}">${ic('frota')}</i><b>${v}</b><small>${s}</small></li>`).join('')}</ul></section>`;
    case 'ponto': return `<section class="pv-w" data-b="ponto">${h('ponto', 'Ponto e check-in')}<div class="pv-ponto"><b>08:02</b><span>entrada registrada · rosto confirmado</span><div>${['seg', 'ter', 'qua', 'qui', 'sex'].map((d, i) => `<i class="${i < 3 ? 'on' : ''}">${d}</i>`).join('')}</div></div></section>`;
    case 'cobranca': return `<section class="pv-w" data-b="cobranca">${h('cobranca', 'Cobrança')}<div class="pv-anel"><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="16"/><circle class="v" cx="21" cy="21" r="16" stroke-dasharray="88 100"/></svg><div><b>88%</b><span>em dia este mês</span><small>12 lembretes enviados hoje</small></div></div></section>`;
    case 'notas': return `<section class="pv-w" data-b="notas">${h('notas', 'Notas fiscais')}<ul class="pv-lista">${[['NFS-e 1204', 'emitida'], ['NFS-e 1203', 'emitida'], ['NFS-e 1202', 'cancelada']].map(([n, s], i) => `<li><i class="c${i + 1}">NF</i><b>${n}</b><small>${s}</small></li>`).join('')}</ul></section>`;
    case 'contratos': return `<section class="pv-w" data-b="contratos">${h('contratos', 'Contratos')}<div class="pv-contrato"><div><b>Contrato 2027-031</b><span>3 de 3 assinaturas</span></div><svg viewBox="0 0 120 30"><path d="M4 22c10-14 18-14 20-4s10 8 16-4 14-8 20 2 16 4 24-6 18-2 30 6"/></svg></div></section>`;
    case 'crm': return `<section class="pv-w larga" data-b="crm">${h('crm', 'Funil de vendas')}<div class="pv-funil">${[['Novo contato', 14], ['Conversando', 9], ['Proposta', 5], ['Fechado', 3]].map(([n, v]) => `<div><small>${n}</small><b>${v}</b>${Array.from({ length: Math.min(3, v) }, (_, k) => `<i class="c${k}"></i>`).join('')}</div>`).join('')}</div></section>`;
    case 'chatinterno': return `<section class="pv-w" data-b="chatinterno">${h('chatinterno', 'Chat da equipe')}<div class="pv-zapmsg interno"><p><b>Bruno</b> Cheguei no cliente da OS 4821.</p><p class="eu">Beleza, a peça já está no carro.</p></div></section>`;
    case 'tv': return `<section class="pv-w" data-b="tv">${h('tv', 'Painel na TV')}<div class="pv-tv"><div><b>${esc(r.kpis[0][1])}</b><span>${esc(r.kpis[0][0])}</span></div><div><b>${esc(r.kpis[2][1])}</b><span>${esc(r.kpis[2][0])}</span></div></div></section>`;
    case 'auditoria': return `<section class="pv-w" data-b="auditoria">${h('auditoria', 'Histórico')}<ul class="pv-log">${['Ana editou o cadastro de Júlia', 'Bruno fechou a OS 4816', 'Carla emitiu o relatório de novembro'].map((t, i) => `<li><small>${['09:41', '09:12', 'ontem'][i]}</small>${t}</li>`).join('')}</ul></section>`;
    case 'app': return `<section class="pv-w" data-b="app">${h('app', 'App instalado')}<div class="pv-instalar"><span class="pv-logo">${logoI()}</span><div><b>${esc(nome())}</b><small>Android, iPhone e Windows</small></div><span class="pv-btn s">Instalar</span></div></section>`;
    default: return '';
  }
}

function previaSistema() {
  const r = R();
  const mods = SIS.filter((f) => S.s.includes(f.id));
  const soltos = mods.filter((x) => !['os', 'crm', 'multiempresa'].includes(x.id));
  const multi = S.s.includes('multiempresa');
  return `<div class="pv pv-sis">
    <aside class="pv-lado"><span class="pv-logo">${logoI()}<b>${esc(nome())}</b></span><ul><li class="on">${ic('sistema')}Visão geral</li>${mods.map((f) => `<li data-b="${f.id}" data-toque="menu">${ic(f.id)}${esc(rotulo(f, r))}</li>`).join('')}</ul><div class="pv-eu"><i>A</i><span><b>Ana</b><small>administradora</small></span></div></aside>
    <main class="pv-main">
      <header><div><small>${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</small><h2>Bom dia, Ana</h2></div>${multi ? `<span class="pv-unidade" data-b="multiempresa">${ic('multiempresa')} Unidade Centro ▾</span>` : ''}<span class="pv-busca">Buscar em tudo…</span></header>
      <div class="pv-kpis">${r.kpis.map(([k, v], i) => `<div class="${i === 0 ? 'on' : ''}"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>
      <div class="pv-grade">${mods.length ? mods.filter((f) => f.id !== 'multiempresa').map((f) => { const w = widget(f.id, r); return soltos.length % 2 && soltos.length && f.id === soltos.at(-1).id ? w.replace('class="pv-w"', 'class="pv-w larga"') : w; }).join('') : `<div class="pv-vazio">Escolha o que o sistema precisa fazer, e cada parte aparece aqui.</div>`}</div>
    </main>
    <nav class="pv-tabbar">${[{ id: 'sistema' }, ...mods].slice(0, 5).map((f, i) => `<span class="${i === 0 ? 'on' : ''}">${ic(f.id)}</span>`).join('')}</nav>
  </div>`;
}

function previaMarca() {
  const p = pal(), e = ESTILOS[est()];
  const [f, , txt] = p[S.m];
  const tem = (x) => S.mk.includes(x);
  const pecas = [
    `<div class="pm-logo" data-b="logo"><span class="pv-logo grande">${logoI()}<b>${esc(nome())}</b></span><small>${esc(R().rot)}</small></div>`,
    `<div class="pm-cores" data-b="cores">${[[p.a, 'principal'], [p.b, 'apoio'], [txt, 'texto'], [f, 'fundo']].map(([c, n]) => `<div style="background:${c}"><span>${n}</span><b>${c.toUpperCase()}</b></div>`).join('')}</div>`,
    tem('manual') ? `<div class="pm-tipo" data-b="manual"><b>Aa</b><div><small>Manual · títulos</small><span>${e.fonte}</span><p>Uma marca que dá para reconhecer de longe.</p></div></div>` : '',
    tem('cartao') ? `<div class="pm-cartao" data-b="cartao"><div class="frente"><span class="pv-logo">${logoI()}</span></div><div class="verso"><b>${esc(nome())}</b><small>contato@${esc(slug())}.com.br</small><small>Uberlândia, MG</small></div></div>` : '',
    tem('timbre') ? `<div class="pm-timbre" data-b="timbre"><span class="pv-logo">${logoI()}<b>${esc(nome())}</b></span>${linhaSk('80%')}${linhaSk('92%')}${linhaSk('64%')}<span class="assin"></span></div>` : '',
    tem('redes') ? `<div class="pm-redes" data-b="redes"><div class="post"><span class="pv-logo">${logoI()}</span><b>${esc(R().titulo)}</b></div><div class="story"><small>@${esc(slug())}</small><b>Novidade</b><span class="pv-btn s">Saiba mais</span></div></div>` : '',
    tem('fachada') ? `<div class="pm-fachada" data-b="fachada"><div class="placa"><span class="pv-logo">${logoI()}<b>${esc(nome())}</b></span></div><div class="porta"></div><svg class="camisa" viewBox="0 0 60 60"><path d="M18 8l12 4 12-4 12 10-7 8-5-4v30H18V22l-5 4-7-8z"/></svg></div>` : '',
    tem('assinatura') ? `<div class="pm-assin" data-b="assinatura"><span class="pv-logo">${logoI()}</span><div><b>Ana Souza</b><small>${esc(nome())} · contato@${esc(slug())}.com.br</small></div></div>` : '',
    tem('apresentacao') ? `<div class="pm-slide" data-b="apresentacao"><small>${esc(nome())} · 2027</small><b>Apresentação comercial</b><i></i></div>` : '',
  ].filter(Boolean);
  // monta sem buraco: peças de meia largura juntas (ímpar: a última ocupa a linha), timbre e redes lado a lado
  const meia = pecas.filter((x) => /pm-(tipo|cartao|assin|slide)"/.test(x));
  const par = pecas.filter((x) => /pm-(timbre|redes)"/.test(x));
  const resto = pecas.filter((x) => !meia.includes(x) && !par.includes(x));
  const larga = (x) => x.replace(/class="(pm-[a-z]+)"/, 'class="$1 larga"');
  if (meia.length % 2) meia[meia.length - 1] = larga(meia[meia.length - 1]);
  if (par.length === 1) par[0] = larga(par[0]);
  return `<div class="pv pv-marca">${[...resto.slice(0, 2), ...meia, ...par, ...resto.slice(2)].join('')}</div>`;
}

/* ===================== o painel: uma pergunta por vez ===================== */
const PERGUNTA = {
  modo: () => 'Como você prefere pedir? Escolhe um jeito, ou me conta do seu jeito aqui embaixo que eu monto tudo.',
  tipo: () => 'Pra começar: o que você quer construir? Pode marcar mais de um.',
  negocio: () => 'De que é o negócio e como ele se chama? Com isso eu já monto a tela inteira.',
  ramo: () => 'De que é o negócio? Assim eu preencho a tela com coisas do seu ramo.',
  nome: () => `Como ele se chama? Escreve aí que eu coloco na tela${S.modo === 'completa' ? ', e se já tiver logo, pode enviar' : ''}.`,
  objetivo: () => 'O que esse projeto precisa resolver, e pra quem ele é?',
  cara: () => 'Agora a cara: cores, estilo e fundo. Vai clicando e olha a tela mudar.',
  paginas: () => 'Quais páginas o site vai ter? O menu lá em cima muda junto.',
  site: () => `O que o site precisa ter? Já deixei marcado o que costuma ter em ${S.r ? R().rot.toLowerCase() : 'um site assim'}.`,
  sis: () => 'E o sistema, o que ele precisa fazer? Cada coisa vira uma parte do painel.',
  uso: () => 'Quantas pessoas vão usar o sistema, e onde?',
  marca: () => 'Quais peças da marca você quer? Logo e cores já estão incluídos.',
  integra: () => 'Precisa conversar com alguma coisa que você já usa?',
  tenho: () => 'O que você já tem pronto? Assim o Davi sabe por onde começar.',
  refs: () => 'Tem algum site ou sistema que você gosta? Cola o link, mesmo que seja de outro ramo.',
  fim: () => (S.modo === 'simples' ? 'Última: como você se chama e pra quando é? Aí é só enviar.' : `Pronto! ${nome()} está montado. Confere a ficha e manda pro Davi.`),
};

const marcado = (lista, v) => (lista.includes(v) ? ' checked' : '');
const chips = (name, opts, sel, multi = true) => `<div class="e-chips">${opts.map((o) => { const v = typeof o === 'string' ? o : o.v; const t = typeof o === 'string' ? o : o.rot; return `<label><input type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${esc(v)}"${multi ? marcado(sel, v) : sel === v ? ' checked' : ''}><span>${o.ic ? ic(o.ic) : ''}${esc(t)}</span></label>`; }).join('')}</div>`;
const grupos = (name, lista, sel) => { const r = R(); const gs = [...new Set(lista.map((f) => f.g))]; return gs.map((g) => `<p class="ep-sub">${g}</p><div class="e-mods">${lista.filter((f) => f.g === g).map((f) => `<label><input type="checkbox" name="${name}" value="${f.id}"${marcado(sel, f.id)}><span>${ic(f.id)}<b>${esc(rotulo(f, r))}</b></span></label>`).join('')}</div>`).join(''); };
const campoNome = () => `<div class="e-nome"><input type="text" name="n" maxlength="40" autocomplete="organization" value="${esc(S.n)}" placeholder="${esc(S.r ? R().nome : 'Clínica Aurora')}" aria-label="Nome do negócio"><span class="e-mono" aria-hidden="true">${S.logo ? `<img src="${S.logo}" alt="">` : esc(iniciais())}</span></div>`;
const campoLogo = () => `<label class="e-logo"><input type="file" name="logo" accept="image/png,image/jpeg,image/svg+xml,image/webp"><span>${ic('upload')}${S.logo ? 'Trocar o logo' : 'Já tenho logo: enviar'}</span></label>${S.logo ? '<button type="button" class="e-tira-logo" data-acao="tira-logo">tirar</button>' : ''}<small class="e-nota">O logo fica só no seu navegador; nada é enviado.</small>`;

function corpoPasso(p) {
  const r = R();
  switch (p) {
    case 'modo': return `<div class="e-modos">${Object.entries(MODOS).map(([id, m], i) => `<label class="e-modo-c"><input type="radio" name="modo" value="${id}"${S.modo === id ? ' checked' : ''}><span><em>${['1 min', '3 min', '6 min'][i]}</em><b>${m.rot}</b><small>${m.sub}</small><i class="e-barras">${'<s></s>'.repeat(i + 1)}</i></span></label>`).join('')}</div>
      <div class="e-ou"><span>ou</span></div>
      <div class="e-exemplos-falar">${['Tenho uma pizzaria e quero cardápio com pedido no WhatsApp', 'Preciso de um sistema de ordens de serviço com app offline', 'Quero site e logo para o meu salão, bem elegante'].map((t) => `<button type="button" data-falar="${esc(t)}">“${esc(t)}”</button>`).join('')}</div>
      <button type="button" class="e-sortear" data-acao="sortear">${ic('tour')} Me mostra um exemplo pronto</button>`;
    case 'tipo': return `<div class="e-tipos">${TIPOS.map((t) => `<label class="e-tipo"><input type="checkbox" name="t" value="${t.id}"${marcado(S.t, t.id)}><span>${ic(t.id)}<b>${t.rot}</b><small>${t.sub}</small></span></label>`).join('')}</div>`;
    case 'negocio': return `${chips('r', Object.entries(RAMOS).map(([v, x]) => ({ v, rot: x.rot })), S.r, false)}<p class="ep-sub">Nome</p>${campoNome()}`;
    case 'ramo': return chips('r', Object.entries(RAMOS).map(([v, x]) => ({ v, rot: x.rot })), S.r, false);
    case 'nome': return `${campoNome()}${campoLogo()}`;
    case 'objetivo': return `<p class="ep-sub">Precisa resolver</p>${chips('obj', OBJETIVOS, S.obj)}<p class="ep-sub">Pra quem é</p>${chips('pub', PUBLICOS, S.pub)}`;
    case 'cara': return `<p class="ep-sub">Cores</p><div class="e-paletas">${Object.entries(PALETAS).map(([id, x]) => `<label title="${x.nome}"><input type="radio" name="p" value="${id}"${(S.p || (S.r ? r.paleta : '')) === id ? ' checked' : ''}><span style="--a:${x.a};--b:${x.b};--f:${x.claro[0]}"><i></i><em>${x.nome}</em></span></label>`).join('')}<label class="e-sua"><input type="radio" name="p" value="sua"${S.p === 'sua' ? ' checked' : ''}><span style="--a:${S.cor || '#e0457b'}"><i></i><em>Sua cor</em><input type="color" name="cor" value="${S.cor || '#e0457b'}" aria-label="Escolher a sua cor"></span></label></div>
      <p class="ep-sub">Estilo</p><div class="e-estilos">${Object.entries(ESTILOS).map(([id, x]) => `<label><input type="radio" name="e" value="${id}"${est() === id ? ' checked' : ''}><span class="fe-${id}"><b>Aa</b><em>${x.nome}</em><small>${x.sub}</small></span></label>`).join('')}</div>
      <div class="e-modo" role="group" aria-label="Fundo"><button type="button" data-modo="claro" aria-pressed="${S.m === 'claro'}">Fundo claro</button><button type="button" data-modo="escuro" aria-pressed="${S.m === 'escuro'}">Fundo escuro</button></div>
      ${S.modo === 'completa' ? '' : `<div class="e-logo-linha">${campoLogo()}</div>`}`;
    case 'paginas': return `${chips('pg', PAGINAS.map((x) => ({ v: x.id, rot: rotulo(x, r) })), S.pg)}<p class="e-nota">A página inicial sempre existe.</p>`;
    case 'site': return grupos('f', SITE, S.f);
    case 'sis': return grupos('s', SIS, S.s);
    case 'uso': return `<div class="e-usu"><input type="range" name="usu" min="1" max="200" value="${Math.min(200, S.usu)}" aria-label="Quantas pessoas"><b><output>${S.usu >= 200 ? '200 ou mais' : S.usu}</output> ${S.usu === 1 ? 'pessoa' : 'pessoas'}</b></div><p class="ep-sub">Onde vão usar</p>${chips('onde', ONDE, S.onde)}`;
    case 'marca': return `<div class="e-mods">${MARCA.map((f) => `<label><input type="checkbox" name="mk" value="${f.id}"${marcado(S.mk, f.id)}><span>${ic(f.id)}<b>${f.rot}</b></span></label>`).join('')}</div>`;
    case 'integra': return chips('integ', INTEGRACOES, S.integ);
    case 'tenho': return chips('tenho', TENHO, S.tenho);
    case 'refs': return `<div class="campo"><input type="url" name="ref0" inputmode="url" placeholder="https://um-site-que-eu-gosto.com" value="${esc(S.refs[0])}" aria-label="Primeira referência"></div><div class="campo"><input type="url" name="ref1" inputmode="url" placeholder="https://outro-exemplo.com" value="${esc(S.refs[1])}" aria-label="Segunda referência"></div><div class="campo"><textarea name="refTxt" maxlength="600" placeholder="O que você gosta neles? Ex.: as cores, o jeito de agendar." aria-label="O que você gosta neles">${esc(S.refTxt)}</textarea></div>`;
    case 'fim': return fichaHtml();
    default: return '';
  }
}

function tamanho() {
  const pts = S.t.length * 2 + S.f.length * 0.5 + S.s.length * 1 + (S.t.includes('marca') ? S.mk.length * 0.3 : 0) + S.integ.length * 0.6 + (S.usu > 50 ? 1.5 : 0) + (S.manut ? 0.4 : 0);
  if (pts <= 4.5) return [1, 'enxuto', 'dá para sair rápido'];
  if (pts <= 10) return [2, 'médio', 'algumas semanas, com prévia no ar'];
  return [3, 'completo', 'feito por etapas, entregando aos poucos'];
}
function linhasFicha() {
  const r = R();
  const L = [['Projeto', S.t.map(rotTipo).join(' + ') || 'a definir'], ['Negócio', S.r ? `${nome()} · ${r.rot}` : nome()], ['Visual', `${pal().nome}, ${ESTILOS[est()].nome.toLowerCase()}, fundo ${S.m}${S.logo ? ', com logo próprio' : ''}`]];
  if (S.obj.length) L.push(['Objetivo', S.obj.join(', ')]);
  if (S.pub.length) L.push(['Público', S.pub.join(', ')]);
  if (S.t.includes('site')) {
    if (S.modo === 'completa') L.push(['Páginas', ['Início', ...PAGINAS.filter((p) => S.pg.includes(p.id)).map((p) => rotulo(p, r))].join(', ')]);
    L.push(['No site', S.f.length ? SITE.filter((f) => S.f.includes(f.id)).map((f) => rotulo(f, r)).join(', ') : 'só a página principal']);
  }
  if (S.t.includes('sistema')) {
    L.push(['No sistema', ['Visão geral', ...SIS.filter((f) => S.s.includes(f.id)).map((f) => rotulo(f, r))].join(', ')]);
    if (S.modo === 'completa') L.push(['Quem usa', `${S.usu >= 200 ? '200 ou mais' : S.usu} ${S.usu === 1 ? 'pessoa' : 'pessoas'}, ${S.onde.join(', ').toLowerCase() || 'a definir'}`]);
  }
  if (S.t.includes('marca')) L.push(['Na marca', ['Logo e cores', ...MARCA.filter((f) => S.mk.includes(f.id)).map((f) => f.rot)].join(', ')]);
  if (S.integ.length) L.push(['Conversa com', S.integ.join(', ')]);
  if (S.tenho.length) L.push(['Já tem', S.tenho.join(', ')]);
  const refs = S.refs.filter(Boolean);
  if (refs.length || S.refTxt) L.push(['Referências', [...refs, S.refTxt].filter(Boolean).join(' · ')]);
  return L;
}
function fichaHtml() {
  const [nivel, tam, nota] = tamanho();
  const ex = (S.r && EXEMPLOS[S.r]) || [];
  return `<div class="e-ficha"><dl>${linhasFicha().map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
    <div class="e-tam" data-n="${nivel}"><span><i></i><i></i><i></i></span><b>Projeto ${tam}</b><small>${nota}</small></div>
    ${ex.length ? `<p class="e-ex">Parecido com o que o Davi já fez: ${ex.map(([id, t]) => `<a href="../trabalhos/${id}/">${esc(t)}</a>`).join(', ')}</p>` : ''}
    <label class="e-manut"><input type="checkbox" name="manut"${S.manut ? ' checked' : ''}><span>${ic('manut')}<b>Quero manutenção mensal</b><small>Atualizações, backup, domínio e ajustes pequenos, por Pix todo mês.</small></span></label>
    <div class="e-contato">
      <div class="campo"><label for="e-quem">Seu nome</label><input id="e-quem" name="quem" type="text" autocomplete="name" maxlength="80" value="${esc(S.quem)}"></div>
      <div class="campo"><label for="e-prazo">Para quando?</label><select id="e-prazo" name="prazo">${['', 'O quanto antes', 'Em até 1 mês', 'Em 2 ou 3 meses', 'Sem pressa'].map((o) => `<option value="${o}"${S.prazo === o ? ' selected' : ''}>${o || 'Escolher'}</option>`).join('')}</select></div>
      <div class="campo e-ideia"><label for="e-ideia">Quer contar mais? <span class="opc">(opcional)</span></label><textarea id="e-ideia" name="ideia" maxlength="2000" placeholder="Ex.: hoje eu anoto tudo num caderno e perco horário.">${esc(S.ideia)}</textarea></div>
    </div>
    <ol class="e-caminho">${PASSOS_DEPOIS.map((p, i) => `<li><b>${esc(p.titulo)}</b><span>${esc(p.texto)}</span></li>`).join('')}</ol>
    <div class="e-envio">
      <button class="botao verde" type="button" data-acao="enviar">Enviar por e-mail ${ic('seguir')}</button>
      <button class="botao leve" type="button" data-acao="pdf">${ic('pdf')} Baixar briefing</button>
      <button class="botao leve" type="button" data-acao="link">${ic('link')} Copiar link</button>
    </div>
    <p class="e-aviso">Nada fica salvo em servidor: o pedido abre pronto no seu e-mail para você conferir. Valor e prazo vêm depois, numa proposta por escrito.</p>`;
}

/* ===================== desenho da prévia ===================== */
const $ = (s, el = raiz) => el.querySelector(s);
const $$ = (s, el = raiz) => [...el.querySelectorAll(s)];
const palco = $('.est-palco'), tela = $('.est-tela'), molde = $('.est-molde'), abas = $('.est-abas');
const titulo = document.getElementById('est-titulo');
const cartao = $('.est-cartao'), falaEl = $('.est-fala'), voceEl = $('.est-voce'), chipsEl = $('.est-respostas');
const campo = $('.est-campo input');

function vars() {
  const p = pal(), [f, sup, txt, suave] = p[S.m];
  const v = { '--pa': p.a, '--pb': p.b, '--pt': p.t, '--pk': S.m === 'escuro' ? p.a : p.t, '--pon': p.on, '--pf': f, '--ps': sup, '--px': txt, '--pz': suave };
  for (const [k, x] of Object.entries(v)) raiz.style.setProperty(k, x);
  raiz.dataset.estilo = est();
  raiz.dataset.modo = S.m;
}

let anterior = new Set();
function desenhar(foco) {
  vars();
  const tipos = S.t.length ? S.t : ['site'];
  if (!tipos.includes(S.aba)) S.aba = tipos[0];
  abas.innerHTML = tipos.length > 1 ? tipos.map((t) => `<button type="button" data-aba="${t}" class="${t === S.aba ? 'on' : ''}">${rotTipo(t)}</button>`).join('') : `<span>${rotTipo(tipos[0])}</span>`;
  $$('[data-disp]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.disp === S.disp)));
  palco.dataset.disp = S.disp;
  palco.dataset.aba = S.aba;
  $('.est-url').textContent = S.aba === 'sistema' ? `app.${slug()}.com.br` : S.aba === 'marca' ? `marca · ${nome()}` : `${slug()}.com.br`;
  const topo = tela.scrollTop;
  tela.innerHTML = S.aba === 'sistema' ? previaSistema() : S.aba === 'marca' ? previaMarca() : previaSite();
  tela.scrollTop = topo;
  const agora = new Set($$('[data-b]', tela).map((el) => S.aba + ':' + el.dataset.b));
  if (!calma) $$('[data-b]', tela).forEach((el) => { if (!anterior.has(S.aba + ':' + el.dataset.b)) el.classList.add('entra'); });
  anterior = new Set([...anterior].filter((k) => !k.startsWith(S.aba + ':')).concat([...agora]));
  if (foco) {
    const alvo = tela.querySelector(`.pv-b[data-b="${foco}"], .pv-w[data-b="${foco}"], .pv-marca [data-b="${foco}"]`);
    if (alvo) requestAnimationFrame(() => tela.scrollTo({ top: Math.max(0, alvo.offsetTop - 40), behavior: calma ? 'auto' : 'smooth' }));
    else if (foco === 'topo') tela.scrollTo({ top: 0, behavior: calma ? 'auto' : 'smooth' });
  }
  escala();
  textos();
  guardar();
}

function escala() {
  const w = molde.clientWidth, h = molde.clientHeight;
  if (!w || !h) return;
  const cel = S.disp === 'cel';
  const base = cel ? 390 : 1060, alt = 800;
  const folga = innerWidth <= 900 ? 24 : 44;
  const k = cel ? Math.min((h - folga) / alt, (w - 30) / base, 1) : Math.min(w / base, 1);
  const th = cel ? alt : h / k;
  tela.style.width = base + 'px';
  tela.style.height = th + 'px';
  tela.style.setProperty('--th', th + 'px');
  tela.style.transform = `scale(${k})`;
  tela.style.left = cel ? Math.max(0, (w - base * k) / 2) + 'px' : '0px';
}
new ResizeObserver(escala).observe(molde);

function textos() {
  const temNome = S.n.trim() || S.r;
  const novo = temNome ? `Vamos colocar <em>${esc(nome())}</em> no ar?` : 'Vamos tirar a sua ideia do papel?';
  if (titulo.dataset.v !== novo) {
    titulo.dataset.v = novo;
    if (calma) titulo.innerHTML = novo;
    else { titulo.classList.add('troca'); setTimeout(() => { titulo.innerHTML = novo; titulo.classList.remove('troca'); }, 170); }
  }
  // progresso
  const f = fluxo(), atual = passoAtual();
  const segs = $('.est-segs');
  segs.innerHTML = S.modo ? f.map((p, i) => `<button type="button" data-ir="${i}" class="${i < S.passo ? 'feito' : ''}${p === atual ? ' agora' : ''}" title="${TITULO[p]}" aria-label="Ir para ${TITULO[p]}"></button>`).join('') : '';
  $('.est-contagem').textContent = S.modo ? `${MODOS[S.modo].rot} · ${Math.min(S.passo + 1, f.length)} de ${f.length} · ${TITULO[atual]}` : 'Estúdio do Davi';
  $('[data-acao="voltar"]').disabled = !S.modo;
  $('.est-reset').hidden = !(S.modo || S.t.length || S.r || S.n);
  const ult = S.modo && S.passo >= f.length - 1;
  const seg = $('[data-acao="seguir"]');
  seg.hidden = !S.modo || ult;
  seg.innerHTML = `${S.passo === f.length - 2 ? 'Ver o pedido' : 'Próximo'} ${ic('seguir')}`;
  const mono = $('.e-mono');
  if (mono) mono.innerHTML = S.logo ? `<img src="${S.logo}" alt="">` : esc(iniciais());
  if (atual === 'fim') atualizarFicha();
}
const TITULO = { modo: 'Começo', tipo: 'O que é', negocio: 'Negócio', ramo: 'Ramo', nome: 'Nome', objetivo: 'Objetivo', cara: 'Cara', paginas: 'Páginas', site: 'Site', sis: 'Sistema', uso: 'Quem usa', marca: 'Marca', integra: 'Integrações', tenho: 'Já tenho', refs: 'Referências', fim: 'Pedido' };

function atualizarFicha() {
  const fi = $('.e-ficha');
  if (!fi) return;
  fi.innerHTML = `<dl>${linhasFicha().map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
  const [nivel, tam, nota] = tamanho();
  const t = $('.e-tam');
  if (t) { t.dataset.n = nivel; t.querySelector('b').textContent = `Projeto ${tam}`; t.querySelector('small').textContent = nota; }
}

/* ---------- o cartão da pergunta ---------- */
let direcao = 1;
function mostrarPasso(falarPergunta = true) {
  const p = passoAtual();
  cartao.innerHTML = corpoPasso(p);
  cartao.dataset.passo = p;
  if (!calma) { cartao.classList.remove('vem-dir', 'vem-esq'); void cartao.offsetWidth; cartao.classList.add(direcao > 0 ? 'vem-dir' : 'vem-esq'); }
  cartao.scrollTop = 0;
  $('.est-passo').scrollTop = 0;
  if (falarPergunta) falar(PERGUNTA[p]());
  textos();
  // o que a pergunta mexe aparece na tela
  const aba = { site: 'site', paginas: 'site', sis: 'sistema', uso: 'sistema', marca: 'marca' }[p];
  if (aba && S.t.includes(aba) && S.aba !== aba) { S.aba = aba; desenhar('topo'); }
}
function irPara(i, dir) {
  const f = fluxo();
  const novo = Math.max(0, Math.min(f.length - 1, i));
  direcao = dir ?? (novo >= S.passo ? 1 : -1);
  S.passo = novo;
  mostrarPasso();
  guardar();
}
function seguir() {
  const p = passoAtual();
  if (p === 'tipo' && !S.t.length) { falar('Marca pelo menos uma coisa: site, sistema ou marca. Se não souber, escreve aqui embaixo o que você precisa.'); return; }
  irPara(S.passo + 1, 1);
}
function voltar() {
  if (!S.modo) return;
  if (S.passo === 0) { S.modo = ''; direcao = -1; mostrarPasso(); guardar(); return; }
  irPara(S.passo - 1, -1);
}

/* ---------- o Skyhazy fala ---------- */
const conversa = [];
let digitando = 0;
function falar(texto, respostas = []) {
  conversa.push({ r: 's', t: texto });
  const meu = ++digitando;
  chipsEl.innerHTML = '';
  raiz.classList.add('sky-fala');
  if (calma) { falaEl.textContent = texto; mostrarRespostas(respostas); return; }
  falaEl.textContent = '';
  let i = 0;
  const passo = () => {
    if (meu !== digitando) return;
    i = Math.min(texto.length, i + 2 + Math.floor(texto.length / 160));
    falaEl.textContent = texto.slice(0, i);
    if (i < texto.length) requestAnimationFrame(passo);
    else { raiz.classList.remove('sky-fala'); mostrarRespostas(respostas); }
  };
  requestAnimationFrame(passo);
}
function mostrarRespostas(lista) {
  chipsEl.innerHTML = lista.map((t, i) => `<button type="button" data-resposta="${i}">${esc(t)}</button>`).join('');
  chipsEl.dataset.opcoes = JSON.stringify(lista);
}
function voce(texto) { conversa.push({ r: 'u', t: texto }); voceEl.textContent = texto; voceEl.hidden = false; }

/* ===================== o cérebro do Skyhazy (no navegador) ===================== */
const NEGA = /(sem|tira|tirar|tire|remove|remova|remover|nao quero|nao precisa( de)?|dispenso|menos)\s+(o |a |os |as |de |do |da )?[\w\s]{0,12}$/;
function achar(lista, t, alvo) {
  const add = [], tira = [];
  for (const f of lista) {
    const m = f.kw && t.match(f.kw);
    if (!m) continue;
    const antes = t.slice(Math.max(0, m.index - 24), m.index);
    (NEGA.test(antes) ? tira : add).push(f.id);
  }
  return { add: add.filter((x) => !alvo.includes(x)), tira: tira.filter((x) => alvo.includes(x)) };
}
const lista = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a.at(-1) : a[0] || '');

function entender(original) {
  const t = sem(original);
  const feito = [];
  const r0 = S.r;
  // comandos
  if (/^(volta|voltar|anterior)\b/.test(t)) return { acao: 'voltar' };
  if (/recome|comecar de novo|zerar|do zero|apagar tudo/.test(t)) return { acao: 'recomecar' };
  if (/^(proxim|segue|seguir|avanc|continua|ok|beleza|pode ir|vamos)/.test(t) && t.length < 22) return { acao: 'seguir' };
  if (/(pode )?(enviar|mandar|finalizar)|(^| )(pronto|terminei|acabei|so isso|e isso)( |$)/.test(t) && t.length < 40) return { acao: 'fim' };
  if (/exemplo pronto|me mostra um exemplo|surpreend|sorteia/.test(t)) return { acao: 'sortear' };
  if (!S.modo || passoAtual() === 'modo') {
    if (/^(modo )?simples$|rapidinho|so o basico/.test(t)) return { acao: 'modo', modo: 'simples' };
    if (/^(modo )?normal$/.test(t)) return { acao: 'modo', modo: 'normal' };
    if (/^(modo )?complet[oa]$|detalhad|briefing|com calma/.test(t)) return { acao: 'modo', modo: 'completa' };
  }
  // tipos
  const tipos = [];
  if (/\bsite|pagina|landing|loja virtual|e-?commerce|\bblog\b|cardapio online|aparecer no google/.test(t)) tipos.push('site');
  if (/sistema|controle de|controlar|gestao|gerenci|software|plataforma|\berp\b|\bcrm\b|aplicativo|\bapp\b|organizar|planilha|ordem de servico|estoque/.test(t)) tipos.push('sistema');
  if (/\blogo|marca|identidade visual|logotipo|cartao de visita|papel timbrado/.test(t) && !/marcar/.test(t)) tipos.push('marca');
  const novosT = tipos.filter((x) => !S.t.includes(x));
  if (novosT.length) { S.t = TIPOS.map((x) => x.id).filter((id) => S.t.includes(id) || novosT.includes(id)); feito.push(lista(novosT.map((x) => ({ site: 'um site', sistema: 'um sistema', marca: 'a marca' })[x]))); }
  // ramo
  const ramo = Object.entries(RAMOS).find(([, x]) => x.kw.test(t));
  if (ramo && ramo[0] !== S.r) { S.r = ramo[0]; feito.push(`para ${RAMOS[ramo[0]].rot.toLowerCase()}`); }
  // nome do negócio
  const mN = original.match(/(?:se chama|chamad[oa]|nome (?:é|e|dele é|dela é|da empresa é|do negócio é))\s*[:"“']?\s*([^,.!?"”\n]{2,40})/i) || original.match(/["“]([^"”]{2,40})["”]/);
  if (mN) { S.n = mN[1].trim().replace(/\s+(e|que|com|pra|para)\s.*$/i, ''); feito.push(`com o nome ${S.n}`); }
  // quem está falando
  const mQ = original.match(/(?:meu nome é|me chamo|aqui é o|aqui é a|sou o|sou a)\s+([A-ZÁÉÍÓÚÂÊÔÃÕ][\p{L}]+(?:\s[A-ZÁÉÍÓÚÂÊÔÃÕ][\p{L}]+)?)/u);
  if (mQ) { S.quem = mQ[1]; feito.push(`prazer, ${mQ[1].split(' ')[0]}`); }
  // funções
  const alvoSite = S.t.includes('site') || (!S.t.length && !tipos.length);
  const fx = alvoSite ? achar(SITE, t, S.f) : { add: [], tira: [] };
  const sx = S.t.includes('sistema') ? achar(SIS, t, S.s) : { add: [], tira: [] };
  if (ramo && ramo[0] !== r0) {
    if (!S.mexeu.f) S.f = [...RAMOS[S.r].site];
    if (!S.mexeu.s) S.s = [...RAMOS[S.r].sis];
  }
  if (fx.add.length || fx.tira.length) { S.f = SITE.map((f) => f.id).filter((id) => (S.f.includes(id) || fx.add.includes(id)) && !fx.tira.includes(id)); S.mexeu.f = true; }
  if (sx.add.length || sx.tira.length) { S.s = SIS.map((f) => f.id).filter((id) => (S.s.includes(id) || sx.add.includes(id)) && !sx.tira.includes(id)); S.mexeu.s = true; }
  const r = R();
  const nomes = [...SITE.filter((f) => fx.add.includes(f.id)), ...SIS.filter((f) => sx.add.includes(f.id))].map((f) => rotulo(f, r));
  if (nomes.length) feito.push(`com ${lista(nomes.slice(0, 5).map((x) => x.toLowerCase()))}`);
  const tirados = [...SITE.filter((f) => fx.tira.includes(f.id)), ...SIS.filter((f) => sx.tira.includes(f.id))].map((f) => rotulo(f, r).toLowerCase());
  if (tirados.length) feito.push(`sem ${lista(tirados)}`);
  // cara
  const hex = original.match(/#[0-9a-f]{6}\b/i);
  if (hex) { S.p = 'sua'; S.cor = hex[0].toLowerCase(); feito.push(`na cor ${S.cor}`); }
  else { const pa = Object.entries(PALETAS).find(([, x]) => x.kw.test(t)); if (pa && pa[0] !== S.p) { S.p = pa[0]; feito.push(`em ${pa[1].nome.toLowerCase()}`); } }
  const es = Object.entries(ESTILOS).find(([, x]) => x.kw.test(t));
  if (es && es[0] !== S.e) { S.e = es[0]; feito.push(`com estilo ${es[1].nome.toLowerCase()}`); }
  if (/escur|dark|fundo preto|noturno/.test(t) && S.m !== 'escuro') { S.m = 'escuro'; feito.push('de fundo escuro'); }
  else if (/fundo claro|fundo branco|\bclaro\b/.test(t) && S.m !== 'claro' && !/azul claro/.test(t)) { S.m = 'claro'; feito.push('de fundo claro'); }
  // detalhes
  if (/urgente|pra ontem|o quanto antes|bem rapido|essa semana|o mais rapido/.test(t)) { S.prazo = 'O quanto antes'; feito.push('para o quanto antes'); }
  else if (/(um|1) mes|mes que vem/.test(t)) { S.prazo = 'Em até 1 mês'; feito.push('para até 1 mês'); }
  else if (/(2|3|dois|tres) meses/.test(t)) { S.prazo = 'Em 2 ou 3 meses'; feito.push('para 2 ou 3 meses'); }
  else if (/sem pressa|com calma|sem prazo/.test(t)) { S.prazo = 'Sem pressa'; }
  if (/manutenc/.test(t) && !/\?/.test(original) && !NEGA.test(t.slice(0, t.indexOf('manutenc')))) { if (!S.manut) feito.push('com manutenção mensal'); S.manut = true; }
  const mU = t.match(/(\d{1,3})\s*(pessoas|funcionarios|usuarios|tecnicos|colaboradores|vendedores|professores|atendentes)/);
  if (mU) { S.usu = Math.min(500, +mU[1]); feito.push(`para ${mU[1]} pessoas`); }
  const mapaObj = [[/vender/, 'Vender mais'], [/agendament/, 'Receber agendamentos'], [/confian|credibil|profission/, 'Passar confiança'], [/google|seo|ser encontrad/, 'Aparecer no Google'], [/organizar/, 'Organizar a equipe'], [/planilha/, 'Parar de usar planilha'], [/atender (mais )?rapido|demora no atendimento/, 'Atender mais rápido'], [/numeros|indicador|relatorio/, 'Ver os números do negócio']];
  for (const [re, o] of mapaObj) if (re.test(t) && !S.obj.includes(o)) S.obj.push(o);
  const mapaInt = [[/whats/, 'WhatsApp'], [/\bpix|banco/, 'Pix e banco'], [/google agenda/, 'Google Agenda'], [/planilha|excel|sheets/, 'Planilha'], [/e-?mail/, 'E-mail'], [/insta/, 'Instagram'], [/hubsoft|\berp\b|sistema que (eu )?(ja )?uso|omie|bling/, 'Sistema que já uso'], [/nota fiscal/, 'Nota fiscal']];
  if (S.t.includes('sistema')) for (const [re, o] of mapaInt) if (re.test(t) && !S.integ.includes(o)) S.integ.push(o);
  return { feito };
}

// perguntas que o Sky responde sozinho, sem IA
function responder(original) {
  const t = sem(original);
  const [, tam, nota] = tamanho();
  const ehPergunta = /\?$/.test(original.trim()) || /^(como|quanto|qual|quais|quem|voce|vc|tem |faz|pode|da pra|dá pra|precisa|e se|o que)/.test(t);
  if (!ehPergunta && !/^(oi|ola|bom dia|boa tarde|boa noite|ajuda|help)\b/.test(t)) return null;
  if (/^(oi|ola|e ai|eai|bom dia|boa tarde|boa noite)\b/.test(t) && t.length < 25) return `Oi! Eu sou o Skyhazy. Me conta o que você precisa, tipo "${EXEMPLOS_FALA[0]}", que eu monto aqui ao lado.`;
  if (/quanto custa|preco|valor|quanto fica|quanto sai|caro|barato|investimento|orcamento sai/.test(t)) return `O valor sai numa proposta por escrito, depois que o Davi entende o projeto, sem letra miúda. Pelo que você montou até agora, é um projeto ${tam}: ${nota}.`;
  if (/quanto tempo|prazo|demora|quando fica pronto|entrega/.test(t)) return `Depende do tamanho. Do jeito que está, é um projeto ${tam}, ${nota}. O prazo certinho vem na proposta, e você acompanha uma prévia no ar enquanto ele faz.`;
  if (/pagar|pagamento|parcel|cartao|boleto|forma de pag/.test(t)) return 'O pagamento é por Pix, nas parcelas que estiverem na proposta, e a chave vem junto com ela.';
  if (/manutenc|suporte|depois de pronto|depois que entregar/.test(t)) return 'Depois da entrega dá para seguir com a manutenção mensal: atualizações, backup, domínio e ajustes pequenos, direto com o Davi, por Pix todo mês. Quer que eu marque?';
  if (/hospedag|dominio|servidor|ponto com|\.com/.test(t)) return 'O Davi configura domínio, hospedagem e e-mail junto com o projeto. Se você já tiver algum, é só marcar em "Já tenho" que ele aproveita.';
  if (/(app|aplicativo|celular|android|iphone|play store|windows)/.test(t)) return 'Sim. Os sistemas do Davi funcionam no navegador, no Windows e no Android, e dá para instalar como app no celular. Tem até modo offline para quem trabalha na rua.';
  if (/quem e voce|o que voce e|seu nome|voce e (uma )?ia|robo|skyhazy|\bsky\b/.test(t)) return 'Eu sou o Skyhazy, o assistente que o Davi criou. Aqui eu ajudo você a montar o pedido: entendo o que você escreve e já mostro na tela como fica.';
  if (/quem e o davi|davi|experiencia|formado|trabalha onde/.test(t)) return 'O Davi Castro é desenvolvedor full stack em Uberlândia. Faz o projeto inteiro: entende o que você precisa, desenha, programa, coloca no ar e continua por perto depois.';
  if (/exemplo|ja fez|trabalhos|portfolio|parecido|referencia/.test(t)) { const ex = (S.r && EXEMPLOS[S.r]) || []; return ex.length ? `Do seu ramo, ele já fez ${lista(ex.map((e) => e[1]))}. Os links estão na ficha do pedido, no último passo.` : 'Tem mais de 30 trabalhos na página Trabalhos, de clínica a provedor de internet. Me diz o seu ramo que eu aponto os parecidos.'; }
  if (/seguran|lgpd|dados|senha|privacidade/.test(t)) return 'Tudo com login, permissões por pessoa e regras de segurança no servidor. Para sites, aviso de cookies e política de privacidade, se precisar.';
  if (/mudar depois|alterar depois|editar depois|eu mesmo/.test(t)) return 'Dá sim. Se marcar "Painel para eu mesmo editar", você troca textos, fotos e preços sozinho, sem depender de ninguém.';
  if (/como funciona|o que eu (faco|escrevo)|ajuda|help|nao sei/.test(t)) return 'É assim: você escolhe ou escreve o que precisa, eu monto a prévia aqui ao lado e no fim o pedido sai pronto no seu e-mail. Pode falar do seu jeito, tipo "quero um site azul para a minha academia".';
  return null;
}
const EXEMPLOS_FALA = ['quero um site para a minha pizzaria com cardápio e WhatsApp', 'preciso de um sistema de estoque para a minha loja', 'um sistema de ordens de serviço com app que funciona sem internet', 'site e logo para o meu salão, bem elegante', 'agenda online para a minha clínica, em roxo', 'tira o chat e coloca depoimentos', 'deixa com fundo escuro', 'o nome é Pizzaria Bella Napoli'];

// próximo passo que ainda falta
function proximoQueFalta() {
  const f = fluxo();
  const falta = (p) => (p === 'tipo' && !S.t.length) || ((p === 'ramo' || p === 'negocio') && !S.r) || (p === 'nome' && !S.n.trim());
  const i = f.findIndex(falta);
  if (i >= 0) return i;
  const c = f.indexOf('cara');
  return c >= 0 ? Math.max(S.passo, c) : f.length - 1;
}

let iaFora = false;
async function perguntarIA(texto) {
  if (iaFora) return null;
  try {
    const corpo = { mensagem: texto.slice(0, 400), estado: { t: S.t, r: S.r, n: S.n, p: S.p, e: est(), m: S.m, f: S.f, s: S.s, modo: S.modo, passo: passoAtual() }, historico: conversa.slice(-6).map((m) => ({ r: m.r === 'u' ? 'u' : 'a', t: m.t.slice(0, 300) })) };
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(14000) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) { if (['limite', 'global', 'origem'].includes(d.motivo) || r.status === 404 || r.status === 400) iaFora = true; return null; }
    return d;
  } catch { return null; }
}
function aplicarIA(c) {
  if (!c || typeof c !== 'object') return [];
  const antes = JSON.stringify([S.t, S.r, S.n, S.p, S.e, S.m, S.f, S.s]);
  const ok = (arr, lista2) => (Array.isArray(arr) ? arr.filter((x) => lista2.some((f) => (f.id || f) === x)) : null);
  const t = ok(c.t, TIPOS); if (t && t.length) S.t = t;
  if (RAMOS[c.r]) S.r = c.r;
  if (typeof c.n === 'string' && c.n.trim()) S.n = c.n.trim().slice(0, 40);
  if (PALETAS[c.p]) S.p = c.p;
  if (ESTILOS[c.e]) S.e = c.e;
  if (c.m === 'escuro' || c.m === 'claro') S.m = c.m;
  const f = ok(c.f, SITE); if (f) { S.f = f; S.mexeu.f = true; }
  const s = ok(c.s, SIS); if (s) { S.s = s; S.mexeu.s = true; }
  return antes !== JSON.stringify([S.t, S.r, S.n, S.p, S.e, S.m, S.f, S.s]) ? ['ok'] : [];
}

let pensando = false;
async function ouvir(texto) {
  texto = texto.trim();
  if (!texto || pensando) return;
  voce(texto);
  campo.value = '';
  const pronta = responder(texto);
  const { feito = [], acao, modo } = pronta ? {} : entender(texto);
  if (acao === 'voltar') return voltar();
  if (acao === 'seguir') return seguir();
  if (acao === 'recomecar') return recomecar();
  if (acao === 'sortear') return sortear();
  if (acao === 'fim') { if (!S.modo) S.modo = 'normal'; irPara(fluxo().length - 1, 1); return; }
  if (acao === 'modo') return escolherModo(modo);
  if (pronta) { falar(pronta); return; }
  if (feito.length) {
    const novoModo = !S.modo;
    if (novoModo) S.modo = 'normal';
    desenhar('topo');
    const alvo = proximoQueFalta();
    direcao = 1;
    const mudouPasso = novoModo || alvo !== S.passo;
    S.passo = alvo;
    if (mudouPasso) mostrarPasso(false); else { cartao.innerHTML = corpoPasso(passoAtual()); textos(); }
    const p = passoAtual();
    falar(`Feito: montei ${feito.join(', ')}. ${p === 'fim' ? 'Confere a ficha e é só enviar.' : PERGUNTA[p]()}`);
    return;
  }
  // não entendi: pergunta à IA do site
  pensando = true; raiz.classList.add('sky-pensa'); falaEl.textContent = 'Deixa eu pensar…';
  const d = await perguntarIA(texto);
  pensando = false; raiz.classList.remove('sky-pensa');
  if (d) {
    const mudou = aplicarIA(d.config);
    if (mudou.length) { if (!S.modo) S.modo = 'normal'; desenhar('topo'); S.passo = proximoQueFalta(); mostrarPasso(false); }
    falar(d.resposta || 'Anotado!');
    return;
  }
  falar(`Não peguei essa. Tenta me dizer de que é o negócio e o que ele precisa, tipo "${EXEMPLOS_FALA[Math.floor(Math.random() * 4)]}".`, ['Como funciona?', 'Quanto custa?', 'Me mostra um exemplo']);
}

/* ===================== ações ===================== */
function escolherModo(m) {
  S.modo = m; S.passo = 0; direcao = 1;
  const ditos = { simples: 'Simples, então: três perguntas e pronto.', normal: 'Beleza, no normal você escolhe a cara e as funções.', completa: 'Completo! Vai sair quase um briefing. Pode pular o que não souber.' };
  // se a pessoa já contou coisas, pula o que já sabe
  if (S.t.length) S.passo = proximoQueFalta();
  cartao.innerHTML = corpoPasso(passoAtual());
  mostrarPasso(false);
  falar(`${ditos[m]} ${PERGUNTA[passoAtual()]()}`);
  guardar();
}
function recomecar() {
  const disp = S.disp;
  S = VAZIO(); S.disp = disp;
  try { localStorage.removeItem(CHAVE); } catch {}
  history.replaceState(null, '', location.pathname);
  anterior = new Set();
  direcao = -1;
  desenhar('topo');
  mostrarPasso(false);
  falar('Tudo limpo. ' + PERGUNTA.modo());
}

let sorteando = false;
async function sortear() {
  if (sorteando) return; sorteando = true;
  pararTour();
  const ids = Object.keys(RAMOS).filter((x) => x !== 'outro' && x !== S.r);
  const r = ids[Math.floor(Math.random() * ids.length)], d = RAMOS[r];
  const combos = [['site'], ['sistema'], ['site', 'sistema'], ['site', 'marca'], ['site', 'sistema', 'marca']];
  const t = combos[Math.floor(Math.random() * combos.length)];
  const disp = S.disp;
  S = VAZIO(); S.disp = disp; S.modo = 'normal'; S.t = [t[0]]; S.aba = t[0]; S.mexeu = { f: true, s: true };
  desenhar('topo'); mostrarPasso(false);
  falar(`Vou montar um exemplo de ${d.rot.toLowerCase()} pra você ver. Olha a tela.`);
  await espera(900);
  for (const x of t.slice(1)) S.t.push(x);
  S.r = r; S.passo = fluxo().indexOf('ramo'); desenhar(); mostrarPasso(false); await espera(700);
  S.passo = fluxo().indexOf('cara'); S.p = d.paleta; S.e = d.estilo; desenhar(); mostrarPasso(false); await espera(800);
  if (t.includes('site')) { S.aba = 'site'; S.passo = fluxo().indexOf('site'); mostrarPasso(false); for (const f of d.site) { S.f.push(f); desenhar(f); cartao.innerHTML = corpoPasso('site'); await espera(420); } }
  if (t.includes('sistema')) { S.aba = 'sistema'; S.passo = fluxo().indexOf('sis'); desenhar('topo'); mostrarPasso(false); await espera(300); for (const f of d.sis) { S.s.push(f); desenhar(f); cartao.innerHTML = corpoPasso('sis'); await espera(420); } }
  if (t.includes('marca')) { S.aba = 'marca'; S.passo = fluxo().indexOf('marca'); desenhar('topo'); mostrarPasso(false); await espera(500); }
  S.mexeu = { f: false, s: false };
  falar(`Pronto: ${d.nome}, ${lista(t.map((x) => rotTipo(x).toLowerCase()))}. Pode mexer em tudo, trocar o nome, ou começar o seu do zero.`, ['Começar o meu', 'Ver no celular', 'Quanto custa?']);
  sorteando = false;
}

function rascunho() {
  const { logo, quem, ideia, conversa: _c, ...d } = S;
  return btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const avisar = (t) => { const el = $('.e-ok-geral'); el.textContent = t; el.classList.add('on'); clearTimeout(avisar.t); avisar.t = setTimeout(() => el.classList.remove('on'), 2800); };
async function copiarLink() {
  const url = `${location.origin}${location.pathname}#rascunho=${rascunho()}`;
  try { await navigator.clipboard.writeText(url); avisar('Link copiado: ele abre o projeto do jeito que está.'); } catch { history.replaceState(null, '', url); avisar('O link está na barra de endereço.'); }
}
function textoPedido() {
  const [, tam] = tamanho();
  return [
    `Oi, Davi! ${S.quem ? `Sou ${S.quem}. ` : ''}Montei o meu projeto no seu site (modo ${MODOS[S.modo]?.rot.toLowerCase() || 'normal'}).`, '',
    ...linhasFicha().map(([k, v]) => `${k}: ${v}`),
    S.manut ? 'Quero manutenção mensal.' : '',
    S.prazo ? `Prazo: ${S.prazo}` : '',
    `Tamanho estimado: projeto ${tam}`,
    S.ideia ? `\nMais sobre a ideia:\n${S.ideia}` : '',
    '', `Rascunho: ${location.origin}${location.pathname}#rascunho=${rascunho()}`,
  ].filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n');
}
function enviar() {
  if (!S.t.length) { falar('Antes de enviar, me diz pelo menos o que você quer: site, sistema ou marca.'); irPara(fluxo().indexOf('tipo'), -1); return; }
  const assunto = `Pedido pelo site: ${S.t.map(rotTipo).join(' + ')} para ${nome()}`;
  location.href = `mailto:contato@davicjc.com?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(textoPedido())}`;
  falar(`Abri o seu e-mail com tudo pronto. É só conferir e enviar. O Davi responde por lá${S.quem ? `, ${S.quem.split(' ')[0]}` : ''}.`);
}
function briefing() {
  let b = document.querySelector('.est-briefing');
  if (!b) { b = document.createElement('div'); b.className = 'est-briefing'; document.body.append(b); }
  const p = pal(), [nivel, tam, nota] = tamanho();
  b.innerHTML = `<header><span class="bl" style="background:${p.a};color:${p.on}">${S.logo ? `<img src="${S.logo}" alt="">` : esc(iniciais())}</span><div><small>Briefing · ${new Date().toLocaleDateString('pt-BR')}</small><h1>${esc(nome())}</h1><p>${esc(S.t.map(rotTipo).join(' + '))}${S.r ? ' · ' + esc(R().rot) : ''}</p></div></header>
    <div class="bcores">${[p.a, p.b, p[S.m][2], p[S.m][0]].map((c) => `<span style="background:${c}"><b>${c.toUpperCase()}</b></span>`).join('')}</div>
    <dl>${linhasFicha().map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}${S.prazo ? `<dt>Prazo</dt><dd>${esc(S.prazo)}</dd>` : ''}<dt>Manutenção</dt><dd>${S.manut ? 'Sim, mensal' : 'Não, por enquanto'}</dd><dt>Tamanho</dt><dd>Projeto ${tam} (${nota})</dd>${S.ideia ? `<dt>Ideia</dt><dd>${esc(S.ideia)}</dd>` : ''}</dl>
    <footer>Montado no estúdio de davicjc.com · contato@davicjc.com</footer>`;
  window.print();
}

/* passeio pela prévia: rola sozinha, de cima a baixo */
let tourId = 0;
function pararTour() { tourId++; raiz.classList.remove('passeando'); }
function tour() {
  if (raiz.classList.contains('passeando')) return pararTour();
  const meu = ++tourId; raiz.classList.add('passeando');
  tela.scrollTop = 0;
  const max = tela.scrollHeight - tela.clientHeight; let ini = null;
  const dur = Math.max(3500, max * 6);
  const passo = (ts) => {
    if (meu !== tourId) return;
    ini ??= ts; const k = Math.min(1, (ts - ini) / dur);
    tela.scrollTop = max * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
    if (k < 1) requestAnimationFrame(passo); else setTimeout(() => { if (meu === tourId) { tela.scrollTo({ top: 0, behavior: 'smooth' }); pararTour(); } }, 900);
  };
  requestAnimationFrame(passo);
}

/* ---------- eventos ---------- */
const ARR = { t: 't', f: 'f', s: 's', mk: 'mk', pg: 'pg', obj: 'obj', pub: 'pub', integ: 'integ', tenho: 'tenho', onde: 'onde' };
raiz.addEventListener('change', async (e) => {
  const i = e.target; if (!i.name) return;
  let foco = null;
  if (i.name === 'modo') return escolherModo(i.value);
  if (ARR[i.name]) {
    const todos = $$(`[name="${i.name}"]`).map((x) => x.value);
    const marcados = $$(`[name="${i.name}"]:checked`).map((x) => x.value);
    const ordem = { t: TIPOS.map((x) => x.id), f: SITE.map((x) => x.id), s: SIS.map((x) => x.id) }[i.name] || todos;
    S[i.name] = ordem.filter((v) => marcados.includes(v) || (!todos.includes(v) && S[i.name].includes(v)));
    if (i.name === 't' && i.checked) { S.aba = i.value; foco = 'topo'; }
    if (i.name === 'f') { S.mexeu.f = true; S.aba = 'site'; if (i.checked) foco = i.value; }
    if (i.name === 's') { S.mexeu.s = true; S.aba = 'sistema'; if (i.checked) foco = i.value; }
    if (i.name === 'mk') { S.aba = 'marca'; if (i.checked) foco = i.value; }
    if (i.name === 'integ' && S.t.includes('sistema') && i.checked && !S.s.includes('integra')) S.s.push('integra');
    if (i.name === 't') textos();
  } else if (i.name === 'r') {
    S.r = i.value;
    if (!S.mexeu.f) S.f = [...R().site];
    if (!S.mexeu.s) S.s = [...R().sis];
    foco = 'topo';
    const cont = $('[name="n"]'); if (cont) cont.placeholder = R().nome;
    if (passoAtual() === 'ramo') { desenhar(foco); falar(`${R().rot}, anotado. Olha como ficou.`); await espera(900); if (passoAtual() === 'ramo') seguir(); return; }
  } else if (i.name === 'p') { S.p = i.value; if (i.value === 'sua' && !S.cor) S.cor = '#e0457b'; }
  else if (i.name === 'cor') { S.cor = i.value; S.p = 'sua'; const r = $('[name="p"][value="sua"]'); if (r) r.checked = true; i.closest('span').style.setProperty('--a', i.value); }
  else if (i.name === 'e') S.e = i.value;
  else if (i.name === 'manut') S.manut = i.checked;
  else if (i.name === 'prazo') S.prazo = i.value;
  else if (i.name === 'logo') { const f = i.files?.[0]; if (!f) return; if (f.size > 2e6) { falar('Esse arquivo é grande demais. Manda um logo de até 2 MB.'); return; } S.logo = await new Promise((ok) => { const rd = new FileReader(); rd.onload = () => ok(rd.result); rd.readAsDataURL(f); }); mostrarPasso(false); falar('Que logo bonito. Já coloquei em tudo, olha a tela.'); }
  else return;
  desenhar(foco);
});
raiz.addEventListener('input', (e) => {
  const i = e.target;
  if (i.name === 'n') { S.n = i.value; desenhar(); }
  else if (i.name === 'usu') { S.usu = +i.value; const o = i.parentElement.querySelector('b'); o.innerHTML = `<output>${S.usu >= 200 ? '200 ou mais' : S.usu}</output> ${S.usu === 1 ? 'pessoa' : 'pessoas'}`; guardar(); }
  else if (i.name === 'ref0' || i.name === 'ref1') { S.refs[+i.name.slice(3)] = i.value.slice(0, 200); guardar(); }
  else if (['refTxt', 'quem', 'ideia'].includes(i.name)) { S[i.name] = i.value; guardar(); if (passoAtual() === 'fim') atualizarFicha(); }
  else if (i.name === 'cor') { S.cor = i.value; S.p = 'sua'; vars(); }
});
raiz.addEventListener('click', (e) => {
  const b = e.target.closest('button, [data-toque]'); if (!b) return;
  const d = b.dataset;
  if (d.toque) return toque(b);
  if (d.aba) { S.aba = d.aba; pararTour(); desenhar('topo'); }
  else if (d.disp) { S.disp = d.disp; desenhar(); }
  else if (d.modo) { S.m = d.modo; $$('[data-modo]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.modo === S.m))); desenhar(); }
  else if (d.ir) irPara(+d.ir);
  else if (d.falar) { campo.value = d.falar; ouvir(d.falar); }
  else if (d.resposta !== undefined) { const op = JSON.parse(chipsEl.dataset.opcoes || '[]')[+d.resposta]; if (op === 'Continuar') { mostrarPasso(false); falar(`Seguindo: ${PERGUNTA[passoAtual()]()}`); } else if (op === 'Começar de novo') recomecar(); else if (op === 'Começar o meu') recomecar(); else if (op === 'Ver no celular') { S.disp = 'cel'; desenhar(); falar('No celular fica assim. Dá para voltar para o computador no botão lá em cima.'); } else if (op === 'Me mostra um exemplo') sortear(); else if (op) ouvir(op); }
  else if (d.acao === 'voltar') voltar();
  else if (d.acao === 'seguir') seguir();
  else if (d.acao === 'sortear') sortear();
  else if (d.acao === 'enviar') enviar();
  else if (d.acao === 'pdf') briefing();
  else if (d.acao === 'link') copiarLink();
  else if (d.acao === 'recomecar') recomecar();
  else if (d.acao === 'tour') tour();
  else if (d.acao === 'tira-logo') { S.logo = ''; mostrarPasso(false); desenhar(); }
  else if (d.acao === 'conversa') abrirConversa();
  else if (d.acao === 'fecha-conversa') $('.est-historico').hidden = true;
});
function toque(el) {
  const t = el.dataset.toque;
  if (t === 'dia' || t === 'plano') { el.parentElement.querySelectorAll('.on, .dest').forEach((x) => x.classList.remove('on', 'dest')); el.classList.add(t === 'dia' ? 'on' : 'dest'); }
  else if (t === 'hora' && !el.classList.contains('x')) { el.parentElement.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); el.classList.add('on'); }
  else if (t === 'item') { el.classList.toggle('no-carrinho'); }
  else if (t === 'chave' || t === 'check') el.classList.toggle('on');
  else if (t === 'menu') { const w = tela.querySelector(`.pv-w[data-b="${el.dataset.b}"]`); el.parentElement.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); el.classList.add('on'); if (w) { tela.scrollTo({ top: w.offsetTop - 30, behavior: 'smooth' }); w.classList.remove('pisca'); void w.offsetWidth; w.classList.add('pisca'); } }
  else if (t === 'play') el.closest('.pv-tela-video').classList.toggle('tocando');
  else { el.classList.remove('pulsa'); void el.offsetWidth; el.classList.add('pulsa'); }
}
function abrirConversa() {
  const h = $('.est-historico');
  h.querySelector('.est-lista').innerHTML = conversa.map((m) => `<p class="${m.r === 'u' ? 'u' : 's'}">${esc(m.t)}</p>`).join('');
  h.hidden = false;
  h.querySelector('.est-lista').scrollTop = 1e6;
}
$('.est-campo').addEventListener('submit', (e) => { e.preventDefault(); ouvir(campo.value); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('.est-historico').hidden = true; pararTour(); }
  if (e.key === 'Enter' && e.target.matches?.('.est-cartao input[type="text"]')) { e.preventDefault(); seguir(); }
});

// microfone: ditar para o Sky
const Reconhecer = window.SpeechRecognition || window.webkitSpeechRecognition;
const mic = $('.est-mic');
if (Reconhecer && mic) {
  mic.hidden = false;
  let rec = null;
  mic.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new Reconhecer(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.maxAlternatives = 1;
    raiz.classList.add('ouvindo');
    rec.onresult = (ev) => { campo.value = [...ev.results].map((r) => r[0].transcript).join(' '); if (ev.results[ev.results.length - 1].isFinal) { const txt = campo.value; rec.stop(); ouvir(txt); } };
    rec.onend = () => { rec = null; raiz.classList.remove('ouvindo'); };
    rec.onerror = () => { rec = null; raiz.classList.remove('ouvindo'); };
    rec.start();
  });
}

// o campo vai sugerindo o que dá para escrever
let dica = 0;
setInterval(() => { if (document.activeElement === campo || campo.value || document.hidden) return; dica = (dica + 1) % EXEMPLOS_FALA.length; campo.placeholder = `Ex.: ${EXEMPLOS_FALA[dica]}`; }, 3800);

/* ---------- começo ---------- */
function avisoInicial(origem) {
  return new Promise((ok) => {
    const el = document.createElement('div');
    el.className = 'est-aviso';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-labelledby', 'est-aviso-t');
    el.setAttribute('aria-describedby', 'est-aviso-d');
    el.innerHTML = `<div class="est-aviso-caixa">
      <img src="${ORBE}" alt="" width="64" height="64">
      <p class="est-aviso-chapeu">Antes de começar</p>
      <h2 id="est-aviso-t">Isto é um rascunho da sua ideia, não o produto final</h2>
      <div id="est-aviso-d">
        <p>Aqui você monta, com a ajuda do Skyhazy, o que imagina para o seu site, sistema ou marca. Isso vai para o Davi como ponto de partida do desenvolvimento.</p>
        <ul><li>A prévia ao lado é <b>ilustrativa</b>: textos, fotos, nomes e números são de exemplo.</li><li>Cores, telas e funções finais são definidas <b>junto com o Davi</b>, depois.</li><li>Valor e prazo vêm numa <b>proposta por escrito</b>. Nada aqui é orçamento.</li></ul>
        <p class="est-aviso-nota">Dependendo do escopo do trabalho, ou se não for site, sistema ou algo do tipo, a gente trata direto por <a href="mailto:contato@davicjc.com">contato@davicjc.com</a>.</p>
        ${origem?.de === 'guardado' ? `<p class="est-aviso-nota">Você tem um rascunho guardado: <b>${esc(nome())}</b>.</p>` : ''}
      </div>
      <div class="est-aviso-botoes">
        <button type="button" class="botao" data-aviso="ok">Ok, vamos continuar ${ic('seguir')}</button>
        <button type="button" class="botao leve" data-aviso="reset">${ic('recomecar')} Voltar e resetar</button>
      </div>
    </div>`;
    $('.est-painel').append(el);
    raiz.classList.add('com-aviso');
    requestAnimationFrame(() => el.querySelector('[data-aviso="ok"]').focus({ preventScroll: true }));
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-aviso]'); if (!b) return;
      e.stopPropagation();
      raiz.classList.remove('com-aviso');
      el.classList.add('saindo');
      setTimeout(() => el.remove(), calma ? 0 : 320);
      ok(b.dataset.aviso);
    });
  });
}

(async () => {
  let origem = null;
  try {
    const h = new URLSearchParams(location.hash.slice(1)).get('rascunho');
    if (h) origem = { d: JSON.parse(decodeURIComponent(escape(atob(h.replace(/-/g, '+').replace(/_/g, '/'))))), de: 'link' };
  } catch {}
  if (!origem) { try { const g = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (g && g.quando > Date.now() - 30 * 864e5 && (g.modo || g.r)) origem = { d: g, de: 'guardado' }; } catch {} }
  if (origem) {
    const disp = S.disp; S = carregar(origem.d); S.disp = disp;
    if (!S.modo) S.modo = 'normal';
    if (origem.de === 'link') S.passo = fluxo().length - 1;
  }
  desenhar();
  // aviso antes de começar: é um rascunho, não o produto final
  const escolha = await avisoInicial(origem);
  if (escolha === 'reset') { recomecar(); return; }
  if (!calma) { palco.classList.add('montando'); setTimeout(() => palco.classList.remove('montando'), 1600); }
  if (origem?.de === 'link') { mostrarPasso(false); falar(`Abri o rascunho de ${nome()}. Pode mexer em tudo ou enviar do jeito que está.`); return; }
  if (origem?.de === 'guardado') { cartao.innerHTML = corpoPasso(passoAtual()); textos(); falar(`Você voltou! ${nome()} ficou guardado aqui do jeito que você deixou. Quer continuar?`, ['Continuar', 'Começar de novo']); return; }
  mostrarPasso(false);
  await espera(500);
  falar('Oi! Eu sou o Skyhazy, o assistente do Davi. Vou montar o rascunho do seu projeto aqui ao lado enquanto a gente conversa. Como você prefere pedir? Escolhe um jeito, ou me conta do seu jeito aqui embaixo.');
})();
})();
