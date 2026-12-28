# Separador Jogo no cabeçalho

O cabeçalho ganha o separador **Jogo** (`/jogo`), com o jogo de regata do Vouga na Ria de Aveiro. É uma exceção à [ADR 0003](0003-paginas-publicas-intocaveis.md): o menu muda em todas as páginas públicas, por isso a referência da comparação visual tem de ser atualizada.

O jogo é uma página estática autónoma em `public/jogo-regata/`, mostrada numa moldura (`iframe`), para os estilos, o teclado e o three.js não tocarem no resto do site.
