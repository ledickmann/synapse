// Junta tudo o que vive atrás da página: o mundo, a sinapse, o Dendê que voa e a entrada deles.
import { marcarGolpe, ouvirReacoes, type Reacao } from '../mascote/agir'
import { ehNoDende } from '../mascote/lei'
import { registrarDendeVisivel } from '../mascote/rede'
import { SINAL_CHEGA_MS, VISITA } from '../mascote/trajetos'
import { lerPaletaPixel } from '../pixel/paleta'
import { registrarTarefaRelogio } from '../pixel/relogio'
import type { AnelNaTela } from './anel'
import { ouvirPecas, registrarBoca } from './aviso'
import { acertarCadeia, acesosEm, brilhoNaCadeia, CADEIA_MS } from './cadeia'
import { criarCena, type Janela } from './cena'
import { ANEL_MINIMO_MS, distanciaAteOCanto, DURACAO_ENTRADA_MS, raioDaEntrada } from './entrada'
import { criarEncomendas, estoque } from './estoque'
import { criarFio, type Fio } from './fio'
import { criarVaos, ehLarga, medirMontagens } from './lugares'
import { ESCALAS, type Montagem } from './montagem'
import { criarRecortes } from './recortes'
import { CAIXA_VOADOR, type ZonaDeVoo } from './voador'
import { criarVoo, zonaNaTela, type TelaDoVoo } from './voo'

const LARGURA_DE_TABLET = 768
const PASSO_MS = 66
const QUADRO_DO_ANEL_MS = 28
/** Se o mundo não ficar pronto até aqui, a página segue sem esperar por ele. */
const ESPERA_MAXIMA_MS = 4000
/** Instante em que a arte parada foi composta (X4). */
const INSTANTE_PARADO_MS = 1300
/** Raio do anel, em larguras da tela, a partir do qual o voador entra em cena. */
const VOO_DEPOIS_DO_ANEL = 0.45
/** Ponto da tela de onde o mundo nasce, e quando ele foi tocado. */
export type Toque = { readonly x: number; readonly y: number; readonly quandoMs: number }

type Lugares = {
  readonly janela: HTMLElement
  readonly tela: HTMLCanvasElement
  readonly fio: HTMLElement
  readonly voador: HTMLCanvasElement
}

/**
 * Monta tudo e devolve o controle. A página só é medida quando algo muda de tamanho. Sem `movimento`, o mundo aparece
 * pronto e parado (X4), e só o escuro atrás dos textos acompanha a rolagem.
 */
