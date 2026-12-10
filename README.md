# Campeonato Nacional da Classe Vouga 2027

Site do Campeonato Nacional da Classe Vouga, organizado pelo Clube de Vela da Costa Nova (CVCN) e pela Associação Portuguesa Classe Vouga (APCV). É feito com Next.js (App Router), React, TypeScript e Tailwind v4, em português e inglês, e é a base da plataforma de eventos da APCV (ver [`.scratch/plataforma-eventos/spec.md`](.scratch/plataforma-eventos/spec.md), [`GLOSSARY.md`](GLOSSARY.md) e [`docs/adr/`](docs/adr/)).

```bash
npm install
npm run dev                         # http://localhost:5273
npm run build && npm run start      # http://localhost:5274
```

O site está alojado na Vercel. As páginas são geradas no servidor a cada pedido, para virem já no idioma escolhido: o botão PT/EN guarda a escolha no cookie `vouga_lang`. As páginas ficam em `src/views/` e as rotas em `src/app/(site)/`, uma pasta por URL.

## Login (Clerk) e base de dados (Convex)

Para desenvolver em local, crie um `.env.local` (fica fora do git) com as chaves de desenvolvimento do Clerk e ligue o Convex:

```bash
# .env.local
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

npx convex dev    # liga ao projeto campionato-nacional-vouga e acrescenta CONVEX_DEPLOYMENT e NEXT_PUBLIC_CONVEX_URL ao .env.local
```

Na Vercel, o build corre `npm run build:vercel`:

| Ambiente | Variáveis | Convex |
|---|---|---|
| Produção | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CONVEX_DEPLOY_KEY` | `npx convex deploy` publica as funções no deployment de produção e define `NEXT_PUBLIC_CONVEX_URL` |
| Pré-visualização | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CONVEX_URL` | usa o deployment de desenvolvimento, sem publicar funções (correr `npx convex dev` antes, se as funções mudaram) |

### Como a sessão chega ao Convex

- O Clerk assina os tokens com o modelo JWT **`convex`** (`aud: convex`, com nome e email), criado na instância do Clerk.
- Os dois deployments do Convex têm a variável `CLERK_JWT_ISSUER_DOMAIN` com o URL da Frontend API do Clerk (`https://<instância>.clerk.accounts.dev`). Lê-a `convex/auth.config.ts`.
- Quando houver instância de produção no Clerk, é preciso criar lá o mesmo modelo `convex` e mudar `CLERK_JWT_ISSUER_DOMAIN` no deployment de produção.

### Área de conta

| Rota | O quê |
|---|---|
| `/entrar` | Entrar ou criar conta no mesmo ecrã: código por email ou Google |
| `/admin` | Painel da organização (pede login) |
| `/inscricoes/minhas` | Inscrições da conta (pede login) |

Só estas rotas passam pelo Clerk (`src/proxy.ts`), e o `ClerkProvider` só existe em `src/app/(conta)/layout.tsx`. As páginas públicas não carregam nada do Clerk (ADR 0003). O `/inscricoes` continua público.

### Permissão de Organizador

A permissão fica na tabela `organizadores` do Convex, ligada ao email da conta. Só conta se o Clerk tiver verificado o email, e não se distinguem maiúsculas de minúsculas. Pode ser dada antes de a pessoa entrar pela primeira vez.

```bash
npx convex run organizadores:conceder '{"email":"nome@exemplo.pt"}'          # desenvolvimento
npx convex run --prod organizadores:conceder '{"email":"nome@exemplo.pt"}'   # produção
npx convex run --prod organizadores:retirar '{"email":"nome@exemplo.pt"}'
```

O efeito é imediato: um `/admin` que esteja aberto atualiza-se sozinho. Todas as funções de Organizador começam por `exigirOrganizador(ctx)` (`convex/permissoes.ts`). A verificação é no servidor, e o ecrã só esconde o que o servidor já recusa. Ser Organizador não tira nada: a mesma conta pode submeter Inscrições como Responsável.

### Testes

`npm test` corre os testes das funções do Convex (`convex/*.test.ts`, com `convex-test`).

## Onde se edita o conteúdo

Todo o conteúdo está em **`src/content/site.ts`**, com cada texto em `{ pt, en }`:

