// Fundo animado do topo da home: Aero Shards (React Bits), carregado só onde há WebGPU e movimento liberado.
// Sem WebGPU, com "reduzir movimento" ou se der erro, o topo fica no verde liso de sempre.
// O regulador (ritmo.js) baixa resolução/quadros se o aparelho não acompanhar.
import { aoMudar, aparelhoFraco } from './ritmo.js';

const fundo = document.querySelector('.hero-fundo');
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (fundo && 'gpu' in navigator && !reduz) {
  const celular = matchMedia('(max-width: 820px)').matches;
  const sair = () => fundo.remove();
  import('./aero-shards.js')
    .then(({ montarAeroShards }) => {
      const { settings } = montarAeroShards(fundo, {
        shardColor: '#1E7B48',
        accentColor: '#46E08C',
        backgroundColor: 'transparent',
        lightMode: true,
        placement: 'right',
        material: 'glass',
        count: celular || aparelhoFraco ? 450 : 1300,
        depthOfField: 0.75,
        glow: 0.3,
        grain: 0.04,
        vignette: 0,
        markers: 'plus',
        mouseInteraction: true,
        pulseOnClick: true,
        holdToGather: true,
        parallax: 0.5,
        // vidro desfocado: acima de 1x a diferença não aparece e o custo dobra
        dpr: 1,
        onError: sair,
      });
      aoMudar((nivel) => {
        const s = settings.current;
        s.dpr = [1, 0.8, 0.8, 0.6, 0.6][nivel];
        s.maxFps = nivel >= 2 ? 30 : 0;
        s.paused = nivel >= 4;
      });
      fundo.classList.add('ligado');
    })
    .catch(sair);
} else {
  fundo?.remove();
}
