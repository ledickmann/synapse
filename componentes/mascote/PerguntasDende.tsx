'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { CategoriaPergunta } from '@/lib/oferta'
import { limparQuadro, type QuadroDual } from '../pixel/buffer'
import { criarRampaPixel, type PaletaPixel, type Rgb } from '../pixel/paleta'
import { DURACAO_ATUACAO_CURTA_MS, DURACAO_ECO_REDE_MS, desenharAderecoMiniRede, desenharFaiscaDende } from './cenas'
import { desenharDende, type EstadoDende, type ExpressaoDende } from './dende'
import { DendeCanvas, type ContextoQuadroDende } from './DendeCanvas'
import { useRedeDende } from './useRedeDende'

type FiltroPergunta = 'todas' | CategoriaPergunta

const CICLO_DENDE_PERGUNTAS_MS = 3800

/** Propriedades do Dendê azul 32-bit na seção de Perguntas (carregado sob demanda para G10). */
export type PropsPerguntasDende = {
  readonly movimento: boolean
  readonly filtro: FiltroPergunta
  readonly abertas: number
}

function pontaDoFiltro(paleta: PaletaPixel, filtro: FiltroPergunta): Rgb {
  switch (filtro) {
    case 'comecar':
      return paleta.acento
    case 'atendimento':
      return paleta.azul
    case 'tecnico':
      return paleta.pessego
    case 'todas':
      return paleta.dourado
  }
}

/**
 * Dendê azul 32-bit da seção de Perguntas (`40x40`):
 * - Ao abrir uma resposta (`abertas`), acende a mini-rede neural `3×3` em balão sobre a copa
 *   (`D-02=A`) e notifica a Rede de Dendês (`D-01=A`).
 * - Responde aos sinais de outros Dendês visíveis com olhar direcionado + aceno curto.
 * - Congela 100% em quadro estático quando `!movimento` (D-05 / X4).
 */
export function PerguntasDende({ movimento, filtro, abertas }: PropsPerguntasDende) {
  const filtroRef = useRef<FiltroPergunta>(filtro)
  const abertasRef = useRef(abertas)
  const inicioRedeRef = useRef(-DURACAO_ATUACAO_CURTA_MS)
  const { ecoRef, aoMudarVisibilidade, avisarRede } = useRedeDende('perguntas', movimento)

  useEffect(() => {
    const abertasAntes = abertasRef.current
    filtroRef.current = filtro
    abertasRef.current = abertas
    if (abertas > abertasAntes) {
      inicioRedeRef.current = performance.now()
      avisarRede('azul')
    }
  }, [filtro, abertas, avisarRede])

  const desenharDendePerguntas = useCallback(
    (quadro: QuadroDual, paleta: PaletaPixel, ctx: ContextoQuadroDende) => {
      limparQuadro(quadro, paleta.fundoBaixo, 0)
      const filtroAtual = filtroRef.current
      const temAberta = abertasRef.current > 0
      const rampaAzul = criarRampaPixel(paleta.azul, paleta, { fundo: paleta.fundoBaixo })
      const tip = pontaDoFiltro(paleta, filtroAtual)

      if (!ctx.movimento) {
        desenharDende(quadro, 7, 10, {
          body: paleta.azul,
          shadow: rampaAzul.sombra,
          hi: rampaAzul.claro,
          tip,
          core: paleta.dourado,
          fundo: paleta.fundoBaixo,
          estrela: paleta.estrela,
          estado: temAberta ? 'focus' : 'idle',
          expr: temAberta ? 'focus' : 'normal',
          spark: temAberta ? 0.6 : 0.25,
          groundShadow: true,
        })
        return
      }

      const decRede = ctx.tempoMs - inicioRedeRef.current
      const emAtuacao = temAberta || (decRede >= 0 && decRede < DURACAO_ATUACAO_CURTA_MS)
      const eco = ecoRef.current
      const ecoMs = eco ? ctx.tempoMs - eco.instanteMs : -1
      const emEco = !emAtuacao && eco !== null && ecoMs >= 0 && ecoMs < DURACAO_ECO_REDE_MS

      const fase = (ctx.tempoMs % ctx.cicloMs) / ctx.cicloMs
      let crownSway: -1 | 0 | 1 = fase < 0.25 ? 0 : fase < 0.5 ? 1 : fase < 0.75 ? 0 : -1
      let crouch: -1 | 0 | 1 = 0
      let blink = fase > 0.92
      let estado: EstadoDende = temAberta ? 'focus' : filtroAtual !== 'todas' ? 'attention' : 'idle'
      let expr: ExpressaoDende = temAberta ? 'focus' : 'normal'
      let lookX: -1 | 0 | 1 = ctx.lookX
      let lookY: -1 | 0 | 1 = ctx.lookY
      let wave: 0 | 1 | 2 | 3 = 0
      let spark = temAberta ? 0.72 : 0.32
      let pulseY = fase > 0.56 && fase < 0.72 ? 22 - ((fase - 0.56) / 0.16) * 22 : undefined

      if (emAtuacao) {
        blink = false
        lookY = -1
        if (decRede >= 0 && decRede < 200) {
          crouch = 1
          pulseY = 22 - (decRede / 200) * 20
        }
      } else if (emEco && eco) {
        blink = false
        estado = ecoMs < 360 ? 'attention' : 'happy'
        expr = ecoMs < 360 ? 'surprised' : 'happy'
        lookX = eco.direcaoX
        lookY = eco.direcaoY
        crownSway = eco.direcaoX
        crouch = ecoMs < 240 ? 1 : ecoMs < 540 ? -1 : 0
        wave = ecoMs >= 260 && ecoMs < 760 ? (ecoMs < 500 ? 2 : 3) : 0
        spark = 0.8
      }

      desenharDende(quadro, 7, 10, {
        body: paleta.azul,
        shadow: rampaAzul.sombra,
        hi: rampaAzul.claro,
        tip,
        core: paleta.dourado,
        fundo: paleta.fundoBaixo,
        estrela: paleta.estrela,
        estado,
        crouch,
        crownSway,
        blink,
        expr,
        lookX,
        lookY,
        wave,
        spark,
        pulseY,
        groundShadow: true,
      })

      // Adereço D-02=A: mini-rede 3x3 em balão compacto acima da copa ao abrir resposta.
      if (emAtuacao) {
        const entrada = decRede >= 0 ? Math.min(1, decRede / 220) : 1
        const forca = temAberta ? 0.45 + entrada * 0.55 : Math.max(0, 1 - decRede / DURACAO_ATUACAO_CURTA_MS)
        desenharAderecoMiniRede(quadro, 20, 5, paleta, tip, forca)
      } else if (emEco && eco && ecoMs < 520) {
        const fx = eco.direcaoX < 0 ? 11 : 29
        desenharFaiscaDende(quadro, fx, 9, paleta.rgb[eco.cor], paleta.estrela, 2, 1 - ecoMs / 520)
      }
    },
    [ecoRef],
  )

  return (
    <DendeCanvas
      largura={40}
      altura={40}
      className="sinapse-mascote-perguntas"
      movimento={movimento}
      estado={abertas > 0 ? 'focus' : 'idle'}
      cicloMs={CICLO_DENDE_PERGUNTAS_MS}
      desenhar={desenharDendePerguntas}
      aoMudarVisibilidade={aoMudarVisibilidade}
    />
  )
}
