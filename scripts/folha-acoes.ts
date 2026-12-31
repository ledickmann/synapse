// Folhas dos Dendês em ação: as 24 ações, na mesma ordem e nos mesmos instantes das folhas da maquete, e as manias.
import type { CorDende } from '../componentes/mascote/cores.ts'
import type { Ato } from '../componentes/mascote/atos.ts'
import type { QuadroDual } from '../componentes/pixel/buffer.ts'
import type { PaletaPixel, Rgb } from '../componentes/pixel/paleta.ts'

const { ATOS, desenharAto } = await import('../componentes/mascote/atos.ts')
const { tonsDoDende } = await import('../componentes/mascote/cores.ts')
const { MANIAS } = await import('../componentes/mascote/manias.ts')
const { desenharGesto } = await import('../componentes/mascote/obras/gestos.ts')
const { criarPincel } = await import('../componentes/mascote/pincel.ts')
const { ladoDaCarga } = await import('../componentes/mascote/toques.ts')
const { criarQuadro, descarregarQuadro, limparQuadro, limiarBayer } = await import('../componentes/pixel/buffer.ts')
const { misturarRgb } = await import('../componentes/pixel/paleta.ts')

/** Ação, de quem é, instante e onde ele fica: no meio ou à esquerda, quando a ação precisa de espaço. */
type Cena = readonly [ato: Ato, cor: CorDende, tMs: number, recuo: 13 | 24 | 42]

const FOLHAS: readonly (readonly Cena[])[] = [
  [
    ['martelar', 'laranja', 330, 24],
    ['lancar', 'laranja', 330, 42],
    ['bater', 'azul', 290, 24],
    ['assentar', 'azul', 330, 24],
    ['empurrar', 'azul', 130, 24],
    ['pintar', 'dourado', 200, 24],
    ['puxar', 'dourado', 330, 42],
    ['ler', 'dourado', 900, 24],
    ['soldar', 'rosa', 330, 24],
    ['apertar', 'duvidas', 270, 24],
    ['encaixar', 'creme', 1180, 24],
    ['carimbar', 'creme', 360, 24],
  ],
  [
    ['carregar', 'menu', 230, 13],
    ['arremessar', 'menu', 430, 42],
    ['raio', 'azul', 330, 42],
    ['erguer', 'rosa', 1500, 13],
    ['varrer', 'rosa', 260, 24],
    ['escalar', 'laranja', 60, 13],
    ['descer', 'duvidas', 400, 13],
    ['voar', 'laranja', 300, 13],
    ['comemorar', 'dourado', 230, 13],
    ['suar', 'azul', 380, 24],
    ['assustar', 'creme', 0, 13],
    ['dormir', 'duvidas', 1500, 13],
  ],
]

const COLUNAS = 4
const [CELULA_W, CELULA_H] = [106, 80]
const CHAO = 28

export type FolhaDeAcoes = {
  readonly w: number
  readonly h: number
  readonly rgba: Uint8ClampedArray
  readonly fundo: Rgb
}

/** Desenha uma cena com o canto do corpo em `(x, y)`. */
type Desenhar = (quadro: QuadroDual, x: number, y: number) => void

/** Uma folha sobre a cor do mundo e com um chão pontilhado, para ver onde os pés pisam. */
function montarFolha(cenas: readonly Desenhar[], paleta: PaletaPixel): FolhaDeAcoes {
  const terra = misturarRgb(paleta.marrom, paleta.ferrugem, 0.45)
  const quadro = criarQuadro(CELULA_W * COLUNAS, CELULA_H * Math.ceil(cenas.length / COLUNAS))
  limparQuadro(quadro, paleta.marrom)
  cenas.forEach((desenhar, i) => {
    const [x, y] = [(i % COLUNAS) * CELULA_W, Math.floor(i / COLUNAS) * CELULA_H + 36]
    for (let j = 0; j < 6; j++) {
      for (let a = 6; a < CELULA_W - 6; a++) {
        if (limiarBayer(a, j) <= 0.55 + j * 0.08) continue
        const alvo = ((y + CHAO + j) * quadro.w + x + a) * 4
        quadro.col.set(terra, alvo)
      }
    }
    desenhar(quadro, x + CELULA_W / 2, y)
  })
  const rgba = new Uint8ClampedArray(quadro.w * quadro.h * 4)
  descarregarQuadro(quadro, rgba)
  return { w: quadro.w, h: quadro.h, rgba, fundo: paleta.marrom }
}

/** As 24 ações, em duas folhas. */
export function montarFolhasDeAcoes(paleta: PaletaPixel): readonly FolhaDeAcoes[] {
  const desenhadas = new Set(FOLHAS.flat().map(([ato]) => ato))
  const faltam = Object.keys(ATOS).filter((ato) => !desenhadas.has(ato as Ato))
  if (faltam.length > 0) throw new Error(`Ações sem lugar na folha: ${faltam.join(', ')}`)
  return FOLHAS.map((cenas) =>
    montarFolha(
      cenas.map(
        ([ato, cor, tMs, recuo]) =>
          (quadro, x, y) =>
            desenharAto(quadro, paleta, cor, ato, { x: x - recuo, y, tMs, espelhado: false }),
      ),
      paleta,
    ),
  )
}

const DONOS: Readonly<Record<keyof typeof MANIAS, CorDende>> = {
  pouso: 'laranja',
  passeio: 'menu',
  operador: 'azul',
  trabalhos: 'dourado',
  leitor: 'rosa',
  perguntas: 'duvidas',
  aceno: 'creme',
}

/** A mania de cada Dendê, uma por linha, em quatro instantes dela, e, na última linha, quem é segurado. */
export function montarFolhaDeManias(paleta: PaletaPixel): FolhaDeAcoes {
  const partes = [0.08, 0.3, 0.55, 0.9]
  const pincel = (quadro: QuadroDual, cor: CorDende, x: number, y: number) =>
    criarPincel(quadro, paleta, tonsDoDende(cor, paleta), [x - 13, y])
  const manias = (Object.keys(DONOS) as (keyof typeof MANIAS)[]).flatMap((id) =>
    partes.map(
      (parte): Desenhar =>
        (quadro, x, y) =>
          MANIAS[id].desenhar(pincel(quadro, DONOS[id], x, y), MANIAS[id].duracaoMs * parte),
    ),
  )
  const seguros = partes.map((forca): Desenhar => (quadro, x, y) => {
    const p = pincel(quadro, 'laranja', x, y)
    desenharGesto(p, 'carga', forca * 1330, 1)
    const lado = ladoDaCarga(forca)
    p.bloco(13, -2 - lado / 2, lado, paleta.dourado)
  })
  return montarFolha([...manias, ...seguros], paleta)
}
