'use client'

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { HERO_DENDE_FALAS, HERO_DENDE_ROTULO } from '@/lib/texto'
import { useAtivo } from '../ativo'
import { limparQuadro, porPixel, somarBrilho, somarLuz, type QuadroDual } from '../pixel/buffer'
import { emitirFx } from '../pixel/fx'
import type { PaletaPixel } from '../pixel/paleta'
import { DURACAO_ECO_REDE_MS, desenharFaiscaDende, desenharZetaSonoDende, sortearMicroacaoPouso } from './pouso-micro'
import { desenharDende, type EstadoDende, type ExpressaoDende, type PoseExtraDende } from './dende'
import { DendeCanvas, type ContextoQuadroDende } from './DendeCanvas'
import { useRedeDende } from './useRedeDende'

const CICLO_POUSO_MS = 3800
const OCIOSIDADE_SONO_MS = 7000
const DURACAO_ALEGRIA_MS = 1800

/** Propriedades do Dendê 32-bit pousado na primeira palavra do nome gigante no Hero. */
export type PropsPousoDende = {
  readonly movimento: boolean
  readonly heroAtivo: boolean
  readonly pulsoExterno: number
}

/**
 * Dendê 32-bit interativo (`26x28` em canvas `48x48`) pousado sobre a primeira linha do Hero:
 * - Eye-tracking para o ponteiro via `DendeCanvas` (`ponteiro.ts`).
 * - Entra em estado `happy` (pulinhos + faíscas orbitais 32-bit) quando o botão de WhatsApp do Hero está ativo
 *   ou ao clicar no Dendê / re-decodificar uma palavra, notificando a Rede de Dendês (`D-01=A`).
 * - No ocioso (`D-03=A`), sorteia deterministicamente 4 microações raras sem repetir dentro da mesma
 *   cadência de 3,8 s (espreguiçar, olhar estrelas, espirrar faísca, polir núcleo) — zero `rAF` extra.
 * - Entra em estado `sleepy` (`zZ` suave) após 7 s de ociosidade do ponteiro.
 * - Mini-balão decorativo usa `content: attr(data-fala)` em `<span>` vazio `aria-hidden="true"` (X3).
 */
