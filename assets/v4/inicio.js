// Fundo animado do topo da home: Aero Shards (React Bits), carregado só onde há WebGPU e movimento liberado.
// Sem WebGPU, com "reduzir movimento" ou se der erro, o topo fica no verde liso de sempre.
const fundo = document.querySelector('.hero-fundo');
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (fundo && 'gpu' in navigator && !reduz) {
  const celular = matchMedia('(max-width: 820px)').matches;
  const sair = () => fundo.remove();
  import('./aero-shards.js')
    .then(({ montarAeroShards }) => {
      montarAeroShards(fundo, {
        shardColor: '#1E7B48',
        accentColor: '#46E08C',
        backgroundColor: 'transparent',
        lightMode: true,
        placement: celular ? 'full' : 'right',
        material: 'glass',
        count: celular ? 700 : 1300,
        depthOfField: 0.75,
        glow: 0.3,
        grain: 0.04,
        vignette: 0,
        markers: 'plus',
        mouseInteraction: true,
        pulseOnClick: true,
        holdToGather: true,
        parallax: 0.5,
        dpr: 1.5,
        onError: sair,
      });
      fundo.classList.add('ligado');
    })
    .catch(sair);
} else {
  fundo?.remove();
}