| O quê | Em `site.ts` |
|---|---|
| Datas do campeonato e contagem decrescente | `EVENT.start`, `EVENT.dates`, `EVENT.startLabel` |
| Link do formulário de inscrição | `EVENT.entriesUrl` |
| Contactos | `CONTACT` |
| Programa | `programme` |
| Perguntas frequentes | `faqs` |
| Frota | `fleet` |
| Patrocinadores e parceiros | `partners` (logos em `public/partners/`) |
| Documentos oficiais e resultados | `officialDocuments`, `results` (PDFs em `public/docs/`) |
| Notícias | `news` |
| Imagens de fundo das páginas | `pageHeroes`, `images` |

Os textos de cada página estão no respetivo ficheiro em `src/pages/`. Tudo o que tem **`[A CONFIRMAR]`** (PT) ou **`[TBC]`** (EN) ainda precisa de ser validado pela organização:

```bash
grep -rn "A CONFIRMAR" src
```

### Quando houver datas

1. Em `EVENT.start`, coloque a data e hora de início, por exemplo `'2027-08-06T10:00:00+01:00'`. A contagem decrescente aparece automaticamente.
2. Atualize `EVENT.dates` (linha do hero, por exemplo "6–8 agosto 2027") e `EVENT.startLabel`.

### Publicar um PDF

Copie o ficheiro para `public/docs/` e preencha o `url` correspondente em `officialDocuments` ou `results`, por exemplo `'/docs/anuncio-de-regata-2027.pdf'`.

## Páginas

| Rota | Página |
|---|---|
| `/` | Início |
| `/campeonato`, `/programa` | O campeonato e o programa |
| `/informacao-velejadores`, `/frota`, `/faq` | Informação para tripulações |
| `/inscricoes`, `/documentos`, `/resultados` | Inscrições, PDFs oficiais e resultados |
| `/sede`, `/logistica`, `/alojamento` | Visitar |
| `/noticias`, `/noticias/:slug`, `/galeria` | Notícias e galeria (368 fotografias do Nacional 2026) |
| `/parceiros`, `/patrocinio`, `/contacto` | Parceiros, patrocínio e contacto |

Não há backend: os botões de contacto, patrocínio e inscrição abrem um email para `classevouga.dir@gmail.com`.

## Comparação visual

As páginas públicas têm de ficar iguais ao píxel ([ADR 0003](docs/adr/0003-paginas-publicas-intocaveis.md)). O script `scripts/visual.mjs` tira capturas de página inteira de todas as rotas em 375, 768 e 1440 px, em PT e EN, e compara-as píxel a píxel.

```bash
# referência: o site antes da migração (tag site-vite), servido em http://localhost:5274
git worktree add ../vouga-site-vite site-vite
(cd ../vouga-site-vite && npm install && npm run build && npm run preview)
npm run visual:capture -- http://localhost:5274 visual/baseline

# depois de parar o servidor da referência: a versão atual e a comparação
npm run build && npm run start      # http://localhost:5274
npm run visual:capture -- http://localhost:5274 visual/current
npm run visual:compare              # falha se algum píxel mudar; diffs em visual/diff/
```

Cada combinação de idioma e largura é capturada em duas sessões novas do browser, e numa terceira se as duas não coincidirem: de vez em quando o Chromium desenha o texto de uma sessão inteira um pouco mais claro, de forma invisível mas diferente de zero. Uma mudança real no site aparece em todas as sessões. Uma captura completa demora cerca de 4 minutos em local e 9 minutos contra a Vercel. As capturas ficam em `visual/`, fora do git (cerca de 90 MB), e podem ser sempre regeneradas a partir da tag `site-vite`.

Para comparar uma pré-visualização protegida da Vercel, passe o segredo de bypass do projeto (Vercel → Settings → Deployment Protection → Protection Bypass for Automation):

```bash
VERCEL_AUTOMATION_BYPASS_SECRET=... npm run visual:capture -- https://<pré-visualização>.vercel.app visual/current
```

## Créditos

- Logótipos da APCV e dos parceiros: [classevouga.pt](https://classevouga.pt).
- Fotografias do Campeonato Nacional 2026: Helder Caixinha ([@hlittlebox](https://www.instagram.com/hlittlebox/)).
- Estrutura e UI/UX adaptadas de um projeto anterior do autor.
