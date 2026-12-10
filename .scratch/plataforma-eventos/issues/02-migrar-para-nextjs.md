# Migrar para Next.js App Router com as páginas iguais ao píxel

Status: ready-for-agent
Fase: 1
Blocked by: 01

## O quê

Substituir Vite e React Router por Next.js (App Router), mantendo os componentes, `styles.css`, o Tailwind v4, `public/` e `src/content/site.ts`. Nesta tarefa, o idioma continua em `localStorage`, porque a passagem para cookie é a tarefa 03.

O uso do React Router a substituir é pouco:
- `Link`, em vários componentes.
- `useLocation`, em `App.tsx` (scroll) e `Header.tsx` (link ativo e fecho do menu móvel).
- `useParams`, em `NewsArticlePage.tsx`.

## Critérios de aceitação

- [ ] Todas as rotas listadas na tarefa 01 respondem nos mesmos URLs, e a 404 continua a mostrar `NotFoundPage` sem cabeçalho nem rodapé.
- [ ] Ao mudar de página, o scroll vai para o topo. Com `#hash`, faz scroll suave até à âncora.
- [ ] O menu móvel fecha ao tocar num link da página atual (commit 6064479).
- [ ] As meta tags de `index.html` (descrição, Open Graph, Twitter, `theme-color`, favicons, `lang`) e o `<link>` das Google Fonts mantêm os mesmos valores.
- [ ] As imagens continuam a ser `<img>` simples, sem `next/image`, para não mudar a forma como são desenhadas.
- [ ] `vercel.json` sem o rewrite de SPA, com as regras de cache de `/assets`, `/photos`, `/brand` e `/partners` adaptadas ao Next.js.
- [ ] O README tem os comandos novos.
- [ ] A comparação da tarefa 01 dá diferença zero em PT e EN.
