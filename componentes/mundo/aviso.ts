// Aviso de que uma peça da página mudou de lugar sem mudar o tamanho de nada, para o voo medir de novo.

const ouvintes = new Set<() => void>()

export function avisarPecas(): void {
  for (const ouvir of ouvintes) ouvir()
}

/** Devolve a função que para de ouvir. */
export function ouvirPecas(ouvir: () => void): () => void {
  ouvintes.add(ouvir)
  return () => ouvintes.delete(ouvir)
}
