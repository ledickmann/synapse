// Os sete neurônios do fundo acendendo um depois do outro. Contas do tempo.
import { LUGARES } from './camadas'

/**
 * De um clarão ao outro. A WCAG 2.3.1 aceita até três por segundo (334 ms); como o relógio anda de 66 em 66 ms, um valor
 * fora dessa grade daria, às vezes, um intervalo menor.
 */
export const ENTRE_CLAROES_MS = 396
/** Brilho de cada passo de 66 ms: sobe de uma vez e esfria devagar. */
const BRILHOS = [0.7, 1, 1, 0.85, 0.85, 0.7, 0.55, 0.55, 0.4, 0.4, 0.25, 0.25, 0.1] as const
const PASSO_MS = 66
export const CADEIA_MS = (LUGARES.length - 1) * ENTRE_CLAROES_MS + BRILHOS.length * PASSO_MS

/** Brilho, de 0 a 1, do neurônio que é o `vez`-ésimo da cadeia, contado de zero. */
export function brilhoNaCadeia(ms: number, vez: number): number {
  const passo = Math.floor((ms - vez * ENTRE_CLAROES_MS) / PASSO_MS)
  return BRILHOS[passo] ?? 0
}

/**
 * Quando a cadeia começou, com `acesos` já acesos, para um quadro que atrasou não encurtar a espera do próximo clarão
 * nem acender dois de uma vez.
 */
export function acertarCadeia(desdeMs: number, acesos: number, agoraMs: number): number {
  const proximoMs = acesos * ENTRE_CLAROES_MS
  return acesos < LUGARES.length && agoraMs - desdeMs >= proximoMs ? agoraMs - proximoMs : desdeMs
}

/** Quantos já acenderam. */
export const acesosEm = (ms: number) => Math.min(LUGARES.length, Math.max(0, Math.floor(ms / ENTRE_CLAROES_MS) + 1))
