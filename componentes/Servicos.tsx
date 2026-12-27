'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react'
import { SERVICOS, SERVICOS_PRATICA, type Servico } from '@/lib/oferta'
import {
  SPRITE_LED_SMD,
  SPRITE_SERVICO_MANUTENCAO,
  SPRITE_SERVICO_SITE,
  SPRITE_SERVICO_SISTEMA,
} from '@/lib/sprites/catalogo'
import type { SpritePixel, TokenCorSprite } from '@/lib/sprites/tipos'
import {
  FRASE_GIGANTE,
  REDE_BOTAO_RESTAURAR,
  REDE_BOTAO_RUIDO,
  REDE_DEMONSTRACAO_ROTULO,
  ROTULOS_SERVICOS_CURTOS,
  SERVICOS_APOIO,
  SERVICOS_LINHAS,
  SERVICOS_PRATICA_TITULO,
  SERVICOS_TITULO,
  SERVICOS_XRAY_TEXTO,
  fraseEstadoRede,
} from '@/lib/texto'
import { useAtivo } from './ativo'
import { baixarSecoes } from './baixar-arte'
import { Camada } from './Camada'
import type { EstadoArte } from './ligar'
import type { PedidoOperador } from './Operador'
import { emitirFx, type CorTokenFx } from './pixel/fx'
import { PixelSprite } from './pixel/PixelSprite'
import { PixelSpriteAnimado } from './pixel/PixelSpriteAnimado'
import type { AcaoRede, TelemetriaRede } from './Rede'
import { useProgresso, useRevelar } from './revelar'
import { comReserva } from './tardio'

function RedeReservada() {
  return (
    <div className="sinapse-rede sinapse-rede-standby" aria-hidden="true">
      <div className="sinapse-rede-standby-placa">
        <span className="sinapse-rede-standby-led" />
        <span className="sinapse-rede-standby-grade" />
        <span className="sinapse-rede-standby-portas">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  )
}

/** Sem o script da rede, a chave ainda leva ao serviço escolhido, e nada fica preso em "lendo" (X9). */
function RedeAusente({
  acao,
  aoVencer,
  aoLendo,
}: {
  readonly acao: AcaoRede | null
  readonly aoVencer: (servico: Servico) => void
  readonly aoLendo: (servico: Servico | null) => void
}) {
  useEffect(() => {
    if (!acao) return
    if (acao.tipo === 'servico') aoVencer(acao.servico)
    aoLendo(null)
  }, [acao, aoVencer, aoLendo])
  return <RedeReservada />
}

function OperadorReservado() {
  return (
    <span className="sinapse-operador" data-estado="parado" data-mascote="" aria-hidden="true">
      <canvas
        className="sinapse-mascote sinapse-operador-canvas"
        width={76}
        height={46}
        data-mascote=""
        aria-hidden="true"
      />
    </span>
  )
}

/** Sem o Dendê para encostar no conector, a reserva responde ao pedido: a rede só solta a onda depois disso. */
function OperadorAusente({ pedido }: { readonly pedido: PedidoOperador | null }) {
  useEffect(() => {
    pedido?.aoEncostar()
  }, [pedido])
  return <OperadorReservado />
}

function TrilhosReservados() {
  return (
    <div className="sinapse-trilhos-jaco-caixa sinapse-trilhos-jaco-standby" aria-hidden="true">
      <canvas className="sinapse-trilhos-jaco" width={320} height={44} aria-hidden="true" />
    </div>
  )
}

// Os motores canvas ficam fora do JS inicial (G10). A placa desligada (E-06=A) já sai no HTML com a altura final, então
// nada se move quando eles chegam.
const Rede = dynamic(
  () =>
    comReserva(
      baixarSecoes().then((m) => m.Rede),
      RedeAusente,
    ),
  { ssr: false, loading: RedeReservada },
)
const Operador = dynamic(
  () =>
    comReserva(
      baixarSecoes().then((m) => m.Operador),
      OperadorAusente,
    ),
  { ssr: false, loading: OperadorReservado },
)
const TrilhosEscadaJaco = dynamic(
  () =>
    comReserva(
      baixarSecoes().then((m) => m.TrilhosEscadaJaco),
      TrilhosReservados,
    ),
  { ssr: false, loading: TrilhosReservados },
)

