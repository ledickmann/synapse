// O trabalho do azul no tempo. Quem pede é o motor da rede, e quem desenha o azul lê a mesma conta: nenhum espera pelo
// outro, e sem o Dendê a rede responde igual (X9).
import type { CelulaSensor } from './geometria'
import { GRADE } from './modelo'

export type Trabalho =
  | ({ readonly tipo: 'bater' | 'puxar' | 'arrastar' } & CelulaSensor)
  | { readonly tipo: 'regravar' }
  | { readonly tipo: 'baguncar' | 'restaurar'; readonly celulas: readonly CelulaSensor[] }

/** O que ele faz sem mexer no desenho. */
export type Gesto = 'comemorar' | 'agrado' | 'corda' | 'longe' | 'envio' | 'raio' | 'carga'

type TipoDeVez = 'descanso' | Trabalho['tipo'] | Gesto

/** Instantes de cada trabalho, a contar do começo dele. */
export const TEMPOS = {
  sobeMs: 240,
  /** A marreta começa a cair: daqui até o golpe, ele não larga o que faz. */
  caiMs: 330,
  golpeMs: 410,
  encaixeMs: 600,
  voltaMs: 540,
  linhaMs: 130,
  /** Depois do golpe, quanto falta para ele atender outro pedido. */
  segueMs: 60,
} as const

export const REGRAVACAO_MS = GRADE * TEMPOS.linhaMs

type Prazo = { readonly golpeMs: number; readonly encaixeMs: number; readonly fimMs: number }

const DE_UM_TOQUE: Prazo = {
  golpeMs: TEMPOS.golpeMs,
  encaixeMs: TEMPOS.encaixeMs,
  fimMs: TEMPOS.sobeMs + TEMPOS.voltaMs,
}

const PRAZOS: Readonly<Record<TipoDeVez, Prazo>> = {
  descanso: { golpeMs: Infinity, encaixeMs: Infinity, fimMs: Infinity },
  bater: DE_UM_TOQUE,
  puxar: DE_UM_TOQUE,
  arrastar: DE_UM_TOQUE,
  regravar: {
    golpeMs: TEMPOS.sobeMs + TEMPOS.linhaMs,
    encaixeMs: TEMPOS.sobeMs + REGRAVACAO_MS,
    fimMs: TEMPOS.sobeMs + REGRAVACAO_MS + 120,
  },
  baguncar: { golpeMs: 460, encaixeMs: 560, fimMs: 700 },
  restaurar: { golpeMs: 250, encaixeMs: 500, fimMs: 600 },
  comemorar: { golpeMs: Infinity, encaixeMs: Infinity, fimMs: 1280 },
  agrado: { golpeMs: Infinity, encaixeMs: Infinity, fimMs: 1540 },
  corda: { golpeMs: 320, encaixeMs: Infinity, fimMs: 1280 },
  longe: { golpeMs: Infinity, encaixeMs: Infinity, fimMs: 900 },
  envio: { golpeMs: Infinity, encaixeMs: Infinity, fimMs: 660 },
  raio: { golpeMs: Infinity, encaixeMs: Infinity, fimMs: 700 },
  carga: { golpeMs: Infinity, encaixeMs: Infinity, fimMs: Infinity },
}

/** Linha em que ele descansa: o meio do desenho. */
const LINHA_DE_CASA = 6

type Vez = {
  readonly tipo: TipoDeVez
  readonly desdeMs: number
  readonly trabalho: Trabalho | null
  /** O elevador vai de uma linha a outra, e pode mudar de destino no meio de um arrasto. */
  readonly andar: { readonly de: number; readonly ate: number; readonly desdeMs: number }
}

/** O golpe que responde a uma reação da lei. */
type Golpe = { readonly seq: number; readonly ms: number }

const ehDeUmToque = (tipo: TipoDeVez) => tipo === 'bater' || tipo === 'puxar'
const suave = (k: number) => {
  const f = Math.min(1, Math.max(0, k))
  return f * f * (3 - 2 * f)
}

