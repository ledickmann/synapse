// Renderizador SVG em tira horizontal para sprites multi-quadros animados por CSS `steps(1, end)`.
// Compatível com Server Components (0 B JS), escala inteira exata (`U = 2 px` — Zero Mixels),
// `aria-hidden="true"` (X3) e 100% tokens de `app/tokens.css` (G26).

import type { AnimationEventHandler } from 'react'
import { compilarSprite } from '@/lib/sprites/compilar'
import type { SpritePixel, TokenCorSprite } from '@/lib/sprites/tipos'
import { TOKEN_CSS_SPRITE } from './PixelSprite'

/** Propriedades da tira SVG animada por CSS `steps(1, end)`. */
export type PropsPixelSpriteAnimado = {
  readonly sprite: SpritePixel
  /** Fator de escala inteiro (`2` = unidade canônica `U = 2 px` CSS). */
  readonly escala?: 1 | 2 | 3 | 4
  /** Classe aplicada à janela externa (`overflow: hidden`) do tamanho exato de 1 quadro. */
  readonly className?: string
  /** Classe aplicada ao `<svg>` interno (alvo do `@keyframes` em `translateX` de pixels inteiros). */
  readonly classeTira?: string
  /** Sobrescrita opcional de tokens por símbolo (fechada a `TokenCorSprite`, G26). */
  readonly cores?: Readonly<Record<string, TokenCorSprite>>
  /** Callback opcional para encerrar estados transitórios em animações `one-shot`. */
  readonly aoTerminarAnimacao?: AnimationEventHandler<SVGSVGElement>
}

/**
 * Monta todos os quadros de `sprite` lado a lado num único `<svg>` `crispEdges` dentro de uma janela
 * `overflow: hidden` de 1 quadro, mantendo razão 1:1 inteira no teste Zero Mixels e permitindo ritmo
 * assimétrico via `@keyframes` com `steps(1, end)` em CSS puro.
 */
export function PixelSpriteAnimado({
  sprite,
  escala = 2,
  className,
  classeTira,
  cores,
  aoTerminarAnimacao,
}: PropsPixelSpriteAnimado) {
  const quadrosCompilados = compilarSprite(sprite)
  const totalQuadros = Math.max(1, quadrosCompilados.length)
  const wQuadro = sprite.largura * escala
  const hQuadro = sprite.altura * escala
  const wTira = wQuadro * totalQuadros

  return (
    <span
      className={className ? `sinapse-sprite-janela ${className}` : 'sinapse-sprite-janela'}
      style={{ width: wQuadro, height: hQuadro }}
      data-arte=""
      aria-hidden="true"
    >
      <svg
        className={
          classeTira
            ? `sinapse-pixel-sprite sinapse-sprite-tira ${classeTira}`
            : 'sinapse-pixel-sprite sinapse-sprite-tira'
        }
        viewBox={`0 0 ${sprite.largura * totalQuadros} ${sprite.altura}`}
        width={wTira}
        height={hQuadro}
        style={{ width: wTira, minWidth: wTira, height: hQuadro }}
        shapeRendering="crispEdges"
        data-sprite={sprite.id}
        data-quadros={totalQuadros}
        aria-hidden="true"
        focusable="false"
        onAnimationEnd={aoTerminarAnimacao}
      >
        {quadrosCompilados.map((camadas, idx) => (
          <g key={idx} transform={idx === 0 ? undefined : `translate(${idx * sprite.largura} 0)`}>
            {camadas.map((camada) => {
              const token = cores?.[camada.simbolo] ?? camada.token
              return <path key={camada.simbolo} d={camada.d} fill={TOKEN_CSS_SPRITE[token]} />
            })}
          </g>
        ))}
      </svg>
    </span>
  )
}