const SPRITE_SERVICO: Readonly<Record<Servico, SpritePixel>> = {
  site: SPRITE_SERVICO_SITE,
  sistema: SPRITE_SERVICO_SISTEMA,
  manutencao: SPRITE_SERVICO_MANUTENCAO,
}

const LETRAS_TITULO: readonly string[] = [...SERVICOS_TITULO]
const PALAVRAS_FRASE: readonly string[] = FRASE_GIGANTE.split(' ')

const COR_FX_SERVICO: Readonly<Record<Servico, CorTokenFx>> = {
  site: 'azul',
  sistema: 'dourado',
  manutencao: 'pessego',
}

const COR_LED_SERVICO: Readonly<Record<Servico, TokenCorSprite>> = {
  site: 'azul',
  sistema: 'dourado',
  manutencao: 'pessego',
}

function ChaveServico({
  id,
  ativa,
  movimento,
  aoClicar,
}: {
  id: Servico
  ativa: boolean
  movimento: boolean
  aoClicar: (id: Servico) => void
}) {
  const { ativo, props } = useAtivo()
  return (
    <button
      type="button"
      className="sinapse-rede-chave sinapse-chave-tactil"
      data-acao={`servico:${id}`}
      data-servico={id}
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      aria-pressed={ativa}
      onClick={(e) => {
        aoClicar(id)
        if (!movimento) return
        const r = e.currentTarget.getBoundingClientRect()
        const x = e.clientX > 0 ? e.clientX : r.left + r.width / 2
        const y = e.clientY > 0 ? e.clientY : r.top + r.height / 2
        if (x > 0 && y > 0) emitirFx({ tipo: 'faisca', x, y, cor: COR_FX_SERVICO[id] })
      }}
      {...props}
    >
      <PixelSpriteAnimado
        sprite={SPRITE_LED_SMD}
        escala={2}
        cores={{ '@': COR_LED_SERVICO[id] }}
        className="sinapse-led-smd"
        classeTira="sinapse-led-smd-tira"
      />
      {ROTULOS_SERVICOS_CURTOS[id]}
    </button>
  )
}

function BotaoRuido({ aoClicar }: { aoClicar: () => void }) {
  const { ativo, props } = useAtivo()
  return (
    <button
      type="button"
      className="sinapse-rede-acao sinapse-chave-tactil"
      data-acao="baguncar"
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onClick={aoClicar}
      {...props}
    >
      <PixelSpriteAnimado
        sprite={SPRITE_LED_SMD}
        escala={2}
        cores={{ '@': 'rosa' }}
        className="sinapse-led-smd"
        classeTira="sinapse-led-smd-tira"
      />
      {REDE_BOTAO_RUIDO}
    </button>
  )
}

function BotaoRestaurar({ aoClicar }: { aoClicar: () => void }) {
  const { ativo, props } = useAtivo()
  return (
    <button
      type="button"
      className="sinapse-rede-restaurar sinapse-chave-tactil"
      data-acao="restaurar"
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onClick={aoClicar}
      {...props}
    >
      <PixelSpriteAnimado
        sprite={SPRITE_LED_SMD}
        escala={2}
        cores={{ '@': 'azul' }}
        className="sinapse-led-smd"
        classeTira="sinapse-led-smd-tira"
      />
      {REDE_BOTAO_RESTAURAR}
    </button>
  )
}

