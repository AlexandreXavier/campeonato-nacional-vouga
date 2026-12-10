# Login com código por email e Google

Status: ready-for-human
Fase: 2
Blocked by: 05

## O quê

Ecrãs de entrar e de criar conta, com os componentes do Clerk adaptados às cores (`ink`, `sea`, `accent`, `sand`) e às fontes (Oswald e Inter) do site, em PT e EN conforme o cookie de idioma. Têm de existir sessões tanto no Next.js como no Convex.

## Critérios de aceitação

- [ ] É possível entrar com um código por email e com Google. (Código por email testado com uma conta de teste; falta desligar a palavra-passe no Clerk e experimentar o Google com uma conta real.)
- [x] Os ecrãs de login seguem o idioma escolhido no site.
- [x] Nenhuma página pública mostra botão "Entrar" (ADR 0003), e a comparação da tarefa 01 dá diferença zero.
- [x] `/admin` e as páginas de inscrição pedem login quando a pessoa não tem sessão iniciada.

## Answer

- `/entrar`: o `<SignIn withSignUp>` do Clerk (entrar ou criar conta no mesmo ecrã), com as cores, os cantos retos e as fontes do site. O título genérico do Clerk foi trocado por "Inscrições e organização". O texto segue o cookie de idioma, e o botão PT/EN do cabeçalho atualiza o ecrã sem recarregar (`LangSync`).
- `src/proxy.ts` corre só em `/entrar`, `/admin` e `/inscricoes/<subpágina>`, e manda para `/entrar` quem não tem sessão. O `/inscricoes` continua público.
- O `ClerkProvider` e o cliente Convex só existem no grupo `(conta)`. As páginas públicas não carregam nada do Clerk, e a comparação deu 130/130 iguais ao píxel.
- Sessão no Convex: modelo JWT `convex` criado na instância do Clerk, `CLERK_JWT_ISSUER_DOMAIN` definido nos dois deployments, `convex/auth.config.ts`. A consulta `conta.eu` devolve o nome e o email da sessão. `/admin` e `/inscricoes/minhas` mostram-na, enquanto as tarefas 07 e 10 não as preenchem.
- Testado de ponta a ponta com o utilizador de teste `velejador+clerk_test@example.com` (código 424242): entrar, ver a sessão vinda do Convex, sair, e `/admin` volta a pedir login.

**Falta (humano):** no painel do Clerk, desligar a palavra-passe (User & authentication → Password), para criar conta pedir só o código por email; e experimentar "Continuar com Google" com uma conta real.
