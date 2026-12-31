// Um neurônio piramidal em pontos no espaço: corpo, tronco para cima, tufo, ramos da base e axônio para baixo.
import { aleatorioSemente } from '../pixel/buffer'
import { ruidoSuave } from './ruido'

type Vetor = readonly [x: number, y: number, z: number]

/** Números por ponto em `Neuronio.pontos`: x, y, z, raio, distância até o corpo, ramo e tipo. */
export const CAMPOS = 7

export const TIPO = { ramo: 0, corpo: 1, axonio: 2, espinho: 3 } as const

/** Pontos de um neurônio, com o corpo na origem e `y` crescendo para baixo. */
export type Neuronio = { readonly pontos: Float32Array }

const COMPRIMENTO_AXONIO = 190
const ESPERA_DA_MIELINA = 12
const PASSO_DA_MIELINA = 15

const CORPO: readonly (readonly [y: number, raio: number])[] = [
  [5, 4.6],
  [2.5, 6],
  [-0.5, 6.5],
  [-4, 5.9],
  [-8, 4.8],
  [-12, 3.8],
  [-16, 3.1],
  [-20, 2.6],
]

function normalizar([x, y, z]: Vetor): Vetor {
  const tamanho = Math.hypot(x, y, z) || 1
  return [x / tamanho, y / tamanho, z / tamanho]
}

/** Gira `v` em torno de `eixo` (unitário), pela fórmula de Rodrigues. */
function girar(v: Vetor, eixo: Vetor, angulo: number): Vetor {
  const c = Math.cos(angulo)
  const s = Math.sin(angulo)
  const k = (v[0] * eixo[0] + v[1] * eixo[1] + v[2] * eixo[2]) * (1 - c)
  return normalizar([
    v[0] * c + (eixo[1] * v[2] - eixo[2] * v[1]) * s + eixo[0] * k,
    v[1] * c + (eixo[2] * v[0] - eixo[0] * v[2]) * s + eixo[1] * k,
    v[2] * c + (eixo[0] * v[1] - eixo[1] * v[0]) * s + eixo[2] * k,
  ])
}

type Broto = {
  readonly de: Vetor
  readonly direcao: Vetor
  readonly comprimento: number
  readonly raioInicial: number
  readonly raioFinal: number
  /** Quantas vezes ainda se divide na ponta. */
  readonly divisoes: number
  readonly distancia: number
  /** Desvio somado a cada passo na vertical: o tronco puxa para cima. */
  readonly puxao?: number
}

/**
 * Cresce um neurônio inteiro a partir da semente. A ordem dos sorteios faz parte do desenho: trocar uma linha de lugar
 * muda os neurônios aprovados.
 */
