'use client'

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
import { desenharDende, type EstadoDende, type ExpressaoDende } from './mascote/dende'
import { DendeCanvas, type ContextoQuadroDende } from './mascote/DendeCanvas'
import { limparQuadro, type QuadroDual } from './pixel/buffer'
import { emitirFx, type CorTokenFx } from './pixel/fx'
import { criarRampaPixel, type PaletaPixel, type Rgb } from './pixel/paleta'
import { PixelSprite } from './pixel/PixelSprite'
import { PixelSpriteAnimado } from './pixel/PixelSpriteAnimado'
import { useRevelar } from './revelar'

type FiltroPergunta = 'todas' | CategoriaPergunta

const CICLO_DENDE_PERGUNTAS_MS = 3800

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

function pontaDoFiltro(paleta: PaletaPixel, filtro: FiltroPergunta): Rgb {
  switch (filtro) {
    case 'comecar':
      return paleta.acento
    case 'atendimento':
      return paleta.azul
    case 'tecnico':
      return paleta.pessego
    case 'todas':
      return paleta.dourado
  }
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
      <summary data-efeito="" data-ativo={ativo ? 'true' : 'false'} {...props}>
        <span className="sinapse-pergunta-mais" aria-hidden="true" />
        {item.pergunta}
      </summary>
      <div ref={corpoRef} className="sinapse-pergunta-corpo">
        <p>{item.resposta}</p>
        {item.ponteContato && (
          <a
            href="#contato"
            className="sinapse-pergunta-ponte"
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
export function Perguntas({ movimento, raioX = false }: { readonly movimento: boolean; readonly raioX?: boolean }) {
  const [ref, visto] = useRevelar<HTMLElement>(movimento)
  const [filtro, setFiltro] = useState<FiltroPergunta>('todas')
  const [cicloFiltro, setCicloFiltro] = useState(0)
  const [abertas, setAbertas] = useState(0)
  const filtroRef = useRef<FiltroPergunta>('todas')
  const abertasRef = useRef(0)
  const listaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    filtroRef.current = filtro
    abertasRef.current = abertas
  }, [filtro, abertas])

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

  const desenharDendePerguntas = useCallback((quadro: QuadroDual, paleta: PaletaPixel, ctx: ContextoQuadroDende) => {
    limparQuadro(quadro, paleta.fundoBaixo, 0)
    const filtroAtual = filtroRef.current
    const temAberta = abertasRef.current > 0
    const rampaAzul = criarRampaPixel(paleta.azul, paleta, { fundo: paleta.fundoBaixo })
    const tip = pontaDoFiltro(paleta, filtroAtual)

    if (!ctx.movimento) {
      desenharDende(quadro, 7, 8, {
        body: paleta.azul,
        shadow: rampaAzul.sombra,
        hi: rampaAzul.claro,
        tip,
        core: paleta.dourado,
        fundo: paleta.fundoBaixo,
        estrela: paleta.estrela,
        estado: temAberta ? 'focus' : 'idle',
        expr: temAberta ? 'focus' : 'normal',
        spark: temAberta ? 0.6 : 0.25,
        groundShadow: true,
      })
      return
    }

    const fase = (ctx.tempoMs % ctx.cicloMs) / ctx.cicloMs
    const crownSway: -1 | 0 | 1 = fase < 0.25 ? 0 : fase < 0.5 ? 1 : fase < 0.75 ? 0 : -1
    const blink = fase > 0.92
    const estado: EstadoDende = temAberta ? 'focus' : filtroAtual !== 'todas' ? 'attention' : 'idle'
    const expr: ExpressaoDende = temAberta ? 'focus' : 'normal'
    const pulseY = fase > 0.56 && fase < 0.72 ? 22 - ((fase - 0.56) / 0.16) * 22 : undefined

    desenharDende(quadro, 7, 8, {
      body: paleta.azul,
      shadow: rampaAzul.sombra,
      hi: rampaAzul.claro,
      tip,
      core: paleta.dourado,
      fundo: paleta.fundoBaixo,
      estrela: paleta.estrela,
      estado,
      crownSway,
      blink,
      expr,
      lookX: ctx.lookX,
      lookY: ctx.lookY,
      spark: temAberta ? 0.68 : 0.32,
      pulseY,
      groundShadow: true,
    })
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
          <h2 id="sinapse-perguntas-titulo" className="sinapse-h2">
            {PERGUNTAS_TITULO}
          </h2>
          <span className="sinapse-perguntas-mascote" aria-hidden="true">
            <DendeCanvas
              largura={40}
              altura={40}
              className="sinapse-mascote-perguntas"
              movimento={movimento}
              estado={abertas > 0 ? 'focus' : 'idle'}
              cicloMs={CICLO_DENDE_PERGUNTAS_MS}
              desenhar={desenharDendePerguntas}
            />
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
