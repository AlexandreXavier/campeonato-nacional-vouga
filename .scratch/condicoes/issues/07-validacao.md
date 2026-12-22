# Validação e preparação da publicação

Status: needs-info
Fase: 7
Blocked by: 06

[Especificação de Condições](../spec.md)

## O quê

Comparar a pré-visualização do branch `condicoes` com a aplicação de referência e com `main`. Registar nesta tarefa as evidências, limitações e eventuais impedimentos à publicação.

## Critérios de aceitação

- [ ] Executar o build e os testes das fases anteriores. Registar o commit e o endereço da pré-visualização na Vercel. Confirmar o acesso sem conta e a navegação em PT e EN.
- [x] Verificar o inventário da tarefa 01 e registar o resultado por função e mapa. Incluir os cinco modelos, as estações, a grelha, os avisos, a reprodução, os modos de aparência e a partilha.
- [x] Testar 375, 768 e 1440 px, toque, teclado, ecrã inteiro, GPS autorizado e recusado, ausência de WebGL, perda de rede, fonte em atraso e recuperação.
- [x] Comparar as páginas existentes com `main` nas três larguras e nos dois idiomas. Usar os scripts de comparação visual do projeto e testar também o submenu aberto. A única exceção é a ligação aprovada na [ADR 0004](../../../docs/adr/0004-condicoes-do-campo-de-regatas.md).
- [x] Comparar pedidos, volume transferido e tempos de carregamento em condições equivalentes. Confirmar que as restantes páginas não carregam o motor, mapas ou dados meteorológicos e investigar qualquer regressão antes da publicação.
- [ ] Verificar dados atualizados automaticamente, ausência de estações de teste, permissões e créditos das fontes e recursos nos mapas e exportações, privacidade do GPS e ausência de custos adicionais sem aprovação.
- [x] Registar se a versão está apta para publicação. Manter a entrada em produção fora desta validação até todos os critérios estarem satisfeitos.


## Comments

22/12/2026 · [Resultados e limites da validação](../validacao.md). Os critérios com verificação parcial continuam em aberto.
