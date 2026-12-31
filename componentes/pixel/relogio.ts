// Relógio compartilhado (timer-paced VSync) para animações discretas em Canvas 2D.
// Mantém no máximo 1 par (setTimeout + requestAnimationFrame) ativo na página inteira,
// eliminando wakeups ociosos a 60 Hz em pixel art de 8-22 fps, coalescendo tarefas harmônicas
// na mesma grade de fase e zerando rAF quando pausado ou oculto.

/** Opções de registro de uma tarefa no relógio compartilhado de pixel art. */
export type OpcoesTarefaRelogio = {
  /** Intervalo alvo entre quadros em milissegundos (ex.: 66 ms para ~15 fps, 132 ms para ~8 fps). */
  readonly intervaloMs: number
  /** Callback executado alinhado ao VSync quando chega a vez da tarefa pintar. */
  readonly aoTique: (agoraMs: number) => void
}

/** Controle retornado ao registrar uma tarefa no relógio compartilhado. */
export type ControleTarefaRelogio = {
  /** Pausa a tarefa imediatamente; se nenhuma outra restar ativa, encerra o timer e o rAF global. */
  readonly pausar: () => void
  /** Retoma a tarefa, opcionalmente disparando já no próximo frame de VSync. */
  readonly retomar: (imediato?: boolean) => void
  /** Atualiza dinamicamente o intervalo alvo entre quadros (ex.: repouso vs. atuação). */
  readonly definirIntervalo: (ms: number) => void
  /**
   * Pede um quadro naquele instante, sem esperar o próximo passo da grade: é a hora do golpe. `Infinity` desmarca, e a
   * marca vale uma vez.
   */
  readonly marcar: (quandoMs: number) => void
  /** Remove a tarefa definitivamente (seguro sob dupla chamada no React StrictMode). */
  readonly destruir: () => void
}

type TarefaInterna = {
  intervaloMs: number
  proximoMs: number
  marcadoMs: number
  ativa: boolean
  readonly aoTique: (agoraMs: number) => void
}

const LIMIAR_TIMER_MS = 20
const MARGEM_ANTECIPACAO_MS = 8
/** Uma janela inteira de VSync a 60 Hz (~16,67 ms) para coalescer tarefas no mesmo quadro. */
const TOLERANCIA_VSYNC_MS = 16
const MIN_INTERVALO_MS = 16
const LIMIAR_GRADE_FASE_MS = 33
const TOLERANCIA_TIMER_MS = 4

const tarefas = new Set<TarefaInterna>()
let timerId = 0
let alvoTimerMs = 0
let rafId = 0
let ancoraFaseMs: number | null = null
let visibilidadeAssinada = false
let suspenso = false

function normalizarIntervalo(ms: number): number {
  if (!Number.isFinite(ms)) return 60
  return Math.max(MIN_INTERVALO_MS, Math.round(ms))
}

function cancelarTimer(): void {
  if (timerId !== 0 && typeof window !== 'undefined') {
    window.clearTimeout(timerId)
    timerId = 0
    alvoTimerMs = 0
  }
}

