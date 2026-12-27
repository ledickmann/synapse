// As nove ferramentas dos Dendês, desenhadas em texto: cada letra é um material, e o ponto é vazio.
import { misturarRgb, type PaletaPixel, type Rgb } from '../pixel/paleta'
import type { Celula, Ponto } from './bracos'

const DESENHOS = {
  marreta: [
    '.EMMMMMMM.',
    'EMMMMMMMMm',
    'MmfmmmmfmS',
    'MmfmmmmfmS',
    'mmfmmmmfSS',
    'mSfSSSSfSS',
    '.SSSSSSSS.',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Dd....',
    '....Dd....',
  ],
  chave: [
    '.MM.......mm.',
    'MMm.......mmS',
    'MMm.......mmS',
    'MMm.......mmS',
    'MMmm.....mmmS',
    'MMmmmmmmmmmmS',
    '.MMmmmmmmmmS.',
    '..MMmmmmmSS..',
    '....MmmS.....',
    '.....MmS.....',
    '.....MmS.....',
    '.....MmS.....',
    '.....MmS.....',
    '.....MmS.....',
    '....MmmmS....',
  ],
  ferro: [
    '..E..',
    '..E..',
    '..M..',
    '..M..',
    '.MmS.',
    '.MmS.',
    '.MmS.',
    '..f..',
    '.CcD.',
    '.CcD.',
    '.CcD.',
    '.CcD.',
    '.CcD.',
    '..D..',
  ],
  rolo: [
    '.YYYYYYYYYY..',
    'YyyyyyyyyyYxx',
    'YyyyyyyyyyY.x',
    '.DDDDDDDDDD.x',
    '............x',
    '......xxxxxxx',
    '......x......',
    '......x......',
    '.....Cc......',
    '.....Cc......',
    '.....Cc......',
    '.....Cc......',
    '.....Dd......',
    '.....Dd......',
  ],
  vassoura: [
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '....Cc....',
    '...MmmS...',
    '..YYYYYy..',
    '..YyYyYy..',
    '.YyYyYyYy.',
    '.YyYyYyYy.',
    'YyYyYyYyYy',
    'Y.Y.Y.Y.Y.',
  ],
  carimbo: [
    '....YYYYy....',
    '...YYYyyyy...',
    '...YYyyyyy...',
    '....Yyyyy....',
    '.....CCc.....',
    '.....CCc.....',
    '.....CCc.....',
    '..CCCCCCCCc..',
    '.CCCCCCCCCcc.',
    '.CccccccccccD',
    '.RRRRRRRRRRR.',
    '.rrrrrrrrrrr.',
  ],
  planta: [
    'AAAAAAAAAAAAAAAAA',
    'AaaaaaaaaaaaaaaaA',
    'AaEEEEEEaaaaEaaaA',
    'AaEaaaaEaaaaEaaaA',
    'AaEaaaaEEEEEEEaaA',
    'AaEaaaaEaaaaaEaaA',
    'AaEEEEEEaaaaaEaaA',
    'AaaaaaaaaaaaaEaaA',
    'AaEEEEEEEEEEEEaaA',
    'AaaaaaaaaaaaaaaaA',
    'AAAAAAAAAAAAAAAAA',
  ],
  mascara: [
    '..SSSSSSSSSS..',
    '.SmmmmmmmmmmS.',
    '.SmkkkkkkkkmS.',
    '.SmkZZZZZZkmS.',
    '.SmkkkkkkkkmS.',
    '.SmmmmmmmmmmS.',
    '..SmmmmmmmmS..',
    '...SSSSSSSS...',
  ],
  carta: [
    'EEEEEEEEEEEEE',
    'EEEEEEEEEEEEE',
    'ECEEEEEEEEECE',
    'EECEEEEEEECEE',
    'EEECEEEEECEEE',
    'EEEECEEECEEEE',
    'EEEEECCCEEEEE',
    'EEEEEEEEEEEEE',
    'CCCCCCCCCCCCC',
  ],
} as const satisfies Readonly<Record<string, readonly string[]>>

export type Ferramenta = keyof typeof DESENHOS

export const FERRAMENTAS = Object.keys(DESENHOS) as readonly Ferramenta[]