export function PousoDende({ movimento, heroAtivo, pulsoExterno }: PropsPousoDende) {
  const { ativo, props } = useAtivo()
  const [indiceFala, setIndiceFala] = useState(0)
  const [falaForcada, setFalaForcada] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const heroAtivoRef = useRef(heroAtivo)
  const ativoRef = useRef(ativo)
  const alegreAteRef = useRef(0)
  const timerFalaRef = useRef(0)
  const ultimoPulsoRef = useRef(pulsoExterno)
  const { ecoRef, aoMudarVisibilidade, avisarRede } = useRedeDende('pouso', movimento)

  useEffect(() => {
    const heroAntes = heroAtivoRef.current
    heroAtivoRef.current = heroAtivo
    ativoRef.current = ativo
    if (heroAtivo && !heroAntes) {
      avisarRede('acento')
    }
  }, [heroAtivo, ativo, avisarRede])

  useEffect(() => {
    if (pulsoExterno === ultimoPulsoRef.current) return
    ultimoPulsoRef.current = pulsoExterno
    alegreAteRef.current = performance.now() + DURACAO_ALEGRIA_MS
    avisarRede('acento')
  }, [pulsoExterno, avisarRede])

  useEffect(() => {
    return () => {
      if (timerFalaRef.current !== 0) {
        window.clearTimeout(timerFalaRef.current)
        timerFalaRef.current = 0
      }
    }
  }, [])

  const aoClicar = (e: MouseEvent<HTMLButtonElement>) => {
    alegreAteRef.current = performance.now() + DURACAO_ALEGRIA_MS
    setIndiceFala((n) => (n + 1) % HERO_DENDE_FALAS.length)
    setFalaForcada(true)
    if (timerFalaRef.current !== 0) window.clearTimeout(timerFalaRef.current)
    timerFalaRef.current = window.setTimeout(() => {
      timerFalaRef.current = 0
      setFalaForcada(false)
    }, 2600)

    if (movimento) {
      avisarRede('acento')
      const rect = btnRef.current?.getBoundingClientRect()
      const x = e.clientX > 0 ? e.clientX : rect ? rect.left + rect.width / 2 : 0
      const y = e.clientY > 0 ? e.clientY : rect ? rect.top + rect.height / 2 : 0
      if (x > 0 && y > 0) emitirFx({ tipo: 'ondas', x, y, cor: 'acento' })
    }
  }

  const desenharPouso = useCallback(
    (quadro: QuadroDual, paleta: PaletaPixel, ctx: ContextoQuadroDende) => {
      limparQuadro(quadro, paleta.fundoBaixo, 0)

      if (!ctx.movimento) {
        desenharDende(quadro, 11, 16, {
          body: paleta.acento,
          shadow: paleta.brasa,
          hi: paleta.pessego,
          tip: paleta.dourado,
          core: paleta.dourado,
          fundo: paleta.fundoBaixo,
          estrela: paleta.estrela,
          estado: heroAtivoRef.current ? 'happy' : 'idle',
          spark: heroAtivoRef.current ? 0.5 : 0.22,
          groundShadow: true,
        })
        return
      }

      const alegre = heroAtivoRef.current || ativoRef.current || ctx.tempoMs < alegreAteRef.current
      const eco = ecoRef.current
      const ecoMs = eco ? ctx.tempoMs - eco.instanteMs : -1
      const emEco = !alegre && eco !== null && ecoMs >= 0 && ecoMs < DURACAO_ECO_REDE_MS
      const sonolento = !alegre && !emEco && ctx.ociosidadeMs >= OCIOSIDADE_SONO_MS

      let oy = 16
      let crouch: -1 | 0 | 1 = 0
      let crownLag: -1 | 0 | 1 = 0
      let crownSway: -1 | 0 | 1 = 0
      let expr: ExpressaoDende = 'normal'
      let estado: EstadoDende = 'idle'
      let pose: PoseExtraDende = 'padrao'
      let spark = 0.28
      let pulseY: number | undefined
      let blink = false
      let flip = false
      let wave: 0 | 1 | 2 | 3 = 0
      let lookX: -1 | 0 | 1 = sonolento ? 0 : ctx.lookX
      let lookY: -1 | 0 | 1 = sonolento ? 1 : ctx.lookY
      let faiscaEspirro: {
        readonly x: number
        readonly y: number
        readonly raio: number
        readonly forca: number
      } | null = null
      let brilhoEstrela: number | null = null

      if (alegre) {
        estado = 'happy'
        expr = 'happy'
        spark = 0.94
        const cicloPulo = (ctx.tempoMs % 640) / 640
        if (cicloPulo < 0.22) {
          crouch = 1
        } else if (cicloPulo < 0.64) {
          oy = 10
          crouch = -1
          crownLag = 1
          pulseY = 21 - ((cicloPulo - 0.22) / 0.42) * 21
        } else if (cicloPulo < 0.82) {
          crouch = 1
          crownLag = -1
        }

        const angBase = (ctx.tempoMs / 460) * Math.PI
        for (let k = 0; k < 3; k++) {
          const ang = angBase + (k * Math.PI * 2) / 3
          const sx = 24 + Math.cos(ang) * 16
          const sy = oy + 5 + Math.sin(ang) * 7
          const corOrbita = k === 0 ? paleta.estrela : k === 1 ? paleta.dourado : paleta.pessego
          porPixel(quadro, Math.round(sx), Math.round(sy), paleta.estrela)
          somarBrilho(quadro, sx, sy, 2.6, corOrbita, 0.72)

          const angCauda = ang - 0.36
          const tx = Math.round(24 + Math.cos(angCauda) * 16)
          const ty = Math.round(oy + 5 + Math.sin(angCauda) * 7)
          somarLuz(quadro, tx, ty, corOrbita, 0.5)
        }
      } else if (emEco && eco) {
        estado = ecoMs < 360 ? 'attention' : 'happy'
        expr = ecoMs < 360 ? 'surprised' : 'happy'
        lookX = eco.direcaoX
        lookY = eco.direcaoY
        crownSway = eco.direcaoX
        crouch = ecoMs < 240 ? 1 : ecoMs < 540 ? -1 : 0
        wave = ecoMs >= 260 && ecoMs < 760 ? (ecoMs < 500 ? 2 : 3) : 0
        spark = 0.82
      } else if (sonolento) {
        estado = 'sleepy'
        expr = 'sleepy'
        spark = 0.08
        const faseSono = (ctx.tempoMs % 2800) / 2800
        crownSway = faseSono < 0.5 ? 0 : 1
        crouch = faseSono > 0.4 && faseSono < 0.85 ? 1 : 0
        const subida = Math.floor(faseSono * 8)
        const forcaZ = (1 - faseSono) * 0.82
        desenharZetaSonoDende(quadro, 34, Math.max(2, 12 - subida), 3, paleta.estrela, forcaZ)
        desenharZetaSonoDende(quadro, 39, Math.max(1, 8 - subida), 4, paleta.azul, forcaZ * 0.75)
      } else {
        const indiceCiclo = Math.floor(ctx.tempoMs / ctx.cicloMs)
        const fase = (ctx.tempoMs % ctx.cicloMs) / ctx.cicloMs
        const micro = sortearMicroacaoPouso(indiceCiclo)

        if (micro !== null && fase >= 0.2 && fase <= 0.76) {
          const t = (fase - 0.2) / 0.56
          if (micro === 'espreguicar') {
            if (t < 0.22) {
              crouch = 1
              expr = 'focus'
            } else if (t < 0.68) {
              pose = 'espreguicar'
              oy = 15
              lookY = -1
              expr = 'happy'
              spark = 0.72
            } else {
              crouch = 1
              expr = 'happy'
            }
          } else if (micro === 'olhar-estrelas') {
            lookY = -1
            lookX = t < 0.35 ? -1 : t < 0.7 ? 0 : 1
            crownSway = lookX
            expr = t > 0.3 && t < 0.75 ? 'surprised' : 'normal'
            spark = 0.56
            brilhoEstrela = Math.sin(t * Math.PI)
          } else if (micro === 'espirrar-faisca') {
            if (t < 0.3) {
              crouch = 1
              crownLag = -1
              lookY = -1
              expr = 'focus'
              spark = 0.65
            } else if (t < 0.5) {
              oy = 14
              crouch = -1
              crownLag = 1
              crownSway = -1
              lookX = 1
              expr = 'surprised'
              spark = 0.94
              const tf = (t - 0.3) / 0.2
              faiscaEspirro = {
                x: Math.round(29 + tf * 6),
                y: Math.round(19 - Math.sin(tf * Math.PI * 0.5) * 8),
                raio: 2,
                forca: 0.95,
              }
            } else {
              const tf = (t - 0.5) / 0.5
              crouch = tf < 0.28 ? 1 : 0
              crownSway = tf < 0.35 ? 1 : 0
              expr = tf < 0.6 ? 'happy' : 'normal'
              spark = 0.52 * (1 - tf) + 0.2
              if (tf < 0.65) {
                faiscaEspirro = {
                  x: Math.round(35 + tf * 6),
                  y: Math.round(11 + tf * 6),
                  raio: 1,
                  forca: Math.max(0.1, 1 - tf * 1.4),
                }
              }
            }
          } else {
            // polir-nucleo
            pose = 'polir'
            lookY = 1
            crownSway = Math.floor(t * 6) % 2 === 0 ? 1 : -1
            expr = t > 0.65 ? 'happy' : 'focus'
            spark = 0.85
          }
        } else {
          crownSway = fase < 0.25 ? 0 : fase < 0.5 ? 1 : fase < 0.75 ? 0 : -1
          blink = fase > 0.92
          flip = fase > 0.72 && fase < 0.86
          if (fase > 0.58 && fase < 0.72) {
            pulseY = 22 - ((fase - 0.58) / 0.14) * 22
            spark = 0.74
          }
        }
      }

      desenharDende(quadro, 11, oy, {
        body: paleta.acento,
        shadow: paleta.brasa,
        hi: paleta.pessego,
        tip: paleta.dourado,
        core: paleta.dourado,
        fundo: paleta.fundoBaixo,
        estrela: paleta.estrela,
        estado,
        pose,
        crouch,
        crownLag,
        crownSway,
        blink,
        expr,
        lookX,
        lookY,
        wave,
        spark,
        pulseY,
        flip,
        groundShadow: oy >= 14,
      })

      if (faiscaEspirro) {
        desenharFaiscaDende(
          quadro,
          faiscaEspirro.x,
          faiscaEspirro.y,
          paleta.dourado,
          paleta.estrela,
          faiscaEspirro.raio,
          faiscaEspirro.forca,
        )
      } else if (brilhoEstrela !== null && brilhoEstrela > 0.15) {
        desenharFaiscaDende(quadro, 33, 6, paleta.dourado, paleta.estrela, 1, brilhoEstrela * 0.85)
      } else if (emEco && eco && ecoMs < 520) {
        const fx = eco.direcaoX < 0 ? 15 : 33
        desenharFaiscaDende(quadro, fx, 14, paleta.rgb[eco.cor], paleta.estrela, 2, 1 - ecoMs / 520)
      }
    },
    [ecoRef],
  )

  const falaAtual = heroAtivo
    ? (HERO_DENDE_FALAS[2] ?? 'oi')
    : (HERO_DENDE_FALAS[indiceFala] ?? HERO_DENDE_FALAS[0] ?? 'oi')
  const estadoAttr: EstadoDende = heroAtivo || ativo ? 'happy' : 'idle'

  return (
    <span className="sinapse-pouso">
      <button
        ref={btnRef}
        type="button"
        className="sinapse-pouso-btn"
        aria-label={HERO_DENDE_ROTULO}
        data-efeito=""
        data-ativo={ativo ? 'true' : 'false'}
        onClick={aoClicar}
        {...props}
      >
        <DendeCanvas
          largura={48}
          altura={48}
          className="sinapse-mascote-pousado"
          movimento={movimento}
          estado={estadoAttr}
          cicloMs={CICLO_POUSO_MS}
          desenhar={desenharPouso}
          aoMudarVisibilidade={aoMudarVisibilidade}
        />
      </button>
      <span
        className="sinapse-balao"
        data-fala={falaAtual}
        data-forcado={falaForcada || heroAtivo || ativo ? 'true' : 'false'}
        aria-hidden="true"
      />
    </span>
  )
}
