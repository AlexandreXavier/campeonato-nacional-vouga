# Interface do Nacional e controlos do mapa

Status: ready-for-agent
Fase: 2
Blocked by: 01

[Especificação de Condições](../spec.md)

## O quê

Construir os controlos em React com o cabeçalho, a tipografia, os idiomas e as cores do Nacional. Usar dados identificados como demonstração para testar os painéis enquanto a recolha automática não estiver disponível.

## Critérios de aceitação

- [ ] Em pré-visualização, abrir «Velejadores → Condições» e «Sailors → Conditions» sem sessão. Confirmar cabeçalho sólido, mapa imediatamente visível e mudança de idioma.
- [x] A 1440 px, colocar os seletores à esquerda, o painel recolhível à direita e a linha temporal em baixo. A 375 e 768 px, verificar que o mapa e os controlos cabem no ecrã, nas duas orientações. No telemóvel, testar as três posições do painel por toque e arrasto.
- [ ] Mostrar vento em destaque e os restantes campos do resumo da especificação. Testar teclado, foco visível, rótulos acessíveis, painel expandido e regresso do ecrã inteiro. Manter os avisos acessíveis.
- [x] Testar pesquisa de locais e estações, regresso ao campo de regatas, controlos das cinco camadas, modo Dia inicial e persistência de Noite e Vermelho. Manter legíveis as escalas em cada aparência.
- [ ] Pedir GPS apenas por ação explícita. Verificar a recusa e a concessão, confirmar a posição no mapa e inspecionar pedidos e armazenamento para excluir o envio da leitura GPS e o registo de percursos.
- [x] Disponibilizar os controlos de fluxo, modelos, previsão e partilha para integração nas tarefas seguintes. Manter os controlos sem função fora da versão pública.


## Comments

22/12/2026 · [Resultados e limites da validação](../validacao.md). Os critérios com verificação parcial continuam em aberto.
