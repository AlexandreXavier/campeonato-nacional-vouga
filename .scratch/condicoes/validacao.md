# Validação das Condições

## Como reproduzir

Usar o branch `condicoes`. Instalar com `npm ci`, correr `npm run build` e iniciar com `npm start`. Abrir `http://localhost:5274/condicoes`. O motor, os dados regionais e o codificador de vídeo são carregados apenas na consulta de Condições. O processo de build copia o worker da versão instalada do MapLibre.

- `npm run test:condicoes` testa a lógica sem rede. `LIVE=1 npm run test:condicoes` acrescenta pedidos reais aos doze conjuntos de dados.
- `npm run check:condicoes -- http://localhost:5274 visual/conditions` testa o percurso em Chromium com Playwright. Requer Chromium instalado e fontes disponíveis. A opção `LAYOUTS_ONLY=1` executa apenas as variantes de ecrã, idiomas e a verificação sem WebGL.
- `npm run visual:capture -- http://localhost:5274 visual/current` e `npm run visual:compare` comparam as páginas públicas com a referência. O submenu aberto com a nova entrada é verificado em separado.
- A pré-visualização tem acesso restrito pela Vercel. O controlo de acesso à pré-visualização é independente da sessão Clerk. Manter a rota e o menu desativados na produção até decisão da organização.

## Inventário da aplicação de origem

| Área | O que comparar |
|---|---|
| Mapa | Costa Nova, Barra e São Jacinto, ampliação e deslocação, pesquisa, GPS, escala, relevo, carta de profundidades, bancos, linha de segurança, luzes e marcas. |
| Dados locais | Vento e rajadas no centro, maré da Barra, boia de Leixões, estações IPMA e comparação de modelos. Não transportar a estação alemã Sylt e a estação norte-americana Cape Henry para a Ria. |
| Tempo | Linha temporal, histórico, grelha, avisos e reprodução. Conferir os sentidos do vento e ondas (origem) e da corrente (destino). |
| Opções | Dia, Noite e Vermelho, memória das camadas, funcionamento em ecrã inteiro e painel móvel com três posições. |
| Partilha | Centro, ampliação, hora, fluxo e modelo da Vista. Moldura, PNG e vídeo H.264 até 12 horas, formatos verticais, quadrado, horizontal e ecrã. |
| Fora desta fase | Regatas, gravação e reprodução GPX, módulos sem relação com meteorologia e botões sem implementação na referência. |

## Fontes, utilização e limites

