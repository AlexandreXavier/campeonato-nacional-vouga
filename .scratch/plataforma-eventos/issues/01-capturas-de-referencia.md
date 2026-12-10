# Capturas de ecrã de referência do site atual

Status: resolved
Fase: 1
Blocked by: —

## O quê

Um script que tira capturas de ecrã de página inteira de todas as rotas públicas em 375, 768 e 1440 px de largura, em PT e em EN. As capturas do site atual (Vite) ficam guardadas como referência, e o mesmo script compara uma nova execução com essa referência, píxel a píxel.

Rotas: `/`, `/campeonato`, `/programa`, `/frota`, `/informacao-velejadores`, `/faq`, `/sede`, `/logistica`, `/alojamento`, `/noticias`, `/noticias/<cada slug de site.ts>`, `/galeria`, `/parceiros`, `/contacto`, `/patrocinio`, `/inscricoes`, `/documentos`, `/resultados` e uma rota inexistente (404). Inclui também o menu móvel aberto em 375 px.

## Critérios de aceitação

- [x] Um comando tira as capturas e outro compara-as, e a comparação indica quais rotas, larguras e idiomas diferem.
- [x] A contagem decrescente, as animações e o carregamento das imagens são fixados, para que duas execuções seguidas sobre o mesmo site deem diferença zero.
- [x] As capturas de referência do site Vite atual ficam em `visual/baseline` (fora do git, ~90 MB) e regeneram-se a partir da tag `site-vite` (ver README, "Comparação visual").
- [x] Ver [ADR 0003](../../../docs/adr/0003-paginas-publicas-intocaveis.md).

## Answer

`scripts/visual.mjs` (`npm run visual:capture` / `npm run visual:compare`): 130 capturas, ou seja, 21 rotas × 3 larguras × 2 idiomas, mais o menu móvel em 375 e 768 px. A comparação usa pixelmatch com `threshold: 0` e `includeAA: true`, portanto qualquer píxel diferente conta.

A estabilidade foi o que deu mais trabalho. Com vários contextos em paralelo no mesmo Chromium, o texto em Inter (fonte variável) era rasterizado de forma ligeiramente diferente de execução para execução: invisível a olho nu, mas até 125 níveis de diferença nas bordas das letras. Corrigi com um browser por combinação de idioma e largura, sem GPU, sem suavização subpíxel e em sRGB. Depois disso, três execuções seguidas deram diferença zero contra a referência. Também ficam fixos a hora (2026-12-10 12:00 UTC), o movimento reduzido, as animações e o carregamento das imagens diferidas.

A tag local `site-vite` aponta para o último commit do site em Vite (8556762).
