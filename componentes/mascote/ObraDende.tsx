'use client'

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { avisarPecas } from '../mundo/aviso'
import { criarQuadro, descarregarRegiao, limparQuadro, limparRegiao, type QuadroDual } from '../pixel/buffer'
import { lerPaletaPixel } from '../pixel/paleta'
import { registrarTarefaRelogio } from '../pixel/relogio'
import { tonsDoDende, type CorDende } from './cores'
import { criarMancha, manchar, recortarMancha } from './mancha'
import { criarPincel, type Pincel } from './pincel'

const PASSO_AGINDO_MS = 66
const PASSO_PARADO_MS = 132

/** Canto do canvas em pixels CSS, a partir de quem o contém; tamanho em células; lado de cada célula. */
export type TelaDaObra = {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly k: number
}

/** O que muda de uma obra para outra. */
export type Obra = {
  readonly cor: CorDende
  /** Mede a página. `null` esconde a obra. */
  readonly medir: () => TelaDaObra | null
  /** Desenha um quadro, com a origem do pincel no canto do canvas, e diz se ele ainda age. */
  readonly desenhar: (p: Pincel, agoraMs: number) => boolean
  readonly aoMudarDeTela?: (visivel: boolean, agoraMs: number) => void
  readonly encerrar?: () => void
}

/** `acordar` desenha já, sem esperar o próximo passo do relógio. */
export type ControleDaObra = { readonly acordar: () => void }

/** Mantém uma obra desenhada enquanto ela está na tela. A página só é medida quando a seção muda de tamanho. */
function montarObra(canvas: HTMLCanvasElement, obra: Obra, movimento: boolean) {
  const ctx = canvas.getContext('2d')
  const paleta = lerPaletaPixel(document.documentElement)
  const tons = tonsDoDende(obra.cor, paleta)
  let quadro: QuadroDual | null = null
  let imagem: ImageData | null = null
  let mancha = criarMancha()
  let visivel = false
  let montada = true

  const pintar = (agoraMs: number): boolean => {
    if (!ctx || !quadro || !imagem) return false
    const antes = recortarMancha(mancha, quadro.w, quadro.h)
    if (antes) limparRegiao(quadro, antes.x, antes.y, antes.w, antes.h)
    const nova = criarMancha()
    const agindo = obra.desenhar(criarPincel(quadro, paleta, tons, [0, 0], nova), agoraMs)
    const mexida = { ...nova }
    manchar(mexida, mancha.x0, mancha.y0, mancha.x1, mancha.y1)
    mancha = nova
    const suja = recortarMancha(mexida, quadro.w, quadro.h)
    if (suja) {
      descarregarRegiao(quadro, imagem.data, suja.x, suja.y, suja.w, suja.h)
      ctx.putImageData(imagem, 0, 0, suja.x, suja.y, suja.w, suja.h)
    }
    return agindo
  }

  const relogio = registrarTarefaRelogio({
    intervaloMs: PASSO_AGINDO_MS,
    aoTique: (agoraMs) => {
      if (visivel) relogio.definirIntervalo(pintar(agoraMs) ? PASSO_AGINDO_MS : PASSO_PARADO_MS)
      else relogio.pausar()
    },
  })

  let lugar = ''
  const medir = () => {
    const tela = ctx && obra.medir()
    const novo = JSON.stringify(tela)
    if (novo !== lugar) avisarPecas()
    lugar = novo
    canvas.hidden = !tela
    if (!tela) {
      quadro = null
      return
    }
    const { x, y, w, h, k } = tela
    canvas.style.left = `${x}px`
    canvas.style.top = `${y}px`
    canvas.style.width = `${w * k}px`
    canvas.style.height = `${h * k}px`
    if (quadro?.w !== w || quadro.h !== h) {
      canvas.width = w
      canvas.height = h
      quadro = criarQuadro(w, h)
      imagem = ctx.createImageData(w, h)
      limparQuadro(quadro, paleta.fundoBaixo, 0)
      mancha = criarMancha()
    }
    pintar(performance.now())
  }

  const olharTamanho = new ResizeObserver(medir)
  const secao = canvas.closest('section, header, footer')
  if (secao) olharTamanho.observe(secao)
  // A fonte que chega depois muda o lugar das letras sem mudar, às vezes, o tamanho da seção.
  void document.fonts.ready.then(() => {
    if (montada) medir()
  })
  const olharTela = new IntersectionObserver((entradas) => {
    const naTela = entradas.at(-1)?.isIntersecting ?? false
    if (naTela === visivel) return
    visivel = naTela
    obra.aoMudarDeTela?.(visivel, performance.now())
    if (movimento && visivel) relogio.retomar(true)
  })
  olharTela.observe(canvas)

  return {
    acordar() {
      if (!movimento) {
        pintar(performance.now())
        return
      }
      relogio.definirIntervalo(PASSO_AGINDO_MS)
      if (visivel) relogio.retomar(true)
    },
    parar() {
      montada = false
      relogio.destruir()
      olharTamanho.disconnect()
      olharTela.disconnect()
      obra.encerrar?.()
    },
  }
}

/**
 * Canvas de uma obra, preso à própria seção: não recebe clique, e o toque no Dendê é do `BotaoDende`. `montar` tem de
 * ser estável: outra função refaz a obra. Sem `movimento`, ela é desenhada uma vez e fica parada (X4).
 */
export function ObraDende({
  montar,
  movimento,
  ref,
}: {
  readonly montar: () => Obra | null
  readonly movimento: boolean
  readonly ref?: Ref<ControleDaObra>
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const controle = useRef<ControleDaObra | null>(null)

  useImperativeHandle(ref, () => ({ acordar: () => controle.current?.acordar() }), [])

  useEffect(() => {
    const canvas = canvasRef.current
    const obra = canvas && montar()
    if (!obra) return
    const montada = montarObra(canvas, obra, movimento)
    controle.current = montada
    return () => {
      controle.current = null
      montada.parar()
    }
  }, [montar, movimento])

  return (
    <canvas
      ref={canvasRef}
      className="sinapse-mascote sinapse-obra"
      width={1}
      height={1}
      data-mascote=""
      aria-hidden="true"
    />
  )
}
