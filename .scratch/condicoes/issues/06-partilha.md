# Partilha por ligação, imagem e vídeo

Status: ready-for-agent
Fase: 6
Blocked by: 05

[Especificação de Condições](../spec.md)

## O quê

Adaptar a partilha de `site/src/share` da referência ao novo endereço e à identidade do Nacional. Conservar o significado dos parâmetros de posição, ampliação, hora e fluxo e incluir o modelo selecionado.

## Critérios de aceitação

- [ ] Reabrir uma Vista noutro dispositivo nos dois idiomas. Testar ligações com e sem modelo, Agora, hora fixa e hora fora do intervalo. Preservar o instante em UTC e apresentá-lo na hora de Portugal continental. Explicar qualquer ajuste para a hora mais próxima.
- [x] Distinguir a Vista escolhida para partilha de uma leitura GPS. A localização do dispositivo não é acrescentada automaticamente como dado extra à ligação, aos ficheiros ou à telemetria.
- [x] Manter a pré-visualização da moldura, os tamanhos e os formatos 9:16, 4:5, 1:1, 16:9 e ecrã. Verificar PNG e MP4 com a identidade do Nacional, local, hora, fluxo, escala, fontes e «Não serve para navegação».
- [ ] Conservar a animação de até 12 horas, limitada ao horizonte restante. Se restarem menos de três horas ou o navegador não puder codificar vídeo, explicar a limitação e manter as alternativas disponíveis.
- [ ] Testar conclusão, cancelamento e falha da exportação. Restaurar a hora, o enquadramento e os controlos. Verificar o ficheiro gerado e a partilha ou descarga em computador e telemóvel.


## Comments

22/12/2026 · [Resultados e limites da validação](../validacao.md). Os critérios com verificação parcial continuam em aberto.
