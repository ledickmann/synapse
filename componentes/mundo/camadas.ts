// Os sete neurônios do fundo: onde cada um fica, como vira uma camada de pixels e quanto anda com a rolagem.
import type { PaletaPixel } from '../pixel/paleta'
import { empacotar, rampaDoNeuronio, TOM_DE_LEITURA } from './cores'
import { CAMPOS, gerarNeuronio, TIPO } from './neuronio'
import { limiarBayer } from './ruido'

/** Lugar de um neurônio: `x` e `y` a partir do centro da tela, `z` para longe, em pixels do mundo. */
export type Lugar = {
  readonly semente: number
  readonly x: number
  readonly y: number
  readonly z: number
  readonly giro: number
  readonly escala: number
  readonly brilho: number
}

/** Os neurônios aprovados na maquete. */
export const LUGARES: readonly Lugar[] = [
  { semente: 63, x: 30, y: 40, z: 200, giro: 0.5, escala: 1.25, brilho: 1 },
  { semente: 72, x: -130, y: -60, z: 250, giro: 2.1, escala: 1.3, brilho: 0.95 },
  { semente: 78, x: 250, y: -100, z: 230, giro: 1.2, escala: 1.3, brilho: 1 },
  { semente: 80, x: -330, y: -30, z: 270, giro: 0.7, escala: 1.35, brilho: 1 },
  { semente: 71, x: 150, y: 170, z: 290, giro: 1.9, escala: 1.4, brilho: 1 },
  { semente: 65, x: 60, y: -170, z: 320, giro: 0.4, escala: 1.45, brilho: 1 },
  { semente: 76, x: -220, y: 200, z: 300, giro: 2.6, escala: 1.45, brilho: 1 },
]

const FOCO = 260
const LUZ = { x: -0.55, y: -0.62, z: 0.56 }
const TONS = 10
const CONTORNO = TONS + 1
/** Largura de tela em que a maquete foi aprovada: nas outras, os neurônios se espalham na mesma proporção. */
const LARGURA_DA_MAQUETE = 1280
const ESPALHAR_MINIMO = 0.55
/** Só o que está perto ganha contorno, e só contra o que está bem mais longe. */
const PERTO = 130
const DEGRAU = 60

/** Neurônio desenhado: 0 é vazio, de 1 a 10 os tons e 11 o contorno. `raizX` e `raizY` são o centro do corpo. */
export type CamadaNeuronio = {
  readonly lugar: Lugar
  readonly w: number
  readonly h: number
  readonly raizX: number
  readonly raizY: number
  readonly celulas: Uint8Array<ArrayBuffer>
}

const entre = (valor: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, valor))
const perspectiva = (z: number) => FOCO / (FOCO + z)

type PontoNaTela = {
  readonly x: number
  readonly y: number
  readonly raio: number
  readonly alcance: number
  readonly fundo: number
  readonly giro: number
  readonly tipo: number
}

function projetar(lugar: Lugar): PontoNaTela[] {
  const { pontos } = gerarNeuronio(lugar.semente)
  const c = Math.cos(lugar.giro)
  const s = Math.sin(lugar.giro)
  const raiz = perspectiva(lugar.z)
  const naTela: PontoNaTela[] = []
  for (let i = 0; i < pontos.length; i += CAMPOS) {
    const x = (pontos[i] ?? 0) * lugar.escala
    const y = (pontos[i + 1] ?? 0) * lugar.escala
    const z = (pontos[i + 2] ?? 0) * lugar.escala
    const giro = z * c - x * s
    const fundo = lugar.z + giro
    const perto = perspectiva(fundo)
    if (perto <= 0) continue
    const raio = (pontos[i + 3] ?? 0) * Math.sqrt(lugar.escala) * perto
    naTela.push({
      x: (lugar.x + x * c + z * s) * perto - lugar.x * raiz,
      y: (lugar.y + y) * perto - lugar.y * raiz,
      raio,
      alcance: raio < 0.72 ? 0 : Math.ceil(raio - 0.35),
      fundo,
      giro,
      tipo: pontos[i + 6] ?? TIPO.ramo,
    })
  }
  return naTela
}

