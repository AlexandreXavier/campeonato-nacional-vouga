# Regata virtual em desenvolvimento

A versão local de 29 de dezembro de 2026 fica no ramo `regata`. A página pública é `/regata`. O Jogo original continua em `/jogo`. Os dados e a classificação da simulação ficam separados dos resultados oficiais.

## Repetir a verificação

Executar no projeto com as dependências instaladas. Para os ensaios de navegador, iniciar `npm start` depois da compilação e executar os comandos de verificação noutro terminal. A porta de desenvolvimento de `npm run dev` é 5273.

```sh
npm run test:regata
npm run test:condicoes
CIRCLE_NODE_TOTAL=2 npm run build
npm start
```

```sh
FLAT=1 WEATHER=1 LANG_SITE=en WIDTH=390 npm run check:regata -- http://localhost:5274
BROWSER=firefox REQUIRE_3D=1 WIDTH=1240 npm run check:regata -- http://localhost:5274
BROWSER=webkit WIDTH=390 npm run check:regata -- http://localhost:5274
BROWSER=firefox VIDEO=1 WIDTH=1440 npm run check:regata -- http://localhost:5274
```

As capturas ficam em `visual/regata` ou no diretório indicado como segundo argumento. O Firefox abre uma janela. O ensaio com WEATHER usa o serviço de Condições e precisa de uma previsão válida. O ensaio com VIDEO exige um codificador H.264 disponível no navegador. Executar um navegador de cada vez em equipamentos com pouca memória livre.

## O que foi verificado

- A compilação local e os testes de TypeScript passaram. Os cinco testes da Regata cobrem validação, velocidades, repetição, táticas, pontuação, descarte, frota de 19, percursos e treino ao leme. Passaram os seis testes de Condições.
- O Chromium a 390 px em inglês, com WebGL desligado, abriu o mapa 2D. Foi possível configurar e simular uma prova com quatro barcos, analisar resultados, treinar, guardar PNG, rever a prova e levar o terceiro Vouga ao Jogo. O regresso à transmissão preservou a seleção.
- O ensaio iniciado com ICON-EU recebeu vento da API de Condições e voltou a abrir a mesma prova com os pedidos meteorológicos bloqueados. As condições iniciais, o percurso, a versão do motor e a semente seguem no fragmento da ligação. O leitor deve manter compatibilidade com a versão 1 ao evoluir o motor.
- O Firefox a 1240 px percorreu as oito câmaras, alternou entre 3D e mapa e confirmou a passagem pelo Jogo com o barco selecionado. A 1440 px apresentou a transmissão 3D e exportou o resumo em MP4. A inspeção com ffprobe confirmou H.264, 1280 × 720, 30 segundos e 720 fotogramas. O WebKit a 390 px em português completou o percurso com o mapa. A largura simulada não substitui ensaios em telemóveis físicos.
- Sem sessão, a API privada devolveu 401. Um ensaio isolado das funções de biblioteca, com duas identidades e armazenamento em memória, confirmou separação por proprietário, rejeição de escritas anónimas, deduplicação e retenção dos 50 registos mais recentes. A sincronização entre dispositivos com uma sessão real do Clerk continua por validar.

## Limites e próximos ensaios

- O motor usa as polares estimadas do SAIL, comuns a todos os barcos, e regras simplificadas. Amostra o vento inicial no campo de regatas e simula variações durante a manga. A corrente no interior da Ria é simulada mesmo quando há dados da maré da Barra. A nebulosidade é ilustrativa. Os percursos usam a máscara de água do SAIL e uma linha comum de partida e chegada. Não usar para navegação.
- As cores e os acabamentos são ilustrativos. A margem usa cartografia do OpenStreetMap, edifícios, ponte e farol. Ficam por detalhar clubes, pontões, marinas, moliceiros, fotografias individuais e sons locais. O comentário por voz depende das vozes instaladas no dispositivo.
- Os resumos MP4 são silenciosos. Falta ensaiar 1080p, formatos vertical e quadrado, resumos de um e três minutos e projeção prolongada no equipamento do clube.
- A ingestão de GPS, GPX e posições em direto fica para uma fase posterior. O formato temporal usado por mapa e transmissão permite substituir as trajetórias simuladas.

## Convex de desenvolvimento

A instalação partilhada também serve o ramo `organizadores`. Durante a primeira validação a publicação deste ramo isolado retirou temporariamente as funções de organizadores e o índice `organizadores.by_email`. Foram repostos a partir do ramo respetivo, juntamente com as funções de regatas. A consulta de ambas as áreas foi verificada sem sessão. Não houve publicação em produção.

Para atualizar esse ambiente, usar uma cópia de integração com ambos os esquemas e conjuntos de funções, ou um ambiente separado. Executar `convex dev` a partir de um ramo incompleto substitui as funções ausentes. Antes da produção, integrar os esquemas, confirmar a sessão Clerk e obter autorização para publicar.
