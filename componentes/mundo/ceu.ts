// O céu do mundo: poeira vermelha em filamentos, com estrelas raras.
import type { PaletaPixel } from '../pixel/paleta'
import { empacotar, rampaDoCeu, TOM_DE_LEITURA } from './cores'
import { criarNuvem, limiarBayer, sorteioDaCelula } from './ruido'

/** Linhas a mais que a tela: o caminho que o céu tem para andar enquanto a página rola. */
export const CEU_FOLGA = 260
const VELOCIDADE = 0.06
const TONS = 8

/** Lado, em células, da malha em que se mede o que muda devagar. */
const MALHA = 4

type Malha = { readonly colunas: number; readonly valores: Float32Array }

/** Céu em células: os três bits de baixo são o tom, e os de cima, a estrela (0 é nenhuma). */
export type Ceu = {
  readonly w: number
  readonly h: number
  readonly celulas: Uint8Array<ArrayBuffer>
}

function medirMalha(w: number, h: number, medir: (x: number, y: number) => number): Malha {
  const colunas = Math.floor(w / MALHA) + 2
  const linhas = Math.floor(h / MALHA) + 2
  const valores = Float32Array.from({ length: colunas * linhas }, (_, i) =>
    medir((i % colunas) * MALHA, Math.floor(i / colunas) * MALHA),
  )
  return { colunas, valores }
}

/** Valor da malha num ponto, em linha reta entre os quatro nós em volta. */
function lerMalha({ colunas, valores }: Malha, x: number, y: number): number {
  const i = (y >> 2) * colunas + (x >> 2)
  const fx = (x & 3) / MALHA
  const a = valores[i] ?? 0
  const c = valores[i + colunas] ?? 0
  const cima = a + ((valores[i + 1] ?? 0) - a) * fx
  const baixo = c + ((valores[i + colunas + 1] ?? 0) - c) * fx
  return cima + ((baixo - cima) * (y & 3)) / MALHA
}

const entre = (valor: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, valor))

/** Pinta um céu de `w` por `h` células, igual em toda visita. */
export function pintarCeu(w: number, h: number): Ceu {
  const [maxX, maxY] = [w + MALHA * 2, h + MALHA * 2]
  const ruidoX = criarNuvem(5, 3, maxX / 70, maxY / 60)
  const ruidoY = criarNuvem(8, 3, maxX / 70 + 9, maxY / 60 + 4)
  const ruidoNevoa = criarNuvem(13, 3, maxX / 120 + 3, maxY / 90)
  const dobraX = medirMalha(w, h, (x, y) => ruidoX(x / 70, y / 60))
  const dobraY = medirMalha(w, h, (x, y) => ruidoY(x / 70 + 9, y / 60 + 4))
  const nevoas = medirMalha(w, h, (x, y) => ruidoNevoa(x / 120 + 3, y / 90))
  const fios = criarNuvem(3, 5, w / 62 + 2.6, h / 54 + 2.6)
  const celulas = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nevoa = lerMalha(nevoas, x, y)
      const fio = fios(x / 62 + lerMalha(dobraX, x, y) * 2.6, y / 54 + lerMalha(dobraY, x, y) * 2.6)
      const teia = (1 - Math.abs(2 * fio - 1)) ** 7
      const luz = 0.1 + teia * 0.66 * entre(nevoa * 2.1 - 0.42, 0, 1) + nevoa * 0.36
      const tom = Math.floor(entre(luz * 7 + limiarBayer(x, y) - 0.5, 0, TONS - 1))
      const sorte = sorteioDaCelula(x, y, 1)
      const estrela = sorte > 0.9995 ? 3 : sorte > 0.9991 ? 2 : sorte > 0.9987 ? 1 : 0
      celulas[y * w + x] = tom | (estrela << 3)
    }
  }
  return { w, h, celulas }
}

/** Tom e estrela de uma célula. Atrás de texto (`escuro`), a estrela some: parecia pontuação (X14). */
export function tomDoCeu(celula: number, escuro: boolean): { tom: number; estrela: 1 | 2 | 3 | null } {
  const tom = celula & 7
  const estrela = celula >> 3
  if (escuro) return { tom: Math.min(tom, TOM_DE_LEITURA), estrela: null }
  return { tom, estrela: estrela === 1 || estrela === 2 || estrela === 3 ? estrela : null }
}

/** Cor de cada valor de célula do céu. */
export function coresDoCeu(paleta: PaletaPixel, escuro: boolean): Uint32Array {
  const rampa = rampaDoCeu(paleta)
  const estrelas = { 1: paleta.ceu, 2: paleta.azul, 3: paleta.estrela }
  return Uint32Array.from({ length: 32 }, (_, celula) => {
    const { tom, estrela } = tomDoCeu(celula, escuro)
    return empacotar(estrela ? estrelas[estrela] : (rampa[tom] ?? paleta.marrom))
  })
}

/** Linha do céu que fica no alto da tela. No fim da folga ele volta pelo mesmo caminho, sem salto. */
export function desvioDoCeu(camera: number): number {
  const andado = Math.round(Math.max(0, camera) * VELOCIDADE) % (CEU_FOLGA * 2)
  return andado <= CEU_FOLGA ? andado : CEU_FOLGA * 2 - andado
}
