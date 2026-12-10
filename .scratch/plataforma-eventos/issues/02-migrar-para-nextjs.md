# Migrar para Next.js App Router com as páginas iguais ao píxel

Status: resolved
Fase: 1
Blocked by: 01

## O quê

Substituir Vite e React Router por Next.js (App Router), mantendo os componentes, `styles.css`, o Tailwind v4, `public/` e `src/content/site.ts`. Nesta tarefa, o idioma continua em `localStorage`, porque a passagem para cookie é a tarefa 03.

O uso do React Router a substituir é pouco:
- `Link`, em vários componentes.
- `useLocation`, em `App.tsx` (scroll) e `Header.tsx` (link ativo e fecho do menu móvel).
- `useParams`, em `NewsArticlePage.tsx`.

## Critérios de aceitação

- [x] Todas as rotas listadas na tarefa 01 respondem nos mesmos URLs, e a 404 continua a mostrar `NotFoundPage` sem cabeçalho nem rodapé.
- [x] Ao mudar de página, o scroll vai para o topo. Com `#hash`, faz scroll suave até à âncora.
- [x] O menu móvel fecha ao tocar num link da página atual (commit 6064479).
- [x] As meta tags de `index.html` (descrição, Open Graph, Twitter, `theme-color`, favicons, `lang`) e o `<link>` das Google Fonts mantêm os mesmos valores.
- [x] As imagens continuam a ser `<img>` simples, sem `next/image`, para não mudar a forma como são desenhadas.
- [x] `vercel.json` sem o rewrite de SPA, com as regras de cache de `/assets`, `/photos`, `/brand` e `/partners` adaptadas ao Next.js.
- [x] O README tem os comandos novos.
- [x] A comparação da tarefa 01 dá diferença zero em PT e EN.

## Answer

Next.js 16.5.1 (App Router, Turbopack), React 19.3, Tailwind 4.2.2 via `@tailwindcss/postcss`, TypeScript 7.

- `src/pages` passou a `src/views`, porque o Next trataria `src/pages` como rotas do Pages Router. As rotas ficam em `src/app/(site)/<url>/page.tsx`, e o grupo `(site)` tem o layout com cabeçalho e rodapé. `src/app/not-found.tsx` fica fora do grupo, por isso a 404 não tem cabeçalho nem rodapé, como antes.
- `ScrollReset` reproduz o comportamento de scroll do antigo `App.tsx`.
- Para o CSS sair igual, foram precisas duas coisas:
  1. `browserslist` no `package.json` com os mesmos alvos que o Vite usava. Sem isto, o Next convertia `oklch()` em hex, e o arredondamento dava 1 nível de diferença de cor em todas as páginas.
  2. `@import "tailwindcss" source(".")` em `styles.css`, para o Tailwind só procurar classes em `src/` e não gerar classes a partir de palavras na documentação ou nos scripts.
- `/patrocinio` declara o título com `generateMetadata`, a partir do cookie, porque os metadados do Next sobrepunham-se ao `document.title` definido no efeito.
- Comparação final: 130 de 130 capturas iguais ao píxel, em três execuções seguidas. Para isso, o script de capturas passou a correr as combinações uma de cada vez.
- Fora das capturas, confirmei: as meta tags e os favicons, a 404 com estado 404, o scroll para o topo ao navegar, o menu móvel a fechar (também ao tocar na página atual), nenhum erro na consola nas 20 rotas, e o `npm run dev` a arrancar.
- Diferença conhecida e aceite: `og:url` sai sem a barra final (o Next normaliza o URL).