function montarMateriais(paleta: PaletaPixel): ReadonlyMap<string, Rgb> {
  const { estrela, poeira, fundoAlto, linha, pessego, brasa, ferrugem, dourado, ceu, rosa, azul, fundoBaixo } = paleta
  return new Map<string, Rgb>([
    ['E', estrela],
    ['M', misturarRgb(poeira, estrela, 0.55)],
    ['m', poeira],
    ['S', misturarRgb(poeira, fundoAlto, 0.55)],
    ['f', linha],
    ['C', pessego],
    ['c', misturarRgb(pessego, brasa, 0.55)],
    ['D', ferrugem],
    ['d', misturarRgb(ferrugem, fundoBaixo, 0.35)],
    ['Y', dourado],
    ['y', misturarRgb(dourado, brasa, 0.45)],
    ['A', ceu],
    ['a', misturarRgb(linha, fundoAlto, 0.4)],
    ['R', rosa],
    ['r', misturarRgb(rosa, ferrugem, 0.45)],
    ['Z', azul],
    ['x', poeira],
    ['k', fundoBaixo],
  ])
}

const materiais = new WeakMap<PaletaPixel, ReadonlyMap<string, Rgb>>()

function materiaisDe(paleta: PaletaPixel): ReadonlyMap<string, Rgb> {
  let prontos = materiais.get(paleta)
  if (!prontos) {
    prontos = montarMateriais(paleta)
    materiais.set(paleta, prontos)
  }
  return prontos
}

type Marca = { readonly x: number; readonly y: number; readonly material: string }

const AMOSTRAS = 5
const giradas = new Map<string, readonly Marca[]>()

/** Gira um desenho em volta do punho. Cada célula fica com o material que mais aparece nela, para a borda não borrar. */
function girar(nome: Ferramenta, graus: number, [px, py]: Ponto): readonly Marca[] {
  const angulo = Math.round(graus)
  const guardada = `${nome} ${angulo} ${px} ${py}`
  const pronta = giradas.get(guardada)
  if (pronta) return pronta
  const linhas: readonly string[] = DESENHOS[nome]
  const [cos, sen] = [Math.cos((angulo * Math.PI) / 180), Math.sin((angulo * Math.PI) / 180)]
  const raio = Math.ceil(Math.hypot(linhas[0]?.length ?? 0, linhas.length))
  const marcas: Marca[] = []
  for (let y = -raio; y <= raio; y++) {
    for (let x = -raio; x <= raio; x++) {
      const votos = new Map<string, number>()
      let cheias = 0
      for (let j = 0; j < AMOSTRAS; j++) {
        for (let i = 0; i < AMOSTRAS; i++) {
          const a = x + (i + 0.5) / AMOSTRAS - 0.5
          const b = y + (j + 0.5) / AMOSTRAS - 0.5
          const material = linhas[Math.floor(b * cos - a * sen + py)]?.[Math.floor(a * cos + b * sen + px)] ?? '.'
          if (material === '.') continue
          cheias += 1
          votos.set(material, (votos.get(material) ?? 0) + 1)
        }
      }
      if (cheias * 2 <= AMOSTRAS * AMOSTRAS) continue
      const [vencedor] = [...votos].reduce((melhor, voto) => (voto[1] > melhor[1] ? voto : melhor), ['.', 0] as const)
      marcas.push({ x, y, material: vencedor })
    }
  }
  giradas.set(guardada, marcas)
  return marcas
}

/** Punho padrão: o pé do cabo, no meio. */
function punhoDe(nome: Ferramenta): Ponto {
  const linhas: readonly string[] = DESENHOS[nome]
  return [(linhas[0]?.length ?? 0) / 2, linhas.length - 2]
}

/** Células de uma ferramenta segura por `mao` e girada em `graus`, no sentido do relógio. `punho` é onde a mão pega. */
export function celulasDaFerramenta(
  nome: Ferramenta,
  [mx, my]: Ponto,
  graus: number,
  paleta: PaletaPixel,
  punho: Ponto = punhoDe(nome),
): readonly Celula[] {
  if (![mx, my, graus].every(Number.isFinite)) return []
  const cores = materiaisDe(paleta)
  const [ox, oy] = [Math.round(mx), Math.round(my)]
  return girar(nome, graus, punho).map(({ x, y, material }) => ({
    x: ox + x,
    y: oy + y,
    cor: cores.get(material) ?? paleta.rosa,
  }))
}

/** Células de um desenho parado, sem girar, com o canto em `(x, y)`. */
export function celulasDoDesenho(nome: Ferramenta, [ox, oy]: Ponto, paleta: PaletaPixel): readonly Celula[] {
  const cores = materiaisDe(paleta)
  const linhas: readonly string[] = DESENHOS[nome]
  return linhas.flatMap((linha, y) =>
    Array.from(linha).flatMap((material, x) =>
      material === '.'
        ? []
        : [{ x: Math.round(ox) + x, y: Math.round(oy) + y, cor: cores.get(material) ?? paleta.rosa }],
    ),
  )
}
