'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ToggleEvent } from 'react'
import { PERGUNTAS, type CategoriaPergunta, type Pergunta as ItemPergunta } from '@/lib/oferta'
import {
  SPRITE_FAQ_ATENDIMENTO,
  SPRITE_FAQ_COMECAR,
  SPRITE_FAQ_TECNICO,
  SPRITE_FAQ_TODAS,
  SPRITE_JANELA_SAIDA,
} from '@/lib/sprites/catalogo'
import type { SpritePixel } from '@/lib/sprites/tipos'
import {
  PERGUNTAS_FILTROS,
  PERGUNTAS_FILTRO_ROTULO,
  PERGUNTAS_PONTE_CONTATO,
  PERGUNTAS_TITULO,
  PERGUNTAS_XRAY_TEXTO,
} from '@/lib/texto'
import { useAtivo } from './ativo'
import { baixarSecoes } from './baixar-arte'
import { Camada } from './Camada'
import type { EstadoArte } from './ligar'
import { emitirFx, type CorTokenFx } from './pixel/fx'
import { PixelSprite } from './pixel/PixelSprite'
import { PixelSpriteAnimado } from './pixel/PixelSpriteAnimado'
import { useRevelar } from './revelar'
import { comReserva } from './tardio'

function PerguntasDendeReservado() {
  return (
    <canvas
      className="sinapse-mascote sinapse-mascote-canvas sinapse-mascote-perguntas"
      width={40}
      height={40}
      data-mascote=""
      aria-hidden="true"
    />
  )
}

const PerguntasDende = dynamic(
  () =>
    comReserva(
      baixarSecoes().then((m) => m.PerguntasDende),
      PerguntasDendeReservado,
    ),
  { ssr: false, loading: PerguntasDendeReservado },
)

type FiltroPergunta = 'todas' | CategoriaPergunta

const COR_FILTRO: Readonly<Record<FiltroPergunta, CorTokenFx>> = {
  todas: 'dourado',
  comecar: 'acento',
  atendimento: 'azul',
  tecnico: 'pessego',
}

const SPRITE_FILTRO: Readonly<Record<FiltroPergunta, SpritePixel>> = {
  todas: SPRITE_FAQ_TODAS,
  comecar: SPRITE_FAQ_COMECAR,
  atendimento: SPRITE_FAQ_ATENDIMENTO,
  tecnico: SPRITE_FAQ_TECNICO,
}

function BotaoFiltroPergunta({
  id,
  rotulo,
  selecionado,
  movimento,
  aoSelecionar,
}: {
  readonly id: FiltroPergunta
  readonly rotulo: string
  readonly selecionado: boolean
  readonly movimento: boolean
  readonly aoSelecionar: (id: FiltroPergunta) => void
}) {
  const { ativo, props } = useAtivo()

  const aoClicar = (e: MouseEvent<HTMLButtonElement>) => {
    aoSelecionar(id)
    if (!movimento) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX > 0 ? e.clientX : rect.left + rect.width / 2
    const y = e.clientY > 0 ? e.clientY : rect.top + rect.height / 2
    if (x > 0 && y > 0) emitirFx({ tipo: 'faisca', x, y, cor: COR_FILTRO[id] })
  }

  return (
    <button
      type="button"
      className="sinapse-perguntas-filtro sinapse-chave-tactil"
      data-categoria={id}
      data-acao={`filtro-perguntas:${id}`}
      aria-pressed={selecionado}
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onClick={aoClicar}
      {...props}
    >
      <PixelSprite sprite={SPRITE_FILTRO[id]} escala={2} className="sinapse-perguntas-filtro-icone" />
      {rotulo}
    </button>
  )
}

function Pergunta({
  item,
  indice,
  movimento,
  aoMudarAberta,
}: {
  readonly item: ItemPergunta
  readonly indice: number
  readonly movimento: boolean
  readonly aoMudarAberta: (aberta: boolean) => void
}) {
  const { ativo, props } = useAtivo()
  const ponte = useAtivo()
  const [aberta, setAberta] = useState(false)
  const corpoRef = useRef<HTMLDivElement>(null)
  const rafFeixeRef = useRef(0)

  useEffect(() => {
    return () => {
      if (rafFeixeRef.current !== 0) {
        cancelAnimationFrame(rafFeixeRef.current)
        rafFeixeRef.current = 0
      }
    }
  }, [])

  const aoAlternar = (e: ToggleEvent<HTMLDetailsElement>) => {
    const abertoAgora = e.currentTarget.open
    setAberta(abertoAgora)
    aoMudarAberta(abertoAgora)
    if (rafFeixeRef.current !== 0) {
      cancelAnimationFrame(rafFeixeRef.current)
      rafFeixeRef.current = 0
    }
    if (abertoAgora && movimento) {
      rafFeixeRef.current = requestAnimationFrame(() => {
        rafFeixeRef.current = 0
        const rect = corpoRef.current?.getBoundingClientRect()
        if (rect && rect.width > 0 && rect.height > 0) {
          emitirFx({
            tipo: 'feixe',
            rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
            cor: 'acento',
          })
        }
      })
    }
  }

  return (
    <details
      className="sinapse-pergunta"
      data-categoria={item.categoria}
      style={{ '--i': indice } as CSSProperties}
      onToggle={aoAlternar}
    >
      <summary
        data-acao={`pergunta:${PERGUNTAS.indexOf(item)}`}
        data-efeito=""
        data-ativo={ativo ? 'true' : 'false'}
        {...props}
      >
        <span className="sinapse-pergunta-mais" aria-hidden="true" />
        {item.pergunta}
      </summary>
      <div ref={corpoRef} className="sinapse-pergunta-corpo">
        <p>{item.resposta}</p>
        {item.ponteContato && (
          <a
            href="#contato"
            className="sinapse-pergunta-ponte"
            data-acao="outro"
            data-efeito={aberta ? '' : undefined}
            data-ativo={ponte.ativo ? 'true' : 'false'}
            {...ponte.props}
          >
            <span>{PERGUNTAS_PONTE_CONTATO}</span>
            <PixelSpriteAnimado
              sprite={SPRITE_JANELA_SAIDA}
              escala={2}
              className="sinapse-saida-janela"
              classeTira="sinapse-saida-janela-tira"
            />
          </a>
        )}
      </div>
    </details>
  )
}

