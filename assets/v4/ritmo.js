// Regulador de desempenho das animações do topo.
// Mede o tempo real entre quadros; se o aparelho não acompanha, desce um degrau por vez
// (nunca sobe de volta, para não ficar oscilando). Em máquina boa fica no 0 e nada muda.
//  0 tudo cheio · 1 estilhaços em resolução menor · 2 estilhaços a 30 fps
//  3 estilhaços em meia resolução e rosto a 30 fps · 4 estilhaços parados
const ouvintes = new Set();
const fraco = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
export const aparelhoFraco = fraco;
export let nivel = fraco ? 2 : 0;

export function aoMudar(fn) { ouvintes.add(fn); fn(nivel); }

// janela de ~2 s: se mais de 8% dos quadros passam de 25 ms (engasgo visível), desce um degrau
let ultimo = 0, quadros = 0, engasgos = 0, inicio = performance.now(), ativo = true;
function descer(alvo) {
  nivel = Math.min(4, alvo);
  ouvintes.forEach((fn) => fn(nivel));
  if (nivel === 4) ativo = false;
}
export function forcar(n) { descer(n); } // para testes no console
function medir(agora) {
  if (!ativo) return;
  requestAnimationFrame(medir);
  const dt = ultimo ? agora - ultimo : 16.7;
  ultimo = agora;
  // ignora a entrada (shaders compilando) e saltos de aba escondida
  if (agora - inicio < 3500 || dt > 250 || document.hidden) return;
  quadros++;
  if (dt > 25) engasgos++;
  if (quadros >= 120) {
    if (engasgos / quadros > 0.08) { descer(nivel + 1); inicio = agora - 2500; } // 1 s para assentar
    quadros = 0; engasgos = 0;
  }
}
requestAnimationFrame(medir);
// fora da tela ninguém desenha: não faz sentido medir
document.addEventListener('visibilitychange', () => { ultimo = 0; });
