# Documentos oficiais e Resultados editáveis

Status: ready-for-agent
Fase: 4
Blocked by: 08

## O quê

Os **Documentos oficiais** e os **Resultados** passam de `site.ts` para o Convex e ficam ligados a um Evento. Cada um tem título em PT (obrigatório) e EN (opcional) e um PDF carregado no painel. `/documentos` e `/resultados` passam a ler do Convex.

## Critérios de aceitação

- [ ] Um Organizador consegue acrescentar, editar, reordenar e remover documentos e resultados, e carregar PDFs.
- [ ] Um documento ainda sem PDF aparece como hoje, sem link.
- [ ] Quando falta o EN, o site em inglês mostra o título em PT.
- [ ] Com os mesmos dados de `site.ts` carregados no Convex, a comparação da tarefa 01 dá diferença zero.