/**
 * Seção de perguntas frequentes (`#perguntas`): coluna centralizada no desktop (`>= 1024 px`),
 * Dendê 32-bit em escala inteira (`40x40`/`80x80`) reagindo à categoria e às respostas abertas,
 * filtros progressivos com ícones pixel art `20x20` (`2x`), acordeões `<details>` sem frestas
 * vazando o fundo e PixelFX `varredura`/`feixe`.
 */
export function Perguntas({
  arte,
  movimento,
  raioX = false,
}: {
  readonly arte: EstadoArte
  readonly movimento: boolean
  readonly raioX?: boolean
}) {
  const [ref, visto] = useRevelar<HTMLElement>(movimento)
  const [filtro, setFiltro] = useState<FiltroPergunta>('todas')
  const [cicloFiltro, setCicloFiltro] = useState(0)
  const [abertas, setAbertas] = useState(0)
  const listaRef = useRef<HTMLDivElement>(null)

  const escolherFiltro = useCallback(
    (proximo: FiltroPergunta) => {
      setFiltro(proximo)
      setCicloFiltro((c) => c + 1)
      setAbertas(0)
      if (!movimento) return
      const r = listaRef.current?.getBoundingClientRect()
      if (r && r.width > 0 && r.height > 0) {
        emitirFx({
          tipo: 'varredura',
          rect: { left: r.left, top: r.top, width: r.width, height: Math.min(r.height, 140) },
          cor: COR_FILTRO[proximo],
        })
      }
    },
    [movimento],
  )

  const aoMudarAberta = useCallback((aberta: boolean) => {
    setAbertas((n) => Math.max(0, n + (aberta ? 1 : -1)))
  }, [])

  const perguntasVisiveis = filtro === 'todas' ? PERGUNTAS : PERGUNTAS.filter((p) => p.categoria === filtro)

  return (
    <section
      ref={ref}
      id="perguntas"
      className="sinapse-secao sinapse-perguntas"
      aria-labelledby="sinapse-perguntas-titulo"
      data-visto={visto ? 'true' : 'false'}
    >
      <div className="sinapse-conteudo sinapse-conteudo-estreito sinapse-perguntas-conteudo">
        <div className="sinapse-perguntas-topo">
          <h2 id="sinapse-perguntas-titulo" className="sinapse-h2" data-solto="">
            {PERGUNTAS_TITULO}
          </h2>
          <span className="sinapse-perguntas-mascote" data-arte="" aria-hidden="true">
            <Camada arte={arte} reserva={<PerguntasDendeReservado />}>
              <PerguntasDende movimento={movimento} filtro={filtro} abertas={abertas} />
            </Camada>
          </span>
        </div>
        {raioX && <p className="sinapse-xray-chip">{PERGUNTAS_XRAY_TEXTO}</p>}
        <div className="sinapse-perguntas-filtros" role="group" aria-label={PERGUNTAS_FILTRO_ROTULO}>
          {PERGUNTAS_FILTROS.map((opcao) => (
            <BotaoFiltroPergunta
              key={opcao.id}
              id={opcao.id}
              rotulo={opcao.rotulo}
              selecionado={filtro === opcao.id}
              movimento={movimento}
              aoSelecionar={escolherFiltro}
            />
          ))}
        </div>
        <div
          ref={listaRef}
          className="sinapse-perguntas-lista"
          data-filtro={filtro}
          data-roteando={cicloFiltro > 0 ? 'true' : undefined}
        >
          {perguntasVisiveis.map((p, i) => (
            <Pergunta
              key={cicloFiltro > 0 ? `${cicloFiltro}-${p.pergunta}` : p.pergunta}
              item={p}
              indice={i}
              movimento={movimento}
              aoMudarAberta={aoMudarAberta}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
