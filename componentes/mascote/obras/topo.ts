// A obra do topo: o laranja prega a última letra do nome e lança a marreta na letra que a pessoa tocar. Contas puras.
import {
  ALVO_MARTELADA,
  corpoDoLance,
  desenharGolpe,
  desenharMarretaNoAr,
  LANCE,
  MAO_DO_LANCE,
  MARTELADA,
  martelar,
} from '../acoes-bater'
import { COMEMORACAO_MS, comemorar, suar, SUOR_MS } from '../acoes-vida'
import type { Ponto } from '../bracos'
import type { Pincel } from '../pincel'
import { desenharGesto, DURACAO_DO_GESTO, type GestoComum } from './gestos'
import { VOLTAS } from './turnos'

/** Uma letra do nome: a linha, contada de cima, e o lugar dela na palavra. */
export type Letra = { readonly palavra: number; readonly letra: number }

/** Onde uma letra está, em pixels CSS a partir do canto do nome. */
export type LetraMedida = {
  readonly x0: number
  readonly x1: number
  readonly alto: number
  readonly base: number
}

type Caixa = { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

export type MedidaDoTopo = {
  /** Canvas da obra: o canto em pixels CSS, o tamanho em células e o lado de cada célula. */
  readonly tela: Caixa & { readonly k: number }
  /** Canto do corpo, em células do canvas. */
  readonly corpo: Ponto
  /** Letra que ele prega. */
  readonly casa: Letra
  /** Onde a marreta acerta cada letra, em células a partir do corpo. */
  readonly alvos: readonly (readonly Ponto[])[]
  readonly botao: Caixa
  /** Canto de baixo, à esquerda, do balão. */
  readonly balao: { readonly x: number; readonly y: number }
}

const LARGURA_DE_TABLET = 768
const TOQUE_MINIMO = 44
/**
 * No celular mais estreito, o alvo inteiro não cabe entre o cabeçalho e o nome: ele desce um pouco sobre a letra. Sobra
 * folga porque a altura da letra vem arredondada, e cada sistema arredonda do seu jeito.
 */
const DESCE_DO_CABECALHO = 6
const CORPO = { w: 26, h: 28 } as const
/** Espaço em volta do nome para o pulo, as faíscas e a marreta. */
const MARGEM = { esquerda: 70, direita: 190, alto: 60, baixo: 16 } as const

/**
 * Lugar de tudo, a partir das letras. No computador ele prega o fim da última palavra; no celular, a última letra da
 * primeira. `limites` é até onde o canvas pode ir: fora deles, ele alargaria a página.
 */
export function medirTopo(
  letras: readonly (readonly LetraMedida[])[],
  larguraDaTela: number,
  limites: { readonly x0: number; readonly x1: number },
): MedidaDoTopo | null {
  const larga = larguraDaTela >= LARGURA_DE_TABLET
  const k = larga ? 2 : 1
  const palavra = larga ? letras.length - 1 : 0
  const letra = (letras[palavra]?.length ?? 0) - 1
  const alvo = letras[palavra]?.[letra]
  const todas = letras.flat()
  if (!alvo || !todas.every(({ x0, x1, alto, base }) => [x0, x1, alto, base].every(Number.isFinite))) return null

  const chao = Math.round(alvo.alto)
  const alto = Math.min(...todas.map((cada) => cada.alto)) - MARGEM.alto
  const tela = {
    x: Math.ceil(Math.max(limites.x0, Math.min(...todas.map(({ x0 }) => x0)) - MARGEM.esquerda)),
    y: chao - Math.ceil((chao - alto) / k) * k,
  }
  const direita = Math.min(limites.x1, Math.max(...todas.map(({ x1 }) => x1)) + MARGEM.direita)
  const baixo = Math.max(...todas.map(({ base }) => base)) + MARGEM.baixo
  // O N só é cheio perto da haste da direita; o S, no meio.
  const bate = alvo.x0 + (alvo.x1 - alvo.x0) * (larga ? 0.83 : 0.5)
  const corpo: Ponto = [Math.round((bate - tela.x) / k) - ALVO_MARTELADA[0], (chao - tela.y) / k - CORPO.h]
  const corpoX = tela.x + corpo[0] * k
  const botao = { w: Math.max(TOQUE_MINIMO, CORPO.w * k), h: Math.max(TOQUE_MINIMO, CORPO.h * k) }
  return {
    tela: { ...tela, w: Math.floor((direita - tela.x) / k), h: Math.ceil((baixo - tela.y) / k), k },
    corpo,
    casa: { palavra, letra },
    alvos: letras.map((linha) =>
      linha.map(({ x0, x1, alto, base }): Ponto => [
        Math.round(((x0 + x1) / 2 - tela.x) / k) - corpo[0],
        Math.round((alto + (base - alto) * 0.35 - tela.y) / k) - corpo[1],
      ]),
    ),
    botao: {
      ...botao,
      x: Math.round(corpoX + (CORPO.w * k - botao.w) / 2),
      y: chao - botao.h + (larga ? 0 : DESCE_DO_CABECALHO),
    },
    // No computador, acima do pulo dele; no celular, ao lado da marreta, entre o cabeçalho e o nome.
    balao: larga ? { x: corpoX, y: chao - (CORPO.h + 14) * k } : { x: corpoX + 46, y: chao - 8 },
  }
}

/* ---------- A letra ---------- */

/** Quanto a letra está fora do lugar: pixels para cima e graus. */
export type PoseDaLetra = { readonly sobe: number; readonly gira: number }

const NO_LUGAR: PoseDaLetra = { sobe: 0, gira: 0 }
const SUSTO_DA_LETRA_MS = 1040
const GOLPES = 3
const COMECO_DO_SUOR = SUSTO_DA_LETRA_MS + GOLPES * MARTELADA.duracaoMs
const COMECO_DA_FESTA = COMECO_DO_SUOR + SUOR_MS
export const VOLTA_MS = COMECO_DA_FESTA + COMEMORACAO_MS
/** Altura e giro da letra solta e depois de cada golpe. */
const SOLTA: readonly PoseDaLetra[] = [
  { sobe: 6, gira: 6 },
  { sobe: 4, gira: -4 },
  { sobe: 2, gira: 2 },
]
export const PULO_MS = 520

/** A letra batida pula e assenta, `ms` depois do golpe. */
export function puloDaLetra(ms: number): PoseDaLetra {
  if (!(ms >= 0 && ms < PULO_MS)) return NO_LUGAR
  return {
    sobe: 9 * Math.exp(-ms / 130) * Math.abs(Math.cos(ms / 62)),
    gira: 8 * Math.exp(-ms / 150) * Math.cos(ms / 50),
  }
}

/** A letra durante uma volta da obra: ela se solta, desce um pouco a cada golpe e fica no lugar. */
export function letraNaVolta(ms: number): PoseDaLetra {
  if (!(ms >= 0 && ms < VOLTA_MS)) return NO_LUGAR
  if (ms < SUSTO_DA_LETRA_MS) return { sobe: 6, gira: 6 + Math.sin(ms / 60) * 5 * Math.exp(-ms / 240) }
  const golpes = Math.floor((ms - SUSTO_DA_LETRA_MS - MARTELADA.impactoMs) / MARTELADA.duracaoMs) + 1
  return SOLTA[golpes] ?? NO_LUGAR
}

/* ---------- O que ele está fazendo ---------- */

/** `seq` é o número da reação que a vez responde, ou zero. */
type Vez =
  | { readonly tipo: 'descanso' | 'obra' | 'golpe'; readonly desdeMs: number; readonly seq: number }
  | { readonly tipo: 'lance'; readonly desdeMs: number; readonly seq: number; readonly letra: Letra }
  | { readonly tipo: GestoComum; readonly desdeMs: number; readonly seq: number; readonly vira: -1 | 1 }

type Pulo = { readonly letra: Letra; readonly desdeMs: number }

const mesma = (a: Letra, b: Letra) => a.palavra === b.palavra && a.letra === b.letra

/** Fim da vez em curso. O descanso não acaba sozinho. */
function fimDa({ tipo, desdeMs }: Vez): number {
  const dura = {
    descanso: Number.POSITIVE_INFINITY,
    obra: VOLTAS * VOLTA_MS,
    golpe: MARTELADA.duracaoMs,
    lance: LANCE.duracaoMs,
    ...DURACAO_DO_GESTO,
  }[tipo]
  return desdeMs + dura
}

/** Quando a marreta acerta, na vez em curso. */
function impactoDa({ tipo, desdeMs }: Vez): number {
  if (tipo === 'obra') return desdeMs + SUSTO_DA_LETRA_MS + MARTELADA.impactoMs
  return desdeMs + (tipo === 'golpe' ? MARTELADA.impactoMs : LANCE.impactoMs)
}

/** A agenda do laranja: uma coisa por vez, e o toque da pessoa passa na frente da obra. */
export function criarAgenda(casa: Letra) {
  let vez: Vez = { tipo: 'descanso', desdeMs: 0, seq: 0 }
  let proxima: { readonly letra: Letra; readonly seq: number } | null = null
  let pulos: readonly Pulo[] = []
  let golpe = 0

  /** Conta pela hora: se a página travar, nenhum quadro cai entre o impacto e o fim da vez. */
  const anotarGolpe = (agoraMs: number) => {
    if (agoraMs >= impactoDa(vez)) golpe = Math.max(golpe, vez.seq)
  }

  const irPara = (letra: Letra, seq: number, agoraMs: number) => {
    anotarGolpe(agoraMs)
    proxima = null
    if (mesma(letra, casa)) {
      vez = { tipo: 'golpe', desdeMs: agoraMs, seq }
      pulos = [...pulos, { letra, desdeMs: agoraMs + MARTELADA.impactoMs }]
      return
    }
    vez = { tipo: 'lance', desdeMs: agoraMs, seq, letra }
    pulos = [...pulos, { letra, desdeMs: agoraMs + LANCE.impactoMs }]
  }

  /** Instante em que ele pode atender outro toque: com a marreta de volta na mão. */
  const livreEm = () => {
    if (vez.tipo === 'lance' || vez.tipo === 'longe') return vez.desdeMs + LANCE.voltaMs
    return vez.tipo === 'golpe' ? fimDa(vez) : 0
  }

  return {
    casa,
    /** Fora da tela ninguém pergunta o que ele faz: a vez que venceu por lá também dá lugar a uma obra nova. */
    entrar(agoraMs: number, seq = 0) {
      anotarGolpe(agoraMs)
      if (vez.tipo === 'descanso' || agoraMs >= fimDa(vez)) vez = { tipo: 'obra', desdeMs: agoraMs, seq }
      else if (vez.tipo === 'obra') vez = { ...vez, seq }
    },
    tocarLetra(letra: Letra, agoraMs: number, seq = 0) {
      if (agoraMs < livreEm()) proxima = { letra, seq }
      else irPara(letra, seq, agoraMs)
    },
    /** Leva susto e comemora, ou lança a marreta ou o sinal para fora do nome. */
    gesticular(tipo: GestoComum, vira: -1 | 1, agoraMs: number) {
      anotarGolpe(agoraMs)
      if (agoraMs >= livreEm()) vez = { tipo, desdeMs: agoraMs, seq: 0, vira }
    },
    /** A pessoa parou de segurar sem soltar o bloco. */
    largar(agoraMs: number) {
      if (vez.tipo === 'carga') vez = { tipo: 'descanso', desdeMs: agoraMs, seq: 0 }
    },
    /** O que ele faz agora, há quanto tempo, e as letras fora do lugar. */
    em(agoraMs: number) {
      anotarGolpe(agoraMs)
      pulos = pulos.filter(({ desdeMs }) => agoraMs < desdeMs + PULO_MS)
      if (proxima && agoraMs >= livreEm()) irPara(proxima.letra, proxima.seq, agoraMs)
      else if (agoraMs >= fimDa(vez)) vez = { tipo: 'descanso', desdeMs: agoraMs, seq: 0 }
      const ms = Math.max(0, agoraMs - vez.desdeMs)
      const naObra = vez.tipo === 'obra' ? [{ letra: casa, pose: letraNaVolta(ms % VOLTA_MS) }] : []
      const letras = [
        ...naObra,
        ...pulos.map(({ letra, desdeMs }) => ({ letra, pose: puloDaLetra(agoraMs - desdeMs) })),
      ]
      return { vez, ms, letras: letras.filter(({ pose }) => pose.sobe !== 0 || pose.gira !== 0) }
    },
    /** A última reação cujo golpe já foi dado, ou zero. */
    golpeDado: () => golpe,
    /** Hora do golpe que falta, ou `Infinity`. */
    golpeEm: () => (vez.seq > golpe ? impactoDa(vez) : Number.POSITIVE_INFINITY),
  }
}

export type MomentoDoTopo = ReturnType<ReturnType<typeof criarAgenda>['em']>

/** Volta em que ele está, contada de zero, se for a hora de falar: enquanto limpa o suor e comemora. */
export function falaDaVolta({ vez, ms }: MomentoDoTopo): number | null {
  if (vez.tipo !== 'obra' || ms % VOLTA_MS < COMECO_DO_SUOR) return null
  return Math.floor(ms / VOLTA_MS)
}

/** Desenha o que não é descanso, com a origem do pincel no canto do corpo. */
export function desenharTopo(p: Pincel, { vez, ms }: MomentoDoTopo, { alvos, tela: { k } }: MedidaDoTopo): void {
  switch (vez.tipo) {
    case 'obra': {
      const volta = ms % VOLTA_MS
      if (volta < SUSTO_DA_LETRA_MS) {
        p.corpo({ estado: 'attention', expr: 'surprised', lookX: 1, crownLag: 1, groundShadow: true })
      } else if (volta < COMECO_DO_SUOR) {
        const [x, y] = ALVO_MARTELADA
        martelar(p, volta - SUSTO_DA_LETRA_MS, { alvo: [x, y - Math.round(letraNaVolta(volta).sobe / k)] })
      } else if (volta < COMECO_DA_FESTA) suar(p, volta - COMECO_DO_SUOR, {})
      else comemorar(p, volta - COMECO_DA_FESTA, {})
      return
    }
    case 'golpe':
      martelar(p, ms, {})
      return
    case 'lance': {
      const alvo = alvos[vez.letra.palavra]?.[vez.letra.letra] ?? ALVO_MARTELADA
      corpoDoLance(p, ms, alvo[0] < CORPO.w / 2 ? -1 : 1)
      desenharMarretaNoAr(p, ms, MAO_DO_LANCE, alvo)
      desenharGolpe(p, ms - LANCE.impactoMs, alvo)
      return
    }
    case 'agrado':
    case 'longe':
    case 'envio':
    case 'carga':
      desenharGesto(p, vez.tipo, ms, vez.vira)
      return
    case 'descanso':
  }
}
