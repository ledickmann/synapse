// Divisor horizontal estático em dithering ordenado Bayer 4x4 via SVG `<pattern>` inline.
// Zero JS, zero data-URI, 100% tokens `--color-sinapse-*` (G26), CLS = 0 e 100% estático (G7/X4).

import { useId } from 'react'

/** Variantes cromáticas de transição entre seções na temperatura da nebulosa de Carina. */
export type VarianteDitherDivider = 'ceu' | 'trilha-pcb' | 'crista-suave'

const CONFIG_VARIANTE: Readonly<
  Record<VarianteDitherDivider, { readonly principal: string; readonly destaque: string }>
> = {
  ceu: {
    principal: 'var(--color-sinapse-linha)',
    destaque: 'var(--color-sinapse-ceu)',
  },
  'trilha-pcb': {
    principal: 'var(--color-sinapse-ceu)',
    destaque: 'var(--color-sinapse-azul)',
  },
  'crista-suave': {
    principal: 'var(--color-sinapse-linha)',
    destaque: 'var(--color-sinapse-acento)',
  },
}

/**
 * Faixa divisória horizontal de `12 px` (3 degraus de 4x4 Bayer) entre seções da página.
 * Compatível com Server Components (0 B JS próprio), dispara potencial de ação uma vez via
 * `data-passagem="true"` em CSS puro e permanece estático sem o atributo ou sob movimento reduzido.
 */
export function DitherDivider({
  variante,
  passagem = false,
}: {
  readonly variante: VarianteDitherDivider
  readonly passagem?: boolean
}) {
  const { principal, destaque } = CONFIG_VARIANTE[variante]
  const idBase = `sinapse-bayer-${variante}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <div
      className={`sinapse-dither-divisor sinapse-dither-${variante}`}
      data-passagem={passagem ? 'true' : undefined}
      aria-hidden="true"
    >
      <svg
        className="sinapse-dither-svg"
        data-arte=""
        data-dither-pattern=""
        width="100%"
        height="12"
        focusable="false"
      >
        <defs>
          {/* Faixa superior: densidade 25% (Bayer 4x4 em blocos de 2x2 px = U). */}
          <pattern id={`${idBase}-25`} width="8" height="4" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="2" height="2" fill={principal} />
            <rect x="4" y="2" width="2" height="2" fill={principal} />
          </pattern>
          {/* Faixa central: densidade 50% (xadrez 2x2 px = U) com destaque sutil. */}
          <pattern id={`${idBase}-50`} width="8" height="4" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="2" height="2" fill={destaque} />
            <rect x="4" y="0" width="2" height="2" fill={principal} />
            <rect x="2" y="2" width="2" height="2" fill={principal} />
            <rect x="6" y="2" width="2" height="2" fill={destaque} />
          </pattern>
        </defs>
        <rect x="0" y="0" width="100%" height="4" fill={`url(#${idBase}-25)`} />
        <rect x="0" y="4" width="100%" height="4" fill={`url(#${idBase}-50)`} />
        <rect x="0" y="8" width="100%" height="4" fill={`url(#${idBase}-25)`} />
      </svg>
      <span className="sinapse-dither-pulso" data-arte="" aria-hidden="true" />
    </div>
  )
}
