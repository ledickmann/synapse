// Contrato tipado das variantes filmadas no laboratório (`verificacao/laboratorio/variantes/<alvo>/`).
// Define a parte mecânica do contrato de quadro (§3 e §3.1) validada por `scripts/laboratorio.ts`.

import type { QuadroDual } from '../componentes/pixel/buffer.ts'
import type { NomeCorPixel, PaletaPixel } from '../componentes/pixel/paleta.ts'

/** Vocabulário temático da direção visual Sinapse. */
export type Metafora = 'neuronio' | 'hardware' | 'cosmos' | 'script'

/** Camada de renderização escolhida para a integração definitiva da animação. */
export type CamadaRender = 'canvas-quadro-dual' | 'svg-compilado' | 'css-steps'

/** Os sete critérios da rubrica de avaliação honesta das variantes no laboratório. */
export type CriterioRubrica = 'leitura' | 'silhueta' | 'significado' | 'coerencia' | 'acabamento' | 'custo' | 'celular'

/** Lista ordenada dos critérios da rubrica usada na renderização e validação do laboratório. */
export const CRITERIOS_RUBRICA: readonly CriterioRubrica[] = [
  'leitura',
  'silhueta',
  'significado',
  'coerencia',
  'acabamento',
  'custo',
  'celular',
]

/** Contrato de quadro fechado antes de codar cada variante e conferido mecanicamente pelo laboratório. */
export type ContratoQuadro = {
  /** Camada alvo de renderização na integração. */
  readonly camada: CamadaRender
  /** Largura em pixels lógicos (`U = 2 px` CSS na página). */
  readonly largura: number
  /** Altura em pixels lógicos (`U = 2 px` CSS na página). */
  readonly altura: number
  /** Pivô fixo em pixels lógicos dentro da caixa. */
  readonly ancora: { readonly x: number; readonly y: number }
  /** Linha mais baixa ocupada em pixels lógicos (constante entre quadros, sem deriva). */
  readonly linhaBase: number
  /** Durações em milissegundos de cada fase da coreografia `curvaAcao`. */
  readonly fasesMs: {
    readonly subida: number
    readonly pico: number
    readonly pausa: number
    readonly queda: number
  }
  /** Modo de repetição da animação (`one-shot` termina em repouso; `ciclico` fecha igual). */
  readonly loop: 'one-shot' | 'ciclico'
  /** Cadência discreta em quadros por segundo (entre 8 e 15). */
  readonly fps: number
  /** Tokens-base de `app/tokens.css`; as rampas são geradas deles por `criarRampaPixel`. */
  readonly coresPermitidas: readonly NomeCorPixel[]
}

/** Especificação completa de uma variante executada e filmada por `scripts/laboratorio.ts`. */
export type VarianteLaboratorio = {
  /** Código do alvo do plano (ex.: `'B-01'`). */
  readonly alvo: string
  /** Identificador da variante (`'0'` = comportamento atual; `'A'`..`'D'` = candidatas). */
  readonly letra: '0' | 'A' | 'B' | 'C' | 'D'
  /** Nome curto da variante. */
  readonly nome: string
  /** Descrição da ideia em uma frase, em português. */
  readonly ideia: string
  /** Metáfora principal dentro do vocabulário Sinapse. */
  readonly metafora: Metafora
  /** Token do fundo real onde a animação aparece na página. */
  readonly fundo: NomeCorPixel
  /** Contrato mecânico de dimensões, âncora, fases, ritmo e paleta. */
  readonly contrato: ContratoQuadro
  /** Renderizador puro em um `QuadroDual` deslocado por `(ox, oy)` no progresso `p` em `[0..1]`. */
  readonly desenhar: (f: QuadroDual, ox: number, oy: number, p: number, paleta: PaletaPixel, semente: number) => void
  /** Autoavaliação honesta nos sete critérios da rubrica. */
  readonly rubrica: Readonly<Record<CriterioRubrica, { readonly nota: 1 | 2 | 3 | 4 | 5; readonly porque: string }>>
}
