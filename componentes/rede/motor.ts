// O motor da rede: recebe o que a pessoa faz, grava na memória, refaz a conta e desenha a passada. O trabalho do azul
// entra na conta pela agenda (`canteiro.ts`): a peça só acende no instante em que ele a encaixa.
import type { Servico } from '@/lib/oferta'
import { agir } from '../mascote/agir'
import type { TipoAcao } from '../mascote/lei'
import { codificarCamposDaRede } from '../memoria/codificar'
import { enderecoDoPixel } from '../memoria/mapa'
import { memoriaDaVisita } from '../memoria/visita'
import { desenharBaseRede } from './base'
import { canteiro } from './canteiro'
import { desenharQuadroRede } from './desenho'
import { certezaDe, comPixel, diferencas, trocadosDe, valorDe, type ValorPixel } from './edicao'
import {
  calcularGeometria,
  celulaDoSensor,
  hitTestRede,
  type AlvoToqueRede,
  type CelulaSensor,
  type GeometriaRede,
} from './geometria'
import { chaveDasMedidas, lerMedidas } from './medidas'
import { entradas, GRADE, passada, passadaGrade, SERVICOS_ORDEM, type ResultadoPassada } from './modelo'
import { REGRAVACAO_MS, TEMPOS } from './obra'
import { lerPaletaRede, type PaletaRede } from './paleta'
import { prepararCachePassada, type CachePassada } from './sinapses'

const VARREDURA_MS = 408
const ONDA_MS = 960
const LIGADA_MS = 8500
const INTERVALO_CICLO_MS = 650
const PASSO_MS = 33

/** O que `Servicos` manda a rede fazer. */
export type AcaoRede =
  /** `clicado`: veio da chave, e a lei já respondeu ao clique. */
  | { readonly id: number; readonly tipo: 'servico'; readonly servico: Servico; readonly clicado: boolean }
  | { readonly id: number; readonly tipo: 'ruido' }
  | { readonly id: number; readonly tipo: 'restaurar' }

/** O estado do desenho e da resposta, para a frase embaixo da rede. */
export type TelemetriaRede = {
  readonly trocados: number
  readonly servico: Servico
  readonly vencedora: Servico
  readonly confianca: number
  readonly origem: 'ciclo' | 'usuario' | 'pintura' | 'ruido' | 'restaurar'
}

export type AvisosDaRede = {
  readonly aoLendo: (servico: Servico | null) => void
  readonly aoVencer: (servico: Servico) => void
  readonly aoLigadaMudar: (ligada: boolean) => void
  readonly aoTelemetriaMudar?: (telemetria: TelemetriaRede) => void
  readonly aoPulsoSaida?: (vencedora: Servico) => void
}

/** O que sobrevive à troca de "menos movimento", que refaz o motor. */
export type RedeGuardada = {
  readonly servico: Servico
  readonly resultado: ResultadoPassada
  readonly cicloCancelado: boolean
  readonly proximoDoCiclo: number
}

type Origem = TelemetriaRede['origem']

/** Uma leitura do desenho: começa quando a peça encaixa ou, na regravação, quando o azul chega à primeira linha. */
type Leitura = {
  readonly desdeMs: number
  readonly varreduraMs: number
  readonly origem: Origem
  /** O desenho que a regravação cobre, linha por linha. */
  readonly porCima: readonly string[] | null
  readonly aoTerminar?: () => void
}

type Exposto = { readonly resultado: ResultadoPassada; readonly cache: CachePassada }

const chaveDoAlvo = (alvo: AlvoToqueRede | null) => JSON.stringify(alvo)
const indiceDe = ({ lin, col }: CelulaSensor) => lin * GRADE + col
const saidasDe = ({ saidas }: ResultadoPassada): [number, number, number] => [
  saidas[0] ?? 0,
  saidas[1] ?? 0,
  saidas[2] ?? 0,
]
const expor = (resultado: ResultadoPassada): Exposto => ({ resultado, cache: prepararCachePassada(resultado) })

export type PecasDaRede = {
  readonly canvas: HTMLCanvasElement
  readonly ctx: CanvasRenderingContext2D
  readonly palco: HTMLElement | null
  readonly cartoes: HTMLElement | null
}

