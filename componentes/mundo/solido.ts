// Sólidos por distância com sinal: negativo dentro, positivo fora. É com eles que a sinapse é esculpida.

/** Distância de um ponto até a superfície de um sólido. */
export type Solido = (x: number, y: number, z: number) => number

type Ponto2 = readonly [x: number, y: number]
type Normal = readonly [x: number, y: number, z: number]

/** União de duas superfícies com a emenda arredondada em `k`. */
export function unirSuave(a: number, b: number, k: number): number {
  const sobra = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - sobra * sobra * k * 0.25
}

/** Interseção de duas superfícies com a quina arredondada em `k`. */
export function cruzarSuave(a: number, b: number, k: number): number {
  return -unirSuave(-a, -b, k)
}

/** Cápsula entre dois pontos do plano da tela, com um raio em cada ponta. */
export function criarCapsula([ax, ay]: Ponto2, [bx, by]: Ponto2, raioA: number, raioB: number): Solido {
  const vx = bx - ax
  const vy = by - ay
  const tamanho = vx * vx + vy * vy
  return (x, y, z) => {
    const t = Math.min(1, Math.max(0, ((x - ax) * vx + (y - ay) * vy) / tamanho))
    return Math.hypot(x - ax - vx * t, y - ay - vy * t, z) - (raioA + (raioB - raioA) * t)
  }
}

/** O mesmo sólido em outro tamanho, a partir da origem. */
export function escalar(solido: Solido, escala: number): Solido {
  return (x, y, z) => solido(x / escala, y / escala, z / escala) * escala
}

const FRENTE = 64
const FUNDO = -8
const PASSOS = 40

/** Profundidade em que o olhar encontra o sólido em `(x, y)`, ou `null` se passar reto. */
export function acharSuperficie(solido: Solido, x: number, y: number): number | null {
  let z = FRENTE
  for (let i = 0; i < PASSOS && z >= FUNDO; i++) {
    const distancia = solido(x, y, z)
    if (distancia < 0.2) return z
    z -= Math.max(0.3, distancia * 0.9)
  }
  return null
}

/** Direção para onde a superfície olha naquele ponto. */
export function calcularNormal(solido: Solido, x: number, y: number, z: number): Normal {
  const e = 0.6
  const nx = solido(x + e, y, z) - solido(x - e, y, z)
  const ny = solido(x, y + e, z) - solido(x, y - e, z)
  const nz = solido(x, y, z + e) - solido(x, y, z - e)
  const tamanho = Math.hypot(nx, ny, nz) || 1
  return [nx / tamanho, ny / tamanho, nz / tamanho]
}
