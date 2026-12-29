# Regata virtual com Vougas

Status: in-progress

[Versão local, ensaios e limitações conhecidas](validacao.md)

## Decisões da primeira ronda

1. Manter JOGO em `/jogo` e criar REGATA em `/regata`. O visitante configura a competição e acompanha a frota. Os barcos tomam as decisões de navegação.
2. Gerar uma nova disputa a cada simulação. O vento, as decisões táticas e o desempenho das tripulações podem alterar a ordem de chegada.
3. Usar os nomes, números de vela, cores e características disponíveis no registo da frota. Identificar sempre a classificação como virtual e mantê-la fora dos resultados do Nacional.
4. Oferecer condições atuais, previsão para uma data e hora escolhidas e condições personalizadas. Reutilizar os dados de Condições.
5. Sincronizar posições, trajetórias, vento e classificação no mapa 2D e na transmissão 3D. Incluir câmaras de helicóptero, perseguição, a bordo e junto à boia, realização automática, ambiente sonoro e grafismo desportivo.
6. Permitir escolher participantes, número de mangas, percurso e posição das boias. O botão «Simular Regata» inicia uma configuração predefinida sem exigir ajustes.
7. Colocar REGATA junto a JOGO no cabeçalho, com acesso público em português e inglês e a identidade visual do Nacional.

## Decisões da segunda ronda

8. Aplicar a mesma base física a todos os Vougas. As diferenças de desempenho resultam da condução e das condições encontradas durante a disputa. O construtor, o ano e a identidade do barco não dão vantagem.
9. Atribuir aleatoriamente a cada tripulação virtual um perfil tático independente das pessoas reais. A agressiva arrisca na largada e nos cruzamentos. A conservadora privilegia segurança e consistência. A estratega antecipa alterações do vento. A oportunista aproveita erros dos adversários. A equilibrada adapta-se à situação.
10. Incorporar progressivamente vento aparente, rajadas, rondas, variações de intensidade, inclinação, perda de velocidade nas viragens, sombra de vento, distribuição do peso da tripulação, corrente e maré. Identificar os valores simulados quando faltarem medições locais.
11. Aplicar regras simplificadas de prioridade, cruzamentos, passagem de balizas, falsas partidas e penalizações. O árbitro virtual explica as decisões.
12. Incluir cinco minutos de pré-largada com sinais sonoros, contagem decrescente, posicionamento tático e possibilidade de falsa partida. Permitir acelerar ou saltar esta fase.
13. Usar por predefinição a Costa Nova, um percurso de barlavento e sotavento, duas voltas e três mangas. Oferecer percursos triangulares e personalizados. Validar as posições das boias para evitar terra e zonas impraticáveis.
14. Usar pontuação baixa, classificação por manga e geral e critérios de desempate. A partir de quatro mangas, permitir o descarte do pior resultado.
15. Iniciar com oito Vougas por predefinição. Permitir escolher entre os 19 barcos disponíveis, incluindo a frota completa, e acompanhar novas entradas na frota.
16. Dar um identificador a cada simulação para repetir exatamente os mesmos acontecimentos, rever decisões táticas e comparar estratégias.

## Decisões da terceira ronda

17. Procurar o realismo das transmissões da America's Cup e do SailGP, com grafismo próprio do Nacional. Representar reflexos, ondulação, velas deformadas pelo vento, tripulações animadas e as margens da Ria.
18. Abrir com uma apresentação da frota a navegar em 3D na Costa Nova e três opções principais. «Simular Regata» inicia a disputa predefinida, «Configurar Regata» permite prepará-la e «Rever Regata» abre uma simulação anterior.
19. Oferecer oito modos de visualização. A realização automática escolhe os planos. O espectador pode optar por helicóptero, drone, perseguição, a bordo, boia, linha de chegada ou câmara livre.
20. Detetar disputas pela liderança, cruzamentos apertados, ultrapassagens, erros táticos, penalizações e chegadas renhidas. Permitir repetições em câmara lenta.
21. Dar ao espectador a possibilidade de mostrar ou ocultar as linhas de largada, chegada e vantagem, as laylines, a identificação dos Vougas, a velocidade em nós, a distância ao líder, a direção e a intensidade do vento, os rastros e a classificação atualizada.
22. Oferecer comentários automáticos em português de Portugal e inglês, com legendas e voz opcional. Basear cada comentário em acontecimentos efetivos da simulação.
23. Na análise tática, comparar dois ou mais Vougas por trajetória, velocidade, ângulo ao vento, distância percorrida, número de viragens e ganhos ou perdas em cada perna.
24. Permitir pausar, recuar, avançar, saltar para momentos importantes e reproduzir a 0,25×, 0,5×, 1×, 2×, 5×, 10×, 30× e 60×.
25. Adaptar a qualidade gráfica à capacidade do dispositivo. Disponibilizar o mapa 2D quando a transmissão 3D não for fluida.
26. Incluir um modo de televisão para projeção no clube e em eventos, com ecrã inteiro, controlos ocultos, realização automática e reprodução contínua das mangas.

## Decisões da quarta ronda

