// /contratar/: monta a mensagem do pedido e abre no WhatsApp ou no e-mail. Nada é gravado em servidor.
const form = document.getElementById('form-pedido');
const erro = document.getElementById('erro-pedido');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const via = e.submitter?.dataset.via || 'whatsapp';
  const d = new FormData(form);
  const tipos = d.getAll('tipo');
  const ideia = (d.get('ideia') || '').trim();
  if (!tipos.length && !ideia) {
    erro.textContent = 'Marque o que você quer fazer ou escreva a ideia.';
    erro.hidden = false;
    return;
  }
  erro.hidden = true;
  const nome = (d.get('nome') || '').trim();
  const linhas = [
    `Oi, Davi! ${nome ? `Sou ${nome}${d.get('empresa') ? `, da ${d.get('empresa').trim()}` : ''}. ` : ''}Vim pelo seu site.`,
    '',
    tipos.length ? `Quero: ${tipos.join(', ')}` : '',
    d.get('marca') ? `Marca: ${d.get('marca')}` : '',
    d.get('prazo') ? `Prazo: ${d.get('prazo')}` : '',
    ideia ? `\nA ideia:\n${ideia}` : '',
  ].filter((l, i) => l !== '' || i === 1);
  const texto = linhas.join('\n').replace(/\n{3,}/g, '\n\n');
  if (via === 'email') {
    const assunto = `Pedido pelo site${tipos.length ? ': ' + tipos.join(', ') : ''}`;
    location.href = `mailto:contato@davicjc.com?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}`;
  } else {
    window.open(`https://wa.me/5534993336186?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  }
});
