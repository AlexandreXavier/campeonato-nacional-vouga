# Plataforma de Eventos da Classe Vouga

Status: ready-for-agent

Vocabulário: [GLOSSARY.md](../../GLOSSARY.md). Decisões: [ADR 0001](../../docs/adr/0001-nextjs-clerk-convex.md), [ADR 0002](../../docs/adr/0002-plataforma-da-apcv.md), [ADR 0003](../../docs/adr/0003-paginas-publicas-intocaveis.md).

## Problema

O site do Nacional 2027 é estático: o conteúdo vive em `src/content/site.ts`, as inscrições são um link externo ou um email, e só quem mexe no código consegue atualizar notícias, documentos ou resultados. A APCV quer organizar os seus **Eventos** a partir deste site: receber **Inscrições**, gerir a **Frota**, publicar conteúdo e, mais tarde, cobrar inscrições e verificar licenças.

## Solução

Migrar o site para Next.js (App Router), com login no Clerk e dados no Convex, alojado na Vercel, em cinco fases. Cada fase é entregue e posta a funcionar antes de começar a seguinte.

### Regra transversal: as páginas públicas não mudam

Todas as 18 rotas públicas ficam iguais ao píxel em 375 px, 768 px e 1440 px. Comparam-se capturas de ecrã tiradas antes e depois (a contagem decrescente e as animações são fixadas durante a captura). Esta comparação volta a correr em qualquer tarefa que toque numa página pública. Nenhuma página pública ganha botão "Entrar". As páginas novas (login, inscrição, `/admin`) usam as mesmas cores, fontes e componentes.

### Fase 1: migração

- Next.js App Router com exatamente os URLs atuais, incluindo `/noticias/[slug]` e a página 404.
- Tailwind v4, `styles.css`, fontes e `public/` sem alterações.
- O conteúdo continua em `site.ts`.
- O idioma passa de `localStorage` para um cookie, para o servidor gerar a página no idioma certo. O botão PT/EN mantém-se igual e não há `/en` no URL.
- Mantém-se o comportamento de scroll: topo ao mudar de página, e scroll suave para a âncora quando há `#hash`.
- As meta tags de `index.html` (Open Graph, `theme-color`, favicons) passam para os metadados do Next.js com os mesmos valores.
- O `vercel.json` deixa de ter o rewrite de SPA e mantém as regras de cache.

### Fase 2: login e permissões

- Clerk com código por email e com Google, ecrãs em PT e EN.
- Qualquer conta pode ser **Responsável da inscrição**.
- **Organizador** é uma permissão a mais, dada à mão a pessoas da equipa da APCV, e cobre todos os **Eventos**.
- O Velejador entra a partir de `/inscricoes`, e o Organizador por `/admin`.

### Fase 3: inscrições

- Um **Evento** tem **Período de inscrições** (abertura e fecho), número mínimo e máximo de **Tripulantes** e um **Clube organizador**.
- A **Frota** passa para o Convex, carregada com os barcos de `site.ts`.
- Uma **Inscrição** tem um **Responsável da inscrição**, um **Barco** escolhido da **Frota** (ou "Barco não listado", que fica à espera de um Organizador) e uma **Tripulação** com exatamente um **Timoneiro**.
- De cada **Tripulante** guardam-se o nome, o número de licença da FPV e o clube.
- O Responsável da inscrição pode não ser Tripulante.
- Regras:
  - Uma **Inscrição** por **Barco** em cada **Evento**.
  - Cada **Tripulante** só pode estar num **Barco** em cada **Evento**.
  - O número de **Tripulantes** tem de estar entre o mínimo e o máximo do **Evento**.
  - Só se pode submeter durante o **Período de inscrições**.
- Estados: **Submetida**, **Aceite**, **Recusada** e **Cancelada**. Aceitar e recusar é com o Organizador. Cancelar é com o Responsável, durante o Período de inscrições.
- Consentimento RGPD obrigatório, com ligação à política de privacidade da APCV. O Responsável declara que tem autorização dos Tripulantes.
- Avisos por email:
  - Para o Responsável, quando submete a inscrição.
  - Para o Responsável, quando a inscrição é aceite ou recusada.
  - Para os Organizadores, a cada nova inscrição.
- `/inscricoes` mostra "abertas" ou "abrem em breve" conforme o Período de inscrições do Nacional 2027. Isto substitui `EVENT.entriesUrl`.

### Fase 4: conteúdo editável

- Passam para o Convex, editáveis em `/admin`: **Notícias**, **Documentos oficiais** e **Resultados** (com o PDF carregado no painel), **Programa** e as datas e local do **Evento**.
- **Documentos oficiais**, **Resultados** e **Programa** pertencem a um **Evento**.
- Uma **Notícia** é da APCV e pode estar ligada a um **Evento**.
- O PT é obrigatório e o EN opcional. Quando falta o EN, o site em inglês mostra o PT.
- Ficam no código: os textos fixos das páginas, as Perguntas frequentes, os Parceiros e a Galeria.

## Fora do âmbito

- Fase 5 (pagamentos e licenças): fica para uma sessão de decisão própria.
- Gestão de sócios e quotas de um clube.
- Plataforma para vários clubes ou classes.
- Organizadores nomeados por Evento.
- Lista pública de inscritos.
- Páginas públicas para Eventos que não sejam o Nacional 2027.
- Data de nascimento e categorias por idade dos Tripulantes.

## Tarefas

Em [issues/](./issues/), numeradas pela ordem em que devem ser feitas. A linha `Blocked by:` de cada uma indica de que tarefas depende.
