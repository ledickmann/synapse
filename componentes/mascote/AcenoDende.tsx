'use client'

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { CONTATO_DENDE_FALAS, CONTATO_DENDE_ROTULO } from '@/lib/texto'
import { useAtivo } from '../ativo'
import { limparQuadro, porPixel, somarBrilho, somarLuz, type QuadroDual } from '../pixel/buffer'
import { emitirFx } from '../pixel/fx'
import { criarRampaPixel, type PaletaPixel } from '../pixel/paleta'
import { DURACAO_ATUACAO_CURTA_MS, DURACAO_ECO_REDE_MS, desenharAderecoSinalChip, desenharFaiscaDende } from './cenas'
import { desenharDende, type EstadoDende, type ExpressaoDende } from './dende'
import { DendeCanvas, type ContextoQuadroDende } from './DendeCanvas'
import { useRedeDende } from './useRedeDende'

const CICLO_ACENO_MS = 3200
const DURACAO_REACAO_MS = 1800
const DURACAO_BALAO_MS = 2400

/** Propriedades do Dendê Acenando 32-bit na seção de Contato. */
export type PropsAcenoDende = {
  readonly movimento: boolean
  readonly botaoAtivo: boolean
  readonly pulsoExterno: number
  /** Direção horizontal do último chip escolhido no Montador (`-1` esq., `0` centro, `1` dir.). */
  readonly direcaoChip?: -1 | 0 | 1
}

/**
 * Dendê Acenando 32-bit (`26x28` em canvas `48x48`):
 * - Acena continuamente em 3 quadros articulados (`wave: 1 | 2 | 3`) com eye-tracking.
 * - Ao trocar um chip do Montador (`pulsoExterno`), vira o olhar na direção do chip escolhido
 *   com chevrão luminoso apontando para a escolha (`D-02=A`) e notifica a Rede de Dendês (`D-01=A`).
 * - Quando o botão principal de WhatsApp fica ativo (`botaoAtivo`), ilumina pontas e núcleo com
 *   `--color-sinapse-whatsapp` e faíscas orbitais.
 * - Congela 100% em quadro estático quando `!movimento` (D-05 / X4).
 */
