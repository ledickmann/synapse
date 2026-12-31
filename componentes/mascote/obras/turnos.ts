// A vez de um Dendê de seção: uma coisa por vez, e o pedido de quem visita passa na frente da obra. Só contas.
import { maniaEm } from '../ritmo'
import { DURACAO_DO_GESTO, type GestoComum } from './gestos'

/** Quanto dura uma tarefa e quando o golpe dela aparece. */
export type Tarefa = { readonly duracaoMs: number; readonly impactoMs: number }

/** O que ele faz agora e há quanto tempo. Na obra, `ms` conta de dentro da volta, e `volta` começa em zero. */
export type Momento<T extends string> = {
  readonly tipo: T | GestoComum | 'obra' | 'mania' | 'descanso'
  readonly ms: number
  readonly volta: number
}

/** Quantas vezes ele repete a obra a cada vez que a seção entra na tela. */
export const VOLTAS = 3

/** `mania` é o que ele faz sozinho enquanto descansa: `semente` separa o ritmo de um Dendê do ritmo do outro. */
export function criarTurnos<T extends string>(
  tarefas: Readonly<Record<T, Tarefa>>,
  voltaMs: number,
  mania?: { readonly semente: number; readonly duracaoMs: number },
) {
  type Vez = { readonly tipo: Momento<T>['tipo']; readonly desdeMs: number; readonly seq: number }
  const duracoes: Readonly<Record<string, number>> = {
    ...DURACAO_DO_GESTO,
    ...Object.fromEntries(Object.entries<Tarefa>(tarefas).map(([tipo, { duracaoMs }]) => [tipo, duracaoMs])),
    obra: VOLTAS * voltaMs,
  }
  const impactoDe = (tipo: string) => (Object.hasOwn(tarefas, tipo) ? tarefas[tipo as T].impactoMs : 0)
  const fimDa = ({ tipo, desdeMs }: Vez) => desdeMs + (duracoes[tipo] ?? Number.POSITIVE_INFINITY)
  let vez: Vez = { tipo: 'descanso', desdeMs: 0, seq: 0 }
  let golpe = 0
  let vistoMs = 0

  const anotarGolpe = (agoraMs: number) => {
    if (agoraMs >= vez.desdeMs + impactoDe(vez.tipo)) golpe = Math.max(golpe, vez.seq)
  }

  return {
    /** A seção entrou na tela: a obra começa, a não ser que ele já esteja ocupado. `doZero` começa de qualquer jeito. */
    entrar(agoraMs: number, doZero = false) {
      if (doZero || vez.tipo === 'descanso' || agoraMs >= fimDa(vez)) vez = { tipo: 'obra', desdeMs: agoraMs, seq: 0 }
    },
    /** `seq` é o número da reação, para quem marca o golpe por conta própria. */
    pedir(tipo: T | GestoComum, agoraMs: number, seq = 0) {
      anotarGolpe(agoraMs)
      // Quem está sendo segurado não larga o bloco para atender outro pedido.
      if (vez.tipo === 'carga') golpe = Math.max(golpe, seq)
      else vez = { tipo, desdeMs: agoraMs, seq }
    },
    /** A pessoa parou de segurar sem soltar o bloco. */
    largar(agoraMs: number) {
      if (vez.tipo === 'carga') vez = { tipo: 'descanso', desdeMs: agoraMs, seq: 0 }
    },
    em(agoraMs: number): Momento<T> {
      vistoMs = agoraMs
      anotarGolpe(agoraMs)
      if (agoraMs >= fimDa(vez)) vez = { tipo: 'descanso', desdeMs: agoraMs, seq: 0 }
      const ms = Math.max(0, agoraMs - vez.desdeMs)
      const naMania = mania && vez.tipo === 'descanso' ? maniaEm(ms, mania.semente, mania.duracaoMs) : null
      if (naMania !== null) return { tipo: 'mania', ms: naMania, volta: 0 }
      if (vez.tipo !== 'obra') return { tipo: vez.tipo, ms, volta: 0 }
      return { tipo: 'obra', ms: ms % voltaMs, volta: Math.floor(ms / voltaMs) }
    },
    /** A última reação cujo golpe já apareceu. */
    golpeDado: () => golpe,
    /** Hora do golpe que falta, ou `Infinity`. Vale também para o que o site pede sozinho, que não tem número. */
    golpeEm() {
      const quandoMs = vez.desdeMs + impactoDe(vez.tipo)
      return quandoMs > vistoMs ? quandoMs : Number.POSITIVE_INFINITY
    },
  }
}