export function gerarNeuronio(semente: number): Neuronio {
  const sorteio = aleatorioSemente(semente * 9973 + 7)
  const pontos: number[] = []
  let ultimoRamo = 0

  const direcaoQualquer = (): Vetor => normalizar([sorteio() - 0.5, sorteio() - 0.5, sorteio() - 0.5])

  const crescer = (broto: Broto): { ponta: Vetor; direcao: Vetor } => {
    const { comprimento, raioInicial, raioFinal, divisoes, distancia, puxao = 0 } = broto
    const ramo = ++ultimoRamo
    let [x, y, z] = broto.de
    let v = broto.direcao
    const fase: Vetor = [sorteio() * 99, sorteio() * 99, sorteio() * 99]
    const desviar = (i: number, eixo: 0 | 1 | 2) =>
      v[eixo] + (ruidoSuave(i * 0.05, fase[eixo], 31 + eixo) - 0.5) * 0.17 + (sorteio() - 0.5) * 0.12
    for (let i = 0; i < comprimento; i++) {
      v = normalizar([desviar(i, 0), desviar(i, 1) + puxao, desviar(i, 2)])
      x += v[0]
      y += v[1]
      z += v[2]
      const raio = raioInicial + (raioFinal - raioInicial) * (i / comprimento)
      pontos.push(x, y, z, raio, distancia + i, ramo, TIPO.ramo)
      if (raio < 1.15 && sorteio() < 0.15) {
        const lado = girar(v, direcaoQualquer(), 1.5)
        const longe = 1.2 + raio
        pontos.push(
          x + lado[0] * longe,
          y + lado[1] * longe,
          z + lado[2] * longe,
          0.3,
          distancia + i,
          ramo,
          TIPO.espinho,
        )
      }
    }
    if (divisoes > 0) {
      const filhos = sorteio() < 0.2 ? 3 : 2
      for (let k = 0; k < filhos; k++) {
        const angulo = 0.32 + sorteio() * 0.62
        crescer({
          de: [x, y, z],
          direcao: girar(v, direcaoQualquer(), angulo),
          comprimento: comprimento * (0.6 + sorteio() * 0.45),
          raioInicial: Math.max(0.42, raioFinal * (0.72 + sorteio() * 0.2)),
          raioFinal: Math.max(0.34, raioFinal * 0.5),
          divisoes: divisoes - 1,
          distancia: distancia + comprimento,
          puxao,
        })
      }
    }
    return { ponta: [x, y, z], direcao: v }
  }

  for (const [y, raio] of CORPO) {
    const x = (sorteio() - 0.5) * 0.9
    pontos.push(x, y, (sorteio() - 0.5) * 0.9, raio, 0, 0, TIPO.corpo)
  }

  const trecho = (58 + sorteio() * 34) / 4
  let ponta: Vetor = [0, -21, 0]
  let direcao = normalizar([(sorteio() - 0.5) * 0.3, -1, 0])
  let distancia = 0
  for (let t = 0; t < 4; t++) {
    ;({ ponta, direcao } = crescer({
      de: ponta,
      direcao: normalizar([direcao[0], direcao[1] - 0.25, direcao[2]]),
      comprimento: trecho,
      raioInicial: 2.4 - t * 0.32,
      raioFinal: 2.1 - t * 0.32,
      divisoes: 0,
      distancia,
      puxao: -0.02,
    }))
    distancia += trecho
    if (t === 3) break
    // O sorteio se repete a cada volta de propósito: é assim que a maquete decide se sai um segundo ramo.
    for (let k = 0; k < 1 + (sorteio() < 0.65 ? 1 : 0); k++) {
      crescer({
        de: ponta,
        direcao: normalizar([(sorteio() - 0.5) * 2, -0.3 - sorteio() * 0.4, (sorteio() - 0.5) * 2]),
        comprimento: 17 + sorteio() * 17,
        raioInicial: 1.05,
        raioFinal: 0.66,
        divisoes: 1,
        distancia,
      })
    }
  }

  const tufo = 4 + Math.floor(sorteio() * 3)
  for (let k = 0; k < tufo; k++) {
    const angulo = (k / tufo) * 6.28 + sorteio()
    crescer({
      de: ponta,
      direcao: normalizar([Math.cos(angulo) * 0.9, -0.75, Math.sin(angulo) * 0.9]),
      comprimento: 19 + sorteio() * 13,
      raioInicial: 1.2,
      raioFinal: 0.7,
      divisoes: 2,
      distancia,
    })
  }

  const base = 6 + Math.floor(sorteio() * 3)
  for (let k = 0; k < base; k++) {
    const angulo = (k / base) * 6.28 + sorteio() * 0.7
    crescer({
      de: [Math.cos(angulo) * 4, 2.4, Math.sin(angulo) * 4],
      direcao: normalizar([Math.cos(angulo), 0.05 + sorteio() * 0.62, Math.sin(angulo)]),
      comprimento: 19 + sorteio() * 15,
      raioInicial: 1.6,
      raioFinal: 0.85,
      divisoes: 2,
      distancia: 0,
    })
  }

  let [x, y, z]: Vetor = [0, 8, 0]
  let v = normalizar([(sorteio() - 0.5) * 0.5, 1, (sorteio() - 0.5) * 0.4])
  const fase: Vetor = [sorteio() * 99, sorteio() * 99, sorteio() * 99]
  for (let i = 0; i < COMPRIMENTO_AXONIO; i++) {
    const desviar = (eixo: 0 | 1 | 2) => v[eixo] + (ruidoSuave(i * 0.025, fase[eixo], 77 + eixo) - 0.5) * 0.13
    v = normalizar([desviar(0), desviar(1) + 0.012, desviar(2)])
    x += v[0]
    y += v[1]
    z += v[2]
    const noDaMielina = (i - ESPERA_DA_MIELINA) % PASSO_DA_MIELINA < 3
    const raio = i < ESPERA_DA_MIELINA ? 1.5 - i * 0.05 : noDaMielina ? 0.4 : 1.15
    pontos.push(x, y, z, raio, i, -2, TIPO.axonio)
  }

  return { pontos: Float32Array.from(pontos) }
}