function cancelarAgendamentos(): void {
  cancelarTimer()
  if (rafId !== 0 && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
}

/** Com a aba escondida, ou com os Dendês dormindo, ninguém pede quadro. */
function parado(): boolean {
  return suspenso || (typeof document !== 'undefined' && document.hidden)
}

/**
 * Calcula o próximo instante da tarefa alinhado à grade da fase global (`ancoraFaseMs`),
 * fazendo tarefas harmônicas (ex.: 66 ms do Dendê agindo e 132 ms dele parado) dividirem o mesmo rAF.
 */
function proximoNaGrade(agoraMs: number, intervaloMs: number): number {
  if (intervaloMs < LIMIAR_GRADE_FASE_MS) return agoraMs + intervaloMs
  if (ancoraFaseMs === null || agoraMs < ancoraFaseMs) {
    ancoraFaseMs = agoraMs
    return agoraMs + intervaloMs
  }
  const decorrido = agoraMs - ancoraFaseMs
  const passo = Math.max(1, Math.ceil((decorrido + intervaloMs * 0.5) / intervaloMs))
  return ancoraFaseMs + passo * intervaloMs
}

function agendarProximo(agoraBase?: number): void {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') return
  if (parado()) {
    cancelarAgendamentos()
    return
  }

  let menorProximo = Number.POSITIVE_INFINITY
  for (const tarefa of tarefas) {
    if (!tarefa.ativa) continue
    menorProximo = Math.min(menorProximo, tarefa.proximoMs, tarefa.marcadoMs)
  }
  if (!Number.isFinite(menorProximo)) {
    ancoraFaseMs = null
    cancelarAgendamentos()
    return
  }

  const agora = agoraBase ?? performance.now()
  const espera = menorProximo - agora

  if (espera > LIMIAR_TIMER_MS) {
    const atraso = Math.max(1, Math.floor(espera - MARGEM_ANTECIPACAO_MS))
    const alvo = agora + atraso
    if (rafId === 0 && timerId !== 0 && Math.abs(alvoTimerMs - alvo) <= TOLERANCIA_TIMER_MS) {
      return
    }
    cancelarAgendamentos()
    alvoTimerMs = alvo
    timerId = window.setTimeout(() => {
      timerId = 0
      alvoTimerMs = 0
      if (parado() || rafId !== 0) return
      rafId = requestAnimationFrame(executarQuadro)
    }, atraso)
  } else {
    // Reaproveita o rAF já pendente para o próximo VSync, evitando cancel/re-request redundante.
    cancelarTimer()
    if (rafId !== 0) return
    rafId = requestAnimationFrame(executarQuadro)
  }
}

function executarQuadro(quadroMs: number): void {
  rafId = 0
  if (parado()) return
  // Numa página ocupada, o quadro roda bem depois da hora que o navegador dá a ele.
  const agoraMs = Math.max(quadroMs, performance.now())

  // Copia a lista antes de iterar para permitir pausar/destruir tarefas dentro do próprio callback.
  // TOLERANCIA_VSYNC_MS coalesces tarefas que vencem na mesma janela de VSync, evitando um rAF extra logo após o timer.
  const lista = Array.from(tarefas)
  for (const tarefa of lista) {
    if (!tarefa.ativa) continue
    const naGrade = agoraMs + TOLERANCIA_VSYNC_MS >= tarefa.proximoMs
    const naHora = agoraMs >= tarefa.marcadoMs
    if (!naGrade && !naHora) continue
    if (naGrade) tarefa.proximoMs = proximoNaGrade(agoraMs, tarefa.intervaloMs)
    if (naHora) tarefa.marcadoMs = Number.POSITIVE_INFINITY
    tarefa.aoTique(agoraMs)
  }

  agendarProximo(agoraMs)
}

function aoMudarVisibilidade(): void {
  if (parado()) {
    cancelarAgendamentos()
  } else {
    const agora = performance.now()
    ancoraFaseMs = agora
    for (const tarefa of tarefas) {
      if (tarefa.ativa && tarefa.proximoMs < agora) {
        tarefa.proximoMs = agora
      }
    }
    agendarProximo(agora)
  }
}

function sincronizarOuvinteVisibilidade(): void {
  if (typeof document === 'undefined') return
  if (tarefas.size > 0 && !visibilidadeAssinada) {
    document.addEventListener('visibilitychange', aoMudarVisibilidade)
    visibilidadeAssinada = true
  } else if (tarefas.size === 0 && visibilidadeAssinada) {
    document.removeEventListener('visibilitychange', aoMudarVisibilidade)
    visibilidadeAssinada = false
  }
}

/** Para todas as tarefas de uma vez, sem mexer em quais estão ativas. */
export function suspenderRelogio(): void {
  suspenso = true
  cancelarAgendamentos()
}

/** Volta de onde parou: as tarefas ativas pintam no próximo quadro. */
export function religarRelogio(): void {
  if (!suspenso) return
  suspenso = false
  aoMudarVisibilidade()
}

/**
 * Registra uma tarefa de desenho periódico no relógio compartilhado de pixel art.
 * A tarefa nasce pausada até `retomar()` ser chamado, garantindo zero trabalho antes da visibilidade.
 */
export function registrarTarefaRelogio(opcoes: OpcoesTarefaRelogio): ControleTarefaRelogio {
  const tarefa: TarefaInterna = {
    intervaloMs: normalizarIntervalo(opcoes.intervaloMs),
    proximoMs: 0,
    marcadoMs: Number.POSITIVE_INFINITY,
    ativa: false,
    aoTique: opcoes.aoTique,
  }
  let destruida = false

  tarefas.add(tarefa)
  sincronizarOuvinteVisibilidade()

  return {
    pausar() {
      if (destruida || !tarefa.ativa) return
      tarefa.ativa = false
      agendarProximo()
    },
    retomar(imediato = false) {
      if (destruida) return
      const agora = typeof performance !== 'undefined' ? performance.now() : 0
      if (ancoraFaseMs === null) ancoraFaseMs = agora
      tarefa.ativa = true
      tarefa.proximoMs = imediato ? agora : proximoNaGrade(agora, tarefa.intervaloMs)
      agendarProximo(agora)
    },
    definirIntervalo(ms: number) {
      if (destruida) return
      const novo = normalizarIntervalo(ms)
      if (novo === tarefa.intervaloMs) return
      tarefa.intervaloMs = novo
      if (tarefa.ativa) {
        const agora = typeof performance !== 'undefined' ? performance.now() : 0
        const candidato = proximoNaGrade(agora, novo)
        if (tarefa.proximoMs > candidato) {
          tarefa.proximoMs = candidato
        }
        agendarProximo(agora)
      }
    },
    marcar(quandoMs) {
      const novo = Number.isNaN(quandoMs) ? Number.POSITIVE_INFINITY : quandoMs
      if (destruida || novo === tarefa.marcadoMs) return
      tarefa.marcadoMs = novo
      if (tarefa.ativa) agendarProximo()
    },
    destruir() {
      if (destruida) return
      destruida = true
      tarefa.ativa = false
      tarefas.delete(tarefa)
      sincronizarOuvinteVisibilidade()
      agendarProximo()
    },
  }
}