27. Configurar o percurso no mapa. Arrastar balizas, definir as linhas de largada e chegada, alterar distâncias e orientar automaticamente o percurso pelo vento.
28. Disponibilizar percursos de barlavento e sotavento, triangular olímpico, trapezoidal, costeiro na Ria e personalizado.
29. Permitir escolher ICON-EU, ECMWF, UKMO, ARPEGE ou GFS e uma hora entre as 24 horas anteriores e as 72 seguintes, de acordo com os dados disponíveis em Condições.
30. Oferecer calmaria (2–5 nós), brisa ligeira (5–10 nós), nortada (12–20 nós), nortada forte (20–28 nós), vento instável de direção e intensidade variáveis e um cenário personalizado. Identificar a corrente simulada onde faltarem dados locais adequados.
31. Guardar automaticamente as últimas dez simulações no dispositivo sem exigir login. Disponibilizar uma biblioteca pessoal sincronizada através do Convex para utilizadores autenticados.
32. Atribuir uma ligação própria a cada regata partilhada. Ao abrir a ligação, reproduzir a mesma competição com as condições meteorológicas originais, mesmo que a previsão tenha mudado.
33. Gerar resumos televisivos de 30 segundos, um minuto ou três minutos. Destacar a largada, ultrapassagens, incidentes, chegada e classificação final, de acordo com os acontecimentos de cada simulação.
34. Exportar vídeo MP4 em 720p e 1080p conforme a capacidade do dispositivo, em formato horizontal, vertical e quadrado. Permitir guardar imagens PNG da transmissão e da classificação final. Usar a identidade do Nacional e identificar a regata como virtual.
35. No treino tático, repetir a disputa com as mesmas condições iniciais, alterar a estratégia de um Vouga e comparar o resultado com a simulação original.
36. Manter o acesso gratuito. Privilegiar o processamento no dispositivo e a infraestrutura existente. Obter aprovação antes de contratar serviços ou aumentar custos.

## Decisões da quinta ronda

37. Partilhar a geometria do Vouga com o Jogo, incluindo casco, convés, aparelho, velas e animações da tripulação.
38. Identificar cada barco por nome, número de vela, construção, ano, cores do casco e do convés, acabamento e fotografias de referência disponíveis. Assinalar os elementos provisórios.
39. Animar figuras genéricas coordenadas nas manobras, no ajuste das escotas, na distribuição do peso e nas reações às rajadas. Mostrar os movimentos do timoneiro.
40. Reproduzir a Costa Nova e a Ria com a cartografia georreferenciada do SAIL. Acrescentar progressivamente palheiros, pontões, clubes, moliceiros, marinas e o Farol da Barra.
41. Ajustar sol, sombras, nebulosidade, reflexos, visibilidade e ondulação à hora e às condições.
42. Controlar em separado comentador e ambiente. Incluir vento, água, velas, escotas, sinais de largada e sons distantes da Ria.
43. Passar o vento de Condições para Regata e permitir consultar o mapa a partir da simulação. Disponibilizar o percurso para treino ao leme no Jogo e um regresso à transmissão.
44. Preparar uma representação temporal independente da origem das posições para futura reprodução GPS, GPX e em direto. A ingestão real fica para uma fase posterior.
45. Trabalhar no branch `regata` segundo as nove fases seguintes.
46. Implementar e testar autonomamente em desenvolvimento, incluindo Firefox e os restantes navegadores disponíveis. A produção exige nova aprovação e não se contratam serviços pagos.

## Fases

1. [Separador REGATA em PT e EN, apresentação da frota e três ações principais.](issues/01-interface.md)
2. [Motor determinístico, perfis, pontuação, identidade da frota e repetição.](issues/02-frota.md)
3. [Mapa 2D, editor georreferenciado de percursos, balizas e linhas.](issues/03-mapa.md)
4. [Cenários, meteorologia de Condições, vento aparente, maré, prioridades e manobras.](issues/04-fisica.md)
5. [Modelo comum, margens, iluminação, oito modos de câmara e qualidade adaptativa.](issues/05-transmissao.md)
6. [Realização, grafismos, som, comentador, tempo e modo de projeção.](issues/06-realizacao.md)
7. [Análise, treino, repetição local, biblioteca pessoal e ligações partilhadas.](issues/07-biblioteca.md)
8. [Imagens, MP4 e resumos com identificação da simulação.](issues/08-exportacao.md)
9. [Compilação, ensaios do motor e dos navegadores, ecrãs móveis e recuperação sem 3D.](issues/09-validacao.md)

## Ponto de partida

O exemplo do SAIL na Costa Nova reproduz três mangas já calculadas, com oito barcos fictícios e duas voltas por manga. O gerador usa velocidades estimadas a partir de um desenho do Vouga e condições históricas. Os incidentes da segunda e terceira mangas estão predeterminados. Os testes validam os percursos selecionados para o exemplo.

A frota atual do site fornece 19 barcos com nome, número de vela, construtor e, quando conhecido, ano. O registo não inclui cores nem velocidades individuais. O Jogo atribui cores por convenção visual. O Jogo e o SAIL usam geometria derivada do desenho do Vouga e animam as velas e a tripulação. A fonte de corrente de Condições não cobre o interior da Ria.

Ver o [glossário](../../GLOSSARY.md), a [decisão sobre REGATA](../../docs/adr/0007-regata-virtual.md), a [reprodução de regatas guardadas](../../docs/adr/0008-reproducao-de-regatas-virtuais.md) e a [integração de Condições](../../docs/adr/0005-integracao-e-atualizacao-das-condicoes.md).
