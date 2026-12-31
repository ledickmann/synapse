// O que o mundo e a página contam um ao outro: que uma peça mudou de lugar sem mudar de tamanho, e onde está a sinapse.

const ouvintes = new Set<() => void>()

export function avisarPecas(): void {
  for (const ouvir of ouvintes) ouvir()
}

/** Devolve a função que para de ouvir. */
export function ouvirPecas(ouvir: () => void): () => void {
  ouvintes.add(ouvir)
  return () => ouvintes.delete(ouvir)
}

type PontoNaTela = { readonly x: number; readonly y: number }

let boca: () => PontoNaTela | null = () => null

/** Boca da sinapse na janela, de onde caem as gotas, ou `null` se nenhuma está à vista. */
export const bocaDaSinapse = (): PontoNaTela | null => boca()

/** Devolve a função que esquece este lugar. */
export function registrarBoca(onde: () => PontoNaTela | null): () => void {
  boca = onde
  return () => {
    if (boca === onde) boca = () => null
  }
}
