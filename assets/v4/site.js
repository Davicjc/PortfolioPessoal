// Comum a todas as páginas: menu do celular, borda do topo ao rolar e entrada suave das seções.
const topo = document.querySelector('.topo');
const botao = document.querySelector('.abrir-menu');
const menu = document.getElementById('menu');

if (botao && menu) {
  const fechar = () => { menu.classList.remove('aberto'); botao.setAttribute('aria-expanded', 'false'); };
  botao.addEventListener('click', () => {
    const abrir = !menu.classList.contains('aberto');
    menu.classList.toggle('aberto', abrir);
    botao.setAttribute('aria-expanded', String(abrir));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.topo nav')) fechar(); });
}

const rolou = () => topo?.classList.toggle('rolou', scrollY > 8);
addEventListener('scroll', rolou, { passive: true });
rolou();

const surgem = document.querySelectorAll('.surge');
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver((itens) => {
    for (const i of itens) if (i.isIntersecting) { i.target.classList.add('visto'); io.unobserve(i.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  surgem.forEach((el) => io.observe(el));
} else {
  surgem.forEach((el) => el.classList.add('visto'));
}

// "O que faz": abrir/fechar todas as áreas de uma vez
document.querySelectorAll('.fn-todas').forEach((b) => {
  const grupos = [...document.querySelectorAll('.fn-grupo')];
  const rotulo = () => { const todas = grupos.every((g) => g.open); b.textContent = todas ? 'Fechar todas' : 'Abrir todas'; b.setAttribute('aria-pressed', String(todas)); };
  b.addEventListener('click', () => { const abrir = !grupos.every((g) => g.open); grupos.forEach((g) => { g.open = abrir; }); rotulo(); });
  grupos.forEach((g) => g.addEventListener('toggle', rotulo));
});
