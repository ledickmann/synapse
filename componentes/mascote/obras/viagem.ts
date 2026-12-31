// Uma ida de um lugar a outro da obra, em células.
import { entre } from '../compasso'

export type Viagem = { readonly de: number; readonly desdeMs: number; readonly duraMs: number }

const suave = (k: number) => k * k * (3 - 2 * k)

/** Onde ele está, indo para `ate`: sai e chega devagar. */
export function naViagem({ de, desdeMs, duraMs }: Viagem, ate: number, agoraMs: number): number {
  return Math.round(entre(de, ate, suave(Math.min(1, Math.max(0, (agoraMs - desdeMs) / Math.max(1, duraMs))))))
}
