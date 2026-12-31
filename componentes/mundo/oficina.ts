// Roda num Web Worker: as contas do mundo tomam centenas de milissegundos num celular, e aqui a página não espera por elas.
import { LUGARES, pintarNeuronio, type CamadaNeuronio } from './camadas'
import { CEU_FOLGA, pintarCeu, type Ceu } from './ceu'
import { pintarReceptor, pintarTerminal, type PecaDaSinapse } from './sinapse'

/** O que falta preparar: um céu para uma tela de `w` por `h` células, os neurônios e a sinapse em algumas escalas. */
export type Pedido = {
  readonly ceu: { readonly w: number; readonly h: number } | null
  readonly neuronios: boolean
  readonly terminais: readonly number[]
  readonly receptores: readonly number[]
}

export type PecaPorEscala = { readonly escala: number; readonly peca: PecaDaSinapse }

/** Partes prontas, na ordem em que saem: o céu cobre a tela inteira e vem antes. */
export type Entrega =
  | { readonly parte: 'ceu'; readonly ceu: Ceu }
  | { readonly parte: 'neuronios'; readonly camadas: readonly CamadaNeuronio[] }
  | {
      readonly parte: 'sinapse'
      readonly terminais: readonly PecaPorEscala[]
      readonly receptores: readonly PecaPorEscala[]
    }
  | { readonly parte: 'fim' }

function entregar(entrega: Entrega, transfer: Transferable[] = []): void {
  self.postMessage(entrega, { transfer })
}

self.addEventListener('message', ({ data }: MessageEvent<Pedido>) => {
  if (data.ceu) {
    const ceu = pintarCeu(data.ceu.w, data.ceu.h + CEU_FOLGA)
    entregar({ parte: 'ceu', ceu }, [ceu.celulas.buffer])
  }
  if (data.neuronios) {
    // De trás para a frente, na ordem de pintar.
    const camadas = LUGARES.toSorted((a, b) => b.z - a.z).map(pintarNeuronio)
    entregar(
      { parte: 'neuronios', camadas },
      camadas.map(({ celulas }) => celulas.buffer),
    )
  }
  if (data.terminais.length + data.receptores.length > 0) {
    const terminais = data.terminais.map((escala) => ({ escala, peca: pintarTerminal(escala) }))
    const receptores = data.receptores.map((escala) => ({ escala, peca: pintarReceptor(escala) }))
    entregar(
      { parte: 'sinapse', terminais, receptores },
      [...terminais, ...receptores].map(({ peca }) => peca.celulas.buffer),
    )
  }
  entregar({ parte: 'fim' })
})
