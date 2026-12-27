import { useEffect, useRef, useState } from 'react'
import { SPRITE_CADEADO, SPRITE_PAUSA_RETOMAR } from '@/lib/sprites/catalogo'
import { HERO_PAUSA_APARELHO, HERO_PAUSAR } from '@/lib/texto'
import { useAtivo } from './ativo'
import { PixelSprite } from './pixel/PixelSprite'
import { PixelSpriteAnimado } from './pixel/PixelSpriteAnimado'

const EXPLICACAO_MS = 4000
const ID_BALAO = 'sinapse-tecla-balao'

/** Quem parou o movimento. A pausa da pessoa se desfaz na tecla; a do aparelho, só na configuração dele. */
export type OrigemPausa = 'pessoa' | 'aparelho' | null

/**
 * Tecla que fecha o nome e pausa a página inteira (WCAG 2.2.2 / X4). Com "menos movimento" no aparelho, ela não
 * alterna nada: explica por que está parada, só em atributos, para o texto da página não mudar (X3).
 */
export function TeclaPausa({ pausa, aoAlternar }: { readonly pausa: OrigemPausa; readonly aoAlternar: () => void }) {
  const { ativo, props } = useAtivo()
  const [momento, setMomento] = useState<'volta' | 'explicacao' | null>(null)
  const [apertada, setApertada] = useState(false)
  const relogioRef = useRef(0)
  const doAparelho = pausa === 'aparelho'

  useEffect(() => () => window.clearTimeout(relogioRef.current), [])

  const soltar = () => setApertada(false)

  const aoClicar = () => {
    window.clearTimeout(relogioRef.current)
    if (doAparelho) {
      setMomento('explicacao')
      relogioRef.current = window.setTimeout(() => setMomento(null), EXPLICACAO_MS)
      return
    }
    setMomento(pausa === 'pessoa' ? 'volta' : null)
    aoAlternar()
  }

  return (
    <span className="sinapse-tecla-lugar" data-retomando={momento === 'volta' && pausa === null ? 'true' : undefined}>
      <span className="sinapse-tecla-prumo">
        <button
          type="button"
          className="sinapse-tecla"
          data-testid="pausar-animacoes"
          aria-label={HERO_PAUSAR}
          aria-describedby={doAparelho ? ID_BALAO : undefined}
          aria-pressed={pausa !== null}
          aria-disabled={doAparelho || undefined}
          data-efeito=""
          data-ativo={ativo ? 'true' : 'false'}
          data-apertada={apertada ? 'true' : undefined}
          onClick={aoClicar}
          {...props}
          // No toque, o Chromium atrasa o `:active`: num toque rápido, ele só chega quando o dedo solta.
          onPointerDown={(e) => setApertada(e.button === 0)}
          onPointerUp={soltar}
          onPointerCancel={soltar}
          onPointerLeave={() => {
            props.onPointerLeave()
            soltar()
          }}
        >
          <span className="sinapse-tecla-placa" aria-hidden="true" />
          <span className="sinapse-tecla-luz" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="sinapse-tecla-janela" aria-hidden="true">
            <span className="sinapse-tecla-capa">
              <PixelSpriteAnimado
                sprite={SPRITE_PAUSA_RETOMAR}
                className="sinapse-tecla-icone"
                classeTira="sinapse-pausa-metamorfose-tira"
                aoTerminarAnimacao={() => setMomento(null)}
              />
              <PixelSprite sprite={SPRITE_CADEADO} className="sinapse-tecla-cadeado" />
            </span>
          </span>
          {doAparelho && (
            <span
              id={ID_BALAO}
              className="sinapse-tecla-balao"
              aria-label={HERO_PAUSA_APARELHO}
              data-visivel={ativo || momento === 'explicacao' ? 'true' : 'false'}
              aria-hidden="true"
            />
          )}
        </button>
      </span>
      <span className="sinapse-tecla-faisca" aria-hidden="true">
        <i />
        <b />
        <b />
      </span>
    </span>
  )
}
