'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { linkWhatsApp } from '@/lib/contato'
import { urlHttpsSegura } from '@/lib/dados-estruturados'
import { MUNICIPIO } from '@/lib/marca'
import { PERFIL_LINKEDIN, TRAJETORIA, linhasCondicionais } from '@/lib/oferta'
import {
  AVISO_NOVA_ABA,
  COORDENADAS,
  SOBRE_ATENDIMENTO,
  SOBRE_BOTAO_COPIAR,
  SOBRE_COPIADO_STATUS,
  SOBRE_COPIAR_INDISPONIVEL,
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
  numeroFormatado,
} from '@/lib/texto'
import {
  SPRITE_CONVERSA,
  SPRITE_COPIAR,
  SPRITE_COPIAR_ERRO,
  SPRITE_COPIAR_OK,
  SPRITE_JANELA_SAIDA,
  SPRITE_PINO,
  SPRITE_SINAL,
} from '@/lib/sprites/catalogo'
import { useAtivo } from './ativo'
import { BotaoWhatsApp } from './BotaoWhatsApp'
import { Memoria, type ModoRam, type PulsoRam } from './Memoria'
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
      import('./mascote/LeitorDende').then((m) => m.LeitorDende),
      LeitorReservado,
    ),
  { ssr: false, loading: LeitorReservado },
)

const COORDENADA_GRAUS = coordenadaFormatada()
const LINHAS_CONDICIONAIS = linhasCondicionais()
const TELEFONE_FORMATADO = numeroFormatado()
const WHATSAPP_HREF = linkWhatsApp()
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

/** Balão de conversa em pixel art (10x10 -> 20x20, 2x inteiro), sem imitar ícone de marca. */
function IconeConversa() {
  return <PixelSprite sprite={SPRITE_CONVERSA} escala={2} className="sinapse-numero-icone" />
}

/** Ícone pixelado (8x8 -> 16x16, 2x inteiro) de cópia para o botão "Copiar número". */
function IconeCopiar() {
  return <PixelSprite sprite={SPRITE_COPIAR} escala={2} className="sinapse-acao-icone" />
}

/** Tenta copiar texto via Clipboard API e, em contextos sem permissão/HTTP local, recorre a textarea temporária. */
async function copiarTextoSeguro(texto: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(texto)
      return true
    }
  } catch {
    // Segue para fallback abaixo quando a permissão da Clipboard API não está concedida.
  }

  if (typeof document === 'undefined' || !document.body) return false
  const campo = document.createElement('textarea')
  campo.value = texto
  campo.setAttribute('readonly', '')
  campo.setAttribute('aria-hidden', 'true')
  campo.style.position = 'fixed'
  campo.style.opacity = '0'
  campo.style.pointerEvents = 'none'
  document.body.appendChild(campo)
  try {
    campo.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    campo.remove()
  }
}

type PulsoPlaca = 'nenhum' | 'leitura' | 'escrita' | 'copiado'

/**
 * Seção Quem faz (`#quem`): documento de apresentação à esquerda (trajetória confirmada,
 * `linhasCondicionais()` com formação da UNIVALI, rotas e link verificado do LinkedIn)
 * e placa de hardware interativa à direita (leitor LCD de coordenadas, pente de RAM em slot DIMM com
 * holograma 32-bit `"DLK"`, Dendê leitor rosa interativo, mostrador de WhatsApp em linha única validado
 * pelo X7 e faixa de ações com `Copiar número` e chave DIP `"Bastidores técnicos"`).
 */
