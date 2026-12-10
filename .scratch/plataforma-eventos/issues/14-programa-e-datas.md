# Programa e datas do Evento editáveis

Status: ready-for-agent
Fase: 4
Blocked by: 08

## O quê

O **Programa** do Nacional 2027 e as datas e local do Evento (`EVENT.start`, `dates`, `startLabel`, `place`, `venue`) passam a ser editados em `/admin`. A página inicial (hero, contagem decrescente, secção de programa), o cabeçalho, o rodapé e `/programa` passam a ler do Convex.

## Critérios de aceitação

- [ ] Um Organizador consegue editar as datas e o local, e acrescentar, editar, reordenar e remover itens do Programa (dia, hora opcional, tipo, título PT/EN).
- [ ] Ao definir a data de início, a contagem decrescente aparece. Sem data, fica escondida, como hoje.
- [ ] Quando falta o EN, o site em inglês mostra o PT.
- [ ] Com os mesmos dados de `site.ts`, a comparação da tarefa 01 dá diferença zero.
