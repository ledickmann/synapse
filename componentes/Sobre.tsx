'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { urlHttpsSegura } from '@/lib/dados-estruturados'
import { MUNICIPIO } from '@/lib/marca'
import { PERFIL_LINKEDIN, TRAJETORIA, linhasCondicionais } from '@/lib/oferta'
import {
  AVISO_NOVA_ABA,
  COORDENADAS,
  SOBRE_DESTAQUE,
  SOBRE_DIP_DESCRICAO,
  SOBRE_DIP_RAIO_X,
  SOBRE_LIDE,
  SOBRE_LINKEDIN_ROTULO,
  SOBRE_ROTAS,
  SOBRE_TITULO,
  SOBRE_TRAJETORIA_TITULO,
  SOBRE_XRAY_TEXTO,
  TRECHOS,
  coordenadaFormatada,
} from '@/lib/texto'
import { SPRITE_JANELA_SAIDA, SPRITE_PINO, SPRITE_SINAL } from '@/lib/sprites/catalogo'
import { useAtivo } from './ativo'
import { baixarSecoes } from './baixar-arte'
import { BotaoWhatsApp } from './BotaoWhatsApp'
import { Camada } from './Camada'
import type { EstadoArte } from './ligar'
import { LinhaDireta } from './LinhaDireta'
import type { PedidoDaPlaca } from './Memoria'
import type { ModoRam } from './memoria/foco'
import { MemoriaReservada } from './memoria/Pente'
import { Monograma } from './Monograma'
import { emitirFx } from './pixel/fx'
import { PixelSprite } from './pixel/PixelSprite'
import { PixelSpriteAnimado } from './pixel/PixelSpriteAnimado'
import { useRevelar } from './revelar'
import { comReserva } from './tardio'

function LeitorReservado() {
  return (
    <span className="sinapse-ram-mascote" aria-hidden="true">
      <span className="sinapse-ram-mascote-btn" />
    </span>
  )
}

const LeitorDende = dynamic(
  () =>
    comReserva(
      baixarSecoes().then((m) => m.LeitorDende),
      LeitorReservado,
    ),
  { ssr: false, loading: LeitorReservado },
)

const Memoria = dynamic(
  () =>
    comReserva(
      baixarSecoes().then((m) => m.Memoria),
      MemoriaReservada,
    ),
  { ssr: false, loading: MemoriaReservada },
)

const COORDENADA_GRAUS = coordenadaFormatada()
const LINHAS_CONDICIONAIS = linhasCondicionais()
const LINKEDIN_HREF = urlHttpsSegura(PERFIL_LINKEDIN)

/** Os trechos de script são desenhados por `content: attr(...)`: decoração que não vira texto (X3). */
function Trechos() {
  return (
    <div className="sinapse-trechos" aria-hidden="true">
      {TRECHOS.map((linhas, i) => (
        <span
          key={i}
          className="sinapse-trecho"
          data-texto={linhas.join('\n')}
          style={{ '--i': i } as React.CSSProperties}
        />
      ))}
    </div>
  )
}

/** Pino em pixel art (10x10 -> 20x20, 2x inteiro) para atendimento presencial em Blumenau e região. */
function IconePino() {
  return <PixelSprite sprite={SPRITE_PINO} escala={2} className="sinapse-rota-icone sinapse-rota-icone-perto" />
}

/** Antena e ondas em pixel art (10x10 -> 20x20, 2x inteiro) para atendimento à distância em todo o Brasil. */
function IconeSinal() {
  return <PixelSprite sprite={SPRITE_SINAL} escala={2} className="sinapse-rota-icone sinapse-rota-icone-longe" />
}

type PulsoPlaca = 'nenhum' | 'leitura' | 'escrita'

