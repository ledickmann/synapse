// Relógio compartilhado (timer-paced VSync) para animações discretas em Canvas 2D.
// Mantém no máximo 1 par (setTimeout + requestAnimationFrame) ativo na página inteira,
// eliminando wakeups ociosos a 60 Hz em pixel art de 8-22 fps e zerando rAF quando pausado ou oculto.

/** Opções de registro de uma tarefa no relógio compartilhado de pixel art. */
export type OpcoesTarefaRelogio = {
  /** Intervalo alvo entre quadros em milissegundos (ex.: 66 ms para ~15 fps, 100 ms para 10 fps). */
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
  /** Remove a tarefa definitivamente (seguro sob dupla chamada no React StrictMode). */
  readonly destruir: () => void
}

type TarefaInterna = {
  intervaloMs: number
  proximoMs: number
  ativa: boolean
  readonly aoTique: (agoraMs: number) => void
}

const LIMIAR_TIMER_MS = 20
const MARGEM_ANTECIPACAO_MS = 8
const TOLERANCIA_VSYNC_MS = 12
const MIN_INTERVALO_MS = 16

const tarefas = new Set<TarefaInterna>()
let timerId = 0
let rafId = 0
let visibilidadeAssinada = false

function normalizarIntervalo(ms: number): number {
  if (!Number.isFinite(ms)) return 60
  return Math.max(MIN_INTERVALO_MS, Math.round(ms))
}

function cancelarAgendamentos(): void {
  if (timerId !== 0 && typeof window !== 'undefined') {
    window.clearTimeout(timerId)
    timerId = 0
  }
  if (rafId !== 0 && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
}

function documentoOculto(): boolean {
  return typeof document !== 'undefined' && document.hidden
}

function agendarProximo(agoraBase?: number): void {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') return
  cancelarAgendamentos()
  if (documentoOculto()) return

  let menorProximo = Number.POSITIVE_INFINITY
  for (const tarefa of tarefas) {
    if (!tarefa.ativa) continue
    if (tarefa.proximoMs < menorProximo) menorProximo = tarefa.proximoMs
  }
  if (!Number.isFinite(menorProximo)) return

  const agora = agoraBase ?? performance.now()
  const espera = menorProximo - agora

  if (espera > LIMIAR_TIMER_MS) {
    const atraso = Math.max(1, Math.floor(espera - MARGEM_ANTECIPACAO_MS))
    timerId = window.setTimeout(() => {
      timerId = 0
      if (documentoOculto()) return
      rafId = requestAnimationFrame(executarQuadro)
    }, atraso)
  } else {
    rafId = requestAnimationFrame(executarQuadro)
  }
}

function executarQuadro(agoraMs: number): void {
  rafId = 0
  if (documentoOculto()) return

  // Copia a lista antes de iterar para permitir pausar/destruir tarefas dentro do próprio callback.
  // TOLERANCIA_VSYNC_MS coalesces tarefas que vencem na mesma janela de VSync, evitando um rAF extra logo após o timer.
  const lista = Array.from(tarefas)
  for (const tarefa of lista) {
    if (!tarefa.ativa) continue
    if (agoraMs + TOLERANCIA_VSYNC_MS < tarefa.proximoMs) continue
    tarefa.proximoMs = agoraMs + tarefa.intervaloMs
    tarefa.aoTique(agoraMs)
  }

  agendarProximo(agoraMs)
}

function aoMudarVisibilidade(): void {
  if (documentoOculto()) {
    cancelarAgendamentos()
  } else {
    const agora = performance.now()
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

/**
 * Registra uma tarefa de desenho periódico no relógio compartilhado de pixel art.
 * A tarefa nasce pausada até `retomar()` ser chamado, garantindo zero trabalho antes da visibilidade.
 */
export function registrarTarefaRelogio(opcoes: OpcoesTarefaRelogio): ControleTarefaRelogio {
  const tarefa: TarefaInterna = {
    intervaloMs: normalizarIntervalo(opcoes.intervaloMs),
    proximoMs: 0,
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
      tarefa.ativa = true
      tarefa.proximoMs = imediato ? agora : agora + tarefa.intervaloMs
      agendarProximo(agora)
    },
    definirIntervalo(ms: number) {
      if (destruida) return
      const novo = normalizarIntervalo(ms)
      if (novo === tarefa.intervaloMs) return
      tarefa.intervaloMs = novo
      if (tarefa.ativa) {
        const agora = typeof performance !== 'undefined' ? performance.now() : 0
        if (tarefa.proximoMs > agora + novo) {
          tarefa.proximoMs = agora + novo
        }
        agendarProximo(agora)
      }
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
