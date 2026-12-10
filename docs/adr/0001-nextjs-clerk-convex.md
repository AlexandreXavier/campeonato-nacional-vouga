# Next.js, Clerk e Convex em vez de site estático

O site do Nacional 2027 era um site estático (Vite, React Router, conteúdo em `src/content/site.ts`). Vai passar a ser a base de uma plataforma da APCV para gerir Eventos da Classe Vouga (inscrições, depois pagamentos e licenças), por isso migramos para Next.js (App Router), com login no Clerk e dados no Convex, alojado na Vercel. O Clerk e o Convex têm integração oficial entre si, o que evita escrever autenticação e backend à mão.

## Consequências

- O idioma (PT/EN) passa de `localStorage` para um cookie, para o servidor gerar a página já no idioma certo, sem trocar de idioma depois de carregar.
- A migração faz-se por fases: (1) Next.js sem alterações visíveis, (2) login e papéis, (3) inscrições, (4) conteúdo editável, (5) pagamentos e licenças.
