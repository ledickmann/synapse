const PRAZO_MS = 600
const ESPERA_SEM_OCIOSO_MS = 450

/** Roda `tarefa` quando o navegador estiver livre e devolve o cancelamento. O Safari não tem `requestIdleCallback`. */
export function quandoOcioso(tarefa: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(tarefa, { timeout: PRAZO_MS })
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(tarefa, ESPERA_SEM_OCIOSO_MS)
  return () => window.clearTimeout(id)
}
