// Leva o Dendê que voa de um vão livre ao outro, conforme a parte da página que está na tela.
import { IDS_DENDE } from '../mascote/rede'
import { maniaEm } from '../mascote/ritmo'
import { dormindoHa } from '../mascote/sono'
import { descarregarQuadro } from '../pixel/buffer'
import type { PaletaPixel } from '../pixel/paleta'
import { apagarRecortes, type Quadro, type Recortes } from './recortes'
import {
  ALTURAS_VOADOR,
  CAIXA_VOADOR,
  criarQuadroVoador,
  desenharVoador,
  ladoNaPirueta,
  PIRUETA_MS,
  QUADRO_VOADOR,
  rotaDoVoador,
  type Retangulo,
  type ZonaDeVoo,
} from './voador'

/** Maior balanço, em pixels. */
const BALANCO_LARGO = { ax: 78, ay: 34 } as const
const BALANCO_ESTREITO = { ax: 26, ay: 9 } as const
/** Quanto do caminho até o vão novo ele faz a cada passo do relógio. */
const APROXIMACAO = 0.09
const APROXIMACAO_NA_ENTRADA = 0.14

const SEMENTE = IDS_DENDE.indexOf('voador')

export type TelaDoVoo = {
  readonly largura: number
  readonly altura: number
  readonly cabecalho: number
  readonly k: number
}

/** Zona de voo de um vão da página, já na tela, ou `null` se ele não cabe na parte à vista. */
export function zonaNaTela(
  vao: Retangulo,
  rolagem: number,
  { altura: alturaDaTela, cabecalho, k }: TelaDoVoo,
  larga: boolean,
): ZonaDeVoo | null {
  const w = CAIXA_VOADOR.w * k
  const y0 = Math.max(cabecalho, vao.y0 - rolagem)
  const y1 = Math.min(alturaDaTela, vao.y1 - rolagem)
  const altura = ALTURAS_VOADOR.find((celulas) => y1 - y0 >= celulas * k)
  if (altura === undefined || vao.x1 - vao.x0 < w) return null
  const h = altura * k
  const limite = larga ? BALANCO_LARGO : BALANCO_ESTREITO
  const ax = Math.min(limite.ax, (vao.x1 - vao.x0 - w) / 2)
  const ay = Math.min(limite.ay, (y1 - y0 - h) / 2)
  // Num vão alto, como a margem de Perguntas, ele fica mais para baixo, perto de onde o olho lê.
  const alvo = y1 - y0 > h * 2.5 ? alturaDaTela * 0.72 : (y0 + y1) / 2
  const y = Math.min(y1 - h / 2 - ay, Math.max(y0 + h / 2 + ay, alvo))
  return { x: (vao.x0 + vao.x1) / 2, y, ax, ay, altura }
}

