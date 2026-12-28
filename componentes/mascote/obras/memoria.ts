// A obra da memória: o rosa solda os 8 bits no chip que recebeu a escrita e ergue os do chip lido. Contas e desenho,
// sem página.
import { BITS, erguerByte, lugarDoBit } from '../acoes-enviar'
import { apertar, encaixar, PONTA_DA_SOLDA, soldar } from '../acoes-montar'
import { COMEMORACAO_MS, comemorar, desenharAndando, desenharParado } from '../acoes-vida'
import type { Ponto } from '../bracos'
import { entre } from '../compasso'
import type { OpcoesCorpo, Pincel } from '../pincel'
import type { LugarDaTela } from '../tela-da-obra'
import type { Momento, Tarefa } from './turnos'

type Caixa = { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

/** O pente na página, em pixels CSS a partir do canto dele. */
export type PenteMedido = {
  readonly w: number
  readonly visor: Caixa
  readonly chips: readonly Caixa[]
  /** Meio das 16 células do primeiro chip, a partir do canto dele. */
  readonly celulas: readonly Ponto[]
  /** Borda direita das coordenadas, que ficam acima do pente. */
  readonly coordenadasX1: number
}

export type MedidaDaMemoria = {
  readonly tela: LugarDaTela
  /** Linha da borda de cima do pente: é onde ele pisa. */
  readonly chao: number
  readonly limites: readonly [x0: number, x1: number]
  readonly chips: readonly {
    readonly meio: number
    /** Coluna do vão entre este número do visor e o vizinho. */
    readonly vao: number
    readonly celulas: readonly Ponto[]
  }[]
  /** Linha em que os bits correm de lado, entre as coordenadas e o pente. */
  readonly trilho: number
  readonly fimDoVisor: number
  /** Primeira coluna livre ao lado das coordenadas: os bits erguidos não param sobre elas. */
  readonly livre: number
}

const LARGURA_DE_TABLET = 768
const CORPO = { w: 26, h: 28 } as const
/** Cabe o leque de bits sobre a cabeça dele. */
const ACIMA = 74
const TRILHO_PX = 10
/** Lado de cada bit em voo: passa entre dois números do visor. */
export const LADO_DO_BIT = { grande: 4, pequeno: 5 } as const

export function medirMemoria(
  { w, visor, chips, celulas, coordenadasX1 }: PenteMedido,
  larguraDaTela: number,
): MedidaDaMemoria | null {
  const [primeiro, segundo] = chips
  if (!primeiro || !segundo || !(w > 0)) return null
  const k = larguraDaTela >= LARGURA_DE_TABLET ? 2 : 1
  const emCelulas = (valor: number) => Math.round(valor / k)
  const passo = segundo.x - primeiro.x
  const fim = Math.max(...chips.map(({ y, h }) => y + h))
  const folga = k === 2 ? 5 : 10
  const livre = Math.ceil(coordenadasX1 / k)
  const x0 = livre + folga
  return {
    tela: { x: 0, y: -ACIMA * k, w: Math.floor(w / k), h: ACIMA + Math.ceil(fim / k) + 2, k },
    chao: ACIMA,
    limites: [x0, Math.max(x0, Math.floor(w / k) - CORPO.w - folga)],
    chips: chips.map((chip, i) => {
      const meio = chip.x + chip.w / 2
      const lado = i === chips.length - 1 ? -1 : 1
      return {
        meio: emCelulas(meio),
        vao: emCelulas(meio + (lado * passo) / 2),
        celulas: celulas.map(([x, y]): Ponto => [emCelulas(chip.x + x), ACIMA + emCelulas(chip.y + y)]),
      }
    }),
    trilho: ACIMA - emCelulas(TRILHO_PX),
    fimDoVisor: ACIMA + emCelulas(visor.y + visor.h),
    livre,
  }
}

/** A coluna mais perto de `x` em que o corpo e o botão dele cabem ao lado das coordenadas. */
export const noLimite = ([x0, x1]: MedidaDaMemoria['limites'], x: number) => Math.min(x1, Math.max(x0, x))

/** Coluna do corpo para soldar um chip, com a ponta do ferro sobre ele, e para erguer os bits dele. */
export const colunaPara = (medida: MedidaDaMemoria, chip: number, faz: 'soldar' | 'erguer'): number => {
  const meio = medida.chips[chip]?.meio ?? 0
  return noLimite(medida.limites, meio - (faz === 'soldar' ? PONTA_DA_SOLDA[0] : CORPO.w / 2))
}

/* ---------- O caminho dos bits ---------- */

/** Lugar em `k` de 0 a 1 de um caminho de retas, andado sempre na mesma velocidade. */
export function noCaminho(pontos: readonly Ponto[], k: number): Ponto {
  const trechos = pontos.slice(1).flatMap((ate, i) => {
    const de = pontos[i]
    return de ? [{ de, ate, longe: Math.hypot(ate[0] - de[0], ate[1] - de[1]) }] : []
  })
  let falta = Math.min(1, Math.max(0, k)) * trechos.reduce((soma, { longe }) => soma + longe, 0)
  for (const { de, ate, longe } of trechos) {
    if (falta <= longe && longe > 0) return [entre(de[0], ate[0], falta / longe), entre(de[1], ate[1], falta / longe)]
    falta -= longe
  }
  return pontos.at(-1) ?? [0, 0]
}

/** De um ponto acima do pente até uma célula: corre de lado sobre ele, desce pelo vão e só então entra no chip. */
export function caminhoAteACelula(
  { chips, trilho, fimDoVisor }: MedidaDaMemoria,
  de: Ponto,
  chip: number,
  celula: number,
): readonly Ponto[] {
  const { vao = 0, celulas = [] } = chips[chip] ?? {}
  return [de, [de[0], trilho], [vao, trilho], [vao, fimDoVisor], celulas[celula] ?? [vao, fimDoVisor]]
}

/** Um byte em voo: o valor, o chip e em qual batida dele, que é a metade de cima ou a de baixo das células. */
export type ByteEmVoo = { readonly valor: number; readonly chip: number; readonly batida: number }

const avancoDoBit = (ms: number, i: number) => (ms - i * BITS.cadenciaMs) / BITS.vooMs

/** Quantos bits já chegaram ao chip, `ms` depois de o primeiro sair. */
export const bitsPousados = (ms: number) =>
  Array.from({ length: 8 }, (_, i) => i).filter((i) => avancoDoBit(ms, i) >= 1).length

/** Quando o último bit chega. */
export const FIM_DOS_BITS_MS = 7 * BITS.cadenciaMs + BITS.vooMs

function desenharBit(p: Pincel, { tela }: MedidaDaMemoria, [x, y]: Ponto, aceso: boolean, desce: boolean, alfa = 1) {
  const cor = desce ? p.paleta.rosa : p.paleta.azul
  if (aceso) p.halo(x, y, 4, 0.4 * alfa, cor)
  p.bloco(x, y, tela.k === 2 ? LADO_DO_BIT.grande : LADO_DO_BIT.pequeno, cor, aceso, alfa)
}

const bitDe = (valor: number, i: number) => ((valor >> (7 - i)) & 1) === 1

/** Os 8 bits saindo de `de` e pousando no chip. */
export function desenharQueda(p: Pincel, medida: MedidaDaMemoria, byte: ByteEmVoo, de: Ponto, ms: number): void {
  for (let i = 0; i < 8; i++) {
    const k = avancoDoBit(ms, i)
    if (k < 0 || k >= 1) continue
    const caminho = caminhoAteACelula(medida, de, byte.chip, byte.batida * 8 + i)
    desenharBit(p, medida, noCaminho(caminho, k), bitDe(byte.valor, i), true)
  }
}

/** Quanto os bits erguidos ficam no ar, e o que levam para se apagar. */
const NO_AR_MS = 500
const APAGA_MS = 200
export const SUBIDA_MS = FIM_DOS_BITS_MS + NO_AR_MS + APAGA_MS

/** Quanto o leque vai para o lado, para o bit da ponta não parar sobre as coordenadas. */
export const desvioDoLeque = ({ livre }: MedidaDaMemoria, corpoX: number): number =>
  Math.max(0, livre + 4 - (corpoX + lugarDoBit(0)[0]))

/** Os 8 bits do chip subindo até o leque sobre a cabeça de quem está em `corpo`. */
export function desenharSubida(p: Pincel, medida: MedidaDaMemoria, byte: ByteEmVoo, corpo: Ponto, ms: number): void {
  if (ms < 0 || ms >= SUBIDA_MS) return
  const alfa = Math.min(1, (SUBIDA_MS - ms) / APAGA_MS)
  for (let i = 0; i < 8; i++) {
    const k = avancoDoBit(ms, i)
    if (k <= 0) continue
    const [noLeque, y] = lugarDoBit(i)
    const x = noLeque + desvioDoLeque(medida, corpo[0])
    const caminho = caminhoAteACelula(medida, [corpo[0] + x, corpo[1] + y], byte.chip, byte.batida * 8 + i)
    desenharBit(p, medida, noCaminho(caminho, 1 - k), bitDe(byte.valor, i), false, alfa)
  }
}

/* ---------- O que ele faz ---------- */

/** O mais longe que ele anda antes de começar. */
export const CAMINHADA_MS = 460
const SOLDA_MS = 1500
/** O ferro encosta, e só depois os bits começam a cair. */
const PRIMEIRO_BIT_MS = CAMINHADA_MS + 260
const FIM_DA_SOLDA = CAMINHADA_MS + SOLDA_MS
export const VOLTA_DA_MEMORIA_MS = FIM_DA_SOLDA + COMEMORACAO_MS + 700
/** O plugue já começa na metade do caminho: são 1,2 s até encaixar. */
const PLUGUE = { adiantadoMs: 560, encaixaMs: 1125 } as const
/** Até onde vai, a partir do corpo, a tomada em que ele encaixa o plugue. */
export const LARGURA_DO_PLUGUE = 76

export const TAREFAS_DA_MEMORIA = {
  ler: { duracaoMs: CAMINHADA_MS + SUBIDA_MS, impactoMs: CAMINHADA_MS + BITS.vooMs },
  coordenadas: { duracaoMs: 2000, impactoMs: BITS.vooMs },
  encaixar: { duracaoMs: 1500 - PLUGUE.adiantadoMs + COMEMORACAO_MS, impactoMs: PLUGUE.encaixaMs - PLUGUE.adiantadoMs },
  apertar: { duracaoMs: 880 + COMEMORACAO_MS, impactoMs: 260 },
} as const satisfies Readonly<Record<string, Tarefa>>

export type MomentoDaMemoria = Momento<keyof typeof TAREFAS_DA_MEMORIA>

/** Bits que já pousaram nesta volta da obra. */
export const pousadosNaVolta = (ms: number) => bitsPousados(ms - PRIMEIRO_BIT_MS)

export type CenaDaMemoria = {
  readonly medida: MedidaDaMemoria
  readonly momento: MomentoDaMemoria
  readonly corpo: Ponto
  /** O byte em destaque na placa. */
  readonly byte: ByteEmVoo
  readonly escrita: boolean
  /** Latitude e longitude, como estão gravadas. */
  readonly coordenadas: readonly number[]
  /** Para que lado ele anda agora, ou zero se está parado. */
  readonly andando: -1 | 0 | 1
}

/** Parado, com o ferro de solda na mão. */
export function descansarComOFerro(dele: Pincel, tMs: number, corpo: OpcoesCorpo, semente = 0): void {
  desenharParado(dele, tMs, { ...corpo, semBracoD: true }, semente)
  dele.ferramenta('ferro', [29, 17], 10)
  dele.braco([29, 17])
}

/** `dele` tem a origem no corpo. */
export function desenharRosa(p: Pincel, dele: Pincel, cena: CenaDaMemoria, livre: () => void): void {
  const { medida, momento, corpo, byte, escrita, coordenadas, andando } = cena
  const { tipo, ms } = momento
  const andar = () => desenharAndando(andando < 0 ? dele.espelhar() : dele, ms, { estado: 'focus' })
  const erguer = (desde: number) => {
    dele.corpo({ estado: 'firing', pose: 'espreguicar', expr: 'focus', lookY: 1, spark: 1, groundShadow: true })
    desenharSubida(p, medida, byte, corpo, desde)
  }
  switch (tipo) {
    case 'obra':
      if (andando !== 0) andar()
      else if (!escrita && ms < CAMINHADA_MS + SUBIDA_MS) erguer(ms - CAMINHADA_MS)
      else if (escrita && ms < FIM_DA_SOLDA) {
        soldar(dele, ms, {})
        const ponta: Ponto = [corpo[0] + PONTA_DA_SOLDA[0], medida.trilho]
        desenharQueda(p, medida, byte, ponta, ms - PRIMEIRO_BIT_MS)
      } else if (escrita && ms < FIM_DA_SOLDA + COMEMORACAO_MS) comemorar(dele, ms - FIM_DA_SOLDA, {})
      else livre()
      return
    case 'ler':
      if (andando !== 0) andar()
      else erguer(ms - CAMINHADA_MS)
      return
    case 'coordenadas':
      erguerByte(
        dele,
        ms,
        coordenadas[Math.floor(ms / 240) % coordenadas.length] ?? 0,
        {},
        desvioDoLeque(medida, corpo[0]),
      )
      return
    case 'encaixar': {
      const fim = 1500 - PLUGUE.adiantadoMs
      if (ms < fim) encaixar(dele, ms + PLUGUE.adiantadoMs, {})
      else comemorar(dele, ms - fim, {})
      return
    }
    case 'apertar':
      if (ms < 880) apertar(dele, ms, {})
      else comemorar(dele, ms - 880, {})
      return
    default:
      livre()
  }
}
