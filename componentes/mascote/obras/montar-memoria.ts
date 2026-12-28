// Liga a obra da memória à página: o pente, a placa que diz o que ele mostra, e o balão do rosa.
import { SOBRE_DENDE_FALA_ESCRITA, SOBRE_DENDE_FALA_LEITURA } from '@/lib/texto'
import type { Foco } from '../../memoria/foco'
import { CHIPS, decodificar } from '../../memoria/mapa'
import type { Placa } from '../../memoria/placa'
import { memoriaDaVisita } from '../../memoria/visita'
import { lugarNoLayout } from '../../mundo/medidas'
import type { Ponto } from '../bracos'
import type { MontarObra } from '../DendeDaSecao'
import type { TipoAcao } from '../lei'
import {
  CAMINHADA_MS,
  colunaPara,
  descansarComOFerro,
  desenharRosa,
  LARGURA_DO_PLUGUE,
  medirMemoria,
  noLimite,
  pousadosNaVolta,
  TAREFAS_DA_MEMORIA,
  VOLTA_DA_MEMORIA_MS,
  type ByteEmVoo,
  type MedidaDaMemoria,
  type MomentoDaMemoria,
} from './memoria'
import { criarObraDaSecao } from './secao'
import { naViagem, type Viagem } from './viagem'

const TOQUE = { minimo: 44, largo: 72 } as const
const FALA_MS = 2400
/** Quanto ele leva para andar uma célula. */
const PASSO_MS = 9

const TAREFA_DE: Partial<Record<TipoAcao, keyof typeof TAREFAS_DA_MEMORIA>> = {
  chip: 'ler',
  coordenadas: 'coordenadas',
  direta: 'encaixar',
  bastidores: 'apertar',
}

/** O pente dentro de `raiz`, em pixels CSS a partir do canto dela. */
function lerPente(raiz: HTMLElement) {
  const canto = lugarNoLayout(raiz)
  const caixa = (elemento: HTMLElement) => {
    const { x, y } = lugarNoLayout(elemento)
    return { x: x - canto.x, y: y - canto.y, w: elemento.offsetWidth, h: elemento.offsetHeight }
  }
  const chips = Array.from(raiz.querySelectorAll<HTMLElement>('.sinapse-ram-chip'))
  const visor = raiz.querySelector<HTMLElement>('.sinapse-ram-visor')
  const coordenadas = raiz.closest('section')?.querySelector<HTMLElement>('.sinapse-coordenadas')
  const [primeiro] = chips
  if (!visor || !primeiro) return null
  const origem = caixa(primeiro)
  return {
    w: raiz.offsetWidth,
    visor: caixa(visor),
    chips: chips.map(caixa),
    celulas: Array.from(primeiro.querySelectorAll('i'), (celula): Ponto => {
      const { x, y, w, h } = caixa(celula)
      return [x + w / 2 - origem.x, y + h / 2 - origem.y]
    }),
    coordenadasX1: coordenadas ? caixa(coordenadas).x + coordenadas.offsetWidth : 0,
  }
}

