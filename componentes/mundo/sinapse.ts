// A sinapse: o terminal azul com vesículas, o receptor laranja embaixo e as gotas que caem de um para o outro.
import { aleatorioSemente } from '../pixel/buffer'
import { criarRampa, empacotar } from './cores'
import { limiarBayer, ruidoSuave } from './ruido'
import { acharSuperficie, calcularNormal, criarCapsula, cruzarSuave, escalar, unirSuave, type Solido } from './solido'
import { misturarRgb, sombrearRgb, type PaletaPixel, type Rgb } from '../pixel/paleta'

/** Peça pronta: um valor por célula, na tabela de `coresDaSinapse`, e a célula que fica no lugar pedido. */
export type PecaDaSinapse = {
  readonly w: number
  readonly h: number
  readonly ancoraX: number
  readonly ancoraY: number
  readonly celulas: Uint8Array<ArrayBuffer>
}

const TONS = { fria: 10, ouro: 7, brasa: 10, quente: 6 } as const

const COR = {
  fria: 1,
  ouro: 11,
  brasa: 18,
  quente: 28,
  organela: 34,
  dobra: 35,
  miolo: 36,
  borda: 37,
  contornoFrio: 38,
  contornoQuente: 39,
  brilho: 40,
} as const

const TOTAL_DE_CORES = COR.brilho + 3

/** Valor de célula do cabo e do receptor: do marrom ao quase branco. */
export const celulaDeBrasa = (tom: number) => COR.brasa + Math.floor(entre(tom, 0, TONS.brasa - 1))
const celulaFria = (tom: number) => COR.fria + Math.floor(entre(tom, 0, TONS.fria - 1))

const entre = (valor: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, valor))

// Onde as peças ficavam quando foram desenhadas: a textura e o Bayer dependem da célula absoluta.
const ORIGEM_TERMINAL = { x: 366, y: 88 }
const ORIGEM_RECEPTOR = { x: 354, y: 186 }

const RAIO_BULBO = 43
const PESCOCO = criarCapsula([20, -32], [66, -108], 15, 11)
const PESCOCO_LONGE = criarCapsula([66, -108], [112, -184], 11, 11)

const TERMINAL: Solido = (x, y, z) => {
  const bulbo = (Math.hypot(x, y / 0.86, z) - RAIO_BULBO) * 0.86
  const comPescoco = unirSuave(bulbo, Math.min(PESCOCO(x, y, z), PESCOCO_LONGE(x, y, z)), 16)
  return cruzarSuave(comPescoco, y - 29 - Math.sin((x + ORIGEM_TERMINAL.x) * 0.16) * 1.2, 9)
}

const RAIZ_DO_CABO = criarCapsula([-12, 22], [-22, 44], 13, 9.5)

const RECEPTOR: Solido = (x, y, z) => {
  const corpo = (Math.hypot(x / 1.12, y / 0.74, z) - 40) * 0.74
  const concha = (Math.hypot((x - 6) / 1.25, (y + 56) / 0.8, z) - 44) * 0.8
  return unirSuave(cruzarSuave(corpo, -concha, 7), RAIZ_DO_CABO(x, y, z), 10)
}

type Caixa = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }

function criarPeca({ x0, y0, x1, y1 }: Caixa) {
  const w = x1 - x0 + 1
  const h = y1 - y0 + 1
  const celulas = new Uint8Array(w * h)
  const por = (x: number, y: number, valor: number) => {
    if (x >= x0 && y >= y0 && x <= x1 && y <= y1) celulas[(y - y0) * w + x - x0] = valor
  }
  const ler = (x: number, y: number) =>
    x >= x0 && y >= y0 && x <= x1 && y <= y1 ? (celulas[(y - y0) * w + x - x0] ?? 0) : 0
  return { por, ler, peca: { w, h, ancoraX: -x0, ancoraY: -y0, celulas } }
}

type Lousa = ReturnType<typeof criarPeca>

function escalarCaixa({ x0, y0, x1, y1 }: Caixa, escala: number): Caixa {
  return {
    x0: Math.floor(x0 * escala) - 3,
    y0: Math.floor(y0 * escala) - 3,
    x1: Math.ceil(x1 * escala) + 3,
    y1: Math.ceil(y1 * escala) + 3,
  }
}

/** Contorno escuro de uma célula em volta do corte do sólido no plano da tela. */
function contornar({ por }: Lousa, solido: Solido, caixa: Caixa, valor: number): void {
  for (let y = caixa.y0; y <= caixa.y1; y++) {
    for (let x = caixa.x0; x <= caixa.x1; x++) {
      const distancia = solido(x, y, 0)
      if (distancia > 0 && distancia < 1.1) por(x, y, valor)
    }
  }
}

