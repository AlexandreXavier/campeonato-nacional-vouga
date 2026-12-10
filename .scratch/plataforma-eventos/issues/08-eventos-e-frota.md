# Eventos e Frota no Convex

Status: ready-for-agent
Fase: 3
Blocked by: 07

## O quê

Guardar no Convex os **Eventos** e a **Frota**:
- Cada **Evento** tem nome, ano, **Clube organizador**, local, datas, **Período de inscrições** e número mínimo e máximo de **Tripulantes**.
- A **Frota** é carregada com os 19 barcos de `site.ts`.
- O Nacional 2027 é criado com os valores atuais de `EVENT`.
- `/inscricoes` passa a ler do Evento se as inscrições estão abertas, em vez de usar `EVENT.entriesUrl`.

## Critérios de aceitação

- [ ] Com o Período de inscrições por definir ou ainda não aberto, `/inscricoes` mostra "Inscrições abrem em breve" com o email, exatamente como hoje (diferença zero).
- [ ] Com o Período de inscrições aberto, `/inscricoes` mostra "Inscrições abertas", e o botão leva ao formulário (tarefa 09), passando pelo login se for preciso.
- [ ] Um Organizador consegue definir o Período de inscrições e o número mínimo e máximo de Tripulantes do Nacional 2027 em `/admin`.
- [ ] Um Organizador consegue consultar a Frota e acrescentar barcos.
- [ ] O Número de vela é único na Frota.
