# Guardar o idioma num cookie

Status: ready-for-agent
Fase: 1
Blocked by: 02

## O quê

O idioma (PT/EN) passa de `localStorage` (`vouga_lang`) para um cookie, para o servidor gerar a página já no idioma escolhido, sem ser preciso trocar de idioma depois de a página carregar. O botão PT/EN e os URLs não mudam.

## Critérios de aceitação

- [ ] Um visitante que escolheu EN recebe o HTML já em EN, sem aparecer PT primeiro.
- [ ] Um visitante novo vê PT, como hoje.
- [ ] Quem já tinha `vouga_lang=en` no `localStorage` continua a ver EN depois da migração: o valor é lido uma vez e passado para o cookie.
- [ ] `<html lang>` fica `pt-PT` ou `en`, conforme o idioma.
- [ ] A comparação da tarefa 01 dá diferença zero em PT e EN.
