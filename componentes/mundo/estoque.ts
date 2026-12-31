// Imagens prontas do mundo. Ficam entre um play e outro: ligar de novo não prepara tudo outra vez.
import type { PaletaPixel } from '../pixel/paleta'
import { coresDoNeuronio, type CamadaNeuronio } from './camadas'
import { CEU_FOLGA, coresDoCeu } from './ceu'
import type { Entrega, PecaPorEscala, Pedido } from './oficina'
import { coresDaSinapse, type PecaDaSinapse } from './sinapse'
import { revelar } from './tela'

/** O mesmo desenho nas duas versões: a de sempre e a que fica atrás de um texto (X14). */
export type Imagem = { readonly claro: HTMLCanvasElement; readonly escuro: HTMLCanvasElement }
type Tamanho = { readonly w: number; readonly h: number }
type CeuPronto = Tamanho & { readonly imagem: Imagem }
type NeuronioPronto = { readonly camada: Omit<CamadaNeuronio, 'celulas'>; readonly imagem: Imagem }
type PecaPronta = Omit<PecaDaSinapse, 'celulas'> & { readonly imagem: Imagem }

export const estoque = {
  ceu: null as CeuPronto | null,
  neuronios: [] as readonly NeuronioPronto[],
  terminais: new Map<number, PecaPronta>(),
  receptores: new Map<number, PecaPronta>(),
}

type Desenho = Tamanho & { readonly celulas: Uint8Array }

function revelarImagem({ celulas, w, h }: Desenho, coresDe: (escuro: boolean) => Uint32Array): Imagem {
  return { claro: revelar(celulas, w, h, coresDe(false)), escuro: revelar(celulas, w, h, coresDe(true)) }
}

function guardar(entrega: Entrega, paleta: PaletaPixel): void {
  if (entrega.parte === 'ceu') {
    const { w, h } = entrega.ceu
    const imagem = revelarImagem(entrega.ceu, (escuro) => coresDoCeu(paleta, escuro))
    estoque.ceu = { w, h: h - CEU_FOLGA, imagem }
  }
  if (entrega.parte === 'neuronios') {
    estoque.neuronios = entrega.camadas.map((desenho) => {
      const { lugar, w, h, raizX, raizY } = desenho
      const camada = { lugar, w, h, raizX, raizY }
      return { camada, imagem: revelarImagem(desenho, (escuro) => coresDoNeuronio(paleta, escuro)) }
    })
  }
  if (entrega.parte === 'sinapse') {
    const por = (destino: Map<number, PecaPronta>, pecas: readonly PecaPorEscala[]) => {
      for (const { escala, peca } of pecas) {
        const { w, h, ancoraX, ancoraY } = peca
        const imagem = revelarImagem(peca, (escuro) => coresDaSinapse(paleta, escuro))
        destino.set(escala, { w, h, ancoraX, ancoraY, imagem })
      }
    }
    por(estoque.terminais, entrega.terminais)
    por(estoque.receptores, entrega.receptores)
  }
}

/** Um céu que precisa crescer cresce em blocos, em células: arrastar a borda da janela não pede um a cada passo. */
const BLOCO_DO_CEU = 64

const cobre = (ceu: Tamanho | null, tela: Tamanho) => ceu !== null && ceu.w >= tela.w && ceu.h >= tela.h

/** O céu pronto já cobre uma tela deste tamanho? */
export const ceuCobre = (tela: Tamanho) => cobre(estoque.ceu, tela)

function ladoDoCeu(preciso: number, atual: number): number {
  if (atual === 0) return preciso
  return preciso <= atual ? atual : Math.ceil(preciso / BLOCO_DO_CEU) * BLOCO_DO_CEU
}

type Encomenda = Tamanho & { readonly escalas: Pick<Pedido, 'terminais' | 'receptores'> }

/** Pede à oficina só o que ainda não está pronto e avisa a cada parte que chega. */
export function criarEncomendas(paleta: PaletaPixel, aoChegar: () => void, aoFalhar: () => void) {
  let oficina: Worker | null = null
  let emCurso: Pedido | null = null

  const encerrar = () => {
    oficina?.terminate()
    oficina = null
    emCurso = null
  }

  const pedir = ({ w, h, escalas }: Encomenda) => {
    const falta = (prontas: ReadonlyMap<number, unknown>, pedidas: readonly number[], vindo: readonly number[] = []) =>
      pedidas.filter((escala) => !prontas.has(escala) && !vindo.includes(escala))
    const tela = { w, h }
    // O preparo em curso já serve: recomeçar atrasaria o mundo a cada passo da janela.
    const jaVem =
      emCurso !== null &&
      cobre(emCurso.ceu ?? estoque.ceu, tela) &&
      falta(estoque.terminais, escalas.terminais, emCurso.terminais).length === 0 &&
      falta(estoque.receptores, escalas.receptores, emCurso.receptores).length === 0
    if (jaVem) return
    const ultimo = emCurso?.ceu ?? estoque.ceu
    encerrar()
    const pedido: Pedido = {
      ceu: ceuCobre(tela) ? null : { w: ladoDoCeu(w, ultimo?.w ?? 0), h: ladoDoCeu(h, ultimo?.h ?? 0) },
      neuronios: estoque.neuronios.length === 0,
      terminais: falta(estoque.terminais, escalas.terminais),
      receptores: falta(estoque.receptores, escalas.receptores),
    }
    if (!pedido.ceu && !pedido.neuronios && pedido.terminais.length + pedido.receptores.length === 0) return
    emCurso = pedido
    oficina = new Worker(new URL('./oficina.ts', import.meta.url), { type: 'module' })
    oficina.addEventListener('message', ({ data }: MessageEvent<Entrega>) => {
      if (data.parte === 'fim') {
        encerrar()
        return
      }
      guardar(data, paleta)
      aoChegar()
    })
    // Sem a oficina, a página fica no marrom liso, com tudo legível (X9).
    oficina.addEventListener('error', (evento) => {
      evento.preventDefault()
      encerrar()
      aoFalhar()
    })
    oficina.postMessage(pedido)
  }

  return { pedir, encerrar }
}