export function AcenoDende({ movimento, botaoAtivo, pulsoExterno, direcaoChip = 0 }: PropsAcenoDende) {
  const { ativo, props } = useAtivo()
  const [indiceFala, setIndiceFala] = useState(0)
  const [falaVisivel, setFalaVisivel] = useState(false)
  const botaoAtivoRef = useRef(botaoAtivo)
  const ativoRef = useRef(ativo)
  const direcaoChipRef = useRef<-1 | 0 | 1>(direcaoChip)
  const reacaoInicioRef = useRef(-DURACAO_REACAO_MS)
  const chipInicioRef = useRef(-DURACAO_ATUACAO_CURTA_MS)
  const ultimoPulsoRef = useRef(pulsoExterno)
  const timerBalaoRef = useRef(0)
  const { ecoRef, aoMudarVisibilidade, avisarRede } = useRedeDende('aceno', movimento)

  useEffect(() => {
    botaoAtivoRef.current = botaoAtivo
    ativoRef.current = ativo
    direcaoChipRef.current = direcaoChip
  }, [botaoAtivo, ativo, direcaoChip])

  useEffect(() => {
    if (pulsoExterno === ultimoPulsoRef.current) return
    ultimoPulsoRef.current = pulsoExterno
    const agora = performance.now()
    reacaoInicioRef.current = agora
    chipInicioRef.current = agora
    avisarRede('whatsapp')
    if (timerBalaoRef.current !== 0) window.clearTimeout(timerBalaoRef.current)
    const timerEntrada = window.setTimeout(() => {
      setIndiceFala(1)
      setFalaVisivel(true)
      timerBalaoRef.current = window.setTimeout(() => {
        timerBalaoRef.current = 0
        setFalaVisivel(false)
      }, DURACAO_BALAO_MS)
    }, 0)
    return () => {
      window.clearTimeout(timerEntrada)
    }
  }, [pulsoExterno, avisarRede])

  useEffect(() => {
    return () => {
      if (timerBalaoRef.current !== 0) {
        window.clearTimeout(timerBalaoRef.current)
        timerBalaoRef.current = 0
      }
    }
  }, [])

  const aoClicar = (e: MouseEvent<HTMLButtonElement>) => {
    reacaoInicioRef.current = performance.now()
    setIndiceFala((n) => (n + 1) % CONTATO_DENDE_FALAS.length)
    setFalaVisivel(true)
    if (timerBalaoRef.current !== 0) window.clearTimeout(timerBalaoRef.current)
    timerBalaoRef.current = window.setTimeout(() => {
      timerBalaoRef.current = 0
      setFalaVisivel(false)
    }, DURACAO_BALAO_MS)

    if (movimento) {
      avisarRede('whatsapp')
      const rect = e.currentTarget.getBoundingClientRect()
      const x = e.clientX > 0 ? e.clientX : rect.left + rect.width / 2
      const y = e.clientY > 0 ? e.clientY : rect.top + rect.height / 2
      if (x > 0 && y > 0) emitirFx({ tipo: 'ondas', x, y, cor: 'whatsapp' })
    }
  }

  const desenharAceno = useCallback(
    (quadro: QuadroDual, paleta: PaletaPixel, ctx: ContextoQuadroDende) => {
      limparQuadro(quadro, paleta.marrom, 0)
      const ctaAtivo = botaoAtivoRef.current
      const rampaPessego = criarRampaPixel(paleta.pessego, paleta, { fundo: paleta.marrom })
      const sombraPessego = rampaPessego.sombra
      const tip = ctaAtivo ? paleta.whatsapp : paleta.dourado
      const core = ctaAtivo ? paleta.whatsapp : paleta.acento

      if (!ctx.movimento) {
        desenharDende(quadro, 10, 15, {
          body: paleta.pessego,
          shadow: sombraPessego,
          hi: paleta.estrela,
          tip,
          core,
          fundo: paleta.marrom,
          estrela: paleta.estrela,
          estado: ctaAtivo ? 'happy' : 'idle',
          wave: 2,
          spark: ctaAtivo ? 0.72 : 0.3,
          groundShadow: true,
        })
        return
      }

      const decorridoReacao = ctx.tempoMs - reacaoInicioRef.current
      const emReacao = decorridoReacao >= 0 && decorridoReacao < DURACAO_REACAO_MS
      const decChip = ctx.tempoMs - chipInicioRef.current
      const emSinalChip = decChip >= 0 && decChip < DURACAO_ATUACAO_CURTA_MS
      const alegre = ctaAtivo || ativoRef.current || emReacao
      const eco = ecoRef.current
      const ecoMs = eco ? ctx.tempoMs - eco.instanteMs : -1
      const emEco = !alegre && eco !== null && ecoMs >= 0 && ecoMs < DURACAO_ECO_REDE_MS

      const sequenciaWave: readonly (1 | 2 | 3)[] = [1, 2, 3, 2]
      const passoWaveMs = alegre ? 170 : 320
      const wave = sequenciaWave[Math.floor(ctx.tempoMs / passoWaveMs) % sequenciaWave.length] ?? 2

      let oy = 15
      let crouch: -1 | 0 | 1 = 0
      let crownLag: -1 | 0 | 1 = 0
      let crownSway: -1 | 0 | 1 = 0
      let expr: ExpressaoDende = 'normal'
      let estado: EstadoDende = 'idle'
      let spark = 0.34
      let pulseY: number | undefined
      let blink = false
      let lookX: -1 | 0 | 1 = ctx.lookX
      let lookY: -1 | 0 | 1 = ctx.lookY

      if (alegre) {
        estado = 'happy'
        expr = emSinalChip && decChip < 260 ? 'focus' : 'happy'
        spark = ctaAtivo ? 0.96 : 0.84
        if (emSinalChip) {
          lookX = direcaoChipRef.current
          lookY = 1
          crownSway = direcaoChipRef.current
        }
        if (emReacao && decorridoReacao < 260) {
          crouch = 1
          crownLag = -1
        } else {
          const cicloPulo = (ctx.tempoMs % 660) / 660
          if (cicloPulo < 0.22) {
            crouch = 1
          } else if (cicloPulo < 0.62) {
            oy = 10
            crouch = -1
            crownLag = 1
            pulseY = 20 - ((cicloPulo - 0.22) / 0.4) * 20
          } else if (cicloPulo < 0.82) {
            crouch = 1
            crownLag = -1
          }
        }

        const corOrbita = ctaAtivo ? paleta.whatsapp : paleta.dourado
        const angBase = (ctx.tempoMs / 440) * Math.PI
        for (let k = 0; k < 3; k++) {
          const ang = angBase + (k * Math.PI * 2) / 3
          const sx = 23 + Math.cos(ang) * 16
          const sy = oy + 5 + Math.sin(ang) * 6
          porPixel(quadro, Math.round(sx), Math.round(sy), paleta.estrela)
          somarBrilho(quadro, sx, sy, 2.5, k === 0 ? paleta.estrela : corOrbita, 0.72)
          somarLuz(
            quadro,
            Math.round(23 + Math.cos(ang - 0.35) * 16),
            Math.round(oy + 5 + Math.sin(ang - 0.35) * 6),
            corOrbita,
            0.45,
          )
        }
      } else if (emEco && eco) {
        estado = ecoMs < 360 ? 'attention' : 'happy'
        expr = ecoMs < 360 ? 'surprised' : 'happy'
        lookX = eco.direcaoX
        lookY = eco.direcaoY
        crownSway = eco.direcaoX
        crouch = ecoMs < 240 ? 1 : ecoMs < 540 ? -1 : 0
        spark = 0.82
      } else {
        const fase = (ctx.tempoMs % ctx.cicloMs) / ctx.cicloMs
        crownSway = fase < 0.25 ? 0 : fase < 0.5 ? 1 : fase < 0.75 ? 0 : -1
        blink = fase > 0.92
        if (fase > 0.54 && fase < 0.7) {
          pulseY = 22 - ((fase - 0.54) / 0.16) * 22
          spark = 0.7
        }
      }

      desenharDende(quadro, 10, oy, {
        body: paleta.pessego,
        shadow: sombraPessego,
        hi: paleta.estrela,
        tip,
        core,
        fundo: paleta.marrom,
        estrela: paleta.estrela,
        estado,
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
        groundShadow: oy >= 13,
      })

      // D-02=A: chevrão luminoso apontando na direção do chip escolhido no Montador.
      if (emSinalChip) {
        const p = decChip / DURACAO_ATUACAO_CURTA_MS
        const forca = p < 0.2 ? p / 0.2 : p < 0.72 ? 1 : (1 - p) / 0.28
        const cxSinal = direcaoChipRef.current < 0 ? 7 : direcaoChipRef.current > 0 ? 39 : 23
        desenharAderecoSinalChip(quadro, cxSinal, 42, paleta, direcaoChipRef.current, forca)
      } else if (emEco && eco && ecoMs < 520) {
        const fx = eco.direcaoX < 0 ? 14 : 32
        desenharFaiscaDende(quadro, fx, 13, paleta.rgb[eco.cor], paleta.estrela, 2, 1 - ecoMs / 520)
      }
    },
    [ecoRef],
  )

  const falaAtual = botaoAtivo
    ? (CONTATO_DENDE_FALAS[0] ?? 'chama aí')
    : (CONTATO_DENDE_FALAS[indiceFala] ?? CONTATO_DENDE_FALAS[0] ?? 'chama aí')
  const estadoAttr: EstadoDende = botaoAtivo || ativo ? 'happy' : 'idle'

  return (
    <span className="sinapse-aceno">
      <button
        type="button"
        className="sinapse-aceno-btn"
        data-acao="dende:aceno"
        aria-label={CONTATO_DENDE_ROTULO}
        data-efeito=""
        data-ativo={ativo ? 'true' : 'false'}
        onClick={aoClicar}
        {...props}
      >
        <DendeCanvas
          largura={48}
          altura={48}
          className="sinapse-mascote-acenando-32"
          movimento={movimento}
          estado={estadoAttr}
          cicloMs={CICLO_ACENO_MS}
          desenhar={desenharAceno}
          aoMudarVisibilidade={aoMudarVisibilidade}
        />
      </button>
      <span
        className="sinapse-aceno-balao"
        data-fala={falaAtual}
        data-visivel={falaVisivel || botaoAtivo || ativo ? 'true' : 'false'}
        aria-hidden="true"
      />
    </span>
  )
}
