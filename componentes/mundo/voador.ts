// O Dendê laranja que voa lá atrás: o caminho dele, o vão onde ele cabe e o desenho de um quadro.
import { ALTURA_DENDE_32, desenharDende } from '../mascote/dende'
import { IDS_DENDE } from '../mascote/rede'
import { piscando } from '../mascote/ritmo'
import { criarQuadro, limparRegiao, porPixel, type QuadroDual } from '../pixel/buffer'
import { misturarRgb, type PaletaPixel, type Rgb } from '../pixel/paleta'
import { limiarBayer } from './ruido'
import { rampaQuente } from './sinapse'

/** Tempo de um oito inteiro. */
export const VOLTA_MS = 7200

/** Centro e folga do voo, na unidade de quem chama. */
export type ZonaDeVoo = Record<'x' | 'y' | 'ax' | 'ay', number> & {
  /** Altura dele nesse vão, em células: num vão baixo, o jato encurta. */
  readonly altura: number
}

/** Onde ele está num instante da volta, e para que lado vai. */
export function rotaDoVoador(
  tMs: number,
  { x, y, ax, ay }: Omit<ZonaDeVoo, 'altura'>,
): { readonly x: number; readonly y: number; readonly lado: -1 | 1 } {
  const angulo = (tMs / VOLTA_MS) * Math.PI * 2
  return { x: x + Math.cos(angulo) * ax, y: y + Math.sin(angulo * 2) * ay, lado: Math.sin(angulo) <= 0 ? 1 : -1 }
}

export type Retangulo = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }

const encosta = (a: Retangulo, b: Retangulo) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

/** Até onde o voo aproveita um vão, em caixas dele: mais que isso não conta a favor. */
const FOLGA_UTIL = 1.8

/** Maior vão da área em que a caixa cabe sem encostar em nenhuma peça, ou `null` se não houver. */
export function zonaLivre(
  area: Retangulo,
  pecas: readonly Retangulo[],
  caixa: { readonly w: number; readonly h: number },
  folga: number,
): Retangulo | null {
  const barreiras = pecas
    .map(({ x0, y0, x1, y1 }) => ({ x0: x0 - folga, y0: y0 - folga, x1: x1 + folga, y1: y1 + folga }))
    .filter((peca) => encosta(peca, area))
  const lados = [...new Set([area.x0, area.x1, ...barreiras.flatMap(({ x0, x1 }) => [x0, x1])])]
    .filter((x) => x >= area.x0 && x <= area.x1)
    .sort((a, b) => a - b)
  let melhor: Retangulo | null = null
  let nota = 0
  for (const [i, x0] of lados.entries()) {
    for (const x1 of lados.slice(i + 1)) {
      if (x1 - x0 < caixa.w) continue
      const noCaminho = barreiras.filter((peca) => peca.x0 < x1 && peca.x1 > x0).sort((a, b) => a.y0 - b.y0)
      let y0 = area.y0
      for (const peca of [...noCaminho, { x0, x1, y0: area.y1, y1: area.y1 }]) {
        const altura = Math.min(peca.y0, area.y1) - y0
        if (altura >= caixa.h) {
          const valor =
            Math.min(FOLGA_UTIL, (x1 - x0) / caixa.w) * Math.min(FOLGA_UTIL, altura / caixa.h) +
            ((x1 - x0) * altura) / 1e9
          if (valor > nota) {
            nota = valor
            melhor = { x0, y0, x1, y1: y0 + altura }
          }
        }
        y0 = Math.max(y0, peca.y1)
      }
    }
  }
  return melhor
}

/** Caixa do que é opaco nele, em células: a bola em cima, o corpo e o jato. O brilho em volta fica de fora. */
export const CAIXA_VOADOR = { w: 28, h: 53, acimaDoCorpo: 11 } as const
/** Alturas com o jato inteiro e com o jato curto, que cabe no vão entre o nome e o cabeçalho do celular. */
export const ALTURAS_VOADOR = [CAIXA_VOADOR.h, 47] as const
/** Tamanho do quadro e lugar do corpo dentro dele, com espaço para o brilho. */
export const QUADRO_VOADOR = { w: 54, h: 60, corpoX: 14, corpoY: 15 } as const

