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
import { useLigar } from './ligar'
import { Perguntas } from './Perguntas'
import { DitherDivider } from './pixel/DitherDivider'
import { adiantarPrimeiraTela, baixarEfeitos, baixarFundo } from './primeira-tela'
import { Servicos } from './Servicos'
import { Sobre } from './Sobre'
import { comReserva } from './tardio'
import { TeclaLigar } from './TeclaLigar'
import { Trabalhos } from './Trabalhos'

// Ficam fora do JS inicial (G10): baixam quando a pessoa chega na tecla e nem montam se o aparelho pede menos movimento.
const Fundo = dynamic(() => comReserva(baixarFundo().then((m) => m.Fundo)), { ssr: false })
const CamadaFx = dynamic(() => comReserva(baixarEfeitos().then((m) => m.CamadaFx)), { ssr: false })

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

  // No site calmo não há rede para mostrar a escolha: o atalho da faixa só leva até Serviços.
  const selecionarServicoExterno = useCallback(
    (servico: Servico) => {
      if (ligado) setServicoExterno({ id: ++seqServicoRef.current, servico })
    },
    [ligado],
  )

  const escolherAssuntoContato = useCallback((assunto: AssuntoWhatsApp) => {
    setAssuntoContato(assunto)
    setPulsoContato((n) => n + 1)
  }, [])

  return (
    <div
      className="sinapse-invol"
      data-modo={ligado ? 'ligado' : 'calmo'}
      data-motion={ligado && !reduzido ? 'normal' : 'reduzido'}
      data-camadas={completo ? 'todas' : undefined}
      data-pronto={pronto ? 'true' : 'false'}
      data-xray={raioX ? 'true' : 'false'}
      data-abertura-seq={aberturaSeq}
      data-servico-externo={servicoExterno?.servico}
    >
      {ligado && <Carregamento sequencia={aberturaSeq} movimento={!reduzido} />}
      {movimento && <Fundo ativo={movimento} secaoAtiva={secaoAtiva} />}
      {movimento && <CamadaFx ativo={movimento} />}
      <a href="#conteudo-principal" className="sinapse-pular-conteudo">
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
              aoAlternar={() => alternar(secaoAtiva)}
              aoAproximar={() => adiantarPrimeiraTela(reduzido)}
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
          aoEscolherContato={escolherAssuntoContato}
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
          pulsoAssuntoExterno={pulsoContato}
          aoMudarAssunto={escolherAssuntoContato}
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
