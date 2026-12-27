// Rastreador singleton leve do ponteiro e do foco do teclado, com contagem de assinantes e cache de caixas para eye-tracking.
// Evita chamar `getBoundingClientRect()` dentro de `rAF` (layout thrashing) invalidando o cache apenas
// em `scroll` ou `resize` passivos (G15, StrictMode-safe).

/** Fotografia imutável da posição mais recente do ponteiro e do instante da última interação. */
export type EstadoPonteiro = {
  readonly x: number
  readonly y: number
  readonly ultimaAtividadeMs: number
}

/** Direção discreta do olhar do mascote para o ponteiro. */
export type DirecaoOlhar = {
  readonly lookX: -1 | 0 | 1
  readonly lookY: -1 | 0 | 1
}

type CentroCache = {
  cx: number
  cy: number
  versao: number
}

const ZONA_MORTA_PX = 28

let assinantes = 0
let temPosicao = false
let posX = -1
let posY = -1
let ultimaAtividadeMs = 0
let versaoLayout = 1
const cacheCentros = new WeakMap<HTMLElement, CentroCache>()

function aoPonteiro(e: PointerEvent): void {
  posX = e.clientX
  posY = e.clientY
  ultimaAtividadeMs = performance.now()
  temPosicao = true
}

/** Quem anda com o Tab também é seguido: o olhar vai para o elemento em foco. */
function aoFocar({ target }: FocusEvent): void {
  if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return
  const { left, top, width, height } = target.getBoundingClientRect()
  posX = left + width / 2
  posY = top + height / 2
  ultimaAtividadeMs = performance.now()
  temPosicao = true
}

function aoMudarLayout(): void {
  versaoLayout += 1
}

/**
 * Inscreve um consumidor no rastreador global de ponteiro.
 * Devolve a função de cancelamento idempotente (segura contra dupla chamada no StrictMode).
 */
export function assinarPonteiro(): () => void {
  if (typeof window === 'undefined') return () => undefined

  assinantes += 1
  if (assinantes === 1) {
    if (ultimaAtividadeMs === 0) ultimaAtividadeMs = performance.now()
    window.addEventListener('pointermove', aoPonteiro, { passive: true })
    window.addEventListener('pointerdown', aoPonteiro, { passive: true })
    window.addEventListener('focusin', aoFocar)
    window.addEventListener('scroll', aoMudarLayout, { passive: true })
    window.addEventListener('resize', aoMudarLayout, { passive: true })
  }

  let ativo = true
  return () => {
    if (!ativo) return
    ativo = false
    assinantes = Math.max(0, assinantes - 1)
    if (assinantes === 0) {
      window.removeEventListener('pointermove', aoPonteiro)
      window.removeEventListener('pointerdown', aoPonteiro)
      window.removeEventListener('focusin', aoFocar)
      window.removeEventListener('scroll', aoMudarLayout)
      window.removeEventListener('resize', aoMudarLayout)
    }
  }
}

/** `el` mudou de lugar sozinho: o centro dele é medido de novo na próxima vez. */
export const esquecerCentro = (el: HTMLElement) => cacheCentros.delete(el)

/** Retorna a última posição conhecida do ponteiro e o timestamp da atividade mais recente. */
export function lerPonteiro(): EstadoPonteiro {
  return {
    x: posX,
    y: posY,
    ultimaAtividadeMs,
  }
}

/**
 * Calcula a direção discreta (`-1 | 0 | 1`) do olhar de `el` em direção ao ponteiro atual,
 * reutilizando o centro cacheado entre quadros enquanto não houver scroll/resize.
 */
export function calcularOlhar(el: HTMLElement | null): DirecaoOlhar {
  if (!el || !temPosicao) return { lookX: 0, lookY: 0 }

  let centro = cacheCentros.get(el)
  if (centro === undefined || centro.versao !== versaoLayout) {
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return { lookX: 0, lookY: 0 }
    centro = {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      versao: versaoLayout,
    }
    cacheCentros.set(el, centro)
  }

  const dx = posX - centro.cx
  const dy = posY - centro.cy
  const lookX: -1 | 0 | 1 = dx < -ZONA_MORTA_PX ? -1 : dx > ZONA_MORTA_PX ? 1 : 0
  const lookY: -1 | 0 | 1 = dy < -ZONA_MORTA_PX ? -1 : dy > ZONA_MORTA_PX ? 1 : 0
  return { lookX, lookY }
}