/** `placa` é o que o pente mostra: o rosa solda e ergue o byte em destaque nela. */
export const montarMemoria =
  (placa: Placa): MontarObra =>
  (raiz, botao, movimento) => {
    const pente = raiz.closest<HTMLElement>('.sinapse-ram')
    const balao = raiz.querySelector<HTMLElement>('.sinapse-ram-balao')
    if (!pente) return null
    let medida: MedidaDaMemoria | null = null
    let x = 0
    let destino = 0
    let viagem: Viagem = { de: 0, desdeMs: 0, duraMs: 1 }
    /** O último destaque que a pessoa já viu na placa. */
    let visto: Foco | null = null
    let naTela = false
    let alegre = false
    let falaAteMs = 0
    let ultima: keyof typeof TAREFAS_DA_MEMORIA = 'ler'

    const emDestaque = (): ByteEmVoo => {
      const { foco, bytes, janela } = placa.estado()
      const posicao = foco.endereco - janela
      return { valor: bytes[posicao] ?? 0, chip: decodificar(foco.endereco).chip, batida: Math.floor(posicao / CHIPS) }
    }
    const naEscrita = () => placa.estado().foco.modo === 'escrita'

    const ir = (ate: number, agoraMs: number) => {
      if (ate === destino) return
      viagem = { de: x, desdeMs: agoraMs, duraMs: Math.min(CAMINHADA_MS, Math.abs(ate - x) * PASSO_MS) }
      destino = ate
    }

    const destinoDe = ({ tipo }: MomentoDaMemoria): number => {
      if (!medida) return destino
      const { chip } = emDestaque()
      if (tipo === 'ler' || (tipo === 'obra' && !naEscrita())) return colunaPara(medida, chip, 'erguer')
      if (tipo === 'obra') return colunaPara(medida, chip, 'soldar')
      return tipo === 'encaixar'
        ? Math.max(medida.limites[0], Math.min(destino, medida.tela.w - LARGURA_DO_PLUGUE))
        : destino
    }

    const falar = () => {
      if (!balao || !medida) return
      const respondendo = movimento && performance.now() < falaAteMs
      const visivel = String(alegre || respondendo)
      if (balao.dataset.visivel !== visivel) balao.dataset.visivel = visivel
      const fala = naEscrita() ? SOBRE_DENDE_FALA_ESCRITA : SOBRE_DENDE_FALA_LEITURA
      if (balao.dataset.fala !== fala) balao.dataset.fala = fala
    }

    // Parado, ninguém redesenha: o balão acompanha a placa por conta própria (X4).
    const largarPlaca = movimento ? () => {} : placa.assinar(falar)

    const obra = criarObraDaSecao(
      {
        id: 'leitor',
        cor: 'rosa',
        corDoAviso: 'rosa',
        botao,
        tarefas: TAREFAS_DA_MEMORIA,
        voltaMs: VOLTA_DA_MEMORIA_MS,
        medir() {
          const lido = lerPente(pente)
          const telaAntes = JSON.stringify(medida?.tela)
          medida = lido && medirMemoria(lido, window.innerWidth)
          if (!medida) return null
          if (JSON.stringify(medida.tela) === telaAntes) ir(noLimite(medida.limites, destino), performance.now())
          else {
            // As colunas mudaram: a dele, contada nas de antes, não vale mais.
            destino = colunaPara(medida, emDestaque().chip, naEscrita() ? 'soldar' : 'erguer')
            viagem = { de: destino, desdeMs: 0, duraMs: 1 }
            x = destino
          }
          const { k } = medida.tela
          const lado = k === 2 ? TOQUE.largo : TOQUE.minimo
          return { tela: medida.tela, botao: { dx: (26 * k - lado) / 2, dy: 28 * k - lado, w: lado, h: lado } }
        },
        corpo(momento, agoraMs) {
          if (!medida) return [0, 0]
          if (momento.tipo === 'carga') {
            // O bloco cresce onde ele foi seguro: no meio do caminho, ele para.
            destino = x
            viagem = { de: x, desdeMs: 0, duraMs: 1 }
          } else if (movimento) ir(destinoDe(momento), agoraMs)
          x = movimento ? naViagem(viagem, destino, agoraMs) : destino
          return [x, medida.chao - 28]
        },
        tarefaDe({ acao: { tipo } }, agoraMs) {
          if (tipo === 'dende' || tipo === 'repetir') falaAteMs = agoraMs + FALA_MS
          if (tipo === 'repetir') return ultima
          const tarefa = TAREFA_DE[tipo] ?? null
          if (tarefa) ultima = tarefa
          return tarefa
        },
        desenhar({ p, dele, momento, agoraMs, livre }) {
          if (!medida) return
          falar()
          const soldando = momento.tipo === 'obra' && momento.volta === 0 && naEscrita()
          placa.pousar(soldando ? pousadosNaVolta(momento.ms) : 8)
          if (naTela && placa.estado().pousados === null) visto = placa.estado().foco
          const chegaMs = viagem.desdeMs + viagem.duraMs
          const andouMs = Math.max(0, chegaMs - (agoraMs - momento.ms))
          desenharRosa(
            p,
            dele,
            {
              medida,
              // Quem já estava perto não espera o tempo da caminhada mais longa.
              momento: momento.tipo === 'ler' ? { ...momento, ms: momento.ms + CAMINHADA_MS - andouMs } : momento,
              corpo: [x, medida.chao - 28],
              byte: emDestaque(),
              escrita: naEscrita(),
              coordenadas: [...memoriaDaVisita.lerCampo('latitude'), ...memoriaDaVisita.lerCampo('longitude')],
              andando: agoraMs >= chegaMs || !movimento ? 0 : destino > viagem.de ? 1 : -1,
            },
            livre,
          )
        },
        aoMudarDeTela(visivel) {
          naTela = visivel
          if (visivel && movimento && placa.estado().foco !== visto) return placa.receber()
          placa.pousar(8)
          return false
        },
        descansar: descansarComOFerro,
        encerrar() {
          largarPlaca()
          placa.pousar(8)
        },
      },
      movimento,
    )
    return {
      ...obra,
      alegrar(novo) {
        alegre = novo
        obra.alegrar(novo)
      },
    }
  }
