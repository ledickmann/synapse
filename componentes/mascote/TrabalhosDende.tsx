'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { CategoriaTrabalho } from '@/lib/trabalhos'
import { limparQuadro, porPixel, somarBrilho, type QuadroDual } from '../pixel/buffer'
import { criarRampaPixel, type PaletaPixel, type Rgb } from '../pixel/paleta'
import { DURACAO_ECO_REDE_MS, desenharAderecoLupa, desenharFaiscaDende } from './cenas'
import { desenharDende, type EstadoDende, type ExpressaoDende } from './dende'
import { DendeCanvas, type ContextoQuadroDende } from './DendeCanvas'
import { useRedeDende } from './useRedeDende'

const CICLO_DENDE_TRABALHOS_MS = 3600

/** Propriedades do Dendê dourado 32-bit na seção de Trabalhos (carregado sob demanda para G10). */
export type PropsTrabalhosDende = {
  readonly movimento: boolean
  readonly categoriaAtiva: CategoriaTrabalho | null
}

function pontaDaCategoria(paleta: PaletaPixel, categoria: CategoriaTrabalho | null): Rgb {
  if (categoria === 'site') return paleta.azul
  if (categoria === 'loja') return paleta.pessego
  return paleta.estrela
}

/**
 * Dendê dourado 32-bit da seção de Trabalhos (`40x40`):
 * - Ao focar ou passar o ponteiro num cartão (`categoriaAtiva`), ergue a lupa pixel art `7×7`
 *   na cor da categoria (`D-02=A`) e avisa a Rede de Dendês (`D-01=A`).
 * - Quando outro Dendê visível reage, vira o olhar na direção do sinal com faísca e aceno curto.
 * - Congela 100% em quadro estático quando `!movimento` (D-05 / X4).
 */
export function TrabalhosDende({ movimento, categoriaAtiva }: PropsTrabalhosDende) {
  const categoriaAtivaRef = useRef<CategoriaTrabalho | null>(categoriaAtiva)
  const inicioAtuacaoRef = useRef(0)
  const { ecoRef, aoMudarVisibilidade, avisarRede } = useRedeDende('trabalhos', movimento)

  useEffect(() => {
    const anterior = categoriaAtivaRef.current
    categoriaAtivaRef.current = categoriaAtiva
    if (categoriaAtiva !== null && categoriaAtiva !== anterior) {
      inicioAtuacaoRef.current = performance.now()
      avisarRede(categoriaAtiva === 'site' ? 'azul' : categoriaAtiva === 'loja' ? 'pessego' : 'dourado')
    }
  }, [categoriaAtiva, avisarRede])

  const desenharDendeDourado = useCallback(
    (quadro: QuadroDual, paleta: PaletaPixel, ctx: ContextoQuadroDende) => {
      limparQuadro(quadro, paleta.fundoBaixo, 0)
      const ativa = categoriaAtivaRef.current
      const rampaDourado = criarRampaPixel(paleta.dourado, paleta, { fundo: paleta.fundoBaixo })
      const tip = pontaDaCategoria(paleta, ativa)

      if (!ctx.movimento) {
        desenharDende(quadro, 7, 8, {
          body: paleta.dourado,
          shadow: rampaDourado.sombra,
          hi: paleta.estrela,
          tip,
          core: paleta.acento,
          fundo: paleta.fundoBaixo,
          estrela: paleta.estrela,
          estado: ativa ? 'focus' : 'idle',
          expr: ativa ? 'focus' : 'normal',
          spark: ativa ? 0.62 : 0.25,
          groundShadow: true,
        })
        return
      }

      const eco = ecoRef.current
      const ecoMs = eco ? ctx.tempoMs - eco.instanteMs : -1
      const emEco = eco !== null && ecoMs >= 0 && ecoMs < DURACAO_ECO_REDE_MS

      let oy = 8
      let crouch: -1 | 0 | 1 = 0
      let crownSway: -1 | 0 | 1 = 0
      let expr: ExpressaoDende = 'normal'
      let estado: EstadoDende = 'idle'
      let spark = 0.28
      let pulseY: number | undefined
      let blink = false
      let wave: 0 | 1 | 2 | 3 = 0
      let lookX: -1 | 0 | 1 = ctx.lookX
      let lookY: -1 | 0 | 1 = ctx.lookY
      let oxDende = 7

      if (ativa !== null) {
        oxDende = 3
        estado = 'focus'
        expr = 'focus'
        spark = 0.86
        lookX = 1
        lookY = -1
        crownSway = 1
        wave = 2
        const dec = Math.max(0, ctx.tempoMs - inicioAtuacaoRef.current)
        if (dec < 160) crouch = 1
        else if (dec < 420) {
          crouch = -1
          oy = 7
        }
        const angBase = (ctx.tempoMs / 520) * Math.PI
        const sx = 16 + Math.cos(angBase) * 12
        const sy = oy + 3 + Math.sin(angBase) * 4
        porPixel(quadro, Math.round(sx), Math.round(sy), paleta.estrela)
        somarBrilho(quadro, sx, sy, 2.2, tip, 0.55)
      } else if (emEco && eco) {
        estado = ecoMs < 360 ? 'attention' : 'happy'
        expr = ecoMs < 360 ? 'surprised' : 'happy'
        lookX = eco.direcaoX
        lookY = eco.direcaoY
        crownSway = eco.direcaoX
        crouch = ecoMs < 240 ? 1 : ecoMs < 540 ? -1 : 0
        wave = ecoMs >= 260 && ecoMs < 760 ? (ecoMs < 500 ? 2 : 3) : 0
        spark = 0.8
      } else {
        const fase = (ctx.tempoMs % ctx.cicloMs) / ctx.cicloMs
        crownSway = fase < 0.25 ? 0 : fase < 0.5 ? 1 : fase < 0.75 ? 0 : -1
        blink = fase > 0.91
        if (fase > 0.56 && fase < 0.72) {
          pulseY = 22 - ((fase - 0.56) / 0.16) * 22
          spark = 0.68
        }
      }

      desenharDende(quadro, oxDende, oy, {
        body: paleta.dourado,
        shadow: rampaDourado.sombra,
        hi: paleta.estrela,
        tip,
        core: paleta.acento,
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
        groundShadow: oy >= 7,
      })

      // Adereço D-02=A: lupa pixel art 7x7 inspecionando o cartão ativo.
      if (ativa !== null) {
        const dec = Math.max(0, ctx.tempoMs - inicioAtuacaoRef.current)
        const entrada = Math.min(1, dec / 180)
        const deslocY = Math.round((1 - entrada) * 5)
        const corLente = ativa === 'site' ? paleta.azul : ativa === 'loja' ? paleta.pessego : paleta.dourado
        desenharAderecoLupa(quadro, 34, 11 + deslocY, paleta, corLente, 0.35 + entrada * 0.65)
      } else if (emEco && eco && ecoMs < 520) {
        const fx = eco.direcaoX < 0 ? 11 : 29
        desenharFaiscaDende(quadro, fx, 7, paleta.rgb[eco.cor], paleta.estrela, 2, 1 - ecoMs / 520)
      }
    },
    [ecoRef],
  )

  return (
    <DendeCanvas
      largura={40}
      altura={40}
      className="sinapse-mascote-dourado"
      movimento={movimento}
      estado={categoriaAtiva ? 'focus' : 'idle'}
      cicloMs={CICLO_DENDE_TRABALHOS_MS}
      desenhar={desenharDendeDourado}
      aoMudarVisibilidade={aoMudarVisibilidade}
    />
  )
}
