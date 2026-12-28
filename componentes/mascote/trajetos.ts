// O que sai da mão de um Dendê e atravessa a página: marreta, sinal, raio e os bits que ele ergue. Só contas e desenho,
// em células, com a origem no canto do canvas.
import { desenharGolpe, desenharMarretaNoAr, LANCE, MAO_DO_LANCE, marretaNoAr } from './acoes-bater'
import { ARREMESSO, desenharBits, desenharSinal, DESCARGA, MAO_DO_ARREMESSO, sinalNoAr } from './acoes-enviar'
import type { Ato } from './atos'
import type { Ponto } from './bracos'
import { ALTURA_DENDE_32, LARGURA_DENDE_32 } from './dende'
import type { Pincel } from './pincel'
import { desenharRaio } from './raio'

/**
 * Uma tela do trajeto, só do tamanho do que ela mostra. Uma que cobrisse o caminho inteiro teria quase um milhão de
 * células quando o Dendê do menu lança até o canto oposto.
 */
export type TelaDoTrajeto = {
  readonly w: number
  readonly h: number
  /** Canto dela neste instante, ou `null` enquanto não há o que mostrar. */
  readonly canto: (tMs: number) => Ponto | null
  readonly desenhar: (p: Pincel, tMs: number) => void
}

/** Um trajeto: quanto dura, quando acerta, e o que aparece em cada instante. */
export type Trajeto = {
  readonly duracaoMs: number
  readonly impactoMs: number
  /** Quanto dele já passou quando começa: o relógio anda de 66 em 66 ms, e o golpe tem prazo. */
  readonly adiantadoMs: number
  /** A peça que voa e, quando ela sai do alvo, o golpe. */
  readonly telas: readonly [TelaDoTrajeto] | readonly [TelaDoTrajeto, TelaDoTrajeto]
}

const MEIO: Ponto = [LARGURA_DENDE_32 / 2, ALTURA_DENDE_32 / 2]
/** Folga em volta de um trajeto parado: o raio treme, e os bits abrem em leque. */
const FOLGA = { lados: 26, alto: 40, baixo: 24 } as const
/** Lado da tela que acompanha a peça: ela, girando, e o rastro. */
const LADO_DA_PECA = 72
/** Tela do golpe: o clarão, e as faíscas que sobem e caem. */
const GOLPE = { w: 88, h: 104, meioY: 46 } as const
/** Os bits ficam no ar até aqui e somem todos juntos. */
const BITS_NO_AR_MS = 1000

/** Sem isto, a marreta cairia um passo atrasada, e o sinal, que voa mais, passaria do prazo. */
export const ADIANTADO_MS = { marreta: 66, sinal: 160 } as const
/** Quando o sinal chega, a contar da reação. */
export const SINAL_CHEGA_MS = ARREMESSO.soltaMs + ARREMESSO.vooMs - ADIANTADO_MS.sinal

/** Tela que não anda, em volta de alguns pontos. */
function telaParada(pontos: readonly Ponto[], desenhar: TelaDoTrajeto['desenhar']): TelaDoTrajeto {
  const [xs, ys] = [pontos.map(([x]) => x), pontos.map(([, y]) => y)]
  const canto: Ponto = [Math.floor(Math.min(...xs) - FOLGA.lados), Math.floor(Math.min(...ys) - FOLGA.alto)]
  return {
    w: Math.ceil(Math.max(...xs) + FOLGA.lados) - canto[0],
    h: Math.ceil(Math.max(...ys) + FOLGA.baixo) - canto[1],
    canto: () => canto,
    desenhar,
  }
}

const telaDaPeca = (onde: (tMs: number) => Ponto | null, desenhar: TelaDoTrajeto['desenhar']): TelaDoTrajeto => ({
  w: LADO_DA_PECA,
  h: LADO_DA_PECA,
  canto(tMs) {
    const lugar = onde(tMs)
    return lugar && [Math.round(lugar[0] - LADO_DA_PECA / 2), Math.round(lugar[1] - LADO_DA_PECA / 2)]
  },
  desenhar,
})

const telaDoGolpe = ([x, y]: Ponto, impactoMs: number, desenhar: TelaDoTrajeto['desenhar']): TelaDoTrajeto => ({
  w: GOLPE.w,
  h: GOLPE.h,
  canto: (tMs) => (tMs < impactoMs ? null : [Math.round(x - GOLPE.w / 2), Math.round(y - GOLPE.meioY)]),
  desenhar,
})

