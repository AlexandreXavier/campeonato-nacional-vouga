# Condições do campo de regatas

Status: needs-info

[Validação no Firefox e condições para publicar](validacao.md)

Uma Tripulação deve poder consultar o vento no campo de regatas, comparar a previsão para a hora da largada e partilhar a mesma Vista com outra pessoa. O [glossário](../../GLOSSARY.md) define os termos usados. A [ADR 0004](../../docs/adr/0004-condicoes-do-campo-de-regatas.md) fixa o âmbito público e a [ADR 0005](../../docs/adr/0005-integracao-e-atualizacao-das-condicoes.md) descreve a integração e a atualização das fontes.

## Ponto de partida

A aplicação local de referência está em `/Users/mac/SAIL/SAIL/output/telltaleapp.ca/site`. Os scripts de recolha ficam em `../tools/aveiro` relativamente a essa pasta. Reaproveitar o motor, os cálculos e os recursos cartográficos cuja utilização for permitida. Reconstruir os controlos em React com o sistema visual do Nacional. A versão publicada deve funcionar sem acesso a estas pastas locais.

A referência tem dados de 16 de dezembro de 2026 e só inclui o campo de vento completo do ICON-EU. As funções operacionais de meteorologia e cartografia são a base de comparação. Os botões de demonstração sem implementação, como câmara e medição, não contam como funções existentes. A seleção efetiva dos cinco modelos faz parte desta entrega.

## Abrir o mapa

Qualquer visitante pode abrir «Velejadores → Condições» ou aceder diretamente a `/condicoes`, em português ou inglês. A página abre no mapa da Ria de Aveiro, junto à Costa Nova, com o modelo ICON-EU. O local inicial poderá variar por Evento. A gestão de regatas e os percursos GPX ficam fora desta fase.

O cabeçalho do Nacional tem fundo azul-marinho sólido nesta página. A primeira visita usa o modo Dia, com painéis brancos, verde APCV nos destaques, Oswald nos títulos e valores principais, Inter na informação técnica e controlos de cantos direitos. O mapa e as legendas mantêm as escalas cartográficas e meteorológicas. A escolha entre Dia, Noite e Vermelho fica guardada para visitas seguintes.

## Ler as condições

O vento, em nós e com direção, tem o maior destaque. O resumo identifica o local, as rajadas, a temperatura, a altura e fase da maré na Barra, a hora da próxima preia-mar, a altura e o período das ondas ao largo, o modelo e a última atualização. A hora consultada e a hora da atualização são informações distintas.

| Dispositivo | Organização |
|---|---|
| Computador | Mapa ao centro, pesquisa e seletores de fluxo e modelo à esquerda, painel de condições recolhível à direita e linha temporal em baixo. |
| Telemóvel, painel recolhido | Vento, direção, hora e reprodução. |
| Telemóvel, painel meio aberto | Resumo das condições, incluindo rajadas, maré e temperatura. |
| Telemóvel, painel expandido | Previsão detalhada, comparação de modelos, gráficos e estações. |

O painel do telemóvel muda de posição por toque ou arrasto. O modo de ecrã inteiro oculta a navegação do Nacional e mantém os controlos essenciais e os avisos ativos.

## Explorar a Ria

- Vento, Corrente e Ondas estão sempre acessíveis. É possível desligar o fluxo e controlar separadamente a carta, as estações, a Barra, as marcas e o relevo.
- A pesquisa, a localização GPS, o regresso ao campo de regatas, a aparência, a partilha e o ecrã inteiro têm controlos próprios. Só se pede a posição ao tocar no botão de localização. A posição aparece no mapa e é tratada no dispositivo, sem registo de percursos nem envio da posição GPS ao servidor. A recusa da permissão mantém a consulta manual disponível.
- Ao deslocar o mapa, o vento e a previsão acompanham o centro visível. As estações, a maré na Barra e as ondas ao largo mantêm os respetivos locais. A ausência de cobertura dentro da Ria aparece como «Sem dados».
- O seletor muda os dados de vento no mapa e na previsão entre ICON-EU, ECMWF IFS, UKMO, ARPEGE e GFS. A comparação usa o mesmo local e a mesma hora para todos os modelos.

