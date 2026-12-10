# Formulário de inscrição

Status: ready-for-agent
Fase: 3
Blocked by: 08

## O quê

O **Responsável da inscrição**, com sessão iniciada, submete uma **Inscrição** no Nacional 2027:
- Escolhe o **Barco** da **Frota** ou indica "Barco não listado" (nome e Número de vela).
- Indica a **Tripulação**: nome, licença FPV e clube de cada Tripulante, com exatamente um **Timoneiro**.
- Aceita o consentimento RGPD.

O Responsável pode não ser Tripulante. A página é nova, mas segue o sistema visual do site.

## Critérios de aceitação

- [ ] Uma Inscrição submetida fica **Submetida**.
- [ ] É recusada, com mensagem clara em PT e EN, quando:
  - O Período de inscrições está fechado.
  - O Barco já tem Inscrição neste Evento.
  - Um Tripulante, identificado pela licença FPV, já está noutro Barco neste Evento.
  - O número de Tripulantes está fora do mínimo ou do máximo.
  - Não há exatamente um Timoneiro.
  - O consentimento RGPD não foi aceite.
- [ ] Todas as regras são verificadas no servidor (Convex), e não só no formulário.
- [ ] Um "Barco não listado" cria um pedido para entrar na Frota, e a Inscrição fica à espera dele (tarefa 11).
- [ ] O consentimento tem ligação para a política de privacidade da APCV (`LEGAL.privacy`).