| Dados | Origem e atribuição | Verificação antes de publicar |
|---|---|---|
| Vento, temperatura, precipitação e pressão | [Open-Meteo](https://open-meteo.com/en/terms), DWD ICON-EU, ECMWF IFS, UKMO, Météo-France ARPEGE e NOAA GFS. CC BY 4.0 para os dados. | A API gratuita limita o uso a fins não comerciais. Confirmar se os patrocínios e a promoção do Evento permitem esse uso. Verificar os limites ponderados por local e variável e a utilização real antes da abertura ao público. |
| Avisos de Aveiro e estações 1210702 e 1210704 | [IPMA](https://api.ipma.pt/), utilização sem fins lucrativos com atribuição. | O IPMA solicita uma comunicação sobre a finalidade da utilização. Não foi enviado email. Os textos oficiais mantêm a redação portuguesa. |
| Corrente à superfície e ondas | [Instituto Hidrográfico](https://webgeo6.hidrografico.pt/thredds/catalog.html), HYCOM e WAVEWATCH III. CC BY 4.0 segundo o inventário de origem. | Validar a licença nas fichas dos produtos. Os modelos não justificam estimativas de corrente e ondas no interior da Ria. |
| Marégrafo e boia | [Marégrafos](https://ogcapi.hidrografico.pt/collections/tide_obs_nrt?f=json) e [boias](https://ogcapi.hidrografico.pt/collections/buoys_datawell?f=json) do IH. Metadados da rede CC BY 4.0, séries observadas CC BY-NC 4.0. | Confirmar uso não comercial ou obter autorização. A boia fica em Leixões, a cerca de 77 km da Barra. |
| Preia-mar e baixa-mar | [Instituto Hidrográfico](https://www.hidrografico.pt/), porto 13, Molhe Central da Barra de Aveiro. Referência vertical ZH. | O serviço usado pelo portal não tem termos de redistribuição confirmados. O valor entre extremos é uma interpolação identificada. Confirmar autorização para mostrar e exportar. |
| Carta, marcas e relevo | © [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright), OpenSeaMap e Protomaps (ODbL), EMODnet Bathymetry (CC BY 4.0), Terrain Tiles. | Confirmar obrigações sobre as bases derivadas, fontes do relevo e glifos. Os ficheiros locais de estilo e símbolos da referência precisam de autorização ou substituição antes de distribuição pública. Não foram importados o HTML nem o CSS capturados do Telltale. |

O mapa tem fins informativos. Não substitui cartas náuticas oficiais. Os canais da Ria não têm levantamento de profundidades nesta carta.

## Funcionamento da atualização

O navegador consulta endpoints regionais fixos em `/api/condicoes/<fonte>`. Não há pedidos meteorológicos personalizados por coordenadas. Cada resposta validada fica na cache partilhada do Next.js. As consultas simultâneas à mesma fonte na mesma instância usam a mesma promessa. A primeira consulta depois de vencer o intervalo desencadeia revalidação e pode devolver o pacote anterior. A página aberta volta a consultar sem recarregar e tenta novamente ao recuperar a ligação.

Os intervalos são de 15 minutos para observações e avisos, uma hora para vento, três horas para o mar e um dia para a previsão da maré. A partir de 1,5 intervalos informa-se do atraso e após três intervalos deixa-se de apresentar o pacote. A hora de recolha é distinta da hora medida. Uma falha numa fonte não bloqueia as outras. Uma grelha sem dados não equivale a vento calmo.

Sem pedidos não se mantém um processo permanente na Vercel. Para repetir uma consulta, pedir a rota da fonte e comparar o campo `updated` em segundos UTC após a revalidação. Verificar o estado das restantes fontes em «Fontes e cobertura». O custo e os limites de um agendamento permanente devem ser confirmados antes de o ativar.

## Ensaio de 22 de dezembro de 2026

[Pré-visualização protegida](https://campeonato-nacional-vouga-hee3ghe67-alexandre-xaviers-projects.vercel.app/condicoes) do código da aplicação em `9448f7f`, no branch `condicoes`. A Vercel redireciona visitantes anónimos para autenticação. Após esse controlo, consultar a página dispensa conta do campeonato. Produção continua desativada para esta funcionalidade.

Para repetir o percurso no Firefox com janela, instalar o navegador do Playwright com `npx playwright install firefox` e executar `BROWSER=firefox npm run check:condicoes -- http://localhost:5274 visual/firefox`. Os ensaios usam posições simuladas e dimensões de ecrã em computador. Não substituem um ensaio num telemóvel físico.

| Ensaio | Resultado observado |
|---|---|
| Firefox 159 em PT e EN | Percurso concluído a 375, 768 e 1440 px, incluindo painel móvel, rotação, pesquisa, reprodução, ecrã inteiro, temas, teclado e toque simulado. |
| Dados da pré-visualização | Os 12 serviços devolveram HTTP 200. Ao largo, a 40,64° N e 8,86° O, os cinco modelos mostraram leituras distintas. Corrente de 0,4 kn para sul e ondas de 2,2 m de noroeste com período de 9 s no instante testado. Na Costa Nova a ausência de cobertura marítima é explícita. |
| Previsão e avisos | 97 colunas horárias, incluindo os dois extremos e a hora atual. Ficha de estação acessível. Testes com avisos simulados ordenados por gravidade e hora, sem usar esses avisos como dados reais. |
| GPS e partilha | Recusa e concessão simuladas. Inspeção dos pedidos depois da concessão. Ligação copiada e reaberta com o modelo escolhido. PNG transferido e MP4 H.264 de 540 × 540, 93 fotogramas e 3,1 s verificado com ffprobe. Cancelamento testado. |
| Falhas e recuperação | A primeira visita após inatividade podia mostrar dados expirados. A resposta em revalidação não é guardada pela CDN e a página repete a leitura após cinco segundos. O teste simula um primeiro pacote ICON-EU expirado. Recuperação de rede e de contexto WebGL confirmadas. Sem WebGL a grelha permanece disponível. |
| Compilação | Build da aplicação e verificação TypeScript concluídos. Seis testes locais de lógica passaram. Os doze fornecedores e modelos foram também consultados na pré-visualização. |

### Páginas existentes

Na comparação com `main` em `58d6378`, 130 capturas coincidiram píxel a píxel. O submenu aberto foi verificado à parte. Em três execuções por página em builds locais equivalentes, o número de pedidos manteve-se e nenhuma destas páginas pediu mapas ou dados de Condições. O JavaScript transferido aumentou 126 bytes. A mediana do tempo de carregamento variou nos dois sentidos. Três amostras não permitem atribuir uma diferença de tempo à alteração.

| Página | Aumento total transferido | Mediana antes | Mediana depois |
|---|---:|---:|---:|
| / | 341 B | 1056 ms | 652 ms |
| /sede | 337 B | 468 ms | 568 ms |
| /informacao-velejadores | 340 B | 347 ms | 376 ms |

### Decisão

Manter em pré-visualização. Falta esclarecer as permissões de utilização e redistribuição identificadas acima, incluindo exportações, e confirmar a capacidade e o custo de uma recolha periódica sem visitantes. A atualização a pedido e a repetição automática com a página aberta não demonstram duas recolhas autónomas sem tráfego.
