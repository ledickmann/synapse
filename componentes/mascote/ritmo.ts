// O ritmo de quem está à toa: quando pisca e quando faz a mania dele. Contas do tempo, sem sorteio guardado.
import { sorteioDaCelula } from '../mundo/ruido'

/** Um passo do relógio de quem descansa: com menos, a piscada cairia entre dois quadros e não apareceria. */
const PISCADA_MS = 132
/** De uma piscada a outra vão de 1,5 a 11 s: a janela, mais ou menos o quanto o começo varia dentro dela. */
const PISCAR = { janelaMs: 6250, variaMs: 4750 } as const
const MANIA = { primeiraMs: 8000, janelaMs: 11_000, variaMs: 3000 } as const

/** Se ele está de olhos fechados. `semente` separa um Dendê do outro. */
export function piscando(tMs: number, semente: number): boolean {
  const janela = Math.floor(tMs / PISCAR.janelaMs)
  const ms = tMs - janela * PISCAR.janelaMs - sorteioDaCelula(janela, 1, semente) * PISCAR.variaMs
  return ms >= 0 && ms < PISCADA_MS
}

/** Há quanto tempo a mania começou, ou `null`. `descansouMs` conta de quando ele parou: de uma a outra vão de 8 a 14 s. */
export function maniaEm(descansouMs: number, semente: number, duracaoMs: number): number | null {
  const janela = Math.floor((descansouMs - MANIA.primeiraMs) / MANIA.janelaMs)
  if (!(janela >= 0)) return null
  const comeco = MANIA.primeiraMs + janela * MANIA.janelaMs + sorteioDaCelula(janela, 2, semente) * MANIA.variaMs
  const ms = descansouMs - comeco
  return ms >= 0 && ms < duracaoMs ? ms : null
}
