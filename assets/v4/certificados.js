// Onde eu estudei: tocar num curso abre o certificado num pop-up, que cresce a partir da linha clicada.
// As folhas são as prévias em webp (o PDF fica no botão "Baixar PDF"). ← → passam pelos certificados,
// Esc, × ou clique fora fecham voltando para a linha. Ctrl/⌘+clique ainda abre o PDF numa aba.
const secao = document.querySelector('#estudos');
const dialogo = secao?.querySelector('.dialogo-cert');

if (secao && dialogo) {
  const links = [...secao.querySelectorAll('a.cert-ver')];
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s) => dialogo.querySelector(s);
  const folhas = $('.cert-folhas');
  const validar = $('.cert-validar');
  const pdf = $('.cert-pdf');
  let atual = -1;
  let origem = null;

  const posicionar = (el) => {
    const r = el.getBoundingClientRect();
    dialogo.style.setProperty('--dx', `${r.left + r.width / 2 - innerWidth / 2}px`);
    dialogo.style.setProperty('--dy', `${r.top + r.height / 2 - innerHeight / 2}px`);
  };

  const paginas = (a) => a.dataset.previas.split('|').map((p) => {
    const [src, m] = p.split(' ');
    const [w, h] = m.split('x').map(Number);
    return { src: new URL(src, document.baseURI).href, w, h };
  });

  const mostrar = (i) => {
    atual = (i + links.length) % links.length;
    const a = links[atual];
    const pags = paginas(a);
    $('.cert-emissor').textContent = pags.length > 1 ? `${a.dataset.emissor} · ${pags.length} folhas` : a.dataset.emissor;
    $('#cert-titulo').textContent = a.dataset.titulo;
    $('.cert-pos').textContent = `${atual + 1} de ${links.length}`;
    pdf.href = a.href;
    pdf.setAttribute('download', decodeURIComponent(a.pathname.split('/').pop()));
    const v = a.dataset.validar;
    validar.hidden = !v;
    if (v) {
      validar.href = new URL(v, document.baseURI).href;
      validar.textContent = /\.pdf$/i.test(v) ? 'Comprovante' : 'Validar';
    }
    folhas.classList.toggle('varias', pags.length > 1);
    folhas.classList.toggle('vertical', pags[0].h > pags[0].w);
    folhas.replaceChildren(...pags.map((p, n) => {
      const img = new Image(p.w, p.h);
      img.src = p.src;
      img.decoding = 'async';
      if (n > 1) img.loading = 'lazy';
      img.alt = pags.length > 1
        ? `Certificado ${a.dataset.titulo}, ${a.dataset.emissor}, folha ${n + 1} de ${pags.length}`
        : `Certificado ${a.dataset.titulo}, ${a.dataset.emissor}`;
      return img;
    }));
    folhas.scrollTop = 0;
    // já puxa a próxima, para a seta trocar na hora
    const prox = links[(atual + 1) % links.length];
    if (prox) new Image().src = paginas(prox)[0].src;
  };

  const abrir = (a) => {
    origem = a.closest('li') || a;
    mostrar(links.indexOf(a));
    posicionar(origem);
    dialogo.classList.remove('fechando');
    if (!dialogo.open) dialogo.showModal();
    document.documentElement.classList.add('cert-aberto');
    $('.cert-fechar').focus({ preventScroll: true });
  };

  const fechar = () => {
    if (!dialogo.open || dialogo.classList.contains('fechando')) return;
    const terminar = () => {
      dialogo.classList.remove('fechando');
      dialogo.close();
    };
    if (reduz.matches) return terminar();
    // volta para a linha do certificado que está aberto agora (pode ter mudado nas setas)
    origem = links[atual]?.closest('li') || origem;
    if (origem) posicionar(origem);
    dialogo.classList.add('fechando');
    dialogo.addEventListener('animationend', terminar, { once: true });
    setTimeout(() => dialogo.open && terminar(), 500);
  };

  secao.addEventListener('click', (e) => {
    const a = e.target.closest('a.cert-ver');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    abrir(a);
  });

  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo) return fechar();
    const passo = e.target.closest('.cert-passo');
    if (passo) mostrar(atual + Number(passo.dataset.passo));
  });
  $('.cert-fechar').addEventListener('click', fechar);
  dialogo.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
  dialogo.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(atual + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(atual - 1); }
  });
  dialogo.addEventListener('close', () => {
    document.documentElement.classList.remove('cert-aberto');
    // devolve o foco para o curso aberto, abrindo o grupo dele se a seta mudou de grupo
    const a = links[atual];
    const det = a?.closest('details');
    if (det && !det.open) det.open = true;
    a?.focus({ preventScroll: true });
  });
}
