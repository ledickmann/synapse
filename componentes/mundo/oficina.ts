// Roda num Web Worker: as contas do mundo tomam centenas de milissegundos num celular, e aqui a página não espera por elas.
import { LUGARES, pintarNeuronio, type CamadaNeuronio } from './camadas'
import { CEU_FOLGA, pintarCeu, type Ceu } from './ceu'

/** O que falta preparar: um céu para uma tela de `w` por `h` células, os neurônios ou os dois. */
export type Pedido = { readonly ceu: { readonly w: number; readonly h: number } | null; readonly neuronios: boolean }

/** Partes prontas, na ordem em que saem: o céu cobre a tela inteira e vem antes. */
export type Entrega =
  | { readonly parte: 'ceu'; readonly ceu: Ceu }
  | { readonly parte: 'neuronios'; readonly camadas: readonly CamadaNeuronio[] }

function entregar(entrega: Entrega, transfer: Transferable[]): void {
  self.postMessage(entrega, { transfer })
}

self.addEventListener('message', ({ data: { ceu, neuronios } }: MessageEvent<Pedido>) => {
  if (ceu) {
    const pintado = pintarCeu(ceu.w, ceu.h + CEU_FOLGA)
    entregar({ parte: 'ceu', ceu: pintado }, [pintado.celulas.buffer])
  }
  if (neuronios) {
    // De trás para a frente, na ordem de pintar.
    const camadas = LUGARES.toSorted((a, b) => b.z - a.z).map(pintarNeuronio)
    entregar(
      { parte: 'neuronios', camadas },
      camadas.map(({ celulas }) => celulas.buffer),
    )
  }
})
