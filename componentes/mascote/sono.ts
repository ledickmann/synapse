// O sono dos Dendês: um minuto sem ninguém mexer na página, e todos dormem. Depois disso, nada mais pede quadro.
import { religarRelogio, suspenderRelogio } from '../pixel/relogio'

const SEM_ACAO_MS = 60_000
/** Tempo de fechar os olhos e soltar o primeiro "z" antes de o relógio parar. */
const ADORMECENDO_MS = 2600
const SINAIS = [
  'pointerdown',
  'pointermove',
  'pointerup',
  'touchstart',
  'keydown',
  'keyup',
  'click',
  'wheel',
  'scroll',
  'focusin',
  'resize',
] as const
/** Antes de todos: quem reage ao mesmo sinal já os encontra acordados. */
const NA_FRENTE = { passive: true, capture: true } as const

let dormiuMs: number | null = null

/** Há quanto tempo eles dormem, ou `null` se estão acordados. */
export const dormindoHa = (agoraMs: number): number | null => (dormiuMs === null ? null : agoraMs - dormiuMs)

/** Vigia a página enquanto a arte anda. Enquanto dormem, `raiz` fica com `data-sono`. */
export function vigiarSono(raiz: HTMLElement): () => void {
  let ultimaMs = performance.now()
  let espera = 0

  const conferir = () => {
    const agoraMs = performance.now()
    const falta = SEM_ACAO_MS - (agoraMs - ultimaMs)
    if (falta > 0) {
      espera = window.setTimeout(conferir, falta)
      return
    }
    dormiuMs = agoraMs
    raiz.dataset.sono = 'true'
    espera = window.setTimeout(suspenderRelogio, ADORMECENDO_MS)
  }

  const acordar = () => {
    ultimaMs = performance.now()
    if (dormiuMs === null) return
    dormiuMs = null
    delete raiz.dataset.sono
    window.clearTimeout(espera)
    religarRelogio()
    espera = window.setTimeout(conferir, SEM_ACAO_MS)
  }

  for (const sinal of SINAIS) window.addEventListener(sinal, acordar, NA_FRENTE)
  document.addEventListener('visibilitychange', acordar)
  espera = window.setTimeout(conferir, SEM_ACAO_MS)
  return () => {
    for (const sinal of SINAIS) window.removeEventListener(sinal, acordar, NA_FRENTE)
    document.removeEventListener('visibilitychange', acordar)
    acordar()
    window.clearTimeout(espera)
  }
}
