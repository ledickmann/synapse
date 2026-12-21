'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { SOBRE_DENDE_FALA_ESCRITA, SOBRE_DENDE_FALA_LEITURA, SOBRE_DENDE_ROTULO } from '@/lib/texto'
import { useAtivo } from '../ativo'
import type { ModoRam } from '../Memoria'
import {
  bayerPassa,
  desenharLinha,
  limparQuadro,
  porPixel,
  somarBrilho,
  somarLuz,
  type QuadroDual,
} from '../pixel/buffer'
import { criarRampaPixel, misturarRgb, type PaletaPixel } from '../pixel/paleta'
import { DURACAO_ATUACAO_CURTA_MS, DURACAO_ECO_REDE_MS, desenharAderecoCarimbo, desenharFaiscaDende } from './cenas'
import { desenharDende, type EstadoDende, type ExpressaoDende, type PoseExtraDende } from './dende'
import { DendeCanvas, type ContextoQuadroDende } from './DendeCanvas'
import { useRedeDende } from './useRedeDende'

const CICLO_LEITOR_MS = 3400
const DURACAO_SALTO_LASER_MS = 820
const DURACAO_BALAO_MS = 2400

/** Sinal disparado por `Sobre.tsx` quando o usuário tenta copiar o número (D-02=A). */
export type SinalCopiaLeitor = {
  readonly id: number
  readonly ok: boolean
}

/** Propriedades do Dendê Leitor Rosa 32-bit montado sobre a borda da RAM em Quem faz. */
export type PropsLeitorDende = {
  readonly movimento: boolean
  readonly modo: ModoRam
  readonly aoAcionar: () => void
  readonly sinalCopia?: SinalCopiaLeitor | null
}

/** Desenha o feixe laser descendente 32-bit varrendo os chips da RAM abaixo do Dendê leitor. */
function desenharFeixeLaser(
  quadro: QuadroDual,
  paleta: PaletaPixel,
  modo: ModoRam,
  origemY: number,
  progresso: number,
): void {
  const cor = modo === 'escrita' ? paleta.rosa : paleta.azul
  const corClara = misturarRgb(cor, paleta.estrela, 0.58)
  const origemX = 24
  const alvoX = Math.round(24 + Math.sin(progresso * Math.PI * 2.5) * 14)
  const yFim = quadro.h - 1
  const alturaFeixe = Math.max(1, yFim - origemY)
  const pulso = Math.sin(progresso * Math.PI)

  for (let y = origemY; y <= yFim; y++) {
    const t = (y - origemY) / alturaFeixe
    const eixoX = origemX + (alvoX - origemX) * t
    const meiaLargura = 1.4 + t * 5.2
    const xMin = Math.max(1, Math.floor(eixoX - meiaLargura))
    const xMax = Math.min(quadro.w - 2, Math.ceil(eixoX + meiaLargura))
    for (let x = xMin; x <= xMax; x++) {
      const dist = Math.abs(x - eixoX) / Math.max(0.5, meiaLargura)
      if (dist > 1) continue
      const forca = (1 - dist) * (0.35 + t * 0.45) * pulso
      if (!bayerPassa(x, y, forca)) continue
      porPixel(quadro, x, y, dist < 0.35 ? corClara : cor, Math.round(185 * forca))
      somarLuz(quadro, x, y, cor, 0.55 * forca)
    }
  }

  desenharLinha(quadro, origemX, origemY, alvoX, yFim, paleta.estrela, cor, 0.78 * pulso)
  somarBrilho(quadro, alvoX, yFim - 1, 5.5, cor, 0.72 * pulso)
  porPixel(quadro, alvoX, yFim, paleta.estrela)
  porPixel(quadro, alvoX - 2, yFim - 1, corClara)
  porPixel(quadro, alvoX + 2, yFim - 1, corClara)
}

/**
 * Dendê Leitor Rosa 32-bit interativo (`26x28` em canvas `48x48`, botão `64x64` no celular e
 * `72x72` no desktop):
 * - Ao clicar/ativar, executa salto com feixe laser sobre os chips da RAM e avisa a Rede (`D-01=A`).
 * - Ao copiar o número em `Sobre.tsx` (`sinalCopia`), carimba o chip com selo verde `✓` em sucesso
 *   ou fumaça Bayer em falha (`D-02=A`).
 * - Congela em quadro estático quando `!movimento` (D-05 / X4).
 */
