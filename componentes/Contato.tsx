'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import {
  OPCOES_ASSUNTO_WHATSAPP,
  OPCOES_FORMATO_WHATSAPP,
  linkWhatsApp,
  montarMensagemWhatsApp,
  type AssuntoWhatsApp,
  type FormatoWhatsApp,
} from '@/lib/contato'
import { SPRITE_FAISCA_TOPO, SPRITE_LED_SMD, SPRITE_LOSANGO_REPLAY, SPRITE_MINI_NEURONIO } from '@/lib/sprites/catalogo'
import {
  CONTATO_CARGA_DICA,
  CONTATO_MONTADOR_ASSUNTO,
  CONTATO_MONTADOR_FORMATO,
  CONTATO_MONTADOR_PREVIA_ROTULO,
  CONTATO_TEXTO,
  CONTATO_TITULO,
  CONTATO_XRAY_TEXTO,
  NAV,
  RODAPE_REVER_ABERTURA,
  RODAPE_TOPO,
} from '@/lib/texto'
import { useAtivo } from './ativo'
import { baixarSecoes } from './baixar-arte'
import { BotaoWhatsApp } from './BotaoWhatsApp'
import { Camada } from './Camada'
import type { EstadoArte } from './ligar'
import { emitirFx } from './pixel/fx'
import { PixelSpriteAnimado } from './pixel/PixelSpriteAnimado'
import { dividirTrechoAlterado } from './pixel/trecho'
import { useRevelar } from './revelar'
import { comReserva } from './tardio'

function AcenoReservado() {
  return (
    <span className="sinapse-aceno" aria-hidden="true">
      <span className="sinapse-aceno-btn" />
    </span>
  )
}

const AcenoDende = dynamic(
  () =>
    comReserva(
      baixarSecoes().then((m) => m.AcenoDende),
      AcenoReservado,
    ),
  { ssr: false, loading: AcenoReservado },
)

function LinkRodape({ href, rotulo }: { readonly href: string; readonly rotulo: string }) {
  const { ativo, props } = useAtivo()
  const ehTopo = href === '#topo'
  return (
    <a
      href={href}
      className="sinapse-rodape-link"
      data-acao={`secao:${href.slice(1)}`}
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      {...props}
    >
      <PixelSpriteAnimado
        sprite={ehTopo ? SPRITE_FAISCA_TOPO : SPRITE_MINI_NEURONIO}
        escala={2}
        className="sinapse-nav-neuronio sinapse-rodape-icone"
        classeTira={ehTopo ? 'sinapse-rodape-topo-tira' : 'sinapse-nav-neuronio-tira'}
      />
      <span>{rotulo}</span>
      <span className="sinapse-nav-fio" aria-hidden="true" />
    </a>
  )
}

function BotaoReverAbertura({ aoClicar }: { readonly aoClicar: () => void }) {
  const { ativo, props } = useAtivo()
  return (
    <button
      type="button"
      className="sinapse-rodape-link sinapse-rodape-botao"
      data-acao="outro"
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onClick={aoClicar}
      {...props}
    >
      <PixelSpriteAnimado
        sprite={SPRITE_LOSANGO_REPLAY}
        escala={2}
        className="sinapse-nav-neuronio sinapse-rodape-icone"
        classeTira="sinapse-rodape-replay-tira"
      />
      <span>{RODAPE_REVER_ABERTURA}</span>
      <span className="sinapse-nav-fio" aria-hidden="true" />
    </button>
  )
}

function ChipMontador({
  rotulo,
  selecionado,
  grupo,
  valor,
  movimento,
  aoClicarChip,
}: {
  readonly rotulo: string
  readonly selecionado: boolean
  readonly grupo: 'assunto' | 'formato'
  readonly valor: string
  readonly movimento: boolean
  readonly aoClicarChip: () => void
}) {
  const { ativo, props } = useAtivo()

  const aoClicar = (e: MouseEvent<HTMLButtonElement>) => {
    aoClicarChip()
    if (!movimento) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX > 0 ? e.clientX : rect.left + rect.width / 2
    const y = e.clientY > 0 ? e.clientY : rect.top + rect.height / 2
    if (x > 0 && y > 0) emitirFx({ tipo: 'faisca', x, y, cor: 'whatsapp' })
  }

  return (
    <button
      type="button"
      className="sinapse-montador-chip sinapse-chave-tactil"
      data-grupo={grupo}
      data-valor={valor}
      data-acao={`${grupo}:${valor}`}
      aria-pressed={selecionado}
      data-efeito=""
      data-ativo={ativo ? 'true' : 'false'}
      onClick={aoClicar}
      {...props}
    >
      <PixelSpriteAnimado
        sprite={SPRITE_LED_SMD}
        escala={2}
        className="sinapse-led-smd"
        classeTira="sinapse-led-smd-tira"
      />
      {rotulo}
    </button>
  )
}