/** Com `movimento` falso, cada ação já mostra o resultado, sem azul, onda nem tempo (X4). */
export function criarMotorDaRede(
  { canvas, ctx, palco, cartoes }: PecasDaRede,
  movimento: boolean,
  guardada: RedeGuardada | null,
  avisos: () => AvisosDaRede,
) {
  let montado = true
  let paleta: PaletaRede | null = null
  let fonte = 'sans-serif'
  let dpr = 1
  let geo: GeometriaRede | null = null
  let base: HTMLCanvasElement | null = null
  let ultimaChave = ''
  let quadro = 0
  let quadroDaMedida = 0
  let quadroDoArrasto = 0
  let esperaDoCiclo = 0
  let esperaDoLed = 0
  let visivel = false
  let semente = 1

  let servicoAtual: Servico = guardada?.servico ?? 'site'
  /** O desenho e a conta que já estão na memória. */
  let atual = guardada?.resultado ?? passada('site', 0, 0)
  /** A conta à mostra: a de antes, enquanto a peça nova não encaixa. */
  let exposto = expor(atual)
  let valores = saidasDe(atual)
  /** Quadradinhos gravados que ainda não encaixaram: o que mostram até lá, e até quando. */
  const pendentes = new Map<number, { readonly valor: ValorPixel; readonly ateMs: number }>()
  let leitura: Leitura | null = null
  let fase = { varredura: 1, onda: 1 }
  let desenhouMs = 0
  /** Algo além da leitura mudou, como o quadradinho sob o ponteiro. */
  let sujo = false

  let cicloCancelado = guardada?.cicloCancelado ?? false
  let proximoDoCiclo = guardada?.proximoDoCiclo ?? 0
  let ligadaAteMs = 0
  let pulsoMs = -Infinity
  let emFila: Servico | null = null
  let neuronioFoco: { readonly k: 0 | 1 | 2; readonly i: number } | null = null
  let alvoHover: AlvoToqueRede | null = null
  let vencedoraAvisada: Servico | null = null

  /* ---------- Desenho ---------- */

  const gradeVisivel = (): readonly string[] => {
    const porCima = leitura?.porCima
    if (porCima) {
      const gravadas = Math.floor(fase.varredura * GRADE)
      return atual.grade.map((linha, l) => (l < gravadas ? linha : (porCima[l] ?? linha)))
    }
    let grade: readonly string[] = atual.grade
    for (const [i, { valor }] of pendentes)
      grade = comPixel(grade, { lin: Math.floor(i / GRADE), col: i % GRADE }, valor)
    return grade
  }

  const desenhar = (agora: number) => {
    if (!montado || !geo || !base || !paleta) return
    const { resultado, cache } = exposto
    const linhasLidas = Math.min(GRADE, Math.ceil(fase.varredura * GRADE))
    desenharQuadroRede(ctx, base, dpr, {
      geo,
      paleta,
      fonte,
      agora,
      ligada: agora < ligadaAteMs,
      pulsoConector: pulsoMs,
      faseVarredura: fase.varredura,
      faseOnda: fase.onda,
      resultado,
      cache,
      xParcial: fase.varredura < 1 ? entradas(resultado.grade, linhasLidas) : resultado.x,
      valoresExibidos: valores,
      desenho: {
        grade: gradeVisivel(),
        trocados: new Set(atual.trocados.map(([lin, col]) => indiceDe({ lin, col })).filter((i) => !pendentes.has(i))),
        esperando: new Set(pendentes.keys()),
      },
      emFila,
      neuronioFoco,
      alvoHover,
    })
    desenhouMs = agora
    sujo = false
  }

  const redesenhar = () => {
    if (quadro === 0) desenhar(performance.now())
    else sujo = true
  }

  const parar = () => {
    cancelAnimationFrame(quadro)
    quadro = 0
  }

  /* ---------- Avisos ---------- */

  const naJanela = (x: number, y: number) => {
    const { left, top } = canvas.getBoundingClientRect()
    return { x: left + x, y: top + y }
  }
  const meioDaCelula = (lin: number, col: number) =>
    geo
      ? naJanela(
          geo.sensor.x + col * geo.sensor.passo + geo.sensor.cel / 2,
          geo.sensor.y + lin * geo.sensor.passo + geo.sensor.cel / 2,
        )
      : naJanela(0, 0)
  const meioDoDesenho = () => meioDaCelula((GRADE - 1) / 2, (GRADE - 1) / 2)
  const reagir = (tipo: TipoAcao, onde: ReturnType<typeof naJanela>, origem: 'clique' | 'gesto' | 'site', indice = 0) =>
    agir({ tipo, indice }, onde, origem)
  const reagirAoServico = (servico: Servico, origem: 'clique' | 'gesto' | 'site') =>
    reagir('servico', meioDoDesenho(), origem, SERVICOS_ORDEM.indexOf(servico))

  const avisarVencedora = (vencedora: Servico) => {
    if (vencedoraAvisada === vencedora) return
    vencedoraAvisada = vencedora
    avisos().aoVencer(vencedora)
  }

  const avisarTelemetria = (resultado: ResultadoPassada, origem: Origem) =>
    avisos().aoTelemetriaMudar?.({
      trocados: resultado.trocados.length,
      servico: servicoAtual,
      vencedora: resultado.vencedora,
      confianca: certezaDe(resultado),
      origem,
    })

  const acenderLed = (ateMs: number) => {
    ligadaAteMs = Math.max(ligadaAteMs, ateMs)
    avisos().aoLigadaMudar(true)
    window.clearTimeout(esperaDoLed)
    esperaDoLed = window.setTimeout(
      () => {
        if (!montado) return
        avisos().aoLigadaMudar(false)
        redesenhar()
      },
      ligadaAteMs - performance.now() + 40,
    )
  }

  /* ---------- Leitura ---------- */

  const gravar = (novo: ResultadoPassada) => {
    atual = novo
    memoriaDaVisita.escrever(codificarCamposDaRede(novo))
  }

  const assentar = () => {
    leitura = null
    emFila = null
    pendentes.clear()
    fase = { varredura: 1, onda: 1 }
    exposto = expor(atual)
    valores = saidasDe(atual)
  }

  const responder = (origem: Origem, aoTerminar?: () => void) => {
    desenhar(performance.now())
    avisarVencedora(atual.vencedora)
    avisarTelemetria(atual, origem)
    avisos().aoPulsoSaida?.(atual.vencedora)
    reagir('resposta', meioDoDesenho(), 'site')
    avisos().aoLendo(null)
    aoTerminar?.()
  }

  const andarValores = (t: number, passouMs: number) => {
    const { saidas } = exposto.resultado
    const chegou = fase.onda * 3.35 >= 2.85
    const fator = 1 - Math.exp(-passouMs / 75)
    valores = saidasDe(exposto.resultado).map((_, i) => {
      const alvo = chegou ? (saidas[i] ?? 0) : 0.12 + 0.55 * Math.abs(Math.sin(t * 0.012 + i * 2.1))
      const de = valores[i] ?? 0
      return de + (alvo - de) * fator
    }) as [number, number, number]
  }

  const tique = (t: number) => {
    quadro = 0
    if (!montado || !leitura) return
    const { desdeMs, varreduraMs, origem, aoTerminar } = leitura
    const ms = t - desdeMs
    if (ms >= varreduraMs + ONDA_MS) {
      assentar()
      responder(origem, aoTerminar)
      return
    }
    quadro = requestAnimationFrame(tique)
    if (t - desenhouMs < PASSO_MS) return
    const encaixaram = [...pendentes].filter(([, { ateMs }]) => ateMs <= t)
    for (const [i] of encaixaram) pendentes.delete(i)
    if (ms < 0) {
      if (encaixaram.length > 0 || sujo) desenhar(t)
      return
    }
    if (exposto.resultado !== atual) exposto = expor(atual)
    pulsoMs = desdeMs
    fase = { varredura: Math.min(1, ms / varreduraMs), onda: Math.max(0, (ms - varreduraMs) / ONDA_MS) }
    andarValores(t, t - desenhouMs)
    desenhar(t)
  }

  const ler = (nova: Leitura) => {
    leitura = nova
    emFila = null
    acenderLed(nova.desdeMs + LIGADA_MS)
    desenhar(performance.now())
    if (quadro === 0) quadro = requestAnimationFrame(tique)
  }

  /** A leitura espera a peça; até lá, a rede mostra a conta de antes, e os quadradinhos, o contorno. */
  const lerDepoisDe = (
    encaixeMs: number,
    celulas: readonly CelulaSensor[],
    antes: readonly string[],
    origem: Origem,
  ) => {
    for (const celula of celulas) {
      const i = indiceDe(celula)
      pendentes.set(i, { valor: pendentes.get(i)?.valor ?? valorDe(antes, celula.lin, celula.col), ateMs: encaixeMs })
    }
    fase = { varredura: 1, onda: 1 }
    ler({ desdeMs: encaixeMs, varreduraMs: VARREDURA_MS, origem, porCima: null })
  }

  /* ---------- O que a pessoa faz ---------- */

  const cancelarCiclo = () => {
    cicloCancelado = true
    window.clearTimeout(esperaDoCiclo)
  }

  const escolher = (servico: Servico, origem: 'usuario' | 'ciclo', aoTerminar?: () => void) => {
    const porCima = gradeVisivel()
    if (origem === 'usuario') cancelarCiclo()
    servicoAtual = servico
    neuronioFoco = null
    gravar(passada(servico, semente++, 0))
    avisos().aoLendo(servico)
    if (!movimento) {
      assentar()
      responder(origem, aoTerminar)
      return
    }
    pendentes.clear()
    const { comecoMs } = canteiro.pedir({ tipo: 'regravar' }, performance.now())
    fase = { varredura: 0, onda: 0 }
    ler({ desdeMs: comecoMs + TEMPOS.sobeMs, varreduraMs: REGRAVACAO_MS, origem, porCima, aoTerminar })
    emFila = servico
  }

  /** Troca o desenho inteiro por outro, com o azul levando só os quadradinhos que mudam. */
  const trocarDesenho = (novo: ResultadoPassada, tipo: 'baguncar' | 'restaurar', origem: 'ruido' | 'restaurar') => {
    if (diferencas(atual.grade, novo.grade).length === 0) {
      if (movimento && !leitura) canteiro.pedir({ tipo, celulas: [] }, performance.now())
      else canteiro.dispensar(performance.now())
      return
    }
    cancelarCiclo()
    const antes = gradeVisivel()
    const celulas = diferencas(antes, novo.grade)
    gravar(novo)
    avisos().aoLendo(novo.vencedora)
    avisarTelemetria(novo, origem)
    if (!movimento) {
      assentar()
      responder(origem)
      return
    }
    // Uma peça a caminho que o desenho novo dispensa não encaixa mais.
    for (const [i, { valor }] of pendentes)
      if (valorDe(novo.grade, Math.floor(i / GRADE), i % GRADE) === valor) pendentes.delete(i)
    lerDepoisDe(canteiro.pedir({ tipo, celulas }, performance.now()).encaixeMs, celulas, antes, origem)
  }

  const trocarPixel = (celula: CelulaSensor, valor: ValorPixel) => {
    const { lin, col } = celula
    if (valorDe(atual.grade, lin, col) === valor) return
    const { endereco, mascara } = enderecoDoPixel(lin, col)
    memoriaDaVisita.trocarBit(endereco, mascara)
    const grade = comPixel(atual.grade, celula, valor)
    atual = { ...atual, grade, trocados: trocadosDe(grade, servicoAtual) }
  }

  const refazerConta = () => gravar(passadaGrade(atual.grade, [...atual.trocados]))

  const pintar = (celula: CelulaSensor, valor: ValorPixel) => {
    const antes = gradeVisivel()
    cancelarCiclo()
    trocarPixel(celula, valor)
    refazerConta()
    const { lin, col } = celula
    reagir(valor === '#' ? 'acender' : 'apagar', meioDaCelula(lin, col), 'clique')
    avisarTelemetria(atual, 'pintura')
    if (!movimento) {
      assentar()
      responder('pintura')
      return
    }
    avisos().aoLendo(atual.vencedora)
    const { encaixeMs } = canteiro.pedir({ tipo: valor === '#' ? 'bater' : 'puxar', lin, col }, performance.now())
    lerDepoisDe(encaixeMs, [celula], antes, 'pintura')
  }

  const mostrarArrasto = () => {
    cancelAnimationFrame(quadroDoArrasto)
    quadroDoArrasto = 0
    refazerConta()
    parar()
    assentar()
    if (movimento) acenderLed(performance.now() + LIGADA_MS)
    desenhar(performance.now())
    avisarTelemetria(atual, 'pintura')
    avisarVencedora(atual.vencedora)
    avisos().aoLendo(null)
  }

  /** O bit é gravado na hora, sem esperar pelo azul. A conta e o desenho saem uma vez por quadro. */
  const arrastarPor = (celula: CelulaSensor, valor: ValorPixel) => {
    const { lin, col } = celula
    trocarPixel(celula, valor)
    reagir('arrastar', meioDaCelula(lin, col), 'gesto')
    if (movimento) canteiro.pedir({ tipo: 'arrastar', lin, col }, performance.now())
    if (quadroDoArrasto === 0) quadroDoArrasto = requestAnimationFrame(mostrarArrasto)
  }

  /* ---------- Demonstração ---------- */

  const demonstrar = () => {
    if (!montado || !movimento || cicloCancelado || leitura || document.hidden || !visivel) return
    const servico = SERVICOS_ORDEM[proximoDoCiclo]
    if (!servico) return
    window.clearTimeout(esperaDoCiclo)
    reagirAoServico(servico, 'site')
    escolher(servico, 'ciclo', () => {
      proximoDoCiclo += 1
      if (!cicloCancelado) esperaDoCiclo = window.setTimeout(demonstrar, INTERVALO_CICLO_MS)
    })
  }

  /* ---------- Página ---------- */

  const medir = () => {
    if (!montado || !paleta) return
    const medidas = lerMedidas(canvas, cartoes)
    const chave = chaveDasMedidas(medidas)
    if (chave === ultimaChave && base) return
    ultimaChave = chave
    dpr = medidas.dpr
    fonte = medidas.fonte
    alvoHover = null
    canvas.width = Math.round(medidas.largura * dpr)
    canvas.height = Math.round(medidas.altura * dpr)
    geo = calcularGeometria(medidas.largura, medidas.altura, medidas.saidasX, medidas.saidasX !== null)
    const { sensor, pooling } = geo
    for (const [nome, valor] of [
      ['--sensor-x', sensor.x],
      ['--sensor-y', sensor.y],
      ['--sensor-w', sensor.w],
      ['--sensor-h', sensor.h],
      ['--resumo-x', pooling.x + pooling.w],
    ] as const)
      palco?.style.setProperty(nome, `${valor}px`)
    canteiro.posicionar(geo)

    const fundo = document.createElement('canvas')
    fundo.width = canvas.width
    fundo.height = canvas.height
    const pincel = fundo.getContext('2d')
    if (pincel) {
      pincel.scale(dpr, dpr)
      desenharBaseRede(pincel, geo, paleta, fonte)
      base = fundo
    }
    desenhar(performance.now())
  }

  const medirDepois = () => {
    if (!montado || quadroDaMedida !== 0) return
    quadroDaMedida = requestAnimationFrame(() => {
      quadroDaMedida = 0
      medir()
    })
  }

  const olharTamanho = new ResizeObserver(medirDepois)
  const olharTela = new IntersectionObserver(
    (entradasDaTela) => {
      visivel = entradasDaTela.at(-1)?.isIntersecting ?? false
      if (visivel) demonstrar()
    },
    { threshold: 0.2 },
  )

  /** A base e as medidas esperam a rede chegar perto da tela, ou a primeira ação: antes disso, pesariam na abertura. */
  const preparar = (jaMede: boolean) => {
    if (!montado || paleta) return
    paleta = lerPaletaRede(document.documentElement)
    avisarVencedora(atual.vencedora)
    olharTamanho.observe(canvas)
    if (cartoes) olharTamanho.observe(cartoes)
    olharTela.observe(canvas)
    void document.fonts.ready.then(medirDepois)
    if (jaMede) medir()
    else medirDepois()
  }

  const olharPerto = new IntersectionObserver(
    (entradasDaTela) => {
      if (!entradasDaTela.some(({ isIntersecting }) => isIntersecting)) return
      olharPerto.disconnect()
      preparar(false)
    },
    { rootMargin: '240px 0px' },
  )
  olharPerto.observe(canvas)
  document.addEventListener('visibilitychange', demonstrar)

  /** Vale o que a pessoa vê: numa regravação, as linhas de baixo ainda são as do desenho anterior. */
  const trocaDe = ({ lin, col }: CelulaSensor): ValorPixel =>
    valorDe(leitura?.porCima ? gradeVisivel() : atual.grade, lin, col) === '#' ? '.' : '#'

  return {
    executar(acao: AcaoRede) {
      preparar(true)
      if (acao.tipo === 'servico') {
        if (!acao.clicado) reagirAoServico(acao.servico, 'gesto')
        escolher(acao.servico, 'usuario')
      } else if (acao.tipo === 'restaurar') trocarDesenho(passada(servicoAtual, 0, 0), 'restaurar', 'restaurar')
      else trocarDesenho(passada(servicoAtual, semente++, 2), 'baguncar', 'ruido')
    },
    clicar(x: number, y: number) {
      preparar(true)
      if (!geo) return
      const alvo = hitTestRede(geo, x, y)
      if (alvo?.tipo === 'saida') {
        reagirAoServico(alvo.servico, 'clique')
        escolher(alvo.servico, 'usuario')
        return
      }
      if (alvo?.tipo === 'pixel') {
        pintar(alvo, trocaDe(alvo))
        return
      }
      reagir(alvo ? 'neuronio' : 'ponto', naJanela(x, y), 'clique')
      const outro = alvo && (neuronioFoco?.k !== alvo.k || neuronioFoco.i !== alvo.i)
      neuronioFoco = outro ? { k: alvo.k, i: alvo.i } : null
      redesenhar()
    },
    /** Primeiro quadradinho de um traço: diz o valor que o resto dele leva. */
    comecarTraco(x: number, y: number): { readonly valor: ValorPixel; readonly feitos: Set<number> } | null {
      preparar(true)
      const celula = geo && celulaDoSensor(geo, x, y)
      if (!celula) return null
      const valor = trocaDe(celula)
      pintar(celula, valor)
      return { valor, feitos: new Set([indiceDe(celula)]) }
    },
    /** Quadradinho sob o dedo no meio de um traço. */
    continuarTraco(x: number, y: number, valor: ValorPixel, feitos: Set<number>): boolean {
      const celula = geo && celulaDoSensor(geo, x, y)
      if (!celula || feitos.has(indiceDe(celula))) return false
      feitos.add(indiceDe(celula))
      arrastarPor(celula, valor)
      return true
    },
    /** Com o traço pronto, a rede lê o desenho inteiro uma vez. */
    terminarTraco() {
      if (quadroDoArrasto !== 0) mostrarArrasto()
      if (!movimento) {
        responder('pintura')
        return
      }
      avisos().aoLendo(atual.vencedora)
      lerDepoisDe(performance.now(), [], atual.grade, 'pintura')
    },
    /** Diz se há onde tocar neste ponto. */
    olhar(x: number, y: number): boolean {
      const alvo = geo && hitTestRede(geo, x, y)
      if (chaveDoAlvo(alvo) !== chaveDoAlvo(alvoHover)) {
        alvoHover = alvo
        redesenhar()
      }
      return alvo !== null
    },
    deixarDeOlhar() {
      if (!alvoHover) return
      alvoHover = null
      redesenhar()
    },
    desmontar(): RedeGuardada {
      montado = false
      parar()
      cancelAnimationFrame(quadroDaMedida)
      cancelAnimationFrame(quadroDoArrasto)
      window.clearTimeout(esperaDoCiclo)
      window.clearTimeout(esperaDoLed)
      document.removeEventListener('visibilitychange', demonstrar)
      for (const observador of [olharPerto, olharTamanho, olharTela]) observador.disconnect()
      canteiro.posicionar(null)
      avisos().aoLigadaMudar(false)
      avisos().aoLendo(null)
      return { servico: servicoAtual, resultado: atual, cicloCancelado, proximoDoCiclo }
    },
  }
}

export type MotorDaRede = ReturnType<typeof criarMotorDaRede>
