# Guardar o idioma num cookie

Status: resolved
Fase: 1
Blocked by: 02

## O quê

O idioma (PT/EN) passa de `localStorage` (`vouga_lang`) para um cookie, para o servidor gerar a página já no idioma escolhido, sem ser preciso trocar de idioma depois de a página carregar. O botão PT/EN e os URLs não mudam.

## Critérios de aceitação

- [x] Um visitante que escolheu EN recebe o HTML já em EN, sem aparecer PT primeiro.
- [x] Um visitante novo vê PT, como hoje.
- [x] Quem já tinha `vouga_lang=en` no `localStorage` continua a ver EN depois da migração: o valor é lido uma vez e passado para o cookie.
- [x] `<html lang>` fica `pt-PT` ou `en`, conforme o idioma.
- [x] A comparação da tarefa 01 dá diferença zero em PT e EN.

## Answer

O cookie `vouga_lang` é lido no layout raiz (`src/app/layout.tsx`) e passado ao `LanguageProvider`, que o atualiza sempre que o idioma muda. As funções puras de idioma passaram para `src/lang.ts`, que pode ser usado no servidor, e `i18n.tsx` reexporta-as. Quem ainda tem `vouga_lang=en` no `localStorage` e ainda não tem cookie passa para EN uma vez. Confirmado: HTML em EN e `<html lang="en">` só com o cookie, PT sem cookie, passagem do `localStorage` para o cookie, e o botão a atualizar o cookie e o `lang`.

Consequência: todas as páginas são geradas no servidor a cada pedido (ƒ no build), porque o layout lê o cookie.
