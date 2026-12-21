# Condições do campo de regatas no site do Nacional

As Tripulações podem consultar as Condições sem iniciar sessão em `/condicoes`, em português e inglês. A única exceção à [ADR 0003](0003-paginas-publicas-intocaveis.md) nas páginas existentes é a entrada «Condições» / «Conditions» no submenu «Velejadores» / «Sailors». O mapa abre diretamente na Ria de Aveiro, junto à Costa Nova, e a zona inicial poderá variar por Evento.

## Interface e âmbito

O mapa ocupa o espaço disponível sob o cabeçalho do Nacional. Em telemóvel, um painel inferior deslizante permite consultar a previsão mantendo o mapa à vista. A interface segue as cores da APCV, a tipografia Oswald e Inter e os controlos do site. A carta e as escalas meteorológicas conservam as suas convenções de leitura.

Mantemos as funções disponíveis na aplicação de origem, incluindo a carta, as estações, a Barra, as marcas, o relevo, os fluxos animados de vento, corrente e ondas, a pesquisa, os avisos, o histórico, a previsão de 72 horas, a reprodução temporal, os modos Dia, Noite e Vermelho e a partilha por ligação, imagem e vídeo. A seleção de modelo passa a alterar os dados de vento apresentados. A gestão de regatas e os percursos GPX ficam fora desta fase.

## Condições para publicação

Os dados têm de ser atualizados automaticamente. A consulta distingue observações de previsões e identifica a fonte, o local e a hora dos valores. Os dados congelados e as estações de teste deslocadas de Sylt e Cape Henry ficam excluídos da versão pública.

Onde o modelo não tem cobertura, o mapa indica a ausência de dados. Em particular, a maré na Barra não permite deduzir a velocidade da corrente no campo de regatas. Os dados disponíveis de corrente e ondas ao largo não se estendem ao interior da Ria.

A [ADR 0005](0005-integracao-e-atualizacao-das-condicoes.md) define como integrar o mapa, atualizar as fontes e partilhar uma Vista.
