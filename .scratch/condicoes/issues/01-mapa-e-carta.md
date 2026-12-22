# Mapa da Ria e carta náutica

Status: ready-for-agent
Fase: 1
Blocked by: —

[Especificação de Condições](../spec.md)

## O quê

Criar a rota pública `/condicoes` no branch `condicoes`. Portar o motor de `site/src/map` e os recursos necessários de `site/public/map` da referência indicada na especificação. Separar o mapa do código de regatas, da interface capturada e das dependências específicas do Vite. Definir o enquadramento inicial da Costa Nova de forma a poder variá-lo por Evento.

## Critérios de aceitação

- [ ] Registar as funções meteorológicas operacionais da referência e os casos de comparação para a tarefa 07. Inventariar a origem, os créditos e as condições de uso de cada recurso cartográfico antes de o distribuir.
- [x] Abrir a rota diretamente sem sessão em desenvolvimento e na pré-visualização da Vercel. A aplicação funciona sem acesso ao projeto SAIL nem a caminhos absolutos da máquina de desenvolvimento.
- [ ] Verificar a costa, canais, relevo, carta, sondas, bancos, linha de segurança, luzes e marcas em diferentes ampliações. Assinalar zonas sem levantamento e manter visíveis as atribuições e «Não serve para navegação».
- [ ] Confirmar que os mapas PMTiles funcionam com pedidos parciais em pré-visualização. Testar deslocação, ampliação, redimensionamento, saída da rota e regresso sem duplicar o mapa.
- [x] Carregar o motor e os recursos cartográficos apenas nesta rota. Um dispositivo sem suporte gráfico recebe uma explicação e pode usar o resto da página.
- [x] Validar o build e documentar como reproduzir a consulta. Manter a navegação de produção intacta.


## Comments

22/12/2026 · [Resultados e limites da validação](../validacao.md). Os critérios com verificação parcial continuam em aberto.
