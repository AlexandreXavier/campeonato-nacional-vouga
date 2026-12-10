# Painel de inscrições do Organizador

Status: ready-for-agent
Fase: 3
Blocked by: 09

## O quê

Em `/admin`, o Organizador vê as Inscrições de cada Evento (Barco, Responsável, Tripulação, estado) e:
- Aceita ou recusa cada Inscrição.
- Aprova os pedidos de "Barco não listado", o que acrescenta o Barco à Frota.

## Critérios de aceitação

- [ ] Aceitar passa a Inscrição para **Aceite**, e recusar passa-a para **Recusada**. As duas ações são só para Organizadores, verificadas no servidor.
- [ ] Uma Inscrição com Barco não listado só pode ser aceite depois de o Barco ser aprovado e entrar na Frota.
- [ ] A lista pode ser filtrada por estado e exportada em CSV, para uso da organização.
