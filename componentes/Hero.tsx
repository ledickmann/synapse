'use client'

import dynamic from 'next/dynamic'
import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import type { Servico } from '@/lib/oferta'
import {
  APOIO,
  H1,
  HERO_PALAVRA_ACAO,
  HERO_XRAY_TEXTO,
  NOME_GIGANTE,
  PAPEIS_ATALHOS,
  type AtalhoPapel,
} from '@/lib/texto'
import { useAtivo } from './ativo'
import { BotaoWhatsApp } from './BotaoWhatsApp'
import { Camada } from './Camada'
import { Decodificar } from './Decodificar'
import type { EstadoArte } from './ligar'
import { emitirFx, type CorTokenFx } from './pixel/fx'
import { baixarPouso } from './primeira-tela'
import { comReserva } from './tardio'

function PousoReservado() {
  return (
    <span className="sinapse-pouso" aria-hidden="true">
      <span className="sinapse-pouso-btn">
        <canvas
          className="sinapse-mascote sinapse-mascote-canvas sinapse-mascote-pousado"
          width={48}
          height={48}
          data-mascote=""
        />
      </span>
    </span>
  )
}

const PousoDende = dynamic(
  () =>
    comReserva(
      baixarPouso().then((m) => m.PousoDende),
      PousoReservado,
    ),
  { ssr: false, loading: PousoReservado },
)

const CORES_PAPEL: readonly CorTokenFx[] = ['acento', 'dourado', 'azul', 'pessego', 'rosa']
const COOLDOWN_REDECOD_MS = 450

/** Propriedades da seção Hero (`#topo`). */
export type PropsHero = {
  readonly arte: EstadoArte
  readonly movimento: boolean
  readonly raioX: boolean
  readonly tecla: ReactNode
  readonly aoSelecionarServico: (servico: Servico) => void
}

function PalavraGigante({
  palavra,
  indice,
  movimento,
  aoDisparar,
}: {
  readonly palavra: string
  readonly indice: number
  readonly movimento: boolean
  readonly aoDisparar: () => void
}) {
  const { ativo, props } = useAtivo()
  const [gatilho, setGatilho] = useState(0)
  const btnRef = useRef<HTMLButtonElement>(null)
  const ultimoDisparoRef = useRef(0)

  const disparar = useCallback(
    (forcar: boolean) => {
      if (!movimento) return
      const agora = performance.now()
      if (!forcar && agora - ultimoDisparoRef.current < COOLDOWN_REDECOD_MS) return
      ultimoDisparoRef.current = agora
      setGatilho((n) => n + 1)
      aoDisparar()
      const rect = btnRef.current?.getBoundingClientRect()
      if (rect && rect.width > 0 && rect.height > 0) {
        emitirFx({
          tipo: 'brasas',
          rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
          cor: 'acento',
        })
      }
    },
    [movimento, aoDisparar],
  )

  const aoEntrar = (e: PointerEvent<HTMLButtonElement>) => {
    props.onPointerEnter(e)
    if (e.pointerType === 'mouse') disparar(false)
  }

  const aoFocar = (e: FocusEvent<HTMLButtonElement>) => {
    props.onFocus(e)
    if (e.currentTarget.matches(':focus-visible')) disparar(false)
  }

  const aoClicar = () => {
    disparar(true)
  }

  return (
    <button
      ref={btnRef}
      type="button"
      className="sinapse-palavra-btn"
      data-solto=""
      aria-label={`${palavra} — ${HERO_PALAVRA_ACAO}`}
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onPointerEnter={aoEntrar}
      onPointerLeave={props.onPointerLeave}
      onFocus={aoFocar}
      onBlur={props.onBlur}
      onClick={aoClicar}
    >
      <Decodificar texto={palavra} ativo={movimento} atraso={40 + indice * 40} duracao={320} gatilho={gatilho} />
    </button>
  )
}

