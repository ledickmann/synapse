// O encontro do motor da rede com o azul: a agenda dos dois e a última medida do quadriculado.
import type { GeometriaRede } from './geometria'
import { criarAgendaDaRede } from './obra'

function criarCanteiro() {
  const ouvintes = new Set<(mudouDeLugar: boolean) => void>()
  let geometria: GeometriaRede | null = null
  const avisar = (mudouDeLugar: boolean) => {
    for (const ouvir of ouvintes) ouvir(mudouDeLugar)
  }
  const agenda = criarAgendaDaRede()

  return {
    ...agenda,
    pedir(...pedido: Parameters<typeof agenda.pedir>) {
      const prazo = agenda.pedir(...pedido)
      avisar(false)
      return prazo
    },
    geometria: () => geometria,
    /** O motor mediu a rede. `null`: ela saiu da página. */
    posicionar(nova: GeometriaRede | null) {
      geometria = nova
      if (!nova) agenda.limpar()
      avisar(true)
    },
    assinar(ouvir: (mudouDeLugar: boolean) => void): () => void {
      ouvintes.add(ouvir)
      return () => ouvintes.delete(ouvir)
    },
  }
}

export const canteiro = criarCanteiro()