/**
 * Fora de `main`. A assinatura, logo abaixo, já leva o nome, então o rodapé traz a navegação do cabeçalho,
 * o botão de replay da abertura e a volta ao topo.
 */
export function Rodape({
  aoReverAbertura,
  revelado = false,
}: {
  readonly aoReverAbertura?: () => void
  readonly revelado?: boolean
}) {
  return (
    <footer className="sinapse-rodape" data-revelado={revelado ? 'true' : undefined}>
      <span className="sinapse-rodape-placa-chao" data-arte="" aria-hidden="true" />
      <nav className="sinapse-rodape-nav" aria-label="Seções, no rodapé">
        {NAV.map((item) => (
          <LinkRodape key={item.href} {...item} />
        ))}
      </nav>
      <div className="sinapse-rodape-acoes">
        <BotaoReverAbertura aoClicar={() => aoReverAbertura?.()} />
        <LinkRodape href="#topo" rotulo={RODAPE_TOPO} />
      </div>
    </footer>
  )
}

/**
 * Seção de Contato (`#contato`). O Montador nasce na mensagem padrão, para o link e o texto da carga serem os
 * do servidor (G4, X3); `assunto` e `aoMudarAssunto` o ligam aos cartões de Serviços.
 */
export function Contato({
  arte,
  movimento,
  raioX = false,
  assunto: assuntoControlado,
  pulsoAssuntoExterno = 0,
  aoMudarAssunto,
}: {
  readonly arte: EstadoArte
  readonly movimento: boolean
  readonly raioX?: boolean
  readonly assunto?: AssuntoWhatsApp
  readonly pulsoAssuntoExterno?: number
  readonly aoMudarAssunto?: (assunto: AssuntoWhatsApp) => void
}) {
  const [ref, visto] = useRevelar<HTMLElement>(movimento)
  const [assuntoLocal, setAssuntoLocal] = useState<AssuntoWhatsApp>('site')
  const [formato, setFormato] = useState<FormatoWhatsApp>('qualquer')
  const [botaoAtivo, setBotaoAtivo] = useState(false)
  const [pulsoLocal, setPulsoLocal] = useState(0)
  const [direcaoChip, setDirecaoChip] = useState<-1 | 0 | 1>(0)
  const [digitacao, setDigitacao] = useState<{
    readonly prefixo: string
    readonly alterado: string
    readonly visiveis: number
  } | null>(null)
  const previaRef = useRef<HTMLDivElement>(null)
  const timerDigRef = useRef(0)

  const assunto = assuntoControlado ?? assuntoLocal
  const pulsoDende = pulsoLocal + pulsoAssuntoExterno
  const mensagem = montarMensagemWhatsApp(assunto, formato)
  const hrefWhatsApp = linkWhatsApp(mensagem)

  useEffect(() => {
    return () => {
      window.clearTimeout(timerDigRef.current)
    }
  }, [])

  const iniciarRedigitacao = (anterior: string, proxima: string) => {
    window.clearTimeout(timerDigRef.current)
    if (!movimento || anterior === proxima) {
      setDigitacao(null)
      return
    }
    const { prefixo, alterado } = dividirTrechoAlterado(anterior, proxima)
    if (!alterado) {
      setDigitacao(null)
      return
    }
    const totalPassos = 8
    let passo = 1
    const avancar = () => {
      const visiveis = Math.min(alterado.length, Math.ceil((alterado.length * passo) / totalPassos))
      setDigitacao({ prefixo, alterado, visiveis })
      if (passo >= totalPassos) {
        timerDigRef.current = window.setTimeout(() => setDigitacao(null), 90)
        return
      }
      passo++
      timerDigRef.current = window.setTimeout(avancar, 36)
    }
    avancar()
  }

  const pulsarPrevia = () => {
    if (!movimento) return
    const r = previaRef.current?.getBoundingClientRect()
    if (r && r.width > 0 && r.height > 0) {
      emitirFx({
        tipo: 'varredura',
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
        cor: 'whatsapp',
      })
    }
  }

  const escolherAssunto = (proximo: AssuntoWhatsApp) => {
    const proximaMsg = montarMensagemWhatsApp(proximo, formato)
    const dir: -1 | 0 | 1 = proximo === 'site' ? -1 : proximo === 'sistema' ? 0 : 1
    setDirecaoChip(dir)
    if (aoMudarAssunto) {
      aoMudarAssunto(proximo)
    } else {
      setAssuntoLocal(proximo)
      setPulsoLocal((n) => n + 1)
    }
    iniciarRedigitacao(mensagem, proximaMsg)
    pulsarPrevia()
  }

  const escolherFormato = (proximo: FormatoWhatsApp) => {
    const proximaMsg = montarMensagemWhatsApp(assunto, proximo)
    const dir: -1 | 0 | 1 = proximo === 'qualquer' ? -1 : proximo === 'presencial' ? 0 : 1
    setDirecaoChip(dir)
    setFormato(proximo)
    setPulsoLocal((n) => n + 1)
    iniciarRedigitacao(mensagem, proximaMsg)
    pulsarPrevia()
  }

  const emDigitacao = movimento && digitacao !== null

  return (
    <section
      ref={ref}
      id="contato"
      className="sinapse-secao sinapse-contato"
      aria-labelledby="sinapse-contato-titulo"
      data-visto={visto ? 'true' : 'false'}
    >
      <span className="sinapse-crista-brasas" data-arte="" aria-hidden="true" />
      <div className="sinapse-conteudo">
        <div className="sinapse-contato-topo">
          <h2
            id="sinapse-contato-titulo"
            className="sinapse-titulo-gigante sinapse-contato-titulo sinapse-titulo-trilha"
            data-solto=""
          >
            {CONTATO_TITULO}
            <span className="sinapse-titulo-pcb" data-arte="" aria-hidden="true" />
          </h2>
          <Camada arte={arte} reserva={<AcenoReservado />}>
            <AcenoDende
              movimento={movimento}
              botaoAtivo={botaoAtivo}
              pulsoExterno={pulsoDende}
              direcaoChip={direcaoChip}
            />
          </Camada>
        </div>

        <p className="sinapse-contato-texto" data-solto="">
          {CONTATO_TEXTO}
        </p>
        {raioX && <p className="sinapse-xray-chip">{CONTATO_XRAY_TEXTO}</p>}

        <div className="sinapse-montador">
          <div className="sinapse-montador-bloco">
            <p id="sinapse-montador-assunto-rotulo" className="sinapse-montador-rotulo">
              {CONTATO_MONTADOR_ASSUNTO}
            </p>
            <div className="sinapse-montador-chips" role="group" aria-labelledby="sinapse-montador-assunto-rotulo">
              {OPCOES_ASSUNTO_WHATSAPP.map((opcao) => (
                <ChipMontador
                  key={opcao.id}
                  grupo="assunto"
                  valor={opcao.id}
                  rotulo={opcao.rotulo}
                  selecionado={assunto === opcao.id}
                  movimento={movimento}
                  aoClicarChip={() => escolherAssunto(opcao.id)}
                />
              ))}
            </div>
          </div>

          <div className="sinapse-montador-bloco">
            <p id="sinapse-montador-formato-rotulo" className="sinapse-montador-rotulo">
              {CONTATO_MONTADOR_FORMATO}
            </p>
            <div className="sinapse-montador-chips" role="group" aria-labelledby="sinapse-montador-formato-rotulo">
              {OPCOES_FORMATO_WHATSAPP.map((opcao) => (
                <ChipMontador
                  key={opcao.id}
                  grupo="formato"
                  valor={opcao.id}
                  rotulo={opcao.rotulo}
                  selecionado={formato === opcao.id}
                  movimento={movimento}
                  aoClicarChip={() => escolherFormato(opcao.id)}
                />
              ))}
            </div>
          </div>

          <div ref={previaRef} className="sinapse-montador-previa" data-digitando={emDigitacao ? 'true' : undefined}>
            <span className="sinapse-montador-previa-rotulo">{CONTATO_MONTADOR_PREVIA_ROTULO}</span>
            <div className="sinapse-montador-visor">
              <p
                className={
                  emDigitacao ? 'sinapse-montador-mensagem sinapse-montador-mensagem-real' : 'sinapse-montador-mensagem'
                }
                role="status"
                aria-live="polite"
              >
                {mensagem}
              </p>
              {emDigitacao && (
                <span className="sinapse-montador-camada" aria-hidden="true">
                  {digitacao.prefixo}
                  <span className="sinapse-montador-trecho">{digitacao.alterado.slice(0, digitacao.visiveis)}</span>
                  <span className="sinapse-montador-cursor" />
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="sinapse-contato-cta">
          <BotaoWhatsApp
            testid="whatsapp-final"
            className="sinapse-botao-grande"
            href={hrefWhatsApp}
            aoMudarAtivo={setBotaoAtivo}
          />
          <p className="sinapse-contato-dica" data-solto="" data-testid="contato-horario">
            {CONTATO_CARGA_DICA}
          </p>
        </div>
      </div>
    </section>
  )
}