/** Desenha um neurônio na menor caixa em que ele cabe. */
export function pintarNeuronio(lugar: Lugar): CamadaNeuronio {
  const pontos = projetar(lugar)
  const margem = 2
  let [esquerda, direita, cima, baixo] = [0, 0, 0, 0]
  for (const { x, y, alcance } of pontos) {
    esquerda = Math.min(esquerda, Math.round(x) - alcance)
    direita = Math.max(direita, Math.round(x) + alcance)
    cima = Math.min(cima, Math.round(y) - alcance)
    baixo = Math.max(baixo, Math.round(y) + alcance)
  }
  const raizX = margem - esquerda
  const raizY = margem - cima
  const w = direita + raizX + margem + 1
  const h = baixo + raizY + margem + 1
  const celulas = new Uint8Array(w * h)
  const fundos = new Float32Array(w * h).fill(Number.POSITIVE_INFINITY)
  const nitidez = entre(1 - lugar.z / 520, 0.12, 1) * lugar.brilho

  for (const ponto of pontos) {
    const { raio, alcance, fundo } = ponto
    const cx = Math.round(ponto.x) + raizX
    const cy = Math.round(ponto.y) + raizY
    const claridade = nitidez * entre(1.05 - ponto.giro / FOCO, 0.35, 1.12)
    for (let b = -alcance; b <= alcance; b++) {
      for (let a = -alcance; a <= alcance; a++) {
        const nx = alcance ? a / (raio + 0.35) : 0
        const ny = alcance ? b / (raio + 0.35) : 0
        const borda = nx * nx + ny * ny
        if (borda > 1) continue
        const nz = Math.sqrt(1 - borda)
        const x = cx + a
        const y = cy + b
        const j = y * w + x
        const profundidade = fundo - nz * raio
        if (profundidade >= (fundos[j] ?? 0)) continue
        fundos[j] = profundidade
        const luz = alcance
          ? (nx * LUZ.x + ny * LUZ.y + nz * LUZ.z) * 0.55 + 0.42
          : ponto.tipo === TIPO.espinho
            ? 0.4
            : 0.5
        const tom = luz * claridade * 9.4 + (limiarBayer(x, y) - 0.5) * 0.95 + 0.35
        celulas[j] = 1 + Math.floor(entre(tom, 0, TONS - 1))
      }
    }
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const j = y * w + x
      const fundo = fundos[j] ?? Number.POSITIVE_INFINITY
      if (fundo >= PERTO) continue
      for (const vizinha of [j - 1, j + 1, j - w, j + w]) {
        if ((fundos[vizinha] ?? 0) > fundo + DEGRAU) celulas[vizinha] = CONTORNO
      }
    }
  }
  return { lugar, w, h, raizX, raizY, celulas }
}

/** Tom de uma célula cheia, de 0 a 9; atrás de texto (`escuro`), para no quarto (X14). */
export function tomDoNeuronio(celula: number, escuro: boolean): number | 'contorno' {
  if (celula === CONTORNO) return 'contorno'
  return escuro ? Math.min(celula - 1, TOM_DE_LEITURA) : celula - 1
}

/** Cor de cada valor de célula de neurônio; a vazia é transparente. */
export function coresDoNeuronio(paleta: PaletaPixel, escuro: boolean): Uint32Array {
  const rampa = rampaDoNeuronio(paleta)
  return Uint32Array.from({ length: CONTORNO + 1 }, (_, celula) => {
    if (celula === 0) return 0
    const tom = tomDoNeuronio(celula, escuro)
    return empacotar(tom === 'contorno' ? paleta.fundoBaixo : (rampa[tom] ?? paleta.marrom))
  })
}

type Posicao = Pick<CamadaNeuronio, 'lugar' | 'h' | 'raizY'>

/** Linha da tela em que a camada começa. Os mais perto andam mais; quem sai por cima volta por baixo. */
export function topoNaTela({ lugar, h, raizY }: Posicao, alturaTela: number, camera: number): number {
  const raiz = perspectiva(lugar.z)
  const topo = Math.round(alturaTela / 2 + lugar.y * raiz - raizY - camera * (0.18 + raiz * 0.5))
  const volta = alturaTela + h
  return ((((topo + h) % volta) + volta) % volta) - h
}

/** Coluna da tela em que a camada começa. `larguraCss` é a largura da janela, que espalha ou junta os neurônios. */
export function esquerdaNaTela(
  { lugar, raizX }: Pick<CamadaNeuronio, 'lugar' | 'raizX'>,
  larguraTela: number,
  larguraCss: number,
): number {
  const espalhar = Math.max(ESPALHAR_MINIMO, larguraCss / LARGURA_DA_MAQUETE)
  return Math.round(larguraTela / 2 + lugar.x * espalhar * perspectiva(lugar.z)) - raizX
}
