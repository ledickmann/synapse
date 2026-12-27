'use client'

import { useCallback, useEffect, useRef, useState, type FocusEvent, type MouseEvent, type RefObject } from 'react'
import { CABECALHO_DENDE_ROTULO, DICAS_DENDE_SECAO } from '@/lib/texto'
import { useAtivo } from '../ativo'
import { limparQuadro, type QuadroDual } from '../pixel/buffer'
import { emitirFx } from '../pixel/fx'
import type { PaletaPixel } from '../pixel/paleta'
import { registrarTarefaRelogio } from '../pixel/relogio'
import {
  DURACAO_ECO_REDE_MS,
  DURACAO_SALTO_COMETA_MS,
  DURACAO_TROPECO_MS,
  desenharFaiscaDende,
  desenharZetaSonoDende,
} from './cenas'
import { desenharDende, type ExpressaoDende, type PoseExtraDende } from './dende'
import { DendeCanvas, type ContextoQuadroDende } from './DendeCanvas'
import { useRedeDende } from './useRedeDende'

const CICLO_BARRA_MS = 2600
const DURACAO_PULO_MS = 520
const PASSO_CAMINHADA_MS = 240
const PASSO_PX = 3
const DURACAO_DICA_MS = 3800
const COOLDOWN_COMETA_MS = 1200

/** Estado vivo do fio de progresso no cabeçalho compartilhado via ref (zero re-render no scroll). */
export type EstadoFioPasseio = {
  progresso: number
  cometaX: number
}

/** Propriedades do Dendê interativo que passeia no cabeçalho desktop (>= 1024 px). */
export type PropsPasseioDende = {
  readonly movimento: boolean
  readonly secaoAtiva: string
  readonly estadoFioRef?: RefObject<EstadoFioPasseio>
}

/**
 * Dendê 32-bit em canvas quadrado 1:1 (40x40 px CSS sobre grade lógica 40x40) no cabeçalho desktop:
 * - Caminha em passos discretos via relógio compartilhado (`registrarTarefaRelogio`, sem `setInterval`),
 *   pausando em hover/foco/pulo/cochilo ou `document.hidden`.
 * - Reage ao fio de progresso (`D-04=A`): pula sobre o cometa quando ele cruza sob os pés,
 *   tropeça raramente num pixel (a cada 16 passos) e cochila em `sleepy` no fim da página.
 * - Participa da Rede de Dendês (`D-01=A`) reagindo e notificando o próximo mascote visível.
 * - Em movimento reduzido (`!movimento`), fica estacionado em `translateX(0)`
 *   e renderizado em quadro estático (D-05 / WCAG 2.2.2 / X4).
 */
