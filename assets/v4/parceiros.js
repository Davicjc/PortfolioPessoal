// Parceiros: a faixa de marcas passa devagar (CSS); tocar numa marca abre o cartão dela,
// que "sai" da própria marca e cresce até o centro. Esc, × ou clique fora fecham voltando para a marca.
const secao = document.querySelector('.parceiros');
const dialogo = secao?.querySelector('.dialogo-parceiro');

if (secao && dialogo) {
  const alvo = dialogo.querySelector('.cp-alvo');
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');
  let origem = null;

  const posicionar = (botao) => {
    const r = botao.getBoundingClientRect();
    const dx = r.left + r.width / 2 - innerWidth / 2;
    const dy = r.top + r.height / 2 - innerHeight / 2;
    dialogo.style.setProperty('--dx', `${dx}px`);
    dialogo.style.setProperty('--dy', `${dy}px`);
  };

  const abrir = (botao) => {
    const tpl = document.getElementById(`parceiro-${botao.dataset.parceiro}`);
    if (!tpl) return;
    origem = botao;
    alvo.replaceChildren(tpl.content.cloneNode(true));
    alvo.querySelector('.cp-projetos a[data-foto]')?.classList.add('ativo');
    posicionar(botao);
    secao.classList.add('parado');
    dialogo.classList.remove('fechando');
    if (!dialogo.open) dialogo.showModal();
    dialogo.querySelector('.cp-fechar').focus({ preventScroll: true });
  };

  const fechar = () => {
    if (!dialogo.open || dialogo.classList.contains('fechando')) return;
    const terminar = () => {
      dialogo.classList.remove('fechando');
      dialogo.close();
    };
    if (reduz.matches) return terminar();
    if (origem) posicionar(origem);
    dialogo.classList.add('fechando');
    dialogo.addEventListener('animationend', terminar, { once: true });
    setTimeout(() => dialogo.open && terminar(), 500);
  };

  const faixa = secao.querySelector('.faixa-marcas');

  // Botão 3x3: a faixa vira grade (e volta). FLIP: cada marca sai de onde estava e desliza até o lugar novo.
  const trilho = secao.querySelector('.trilho');
  const botaoGrade = secao.querySelector('.ver-grade');
  const ondeEsta = () => {
    // Cada marca aparece duas vezes na faixa; vale a cópia mais perto do centro da tela.
    const meio = innerWidth / 2;
    const mapa = new Map();
    for (const li of trilho.children) {
      const r = li.getBoundingClientRect();
      const id = li.firstElementChild.dataset.parceiro;
      const atual = mapa.get(id);
      if (!atual || Math.abs(r.left + r.width / 2 - meio) < Math.abs(atual.left + atual.width / 2 - meio)) mapa.set(id, r);
    }
    return mapa;
  };
  botaoGrade?.addEventListener('click', () => {
    const abrindo = !secao.classList.contains('em-grade');
    const antes = ondeEsta();
    const alturaAntes = faixa.offsetHeight;
    secao.classList.toggle('em-grade', abrindo);
    botaoGrade.setAttribute('aria-pressed', String(abrindo));
    const rotulo = abrindo ? 'Voltar para a faixa' : 'Ver todas as marcas';
    botaoGrade.setAttribute('aria-label', rotulo);
    botaoGrade.title = rotulo;
    if (reduz.matches) return;

    const suave = 'cubic-bezier(.22,.8,.24,1)';
    faixa.animate([{ height: `${alturaAntes}px` }, { height: `${faixa.offsetHeight}px` }], { duration: 650, easing: suave });
    const vistos = new Set();
    [...trilho.children].forEach((li, i) => {
      const id = li.firstElementChild.dataset.parceiro;
      const de = antes.get(id);
      const para = li.getBoundingClientRect();
      if (!para.width) return;
      if (vistos.has(id) || !de) {
        // cópia que reaparece ao voltar para a faixa: só surge
        li.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 250, easing: 'ease', fill: 'backwards' });
        return;
      }
      vistos.add(id);
      const dx = de.left - para.left;
      const dy = de.top - para.top;
      li.animate([
        { transform: `translate(${dx}px, ${dy}px)` },
        { transform: 'none' },
      ], { duration: 700, delay: i * 28, easing: suave, fill: 'backwards' });
    });
  });

  trilho.addEventListener('click', (e) => {
    const botao = e.target.closest('.parceiro');
    if (botao) abrir(botao);
  });

  // Passar o mouse (ou o foco) num projeto mostra a tela dele na vitrine do cartão.
  const mostrar = (e) => {
    const link = e.target.closest?.('.cp-projetos a[data-foto]');
    const foto = alvo.querySelector('.cp-foto');
    if (!link || !foto || link.classList.contains('ativo')) return;
    alvo.querySelectorAll('.cp-projetos a.ativo').forEach((a) => a.classList.remove('ativo'));
    link.classList.add('ativo');
    if (foto.getAttribute('src') === link.dataset.foto) return;
    const nova = new Image();
    nova.src = link.dataset.foto;
    foto.classList.add('trocando');
    foto.dataset.pedido = link.dataset.foto;
    const trocar = () => {
      if (foto.dataset.pedido !== link.dataset.foto) return; // já pediram outra tela
      foto.src = link.dataset.foto;
      foto.alt = `Tela do projeto ${link.dataset.titulo}`;
      foto.classList.remove('trocando');
    };
    Promise.all([nova.decode().catch(() => {}), new Promise((r) => setTimeout(r, 200))]).then(trocar);
  };
  alvo.addEventListener('pointerover', mostrar);
  alvo.addEventListener('focusin', mostrar);

  dialogo.querySelector('.cp-fechar').addEventListener('click', fechar);
  dialogo.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) fechar(); });
  dialogo.addEventListener('close', () => {
    secao.classList.remove('parado');
    origem?.focus({ preventScroll: true });
  });
}
