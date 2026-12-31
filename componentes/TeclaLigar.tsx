import { useEffect, useRef, useState } from 'react'
import { SPRITE_PAUSA_RETOMAR } from '@/lib/sprites/catalogo'
import { HERO_LIGAR, HERO_LIGAR_CONVITE, HERO_MENOS_MOVIMENTO } from '@/lib/texto'
import { useAtivo } from './ativo'
import { PixelSpriteAnimado } from './pixel/PixelSpriteAnimado'

const EXPLICACAO_MS = 4000
const ID_BALAO = 'sinapse-tecla-balao'

/**
 * Tecla que fecha o nome e liga a arte da página inteira; o segundo toque desliga (WCAG 2.2.2). Com "menos movimento"
 * no aparelho, a arte ligada fica parada e o balão explica por quê, só em atributos, para o texto não mudar (X3).
 */
export function TeclaLigar({
  ligado,
  menosMovimento,
  aoAlternar,
  aoAproximar,
}: {
  readonly ligado: boolean
  readonly menosMovimento: boolean
  readonly aoAlternar: () => void
  readonly aoAproximar: () => void
}) {
  const { ativo, props } = useAtivo()
  const [momento, setMomento] = useState<'volta' | 'explicacao' | null>(null)
  const [apertada, setApertada] = useState(false)
  const relogioRef = useRef(0)
  const explica = ligado && menosMovimento

  useEffect(() => () => window.clearTimeout(relogioRef.current), [])

  const soltar = () => setApertada(false)

  const aoClicar = () => {
    window.clearTimeout(relogioRef.current)
    if (ligado) setMomento(null)
    else if (menosMovimento) {
      setMomento('explicacao')
      relogioRef.current = window.setTimeout(() => setMomento(null), EXPLICACAO_MS)
    } else setMomento('volta')
    aoAlternar()
  }

  return (
    <span className="sinapse-tecla-lugar" data-retomando={momento === 'volta' && ligado ? 'true' : undefined}>
      <span className="sinapse-tecla-prumo">
        <button
          type="button"
          className="sinapse-tecla"
          data-testid="ligar-animacoes"
          data-acao="ligar"
          aria-label={HERO_LIGAR}
          aria-describedby={explica ? ID_BALAO : undefined}
          aria-pressed={ligado}
          data-efeito=""
          data-ativo={ativo ? 'true' : 'false'}
          data-apertada={apertada ? 'true' : undefined}
          onClick={aoClicar}
          onPointerEnter={(e) => {
            props.onPointerEnter(e)
            if (!ligado) aoAproximar()
          }}
          onFocus={(e) => {
            props.onFocus(e)
            if (!ligado) aoAproximar()
          }}
          onBlur={props.onBlur}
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
            </span>
          </span>
          {!ligado && <span className="sinapse-tecla-convite" data-convite={HERO_LIGAR_CONVITE} aria-hidden="true" />}
          {explica && (
            <span
              id={ID_BALAO}
              className="sinapse-tecla-balao"
              aria-label={HERO_MENOS_MOVIMENTO}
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