export function LeitorDende({ movimento, modo, aoAcionar, sinalCopia = null }: PropsLeitorDende) {
  const { ativo, props } = useAtivo()
  const [falaForcada, setFalaForcada] = useState(false)
  const modoRef = useRef<ModoRam>(modo)
  const ativoRef = useRef(ativo)
  const saltoInicioRef = useRef(-DURACAO_SALTO_LASER_MS)
  const carimboInicioRef = useRef(-DURACAO_ATUACAO_CURTA_MS)
  const carimboOkRef = useRef(true)
  const ultimoSinalIdRef = useRef(0)
  const timerBalaoRef = useRef(0)
  const { ecoRef, aoMudarVisibilidade, avisarRede } = useRedeDende('leitor', movimento)

  useEffect(() => {
    modoRef.current = modo
    ativoRef.current = ativo
  }, [modo, ativo])

  useEffect(() => {
    if (!sinalCopia || sinalCopia.id === ultimoSinalIdRef.current) return
    ultimoSinalIdRef.current = sinalCopia.id
    carimboOkRef.current = sinalCopia.ok
    carimboInicioRef.current = performance.now()
    avisarRede(sinalCopia.ok ? 'whatsapp' : 'acento')
  }, [sinalCopia, avisarRede])

  useEffect(() => {
    return () => {
      if (timerBalaoRef.current !== 0) {
        window.clearTimeout(timerBalaoRef.current)
        timerBalaoRef.current = 0
      }
    }
  }, [])

  const aoClicar = () => {
    saltoInicioRef.current = performance.now()
    setFalaForcada(true)
    if (timerBalaoRef.current !== 0) window.clearTimeout(timerBalaoRef.current)
    timerBalaoRef.current = window.setTimeout(() => {
      timerBalaoRef.current = 0
      setFalaForcada(false)
    }, DURACAO_BALAO_MS)
    avisarRede('rosa')
    aoAcionar()
  }

  const desenharLeitor = useCallback(
    (quadro: QuadroDual, paleta: PaletaPixel, ctx: ContextoQuadroDende) => {
      limparQuadro(quadro, paleta.fundoBaixo, 0)
      const modoAtual = modoRef.current
      const rampaRosa = criarRampaPixel(paleta.rosa, paleta, { fundo: paleta.fundoBaixo })
      const sombraRosa = rampaRosa.sombra
      const luzRosa = rampaRosa.claro
      const tip = modoAtual === 'escrita' ? paleta.estrela : paleta.azul
      const core = modoAtual === 'escrita' ? paleta.rosa : paleta.azul

      if (!ctx.movimento) {
        desenharDende(quadro, 11, 14, {
          body: paleta.rosa,
          shadow: sombraRosa,
          hi: luzRosa,
          tip,
          core,
          fundo: paleta.fundoBaixo,
          estrela: paleta.estrela,
          estado: modoAtual === 'escrita' ? 'focus' : 'idle',
          lookY: 1,
          spark: modoAtual === 'escrita' ? 0.52 : 0.28,
          groundShadow: true,
        })
        return
      }

      const decorridoSalto = ctx.tempoMs - saltoInicioRef.current
      const emSalto = decorridoSalto >= 0 && decorridoSalto < DURACAO_SALTO_LASER_MS
      const decCarimbo = ctx.tempoMs - carimboInicioRef.current
      const emCarimbo = !emSalto && decCarimbo >= 0 && decCarimbo < DURACAO_ATUACAO_CURTA_MS
      const eco = ecoRef.current
      const ecoMs = eco ? ctx.tempoMs - eco.instanteMs : -1
      const emEco = !emSalto && !emCarimbo && eco !== null && ecoMs >= 0 && ecoMs < DURACAO_ECO_REDE_MS

      let oy = 14
      let crouch: -1 | 0 | 1 = 0
      let crownLag: -1 | 0 | 1 = 0
      let crownSway: -1 | 0 | 1 = 0
      let expr: ExpressaoDende = 'normal'
      let estado: EstadoDende = 'idle'
      let pose: PoseExtraDende = 'padrao'
      let spark = modoAtual === 'escrita' ? 0.52 : 0.3
      let pulseY: number | undefined
      let blink = false
      let wave: 0 | 1 | 2 | 3 = 0
      let lookX = ctx.lookX
      let lookY = ctx.lookY
      let progressoLaser: number | null = null

      if (emSalto) {
        const p = decorridoSalto / DURACAO_SALTO_LASER_MS
        if (p < 0.18) {
          oy = 15
          crouch = 1
          estado = 'charging'
          expr = 'focus'
          spark = 0.85
          lookX = 0
          lookY = 1
        } else if (p < 0.78) {
          const progressoAr = (p - 0.18) / 0.6
          const arco = Math.sin(progressoAr * Math.PI)
          oy = Math.round(14 - arco * 9)
          crouch = -1
          crownLag = 1
          estado = 'firing'
          expr = 'surprised'
          spark = 1
          pulseY = 22 - progressoAr * 22
          lookX = 0
          lookY = 1
          progressoLaser = progressoAr
        } else {
          oy = 15
          crouch = 1
          crownLag = -1
          estado = 'happy'
          expr = 'happy'
          spark = 0.68
        }
      } else if (emCarimbo) {
        // D-02=A: atuação curta de carimbo ao copiar o número em Quem faz.
        const p = decCarimbo / DURACAO_ATUACAO_CURTA_MS
        pose = p > 0.18 && p < 0.72 ? 'carimbo' : 'padrao'
        crouch = p < 0.18 ? -1 : p < 0.62 ? 1 : 0
        oy = p < 0.18 ? 12 : 14
        estado = carimboOkRef.current ? 'happy' : 'attention'
        expr = carimboOkRef.current ? (p < 0.25 ? 'focus' : 'happy') : 'surprised'
        lookX = 0
        lookY = 1
        spark = 0.9
      } else if (emEco && eco) {
        estado = ecoMs < 360 ? 'attention' : 'happy'
        expr = ecoMs < 360 ? 'surprised' : 'happy'
        lookX = eco.direcaoX
        lookY = eco.direcaoY
        crownSway = eco.direcaoX
        crouch = ecoMs < 240 ? 1 : ecoMs < 540 ? -1 : 0
        wave = ecoMs >= 260 && ecoMs < 760 ? (ecoMs < 500 ? 2 : 3) : 0
        spark = 0.82
      } else {
        const fase = (ctx.tempoMs % ctx.cicloMs) / ctx.cicloMs
        crownSway = fase < 0.25 ? 0 : fase < 0.5 ? 1 : fase < 0.75 ? 0 : -1
        blink = fase > 0.92
        if (ativoRef.current) {
          estado = 'attention'
          expr = 'focus'
          spark = 0.74
          lookY = 1
        } else if (fase > 0.56 && fase < 0.72) {
          pulseY = 22 - ((fase - 0.56) / 0.16) * 22
          spark = 0.68
        }
      }

      if (progressoLaser !== null) {
        desenharFeixeLaser(quadro, paleta, modoAtual, oy + 20, progressoLaser)
      }

      desenharDende(quadro, 11, oy, {
        body: paleta.rosa,
        shadow: sombraRosa,
        hi: luzRosa,
        tip: emCarimbo && carimboOkRef.current ? paleta.whatsapp : tip,
        core: emCarimbo && carimboOkRef.current ? paleta.whatsapp : core,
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
        groundShadow: oy >= 12,
      })

      if (emCarimbo) {
        const p = decCarimbo / DURACAO_ATUACAO_CURTA_MS
        const forca = p < 0.2 ? p / 0.2 : p < 0.72 ? 1 : (1 - p) / 0.28
        const cy = p < 0.2 ? Math.round(7 + (1 - p / 0.2) * 3) : 7
        desenharAderecoCarimbo(quadro, 24, cy, paleta, carimboOkRef.current, forca)
      } else if (emEco && eco && ecoMs < 520) {
        const fx = eco.direcaoX < 0 ? 15 : 33
        desenharFaiscaDende(quadro, fx, 12, paleta.rgb[eco.cor], paleta.estrela, 2, 1 - ecoMs / 520)
      }
    },
    [ecoRef],
  )

  const falaAtual = modo === 'escrita' ? SOBRE_DENDE_FALA_ESCRITA : SOBRE_DENDE_FALA_LEITURA
  const estadoAttr: EstadoDende = ativo ? 'attention' : modo === 'escrita' ? 'focus' : 'idle'

  return (
    <span className="sinapse-ram-mascote">
      <button
        type="button"
        className="sinapse-ram-mascote-btn"
        aria-label={SOBRE_DENDE_ROTULO}
        data-efeito=""
        data-ativo={ativo ? 'true' : 'false'}
        onClick={aoClicar}
        {...props}
      >
        <DendeCanvas
          largura={48}
          altura={48}
          className="sinapse-mascote-leitor-32"
          movimento={movimento}
          estado={estadoAttr}
          cicloMs={CICLO_LEITOR_MS}
          desenhar={desenharLeitor}
          aoMudarVisibilidade={aoMudarVisibilidade}
        />
      </button>
      <span
        className="sinapse-ram-balao"
        data-fala={falaAtual}
        data-visivel={falaForcada || ativo ? 'true' : 'false'}
        aria-hidden="true"
      />
    </span>
  )
}
