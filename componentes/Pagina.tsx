'use client'

import dynamic from 'next/dynamic'
import { startTransition, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { prefereMovimentoReduzido } from '@/lib/capacidades'
import type { AssuntoWhatsApp } from '@/lib/contato'
import type { Servico } from '@/lib/oferta'
import { PULAR_CONTEUDO } from '@/lib/texto'
import { adiantarPrimeiraTela, baixarArte } from './baixar-arte'
import { Cabecalho } from './Cabecalho'
import { Contato, Rodape } from './Contato'
import { Hero } from './Hero'
import { useLigar } from './ligar'
import type { Toque } from './mundo/palco'
import { Perguntas } from './Perguntas'
import { DitherDivider } from './pixel/DitherDivider'
import { Servicos } from './Servicos'
import { Sobre } from './Sobre'
import { comReserva } from './tardio'
import { TeclaLigar } from './TeclaLigar'
import { Trabalhos } from './Trabalhos'

/** Se o script do mundo não chega, a página não espera por ele: fica o fundo liso, com tudo legível (X9). */
function SemMundo({
  sequencia,
  aoAbrir,
}: {
  readonly sequencia: number
  readonly aoAbrir: (sequencia: number) => void
}) {
  useEffect(() => aoAbrir(sequencia), [sequencia, aoAbrir])
  return null
}

// Ficam fora do JS inicial (G10): baixam quando a pessoa chega na tecla.
const Mundo = dynamic(
  () =>
    comReserva(
      baixarArte().then((m) => m.Mundo),
      SemMundo,
    ),
  { ssr: false },
)
const Voos = dynamic(() => comReserva(baixarArte().then((m) => m.Voos)), { ssr: false })
const CamadaFx = dynamic(() => comReserva(baixarArte().then((m) => m.CamadaFx)), { ssr: false })

/** Pedido externo para pré-selecionar e disparar um serviço específico na rede neural. */
export type PedidoServicoExterno = {
  readonly id: number
  readonly servico: Servico
}

/** Meio do botão ou link acionado, por mouse, dedo ou teclado: é de lá que o mundo nasce. */
function lerToque(alvo: EventTarget): Toque {
  const elemento = alvo instanceof Element ? (alvo.closest('button, a') ?? alvo) : document.documentElement
  const { left, top, width, height } = elemento.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2, quandoMs: performance.now() }
}

/** Guarda no invólucro onde o Contato começa: enquanto o mundo não o cobre, ele continua na cor calma dele. */
function medirContato(invol: HTMLElement): void {
  const contato = invol.querySelector<HTMLElement>('#contato')
  if (!contato) return
  const alto = invol.getBoundingClientRect().bottom - contato.getBoundingClientRect().top
  invol.style.setProperty('--alto-do-contato', `${Math.round(alto)}px`)
}

function assinarMovimento(aoMudar: () => void): () => void {
  const consulta = window.matchMedia('(prefers-reduced-motion: reduce)')
  consulta.addEventListener('change', aoMudar)
  return () => consulta.removeEventListener('change', aoMudar)
}

/**
 * Invólucro da página. `data-modo` diz se a arte está ligada; `data-motion` só é "normal" com ela ligada num aparelho
 * que aceita movimento. O HTML do servidor é o site calmo, com o texto inteiro (X3, X4, X12).
 */
