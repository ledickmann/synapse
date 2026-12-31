// As letras do nome na página: onde cada uma está, e como tirar uma só do lugar sem mexer nas outras.
import { lugarNoLayout } from '../mundo/medidas'
import type { Letra, LetraMedida, PoseDaLetra } from './obras/topo'

const letrasDe = (raiz: ParentNode) => Array.from(raiz.querySelectorAll<HTMLElement>('[data-letra]'))

const borda = (elemento: Element | null | undefined, lado: 'left' | 'right') =>
  elemento?.getBoundingClientRect()[lado] ?? 0

/** Só a letra fora do lugar vira `inline-block`, para poder girar. As margens devolvem o espaço que ela tinha. */
function soltar(letra: HTMLElement): void {
  const proxima = letra.nextElementSibling
  const fim = () => (proxima ? borda(proxima, 'left') : borda(letra.parentElement, 'right'))
  const [esquerda, direita] = [borda(letra, 'left'), fim()]
  letra.style.display = 'inline-block'
  letra.style.marginLeft = `${esquerda - borda(letra, 'left')}px`
  letra.style.marginRight = `${direita - fim()}px`
}

function repor(letra: HTMLElement): void {
  letra.style.display = ''
  letra.style.marginLeft = ''
  letra.style.marginRight = ''
  letra.style.transform = ''
}

/** Liga a obra às letras dentro de `nome`. */
export function criarLetras(nome: HTMLElement) {
  const linhas = () => Array.from(nome.querySelectorAll<HTMLElement>('.sinapse-nome-linha'), letrasDe)
  let achadas = linhas()
  let soltas = new Set<HTMLElement>()

  const porTodasNoLugar = () => {
    soltas.forEach(repor)
    soltas = new Set()
  }

  return {
    porTodasNoLugar,
    /** Lugar de cada letra a partir de `origem`. Põe todas no lugar antes: a `inline-block` tem outra altura. */
    medir(origem: HTMLElement): readonly (readonly LetraMedida[])[] {
      porTodasNoLugar()
      achadas = linhas()
      const canto = lugarNoLayout(origem)
      const estilo = getComputedStyle(nome)
      const pincel = document.createElement('canvas').getContext('2d')
      if (!pincel) return []
      pincel.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`
      const { fontBoundingBoxAscent: subida, actualBoundingBoxAscent: maiuscula } = pincel.measureText('N')
      return achadas.map((linha) =>
        linha.map((letra) => {
          const { x, y } = lugarNoLayout(letra)
          const base = y - canto.y + subida
          return { x0: x - canto.x, x1: x - canto.x + letra.offsetWidth, alto: base - maiuscula, base }
        }),
      )
    },
    /** Tira do lugar só estas, e devolve as outras. */
    posar(poses: readonly { readonly letra: Letra; readonly pose: PoseDaLetra }[]) {
      const agora = new Map<HTMLElement, PoseDaLetra>()
      for (const { letra, pose } of poses) {
        const elemento = achadas[letra.palavra]?.[letra.letra]
        if (elemento) agora.set(elemento, pose)
      }
      for (const elemento of soltas) if (!agora.has(elemento)) repor(elemento)
      for (const [elemento, { sobe, gira }] of agora) {
        if (!soltas.has(elemento)) soltar(elemento)
        elemento.style.transform = `translateY(${(-sobe).toFixed(2)}px) rotate(${gira.toFixed(2)}deg)`
      }
      soltas = new Set(agora.keys())
    },
  }
}