/** Lugar da mão direita, que é a de lançar, a partir do meio do corpo. */
const maoDe = ([x, y]: Ponto, [mx, my]: Ponto): Ponto => [x + mx - MEIO[0], y + my - MEIO[1]]

function marreta(meio: Ponto, alvo: Ponto): Trajeto {
  const mao = maoDe(meio, MAO_DO_LANCE)
  return {
    duracaoMs: LANCE.duracaoMs,
    impactoMs: LANCE.impactoMs,
    adiantadoMs: ADIANTADO_MS.marreta,
    telas: [
      telaDaPeca(
        (tMs) => marretaNoAr(tMs, mao, alvo),
        (p, tMs) => desenharMarretaNoAr(p, tMs, mao, alvo),
      ),
      telaDoGolpe(alvo, LANCE.impactoMs, (p, tMs) => desenharGolpe(p, tMs - LANCE.impactoMs, alvo)),
    ],
  }
}

function sinal(meio: Ponto, alvo: Ponto, lado?: number): Trajeto {
  const mao = maoDe(meio, MAO_DO_ARREMESSO)
  const impactoMs = ARREMESSO.soltaMs + ARREMESSO.vooMs
  return {
    duracaoMs: impactoMs + 300,
    impactoMs,
    adiantadoMs: ADIANTADO_MS.sinal,
    telas: [
      telaDaPeca(
        (tMs) => (tMs >= ARREMESSO.soltaMs && tMs < impactoMs ? sinalNoAr(tMs - ARREMESSO.soltaMs, mao, alvo) : null),
        (p, tMs) => desenharSinal(p, tMs - ARREMESSO.soltaMs, mao, alvo, p.paleta.dourado, lado),
      ),
      telaDoGolpe(alvo, impactoMs, (p, tMs) => {
        const desde = tMs - impactoMs
        if (desde < 120) desenharSinal(p, tMs - ARREMESSO.soltaMs, mao, alvo, p.paleta.dourado, lado)
        p.faiscas(alvo[0], alvo[1], desde, { semente: 9, quantas: 10 })
      }),
    ],
  }
}

function raio(meio: Ponto, alvo: Ponto): Trajeto {
  const fimMs = DESCARGA.impactoMs + DESCARGA.luzMs
  return {
    duracaoMs: fimMs,
    impactoMs: DESCARGA.impactoMs,
    adiantadoMs: 0,
    telas: [
      telaParada([meio, alvo], (p, tMs) => {
        const aceso = tMs - DESCARGA.impactoMs
        if (aceso < 0) p.halo(meio[0], meio[1], 9, tMs / DESCARGA.impactoMs, p.destaque)
        else desenharRaio(p, meio, alvo, p.destaque, 3 + Math.floor(aceso / 66))
      }),
    ],
  }
}

/** Os 8 bits de um byte, em leque sobre a cabeça dele. */
function bits(meio: Ponto, byte: number): Trajeto {
  const canto: Ponto = [meio[0] - MEIO[0], meio[1] - MEIO[1]]
  return {
    duracaoMs: BITS_NO_AR_MS,
    impactoMs: 320,
    adiantadoMs: 0,
    telas: [telaParada([meio], (p, tMs) => desenharBits(p.mover(canto[0], canto[1]), tMs, byte, p.paleta.azul))],
  }
}

/** Um bit para cada neurônio do fundo, que acendem com ele. */
const SETE_NEURONIOS = 0b0111_1111

/** O que sai de quem reage. `byte` só importa para quem ergue bits, e `lado`, para o bloco de uma carga. */
export function trajetoDe(ato: Ato, meio: Ponto, alvo: Ponto, byte: number, lado?: number): Trajeto {
  switch (ato) {
    case 'assustar':
      return bits(meio, byte)
    case 'comemorar':
      return bits(meio, SETE_NEURONIOS)
    case 'arremessar':
      return sinal(meio, alvo, lado)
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
  const depois = ({ canto, desenhar, ...tela }: TelaDoTrajeto): TelaDoTrajeto => ({
    ...tela,
    canto: (tMs) => canto(tMs - VISITA.lancaMs),
    desenhar: (p, tMs) => desenhar(p, tMs - VISITA.lancaMs),
  })
  const [peca, golpe] = lance.telas
  return {
    ...lance,
    duracaoMs: VISITA.duracaoMs,
    impactoMs: lance.impactoMs + VISITA.lancaMs,
    telas: golpe ? [depois(peca), depois(golpe)] : [depois(peca)],
  }
}
