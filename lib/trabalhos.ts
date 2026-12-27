/** Categoria de entrega usada para filtrar, rotular o botão e diferenciar o destaque visual do trabalho. */
export type CategoriaTrabalho = 'site' | 'sistema' | 'loja'

/** Natureza factual do trabalho para rotulagem transparente entre caso real e amostra (CDC art. 37). */
export type NaturezaTrabalho = 'real' | 'demonstrativo'

/** Metadados puros de um trabalho exibido no portfólio (sem visual, G21). */
export type Trabalho = {
  readonly id: string
  readonly nome: string
  readonly tipo: string
  readonly categoria: CategoriaTrabalho
  readonly natureza: NaturezaTrabalho
  /** Contexto curto de produção exibido diretamente no cartão fora do painel recolhido, quando aplicável. */
  readonly destaque?: string
  /** Resumo factual exibido ao abrir o painel de detalhes do cartão. */
  readonly detalhe: string
  /** Caminho em public/trabalhos/ (4:3, 1200×900) ou null enquanto pendente. */
  readonly imagem: string | null
  /** Variante responsiva em public/trabalhos/ (4:3, 640×480) para srcSet, quando disponível. */
  readonly imagemPequena?: string | null
  readonly link: string | null
  /** URL pública do repositório no GitHub, quando aplicável. */
  readonly repositorio?: string | null
}

/** Catálogo completo de trabalhos liberados pelo Lucas em ordem de exibição (caso real em destaque). */
export const TRABALHOS: readonly Trabalho[] = [
  {
    id: 'belezuura',
    nome: 'Belezuura',
    tipo: 'Loja virtual de moda feminina e beleza, com coleções e catálogo',
    categoria: 'loja',
    natureza: 'real',
    destaque:
      'Sou cofundador desta loja. Ela precisava ser mais rápida e se conectar a mais sistemas. Cuidei da mudança da Wix para a Shopify sem tirar a loja do ar.',
    detalhe: 'O que você encontra lá: busca, coleções e catálogo por categoria, no computador e no celular.',
    imagem: '/trabalhos/belezuura-colecoes.webp',
    imagemPequena: '/trabalhos/belezuura-colecoes-640.webp',
    link: 'https://belezuura.com.br/',
    repositorio: null,
  },
  {
    id: 'maos-de-tesoura',
    nome: 'Mãos de Tesoura',
    tipo: 'Site de barbearia, com serviços, equipe e contato',
    categoria: 'site',
    natureza: 'demonstrativo',
    detalhe:
      'Mostra os serviços, os horários e o contato direto, pensado para o celular. Serve de exemplo para quem atende com hora marcada.',
    imagem: '/trabalhos/maos-de-tesoura.webp',
    imagemPequena: '/trabalhos/maos-de-tesoura-640.webp',
    link: 'https://ledickmann.github.io/maos-de-tesoura/',
    repositorio: 'https://github.com/ledickmann/maos-de-tesoura',
  },
  {
    id: 'smash-burguer',
    nome: 'Smash Burger',
    tipo: 'Sistema de delivery de hambúrgueres, com cardápio personalizável e painel',
    categoria: 'sistema',
    natureza: 'demonstrativo',
    detalhe:
      'Cardápio personalizável, carrinho, histórico de pedidos e painel de gestão, pensados para o celular. Serve de exemplo para quem vende por pedido.',
    imagem: '/trabalhos/smash-burguer.webp',
    imagemPequena: '/trabalhos/smash-burguer-640.webp',
    link: 'https://ledickmann.github.io/smash-burguer/#/',
    repositorio: 'https://github.com/ledickmann/smash-burguer',
  },
]

/** Só os trabalhos já liberados, com link. */
export const TRABALHOS_REAIS: readonly Trabalho[] = TRABALHOS.filter((t) => t.link !== null)
