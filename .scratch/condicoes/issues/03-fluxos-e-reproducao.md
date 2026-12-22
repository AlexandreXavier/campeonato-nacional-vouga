# Vento, corrente, ondas e reprodução temporal

Status: ready-for-agent
Fase: 3
Blocked by: 02

[Especificação de Condições](../spec.md)

## O quê

Adaptar a leitura dos campos meteorológicos, as escalas e a animação WebGL. Usar os dados locais da referência apenas em desenvolvimento e testes. Preparar a substituição dos campos sem recriar a página.

## Critérios de aceitação

- [ ] Alternar entre Vento, Corrente, Ondas e desligado, independentemente das camadas cartográficas. Comparar valores, unidades, cores e direção com a referência em pontos e horas conhecidos.
- [x] Distinguir a direção de onde vêm o vento e as ondas da direção para onde vai a corrente. Confirmar que uma amostra ausente não é representada como zero.
- [x] Verificar a ausência de corrente e ondas dentro da Ria e na Barra e a cobertura ao largo. Manter a legenda do fluxo selecionado.
- [ ] Arrastar a linha temporal, reproduzir, pausar e regressar a Agora. Testar os extremos de 24 horas passadas e 72 horas futuras. Sincronizar hora, mapa, leitura central e legenda.
- [x] Testar movimento reduzido e dispositivos limitados com representação estática do vento. Se o mapa falhar, preservar a consulta numérica. Simular a perda e recuperação do contexto gráfico.
- [ ] Sem rede, preservar as zonas carregadas, indicar a desconexão e recuperar os recursos em falta ao voltar a ter rede. Verificar que entradas e saídas repetidas da página libertam recursos.


## Comments

22/12/2026 · [Resultados e limites da validação](../validacao.md). Os critérios com verificação parcial continuam em aberto.
