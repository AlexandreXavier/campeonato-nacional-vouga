# Permissão de Organizador e painel /admin

Status: resolved
Fase: 2
Blocked by: 06

## O quê

Uma conta pode ter a permissão de **Organizador**, que cobre todos os Eventos. Na primeira versão, a permissão é dada à mão (consola ou script documentado). `/admin` é um painel vazio com a navegação que as tarefas seguintes vão preencher.

## Critérios de aceitação

- [x] Uma conta sem permissão de Organizador que abre `/admin` vê uma mensagem de acesso negado, sem dados.
- [x] As funções do Convex de Organizador verificam a permissão no servidor, e não só na interface.
- [x] Está documentado como dar e retirar a permissão de Organizador.
- [x] Um Organizador também pode submeter Inscrições como Responsável.

## Answer

- A permissão está na tabela `organizadores` do Convex, ligada ao email verificado da conta. Escolhi o Convex em vez dos metadados do Clerk porque a verificação tem de acontecer onde estão os dados, e assim a permissão pode ser dada antes de a pessoa entrar pela primeira vez.
- `convex/permissoes.ts` tem `exigirOrganizador(ctx)`, que lança `ConvexError({ codigo: 'SEM_PERMISSAO' })`. As funções de Organizador das próximas tarefas devem chamá-la primeiro. `organizadores.listar` já a usa.
- Dar e retirar a permissão: `npx convex run [--prod] organizadores:conceder|retirar '{"email":"…"}'`, documentado no README.
- `/admin`: quem não é Organizador vê "Esta conta não é de Organizador", só com o próprio email. Um Organizador vê as seis secções das próximas tarefas (marcadas "Em breve" até existirem) e a lista de Organizadores.
- Ser Organizador não impede nada: a permissão só acrescenta acesso. A tarefa 09 não deve pô-la como condição para submeter.
- Testes: `npm test` (convex-test) cobre sem sessão, conta sem permissão, Organizador (sem distinguir maiúsculas), email não verificado, e conceder/retirar. Também testado no browser: recusado, conceder (o painel aparece sem recarregar) e retirar (volta a recusar).