export function Sobre({
  movimento,
  raioX = false,
  aoAlternarRaioX,
}: {
  readonly movimento: boolean
  readonly raioX?: boolean
  readonly aoAlternarRaioX?: () => void
}) {
  const [ref, visto] = useRevelar<HTMLElement>(movimento)
  const numero = useAtivo()
  const coord = useAtivo()
  const copiar = useAtivo()
  const dip = useAtivo()
  const linkedin = useAtivo()
  const [decimal, setDecimal] = useState(false)
  const [modoRam, setModoRam] = useState<ModoRam>('leitura')
  const [pulso, setPulso] = useState<PulsoPlaca>('nenhum')
  const [pulsoExterno, setPulsoExterno] = useState<PulsoRam | null>(null)
  const [gatilhoCiclo, setGatilhoCiclo] = useState(0)
  const [copiado, setCopiado] = useState(false)
  const [copiaFalhou, setCopiaFalhou] = useState(false)
  const [falhaAnim, setFalhaAnim] = useState(false)
  const [statusCopia, setStatusCopia] = useState('')
  const [sinalCopia, setSinalCopia] = useState<{ readonly id: number; readonly ok: boolean } | null>(null)
  const seqPulso = useRef(0)
  const seqCopia = useRef(0)
  const timerPulso = useRef(0)
  const timerCopia = useRef(0)
  const montadoRef = useRef(true)

  const pulsarTrilhas = useCallback(
    (tipo: Exclude<PulsoPlaca, 'nenhum'>) => {
      if (!movimento) return
      setPulso(tipo)
      window.clearTimeout(timerPulso.current)
      timerPulso.current = window.setTimeout(() => setPulso('nenhum'), 900)
    },
    [movimento],
  )

  useEffect(() => {
    montadoRef.current = true
    return () => {
      montadoRef.current = false
      window.clearTimeout(timerPulso.current)
      window.clearTimeout(timerCopia.current)
    }
  }, [])

  const aoClicarCoordenadas = (evento: MouseEvent<HTMLButtonElement>) => {
    setDecimal((anterior) => !anterior)
    pulsarTrilhas('leitura')
    setPulsoExterno({ id: ++seqPulso.current, modo: 'leitura' })
    if (movimento) {
      const rect = evento.currentTarget.getBoundingClientRect()
      const x = evento.clientX > 0 ? evento.clientX : rect.left + rect.width / 2
      const y = evento.clientY > 0 ? evento.clientY : rect.top + rect.height / 2
      if (x > 0 && y > 0) emitirFx({ tipo: 'pcb', x, y, cor: 'azul' })
    }
  }

  const aoAcionarLeitor = useCallback(() => {
    setGatilhoCiclo((n) => n + 1)
  }, [])

  const aoCopiarNumero = async (evento: MouseEvent<HTMLButtonElement>) => {
    const rect = evento.currentTarget.getBoundingClientRect()
    const x = evento.clientX > 0 ? evento.clientX : rect.left + rect.width / 2
    const y = evento.clientY > 0 ? evento.clientY : rect.top + rect.height / 2

    const ok = await copiarTextoSeguro(TELEFONE_FORMATADO)

    if (!montadoRef.current) return

    setCopiado(ok)
    setCopiaFalhou(!ok)
    setFalhaAnim(!ok)
    setSinalCopia({ id: ++seqCopia.current, ok })
    setStatusCopia(ok ? SOBRE_COPIADO_STATUS : SOBRE_COPIAR_INDISPONIVEL)
    window.clearTimeout(timerCopia.current)
    timerCopia.current = window.setTimeout(() => {
      if (!montadoRef.current) return
      setCopiado(false)
      setFalhaAnim(false)
    }, 2400)

    if (ok) {
      pulsarTrilhas('copiado')
      if (movimento && x > 0 && y > 0) {
        emitirFx({ tipo: 'selo', x, y, texto: '+COPIADO', cor: 'whatsapp' })
      }
    } else if (movimento && x > 0 && y > 0) {
      emitirFx({ tipo: 'faisca', x, y, cor: 'acento' })
    }
  }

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
      <Trechos />
      <div className="sinapse-conteudo sinapse-sobre-grade">
        <div className="sinapse-sobre-texto">
          <div className="sinapse-sobre-cabecalho">
            <h2 id="sinapse-sobre-titulo" className="sinapse-h2 sinapse-titulo-trilha">
              {SOBRE_TITULO}
              <span className="sinapse-titulo-pcb" aria-hidden="true" />
            </h2>
            <div className="sinapse-sobre-marca" aria-hidden="true">
              <Monograma />
              <span className="sinapse-sobre-barra" />
            </div>
          </div>

          <p className="sinapse-sobre-lide">{SOBRE_LIDE}</p>

          <p className="sinapse-sobre-atendimento">
            <span className="sinapse-sobre-marcador" aria-hidden="true">
              <i />
              <i />
            </span>
            {SOBRE_ATENDIMENTO}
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
                data-efeito=""
                data-ativo={coord.ativo ? 'true' : 'false'}
                aria-pressed={decimal}
                onClick={aoClicarCoordenadas}
                {...coord.props}
              >
                <span className="sinapse-so-leitor">{`Coordenadas de ${MUNICIPIO}: `}</span>
                <span className="sinapse-coordenadas-topo" aria-hidden="true">
                  <i className="sinapse-coordenadas-led" />
                  <span className="sinapse-coordenadas-tag" data-tag={decimal ? 'decimal' : 'graus'} />
                </span>
                <span className="sinapse-coordenadas-linhas">
                  <span className="sinapse-coordenada">{decimal ? COORDENADAS.lat : COORDENADA_GRAUS.lat}</span>{' '}
                  <span className="sinapse-coordenada">{decimal ? COORDENADAS.lon : COORDENADA_GRAUS.lon}</span>
                </span>
                <span className="sinapse-so-leitor">, alternar entre graus e decimal</span>
              </button>
              <span className="sinapse-placa-trilha sinapse-placa-trilha-topo" aria-hidden="true" />
            </div>

            <LeitorDende movimento={movimento} modo={modoRam} aoAcionar={aoAcionarLeitor} sinalCopia={sinalCopia} />
          </div>

          <Memoria
            ativo={movimento}
            modo={modoRam}
            escrevendo={numero.ativo}
            pulsoExterno={pulsoExterno}
            gatilhoCiclo={gatilhoCiclo}
            aoMudarModo={setModoRam}
            aoInteragir={pulsarTrilhas}
          />

          <div className="sinapse-placa-base">
            <span className="sinapse-placa-trilha sinapse-placa-trilha-base" aria-hidden="true" />
            <a
              href={WHATSAPP_HREF}
              className="sinapse-numero"
              data-efeito=""
              data-ativo={numero.ativo ? 'true' : 'false'}
              {...numero.props}
            >
              <span className="sinapse-numero-cabecalho">
                <IconeConversa />
                <span className="sinapse-numero-rotulo">WhatsApp </span>
              </span>
              <span className="sinapse-numero-digitos">{TELEFONE_FORMATADO}</span>
            </a>

            <div className="sinapse-placa-acoes">
              <button
                type="button"
                className="sinapse-copiar-btn"
                data-efeito=""
                data-ativo={copiar.ativo ? 'true' : 'false'}
                data-copiado={copiado ? 'true' : 'false'}
                data-falhou={falhaAnim ? 'true' : 'false'}
                onClick={aoCopiarNumero}
                {...copiar.props}
              >
                {copiado ? (
                  <PixelSpriteAnimado
                    sprite={SPRITE_COPIAR_OK}
                    escala={2}
                    className="sinapse-acao-icone sinapse-copiar-anim"
                    classeTira="sinapse-copiar-ok-tira"
                  />
                ) : falhaAnim ? (
                  <PixelSpriteAnimado
                    sprite={SPRITE_COPIAR_ERRO}
                    escala={2}
                    className="sinapse-acao-icone sinapse-copiar-anim"
                    classeTira="sinapse-copiar-erro-tira"
                  />
                ) : (
                  <IconeCopiar />
                )}
                <span>{SOBRE_BOTAO_COPIAR}</span>
                <span className="sinapse-copiar-scan" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="sinapse-dip-btn sinapse-chave-tactil"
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
            </div>

            <p id="sinapse-dip-desc" className="sinapse-dip-desc">
              {SOBRE_DIP_DESCRICAO}
            </p>

            <span
              className="sinapse-copiado-status"
              role="status"
              aria-live="polite"
              data-erro={copiaFalhou ? 'true' : undefined}
            >
              {statusCopia}
            </span>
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
