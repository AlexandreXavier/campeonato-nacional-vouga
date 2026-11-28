# Campeonato Nacional da Classe Vouga 2027

Site do Campeonato Nacional da Classe Vouga, organizado pelo Clube de Vela da Costa Nova (CVCN) e pela Associação Portuguesa Classe Vouga (APCV). É um site estático feito com Vite, React, TypeScript e Tailwind v4, em português e inglês.

```bash
npm install
npm run dev                         # http://localhost:5273
npm run build && npm run preview    # http://localhost:5274
```

O `npm run build` gera a pasta `dist/`, que pode ser publicada em qualquer alojamento estático (Netlify, Vercel, GitHub Pages ou o alojamento da APCV). O site usa rotas do lado do cliente, por isso o alojamento tem de devolver `index.html` para qualquer caminho.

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

## Créditos

- Logótipos da APCV e dos parceiros: [classevouga.pt](https://classevouga.pt).
- Fotografias do Campeonato Nacional 2026: Helder Caixinha ([@hlittlebox](https://www.instagram.com/hlittlebox/)).
- Estrutura e UI/UX adaptadas de um projeto anterior do autor.