export function PasseioDende({ movimento, secaoAtiva, estadoFioRef }: PropsPasseioDende) {
  const { ativo, props } = useAtivo()
  const [dicaAberta, setDicaAberta] = useState(false)
  const trilhaRef = useRef<HTMLDivElement>(null)
  const botaoRef = useRef<HTMLButtonElement>(null)
  const ativoRef = useRef(ativo)
  const posXRef = useRef(0)
  const dirRef = useRef<1 | -1>(1)
  const passosRef = useRef(0)
  const puloInicioRef = useRef(0)
  const saltoCometaInicioRef = useRef(-DURACAO_SALTO_COMETA_MS)
  const ultimoCometaCooldownRef = useRef(-COOLDOWN_COMETA_MS)
  const tropecoInicioRef = useRef(-DURACAO_TROPECO_MS)
  const timerDicaRef = useRef(0)
  const { ecoRef, aoMudarVisibilidade, avisarRede } = useRedeDende('passeio', movimento)

  useEffect(() => {
    ativoRef.current = ativo
  }, [ativo])

  useEffect(() => {
    return () => {
      if (timerDicaRef.current !== 0) {
        window.clearTimeout(timerDicaRef.current)
        timerDicaRef.current = 0
      }
    }
  }, [])

  // Caminhada discreta agendada no relógio compartilhado (`relogio.ts`), eliminando `setInterval`.
  useEffect(() => {
    const trilha = trilhaRef.current
    const botao = botaoRef.current
    if (!trilha || !botao) return

    if (!movimento) {
      posXRef.current = 0
      dirRef.current = 1
      botao.style.transform = 'translateX(0px)'
      return
    }

    const ajustarLimite = () => {
      const maxX = Math.max(0, trilha.clientWidth - botao.offsetWidth)
      if (posXRef.current > maxX) {
        posXRef.current = maxX
        botao.style.transform = `translateX(${Math.round(posXRef.current)}px)`
      }
    }

    const tarefa = registrarTarefaRelogio({
      intervaloMs: PASSO_CAMINHADA_MS,
      aoTique(agoraMs) {
        if (document.hidden || ativoRef.current) return
        const estadoFio = estadoFioRef?.current
        // No fim da página (>= 96%), estaciona suavemente para cochilar (`D-04=A`).
        if (estadoFio && estadoFio.progresso >= 0.96) return

        // Verifica se o cometa do fio de progresso acabou de cruzar sob o Dendê.
        if (
          estadoFio &&
          estadoFio.progresso > 0.01 &&
          agoraMs - ultimoCometaCooldownRef.current >= COOLDOWN_COMETA_MS
        ) {
          const rectBotao = botao.getBoundingClientRect()
          const centroBotaoX = rectBotao.left + rectBotao.width / 2
          if (rectBotao.width > 0 && Math.abs(estadoFio.cometaX - centroBotaoX) <= 22) {
            saltoCometaInicioRef.current = agoraMs
            ultimoCometaCooldownRef.current = agoraMs
            return
          }
        }

        if (puloInicioRef.current > 0 && agoraMs - puloInicioRef.current < DURACAO_PULO_MS + 60) return
        if (agoraMs - saltoCometaInicioRef.current < DURACAO_SALTO_COMETA_MS) return
        if (agoraMs - tropecoInicioRef.current < DURACAO_TROPECO_MS) return

        const maxX = Math.max(0, trilha.clientWidth - botao.offsetWidth)
        if (maxX < 4) {
          posXRef.current = 0
          botao.style.transform = 'translateX(0px)'
          return
        }
        let proximo = posXRef.current + dirRef.current * PASSO_PX
        if (proximo >= maxX) {
          proximo = maxX
          dirRef.current = -1
        } else if (proximo <= 0) {
          proximo = 0
          dirRef.current = 1
        }
        posXRef.current = proximo
        passosRef.current += 1
        botao.style.transform = `translateX(${Math.round(proximo)}px)`

        // Tropeço raro e determinístico a cada 16 passos (sem aleatoriedade fora de controle).
        if (passosRef.current > 0 && passosRef.current % 16 === 0) {
          tropecoInicioRef.current = agoraMs
        }
      },
    })

    const aoVisibilidade = () => {
      if (document.hidden) tarefa.pausar()
      else tarefa.retomar(false)
    }

    if (!document.hidden) tarefa.retomar(false)
    window.addEventListener('resize', ajustarLimite, { passive: true })
    document.addEventListener('visibilitychange', aoVisibilidade)
    return () => {
      tarefa.destruir()
      window.removeEventListener('resize', ajustarLimite)
      document.removeEventListener('visibilitychange', aoVisibilidade)
    }
  }, [movimento, estadoFioRef])

  const acionarDica = useCallback(
    (emitirOnda: boolean, cx?: number, cy?: number) => {
      puloInicioRef.current = performance.now()
      setDicaAberta(true)
      if (timerDicaRef.current !== 0) window.clearTimeout(timerDicaRef.current)
      timerDicaRef.current = window.setTimeout(() => {
        timerDicaRef.current = 0
        setDicaAberta(false)
      }, DURACAO_DICA_MS)

      if (emitirOnda && movimento) {
        avisarRede('dourado')
        const rect = botaoRef.current?.getBoundingClientRect()
        const x = cx ?? (rect ? rect.left + rect.width / 2 : 0)
        const y = cy ?? (rect ? rect.top + rect.height / 2 : 0)
        if (x > 0 && y > 0) emitirFx({ tipo: 'ondas', x, y, cor: 'dourado' })
      }
    },
    [movimento, avisarRede],
  )

  const aoClicar = (e: MouseEvent<HTMLButtonElement>) => {
    const temCoord = e.clientX > 0 || e.clientY > 0
    acionarDica(true, temCoord ? e.clientX : undefined, temCoord ? e.clientY : undefined)
  }

  const aoFocar = (e: FocusEvent<HTMLButtonElement>) => {
    props.onFocus(e)
    if (e.currentTarget.matches(':focus-visible')) {
      acionarDica(false)
    }
  }

  const aoDesfocar = () => {
    props.onBlur()
    if (timerDicaRef.current !== 0) {
      window.clearTimeout(timerDicaRef.current)
      timerDicaRef.current = 0
    }
    setDicaAberta(false)
  }

  const desenharBarra = useCallback(
    (quadro: QuadroDual, paleta: PaletaPixel, ctx: ContextoQuadroDende) => {
      limparQuadro(quadro, paleta.fundoBaixo, 0)

      if (!ctx.movimento) {
        desenharDende(quadro, 7, 7, {
          body: paleta.dourado,
          shadow: paleta.acento,
          hi: paleta.estrela,
          tip: paleta.estrela,
          core: paleta.acento,
          fundo: paleta.fundoBaixo,
          estrela: paleta.estrela,
          estado: 'idle',
          spark: 0.24,
          groundShadow: true,
        })
        return
      }

      const puloMs = puloInicioRef.current > 0 ? ctx.tempoMs - puloInicioRef.current : -1
      const emPulo = puloMs >= 0 && puloMs < DURACAO_PULO_MS
      const saltoCometaMs = ctx.tempoMs - saltoCometaInicioRef.current
      const emSaltoCometa = !emPulo && saltoCometaMs >= 0 && saltoCometaMs < DURACAO_SALTO_COMETA_MS
      const tropecoMs = ctx.tempoMs - tropecoInicioRef.current
      const emTropeco = !emPulo && !emSaltoCometa && tropecoMs >= 0 && tropecoMs < DURACAO_TROPECO_MS
      const cochilando =
        !emPulo && !emSaltoCometa && !ativoRef.current && (estadoFioRef?.current?.progresso ?? 0) >= 0.96
      const eco = ecoRef.current
      const ecoMs = eco ? ctx.tempoMs - eco.instanteMs : -1
      const emEco =
        !emPulo &&
        !emSaltoCometa &&
        !emTropeco &&
        !cochilando &&
        eco !== null &&
        ecoMs >= 0 &&
        ecoMs < DURACAO_ECO_REDE_MS

      let oy = 7
      let crouch: -1 | 0 | 1 = 0
      let crownLag: -1 | 0 | 1 = 0
      let crownSway: -1 | 0 | 1 = 0
      let expr: ExpressaoDende = ativoRef.current ? 'happy' : 'normal'
      let pose: PoseExtraDende = 'padrao'
      let spark = ativoRef.current ? 0.68 : 0.28
      let pulseY: number | undefined
      let step = ativoRef.current ? 0 : (passosRef.current % 2) + 1
      let blink = false
      let wave: 0 | 1 | 2 | 3 = 0
      let lookX: -1 | 0 | 1 = ativoRef.current ? ctx.lookX : dirRef.current
      let lookY: -1 | 0 | 1 = ctx.lookY
      let faiscaPouso = false

      if (emPulo) {
        const p = puloMs / DURACAO_PULO_MS
        step = 0
        if (p < 0.2) {
          crouch = 1
          expr = 'focus'
          spark = 0.72
        } else if (p < 0.68) {
          const arco = (p - 0.2) / 0.48
          oy = 3
          crouch = -1
          crownLag = 1
          expr = 'happy'
          spark = 1
          pulseY = 21 - arco * 21
        } else if (p < 0.86) {
          crouch = 1
          crownLag = -1
          expr = 'happy'
          spark = 0.65
        } else {
          expr = 'happy'
          spark = 0.45
        }
      } else if (emSaltoCometa) {
        // D-04=A: salto acrobático sobre o cometa do fio de progresso.
        const p = saltoCometaMs / DURACAO_SALTO_COMETA_MS
        step = 0
        if (p < 0.2) {
          crouch = 1
          expr = 'focus'
          lookY = 1
          spark = 0.52
        } else if (p < 0.64) {
          const arco = (p - 0.2) / 0.44
          oy = 2
          crouch = -1
          crownLag = 1
          expr = 'happy'
          lookY = 1
          spark = 0.96
          pulseY = 19 - arco * 17
        } else if (p < 0.82) {
          crouch = 1
          crownLag = -1
          expr = 'happy'
          spark = 0.62
          faiscaPouso = true
        } else {
          expr = 'happy'
          spark = 0.4
        }
      } else if (emTropeco) {
        // D-04=A: tropeço rápido num pixel e recuperação bem-humorada.
        const p = tropecoMs / DURACAO_TROPECO_MS
        step = 0
        if (p < 0.55) {
          pose = 'tropeco'
          expr = 'surprised'
          lookY = 1
          spark = 0.58
        } else {
          crouch = -1
          expr = 'happy'
          spark = 0.48
        }
      } else if (cochilando) {
        // D-04=A: cochilo no fim da página.
        step = 0
        expr = 'sleepy'
        lookX = 0
        lookY = 1
        spark = 0.1
        const faseSono = (ctx.tempoMs % 2800) / 2800
        crownSway = faseSono < 0.5 ? 0 : 1
        crouch = faseSono > 0.4 && faseSono < 0.85 ? 1 : 0
        const subida = Math.floor(faseSono * 7)
        desenharZetaSonoDende(quadro, 30, Math.max(1, 9 - subida), 3, paleta.estrela, (1 - faseSono) * 0.8)
      } else if (emEco && eco) {
        step = 0
        expr = ecoMs < 360 ? 'surprised' : 'happy'
        lookX = eco.direcaoX
        lookY = 1
        crownSway = eco.direcaoX
        crouch = ecoMs < 240 ? 1 : ecoMs < 540 ? -1 : 0
        wave = ecoMs >= 260 && ecoMs < 760 ? (ecoMs < 500 ? 2 : 3) : 0
        spark = 0.84
      } else {
        const fase = (ctx.tempoMs % ctx.cicloMs) / ctx.cicloMs
        crownSway = fase < 0.25 ? 0 : fase < 0.5 ? 1 : fase < 0.75 ? 0 : -1
        blink = !ativoRef.current && fase > 0.93
      }

      desenharDende(quadro, 7, oy, {
        body: paleta.dourado,
        shadow: paleta.acento,
        hi: paleta.estrela,
        tip: paleta.estrela,
        core: paleta.acento,
        fundo: paleta.fundoBaixo,
        estrela: paleta.estrela,
        estado: cochilando ? 'sleepy' : emPulo || emSaltoCometa || ativoRef.current ? 'happy' : 'idle',
        pose,
        crouch,
        crownLag,
        crownSway,
        blink,
        expr,
        lookX,
        lookY,
        wave,
        step,
        spark,
        pulseY,
        flip: !cochilando && dirRef.current < 0,
        groundShadow: oy >= 5,
      })

      if (faiscaPouso) {
        desenharFaiscaDende(quadro, 20, 36, paleta.dourado, paleta.estrela, 1, 0.72)
      } else if (emEco && eco && ecoMs < 520) {
        const fx = eco.direcaoX < 0 ? 11 : 29
        desenharFaiscaDende(quadro, fx, 6, paleta.rgb[eco.cor], paleta.estrela, 2, 1 - ecoMs / 520)
      }
    },
    [ecoRef, estadoFioRef],
  )

  const dicaAtual = DICAS_DENDE_SECAO[secaoAtiva] ?? DICAS_DENDE_SECAO.topo ?? ''

  return (
    <div ref={trilhaRef} className="sinapse-passeio">
      <button
        ref={botaoRef}
        type="button"
        className="sinapse-passeio-btn"
        data-acao="dende:passeio"
        aria-label={CABECALHO_DENDE_ROTULO}
        data-efeito=""
        data-ativo={ativo ? 'true' : 'false'}
        onPointerEnter={props.onPointerEnter}
        onPointerLeave={props.onPointerLeave}
        onFocus={aoFocar}
        onBlur={aoDesfocar}
        onClick={aoClicar}
      >
        <DendeCanvas
          largura={40}
          altura={40}
          className="sinapse-mascote-dourado"
          movimento={movimento}
          estado={dicaAberta || ativo ? 'happy' : 'idle'}
          cicloMs={CICLO_BARRA_MS}
          desenhar={desenharBarra}
          aoMudarVisibilidade={aoMudarVisibilidade}
        />
      </button>
      <span
        className="sinapse-dende-dica"
        role="status"
        aria-live="polite"
        data-visivel={dicaAberta ? 'true' : 'false'}
      >
        {dicaAberta ? dicaAtual : ''}
      </span>
    </div>
  )
}