## Escolher a hora

A linha temporal abrange as 24 horas anteriores e as 72 horas seguintes a Agora. Permite arrastar, reproduzir a evolução das condições e regressar a Agora. A grelha expandida apresenta os modelos, o vento, as rajadas, a precipitação, a temperatura, a pressão, a maré e o estado do mar. No histórico, os valores de modelo continuam identificados como estimativas. As horas seguem Portugal continental (`Europe/Lisbon`), incluindo as mudanças de hora, em ambos os idiomas.

## Avisos e partilha

Uma faixa compacta sob o cabeçalho destaca o aviso ativo de maior gravidade do IPMA para o distrito de Aveiro. Indica o nível por texto e cor e quantos outros avisos existem. Ao abrir a faixa, o visitante vê todos os avisos ativos e previstos, os períodos de validade e a ligação à fonte oficial. A consulta continua disponível em ecrã inteiro e ao explorar outras horas.

Uma ligação reabre o local, a ampliação, o fluxo e o modelo. Uma Vista de Agora acompanha a hora de quem abre a ligação. Uma hora escolhida é fixa. Se já estiver fora do intervalo disponível, abre-se a hora mais próxima e indicam-se a hora pedida e a apresentada. A exportação em PNG e MP4 oferece formatos para WhatsApp e redes sociais e inclui a identidade do Nacional, as fontes e o aviso «Não serve para navegação».

## Falhas e limitações

| Situação | Comportamento esperado |
|---|---|
| Uma fonte atrasa-se | Conservar o último valor válido com a hora e um aviso. Mostrar «Sem dados» quando expirar e manter as outras fontes disponíveis. |
| Perda de ligação durante a consulta | Manter os dados e as zonas do mapa já carregados, assinalar a falta de ligação e atualizar automaticamente quando a rede regressar. O descarregamento integral para uso offline fica para outra fase. |
| Dispositivo com animação limitada | Representar o vento de forma estática sobre o mapa. |
| Mapa incompatível com o dispositivo | Manter disponíveis o resumo, a previsão, as tabelas, as estações e os gráficos. |
| Fonte sem cobertura local | Indicar a ausência de dados. Não converter valores em falta em vento calmo ou extrapolar as condições do mar para a Ria. |

## Plano de implementação

Trabalhar no branch `condicoes`, com pré-visualização na Vercel. A primeira tarefa está livre. Cada tarefa seguinte depende da anterior.

| Fase | Entrega |
|---|---|
| 01 | [Mapa da Ria e carta náutica](issues/01-mapa-e-carta.md) |
| 02 | [Interface do Nacional e controlos](issues/02-interface-e-controlos.md) |
| 03 | [Vento, corrente, ondas e reprodução](issues/03-fluxos-e-reproducao.md) |
| 04 | [Recolha e atualização das fontes](issues/04-atualizacao-das-fontes.md) |
| 05 | [Previsão, estações, marés e avisos](issues/05-previsao-e-avisos.md) |
| 06 | [Partilha por ligação, imagem e vídeo](issues/06-partilha.md) |
| 07 | [Validação e preparação da publicação](issues/07-validacao.md) |

## Antes da publicação

A entrada do submenu só chega a produção depois de validar a funcionalidade na pré-visualização. Confirmar a utilização e redistribuição das fontes, a atualização automática dos dados e a cobertura dos cinco modelos. Excluir as capturas de desenvolvimento e as estações de teste. Não contratar serviços adicionais sem aprovação.

Verificar todas as funções meteorológicas de origem, em PT e EN, a 375, 768 e 1440 px. Comparar o aspeto e o desempenho das páginas existentes com a referência de `main`. A única alteração visual permitida nessas páginas é a nova entrada no submenu Velejadores. A tarefa 07 reúne os testes e as evidências necessárias para decidir a publicação.