export function montarPalco({ janela, tela, fio, voador }: Lugares, movimento: boolean) {
  const main = document.querySelector('main')
  const paleta = lerPaletaPixel(document.documentElement)
  const cena = criarCena(tela, paleta)
  const voo = criarVoo(voador, paleta)
  const recortes = criarRecortes()
  let medidas: Janela = { largura: 0, altura: 0, k: 0 }
  let cabecalho = 0
  let montagens: readonly Montagem[] = []
  let fios: readonly Fio[] = []
  let vaosEm: ReturnType<typeof criarVaos> = () => []
  let desenhoDosFios = ''
  let relogioAndando = false
  let medirAntes = false
  let quadro = 0
  let fase: 'esperando' | 'anel' | 'aberto' = 'aberto'
  let toque: Toque = { x: 0, y: 0, quandoMs: 0 }
  let inicioDoAnel = 0
  let duracaoDoAnel = 0
  let anel: AnelNaTela | null = null
  let ultimoQuadroDoAnel = 0
  let espera = 0
  let visitaAteMs = 0
  /** Os neurônios acendendo um depois do outro, na ordem de cada um. */
  let cadeia: { desdeMs: number; acesos: number; readonly ordem: readonly number[] } | null = null
  let aoAbrir = () => {}

  const larga = () => ehLarga(medidas.largura)
  const rolagemAtual = () => Math.max(0, window.scrollY)
  const mundoPronto = () => estoque.ceu !== null && estoque.neuronios.length > 0
  const telaDoVoo = (): TelaDoVoo => ({ ...medidas, cabecalho })
  const instante = () => (movimento ? performance.now() : INSTANTE_PARADO_MS)

  const montarFios = () => {
    const prontas = montagens.filter(
      ({ terminal, receptor }) =>
        estoque.terminais.has(terminal.escala) && (!receptor || estoque.receptores.has(receptor.escala)),
    )
    fio.style.height = `${prontas.find(({ presa }) => presa)?.presa?.trilho ?? 0}px`
    // Abrir uma pergunta só muda o lugar: redesenhar a sinapse a cada passo da animação engasgaria.
    const desenho = JSON.stringify(prontas.map((montagem) => ({ ...montagem, x: 0, y: 0, presa: null })))
    if (desenho === desenhoDosFios) {
      prontas.forEach((montagem, i) => fios[i]?.mover(montagem))
      return
    }
    desenhoDosFios = desenho
    const telas = prontas.map((montagem) => ({ montagem, tela: document.createElement('canvas') }))
    fios = telas.map(({ montagem, tela }) => criarFio(tela, montagem, paleta))
    fio.replaceChildren(...telas.map(({ tela }) => tela))
  }

  const medir = () => {
    medirAntes = false
    cabecalho = document.querySelector<HTMLElement>('header')?.offsetHeight ?? 0
    recortes.medir()
    montagens = medirMontagens(medidas, fio.parentElement?.offsetHeight ?? 0)
    montarFios()
    for (const cada of fios) cada.invalidar()
    vaosEm = criarVaos(medidas, cabecalho, montagens)
    cena.invalidar()
    // Parado, o balão do Dendê do topo fica sempre aberto, e no celular ele ocupa o vão do voo.
    if (!movimento) voo.pousar(larga() ? (vaosEm(0)[0] ?? null) : null, telaDoVoo(), larga())
  }

  /** Um texto sem moldura apagaria pedaços dele (X14). */
  const cruzaTexto = ({ x, y, ax, ay, altura }: ZonaDeVoo, rolagem: number) => {
    const { k } = medidas
    const [w, h] = [CAIXA_VOADOR.w + (ax * 2) / k, altura + (ay * 2) / k]
    return recortes.em({ x: x - (w * k) / 2, y: rolagem + y - (h * k) / 2, w, h, k }).length > 0
  }

  /**
   * O vão mais à mostra. Nas partes sem vão, no computador, ele passa atrás das molduras, perto da sinapse, ou sai de cena
   * se ali houver texto solto.
   */
  const zonaAgora = (rolagem: number): ZonaDeVoo | null => {
    if (!larga() && falando()) return null
    const [melhor] = vaosEm(rolagem)
      .flatMap((area) => {
        const zona = zonaNaTela(area, rolagem, telaDoVoo(), larga())
        const aMostra = Math.min(medidas.altura, area.y1 - rolagem) - Math.max(cabecalho, area.y0 - rolagem)
        return zona ? [{ zona, aMostra }] : []
      })
      .sort((a, b) => b.aMostra - a.aMostra)
    if (melhor) return melhor.zona
    const [montagem] = montagens
    if (!montagem?.presa) return null
    const { x, k, terminal, presa } = montagem
    const atras = { x: x + (terminal.x - 85) * k, y: presa.alto + 149 * k, ax: 60, ay: 26, altura: CAIXA_VOADOR.h }
    return cruzaTexto(atras, rolagem) ? null : atras
  }

  /** No celular, o balão do Dendê do topo ocupa o vão do voo enquanto está aberto. */
  const falando = () => document.querySelector('.sinapse-balao[data-aberto="true"]') !== null

  const desenharVivos = (rolagem: number): boolean => {
    const agora = instante()
    const visitando = performance.now() < visitaAteMs
    let algum = false
    for (const cada of fios) {
      if (!cada.aVista(rolagem, medidas.altura)) continue
      cada.acompanhar(recortes, rolagem)
      cada.desenhar(agora, rolagem, anel)
      algum = true
    }
    if (visitando) {
      voo.sumir()
      return true
    }
    // Na entrada, ele só chega depois que o anel passou por onde ele voa.
    if (!movimento || (anel && anel.raio < medidas.largura * VOO_DEPOIS_DO_ANEL)) return algum
    const voando = voo.voar(agora, zonaAgora(rolagem), telaDoVoo(), { entrando: fase === 'anel', rolagem }, recortes)
    return algum || voando
  }

  const camera = (rolagem: number) => (movimento ? rolagem / medidas.k : 0)

  /** Quanto cada neurônio está aceso agora. */
  const brilhosAgora = (): readonly number[] => {
    if (!cadeia) return []
    const agora = performance.now()
    cadeia.desdeMs = acertarCadeia(cadeia.desdeMs, cadeia.acesos, agora)
    const { ordem } = cadeia
    const ms = agora - cadeia.desdeMs
    if (ms >= CADEIA_MS) {
      cadeia = null
      delete tela.dataset.acesos
      return []
    }
    const acesos = acesosEm(ms)
    if (cadeia.acesos !== acesos) tela.dataset.acesos = String(acesos)
    cadeia.acesos = acesos
    return estoque.neuronios.map((_, i) => brilhoNaCadeia(ms, ordem.indexOf(i)))
  }

  const desenharMundo = (rolagem: number) => {
    const pronto = cena.desenhar(medidas, camera(rolagem), rolagem, recortes, anel, brilhosAgora())
    if (pronto && mundoPronto()) tela.dataset.mundo = 'pronto'
  }

  const relogio = registrarTarefaRelogio({
    intervaloMs: PASSO_MS,
    aoTique: () => {
      const rolagem = rolagemAtual()
      const acendendo = cadeia !== null
      if (acendendo) desenharMundo(rolagem)
      if (fase !== 'aberto' || !(desenharVivos(rolagem) || acendendo)) pausarRelogio()
    },
  })
  const pausarRelogio = () => {
    relogioAndando = false
    relogio.pausar()
  }
  // Retomar adia o próximo passo: repetido a cada quadro da rolagem, congelaria as gotas e o voo.
  const retomarRelogio = () => {
    if (relogioAndando) return
    relogioAndando = true
    relogio.retomar()
  }

  const desenhar = () => {
    quadro = 0
    if (medidas.k === 0 || fase === 'esperando') return
    if (medirAntes) medir()
    const rolagem = rolagemAtual()
    desenharMundo(rolagem)
    if (fase === 'anel') return
    // No mesmo quadro da rolagem: no passo do relógio, o texto já estaria sobre a sinapse clara.
    for (const cada of fios) {
      if (cada.aVista(rolagem, medidas.altura) && cada.acompanhar(recortes, rolagem)) {
        cada.desenhar(instante(), rolagem, null)
      }
    }
    if (!movimento) return
    voo.acompanhar(recortes, rolagem)
    retomarRelogio()
  }

  const desenharJa = () => {
    if (quadro !== 0) cancelAnimationFrame(quadro)
    desenhar()
  }

  const agendar = () => {
    if (quadro === 0 && fase !== 'anel') quadro = requestAnimationFrame(desenhar)
  }

  const abrir = () => {
    window.clearTimeout(espera)
    fase = 'aberto'
    anel = null
    cena.invalidar()
    desenharJa()
    aoAbrir()
  }

  const crescerAnel = (agora: number) => {
    quadro = 0
    const p = (agora - inicioDoAnel) / duracaoDoAnel
    if (p >= 1 || document.hidden) {
      abrir()
      return
    }
    quadro = requestAnimationFrame(crescerAnel)
    if (medidas.k === 0 || agora - ultimoQuadroDoAnel < QUADRO_DO_ANEL_MS) return
    ultimoQuadroDoAnel = agora
    if (medirAntes) medir()
    const ateOCanto = distanciaAteOCanto(medidas.largura, medidas.altura, toque.x, toque.y)
    anel = { x: toque.x, y: toque.y, raio: raioDaEntrada(p, ateOCanto) }
    const rolagem = rolagemAtual()
    desenharMundo(rolagem)
    desenharVivos(rolagem)
  }

  const comecarAnel = () => {
    window.clearTimeout(espera)
    const agora = performance.now()
    fase = 'anel'
    inicioDoAnel = agora
    duracaoDoAnel = Math.max(ANEL_MINIMO_MS, DURACAO_ENTRADA_MS - (agora - toque.quandoMs))
    if (quadro !== 0) cancelAnimationFrame(quadro)
    quadro = requestAnimationFrame(crescerAnel)
  }

  const encomendas = criarEncomendas(
    paleta,
    () => {
      montarFios()
      cena.invalidar()
      if (fase === 'esperando' && mundoPronto()) comecarAnel()
      else agendar()
    },
    () => {
      tela.dataset.mundo = 'falhou'
      if (fase !== 'aberto') abrir()
    },
  )

  const medirJanela = () => {
    const [largura, altura] = [janela.clientWidth, janela.clientHeight]
    if (largura < 16 || altura < 16) return
    const k = largura < LARGURA_DE_TABLET ? 2 : 3
    medidas = { largura, altura, k }
    medirAntes = true
    const naLarga = ehLarga(largura)
    encomendas.pedir({
      w: Math.ceil(largura / k),
      h: Math.ceil(altura / k),
      escalas: {
        terminais: naLarga ? [ESCALAS.larga] : [ESCALAS.topo, ESCALAS.contato],
        receptores: naLarga ? [ESCALAS.larga] : [ESCALAS.contato],
      },
    })
    if (fase === 'aberto') desenharJa()
  }

  const olharJanela = new ResizeObserver(medirJanela)
  olharJanela.observe(janela)
  // Pergunta aberta, detalhes ou filtro mudam a altura de `main` e o lugar das peças abaixo.
  const medirDepois = () => {
    medirAntes = true
    agendar()
  }
  const olharPagina = new ResizeObserver(medirDepois)
  const largarAviso = ouvirPecas(medirDepois)
  const largarLista = registrarDendeVisivel({
    id: 'voador',
    obterPosicao: voo.lugar,
    aoReagir({ acao, seq }) {
      if (acao.tipo !== 'repetir') return false
      voo.piruetar(performance.now())
      marcarGolpe(seq)
      return true
    },
  })

  const bocaAVista = (rolagem: number) =>
    fios
      .map((fio) => ({ fio, ...fio.boca(rolagem) }))
      .find(({ x, y }) => x >= 0 && x <= medidas.largura && y >= cabecalho && y <= medidas.altura) ?? null
  const largarBoca = registrarBoca(() => {
    const achada = bocaAVista(rolagemAtual())
    return achada && { x: achada.x, y: achada.y }
  })

  const responder = ({ quem, acao, alvo, origem, forca }: Reacao) => {
    const agora = performance.now()
    // Chamado para a frente da página, ele não pode estar nos dois lugares.
    if (quem === 'voador' && !ehNoDende(acao) && origem !== 'site') visitaAteMs = agora + VISITA.duracaoMs
    if (!movimento || fase !== 'aberto') return
    if (acao.tipo === 'carga') bocaAVista(rolagemAtual())?.fio.chover(agora + SINAL_CHEGA_MS, forca)
    // Uma cadeia de cada vez: duas juntas acenderiam clarões demais por segundo (WCAG 2.3.1).
    if (acao.tipo === 'cadeia' && !cadeia)
      cadeia = { desdeMs: agora, acesos: 0, ordem: cena.ordemDaCadeia(medidas, camera(rolagemAtual()), alvo) }
    retomarRelogio()
  }
  const largarReacoes = ouvirReacoes(responder)
  if (main) olharPagina.observe(main)
  window.addEventListener('scroll', agendar, { passive: true })

  return {
    /** O mundo nasce do ponto tocado, e `avisar` roda quando ele cobre a tela. Se ainda não está pronto, o anel espera. */
    entrar(ponto: Toque, avisar: () => void) {
      toque = ponto
      aoAbrir = avisar
      fase = 'esperando'
      window.clearTimeout(espera)
      pausarRelogio()
      voo.sumir()
      if (mundoPronto()) comecarAnel()
      else espera = window.setTimeout(abrir, ESPERA_MAXIMA_MS)
    },
    parar() {
      window.clearTimeout(espera)
      encomendas.encerrar()
      relogio.destruir()
      voo.sumir()
      olharJanela.disconnect()
      olharPagina.disconnect()
      largarAviso()
      largarLista()
      largarBoca()
      largarReacoes()
      window.removeEventListener('scroll', agendar)
      if (quadro !== 0) cancelAnimationFrame(quadro)
      fio.replaceChildren()
    },
  }
}
