// A vez de um Dendê de seção: uma coisa por vez, e o pedido de quem visita passa na frente da obra. Só contas.
import { DURACAO_DO_GESTO, type GestoComum } from './gestos'

/** Quanto dura uma tarefa e quando o golpe dela aparece. */
export type Tarefa = { readonly duracaoMs: number; readonly impactoMs: number }

/** O que ele faz agora e há quanto tempo. Na obra, `ms` conta de dentro da volta, e `volta` começa em zero. */
export type Momento<T extends string> = {
  readonly tipo: T | GestoComum | 'obra' | 'descanso'
  readonly ms: number
  readonly volta: number
}

/** Quantas vezes ele repete a obra a cada vez que a seção entra na tela. */
export const VOLTAS = 3

export function criarTurnos<T extends string>(tarefas: Readonly<Record<T, Tarefa>>, voltaMs: number) {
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
      vez = { tipo, desdeMs: agoraMs, seq }
    },
    em(agoraMs: number): Momento<T> {
      anotarGolpe(agoraMs)
      if (agoraMs >= fimDa(vez)) vez = { tipo: 'descanso', desdeMs: agoraMs, seq: 0 }
      const ms = Math.max(0, agoraMs - vez.desdeMs)
      if (vez.tipo !== 'obra') return { tipo: vez.tipo, ms, volta: 0 }
      return { tipo: 'obra', ms: ms % voltaMs, volta: Math.floor(ms / voltaMs) }
    },
    /** A última reação cujo golpe já apareceu. */
    golpeDado: () => golpe,
  }
}