/** Brilho em Bayer: acende o vazio em volta e clareia um tom o que já está desenhado. */
function brilhar({ por, ler }: Lousa, cx: number, cy: number, raio: number, forca: number): void {
  for (let b = -raio; b <= raio; b++) {
    for (let a = -raio; a <= raio; a++) {
      const perto = 1 - Math.hypot(a, b) / (raio + 0.5)
      const valor = perto * perto * forca
      const x = Math.round(cx) + a
      const y = Math.round(cy) + b
      if (perto <= 0 || valor <= limiarBayer(x, y)) continue
      const antes = ler(x, y)
      if (antes === 0) por(x, y, COR.brilho + Math.min(2, Math.floor(valor * 3)))
      else if (antes >= COR.fria && antes < COR.fria + TONS.fria - 1) por(x, y, antes + 1)
      else if (antes >= COR.brasa && antes < COR.brasa + TONS.brasa - 1) por(x, y, antes + 1)
    }
  }
}

/** O que se vê por dentro do vidro do terminal: a organela rosa e as vesículas douradas. */
function encherTerminal(solido: Solido): Map<string, number> {
  const dentro = new Map<string, number>()
  const organela = criarCapsula([-6, -21], [15, -27], 6.4, 5.8)
  for (let y = -40; y < -8; y++) {
    for (let x = -20; x < 30; x++) {
      const distancia = organela(x, y, 0)
      if (distancia >= 0) continue
      const [ax, ay] = [x + ORIGEM_TERMINAL.x, y + ORIGEM_TERMINAL.y]
      const dobra = Math.round(ax * 0.9 + ay * 0.4) % 4 === 0
      dentro.set(`${x},${y}`, distancia > -1.3 ? COR.organela : dobra ? COR.dobra : COR.miolo)
    }
  }

  const sorteio = aleatorioSemente(11)
  const vesiculas: { x: number; y: number; z: number; raio: number }[] = []
  for (let tentativa = 0; vesiculas.length < 34 && tentativa < 900; tentativa++) {
    const x = (sorteio() - 0.5) * 74
    const y = -24 + sorteio() ** 0.55 * 50
    const z = (sorteio() - 0.5) * 44
    const raio = 3 + sorteio() * 1.7
    const apertada = vesiculas.some((v) => Math.hypot(v.x - x, v.y - y, (v.z - z) * 0.6) < v.raio + raio + 0.7)
    if (solido(x, y, z) <= -raio - 2.4 && !apertada) vesiculas.push({ x, y, z, raio })
  }
  vesiculas.sort((a, b) => a.z - b.z)
  for (const { x, y, z, raio } of vesiculas) {
    const alcance = Math.ceil(raio)
    for (let b = -alcance; b <= alcance; b++) {
      for (let a = -alcance; a <= alcance; a++) {
        const na = a / (raio + 0.2)
        const nb = b / (raio + 0.2)
        const borda = na * na + nb * nb
        if (borda > 1) continue
        const px = Math.round(x) + a
        const py = Math.round(y) + b
        const luz = (na * -0.5 + nb * -0.6 + Math.sqrt(1 - borda) * 0.62) * 0.55 + 0.4 + z / 180
        const tom = luz * 6.6 + (limiarBayer(px + ORIGEM_TERMINAL.x, py + ORIGEM_TERMINAL.y) - 0.5) * 0.8
        const ouro = COR.ouro + Math.floor(entre(tom, 0, TONS.ouro - 1))
        dentro.set(`${px},${py}`, borda > 0.74 ? COR.borda : ouro)
      }
    }
  }
  return dentro
}

/** Terminal azul, com a célula de origem no centro do bulbo. O pescoço sobe para a direita e sai da caixa por cima. */
export function pintarTerminal(escala: number): PecaDaSinapse {
  const solido = escalar(TERMINAL, escala)
  const caixa = escalarCaixa({ x0: -48, y0: -150, x1: 108, y1: 42 }, escala)
  const lousa = criarPeca(caixa)
  const dentro = encherTerminal(solido)
  for (let y = caixa.y0; y <= caixa.y1; y++) {
    for (let x = caixa.x0; x <= caixa.x1; x++) {
      const z = acharSuperficie(solido, x, y)
      if (z === null) continue
      const [nx, ny, nz] = calcularNormal(solido, x, y, z)
      const [ax, ay] = [x + ORIGEM_TERMINAL.x, y + ORIGEM_TERMINAL.y]
      const bayer = limiarBayer(ax, ay) - 0.5
      const rasante = (1 - Math.max(0, nz)) ** 1.5
      const conteudo = dentro.get(`${x},${y}`)
      if (conteudo !== undefined && rasante < 0.34 + bayer * 0.34) {
        lousa.por(x, y, conteudo)
        continue
      }
      const textura = ruidoSuave(ax / 7, ay / 7, 44) - 0.5
      const claro = Math.max(0, -nx * 0.5 - ny * 0.6) * 1.6
      const boca = y > 22 * escala ? 1.2 : 0
      const reflexo = Math.max(0, nx * -0.42 + ny * -0.5 + nz * 0.76) > 0.985
      lousa.por(x, y, celulaFria(reflexo ? 9 : 1.6 + rasante * 7 + textura * 1.4 + bayer * 0.95 + claro + boca))
    }
  }
  contornar(lousa, solido, caixa, COR.contornoFrio)
  for (let i = 0; i < 7; i++) brilhar(lousa, (-26 + i * 8.6) * escala, 30 * escala, 6, 0.55)
  return lousa.peca
}

