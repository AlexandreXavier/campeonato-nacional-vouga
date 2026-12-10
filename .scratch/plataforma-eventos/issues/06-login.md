# Login com código por email e Google

Status: ready-for-agent
Fase: 2
Blocked by: 05

## O quê

Ecrãs de entrar e de criar conta, com os componentes do Clerk adaptados às cores (`ink`, `sea`, `accent`, `sand`) e às fontes (Oswald e Inter) do site, em PT e EN conforme o cookie de idioma. Têm de existir sessões tanto no Next.js como no Convex.

## Critérios de aceitação

- [ ] É possível entrar com um código por email e com Google.
- [ ] Os ecrãs de login seguem o idioma escolhido no site.
- [ ] Nenhuma página pública mostra botão "Entrar" (ADR 0003), e a comparação da tarefa 01 dá diferença zero.
- [ ] `/admin` e as páginas de inscrição pedem login quando a pessoa não tem sessão iniciada.
