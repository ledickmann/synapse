'use client'

import { useEffect, useRef } from 'react'
import { paraCss } from '../mundo/cores'
import { lerPaletaPixel, misturarRgb, type PaletaPixel } from '../pixel/paleta'
import { celulasDoByte, FONTE_GRANDE, FONTE_PEQUENA, type Fonte } from './digitos'
import type { Foco } from './foco'
import { CHIPS } from './mapa'

/** Lado de cada célula, em pixels CSS. */
const LADO = 2
const LARGURA_DE_TABLET = 768

type Medida = { readonly w: number; readonly h: number; readonly centros: readonly number[]; readonly fonte: Fonte }

/** Centro de cada chip, em células a partir do canto do visor: o par dele fica bem em cima. */
function medir(canvas: HTMLCanvasElement): Medida | null {
  const visor = canvas.parentElement
  const chips = visor?.parentElement?.querySelectorAll<HTMLElement>('.sinapse-ram-chip')
  if (!visor || !chips || visor.clientWidth < LADO) return null
  const { left } = visor.getBoundingClientRect()
  return {
    w: Math.floor(visor.clientWidth / LADO),
    h: Math.floor(visor.clientHeight / LADO),
    centros: Array.from(chips, (chip) => {
      const caixa = chip.getBoundingClientRect()
      return (caixa.left + caixa.width / 2 - left - visor.clientLeft) / LADO
    }),
    fonte: window.innerWidth < LARGURA_DE_TABLET ? FONTE_PEQUENA : FONTE_GRANDE,
  }
}

function desenhar(
  ctx: CanvasRenderingContext2D,
  paleta: PaletaPixel,
  { w, h, centros, fonte }: Medida,
  bytes: readonly number[],
  janela: number,
  foco: Foco,
  pousados: number | null,
): void {
  const { largura, altura } = fonte
  const vao = altura
  const margem = largura > 3 ? 3 : 2
  const cor = foco.modo === 'escrita' ? paleta.rosa : paleta.azul
  const alto = Math.floor((h - altura * 2 - vao) / 2)
  ctx.clearRect(0, 0, w, h)
  // Como numa RAM: a escrita abre a linha inteira e só depois escolhe a coluna.
  const abrindo = pousados === 0
  if (abrindo) {
    const batida = Math.floor((foco.endereco - janela) / CHIPS)
    ctx.fillStyle = paraCss(misturarRgb(paleta.fundo, cor, 0.28))
    ctx.fillRect(0, alto + batida * (altura + vao) - margem, w, altura + margem * 2)
  }
  bytes.forEach((byte, i) => {
    const batida = Math.floor(i / CHIPS)
    const x = Math.round((centros[i % CHIPS] ?? 0) - (largura * 2 + 1) / 2)
    const y = alto + batida * (altura + vao)
    const endereco = janela + i
    const emFoco = !abrindo && endereco >= foco.endereco && endereco < foco.endereco + foco.bytes
    if (emFoco) {
      ctx.fillStyle = paraCss(misturarRgb(paleta.fundo, cor, 0.55))
      ctx.fillRect(x - margem, y - margem, largura * 2 + 1 + margem * 2, altura + margem * 2)
    }
    ctx.fillStyle = paraCss(
      emFoco ? paleta.estrela : batida === 0 ? paleta.azul : misturarRgb(paleta.ceu, paleta.azul, 0.25),
    )
    for (const [a, b] of celulasDoByte(fonte, byte)) ctx.fillRect(x + a, y + b, 1, 1)
  })
}

/** Visor do pente: os 16 bytes da janela, cada par em cima do chip que o guarda. Só redesenha quando algo muda. */
export function VisorRam({
  bytes,
  janela,
  foco,
  pousados,
}: {
  readonly bytes: readonly number[]
  readonly janela: number
  readonly foco: Foco
  readonly pousados: number | null
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const atual = useRef({ bytes, janela, foco, pousados })
  const redesenhar = useRef<(() => void) | null>(null)

  useEffect(() => {
    atual.current = { bytes, janela, foco, pousados }
    redesenhar.current?.()
  }, [bytes, janela, foco, pousados])

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas?.parentElement || !ctx) return
    const paleta = lerPaletaPixel(document.documentElement)
    let medida: Medida | null = null
    const pintar = () => {
      if (!medida) return
      const { bytes: valores, janela: inicio, foco: destaque, pousados: chegaram } = atual.current
      desenhar(ctx, paleta, medida, valores, inicio, destaque, chegaram)
    }
    const olhar = new ResizeObserver(() => {
      medida = medir(canvas)
      if (!medida) return
      canvas.width = medida.w
      canvas.height = medida.h
      canvas.style.width = `${medida.w * LADO}px`
      canvas.style.height = `${medida.h * LADO}px`
      pintar()
    })
    olhar.observe(canvas.parentElement)
    redesenhar.current = pintar
    return () => {
      redesenhar.current = null
      olhar.disconnect()
    }
  }, [])

  return <canvas ref={ref} className="sinapse-ram-digitos" width={1} height={1} aria-hidden="true" />
}
