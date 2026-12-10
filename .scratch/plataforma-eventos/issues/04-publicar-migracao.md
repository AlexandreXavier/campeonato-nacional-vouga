# Publicar a migração na Vercel

Status: ready-for-human
Fase: 1
Blocked by: 02, 03

## O quê

Publicar o branch da migração numa pré-visualização da Vercel, correr a comparação da tarefa 01 contra o URL de pré-visualização, rever à mão e fazer merge para `main`.

## Critérios de aceitação

- [ ] A comparação contra a pré-visualização dá diferença zero.
- [ ] A imagem de partilha (`og-image.jpg`) e os favicons funcionam no URL de pré-visualização.
- [ ] Depois do merge, a produção (`campeonato-nacional-vouga.vercel.app`) está em Next.js, sem regressões.
