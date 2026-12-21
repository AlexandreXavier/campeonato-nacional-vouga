# Integração nativa do mapa e atualização central das Condições

Em [Condições](0004-condicoes-do-campo-de-regatas.md), reutilizamos o motor MapLibre, a cartografia, as animações WebGL e os cálculos da aplicação de origem dentro do site Next.js. Reconstruímos os controlos em React para manter a navegação, os idiomas e a identidade do Nacional. Um iframe obrigaria a manter uma segunda interface e uma reescrita integral duplicaria o trabalho já feito no mapa.

## Atualização das fontes

Um processo central recolhe e prepara os dados para todos os visitantes. Os intervalos iniciais de consulta dependem da disponibilidade de cada fonte. Consultar uma estação a cada 15 minutos não significa que ela publique uma medição a cada 15 minutos.

| Dados | Intervalo de consulta proposto |
|---|---|
| Estações, avisos do IPMA e marégrafo | 15 minutos |
| Modelos de vento | 1 hora |
| Correntes e ondas | 3 horas |
| Previsão de marés | 1 dia |

Quando uma fonte falha, mantemos os últimos dados válidos com a hora da última atualização e um aviso de atraso. Quando deixam de ser utilizáveis, mostramos «Sem dados». As restantes fontes e o mapa continuam disponíveis.

Nesta fase usamos a infraestrutura existente e não contratamos serviços adicionais. Antes da publicação, é preciso confirmar as condições de utilização e redistribuição de cada fonte, em particular as do Open-Meteo num site com patrocinadores e as do Instituto Hidrográfico. A aprovação desta decisão não confirma a elegibilidade.

## Consulta e partilha

O mapa abre com o ICON-EU. A seleção de ECMWF IFS, UKMO, ARPEGE ou GFS altera o vento no mapa e na previsão. A grelha permite comparar modelos no mesmo ponto e à mesma hora. A aplicação de origem só contém o campo de vento completo do ICON-EU. É necessário obter cobertura espacial para os restantes modelos.

Ao deslocar o mapa da Costa Nova para São Jacinto, o vento e a previsão passam a referir-se ao novo centro visível. O local fica identificado e um botão regressa ao campo de regatas. As observações permanecem nas respetivas estações e a maré da Barra mantém a indicação do local.

Uma ligação partilhada reabre a Vista com o local, a ampliação, a hora, o fluxo e o modelo escolhidos. A exportação em PNG e MP4 inclui formatos adequados ao WhatsApp e às redes sociais, a identidade do Nacional, as fontes e o aviso «Não serve para navegação».

As ligações de Agora acompanham o relógio no momento da abertura. Uma hora explícita identifica um instante fixo, apresentado em hora de Portugal continental. Se o instante ficar fora da janela disponível, a ligação continua a funcionar e avisa que abriu na hora mais próxima.

## Localização e falhas de rede

A localização GPS é opcional e processada no dispositivo a pedido do visitante. Para consultar as condições na sua posição, o dispositivo usa os dados regionais já obtidos, sem enviar a leitura GPS ao servidor nem guardar percursos.

Durante uma falha de rede, a consulta mantém o que já foi carregado e indica que está sem ligação. A atualização recomeça automaticamente quando a ligação regressa. O descarregamento antecipado da região completa fica fora desta entrega.
