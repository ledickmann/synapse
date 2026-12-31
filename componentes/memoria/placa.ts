// O que a placa de Quem faz mostra da memória: os bytes, o destaque e o chip que a pessoa escolheu.
import { focoDaEscrita, janelaDe, lerChip, type Foco } from './foco'
import { BASE, BYTES_DA_JANELA, CHIPS, decodificar, emHex, MAPA, TAMANHO } from './mapa'
import type { Memoria } from './memoria'

export type EstadoDaPlaca = {
  /** Os 16 bytes à mostra, a partir de `janela`. */
  readonly bytes: readonly number[]
  readonly janela: number
  readonly foco: Foco
  /** Chip lido por um clique, ou `null` enquanto o destaque não é de ninguém. */
  readonly escolhido: number | null
  /** Quantos bits da escrita em destaque já pousaram no chip, ou `null` com ela toda gravada. */
  readonly pousados: number | null
}

/** De onde a placa parte: o começo do desenho que a rede lê. */
const COMECO: Foco = { endereco: MAPA.desenho[0], bytes: 1, modo: 'leitura' }
const ASSINATURA: Foco = { endereco: MAPA.assinatura[0], bytes: 1, modo: 'leitura' }
/** Latitude e longitude cabem numa batida: os oito chips respondem juntos. */
const COORDENADAS: Foco = { endereco: MAPA.latitude[0], bytes: CHIPS, modo: 'leitura' }

/** Um byte no meio da troca: os bits que pousaram, do mais alto para o mais baixo, sobre os de antes. */
export function noMeioDaTroca(antes: number, depois: number, pousados: number): number {
  const chegaram = (0xff << (8 - Math.min(8, Math.max(0, pousados)))) & 0xff
  return (depois & chegaram) | (antes & ~chegaram & 0xff)
}

/** Acompanha uma memória enquanto alguém assina. `comeco` é o que ela mostra ao chegar. */
export function criarPlaca(memoria: Memoria, comeco: Foco | null = null) {
  const ouvintes = new Set<() => void>()
  let antesDaAssinatura: Pick<EstadoDaPlaca, 'foco' | 'escolhido' | 'pousados'> | null = null

  const mostrar = (foco: Foco, escolhido: number | null, pousados: number | null = null): EstadoDaPlaca => {
    const janela = janelaDe(foco.endereco)
    return {
      bytes: Array.from({ length: BYTES_DA_JANELA }, (_, i) => {
        const byte = memoria.ler(janela + i)
        const trocando = pousados !== null && foco.antes !== undefined && janela + i === foco.endereco
        return trocando ? noMeioDaTroca(foco.antes, byte, pousados) : byte
      }),
      janela,
      foco,
      escolhido,
      pousados,
    }
  }
  let estado = mostrar(comeco ?? COMECO, null)

  const mudar = (foco: Foco, escolhido: number | null, pousados: number | null = null) => {
    estado = mostrar(foco, escolhido, pousados)
    for (const ouvir of ouvintes) ouvir()
  }
  const lerUm = (foco: Foco) => {
    antesDaAssinatura = null
    mudar(foco, decodificar(foco.endereco).chip)
  }
  let largarMemoria = () => {}

  return {
    estado: () => estado,
    assinar(ouvinte: () => void) {
      if (ouvintes.size === 0) {
        estado = mostrar(estado.foco, estado.escolhido, estado.pousados)
        largarMemoria = memoria.assinar((escritas) => {
          const novo = focoDaEscrita(escritas)
          if (novo) antesDaAssinatura = null
          if (novo) mudar(novo, null)
          else mudar(estado.foco, estado.escolhido, estado.pousados)
        })
      }
      ouvintes.add(ouvinte)
      return () => {
        ouvintes.delete(ouvinte)
        if (ouvintes.size === 0) largarMemoria()
      }
    },
    tocarChip: (chip: number) => lerUm(lerChip(chip, estado.janela, estado.foco, estado.escolhido)),
    /** Lê o byte seguinte ao último lido, na ordem dos endereços. */
    lerProximo() {
      const { foco, escolhido } = estado
      const seguinte = BASE + ((foco.endereco - BASE + 1) % TAMANHO)
      lerUm({ endereco: escolhido === null ? estado.janela : seguinte, bytes: 1, modo: 'leitura' })
    },
    lerCoordenadas() {
      antesDaAssinatura = null
      mudar(COORDENADAS, null)
    },
    /** O Dendê vai soldar a última escrita: até os bits pousarem, a placa mostra o byte de antes. Diz se há o que soldar. */
    receber(): boolean {
      const { foco, escolhido } = estado
      if (foco.modo !== 'escrita' || foco.antes === undefined) return false
      mudar(foco, escolhido, 0)
      return true
    },
    /** Quantos bits já pousaram. Com os oito, a escrita aparece inteira. */
    pousar(quantos: number) {
      const { foco, escolhido, pousados } = estado
      if (pousados !== null && pousados !== quantos) mudar(foco, escolhido, quantos >= 8 ? null : quantos)
    },
    /** Com o ponteiro ou o foco na linha direta, a placa lê a assinatura; depois, volta ao que mostrava. */
    lerAssinatura(lendo: boolean) {
      if (lendo) {
        antesDaAssinatura ??= estado
        mudar(ASSINATURA, null)
      } else if (antesDaAssinatura) {
        mudar(antesDaAssinatura.foco, antesDaAssinatura.escolhido, antesDaAssinatura.pousados)
        antesDaAssinatura = null
      }
    },
  }
}

export type Placa = ReturnType<typeof criarPlaca>

/** O que aconteceu no destaque, em poucas palavras. */
export function legendaDo({ foco, bytes, janela, pousados }: EstadoDaPlaca): string {
  if (foco.bytes > 1) return 'os 8 chips de uma vez'
  const { chip } = decodificar(foco.endereco)
  if (pousados !== null) return `chip ${chip} recebendo`
  const byte = emHex(bytes[foco.endereco - janela] ?? 0)
  return `chip ${chip} ${foco.modo === 'escrita' ? 'recebeu' : 'guarda'} ${byte}`
}
