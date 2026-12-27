'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { montarPalco, type Toque } from './mundo/palco'

/**
 * O planeta dos Dendês atrás da página ligada. Ele nasce do último ponto tocado, uma vez por `sequencia`, e `aoAbrir`
 * avisa quando acabou de aparecer. Sem `movimento`, aparece pronto e não anda com a rolagem (X4).
 */
export function Mundo({
  movimento,
  sequencia,
  toqueRef,
  aoAbrir,
}: {
  readonly movimento: boolean
  readonly sequencia: number
  readonly toqueRef: RefObject<Toque>
  readonly aoAbrir: (sequencia: number) => void
}) {
  const janelaRef = useRef<HTMLDivElement>(null)
  const telaRef = useRef<HTMLCanvasElement>(null)
  const fioRef = useRef<HTMLDivElement>(null)
  const voadorRef = useRef<HTMLCanvasElement>(null)
  const palcoRef = useRef<ReturnType<typeof montarPalco> | null>(null)
  const vistaRef = useRef(-1)
  const aoAbrirRef = useRef(aoAbrir)

  useEffect(() => {
    aoAbrirRef.current = aoAbrir
  }, [aoAbrir])

  useEffect(() => {
    const [janela, tela, fio, voador] = [janelaRef.current, telaRef.current, fioRef.current, voadorRef.current]
    if (!janela || !tela || !fio || !voador) return
    const palco = montarPalco({ janela, tela, fio, voador }, movimento)
    palcoRef.current = palco
    return () => {
      palcoRef.current = null
      palco.parar()
    }
  }, [movimento])

  // Parada, a entrada conta como vista: ela não toca sozinha se o aparelho deixar de pedir menos movimento.
  useEffect(() => {
    if (vistaRef.current === sequencia) return
    const abrir = () => {
      vistaRef.current = sequencia
      aoAbrirRef.current(sequencia)
    }
    if (movimento) palcoRef.current?.entrar(toqueRef.current, abrir)
    else abrir()
  }, [movimento, sequencia, toqueRef])

  return (
    <>
      <div ref={janelaRef} className="sinapse-mundo" aria-hidden="true">
        <canvas ref={telaRef} className="sinapse-fundo" />
      </div>
      <div ref={fioRef} className="sinapse-cabos" aria-hidden="true" />
      <canvas ref={voadorRef} className="sinapse-voador" aria-hidden="true" />
    </>
  )
}
