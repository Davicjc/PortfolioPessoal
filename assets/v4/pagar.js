// Pix com QR Code gerado no navegador (café e pagamento de proposta). Usa o mesmo módulo do build.
import { pixPayload, qrSvg } from './qr.js';

const caixa = document.querySelector('.pagar');
const pix = JSON.parse(caixa.dataset.pix);
const alvoQr = caixa.querySelector('[data-qr]');
const alvoValor = caixa.querySelector('[data-valor-qr]');
const aviso = caixa.querySelector('.copiado');
const prefixo = caixa.dataset.txidPrefixo || '';
let payload = '';

const lerValor = (s) => {
  const n = Number(String(s || '').replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) / 100 : 0;
};
const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function atualizar(valor, txid) {
  payload = pixPayload({ ...pix, valor, txid: txid || pix.txid || '***' });
  alvoQr.innerHTML = qrSvg(payload, { rotulo: valor ? `QR Code do Pix de ${brl(valor)}` : 'QR Code do Pix', escuro: '#1f1c17' });
  alvoValor.textContent = valor ? brl(valor) : 'Valor livre';
  if (aviso) aviso.textContent = '';
}

// café: doses + outro valor
const doses = caixa.querySelectorAll('input[name="dose"]');
const outro = document.getElementById('c-outro');
if (doses.length) {
  const dose = () => Number(caixa.querySelector('input[name="dose"]:checked')?.value || 0);
  doses.forEach((d) => d.addEventListener('change', () => { if (outro) outro.value = ''; atualizar(dose()); }));
  outro?.addEventListener('input', () => {
    const v = lerValor(outro.value);
    if (v) doses.forEach((d) => (d.checked = false));
    atualizar(v || dose());
  });
  atualizar(dose());
}

// proposta: valor + número
const valorProp = document.getElementById('p-valor');
const codigo = document.getElementById('p-codigo');
if (valorProp) {
  const tx = () => { const c = (codigo.value || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase(); return c ? prefixo + c : '***'; };
  const muda = () => atualizar(lerValor(valorProp.value), tx());
  valorProp.addEventListener('input', muda);
  codigo.addEventListener('input', muda);
  muda();
}

async function copiar(texto, botao) {
  try { await navigator.clipboard.writeText(texto); }
  catch {
    const t = document.createElement('textarea'); t.value = texto; document.body.append(t); t.select();
    document.execCommand('copy'); t.remove();
  }
  const antes = botao.textContent;
  botao.textContent = 'Copiado!';
  setTimeout(() => (botao.textContent = antes), 1800);
}
caixa.querySelector('[data-copiar]')?.addEventListener('click', (e) => {
  copiar(payload, e.currentTarget);
  if (aviso) aviso.textContent = 'Agora é só colar no app do banco, na opção Pix copia e cola.';
});
document.querySelectorAll('[data-copiar-texto]').forEach((b) => b.addEventListener('click', () => copiar(b.dataset.copiarTexto, b)));