/** Primeiro golpe da marreta a partir de `ms`, contado do começo do arrasto: ela bate sem parar. */
const golpeDepoisDe = (ms: number) =>
  TEMPOS.golpeMs + Math.max(0, Math.ceil((ms - TEMPOS.golpeMs) / TEMPOS.voltaMs)) * TEMPOS.voltaMs

/** A agenda do azul: uma coisa por vez. Pedido novo passa na frente, menos do golpe que já está caindo. */
export function criarAgendaDaRede() {
  const parado = (linha: number, desdeMs: number): Vez => ({
    tipo: 'descanso',
    desdeMs,
    trabalho: null,
    andar: { de: linha, ate: linha, desdeMs },
  })
  let vez = parado(LINHA_DE_CASA, 0)
  let proxima: Vez | null = null
  let golpes: readonly Golpe[] = []
  let reacao = 0
  let ultimoPedidoMs = 0

  const linhaEm = ({ andar }: Vez, agoraMs: number) =>
    andar.de + (andar.ate - andar.de) * suave((agoraMs - andar.desdeMs) / TEMPOS.sobeMs)

  const fimDa = ({ tipo, desdeMs }: Vez) =>
    tipo === 'arrastar'
      ? desdeMs + golpeDepoisDe(ultimoPedidoMs - desdeMs) + (TEMPOS.sobeMs + TEMPOS.voltaMs - TEMPOS.golpeMs)
      : desdeMs + PRAZOS[tipo].fimMs

  const atualizar = (agoraMs: number) => {
    if (proxima && agoraMs >= proxima.desdeMs) {
      vez = { ...proxima, andar: { ...proxima.andar, de: linhaEm(vez, proxima.desdeMs) } }
      proxima = null
    }
    if (agoraMs >= fimDa(vez)) vez = parado(linhaEm(vez, agoraMs), agoraMs)
  }

  /** Quando ele pode começar: o golpe que já está caindo termina antes. */
  const livreEm = (agoraMs: number) => {
    const ms = agoraMs - vez.desdeMs
    const caindo = ehDeUmToque(vez.tipo) && ms >= TEMPOS.caiMs && ms < TEMPOS.golpeMs
    return caindo ? vez.desdeMs + TEMPOS.golpeMs + TEMPOS.segueMs : agoraMs
  }

  const comecar = (nova: Vez, agoraMs: number, seq: number) => {
    // Quem perdeu a vez não bate mais: a peça dele encaixa sozinha, no instante já combinado, e o golpe de quem tomou a
    // vez responde aos dois.
    const responde = Math.max(seq, ...golpes.filter(({ ms }) => ms > nova.desdeMs).map((golpe) => golpe.seq))
    const { golpeMs } = PRAZOS[nova.tipo]
    golpes = golpes.filter(({ ms }) => ms <= nova.desdeMs)
    if (responde > 0)
      golpes = [...golpes, { seq: responde, ms: nova.desdeMs + (Number.isFinite(golpeMs) ? golpeMs : 0) }]
    if (nova.desdeMs > agoraMs) proxima = nova
    else {
      proxima = null
      vez = nova
    }
  }

  return {
    /** A lei avisou que é a vez dele. O próximo pedido do motor responde a esta reação. */
    anotar(seq: number) {
      reacao = seq
    },
    /** Entra na agenda e devolve quando o trabalho começa e quando as peças estão no lugar. */
    pedir(trabalho: Trabalho, agoraMs: number): { readonly comecoMs: number; readonly encaixeMs: number } {
      atualizar(agoraMs)
      ultimoPedidoMs = agoraMs
      const seq = reacao
      reacao = 0
      const ate =
        'lin' in trabalho ? trabalho.lin : trabalho.tipo === 'regravar' ? 0 : Math.round(linhaEm(vez, agoraMs))
      const batendo = vez.tipo === 'bater' || vez.tipo === 'puxar' || vez.tipo === 'arrastar'
      if (trabalho.tipo === 'arrastar' && batendo && !proxima) {
        vez = { ...vez, tipo: 'arrastar', trabalho, andar: { de: linhaEm(vez, agoraMs), ate, desdeMs: agoraMs } }
        const golpeMs = vez.desdeMs + golpeDepoisDe(agoraMs - vez.desdeMs)
        if (seq > 0) golpes = [...golpes.filter(({ ms }) => ms < golpeMs), { seq, ms: golpeMs }]
        return { comecoMs: agoraMs, encaixeMs: agoraMs }
      }
      // Quem está sendo segurado não larga o bloco: as peças encaixam sozinhas.
      if (vez.tipo === 'carga') {
        if (seq > 0) golpes = [...golpes, { seq, ms: agoraMs }]
        return { comecoMs: agoraMs, encaixeMs: agoraMs + PRAZOS[trabalho.tipo].encaixeMs }
      }
      const comecoMs = livreEm(agoraMs)
      comecar(
        {
          tipo: trabalho.tipo,
          desdeMs: comecoMs,
          trabalho,
          andar: { de: linhaEm(vez, comecoMs), ate, desdeMs: comecoMs },
        },
        agoraMs,
        seq,
      )
      return { comecoMs, encaixeMs: comecoMs + PRAZOS[trabalho.tipo].encaixeMs }
    },
    /** Nada mudou no desenho: a reação já está respondida, e ele segue o que fazia. */
    dispensar(agoraMs: number) {
      if (reacao > 0) golpes = [...golpes, { seq: reacao, ms: agoraMs }]
      reacao = 0
    },
    /** Um gesto não tira a vez de um trabalho em curso, menos quando alguém o segura. Devolve se ele coube. */
    gesticular(tipo: Gesto, agoraMs: number, seq = 0): boolean {
      atualizar(agoraMs)
      if (vez.tipo === 'carga' || (tipo !== 'carga' && (proxima || vez.trabalho))) return false
      const linha = linhaEm(vez, agoraMs)
      const andar = { de: linha, ate: linha, desdeMs: agoraMs }
      comecar({ tipo, desdeMs: agoraMs, trabalho: null, andar }, agoraMs, seq)
      return true
    },
    /** A pessoa parou de segurar sem soltar o bloco. */
    largar(agoraMs: number) {
      atualizar(agoraMs)
      if (vez.tipo === 'carga') vez = parado(linhaEm(vez, agoraMs), agoraMs)
    },
    /** O que ele faz agora, há quanto tempo, e em que altura está o elevador, em linhas do desenho. */
    em(agoraMs: number) {
      atualizar(agoraMs)
      const ms = Math.max(0, agoraMs - vez.desdeMs)
      // Regravando, o elevador desce uma linha por vez, sem parar.
      const descida = (ms - TEMPOS.sobeMs) / TEMPOS.linhaMs
      const linha =
        vez.tipo === 'regravar' && descida > 0 ? Math.min(GRADE - 1, descida) : linhaEm(vez, Math.max(agoraMs, 0))
      if (vez.tipo === 'regravar') vez = { ...vez, andar: { ...vez.andar, ate: descida > 0 ? linha : 0 } }
      return { tipo: vez.tipo, trabalho: vez.trabalho, ms, linha }
    },
    /** A reação mais nova cujo golpe já foi dado, ou zero. */
    golpeDado(agoraMs: number): number {
      return golpes.reduce((maior, { seq, ms }) => (ms <= agoraMs ? Math.max(maior, seq) : maior), 0)
    },
    limpar() {
      vez = parado(LINHA_DE_CASA, 0)
      proxima = null
      golpes = []
      reacao = 0
    },
  }
}

export type MomentoDaRede = ReturnType<ReturnType<typeof criarAgendaDaRede>['em']>
