'use client'

import dynamic from 'next/dynamic'
import { startTransition, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { prefereMovimentoReduzido } from '@/lib/capacidades'
import type { AssuntoWhatsApp } from '@/lib/contato'
import type { Servico } from '@/lib/oferta'
import { PULAR_CONTEUDO } from '@/lib/texto'
import { Cabecalho } from './Cabecalho'
import { Carregamento } from './Carregamento'
import { Contato, Rodape } from './Contato'
import { Hero } from './Hero'
import { Perguntas } from './Perguntas'
import { DitherDivider } from './pixel/DitherDivider'
import { Servicos } from './Servicos'
import { Sobre } from './Sobre'
import { comReserva } from './tardio'
import type { OrigemPausa } from './TeclaPausa'
import { Trabalhos } from './Trabalhos'

// Camadas canvas puramente visuais, carregadas depois da hidratação: ficam fora do JS inicial (G10) e nem são baixadas
// sob movimento reduzido.
const Fundo = dynamic(() => comReserva(import('./Fundo').then((m) => m.Fundo)), { ssr: false })
const CamadaFx = dynamic(() => comReserva(import('./pixel/CamadaFx').then((m) => m.CamadaFx)), { ssr: false })

/** Pedido externo para pré-selecionar e disparar um serviço específico na rede neural. */
export type PedidoServicoExterno = {
  readonly id: number
  readonly servico: Servico
}

function assinarMovimento(aoMudar: () => void): () => void {
  const consulta = window.matchMedia('(prefers-reduced-motion: reduce)')
  consulta.addEventListener('change', aoMudar)
  return () => consulta.removeEventListener('change', aoMudar)
}

/**
 * Invólucro da página, dono de `data-motion` ("normal" ou "reduzido"), `data-pronto`
 * (true depois da hidratação) e dos estados compartilhados (`pausa`, `raioX`, `aberturaSeq`, `servicoExterno`).
 * O HTML do servidor já traz o texto inteiro, os divisores Bayer 4x4 e os blocos estáticos (X3, X4, G10).
 */
export function Pagina({
  assinatura,
  fallbackBoot,
  blocoProcesso,
}: {
  readonly assinatura: ReactNode
  readonly fallbackBoot?: ReactNode
  readonly blocoProcesso?: ReactNode
}) {
  const [pronto, setPronto] = useState(false)
  const reduzido = useSyncExternalStore(assinarMovimento, prefereMovimentoReduzido, () => false)
  const [pausadoManual, setPausadoManual] = useState(false)
  const pausa: OrigemPausa = reduzido ? 'aparelho' : pausadoManual ? 'pessoa' : null
  const animacoesPausadas = pausa !== null
  const movimento = pronto && !animacoesPausadas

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
  const [secaoAtiva, setSecaoAtiva] = useState('topo')
  const [secoesVistas, setSecoesVistas] = useState<Readonly<Record<string, boolean>>>({})
  const [servicoExterno, setServicoExterno] = useState<PedidoServicoExterno | null>(null)
  const [assuntoContato, setAssuntoContato] = useState<AssuntoWhatsApp>('site')
  const [pulsoContato, setPulsoContato] = useState(0)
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

  const alternarAnimacoes = useCallback(() => {
    setPausadoManual((atual) => !atual)
  }, [])

  const selecionarServicoExterno = useCallback((servico: Servico) => {
    setServicoExterno({ id: ++seqServicoRef.current, servico })
  }, [])

  const escolherAssuntoContato = useCallback((assunto: AssuntoWhatsApp) => {
    setAssuntoContato(assunto)
    setPulsoContato((n) => n + 1)
  }, [])

  return (
    <div
      className="sinapse-invol"
      data-motion={animacoesPausadas ? 'reduzido' : 'normal'}
      data-pausado={animacoesPausadas ? 'true' : 'false'}
      data-pronto={pronto ? 'true' : 'false'}
      data-xray={raioX ? 'true' : 'false'}
      data-abertura-seq={aberturaSeq}
      data-servico-externo={servicoExterno?.servico}
    >
      <Carregamento ativo={movimento} sequenciaReplay={aberturaSeq} fallbackBoot={fallbackBoot} />
      {movimento && <Fundo ativo={movimento} secaoAtiva={secaoAtiva} />}
      {movimento && <CamadaFx ativo={movimento} />}
      <a href="#conteudo-principal" className="sinapse-pular-conteudo">
        {PULAR_CONTEUDO}
      </a>
      <Cabecalho movimento={movimento} secaoAtiva={secaoAtiva} aoMudarSecao={aoMudarSecao} />
      <main id="conteudo-principal" tabIndex={-1}>
        <Hero
          movimento={movimento}
          raioX={raioX}
          pausa={pausa}
          aoSelecionarServico={selecionarServicoExterno}
          aoAlternarAnimacoes={alternarAnimacoes}
        />
        <DitherDivider variante="ceu" passagem={Boolean(secoesVistas.servicos)} />
        <Servicos
          movimento={movimento}
          mascote={pronto}
          raioX={raioX}
          servicoExterno={servicoExterno}
          aoEscolherContato={escolherAssuntoContato}
          blocoProcesso={blocoProcesso}
        />
        <DitherDivider variante="ceu" passagem={Boolean(secoesVistas.trabalhos)} />
        <Trabalhos movimento={movimento} raioX={raioX} />
        <DitherDivider variante="trilha-pcb" passagem={Boolean(secoesVistas.quem)} />
        <Sobre movimento={movimento} raioX={raioX} aoAlternarRaioX={alternarRaioX} />
        <DitherDivider variante="crista-suave" passagem={Boolean(secoesVistas.perguntas)} />
        <Perguntas movimento={movimento} raioX={raioX} />
        <Contato
          movimento={movimento}
          raioX={raioX}
          assunto={assuntoContato}
          pulsoAssuntoExterno={pulsoContato}
          aoMudarAssunto={escolherAssuntoContato}
        />
      </main>
      <Rodape
        revelado={Boolean(secoesVistas.contato)}
        aoReverAbertura={() => {
          if (!animacoesPausadas) setAberturaSeq((n) => n + 1)
        }}
      />
      <div className="sinapse-assinatura">{assinatura}</div>
    </div>
  )
}