export function Pagina({
  assinatura,
  blocoProcesso,
}: {
  readonly assinatura: ReactNode
  readonly blocoProcesso?: ReactNode
}) {
  const [pronto, setPronto] = useState(false)
  const reduzido = useSyncExternalStore(assinarMovimento, prefereMovimentoReduzido, () => false)
  const { ligado, montada, completo, ligar, alternar, arteDe } = useLigar()
  const movimento = montada && !reduzido

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      startTransition(() => {
        setPronto(true)
      })
    })
    return () => cancelAnimationFrame(rafId)
  }, [])
  const [raioX, setRaioX] = useState(false)
  const [aberturaSeq, setAberturaSeq] = useState(0)
  const [abertura, setAbertura] = useState<number | null>(null)
  const toqueRef = useRef<Toque>({ x: 0, y: 0, quandoMs: 0 })
  const [secaoAtiva, setSecaoAtiva] = useState('topo')
  const [secoesVistas, setSecoesVistas] = useState<Readonly<Record<string, boolean>>>({})
  const [servicoExterno, setServicoExterno] = useState<PedidoServicoExterno | null>(null)
  const [assuntoContato, setAssuntoContato] = useState<AssuntoWhatsApp>('site')
  const seqServicoRef = useRef(0)

  const aoMudarSecao = useCallback((id: string) => {
    setSecaoAtiva(id)
    if (id !== 'topo') {
      setSecoesVistas((atual) => (atual[id] ? atual : { ...atual, [id]: true }))
    }
  }, [])

  const alternarRaioX = useCallback(() => {
    setRaioX((atual) => !atual)
  }, [])

  // No site calmo não há rede para mostrar a escolha: o atalho da faixa só leva até Serviços.
  const selecionarServicoExterno = useCallback(
    (servico: Servico) => {
      if (ligado) setServicoExterno({ id: ++seqServicoRef.current, servico })
    },
    [ligado],
  )

  return (
    <div
      className="sinapse-invol"
      data-modo={ligado ? 'ligado' : 'calmo'}
      data-motion={ligado && !reduzido ? 'normal' : 'reduzido'}
      data-camadas={completo ? 'todas' : undefined}
      data-pronto={pronto ? 'true' : 'false'}
      data-xray={raioX ? 'true' : 'false'}
      data-abertura-seq={aberturaSeq}
      data-entrada={ligado ? (abertura === aberturaSeq ? 'fim' : 'tocando') : undefined}
      data-servico-externo={servicoExterno?.servico}
      onClickCapture={(evento) => {
        // Um clique enquanto o mundo ainda nasce não muda o ponto de onde ele sai.
        if (ligado && abertura !== aberturaSeq) return
        toqueRef.current = lerToque(evento.target)
        medirContato(evento.currentTarget)
      }}
    >
      {montada && <Mundo movimento={movimento} sequencia={aberturaSeq} toqueRef={toqueRef} aoAbrir={setAbertura} />}
      {movimento && <CamadaFx ativo={movimento} />}
      {montada && <Voos movimento={movimento} aberta={abertura === aberturaSeq} secao={secaoAtiva} />}
      <a href="#conteudo-principal" className="sinapse-pular-conteudo" data-acao="outro">
        {PULAR_CONTEUDO}
      </a>
      <Cabecalho arte={montada} movimento={movimento} secaoAtiva={secaoAtiva} aoMudarSecao={aoMudarSecao} />
      <main id="conteudo-principal" tabIndex={-1}>
        <Hero
          arte={arteDe('topo')}
          movimento={movimento}
          raioX={raioX}
          aoSelecionarServico={selecionarServicoExterno}
          tecla={
            <TeclaLigar
              ligado={ligado}
              menosMovimento={reduzido}
              aoAlternar={() => {
                setAbertura(null)
                alternar(secaoAtiva)
              }}
              aoAproximar={adiantarPrimeiraTela}
            />
          }
        />
        <DitherDivider variante="ceu" passagem={Boolean(secoesVistas.servicos)} />
        <Servicos
          arte={arteDe('servicos')}
          movimento={movimento}
          raioX={raioX}
          aoLigar={() => ligar('servicos')}
          servicoExterno={servicoExterno}
          aoEscolherContato={setAssuntoContato}
          blocoProcesso={blocoProcesso}
        />
        <DitherDivider variante="ceu" passagem={Boolean(secoesVistas.trabalhos)} />
        <Trabalhos arte={arteDe('trabalhos')} movimento={movimento} raioX={raioX} />
        <DitherDivider variante="trilha-pcb" passagem={Boolean(secoesVistas.quem)} />
        <Sobre arte={arteDe('quem')} movimento={movimento} raioX={raioX} aoAlternarRaioX={alternarRaioX} />
        <DitherDivider variante="crista-suave" passagem={Boolean(secoesVistas.perguntas)} />
        <Perguntas arte={arteDe('perguntas')} movimento={movimento} raioX={raioX} />
        <Contato
          arte={arteDe('contato')}
          movimento={movimento}
          raioX={raioX}
          assunto={assuntoContato}
          aoMudarAssunto={setAssuntoContato}
        />
      </main>
      <Rodape
        revelado={Boolean(secoesVistas.contato)}
        aoReverAbertura={() => {
          if (ligado) setAberturaSeq((n) => n + 1)
          else ligar(secaoAtiva)
        }}
      />
      <div className="sinapse-assinatura">{assinatura}</div>
    </div>
  )
}
