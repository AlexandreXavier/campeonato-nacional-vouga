# Previsão, estações, marés e avisos

Status: ready-for-agent
Fase: 5
Blocked by: 04

[Especificação de Condições](../spec.md)

## O quê

Ligar o mapa e os painéis aos dados atualizados. Distinguir as estimativas no centro visível das observações nos locais das estações.

## Critérios de aceitação

- [ ] Confirmar que o mapa abre em ICON-EU e que os cinco modelos alteram efetivamente o campo de vento, a fonte e a previsão. Comparar valores com os dados de origem para cada modelo no mesmo local e instante.
- [x] Mover o centro da Costa Nova para São Jacinto e regressar ao campo de regatas. Confirmar a mudança da previsão sem deslocar as estações ou atribuir a maré da Barra a outro local.
- [ ] Verificar todos os campos do resumo e da grelha de 72 horas, o histórico de 24 horas, a comparação de modelos, os gráficos e as fichas de estação e boia. Preservar a distinção entre medições e estimativas, incluindo no histórico.
- [x] Apresentar a maré na Barra com altura, fase, próxima preia-mar e referência vertical. Identificar o local das ondas ao largo e a distância das estações afastadas. Cobrir os casos de dados em falta, atrasados e expirados.
- [x] Com avisos simultâneos do IPMA para Aveiro, destacar o ativo mais grave, contar os restantes e permitir consultar todos os ativos e previstos, validade e fonte. Testar avisos futuros, expirados e indisponibilidade da fonte. Manter a faixa ativa em ecrã inteiro.
- [ ] Validar datas e horas de Portugal continental em PT e EN, incluindo mudanças da hora legal e um dispositivo noutro fuso. Testar consulta de tabelas, gráficos e estações sem WebGL.


## Comments

22/12/2026 · [Resultados e limites da validação](../validacao.md). Os critérios com verificação parcial continuam em aberto.