function CartaoServico({
  id,
  nome,
  vencedora,
  movimento,
  aoAtivar,
  aoEscolherContato,
}: {
  readonly id: Servico
  readonly nome: string
  readonly vencedora: boolean
  readonly movimento: boolean
  readonly aoAtivar?: (s: Servico) => void
  readonly aoEscolherContato?: (s: Servico) => void
}) {
  const { ativo, props } = useAtivo()
  const { ativo: praticaAtiva, props: praticaProps } = useAtivo()
  const anterior = useRef(false)
  const etapas = SERVICOS_PRATICA[id]

  // Só destaca a rede quando `useAtivo()` entra em `ativo` (mouse ou :focus-visible; toque fica no link).
  useEffect(() => {
    if (ativo && !anterior.current) aoAtivar?.(id)
    anterior.current = ativo
  }, [ativo, id, aoAtivar])

  const aoAlternarPratica = (e: SyntheticEvent<HTMLDetailsElement>) => {
    if (!movimento || !e.currentTarget.open) return
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      emitirFx({
        tipo: 'feixe',
        rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        cor: COR_FX_SERVICO[id],
      })
    }
  }

  return (
    <article className="sinapse-servico-item" data-servico={id} data-vencedora={vencedora ? 'true' : 'false'}>
      <a
        href="#contato"
        className="sinapse-servico"
        data-acao={`assunto:${id}`}
        data-servico={id}
        data-vencedora={vencedora ? 'true' : 'false'}
        data-efeito=""
        data-ativo={ativo ? 'true' : 'false'}
        onClick={() => aoEscolherContato?.(id)}
        {...props}
      >
        <div className="sinapse-servico-topo" data-arte="" aria-hidden="true">
          <span className="sinapse-servico-icone">
            <PixelSprite sprite={SPRITE_SERVICO[id]} escala={2} />
          </span>
          <span className="sinapse-servico-no">
            <i />
            <i />
            <i />
          </span>
        </div>
        <h3 className="sinapse-servico-nome">{nome}</h3>
        <p className="sinapse-servico-linha">{SERVICOS_LINHAS[id]}</p>
      </a>
      <details className="sinapse-servico-pratica" onToggle={aoAlternarPratica}>
        <summary
          className="sinapse-servico-pratica-resumo"
          data-acao="pratica"
          data-efeito=""
          data-ativo={praticaAtiva ? 'true' : 'false'}
          {...praticaProps}
        >
          <span className="sinapse-servico-pratica-mais" aria-hidden="true" />
          {SERVICOS_PRATICA_TITULO}
        </summary>
        <ol className="sinapse-servico-pratica-lista">
          {etapas.map((etapa) => (
            <li key={etapa.titulo} className="sinapse-servico-pratica-etapa">
              <strong className="sinapse-servico-pratica-etapa-titulo">{etapa.titulo}</strong>
              <span className="sinapse-servico-pratica-etapa-texto">{etapa.texto}</span>
            </li>
          ))}
        </ol>
      </details>
    </article>
  )
}

/**
 * Seção de Serviços (`#servicos`). No site calmo a rede não existe: escolher um serviço ou bagunçar chama `aoLigar`, e a
 * escolha espera em `acao` até a rede montar (X12). Passar o mouse nos cartões não liga nada.
 */
