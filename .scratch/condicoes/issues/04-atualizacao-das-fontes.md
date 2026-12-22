# Recolha e atualização das fontes

Status: needs-info
Fase: 4
Blocked by: 03

[Especificação de Condições](../spec.md)

## O quê

Adaptar a recolha de `tools/aveiro` para gerar dados regionais independentemente da interface. Distribuir os mesmos dados a todos os visitantes e atualizá-los sem recompilar a aplicação. Seguir os intervalos de consulta da [ADR 0005](../../../docs/adr/0005-integracao-e-atualizacao-das-condicoes.md).

## Critérios de aceitação

- [ ] Registar por fonte a cobertura, a frequência real, o custo, os limites de pedidos, a atribuição e as condições de uso e redistribuição, incluindo exportações. Confirmar a elegibilidade do site com patrocinadores para o Open-Meteo e as condições do Instituto Hidrográfico. Assinalar restrições por resolver antes de qualquer publicação. Não contratar serviços sem aprovação.
- [ ] Verificar que o agendamento e o volume dos dados cabem na infraestrutura disponível. Recolher os campos regionais de ICON-EU, ECMWF IFS, UKMO, ARPEGE e GFS, respeitando a resolução e a cobertura de cada um.
- [x] Incluir estações meteorológicas, avisos do IPMA, previsões e observações de maré, ondas, corrente e boias disponíveis. Identificar origem, posição, unidade, hora de observação ou emissão, validade e hora da recolha. Manter a referência vertical de cada altura de maré.
- [x] Eliminar Sylt e Cape Henry dos dados públicos. Só integrar estações privadas com autorização. Validar o pacote antes de substituir os últimos dados válidos e manter credenciais fora do cliente.
- [ ] Definir e testar por fonte os limites de atraso e validade. Simular uma resposta inválida, uma falha e a recuperação. Não renovar a hora de uma medição antiga nem confundir indisponibilidade dos avisos com ausência de avisos.
- [ ] Demonstrar duas recolhas automáticas sucessivas, atualização da página já aberta, recuperação após falha de rede e independência do número de visitantes. Documentar como verificar a última execução e repetir uma recolha.


## Comments

22/12/2026 · [Resultados e limites da validação](../validacao.md). Os critérios com verificação parcial continuam em aberto.
