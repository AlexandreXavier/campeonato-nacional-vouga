# Capturas de ecrã de referência do site atual

Status: ready-for-agent
Fase: 1
Blocked by: —

## O quê

Um script que tira capturas de ecrã de página inteira de todas as rotas públicas em 375, 768 e 1440 px de largura, em PT e em EN. As capturas do site atual (Vite) ficam guardadas como referência, e o mesmo script compara uma nova execução com essa referência, píxel a píxel.

Rotas: `/`, `/campeonato`, `/programa`, `/frota`, `/informacao-velejadores`, `/faq`, `/sede`, `/logistica`, `/alojamento`, `/noticias`, `/noticias/<cada slug de site.ts>`, `/galeria`, `/parceiros`, `/contacto`, `/patrocinio`, `/inscricoes`, `/documentos`, `/resultados` e uma rota inexistente (404). Inclui também o menu móvel aberto em 375 px.

## Critérios de aceitação

- [ ] Um comando tira as capturas e outro compara-as, e a comparação indica quais rotas, larguras e idiomas diferem.
- [ ] A contagem decrescente, as animações e o carregamento das imagens são fixados, para que duas execuções seguidas sobre o mesmo site deem diferença zero.
- [ ] As capturas de referência do site Vite atual estão guardadas no repositório, ou num sítio documentado no script.
- [ ] Ver [ADR 0003](../../../docs/adr/0003-paginas-publicas-intocaveis.md).