export function Servicos({
  arte,
  movimento,
  raioX = false,
  servicoExterno = null,
  aoEscolherContato,
  blocoProcesso,
  aoLigar,
}: {
  readonly arte: EstadoArte
  readonly movimento: boolean
  readonly raioX?: boolean
  readonly servicoExterno?: { readonly id: number; readonly servico: Servico } | null
  readonly aoEscolherContato?: (servico: Servico) => void
  readonly blocoProcesso?: ReactNode
  readonly aoLigar: () => void
}) {
  const [lendo, setLendo] = useState<Servico | null>(null)
  const [vencedora, setVencedora] = useState<Servico>('site')
  const [acao, setAcao] = useState<AcaoRede | null>(null)
  const [pedidoOperador, setPedidoOperador] = useState<PedidoOperador | null>(null)
  const [ligada, setLigada] = useState(false)
  const [telemetria, setTelemetria] = useState<TelemetriaRede | null>(null)
  const [pulsoTrilhos, setPulsoTrilhos] = useState(0)
  const [ruidoAtivo, setRuidoAtivo] = useState(false)
  const seqAcao = useRef(0)
  const seqOperador = useRef(0)
  const ultimoExternoRef = useRef(0)
  const timerRuidoRef = useRef(0)
  const palcoRef = useRef<HTMLDivElement>(null)
  const gradeRef = useRef<HTMLDivElement>(null)
  const titulo = useProgresso<HTMLHeadingElement>(movimento, 0.4)
  const [ref, visto] = useRevelar<HTMLElement>(movimento)
  const frase = useProgresso<HTMLParagraphElement>(movimento, 0.3)
  const calmo = arte === 'fora'
  const [estavaCalmo, setEstavaCalmo] = useState(calmo)

  // Desligar devolve a demonstração ao começo; sem isso, ligar de novo repetiria a última escolha.
  if (calmo !== estavaCalmo) {
    setEstavaCalmo(calmo)
    if (calmo) {
      setLendo(null)
      setVencedora('site')
      setAcao(null)
      setPedidoOperador(null)
      setTelemetria(null)
      setPulsoTrilhos(0)
      setRuidoAtivo(false)
    }
  }

  const dispararServico = useCallback((servico: Servico, clicado = false) => {
    setLendo(servico)
    setAcao({ id: ++seqAcao.current, tipo: 'servico', servico, clicado })
  }, [])

  useEffect(() => {
    if (!servicoExterno || servicoExterno.id === ultimoExternoRef.current) return
    ultimoExternoRef.current = servicoExterno.id
    const rafId = requestAnimationFrame(() => {
      dispararServico(servicoExterno.servico, true)
    })
    return () => cancelAnimationFrame(rafId)
  }, [servicoExterno, dispararServico])

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRuidoRef.current)
    }
  }, [])

  const dispararRuido = useCallback(() => {
    setAcao({ id: ++seqAcao.current, tipo: 'ruido' })
    if (!movimento) return
    setRuidoAtivo(true)
    window.clearTimeout(timerRuidoRef.current)
    timerRuidoRef.current = window.setTimeout(() => setRuidoAtivo(false), 440)
    const alvo = palcoRef.current?.querySelector('.sinapse-sensor-toque') ?? palcoRef.current
    const r = alvo?.getBoundingClientRect()
    if (r && r.width > 0 && r.height > 0) {
      emitirFx({ tipo: 'faisca', x: r.left + r.width / 2, y: r.top + r.height / 2, cor: 'rosa' })
    }
  }, [movimento])

  const dispararRestaurar = useCallback(() => {
    setAcao({ id: ++seqAcao.current, tipo: 'restaurar' })
    window.clearTimeout(timerRuidoRef.current)
    setRuidoAtivo(false)
    if (!movimento) return
    const alvo = palcoRef.current?.querySelector('.sinapse-sensor-toque') ?? palcoRef.current
    const r = alvo?.getBoundingClientRect()
    if (r && r.width > 0 && r.height > 0) {
      emitirFx({
        tipo: 'varredura',
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        cor: 'azul',
      })
    }
  }, [movimento])

  const escolherServico = (servico: Servico) => {
    dispararServico(servico, true)
    aoLigar()
  }

  const baguncar = () => {
    dispararRuido()
    aoLigar()
  }

  const pedirOperador = useCallback((rapido: boolean, servico: Servico, aoEncostar: () => void) => {
    setPedidoOperador({ id: ++seqOperador.current, rapido, servico, aoEncostar })
  }, [])

  const aoTelemetriaMudar = useCallback((dados: TelemetriaRede) => {
    // O ciclo automático inicial preserva o texto padrão para manter paridade estrita em X3/X4.
    if (dados.origem === 'ciclo') return
    setTelemetria(dados)
  }, [])

  const aoPulsoSaida = useCallback(() => {
    setPulsoTrilhos((n) => n + 1)
  }, [])

  const selecionado = lendo ?? vencedora
  const trocados = telemetria?.trocados ?? 0
  const textoTelemetria = fraseEstadoRede(
    telemetria && { ...telemetria, restaurada: telemetria.origem === 'restaurar' },
  )

  return (
    <section
      ref={ref}
      id="servicos"
      className="sinapse-secao sinapse-servicos"
      aria-labelledby="sinapse-servicos-titulo"
      data-visto={visto ? 'true' : 'false'}
    >
      <div className="sinapse-conteudo">
        <h2 id="sinapse-servicos-titulo" ref={titulo} className="sinapse-titulo-gigante" data-solto="">
          {LETRAS_TITULO.map((letra, i) => (
            <span key={i} className="sinapse-letra" style={{ '--i': i } as React.CSSProperties}>
              {letra}
            </span>
          ))}
        </h2>
        <p className="sinapse-servicos-apoio">{SERVICOS_APOIO}</p>
        {raioX && <p className="sinapse-xray-chip">{SERVICOS_XRAY_TEXTO}</p>}
        <div
          ref={gradeRef}
          className="sinapse-servicos-grade"
          data-lendo={lendo ?? 'nenhum'}
          data-vencedora={vencedora}
        >
          <div className="sinapse-rede-moldura" data-ligada={ligada ? 'true' : 'false'}>
            <p className="sinapse-rede-legenda">{REDE_DEMONSTRACAO_ROTULO}</p>
            <div className="sinapse-rede-barra" role="group" aria-label="Testar serviços na rede neural">
              <div className="sinapse-rede-chaves">
                {SERVICOS.map((s) => (
                  <ChaveServico
                    key={s.id}
                    id={s.id}
                    ativa={selecionado === s.id}
                    movimento={movimento}
                    aoClicar={escolherServico}
                  />
                ))}
              </div>
              <div className="sinapse-rede-acoes">
                {trocados > 0 && <BotaoRestaurar aoClicar={dispararRestaurar} />}
                <BotaoRuido aoClicar={baguncar} />
              </div>
            </div>
            {!calmo && (
              <div
                ref={palcoRef}
                className="sinapse-rede-palco"
                data-ruido={movimento && ruidoAtivo ? 'true' : undefined}
              >
                <Camada arte={arte} reserva={<RedeReservada />}>
                  <Rede
                    ativo={movimento}
                    acao={acao}
                    palcoRef={palcoRef}
                    gradeRef={gradeRef}
                    aoPedirOperador={pedirOperador}
                    aoLendo={setLendo}
                    aoVencer={setVencedora}
                    aoLigadaMudar={setLigada}
                    aoTelemetriaMudar={aoTelemetriaMudar}
                    aoPulsoSaida={aoPulsoSaida}
                  />
                </Camada>
                {movimento && ruidoAtivo && <span className="sinapse-rede-chuvisco" aria-hidden="true" />}
                <Camada arte={arte} reserva={<OperadorReservado />}>
                  <Operador movimento={movimento} pedido={pedidoOperador} />
                </Camada>
              </div>
            )}
            <p
              className="sinapse-rede-telemetria"
              role="status"
              aria-live="polite"
              data-editado={trocados > 0 ? 'true' : 'false'}
            >
              {textoTelemetria}
            </p>
          </div>
          <Camada arte={arte} reserva={<TrilhosReservados />}>
            <TrilhosEscadaJaco ativo={movimento} vencedora={vencedora} disparoId={pulsoTrilhos} gradeRef={gradeRef} />
          </Camada>
          <div className="sinapse-servicos-lista">
            {SERVICOS.map((s) => (
              <CartaoServico
                key={s.id}
                id={s.id}
                nome={s.nome}
                vencedora={vencedora === s.id}
                movimento={movimento}
                aoAtivar={calmo ? undefined : dispararServico}
                aoEscolherContato={aoEscolherContato}
              />
            ))}
          </div>
        </div>
        {blocoProcesso}
        <p ref={frase} className="sinapse-frase" data-solto="">
          {PALAVRAS_FRASE.map((palavra, i) => (
            <span
              key={i}
              className="sinapse-frase-palavra"
              style={{ '--i': i, '--n': PALAVRAS_FRASE.length } as React.CSSProperties}
            >
              {palavra}
              {i < PALAVRAS_FRASE.length - 1 ? ' ' : ''}
            </span>
          ))}
        </p>
      </div>
    </section>
  )
}
