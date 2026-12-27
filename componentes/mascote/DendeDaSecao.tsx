'use client'

import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { BotaoDende } from './BotaoDende'
import { ObraDende, type ControleDaObra } from './ObraDende'
import type { ObraDaSecao } from './obras/secao'
import type { IdDende } from './rede'

/** Liga uma obra às peças dela: `raiz` é onde o canvas e o botão são posicionados. Tem de ser uma função estável. */
export type MontarObra = (raiz: HTMLElement, botao: HTMLElement, movimento: boolean) => ObraDaSecao | null

/**
 * O Dendê de uma seção: o canvas da obra e o botão sobre ele, dentro de uma caixa do tamanho da seção que não recebe
 * clique. `mudou` é o que troca as peças da página sem mudar o tamanho dela, como um filtro.
 */
export function DendeDaSecao({
  id,
  rotulo,
  movimento,
  montar,
  className,
  classeDoBotao,
  mudou,
  alegre = false,
  aoTocar,
  children,
}: {
  readonly id: IdDende
  readonly rotulo: string
  readonly movimento: boolean
  readonly montar: MontarObra
  readonly className: string
  readonly classeDoBotao: string
  readonly mudou?: string | number
  readonly alegre?: boolean
  readonly aoTocar?: () => void
  readonly children?: ReactNode
}) {
  const raiz = useRef<HTMLSpanElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const controle = useRef<ControleDaObra>(null)
  const obra = useRef<ObraDaSecao | null>(null)
  const sinais = useRef({ sobre: false, alegre: false })

  const montarNaPagina = useCallback(() => {
    if (!raiz.current || !botao.current) return null
    obra.current = montar(raiz.current, botao.current, movimento)
    obra.current?.alegrar(sinais.current.sobre || sinais.current.alegre)
    return obra.current
  }, [montar, movimento])

  const sinalizar = useCallback((novos: Partial<typeof sinais.current>) => {
    sinais.current = { ...sinais.current, ...novos }
    obra.current?.alegrar(sinais.current.sobre || sinais.current.alegre)
    controle.current?.acordar()
  }, [])

  useEffect(() => sinalizar({ alegre }), [alegre, sinalizar])
  useEffect(() => controle.current?.medir(), [mudou])
  const aoMudarAtivo = useCallback((sobre: boolean) => sinalizar({ sobre }), [sinalizar])

  return (
    <span ref={raiz} className={`sinapse-oficio ${className}`}>
      <ObraDende ref={controle} montar={montarNaPagina} movimento={movimento} />
      <BotaoDende
        ref={botao}
        id={id}
        className={classeDoBotao}
        rotulo={rotulo}
        aoMudarAtivo={aoMudarAtivo}
        aoTocar={aoTocar}
      />
      {children}
    </span>
  )
}