/** Seção Quem faz (`#quem`): o documento de quem faz e a placa interativa, que nunca mostra o telefone (X7). */
export function Sobre({
  arte,
  movimento,
  raioX = false,
  aoAlternarRaioX,
}: {
  readonly arte: EstadoArte
  readonly movimento: boolean
  readonly raioX?: boolean
  readonly aoAlternarRaioX?: () => void
}) {
  const [ref, visto] = useRevelar<HTMLElement>(movimento)
  const linhaDireta = useAtivo()
  const coord = useAtivo()
  const dip = useAtivo()
  const linkedin = useAtivo()
  const [decimal, setDecimal] = useState(false)
  const [modoRam, setModoRam] = useState<ModoRam>('leitura')
  const [pulso, setPulso] = useState<PulsoPlaca>('nenhum')
  const [pedido, setPedido] = useState<PedidoDaPlaca | null>(null)
  const timerPulso = useRef(0)
  const calmo = arte === 'fora'
  const [estavaCalmo, setEstavaCalmo] = useState(calmo)

  // A memória nasce sem pedidos guardados; sem isso, ligar repetiria o último toque nas coordenadas ou no Dendê leitor.
  if (calmo !== estavaCalmo) {
    setEstavaCalmo(calmo)
    setModoRam('leitura')
    setPulso('nenhum')
    setPedido(null)
  }

  const pulsarTrilhas = useCallback(
    (tipo: Exclude<PulsoPlaca, 'nenhum'>) => {
      if (!movimento) return
      setPulso(tipo)
      window.clearTimeout(timerPulso.current)
      timerPulso.current = window.setTimeout(() => setPulso('nenhum'), 900)
    },
    [movimento],
  )

  useEffect(() => () => window.clearTimeout(timerPulso.current), [])

  const pedir = useCallback((tipo: PedidoDaPlaca['tipo']) => {
    setPedido((antes) => ({ id: (antes?.id ?? 0) + 1, tipo }))
  }, [])
  const aoLer = useCallback(() => pulsarTrilhas('leitura'), [pulsarTrilhas])

  const aoClicarCoordenadas = (evento: MouseEvent<HTMLButtonElement>) => {
    setDecimal((anterior) => !anterior)
    pulsarTrilhas('leitura')
    pedir('coordenadas')
    if (movimento) {
      const rect = evento.currentTarget.getBoundingClientRect()
      const x = evento.clientX > 0 ? evento.clientX : rect.left + rect.width / 2
      const y = evento.clientY > 0 ? evento.clientY : rect.top + rect.height / 2
      if (x > 0 && y > 0) emitirFx({ tipo: 'pcb', x, y, cor: 'azul' })
    }
  }

  const aoAcionarLeitor = useCallback(() => {
    pedir('proximo')
    aoLer()
  }, [pedir, aoLer])

  const aoClicarDip = (evento: MouseEvent<HTMLButtonElement>) => {
    aoAlternarRaioX?.()
    if (movimento) {
      const rect = evento.currentTarget.getBoundingClientRect()
      const x = evento.clientX > 0 ? evento.clientX : rect.left + rect.width / 2
      const y = evento.clientY > 0 ? evento.clientY : rect.top + rect.height / 2
      if (x > 0 && y > 0) emitirFx({ tipo: 'pcb', x, y, cor: !raioX ? 'dourado' : 'azul' })
    }
  }

  return (
    <section
      ref={ref}
      id="quem"
      className="sinapse-secao sinapse-sobre"
      aria-labelledby="sinapse-sobre-titulo"
      data-visto={visto ? 'true' : 'false'}
    >
      {!calmo && <Trechos />}
      <div className="sinapse-conteudo sinapse-sobre-grade">
        <div className="sinapse-sobre-texto">
          <div className="sinapse-sobre-cabecalho">
            <h2 id="sinapse-sobre-titulo" className="sinapse-h2 sinapse-titulo-trilha">
              {SOBRE_TITULO}
              <span className="sinapse-titulo-pcb" data-arte="" aria-hidden="true" />
            </h2>
            <div className="sinapse-sobre-marca" aria-hidden="true">
              <Monograma />
              <span className="sinapse-sobre-barra" />
            </div>
          </div>

          <p className="sinapse-sobre-lide">{SOBRE_LIDE}</p>

          <p className="sinapse-sobre-destaque">
            <span className="sinapse-sobre-marcador" data-arte="" aria-hidden="true">
              <i />
              <i />
            </span>
            {SOBRE_DESTAQUE}
          </p>

          <div className="sinapse-sobre-trajetoria-bloco">
            <h3 className="sinapse-sobre-subtitulo">{SOBRE_TRAJETORIA_TITULO}</h3>
            <ul className="sinapse-sobre-trajetoria">
              {TRAJETORIA.map((marco) => (
                <li key={marco.id} className="sinapse-sobre-marco">
                  <div className="sinapse-sobre-marco-topo">
                    <strong className="sinapse-sobre-marco-titulo">{marco.titulo}</strong>
                    <span className="sinapse-sobre-marco-periodo">{marco.periodo}</span>
                  </div>
                  <p className="sinapse-sobre-marco-resumo">{marco.resumo}</p>
                </li>
              ))}
            </ul>
          </div>

          {LINHAS_CONDICIONAIS.map((linha) => (
            <p key={linha} className="sinapse-sobre-condicional">
              {linha}
            </p>
          ))}

          <ul className="sinapse-sobre-rotas">
            <li className="sinapse-sobre-rota">
              <IconePino />
              <span>{SOBRE_ROTAS.perto}</span>
            </li>
            <li className="sinapse-sobre-rota">
              <IconeSinal />
              <span>{SOBRE_ROTAS.longe}</span>
            </li>
          </ul>

          <div className="sinapse-sobre-acoes">
            <BotaoWhatsApp testid="whatsapp-sobre" className="sinapse-botao-contextual" />
            {LINKEDIN_HREF && (
              <a
                href={LINKEDIN_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="sinapse-sobre-linkedin"
                data-acao="outro"
                data-efeito=""
                data-ativo={linkedin.ativo ? 'true' : 'false'}
                {...linkedin.props}
              >
                <span>{SOBRE_LINKEDIN_ROTULO}</span>
                <PixelSpriteAnimado
                  sprite={SPRITE_JANELA_SAIDA}
                  escala={2}
                  className="sinapse-saida-janela"
                  classeTira="sinapse-saida-janela-tira"
                />
                <span className="sinapse-so-leitor">{` ${AVISO_NOVA_ABA}`}</span>
              </a>
            )}
          </div>
        </div>

        <div className="sinapse-sobre-dados" data-modo={modoRam} data-pulso={pulso}>
          <div className="sinapse-placa-topo">
            <div className="sinapse-placa-coord-bloco">
              <button
                type="button"
                className="sinapse-coordenadas"
                data-acao="coordenadas"
                data-efeito=""
                data-ativo={coord.ativo ? 'true' : 'false'}
                aria-pressed={decimal}
                onClick={aoClicarCoordenadas}
                {...coord.props}
              >
                <span className="sinapse-so-leitor">{`Coordenadas de ${MUNICIPIO}: `}</span>
                <span className="sinapse-coordenadas-topo" aria-hidden="true">
                  <i className="sinapse-coordenadas-led" data-arte="" />
                  <span className="sinapse-coordenadas-tag" data-tag={decimal ? 'decimal' : 'graus'} />
                </span>
                <span className="sinapse-coordenadas-linhas">
                  <span className="sinapse-coordenada">{decimal ? COORDENADAS.lat : COORDENADA_GRAUS.lat}</span>{' '}
                  <span className="sinapse-coordenada">{decimal ? COORDENADAS.lon : COORDENADA_GRAUS.lon}</span>
                </span>
                <span className="sinapse-so-leitor">, alternar entre graus e decimal</span>
              </button>
              <span className="sinapse-placa-trilha sinapse-placa-trilha-topo" data-arte="" aria-hidden="true" />
            </div>

            <Camada arte={arte} reserva={<LeitorReservado />}>
              <LeitorDende movimento={movimento} modo={modoRam} aoAcionar={aoAcionarLeitor} />
            </Camada>
          </div>

          <Camada arte={arte} reserva={<MemoriaReservada />}>
            <Memoria
              movimento={movimento}
              lendoAssinatura={linhaDireta.ativo}
              pedido={pedido}
              aoMudarModo={setModoRam}
              aoLer={aoLer}
            />
          </Camada>

          <div className="sinapse-placa-base">
            <span className="sinapse-placa-trilha sinapse-placa-trilha-base" data-arte="" aria-hidden="true" />
            <LinhaDireta ativo={linhaDireta.ativo} eventos={linhaDireta.props} />

            <button
              type="button"
              className="sinapse-dip-btn sinapse-chave-tactil"
              data-acao="bastidores"
              aria-pressed={raioX}
              aria-describedby="sinapse-dip-desc"
              data-efeito=""
              data-ativo={dip.ativo ? 'true' : 'false'}
              onClick={aoClicarDip}
              {...dip.props}
            >
              <span className="sinapse-dip-trilho" aria-hidden="true">
                <span className="sinapse-dip-pino" />
              </span>
              <span className="sinapse-dip-rotulo">{SOBRE_DIP_RAIO_X}</span>
            </button>

            <p id="sinapse-dip-desc" className="sinapse-dip-desc">
              {SOBRE_DIP_DESCRICAO}
            </p>
          </div>
        </div>
      </div>
      {raioX && (
        <div className="sinapse-conteudo">
          <p className="sinapse-xray-chip">{SOBRE_XRAY_TEXTO}</p>
        </div>
      )}
    </section>
  )
}
