'use client'

import { useEffect, useRef, type PointerEvent } from 'react'
import { esquecerRede } from './memoria/visita'
import type { ValorPixel } from './rede/edicao'
import { criarMotorDaRede, type AcaoRede, type AvisosDaRede, type MotorDaRede, type RedeGuardada } from './rede/motor'

const LIMIAR_ARRASTO_PX = 8

type Traco = {
  readonly pointerId: number
  readonly valor: ValorPixel
  readonly feitos: Set<number>
  arrastou: boolean
}

/** Ponto do evento a partir do canto do canvas. */
function noCanvas(canvas: HTMLCanvasElement, { clientX, clientY }: PointerEvent): readonly [x: number, y: number] {
  const { left, top } = canvas.getBoundingClientRect()
  return [clientX - left, clientY - top]
}

const ehPrincipal = (e: PointerEvent) => e.isPrimary && (e.pointerType !== 'mouse' || e.button === 0)

/**
 * O canvas da rede de Serviços e a camada de pintura sobre o quadriculado, que é a única da página em que o dedo não rola
 * (G15). Aqui só entram os toques; conta, memória e desenho são do motor (`componentes/rede/motor.ts`).
 */
export function Rede({
  ativo,
  acao,
  palcoRef,
  gradeRef,
  ...avisos
}: AvisosDaRede & {
  readonly ativo: boolean
  readonly acao: AcaoRede | null
  readonly palcoRef: React.RefObject<HTMLDivElement | null>
  readonly gradeRef: React.RefObject<HTMLDivElement | null>
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sensorRef = useRef<HTMLDivElement>(null)
  const motorRef = useRef<MotorDaRede | null>(null)
  const guardadaRef = useRef<RedeGuardada | null>(null)
  const avisosRef = useRef<AvisosDaRede>(avisos)
  const toqueRef = useRef<{ readonly id: number; readonly x: number; readonly y: number } | null>(null)
  const tracoRef = useRef<Traco | null>(null)

  useEffect(() => {
    avisosRef.current = avisos
  })

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const pecas = { canvas, ctx, palco: palcoRef.current, cartoes: gradeRef.current }
    const motor = criarMotorDaRede(pecas, ativo, guardadaRef.current, () => avisosRef.current)
    motorRef.current = motor
    return () => {
      motorRef.current = null
      guardadaRef.current = motor.desmontar()
    }
  }, [ativo, palcoRef, gradeRef])

  useEffect(
    () => () => {
      guardadaRef.current = null
      esquecerRede()
    },
    [],
  )

  useEffect(() => {
    if (acao) motorRef.current?.executar(acao)
  }, [acao])

  // O dedo pode soltar fora do quadriculado: quem fecha o traço é a janela.
  useEffect(() => {
    const terminar = ({ pointerId, pointerType }: globalThis.PointerEvent) => {
      const traco = tracoRef.current
      if (traco?.pointerId !== pointerId) return
      tracoRef.current = null
      // O dedo que sai da tela não aponta para mais nada.
      if (pointerType !== 'mouse') motorRef.current?.deixarDeOlhar()
      if (traco.arrastou) motorRef.current?.terminarTraco()
    }
    window.addEventListener('pointerup', terminar, { passive: true })
    window.addEventListener('pointercancel', terminar, { passive: true })
    return () => {
      window.removeEventListener('pointerup', terminar)
      window.removeEventListener('pointercancel', terminar)
    }
  }, [])

  const aoPressionarSensor = (e: PointerEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current
    if (!canvas || !ehPrincipal(e)) return
    const comeco = motorRef.current?.comecarTraco(...noCanvas(canvas, e))
    if (comeco) tracoRef.current = { pointerId: e.pointerId, ...comeco, arrastou: false }
  }

  const aoMoverSensor = (e: PointerEvent<HTMLDivElement>) => {
    const [canvas, motor, traco] = [canvasRef.current, motorRef.current, tracoRef.current]
    if (!canvas || !motor) return
    const [x, y] = noCanvas(canvas, e)
    if (traco?.pointerId !== e.pointerId) {
      if (e.pointerType === 'mouse') motor.olhar(x, y)
      return
    }
    if (document.elementFromPoint(e.clientX, e.clientY) !== sensorRef.current) return
    motor.olhar(x, y)
    if (motor.continuarTraco(x, y, traco.valor, traco.feitos)) traco.arrastou = true
  }

  const aoSoltar = (e: PointerEvent<HTMLCanvasElement>) => {
    const inicio = toqueRef.current
    toqueRef.current = null
    if (inicio?.id !== e.pointerId || Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > LIMIAR_ARRASTO_PX) return
    motorRef.current?.clicar(...noCanvas(e.currentTarget, e))
  }

  const aoMover = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'mouse') return
    const temAlvo = motorRef.current?.olhar(...noCanvas(e.currentTarget, e)) ?? false
    e.currentTarget.style.cursor = temAlvo ? 'pointer' : 'default'
  }

  const aoSair = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && !tracoRef.current) motorRef.current?.deixarDeOlhar()
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className="sinapse-rede"
        data-acao="rede"
        aria-hidden="true"
        onPointerDown={(e) => {
          toqueRef.current = ehPrincipal(e) ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null
        }}
        onPointerUp={aoSoltar}
        onPointerCancel={() => {
          toqueRef.current = null
        }}
        onPointerMove={aoMover}
        onPointerLeave={aoSair}
      />
      <div
        ref={sensorRef}
        className="sinapse-sensor-toque"
        data-acao="rede"
        aria-hidden="true"
        onPointerDown={aoPressionarSensor}
        onPointerMove={aoMoverSensor}
        onPointerLeave={aoSair}
      />
    </>
  )
}
