// /trabalhos/: filtros da galeria e o "Pergunte sobre mim", que responde com o conteúdo do próprio site.

// ---------- filtros ----------
const grade = document.querySelector('.grade');
const botoes = document.querySelectorAll('.filtros button');
let atual = 'todos';
function arrumar() {
  const vis = [...grade.children].filter((li) => !li.hidden);
  vis.forEach((li) => li.classList.remove('larga-2', 'larga-4'));
  const cols = getComputedStyle(grade).gridTemplateColumns.split(' ').length;
  const resto = vis.length % cols;
  if (!resto) return;
  const ult = vis.slice(-resto);
  if (cols === 4) {
    if (resto === 1) ult[0].classList.add('larga-4');
    if (resto === 2) ult.forEach((li) => li.classList.add('larga-2'));
    if (resto === 3) ult[0].classList.add('larga-2');
  } else if (cols === 2) ult[0].classList.add('larga-4');
}
function filtrar(cat) {
  atual = cat;
  for (const li of grade.children) {
    const mostra = cat === 'todos' || li.dataset.cat === cat;
    li.hidden = !mostra;
    if (mostra) li.classList.add('visto');
  }
  arrumar();
  botoes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === cat)));
}
addEventListener('resize', () => requestAnimationFrame(arrumar));
botoes.forEach((b) => b.addEventListener('click', () => filtrar(b.dataset.filtro)));
filtrar('todos');

// ---------- pergunte ----------
const base = JSON.parse(document.getElementById('base-pergunte').textContent);
const caixa = document.querySelector('.pergunte');
const conversa = caixa.querySelector('.conversa');
const form = caixa.querySelector('form');
const campo = caixa.querySelector('input');
const sugestoes = caixa.querySelector('.sugestoes');
const RAIZ = '../';

const norm = (s) => ' ' + String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9#+.]+/g, ' ').trim() + ' ';
const html = (s) => s.replace(/\{raiz\}/g, RAIZ).replace(/\{total\}/g, base.total);
const escapa = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const linkProj = (p) => `<a href="${p.id}/">${escapa(p.t)}</a>`;

// tecnologias: "Firebase Auth" também responde por "firebase"
const tecs = new Map();
const rotulo = new Map();
for (const p of base.projetos) for (const k of p.k) {
  for (const original of [k, ...k.split(/[\s·/]+/)]) {
    const t = norm(original).trim();
    if (t.length < 2 || ['e', 'de', 'em', 'com'].includes(t)) continue;
    if (!tecs.has(t)) tecs.set(t, new Set());
    tecs.get(t).add(p);
    if (!rotulo.has(t)) rotulo.set(t, original.trim());
  }
}

function responder(pergunta) {
  const q = norm(pergunta);
  // 1. projeto citado pelo nome
  const citados = base.projetos.filter((p) => {
    const nome = norm(p.t).trim();
    return q.includes(' ' + nome + ' ') || q.includes(' ' + p.id + ' ') || (nome.split(' ')[0].length > 4 && q.includes(' ' + nome.split(' ')[0] + ' ') && !['audicom', 'site', 'painel', 'pagina', 'portfolio', 'minha', 'teste'].includes(nome.split(' ')[0]));
  });
  if (citados.length === 1) {
    const p = citados[0];
    return `<b>${escapa(p.t)}</b>: ${escapa(p.l)}.${p.cl ? ` Feito para ${escapa(p.cl)}.` : ''} Situação: ${escapa(p.s || '')}. <a href="${p.id}/">Ler a matéria completa →</a>`;
  }
  if (citados.length > 1 && citados.length < 6) return `Achei estes: <ul>${citados.map((p) => `<li>${linkProj(p)} · ${escapa(p.l)}</li>`).join('')}</ul>`;

  // 2. respostas escritas à mão
  let melhor = null, pontos = 0;
  for (const r of base.respostas) {
    let n = 0;
    for (const c of r.chaves) if (q.includes(norm(c).trimEnd() + ' ') || q.includes(' ' + c.trim() + ' ')) n += c.length;
    if (n > pontos) { pontos = n; melhor = r; }
  }

  // 3. tecnologia citada
  const achadas = [...tecs.keys()].filter((t) => t.length > 2 && q.includes(' ' + t + ' '));
  if (achadas.length && (!melhor || pontos < 6)) {
    const t = achadas.sort((a, b) => b.length - a.length)[0];
    const lista = [...tecs.get(t)].slice(0, 6);
    return `Uso ${escapa(rotulo.get(t) || t)}, sim. Estes projetos usam: <ul>${lista.map((p) => `<li>${linkProj(p)} · ${escapa(p.l)}</li>`).join('')}</ul>`;
  }
  if (melhor) return html(melhor.resposta);
  return `Essa eu não sei responder por aqui. Me pergunta direto no <a href="https://wa.me/5534993336186">WhatsApp</a> ou no <a href="mailto:contato@davicjc.com">e-mail</a> que eu respondo.`;
}

const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rolar = () => conversa.scrollTo({ top: conversa.scrollHeight, behavior: reduz ? 'auto' : 'smooth' });
function mensagem(quem, conteudo) {
  const m = document.createElement('div');
  m.className = 'msg ' + quem;
  if (quem === 'voce') m.textContent = conteudo; else m.innerHTML = conteudo;
  conversa.append(m);
  rolar();
  return m;
}
let ocupado = false;
function perguntar(texto) {
  texto = texto.trim();
  if (!texto || ocupado) return;
  ocupado = true;
  mensagem('voce', texto);
  campo.value = '';
  // depois da primeira pergunta as sugestões viram uma fileira que desliza, sem empurrar o chat
  sugestoes.classList.add('compacta');
  for (const b of sugestoes.querySelectorAll('button')) if (b.textContent === texto) b.remove();
  const digitando = mensagem('davi digitando', '<i></i><i></i><i></i>');
  digitando.setAttribute('aria-label', 'Davi está digitando');
  setTimeout(() => {
    digitando.remove();
    mensagem('davi', responder(texto));
    ocupado = false;
  }, reduz ? 0 : 520 + Math.min(500, texto.length * 6));
}
form.addEventListener('submit', (e) => { e.preventDefault(); perguntar(campo.value); });
mensagem('davi', 'Oi! Pode perguntar dos meus projetos, das tecnologias que eu uso, de onde trabalho ou de como me contratar.');
for (const s of base.sugestoes) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = s;
  b.addEventListener('click', () => perguntar(s));
  sugestoes.append(b);
}