function LinkPapel({
  item,
  indice,
  movimento,
  aoSelecionarServico,
}: {
  readonly item: AtalhoPapel
  readonly indice: number
  readonly movimento: boolean
  readonly aoSelecionarServico: (servico: Servico) => void
}) {
  const { ativo, props } = useAtivo()

  const aoClicar = (e: MouseEvent<HTMLAnchorElement>) => {
    if (movimento && (e.clientX > 0 || e.clientY > 0)) {
      const cor = CORES_PAPEL[indice % CORES_PAPEL.length] ?? 'dourado'
      emitirFx({ tipo: 'ondas', x: e.clientX, y: e.clientY, cor })
    }
    if (item.servico) {
      aoSelecionarServico(item.servico)
    }
  }

  return (
    <a
      href={item.href}
      className="sinapse-papel sinapse-papel-link"
      style={{ '--i': indice } as CSSProperties}
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onClick={aoClicar}
      {...props}
    >
      {' '}
      {item.rotulo}{' '}
    </a>
  )
}

/**
 * Faixa de ponta a ponta com atalhos: só uma cópia tem links (X2 e X3); as outras repetem as mesmas palavras em
 * `aria-hidden`. No computador, uma delas vem antes, para os links não saírem da janela no fim da volta.
 */
function Marquee({
  movimento,
  aoSelecionarServico,
}: {
  readonly movimento: boolean
  readonly aoSelecionarServico: (servico: Servico) => void
}) {
  const faixaEspelho = PAPEIS_ATALHOS.map((item, i) => (
    <span key={item.rotulo} className="sinapse-papel" style={{ '--i': i } as CSSProperties}>
      {' '}
      {item.rotulo}{' '}
    </span>
  ))

  return (
    <div className="sinapse-marquee">
      <div className="sinapse-marquee-janela">
        <div className="sinapse-marquee-trilho">
          <div className="sinapse-marquee-copia sinapse-marquee-copia-antes" aria-hidden="true">
            {faixaEspelho}
          </div>
          <div className="sinapse-marquee-copia">
            {PAPEIS_ATALHOS.map((item, i) => (
              <LinkPapel
                key={item.rotulo}
                item={item}
                indice={i}
                movimento={movimento}
                aoSelecionarServico={aoSelecionarServico}
              />
            ))}
          </div>
          <div className="sinapse-marquee-copia" aria-hidden="true">
            {faixaEspelho}
          </div>
          <div className="sinapse-marquee-copia" aria-hidden="true">
            {faixaEspelho}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Primeira dobra do site (`#topo`): nome gigante, com a `tecla` que liga a arte no fim dele, faixa de atalhos, `h1` e
 * botão do WhatsApp (X1, X3, G23). Só com a arte ligada as palavras viram botão, porque só aí o toque nelas faz algo.
 */
export function Hero({ arte, movimento, raioX, tecla, aoSelecionarServico }: PropsHero) {
  const [whatsappAtivo, setWhatsappAtivo] = useState(false)
  const [pulsoDende, setPulsoDende] = useState(0)

  const pulsarDende = useCallback(() => {
    setPulsoDende((n) => n + 1)
  }, [])

  return (
    <section className="sinapse-hero" id="topo" aria-labelledby="sinapse-h1">
      <p className="sinapse-nome" aria-label={NOME_GIGANTE.join(' ')}>
        {NOME_GIGANTE.map((palavra, i) => (
          <span key={palavra} className="sinapse-nome-linha" style={{ '--i': i } as CSSProperties}>
            {arte === 'fora' ? (
              <span className="sinapse-palavra" data-solto="">
                {palavra}
              </span>
            ) : (
              <PalavraGigante palavra={palavra} indice={i} movimento={movimento} aoDisparar={pulsarDende} />
            )}
            {i === 0 && (
              <Camada arte={arte} reserva={<PousoReservado />}>
                <PousoDende movimento={movimento} heroAtivo={whatsappAtivo} pulsoExterno={pulsoDende} />
              </Camada>
            )}
            {i === NOME_GIGANTE.length - 1 && tecla}
          </span>
        ))}
      </p>
      <Marquee movimento={movimento} aoSelecionarServico={aoSelecionarServico} />
      <div className="sinapse-hero-texto">
        <h1 id="sinapse-h1">{H1}</h1>
        <p className="sinapse-apoio">{APOIO}</p>
        <BotaoWhatsApp testid="whatsapp-hero" aoMudarAtivo={setWhatsappAtivo} />
        {raioX && <p className="sinapse-xray-chip">{HERO_XRAY_TEXTO}</p>}
      </div>
    </section>
  )
}
