# Criar as contas no Clerk e no Convex e ligá-las à Vercel

Status: resolved
Fase: 2
Blocked by: 04

## O quê

Criar a aplicação no Clerk (com código por email e Google) e o projeto no Convex (desenvolvimento e produção), ligar o Clerk como fornecedor de autenticação do Convex e pôr as chaves nas variáveis de ambiente da Vercel e em `.env.local`. As contas devem ficar em nome da APCV, ou com acesso partilhado pela APCV.

## Critérios de aceitação

- [x] As chaves do Clerk e do Convex estão nos ambientes de pré-visualização e de produção da Vercel.
- [x] `.env.local` está documentado no README e fica fora do git.
- [ ] O login com Google está configurado com credenciais próprias, e não com as de desenvolvimento do Clerk, antes de chegar a produção.

## Answer

- Clerk e Convex criados pelo utilizador com o nome `campionato-nacional-vouga`. O Convex está na equipa pessoal `xani`, não numa conta da APCV; pode ser transferido mais tarde.
- Convex: deployment de desenvolvimento `secret-rat-536` e deployment de produção `basic-iguana-293` (criado pelo agente), ambos em `aws-eu-west-1`. A chave de deploy de produção `vercel-production` só tem a permissão `deployment:deploy`.
- Vercel: as chaves do Clerk em produção e em pré-visualização; `CONVEX_DEPLOY_KEY` só em produção; `NEXT_PUBLIC_CONVEX_URL` (deployment de desenvolvimento) em pré-visualização. O build corre `npm run build:vercel`, que publica as funções do Convex quando há `CONVEX_DEPLOY_KEY`.
- Os ficheiros de agente do Convex estão desligados (`convex.json`, `aiFiles.enabled: false`); o `CLAUDE.md` aponta para `node_modules/convex/docs/`.

**Ainda aberto:** as chaves do Clerk são de desenvolvimento (`pk_test`), incluindo em produção. Antes de abrir o login a velejadores reais é preciso uma instância de produção do Clerk, que exige um domínio próprio (não aceita `*.vercel.app`), e credenciais Google próprias (último critério).
