# As páginas públicas ficam iguais ao píxel e sem botão de login

A [ADR 0004](0004-condicoes-do-campo-de-regatas.md) admite uma exceção para a ligação a Condições no submenu Velejadores. O cabeçalho admite também os separadores [Jogo](0006-separador-jogo.md) e [Regata](0007-regata-virtual.md).

Por decisão da organização, a migração não pode alterar em nada o aspeto do site público. Todas as rotas existentes têm de ficar iguais ao píxel em telemóvel (375 px), tablet (768 px) e desktop (1440 px), e isso é verificado com capturas de ecrã comparadas antes e depois. Por isso não há nenhum "Entrar" no cabeçalho nem no rodapé: o Velejador chega ao login pelo botão de `/inscricoes` e o Organizador por um URL direto (`/admin`). As páginas novas (login, inscrição, painel) seguem as mesmas cores, fontes e componentes.
