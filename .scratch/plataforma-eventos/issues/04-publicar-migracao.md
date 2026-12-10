# Publicar a migração na Vercel

Status: resolved
Fase: 1
Blocked by: 02, 03

## O quê

Publicar o branch da migração numa pré-visualização da Vercel, correr a comparação da tarefa 01 contra o URL de pré-visualização, rever à mão e fazer merge para `main`.

## Critérios de aceitação

- [x] A comparação contra a pré-visualização dá diferença zero.
- [x] A imagem de partilha (`og-image.jpg`) e os favicons funcionam no URL de pré-visualização.
- [x] Depois do merge, a produção (`campeonato-nacional-vouga.vercel.app`) está em Next.js, sem regressões.

## Comments

**2026-12-10 (agente):**
- Branch `migracao-nextjs` publicado. O primeiro deploy falhou porque o projeto na Vercel ainda tinha `dist` como pasta de saída; o `vercel.json` passou a fixar `.next`.
- Pré-visualização: https://campeonato-nacional-vouga-buy74aoz0-alexandre-xaviers-projects.vercel.app (protegida pelo login da Vercel).
- Comparação contra a pré-visualização: 130 de 130 capturas iguais ao píxel.
- Também confirmado na pré-visualização: 404 com estado 404, PT/EN pelo cookie, título de `/patrocinio`, `og-image.jpg` e favicons, e cache de `/photos`.
- Para correr a comparação, a `vercel curl` gerou um segredo de bypass da proteção ("Protection Bypass for Automation") no projeto Vercel.
- Falta: a revisão manual e o merge para `main`.

**2026-12-10 (agente):** merge para `main` (605514b) por decisão do utilizador. A produção (campeonato-nacional-vouga.vercel.app) passou a servir o Next.js, e a comparação contra a produção deu 130 de 130 capturas iguais ao píxel.
