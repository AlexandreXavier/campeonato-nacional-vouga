# Notícias editáveis

Status: ready-for-agent
Fase: 4
Blocked by: 07

## O quê

As **Notícias** passam de `site.ts` para o Convex. Cada uma tem slug, data, imagem de capa, categoria, título, resumo e corpo (parágrafos) em PT (obrigatório) e EN (opcional), e pode estar ligada a um Evento. `/noticias`, `/noticias/[slug]` e as Últimas Notícias da página inicial passam a ler do Convex.

## Critérios de aceitação

- [ ] Um Organizador consegue criar, editar, despublicar e remover Notícias, e escolher a imagem.
- [ ] Os slugs existentes continuam a funcionar, e um slug inexistente mostra a 404.
- [ ] Quando falta o EN, o site em inglês mostra o PT.
- [ ] Com as notícias atuais de `site.ts` carregadas no Convex, a comparação da tarefa 01 dá diferença zero.
