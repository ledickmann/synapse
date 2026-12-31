'use client'

import { Fragment, useCallback, useEffect, useRef } from 'react'
import { bocaDaSinapse } from '../mundo/aviso'
import { registrarTarefaRelogio } from '../pixel/relogio'
import { agir, anotarSecao, ligarLei, type Reacao } from './agir'
import { criarCarga } from './carga'
import { lerAcao, VALORES } from './lei'
import { meioDe, ouvirToques } from './ouvir-toques'
import { criarPista } from './pista'
import { dendesNaTela, IDS_DENDE, type IdDende, type LugarDoDende } from './rede'
import { vigiarSono } from './sono'

const PASSO_MS = 66
const VOOS_JUNTOS = 3
/** Quem clica num item do menu já teve a reação dele: as seções por onde a página passa até lá não contam. */
const ROLAGEM_DO_MENU_MS = 1600
/** Sem a sinapse à vista, o bloco de uma carga sobe isto e estoura no ar. */
const SUBIDA_SEM_SINAPSE_PX = 140

/**
 * A lei em ação (X10): ouve os cliques da página inteira, avisa as mudanças de seção e desenha o que atravessa a
 * página até o alvo. Os voos ficam presos à página, então rolar no meio de um não o desalinha. Sem `movimento`, a memória
 * muda e nada voa (X4).
 */
export function Voos({
  movimento,
  aberta,
  secao,
}: {
  readonly movimento: boolean
  /** O mundo já cobriu a tela. */
  readonly aberta: boolean
  readonly secao: string
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const ligada = useRef(false)
  /** A seção à vista, a última que a memória soube e a do menu, enquanto a página rola até ela. */
  const secoes = useRef({ aVista: -1, anotada: -1, indo: false, espera: 0 })

  const avisarSecao = useCallback(() => {
    const estado = secoes.current
    if (estado.indo || estado.aVista === estado.anotada) return
    estado.anotada = estado.aVista
    const item = document.querySelector(`header [data-acao="secao:${VALORES.secao[estado.aVista]}"]`)
    const alvo = item ? meioDe(item.querySelector('.sinapse-nav-neuronio') ?? item) : { x: 0, y: 0 }
    agir({ tipo: 'secao', indice: estado.aVista }, alvo, 'site')
  }, [])

  const chegar = useCallback(() => {
    window.clearTimeout(secoes.current.espera)
    secoes.current.indo = false
    avisarSecao()
  }, [avisarSecao])

  const irPara = useCallback(
    (indice: number) => {
      const estado = secoes.current
      window.clearTimeout(estado.espera)
      estado.anotada = indice
      estado.indo = indice !== estado.aVista
      if (estado.indo) estado.espera = window.setTimeout(chegar, ROLAGEM_DO_MENU_MS)
    },
    [chegar],
  )

  useEffect(() => {
    const lugar = caixa.current
    const raiz = lugar?.closest<HTMLElement>('.sinapse-invol')
    if (!lugar || !raiz) return
    const canvases = Array.from(lugar.querySelectorAll('canvas'))
    const telaDaCarga = canvases.pop()
    if (!telaDaCarga) return
    const carga = criarCarga(telaDaCarga)
    const pistas = Array.from({ length: VOOS_JUNTOS }, (_, i) => canvases.slice(i * 3, i * 3 + 3)).flatMap(
      ([peca, golpe, corpo]) => (peca && golpe && corpo ? [criarPista([peca, golpe], corpo)] : []),
    )
    const relogio = registrarTarefaRelogio({
      intervaloMs: PASSO_MS,
      aoTique: (agoraMs) => {
        const voando = pistas.filter((pista) => pista.passo(agoraMs))
        if (voando.length === 0) relogio.pausar()
        else relogio.marcar(Math.min(...voando.map((pista) => pista.golpeEm())))
      },
    })
    /** O cabeçalho não rola com a página: o que vai até ele também não pode rolar. */
    const prenderEm = (y: number) => {
      const presoATela = y <= (raiz.querySelector('header')?.getBoundingClientRect().bottom ?? 0)
      const area = presoATela ? new DOMRect(0, 0, innerWidth, innerHeight) : lugar.getBoundingClientRect()
      return { area, presoATela }
    }
    const voar = (reacao: Reacao, de: LugarDoDende | null) => {
      const pista = pistas.find(({ livre }) => livre()) ?? [...pistas].sort((a, b) => a.desdeMs() - b.desdeMs())[0]
      const { area, presoATela } = prenderEm(reacao.alvo.y)
      pista?.comecar(reacao, de, area, performance.now(), presoATela)
      relogio.retomar(true)
    }
    const desligar = ligarLei({ raiz, movimento, voar })

    let seguro: { readonly id: IdDende; readonly largar: () => void } | null = null
    const largarToques = ouvirToques(raiz, movimento, {
      aoAgir(acao, ponto) {
        if (acao.tipo === 'secao') irPara(acao.indice)
        agir(acao, ponto, 'clique')
      },
      aoJuntar(id) {
        const naTela = () => dendesNaTela().find((dende) => dende.id === id)
        const dele = naTela()
        if (!dele) return false
        dele.aoCarregar?.(true)
        seguro = { id, largar: () => dele.aoCarregar?.(false) }
        // Medido de novo: ao largar o que fazia, ele pode ter mudado de lugar.
        const lugarDele = naTela() ?? dele
        const { area, presoATela } = prenderEm(lugarDele.y)
        carga.comecar(lugarDele, area, presoATela)
        return true
      },
      aoLargar(forca) {
        const solto = seguro
        seguro = null
        carga.largar()
        solto?.largar()
        const dele = dendesNaTela().find(({ id }) => id === solto?.id)
        if (forca === null || !dele) return
        const alvo = bocaDaSinapse() ?? { x: dele.x, y: Math.max(0, dele.y - SUBIDA_SEM_SINAPSE_PX) }
        agir({ tipo: 'carga', indice: IDS_DENDE.indexOf(dele.id) }, alvo, 'clique', forca)
      },
    })
    const largarSono = movimento ? vigiarSono(raiz) : () => {}
    return () => {
      largarSono()
      largarToques()
      carga.encerrar()
      relogio.destruir()
      for (const pista of pistas) pista.encerrar()
      desligar()
    }
  }, [movimento, irPara])

  useEffect(() => {
    const estado = secoes.current
    const indice = lerAcao(`secao:${secao}`)?.indice
    if (!aberta || indice === undefined) return
    estado.aVista = indice
    if (!ligada.current) {
      estado.anotada = indice
      anotarSecao(indice)
    } else if (indice === estado.anotada) chegar()
    else avisarSecao()
  }, [aberta, secao, avisarSecao, chegar])

  useEffect(() => {
    const estado = secoes.current
    return () => window.clearTimeout(estado.espera)
  }, [])

  useEffect(() => {
    if (!aberta || ligada.current) return
    ligada.current = true
    const tecla = document.querySelector('[data-acao="ligar"]')
    if (tecla) agir({ tipo: 'ligar', indice: 0 }, meioDe(tecla), 'clique')
  }, [aberta])

  return (
    <div ref={caixa} className="sinapse-voos" aria-hidden="true">
      {Array.from({ length: VOOS_JUNTOS }, (_, i) => (
        <Fragment key={i}>
          <canvas className="sinapse-voo" width={1} height={1} hidden />
          <canvas className="sinapse-voo" width={1} height={1} hidden />
          <canvas className="sinapse-visita" width={1} height={1} hidden />
        </Fragment>
      ))}
      <canvas className="sinapse-carga" width={1} height={1} hidden />
    </div>
  )
}