/** Liga o canvas do voador. */
export function criarVoo(tela: HTMLCanvasElement, paleta: PaletaPixel) {
  const quadro = criarQuadroVoador()
  const ctx = tela.getContext('2d')
  const pixels = new ImageData(quadro.w, quadro.h)
  let agora: ZonaDeVoo | null = null
  let lugar: Quadro | null = null
  let piruetaMs = Number.NEGATIVE_INFINITY
  tela.width = quadro.w
  tela.height = quadro.h
  // Pousado, ele fica preso à página; voando, à tela.
  tela.style.position = ''

  /** Põe o canvas de modo que o meio da caixa dele caia em `(x, y)`, sempre em células inteiras. */
  const posicionar = (x: number, y: number, k: number, alturaDaCaixa: number): Quadro => {
    const esquerda = (Math.round(x / k - CAIXA_VOADOR.w / 2) + 1 - QUADRO_VOADOR.corpoX) * k
    const alto = (Math.round(y / k - alturaDaCaixa / 2) + CAIXA_VOADOR.acimaDoCorpo - QUADRO_VOADOR.corpoY) * k
    tela.style.width = `${quadro.w * k}px`
    tela.style.height = `${quadro.h * k}px`
    tela.style.transform = `translate(${esquerda}px, ${alto}px)`
    return { x: esquerda, y: alto, w: quadro.w, h: quadro.h, k }
  }

  /** Há quanto tempo ele gira: porque pediram ou por mania. */
  const girandoHa = (tMs: number) => {
    const pedida = tMs - piruetaMs
    return pedida >= 0 && pedida < PIRUETA_MS ? pedida : maniaEm(tMs, SEMENTE, PIRUETA_MS)
  }

  const pintar = (tMs: number, rumo: -1 | 1, alturaDaCaixa: number) => {
    const dormindo = dormindoHa(tMs) !== null
    const giro = dormindo ? null : girandoHa(tMs)
    const lado = giro === null ? rumo : ladoNaPirueta(giro, rumo)
    desenharVoador(quadro, paleta, tMs, lado, alturaDaCaixa, dormindo)
    descarregarQuadro(quadro, pixels.data)
    ctx?.putImageData(pixels, 0, 0)
  }

  /** Some atrás de cada texto sem moldura que estiver na frente dele. */
  const acompanhar = (recortes: Recortes, rolagem: number) => {
    if (!ctx || !lugar) return
    ctx.putImageData(pixels, 0, 0)
    apagarRecortes(ctx, recortes.em({ ...lugar, y: lugar.y + rolagem }))
  }

  /** Sai de cena de uma vez; na volta, ele entra pela direita. */
  const sumir = () => {
    agora = null
    lugar = null
    tela.style.visibility = 'hidden'
  }

  return {
    acompanhar,
    sumir,
    /** Gira a partir de `tMs`. */
    piruetar(tMs: number) {
      piruetaMs = tMs
    },
    /** Meio do corpo dele na tela, ou `null` fora de cena. */
    lugar() {
      if (!lugar) return null
      const { x, y, k } = lugar
      return { x: x + (QUADRO_VOADOR.corpoX + 13) * k, y: y + (QUADRO_VOADOR.corpoY + 14) * k, k }
    },
    /** Um passo do voo. Sem `zona`, ele sai de cena pela direita. Diz se ainda está à vista. */
    voar(
      tMs: number,
      zona: ZonaDeVoo | null,
      { largura, k }: TelaDoVoo,
      { entrando, rolagem }: { readonly entrando: boolean; readonly rolagem: number },
      recortes: Recortes,
    ): boolean {
      const fora = largura + QUADRO_VOADOR.w * k
      const alvo = zona ?? { ...(agora ?? { y: 0, ax: 0, ay: 0, altura: CAIXA_VOADOR.h }), x: fora }
      const antes = agora ?? { ...alvo, x: fora }
      const passo = entrando ? APROXIMACAO_NA_ENTRADA : APROXIMACAO
      const rumo = (eixo: 'x' | 'y' | 'ax' | 'ay') => antes[eixo] + (alvo[eixo] - antes[eixo]) * passo
      agora = { x: rumo('x'), y: rumo('y'), ax: rumo('ax'), ay: rumo('ay'), altura: alvo.altura }
      const aVista = agora.x < largura + CAIXA_VOADOR.w * k
      tela.dataset.zona = zona ? [zona.x, zona.y, zona.ax, zona.ay, zona.altura].map(Math.round).join() : ''
      tela.style.visibility = aVista ? 'visible' : 'hidden'
      if (!aVista) {
        lugar = null
        return false
      }
      const { x, y, lado } = rotaDoVoador(tMs, agora)
      lugar = posicionar(x, y, k, agora.altura)
      pintar(tMs, lado, agora.altura)
      acompanhar(recortes, rolagem)
      return true
    },
    /** Parado (X4): preso à página, no vão do topo. */
    pousar(vao: Retangulo | null, medidas: TelaDoVoo, larga: boolean): void {
      const zona = vao ? zonaNaTela(vao, 0, medidas, larga) : null
      tela.style.position = 'absolute'
      tela.style.visibility = zona ? 'visible' : 'hidden'
      if (!zona) return
      posicionar(zona.x, zona.y, medidas.k, zona.altura)
      pintar(0, -1, zona.altura)
    },
  }
}
