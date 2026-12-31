// Ruído suave determinístico do mundo: o mesmo desenho em toda visita.

function sortear(x: number, y: number, semente: number): number {
  let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(semente, 83492791)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

const suavizar = (t: number) => t * t * (3 - 2 * t)

/** Valor em `[0, 1]` sorteado para uma célula, sempre o mesmo para as mesmas coordenadas. */
export function sorteioDaCelula(x: number, y: number, semente: number): number {
  return sortear(Math.floor(x), Math.floor(y), semente)
}

/** Ruído suave em `[0, 1]` no ponto pedido. */
export function ruidoSuave(x: number, y: number, semente: number): number {
  const cx = Math.floor(x)
  const cy = Math.floor(y)
  const p = suavizar(x - cx)
  const q = suavizar(y - cy)
  const cima = sortear(cx, cy, semente) + (sortear(cx + 1, cy, semente) - sortear(cx, cy, semente)) * p
  const baixo = sortear(cx, cy + 1, semente) + (sortear(cx + 1, cy + 1, semente) - sortear(cx, cy + 1, semente)) * p
  return cima + (baixo - cima) * q
}

type Oitava = {
  readonly colunas: number
  readonly valores: Float64Array
  readonly escala: number
  readonly peso: number
}

/**
 * Soma de oitavas de `ruidoSuave`, com os sorteios guardados: o céu consulta cada célula da grade centenas de vezes, e
 * sorteá-la de novo a cada pixel era quase todo o custo de prepará-lo. Vale para `x` em `[0, maxX]` e `y` em `[0, maxY]`.
 */
export function criarNuvem(
  semente: number,
  oitavas: number,
  maxX: number,
  maxY: number,
): (x: number, y: number) => number {
  const grades: Oitava[] = []
  let escala = 1
  let peso = 0.5
  let total = 0
  for (let i = 0; i < oitavas; i++) {
    const colunas = Math.floor(maxX * escala) + 3
    const linhas = Math.floor(maxY * escala) + 3
    const valores = new Float64Array(colunas * linhas)
    for (let y = 0; y < linhas; y++) {
      for (let x = 0; x < colunas; x++) valores[y * colunas + x] = sortear(x, y, semente + i * 11)
    }
    grades.push({ colunas, valores, escala, peso })
    total += peso
    peso *= 0.5
    escala *= 2.02
  }
  return (x, y) => {
    let soma = 0
    for (const { colunas, valores, escala: e, peso: p } of grades) {
      const ex = x * e
      const ey = y * e
      const cx = Math.floor(ex)
      const cy = Math.floor(ey)
      const fx = suavizar(ex - cx)
      const i = cy * colunas + cx
      const a = valores[i] ?? 0
      const c = valores[i + colunas] ?? 0
      const cima = a + ((valores[i + 1] ?? 0) - a) * fx
      const baixo = c + ((valores[i + colunas + 1] ?? 0) - c) * fx
      soma += p * (cima + (baixo - cima) * suavizar(ey - cy))
    }
    return soma / total
  }
}

/** Limiares de Bayer 8×8 em `(0, 1)`, por `(y & 7) * 8 + (x & 7)`: decidem entre dois tons vizinhos sem criar um terceiro. */
export const BAYER_8: Float32Array = (() => {
  let matriz: number[][] = [[0]]
  while (matriz.length < 8) {
    const dobrar = (soma: readonly [number, number]) =>
      matriz.map((linha) => soma.flatMap((extra) => linha.map((valor) => valor * 4 + extra)))
    matriz = [...dobrar([0, 2]), ...dobrar([3, 1])]
  }
  return Float32Array.from(matriz.flat(), (valor) => (valor + 0.5) / 64)
})()

/** Limiar de Bayer 8×8 da célula `(x, y)`. */
export function limiarBayer(x: number, y: number): number {
  return BAYER_8[(y & 7) * 8 + (x & 7)] ?? 0.5
}
