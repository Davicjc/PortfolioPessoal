// Café: Pix com valor no QR, cripto no verso da comanda e a xícara 3D (cafe3d.js, carregada depois).
import { pixPayload, qrSvg } from './qr.js';

const raiz = document.querySelector('.cafe');
const pix = JSON.parse(raiz.dataset.pix);
const carteiras = JSON.parse(raiz.dataset.carteiras);
const $ = (s) => raiz.querySelector(s);
const $$ = (s) => [...raiz.querySelectorAll(s)];

const doses = $$('input[name="dose"]');
const redes = $$('input[name="rede"]');
const outro = $('#c-outro');
const frente = $('.frente'), verso = $('.verso');
const S = { modo: 'pix', valor: 0, rede: 'sol', btc: 'btc' };
let cena = null, payload = '';

const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const lerValor = (s) => {
  const n = Number(String(s || '').replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 && n < 1e5 ? Math.round(n * 100) / 100 : 0;
};
const doseAtual = () => doses.find((d) => d.checked);
const vasilha = (v) => (v <= 10 ? 0 : v <= 22 ? 1 : v <= 45 ? 2 : 3);

// ---------- Pix ----------
function atualizarPix() {
  const d = doseAtual();
  const v = d ? Number(d.value) : S.valor;
  payload = pixPayload({ ...pix, valor: v, txid: pix.txid || '***' });
  $('[data-qr]').innerHTML = qrSvg(payload, { rotulo: v ? `QR Code do Pix de ${brl(v)}` : 'QR Code do Pix', escuro: '#1f1c17' });
  $('[data-item]').textContent = d ? `1× ${d.dataset.nome}` : '1× Café livre';
  $('[data-preco]').textContent = v ? brl(v) : 'a definir';
  $('[data-valor-qr]').textContent = v ? brl(v) : 'Valor livre';
  frente.querySelector('.comanda-ok').textContent = '';
  const vaso = vasilha(v || 15);
  if (vaso !== S.vaso) { S.vaso = vaso; cena?.dose(vaso); }
}
doses.forEach((d) => d.addEventListener('change', () => { outro.value = ''; S.valor = 0; atualizarPix(); }));
outro.addEventListener('input', () => {
  const v = lerValor(outro.value);
  if (v) { doses.forEach((d) => (d.checked = false)); S.valor = v; atualizarPix(); }
  else if (!doseAtual()) { S.valor = 0; atualizarPix(); }
});
outro.addEventListener('blur', () => { if (!lerValor(outro.value) && !doseAtual()) { doses[1].checked = true; atualizarPix(); } });

// ---------- cripto ----------
const carteira = () => carteiras[S.rede === 'btc' ? S.btc : S.rede];
function atualizarCripto() {
  const c = carteira();
  $('[data-rede-nome]').textContent = c.nome;
  $('[data-qr-cripto]').innerHTML = qrSvg(c.uri + c.endereco, { rotulo: `QR Code da carteira ${c.nome}`, escuro: '#1f1c17' });
  $('[data-endereco]').textContent = c.endereco;
  $('[data-aviso]').textContent = c.aviso + (c.redes ? ` Redes: ${c.redes.join(', ')}.` : '');
  $('.comanda-btc').hidden = S.rede !== 'btc';
  $$('[data-btc]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.btc === S.btc)));
  verso.querySelector('.comanda-ok').textContent = '';
  cena?.rede(S.rede);
}
function escolherRede(id) {
  S.rede = id;
  redes.forEach((r) => (r.checked = r.value === id));
  atualizarCripto();
}
redes.forEach((r) => r.addEventListener('change', () => escolherRede(r.value)));
$$('[data-btc]').forEach((b) => b.addEventListener('click', () => { S.btc = b.dataset.btc; atualizarCripto(); }));

// ---------- modo ----------
function modo(m, foco) {
  S.modo = m;
  raiz.dataset.modo = m;
  $$('[data-modo]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
  $$('[data-painel]').forEach((p) => (p.hidden = p.dataset.painel !== m));
  frente.inert = m !== 'pix';
  verso.inert = m !== 'cripto';
  cena?.modo(m);
  if (foco) (m === 'pix' ? doseAtual() || outro : redes.find((r) => r.checked))?.focus();
  history.replaceState(null, '', m === 'cripto' ? '#cripto' : location.pathname);
}
$$('.cafe-modos [data-modo]').forEach((b) => b.addEventListener('click', () => modo(b.dataset.modo)));

// ---------- copiar (e a moeda cai no café) ----------
async function copiar(texto, botao, aviso, msg) {
  try { await navigator.clipboard.writeText(texto); }
  catch {
    const t = document.createElement('textarea'); t.value = texto; document.body.append(t); t.select();
    document.execCommand('copy'); t.remove();
  }
  const antes = botao.dataset.rotulo || (botao.dataset.rotulo = botao.textContent);
  botao.textContent = 'Copiado!';
  botao.classList.add('feito');
  aviso.textContent = msg;
  clearTimeout(botao._t);
  botao._t = setTimeout(() => { botao.textContent = antes; botao.classList.remove('feito'); }, 1800);
  cena?.moeda();
}
$('[data-copiar]').addEventListener('click', (e) => copiar(payload, e.currentTarget, frente.querySelector('.comanda-ok'), 'Agora é só colar no app do banco, em Pix copia e cola. Obrigado!'));
$('[data-copiar-cripto]').addEventListener('click', (e) => copiar(carteira().endereco, e.currentTarget, verso.querySelector('.comanda-ok'), 'Confira a rede na carteira antes de enviar. Obrigado!'));

// ---------- hora da comanda ----------
const hora = $('[data-hora]');
const relogio = () => { hora.textContent = new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' ·'); };
relogio(); setInterval(relogio, 20000);

// ---------- começo ----------
atualizarPix();
atualizarCripto();
if (location.hash === '#cripto') modo('cripto');

const lugar = $('.cafe-3d');
const carregar = () => import(`./cafe3d.js?v=${raiz.dataset.v3d}`).then((m) => {
  cena = m.iniciar(lugar, { dose: vasilha(Number(doseAtual()?.value || S.valor || 15)), modo: S.modo, rede: S.rede, aoRede: escolherRede });
  if (!cena) raiz.classList.add('sem-3d');
  else raiz.classList.add('com-3d');
}).catch(() => raiz.classList.add('sem-3d'));
if (document.readyState === 'complete') carregar(); else addEventListener('load', carregar, { once: true });