const BALANCO = [-1, 0, 1, 0] as const
const SEMENTE = IDS_DENDE.indexOf('voador')
const MEIA_VOLTA_MS = 132
/** Duas voltas em torno de si, que terminam do lado em que começaram. */
export const PIRUETA_MS = 4 * MEIA_VOLTA_MS

/** Para que lado ele está virado, `ms` depois de começar a girar. */
export const ladoNaPirueta = (ms: number, lado: -1 | 1): -1 | 1 =>
  Math.floor(ms / MEIA_VOLTA_MS) % 2 === 0 ? (lado === 1 ? -1 : 1) : lado
const FAISCAS = 9
const RAIO_DO_BRILHO = 26

/** Quadro vazio do voador. */
export const criarQuadroVoador = () => criarQuadro(QUADRO_VOADOR.w, QUADRO_VOADOR.h)

function pontilharBrilho(quadro: QuadroDual, cx: number, cy: number, cor: Rgb): void {
  for (let b = -RAIO_DO_BRILHO; b <= RAIO_DO_BRILHO; b++) {
    for (let a = -RAIO_DO_BRILHO; a <= RAIO_DO_BRILHO; a++) {
      const perto = Math.max(0, 1 - Math.hypot(a, b) / (RAIO_DO_BRILHO + 0.5))
      const forca = perto * perto * 0.34
      if (forca > limiarBayer(cx + a, cy + b))
        porPixel(quadro, cx + a, cy + b, cor, Math.round((0.28 + forca / 2) * 255))
    }
  }
}

/** Desenha um instante do voo: o Dendê de sempre, com o sinal na cabeça e o jato de faíscas até o pé da caixa. */
export function desenharVoador(
  quadro: QuadroDual,
  paleta: PaletaPixel,
  tMs: number,
  lado: -1 | 1,
  alturaDaCaixa: number = CAIXA_VOADOR.h,
  dormindo = false,
): void {
  const { w, h, corpoX, corpoY } = QUADRO_VOADOR
  limparRegiao(quadro, 0, 0, w, h)
  const quente = rampaQuente(paleta)
  const cor = (tom: number) => quente[tom] ?? paleta.dourado
  const sopro = Math.floor(tMs / 66)
  const jato = alturaDaCaixa - CAIXA_VOADOR.acimaDoCorpo - ALTURA_DENDE_32
  pontilharBrilho(quadro, corpoX + 13, corpoY + 12, paleta.acento)
  for (let k = 0; k < (dormindo ? 0 : FAISCAS); k++) {
    const caminho = (tMs / 420 + k / FAISCAS) % 1
    if (caminho >= 0.7 && (k + sopro) % 2 === 0) continue
    const x = corpoX + 13 + Math.round(Math.sin(k * 7 + sopro) * 2 - lado * caminho * 9)
    const y = corpoY + 28 + Math.round(caminho * jato)
    porPixel(quadro, x, y, cor(caminho < 0.3 ? 5 : caminho < 0.6 ? 4 : 2))
    if (caminho < 0.5) {
      porPixel(quadro, x + 1, y, cor(5))
      porPixel(quadro, x, y + 1, cor(3))
    }
  }
  desenharDende(quadro, corpoX, corpoY, {
    body: paleta.acento,
    tip: paleta.dourado,
    core: paleta.dourado,
    fundo: paleta.fundoBaixo,
    estrela: paleta.estrela,
    ...(dormindo
      ? { estado: 'sleepy', spark: 0.1 }
      : {
          estado: 'happy',
          pose: 'espreguicar',
          expr: 'normal',
          lookX: lado,
          blink: piscando(tMs, SEMENTE),
          crownSway: BALANCO[Math.floor(tMs / 110) % BALANCO.length] ?? 0,
          crouch: -1,
          spark: 0.9,
        }),
    rim: 0.9,
  })
  const contorno = misturarRgb(paleta.fundo, paleta.ferrugem, 0.55)
  for (let b = -4; b <= 4; b++) {
    for (let a = -4; a <= 4; a++) {
      const distancia = a * a + b * b
      if (distancia > 20) continue
      const tom = Math.min(5, Math.max(1, Math.round(3.4 - (a + b) * 0.42)))
      porPixel(quadro, corpoX + 13 + a, corpoY - 6 + b, distancia > 13 ? contorno : cor(tom))
    }
  }
}
