// /trabalhos/: filtros da galeria. O assistente (Skyhazy) é o botão flutuante de assets/v4/skyhazy.js.

// ---------- filtros ----------
const grade = document.querySelector('.grade');
const botoes = document.querySelectorAll('.filtros button');
let atual = 'todos';
function arrumar() {
  // todos os cartões do mesmo tamanho: a última linha incompleta fica centralizada pelo CSS
  for (const li of grade.children) li.classList.remove('larga-2', 'larga-4');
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
