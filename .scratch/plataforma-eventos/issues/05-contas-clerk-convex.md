# Criar as contas no Clerk e no Convex e ligá-las à Vercel

Status: ready-for-human
Fase: 2
Blocked by: 04

## O quê

Criar a aplicação no Clerk (com código por email e Google) e o projeto no Convex (desenvolvimento e produção), ligar o Clerk como fornecedor de autenticação do Convex e pôr as chaves nas variáveis de ambiente da Vercel e em `.env.local`. As contas devem ficar em nome da APCV, ou com acesso partilhado pela APCV.

## Critérios de aceitação

- [ ] As chaves do Clerk e do Convex estão nos ambientes de pré-visualização e de produção da Vercel.
- [ ] `.env.local` está documentado no README e fica fora do git.
- [ ] O login com Google está configurado com credenciais próprias, e não com as de desenvolvimento do Clerk, antes de chegar a produção.
