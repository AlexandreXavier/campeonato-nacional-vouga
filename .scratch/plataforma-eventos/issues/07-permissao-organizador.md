# Permissão de Organizador e painel /admin

Status: ready-for-agent
Fase: 2
Blocked by: 06

## O quê

Uma conta pode ter a permissão de **Organizador**, que cobre todos os Eventos. Na primeira versão, a permissão é dada à mão (consola ou script documentado). `/admin` é um painel vazio com a navegação que as tarefas seguintes vão preencher.

## Critérios de aceitação

- [ ] Uma conta sem permissão de Organizador que abre `/admin` vê uma mensagem de acesso negado, sem dados.
- [ ] As funções do Convex de Organizador verificam a permissão no servidor, e não só na interface.
- [ ] Está documentado como dar e retirar a permissão de Organizador.
- [ ] Um Organizador também pode submeter Inscrições como Responsável.
