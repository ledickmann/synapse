// Renderizador SVG inline para sprites declarativos de `lib/sprites/` (compatível com Server Components, 0 B JS).
// Garante escala inteira estrita (`width = largura * escala`), `shape-rendering="crispEdges"` e 100% tokens G26.

import { camadasDoQuadro } from '@/lib/sprites/compilar'
import type { SpritePixel, TokenCorSprite } from '@/lib/sprites/tipos'

/** Mapa fechado de `TokenCorSprite` para variáveis CSS `--color-sinapse-*` (G26). */
export const TOKEN_CSS_SPRITE: Readonly<Record<TokenCorSprite, string>> = {
  current: 'currentColor',
  fundoBaixo: 'var(--color-sinapse-fundo-baixo)',
  fundo: 'var(--color-sinapse-fundo)',
  fundoAlto: 'var(--color-sinapse-fundo-alto)',
  ceu: 'var(--color-sinapse-ceu)',
  azul: 'var(--color-sinapse-azul)',
  linha: 'var(--color-sinapse-linha)',
  poeira: 'var(--color-sinapse-poeira)',
  acento: 'var(--color-sinapse-acento)',
  brasa: 'var(--color-sinapse-brasa)',
  pessego: 'var(--color-sinapse-pessego)',
  dourado: 'var(--color-sinapse-dourado)',
  rosa: 'var(--color-sinapse-rosa)',
  estrela: 'var(--color-sinapse-estrela)',
  ferrugem: 'var(--color-sinapse-ferrugem)',
  marrom: 'var(--color-sinapse-marrom)',
  texto: 'var(--color-sinapse-texto)',
  textoSuave: 'var(--color-sinapse-texto-suave)',
  whatsapp: 'var(--color-sinapse-whatsapp)',
  whatsappEscuro: 'var(--color-sinapse-whatsapp-escuro)',
}

/** Propriedades do renderizador SVG pixel-perfect `PixelSprite`. */
export type PropsPixelSprite = {
  readonly sprite: SpritePixel
  /** Fator de escala inteiro (`2` = unidade canônica `U = 2 px` CSS). */
  readonly escala?: 1 | 2 | 3 | 4
  readonly quadro?: number
  readonly className?: string
  /** Sobrescrita opcional de tokens por símbolo (fechada a `TokenCorSprite`, G26). */
  readonly cores?: Readonly<Record<string, TokenCorSprite>>
}

/**
 * Renderiza um `SpritePixel` como SVG inline com 1 `<path>` fundido por token de cor (`crispEdges`),
 * `aria-hidden="true"` e `focusable="false"` (X3 / Zero Mixels / G26).
 */
export function PixelSprite({ sprite, escala = 2, quadro = 0, className, cores }: PropsPixelSprite) {
  const camadas = camadasDoQuadro(sprite, quadro)
  const wCss = sprite.largura * escala
  const hCss = sprite.altura * escala

  return (
    <svg
      className={className ? `sinapse-pixel-sprite ${className}` : 'sinapse-pixel-sprite'}
      viewBox={`0 0 ${sprite.largura} ${sprite.altura}`}
      width={wCss}
      height={hCss}
      shapeRendering="crispEdges"
      data-sprite={sprite.id}
      data-arte=""
      aria-hidden="true"
      focusable="false"
    >
      {camadas.map((camada) => {
        const token = cores?.[camada.simbolo] ?? camada.token
        return <path key={camada.simbolo} d={camada.d} fill={TOKEN_CSS_SPRITE[token]} />
      })}
    </svg>
  )
}
