<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/assinatura-davi-castro.svg">
    <img src="brand/assinatura-davi-castro-claro.svg" alt="Davi Castro — desenvolvedor full stack" width="360">
  </picture>
</p>

<p align="center">
  <a href="https://davicjc.com"><b>davicjc.com</b></a> ·
  <a href="https://davicjc.com/en/">English</a> ·
  <a href="https://davicjc.com/Curriculo/">Currículo</a> ·
  <a href="https://davicjc.com/brand/">Manual da marca</a> ·
  <a href="https://orcid.org/0009-0005-8485-455X">ORCID</a>
</p>

<p align="center">
  <img src=".github/readme/preview.png" alt="A home do davicjc.com no computador e no celular: o título “Do primeiro commit ao sistema no ar.” ao lado de uma parede com as telas reais dos sistemas" width="100%">
</p>

Portfólio de **Davi Castro**, desenvolvedor full stack em Uberlândia (MG). O site mostra os sistemas que eu construí e mantenho no ar, com telas reais, a situação de cada projeto e os números que dá para conferir. No topo, uma parede de telas acende quando cada sistema responde ao ping, medido no navegador de quem visita.

## O que tem aqui (v4)

| Página | O que é |
| --- | --- |
| [`/`](https://davicjc.com) | Sobre mim: quem sou, trajetória, depoimentos, escolas e cursos, contribuição open source |
| [`/trabalhos/`](https://davicjc.com/trabalhos/) | Capa de jornal com manchete, o "Pergunte sobre mim" e a galeria dos 31 projetos (grade de 4) |
| `/trabalhos/<id>/` | Matéria de cada projeto: para que serve, o problema, como eu fiz, números, telas |
| [`/contratar/`](https://davicjc.com/contratar/) | Site, sistema e identidade visual, pedido pelo WhatsApp/e-mail, manutenção mensal e Pix de proposta |
| [`/cafe/`](https://davicjc.com/cafe/) | Me paga um café: Pix com QR gerado na hora e cripto |
| [`/Curriculo/`](https://davicjc.com/Curriculo/) · [`/brand/`](https://davicjc.com/brand/) | Currículo e manual da marca (mantidos da v3) |

## Como funciona

Sem painel e sem banco. O conteúdo mora em `conteudo/*.json` e o site é gerado por um script só:

```bash
node tools/v4/build.mjs    # gera index.html, trabalhos/, contratar/, cafe/, 404.html, sitemap.xml e _redirects
python3 -m http.server 8000
```

| Arquivo | O que muda |
| --- | --- |
| `conteudo/sobre.json` | Textos da home, trajetória, depoimentos, certificados, contatos |
| `conteudo/projetos.json` | Os projetos (ordem do arquivo = ordem da galeria; `destaque: true` vira a manchete) |
| `conteudo/perguntas.json` | Respostas do "Pergunte sobre mim" (os projetos e as tecnologias entram sozinhos) |
| `conteudo/servicos.json` | Página Contratar e a chave Pix das propostas |
| `conteudo/cafe.json` | Doses, Pix e carteiras do café |

Estilo em `assets/v4/v4.css`, scripts em `assets/v4/*.js` (o QR/Pix é o `qr.js`, o mesmo no build e no navegador). Os endereços antigos (`/projetos/…`, `/coffee/`, `/pedido/`) redirecionam pelo `_redirects`.

O fundo animado do topo é o [Aero Shards](https://reactbits.dev/backgrounds/aero-shards) do React Bits (MIT + Commons Clause), portado para JS puro em `tools/v4/aero/` e empacotado com a `vgpu@0.3.1` em `assets/v4/aero-shards.js` (`npx esbuild tools/v4/aero/entrada.js --bundle --format=esm --minify --legal-comments=inline --outfile=assets/v4/aero-shards.js`). Usa WebGPU: onde não tem (Firefox, Chrome no Linux sem a flag) ou com "reduzir movimento", o topo fica no verde liso.

## Decisões

- **Conteúdo honesto.** Cargos e datas seguem o ORCID. Todo projeto declara a situação, e projeto parado não some. Telas de sistemas internos usam dados fictícios, gerados rodando o próprio sistema.
- **SEO de verdade num site estático.** Uma URL por página e por língua, `hreflang` nos dois sentidos, JSON-LD (`Person` com ORCID, `SoftwareApplication`, `BreadcrumbList`, `ProfilePage`), sitemap com imagens, `llms.txt` e um card de compartilhamento próprio para cada página.
- **Leve.** Fontes auto-hospedadas em subconjunto latino, imagens WebP com `srcset` de 800 e 1200 px, um CSS e um módulo JS por página.
- **Acessível.** Contraste AA medido em todas as superfícies, foco visível, abas e escolhas que funcionam pelo teclado, e com `prefers-reduced-motion` tudo aparece direto no estado final.

## Estrutura

```
📦 PortfolioPessoal
├── conteudo/        # tudo o que o site diz (JSON)
├── tools/v4/        # build.mjs: gera o site
├── assets/v4/       # CSS, JS e fontes da v4
├── fotos/           # telas dos projetos, minha foto e depoimentos
├── certificados/    # PDFs dos certificados
├── Curriculo/ brand/  # currículo e manual da marca
└── _redirects       # endereços antigos → novos (Cloudflare Pages)
```

## Easter egg

Tem um. A dica está no console do navegador.

## Licença

O código (`tools/`, `assets/js/`, `assets/css/`, `adm/`) está sob a [licença MIT](LICENSE), com crédito de autoria obrigatório: pode estudar e reaproveitar, mantendo o selo visível. A marca (`brand/`), os textos, as fotos, as telas dos projetos, o currículo e os certificados são de Davi Castro, com todos os direitos reservados. As fontes Archivo e IBM Plex usam a SIL Open Font License.

---

<p align="center">Feito e mantido por <a href="https://davicjc.com"><b>Davi Castro</b></a> · 2026</p>
