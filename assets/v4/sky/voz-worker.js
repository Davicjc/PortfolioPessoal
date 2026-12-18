// Voz do Skyhazy fora da thread da página: o Piper (pt_BR faber, voz masculina) carrega e gera o áudio aqui,
// então a página não congela. Mensagens: {id, tipo: 'iniciar' | 'falar', texto} → progresso | pronto | audio | erro.
import { TtsSession } from '../vendor/piper/piper-tts-web.js';

let sessao = null;
const iniciar = () => (sessao ??= TtsSession.create({
  voiceId: 'pt_BR-faber-medium',
  progress: (p) => { if (p?.total) postMessage({ tipo: 'progresso', carregado: p.loaded, total: p.total }); },
}).catch((e) => { sessao = null; throw e; }));

onmessage = async ({ data }) => {
  const { id, tipo, texto } = data || {};
  try {
    const s = await iniciar();
    if (tipo === 'iniciar') { postMessage({ id, tipo: 'pronto' }); return; }
    const wav = await s.predict(texto);
    postMessage({ id, tipo: 'audio', wav });
  } catch (e) {
    postMessage({ id, tipo: 'erro', erro: String(e?.message || e) });
  }
};
