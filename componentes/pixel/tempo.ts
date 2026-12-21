// Curvas de tempo e coreografia `act` em 4 tempos (antecipação, pico white-hot, hit-stop, queda)
// inspiradas em `patch-gg/pixelfx/src/core/{math,act}.js`. Módulo 100% puro, testável no Node.

/** Fases semânticas de uma coreografia curta de PixelFX ou atuação. */
export type FaseAcao = 'subida' | 'pico' | 'pausa' | 'queda'

/** Parâmetros normalizados (em `[0..1]`) das janelas de uma coreografia `act`. */
export type JanelasAcao = {
  /** Fim da subida / antecipação (ex.: `0.18`). */
  readonly subida: number
  /** Fim do flash de pico branco-quente (ex.: `0.28`). */
  readonly pico: number
  /** Fim do breve hit-stop / trava visual (ex.: `0.38`). */
  readonly pausa: number
}

/** Durações em milissegundos de cada uma das quatro fases de uma coreografia `act`. */
export type FasesMs = {
  /** Duração da antecipação em milissegundos. */
  readonly subida: number
  /** Duração do pico ou clarão em milissegundos. */
  readonly pico: number
  /** Duração do hit-stop em milissegundos. */
  readonly pausa: number
  /** Duração do decaimento em milissegundos. */
  readonly queda: number
}

function duracaoSeguraMs(valor: number): number {
  return Number.isFinite(valor) && valor > 0 ? valor : 0
}

/**
 * Converte durações em milissegundos das 4 fases (`subida`, `pico`, `pausa`, `queda`)
 * nas janelas cumulativas normalizadas `[0..1]` esperadas por `curvaAcao`.
 * Trata `NaN`, infinitos e valores negativos como `0`, retornando janelas zeradas quando a soma é `0`.
 */
export function janelasDeDuracoes(fasesMs: FasesMs): JanelasAcao {
  const subida = duracaoSeguraMs(fasesMs.subida)
  const pico = duracaoSeguraMs(fasesMs.pico)
  const pausa = duracaoSeguraMs(fasesMs.pausa)
  const queda = duracaoSeguraMs(fasesMs.queda)
  const total = subida + pico + pausa + queda
  if (total <= 0) {
    return { subida: 0, pico: 0, pausa: 0 }
  }
  return {
    subida: limitar01(subida / total),
    pico: limitar01((subida + pico) / total),
    pausa: limitar01((subida + pico + pausa) / total),
  }
}

/** Estado avaliado da coreografia em um instante normalizado `p` em `[0..1]`. */
export type EstadoAcao = {
  readonly fase: FaseAcao
  /** Progresso normalizado `[0..1]` dentro da fase atual. */
  readonly progressoFase: number
  /** Envelope geral de visibilidade/intensidade `[0..1]` (sobe rápido, sustenta no pico/pausa e decai limpo). */
  readonly forca: number
  /** Verdadeiro durante o flash branco-quente de impacto (1-2 quadros). */
  readonly emPico: boolean
  /** Verdadeiro durante o hit-stop que congela forma/semente antes da dispersão. */
  readonly emHitStop: boolean
}

/** Limita `valor` ao intervalo `[0..1]`, tratando `NaN`/`-Infinity` como `0` e `+Infinity` como `1`. */
export function limitar01(valor: number): number {
  if (valor === Number.POSITIVE_INFINITY) return 1
  if (!Number.isFinite(valor) || valor <= 0) return 0
  return valor >= 1 ? 1 : valor
}

/** Mapeia `t` do intervalo `[inicio..fim]` para `[0..1]`. */
export function seg(t: number, inicio: number, fim: number): number {
  if (!Number.isFinite(t) || !Number.isFinite(inicio) || !Number.isFinite(fim) || fim <= inicio) {
    return t >= fim ? 1 : 0
  }
  return limitar01((t - inicio) / (fim - inicio))
}

/** Aceleração quadrática (boa para tensão/carregamento e gravidade). */
export function easeInQuad(t: number): number {
  const x = limitar01(t)
  return x * x
}

/** Desaceleração quadrática. */
export function easeOutQuad(t: number): number {
  const x = limitar01(t)
  return 1 - (1 - x) * (1 - x)
}

/** Aceleração e desaceleração quadráticas simétricas (cortinas e varreduras). */
export function easeInOutQuad(t: number): number {
  const x = limitar01(t)
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
}

/** Desaceleração cúbica firme (entrada rápida e assento limpo). */
export function easeOutCubic(t: number): number {
  const x = limitar01(t)
  return 1 - Math.pow(1 - x, 3)
}

/** Desaceleração quártica (pico imediato com cauda longa sem aspecto flutuante). */
export function easeOutQuart(t: number): number {
  const x = limitar01(t)
  return 1 - Math.pow(1 - x, 4)
}

/** Entrada com leve overshoot e travamento elástico curto (ex.: mira de foco). */
export function easeOutBack(t: number, forca = 1.45): number {
  const x = limitar01(t)
  const c1 = Number.isFinite(forca) ? forca : 1.45
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

/**
 * Avalia uma coreografia `act` em 4 tempos (subida, pico white-hot, hit-stop e queda ditherizada)
 * garantindo transição contínua sem cortes secos no último quadro (`p = 1` gera `forca = 0`).
 */
export function curvaAcao(p: number, janelas: JanelasAcao): EstadoAcao {
  const t = limitar01(p)
  const subida = limitar01(janelas.subida)
  const pico = Math.max(subida, limitar01(janelas.pico))
  const pausa = Math.max(pico, limitar01(janelas.pausa))

  if (t < subida && subida > 0) {
    const local = t / subida
    return {
      fase: 'subida',
      progressoFase: local,
      forca: easeOutQuad(local),
      emPico: false,
      emHitStop: false,
    }
  }

  if (t < pico && pico > subida) {
    const local = (t - subida) / (pico - subida)
    return {
      fase: 'pico',
      progressoFase: local,
      forca: 1,
      emPico: true,
      emHitStop: false,
    }
  }

  if (t < pausa && pausa > pico) {
    const local = (t - pico) / (pausa - pico)
    return {
      fase: 'pausa',
      progressoFase: local,
      forca: 1,
      emPico: false,
      emHitStop: true,
    }
  }

  const local = pausa < 1 ? (t - pausa) / (1 - pausa) : 1
  return {
    fase: 'queda',
    progressoFase: limitar01(local),
    forca: 1 - easeInQuad(local),
    emPico: false,
    emHitStop: false,
  }
}
