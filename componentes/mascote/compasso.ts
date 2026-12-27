// Em que pose uma ação está num instante.

/** Pose atual, quanto dela já passou (de 0 a 1) e há quantos ms ela começou. */
export type Fase = { readonly pose: number; readonly avanco: number; readonly ms: number }

/** Acha a pose de `tMs` numa ação que se repete e em que cada pose dura o que está em `duracoes`. */
export function faseEm(tMs: number, duracoes: readonly number[]): Fase {
  const volta = duracoes.reduce((soma, dura) => soma + dura, 0)
  if (!Number.isFinite(tMs) || volta <= 0) return { pose: 0, avanco: 0, ms: 0 }
  let ms = ((tMs % volta) + volta) % volta
  let pose = 0
  for (const dura of duracoes) {
    if (ms < dura) return { pose, avanco: ms / dura, ms }
    ms -= dura
    pose += 1
  }
  return { pose: 0, avanco: 0, ms: 0 }
}

/** Valor da pose, ou o último, se faltar. */
export function naPose<T>(valores: readonly [T, ...T[]], pose: number): T {
  return valores[pose] ?? valores[valores.length - 1] ?? valores[0]
}

/** De `a` até `b`, conforme `k` vai de 0 a 1. */
export const entre = (a: number, b: number, k: number) => a + (b - a) * k

/** Soma das primeiras poses: quando começa a de número `pose`. */
export const comecoDa = (duracoes: readonly number[], pose: number) =>
  duracoes.slice(0, pose).reduce((soma, dura) => soma + dura, 0)