const CILIO: readonly (readonly [x: number, y: number, ponta: boolean])[] = [
  [0, 0, false],
  [0, -1, false],
  [2, 0, false],
  [2, -1, false],
  [0, -2, true],
  [2, -2, true],
  [-1, -3, true],
  [3, -3, true],
  [1, 0, false],
]

/** Receptor laranja, com a célula de origem no centro. O cabo sai de `RAIZ`, embaixo à esquerda. */
export function pintarReceptor(escala: number): PecaDaSinapse {
  const solido = escalar(RECEPTOR, escala)
  const caixa = escalarCaixa({ x0: -50, y0: -40, x1: 50, y1: 56 }, escala)
  const lousa = criarPeca(caixa)
  const bordaDeCima = new Map<number, number>()
  for (let y = caixa.y0; y <= caixa.y1; y++) {
    for (let x = caixa.x0; x <= caixa.x1; x++) {
      const z = acharSuperficie(solido, x, y)
      if (z === null) continue
      const cima = bordaDeCima.get(x) ?? y
      bordaDeCima.set(x, cima)
      const [nx, ny, nz] = calcularNormal(solido, x, y, z)
      const [ax, ay] = [x + ORIGEM_RECEPTOR.x, y + ORIGEM_RECEPTOR.y]
      const bayer = limiarBayer(ax, ay) - 0.5
      const luz = Math.max(0, nx * 0.1 + ny * -0.74 + nz * 0.5)
      const rasante = (1 - Math.max(0, nz)) ** 2
      const textura = ruidoSuave(ax / 6, ay / 6, 71) - 0.5
      const labio = y - cima < 3 ? 2.2 : y - cima < 7 ? -1.4 : 0
      const tom = luz * 7.2 + 0.7 + textura * 1.3 + bayer * 0.9 - rasante * (ny > 0 ? 1.6 : 0) + labio
      lousa.por(x, y, celulaDeBrasa(tom))
    }
  }
  contornar(lousa, solido, { ...caixa, y1: Math.round(30 * escala) }, COR.contornoQuente)

  const sorteio = aleatorioSemente(29)
  for (let x = Math.round(-38 * escala); x <= 48 * escala; x += 7) {
    const y = bordaDeCima.get(x)
    if (y === undefined) continue
    const aceso = Math.abs(x - 6 * escala) < 24 * escala && sorteio() < 0.72
    const [ponta, haste] = aceso ? [COR.quente + 5, COR.quente + 4] : [COR.brasa + 8, COR.brasa + 5]
    for (const [dx, dy, naPonta] of CILIO) lousa.por(x + dx, y + dy, naPonta ? ponta : haste)
    if (aceso) brilhar(lousa, x + 1, y - 3, 5, 0.8)
  }
  return lousa.peca
}

/** Célula em que o cabo começa, a partir do centro do receptor. */
export const RAIZ = { x: -19, y: 40 } as const

const OPACIDADE_DO_BRILHO = [110, 140, 180] as const
/** Quanto da cor sobra na versão que fica atrás de um texto. */
const COR_ATRAS_DE_TEXTO = 0.22

/** Seis tons das gotas e do pulso, do marrom frio ao branco da estrela. */
export function rampaQuente(paleta: PaletaPixel): readonly Rgb[] {
  const { fundoAlto, brasa, acento, dourado, estrela } = paleta
  return criarRampa(
    [
      misturarRgb(fundoAlto, brasa, 0.5),
      misturarRgb(brasa, acento, 0.6),
      acento,
      misturarRgb(acento, dourado, 0.7),
      dourado,
      estrela,
    ],
    TONS.quente,
  )
}

