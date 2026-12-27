// Onde o azul trabalha: o elevador à esquerda do quadriculado. Contas puras, em células do canvas dele.
import { ALTURA_DENDE_32, LARGURA_DENDE_32 } from '../mascote/dende'
import type { Caixa, GeometriaRede } from './geometria'
import { GRADE } from './modelo'

export type Posto = {
  /** Canvas da obra: canto em pixels CSS a partir do palco, tamanho em células e lado de cada uma. */
  readonly tela: Caixa & { readonly k: number }
  /** Canto do quadriculado e distância entre dois quadradinhos. */
  readonly grade: { readonly x: number; readonly y: number; readonly passo: number }
  readonly corpoX: number
  /** Até onde o corpo sobe: acima disso, ele cobriria a barra do painel. */
  readonly tetoY: number
  readonly mastroX: number
  /** Onde a plataforma acaba, antes da moldura do quadriculado. */
  readonly plataformaAteX: number
  /** O botão dele, em pixels CSS: cobre o elevador de cima a baixo, porque ele anda. */
  readonly botao: Caixa
}

/** Altura em que ele segura o bloco, a contar do alto do corpo. */
export const MAO_DO_BLOCO_Y = 23
const TOQUE_MINIMO = 44
const MOLDURA_DO_SENSOR = 7
/** Espaço para a marreta erguida, para as faíscas e para a ponta do mastro. */
const FOLGA = { alto: 18, direita: 9, baixo: 14 } as const
/** Na tela pequena o desenho dele encolhe pela metade, e as distâncias em células mudam. */
const RECUO = { 1: { corpo: 53, mastro: 15 }, 2: { corpo: 48, mastro: 22 } } as const

/** Meio de uma linha ou coluna, em células. Aceita linha quebrada, com o elevador entre duas. */
export const meioDa = (inicio: number, passo: number, n: number) => inicio + (n + 0.5) * passo

/** Lugar do azul para uma geometria da rede. `k` é o lado da célula dele. */
export function calcularPostoDende(geo: GeometriaRede, k: 1 | 2): Posto {
  const { sensor, barraTopoH } = geo
  const { corpo, mastro } = RECUO[k]
  const passo = sensor.passo / k
  const teto = Math.floor((sensor.y - barraTopoH) / k)
  const gradeY = teto + FOLGA.alto
  const gradeX = Math.min(corpo + mastro + 5, Math.floor(sensor.x / k))
  const corpoX = gradeX - corpo
  const lado = GRADE * passo
  const largura = Math.max(TOQUE_MINIMO, LARGURA_DENDE_32 * k)
  const telaX = sensor.x - gradeX * k
  const alto = sensor.y - teto * k
  return {
    tela: {
      x: telaX,
      y: sensor.y - gradeY * k,
      w: gradeX + lado + FOLGA.direita,
      h: gradeY + lado + FOLGA.baixo,
      k,
    },
    grade: { x: gradeX, y: gradeY, passo },
    corpoX,
    tetoY: gradeY - teto,
    mastroX: corpoX - mastro,
    plataformaAteX: gradeX - Math.ceil(MOLDURA_DO_SENSOR / k),
    botao: {
      x: Math.round(telaX + corpoX * k + (LARGURA_DENDE_32 * k - largura) / 2),
      y: alto,
      w: largura,
      h: Math.round(sensor.y + sensor.h - alto + (ALTURA_DENDE_32 - MAO_DO_BLOCO_Y) * k),
    },
  }
}

/** Alto do corpo com o elevador numa linha do desenho. */
export function alturaNaLinha({ grade, tetoY }: Posto, linha: number): number {
  return Math.max(tetoY, Math.round(meioDa(grade.y, grade.passo, linha)) - MAO_DO_BLOCO_Y)
}
