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
}

/** De onde a placa parte: o começo do desenho que a rede lê. */
const COMECO: Foco = { endereco: MAPA.desenho[0], bytes: 1, modo: 'leitura' }
const ASSINATURA: Foco = { endereco: MAPA.assinatura[0], bytes: 1, modo: 'leitura' }
/** Latitude e longitude cabem numa batida: os oito chips respondem juntos. */
const COORDENADAS: Foco = { endereco: MAPA.latitude[0], bytes: CHIPS, modo: 'leitura' }

/** Acompanha uma memória enquanto alguém assina. `comeco` é o que ela mostra ao chegar. */
export function criarPlaca(memoria: Memoria, comeco: Foco | null = null) {
  const ouvintes = new Set<() => void>()
  let antesDaAssinatura: Pick<EstadoDaPlaca, 'foco' | 'escolhido'> | null = null

  const mostrar = (foco: Foco, escolhido: number | null): EstadoDaPlaca => {
    const janela = janelaDe(foco.endereco)
    return {
      bytes: Array.from({ length: BYTES_DA_JANELA }, (_, i) => memoria.ler(janela + i)),
      janela,
      foco,
      escolhido,
    }
  }
  let estado = mostrar(comeco ?? COMECO, null)

  const mudar = (foco: Foco, escolhido: number | null) => {
    estado = mostrar(foco, escolhido)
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
        estado = mostrar(estado.foco, estado.escolhido)
        largarMemoria = memoria.assinar((escritas) => {
          const novo = focoDaEscrita(escritas)
          if (novo) antesDaAssinatura = null
          mudar(novo ?? estado.foco, novo ? null : estado.escolhido)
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
    /** Com o ponteiro ou o foco na linha direta, a placa lê a assinatura; depois, volta ao que mostrava. */
    lerAssinatura(lendo: boolean) {
      if (lendo) {
        antesDaAssinatura ??= estado
        mudar(ASSINATURA, null)
      } else if (antesDaAssinatura) {
        mudar(antesDaAssinatura.foco, antesDaAssinatura.escolhido)
        antesDaAssinatura = null
      }
    },
  }
}

/** O que aconteceu no destaque, em poucas palavras. */
export function legendaDo({ foco, bytes, janela }: EstadoDaPlaca): string {
  if (foco.bytes > 1) return 'os 8 chips de uma vez'
  const { chip } = decodificar(foco.endereco)
  const byte = emHex(bytes[foco.endereco - janela] ?? 0)
  return `chip ${chip} ${foco.modo === 'escrita' ? 'recebeu' : 'guarda'} ${byte}`
}