/** Cor de cada valor de célula da sinapse e do cabo. Atrás de texto (`escuro`), tudo fecha para o marrom (X14). */
export function coresDaSinapse(paleta: PaletaPixel, escuro: boolean): Uint32Array {
  const { fundoBaixo, fundo, fundoAlto, linha, ceu, azul, estrela, marrom, ferrugem, brasa, acento, pessego } = paleta
  const { dourado, rosa } = paleta
  const cores: Rgb[] = [
    ...criarRampa(
      [
        misturarRgb(fundoBaixo, fundo, 0.6),
        misturarRgb(fundo, fundoAlto, 0.4),
        misturarRgb(fundo, fundoAlto, 0.85),
        misturarRgb(fundoAlto, linha, 0.7),
        misturarRgb(linha, ceu, 0.6),
        ceu,
        misturarRgb(ceu, azul, 0.5),
        azul,
        misturarRgb(azul, estrela, 0.6),
      ],
      TONS.fria,
    ),
    ...criarRampa(
      [misturarRgb(ferrugem, linha, 0.25), brasa, acento, dourado, misturarRgb(dourado, estrela, 0.6), estrela],
      TONS.ouro,
    ),
    ...criarRampa(
      [
        misturarRgb(marrom, ferrugem, 0.35),
        ferrugem,
        misturarRgb(ferrugem, brasa, 0.5),
        brasa,
        misturarRgb(brasa, acento, 0.6),
        acento,
        misturarRgb(acento, pessego, 0.6),
        pessego,
        estrela,
      ],
      TONS.brasa,
    ),
    ...rampaQuente(paleta),
    rosa,
    misturarRgb(rosa, pessego, 0.4),
    misturarRgb(fundo, rosa, 0.42),
    misturarRgb(fundo, ferrugem, 0.5),
    misturarRgb(fundo, fundoBaixo, 0.6),
    sombrearRgb(marrom, 0.65),
  ]
  const fechado = sombrearRgb(marrom, 0.8)
  return Uint32Array.from({ length: TOTAL_DE_CORES }, (_, celula) => {
    const cor = cores[celula - 1]
    if (cor) return empacotar(escuro ? misturarRgb(fechado, cor, COR_ATRAS_DE_TEXTO) : cor)
    const opacidade = OPACIDADE_DO_BRILHO[celula - COR.brilho]
    return opacidade === undefined || escuro ? 0 : (((empacotar(acento) << 8) >>> 8) | (opacidade << 24)) >>> 0
  })
}

type SementeDeGota = { readonly fase: number; readonly ritmo: number; readonly desvio: number }
export type Gota = { readonly x: number; readonly y: number; readonly tom: number; readonly grande: boolean }

const QUEDA_MS = 1500

/** Sorteia o ritmo e o lugar de cada gota, sempre os mesmos. */
export function semearGotas(quantas: number): readonly SementeDeGota[] {
  const sorteio = aleatorioSemente(7)
  return Array.from({ length: quantas }, () => ({
    fase: sorteio(),
    ritmo: 0.6 + sorteio() * 0.6,
    desvio: sorteio() + sorteio() + sorteio() - 1.5,
  }))
}

/** Onde está cada gota num instante, em células a partir do meio da boca do terminal. Elas esfriam ao cair. */
export function gotasEm(
  tMs: number,
  sementes: readonly SementeDeGota[],
  largura: number,
  queda: number,
): readonly Gota[] {
  return sementes.map(({ fase, ritmo, desvio }, i) => {
    const caminho = (fase + (tMs / QUEDA_MS) * ritmo) % 1
    return {
      x: Math.round(desvio * largura),
      y: Math.round(caminho * queda),
      tom: caminho < 0.35 ? 5 : caminho < 0.75 ? 4 : 3,
      grande: i % 3 === 0,
    }
  })
}

/** Quanto dura a chuva que uma carga solta. */
export const CHUVA_MS = 1800
const CHUVA = { atrasoMs: 700, quedaMs: 500, abre: 1.4 } as const

/** As gotas de uma chuva, `ms` depois que o bloco chegou: saem aos montes, caem cada vez mais rápido e acabam. */
export function chuvaEm(
  ms: number,
  sementes: readonly SementeDeGota[],
  largura: number,
  queda: number,
): readonly Gota[] {
  return sementes.flatMap(({ fase, ritmo, desvio }, i) => {
    const caminho = (ms - fase * CHUVA.atrasoMs) / (CHUVA.quedaMs + ritmo * CHUVA.quedaMs)
    if (!(caminho >= 0 && caminho < 1)) return []
    return {
      x: Math.round(desvio * largura * (0.4 + caminho * (CHUVA.abre - 0.4))),
      y: Math.round(caminho * caminho * queda),
      tom: caminho < 0.4 ? 5 : caminho < 0.8 ? 4 : 3,
      grande: i % 2 === 0,
    }
  })
}
