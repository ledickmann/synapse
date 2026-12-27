// O que sai da mão de um Dendê e atravessa a página: marreta, sinal, raio e os bits que ele ergue. Só contas e desenho,
// em células, com a origem no canto do canvas.
import { desenharGolpe, desenharMarretaNoAr, LANCE, MAO_DO_LANCE } from './acoes-bater'
import { ARREMESSO, desenharBits, desenharSinal, DESCARGA, MAO_DO_ARREMESSO } from './acoes-enviar'
import type { Ato } from './atos'
import type { Ponto } from './bracos'
import { ALTURA_DENDE_32, LARGURA_DENDE_32 } from './dende'
import type { Pincel } from './pincel'
import { desenharRaio } from './raio'

/** Um trajeto: quanto dura, quando acerta, e o desenho dele em cada instante. */
export type Trajeto = {
  readonly duracaoMs: number
  readonly impactoMs: number
  /** Quanto dele já passou quando começa: o relógio anda de 66 em 66 ms, e o golpe tem prazo. */
  readonly adiantadoMs: number
  /** Cantos do que é desenhado, para o canvas ter só o tamanho dele. */
  readonly caixa: { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
  readonly desenhar: (p: Pincel, tMs: number) => void
}

const MEIO: Ponto = [LARGURA_DENDE_32 / 2, ALTURA_DENDE_32 / 2]
/** Folga em volta do caminho: o arco sobe, a marreta gira e as faíscas caem. */
const FOLGA = { lados: 26, alto: 40, baixo: 24 } as const
/** Os bits ficam no ar até aqui e somem todos juntos. */
const BITS_NO_AR_MS = 1000

/** Sem isto, a marreta cairia um passo atrasada, e o sinal, que voa mais, passaria do prazo. */
export const ADIANTADO_MS = { marreta: 66, sinal: 160 } as const

const caixaDe = (...pontos: readonly Ponto[]) => ({
  x0: Math.min(...pontos.map(([x]) => x)) - FOLGA.lados,
  y0: Math.min(...pontos.map(([, y]) => y)) - FOLGA.alto,
  x1: Math.max(...pontos.map(([x]) => x)) + FOLGA.lados,
  y1: Math.max(...pontos.map(([, y]) => y)) + FOLGA.baixo,
})

/** Lugar da mão direita, que é a de lançar, a partir do meio do corpo. */
const maoDe = ([x, y]: Ponto, [mx, my]: Ponto): Ponto => [x + mx - MEIO[0], y + my - MEIO[1]]

function marreta(meio: Ponto, alvo: Ponto): Trajeto {
  const mao = maoDe(meio, MAO_DO_LANCE)
  return {
    duracaoMs: LANCE.duracaoMs,
    impactoMs: LANCE.impactoMs,
    adiantadoMs: ADIANTADO_MS.marreta,
    caixa: caixaDe(mao, alvo),
    desenhar(p, tMs) {
      desenharMarretaNoAr(p, tMs, mao, alvo)
      desenharGolpe(p, tMs - LANCE.impactoMs, alvo)
    },
  }
}

function sinal(meio: Ponto, alvo: Ponto): Trajeto {
  const mao = maoDe(meio, MAO_DO_ARREMESSO)
  const impactoMs = ARREMESSO.soltaMs + ARREMESSO.vooMs
  return {
    duracaoMs: impactoMs + 300,
    impactoMs,
    adiantadoMs: ADIANTADO_MS.sinal,
    caixa: caixaDe(mao, alvo),
    desenhar(p, tMs) {
      const desde = tMs - impactoMs
      if (desde < 120) desenharSinal(p, tMs - ARREMESSO.soltaMs, mao, alvo, p.paleta.dourado)
      if (desde >= 0) p.faiscas(alvo[0], alvo[1], desde, { semente: 9, quantas: 10 })
    },
  }
}

function raio(meio: Ponto, alvo: Ponto): Trajeto {
  const fimMs = DESCARGA.impactoMs + DESCARGA.luzMs
  return {
    duracaoMs: fimMs,
    impactoMs: DESCARGA.impactoMs,
    adiantadoMs: 0,
    caixa: caixaDe(meio, alvo),
    desenhar(p, tMs) {
      const aceso = tMs - DESCARGA.impactoMs
      if (aceso < 0) p.halo(meio[0], meio[1], 9, tMs / DESCARGA.impactoMs, p.destaque)
      else desenharRaio(p, meio, alvo, p.destaque, 3 + Math.floor(aceso / 66))
    },
  }
}

/** Os 8 bits de um byte, em leque sobre a cabeça dele. */
function bits(meio: Ponto, byte: number): Trajeto {
  const canto: Ponto = [meio[0] - MEIO[0], meio[1] - MEIO[1]]
  return {
    duracaoMs: BITS_NO_AR_MS,
    impactoMs: 320,
    adiantadoMs: 0,
    caixa: caixaDe(meio),
    desenhar: (p, tMs) => desenharBits(p.mover(canto[0], canto[1]), tMs, byte, p.paleta.azul),
  }
}

/** O que sai de quem reage. `byte` só importa para quem ergue bits. */
export function trajetoDe(ato: Ato, meio: Ponto, alvo: Ponto, byte: number): Trajeto {
  switch (ato) {
    case 'assustar':
      return bits(meio, byte)
    case 'arremessar':
      return sinal(meio, alvo)
    case 'raio':
      return raio(meio, alvo)
    default:
      return marreta(meio, alvo)
  }
}

/* ---------- A visita do que voa ---------- */

export const VISITA = { duracaoMs: 1130, chegaMs: 160, lancaMs: 30, saiMs: 760 } as const
/** Quanto do corpo dele entra na tela. */
const ENTRA = 24

/** Quantas células para dentro da borda está o meio do corpo: começa escondido, entra, para e volta. */
export function avancoDaVisita(tMs: number): number {
  const fora = -MEIO[0] - 6
  const suave = (k: number) => k * k * (3 - 2 * k)
  const entrou = suave(Math.min(1, Math.max(0, tMs / VISITA.chegaMs)))
  const saiu = suave(Math.min(1, Math.max(0, (tMs - VISITA.saiMs) / (VISITA.duracaoMs - VISITA.saiMs))))
  return fora + (ENTRA - fora) * (entrou - saiu)
}

/** A marreta de quem veio de fora: sai assim que ele entra. `borda` é a coluna por onde ele entra. */
export function visita(borda: number, lado: -1 | 1, y: number, alvo: Ponto): Trajeto {
  const meio: Ponto = [borda + lado * ENTRA, y]
  const lance = marreta(meio, alvo)
  return {
    ...lance,
    duracaoMs: VISITA.duracaoMs,
    impactoMs: lance.impactoMs + VISITA.lancaMs,
    desenhar: (p, tMs) => lance.desenhar(p, tMs - VISITA.lancaMs),
  }
}
