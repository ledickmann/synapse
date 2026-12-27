// O cabo que sai do receptor e termina no botão do WhatsApp, e o pulso que corre por ele.
import { limiarBayer } from './ruido'
import { celulaDeBrasa } from './sinapse'

type Ponto = readonly [x: number, y: number]

/** Pontas do cabo, em células. Com `margem`, ele desce por aquela coluna, ao lado do formulário. */
export type AncorasDoCabo = { readonly base: Ponto; readonly botao: Ponto; readonly margem?: number }

type Curva = readonly [a: Ponto, b: Ponto, c: Ponto, d: Ponto]

function percorrerCurva([a, b, c, d]: Curva): Ponto[] {
  const passos = Math.max(8, Math.ceil(Math.hypot(d[0] - a[0], d[1] - a[1]) * 1.4))
  return Array.from({ length: passos + 1 }, (_, i): Ponto => {
    const t = i / passos
    const q = 1 - t
    const eixo = (k: 0 | 1) => q * q * q * a[k] + 3 * q * q * t * b[k] + 3 * q * t * t * c[k] + t * t * t * d[k]
    return [eixo(0), eixo(1)]
  })
}

/** Largura do cabo na maquete: noutra tela, a curva estica por igual. */
const VAO_DA_MAQUETE = 207

function curvasPelaTela([bx, by]: Ponto, [fx, fy]: Ponto): readonly Curva[] {
  const s = (bx - fx) / VAO_DA_MAQUETE
  const meio: Ponto = [bx - 135 * s, by + 4]
  return [
    [[bx, by], [bx - 7 * s, by + 24], [bx - 73 * s, by + 14], meio],
    [meio, [bx - 165 * s, by], [bx - 185 * s, fy], [fx, fy]],
  ]
}

function curvasPelaMargem([bx, by]: Ponto, [fx, fy]: Ponto, margem: number): readonly Curva[] {
  const entrada: Ponto = [margem, by + 23]
  const saida: Ponto = [margem, fy - 14]
  const canto: Ponto = [Math.max(fx, margem - 16), fy]
  return [
    [[bx, by], [Math.min(margem, bx + 19), by + 12], [margem, by - 5], entrada],
    [entrada, [margem, by + 40], [margem, fy - 40], saida],
    [saida, [margem, fy], [margem - 4, fy], canto],
    [canto, canto, [fx, fy], [fx, fy]],
  ]
}

/** Caminho do cabo, da raiz do receptor à borda do botão, em pontos a no máximo duas células um do outro. */
export function calcularCabo({ base, botao, margem }: AncorasDoCabo): readonly Ponto[] {
  const curvas = margem === undefined ? curvasPelaTela(base, botao) : curvasPelaMargem(base, botao, margem)
  return curvas.flatMap((curva, i) => percorrerCurva(curva).slice(i === 0 ? 0 : 1))
}

/** Comprimento do caminho, em células. */
export function comprimentoDoCabo(pontos: readonly Ponto[]): number {
  return pontos.reduce((soma, [x, y], i) => {
    const antes = pontos[i - 1]
    return antes ? soma + Math.hypot(x - antes[0], y - antes[1]) : 0
  }, 0)
}

type Medidas = { readonly w: number; readonly h: number; readonly raioInicial: number; readonly raioFinal: number }

/** Célula do cabo e a que distância da raiz ela fica: é por essa ordem que o pulso passa. */
export type CelulaDoCabo = { readonly x: number; readonly y: number; readonly distancia: number }

export type CaboPronto = {
  readonly w: number
  readonly h: number
  readonly celulas: Uint8Array<ArrayBuffer>
  readonly percurso: readonly CelulaDoCabo[]
}

/** Desenha o cabo como um tubo que afina até o botão, com a luz de cima à esquerda. */
export function pintarCabo(pontos: readonly Ponto[], { w, h, raioInicial, raioFinal }: Medidas): CaboPronto {
  const celulas = new Uint8Array(w * h)
  const distancias = new Float32Array(w * h)
  let distancia = 0
  for (const [i, [x, y]] of pontos.entries()) {
    const antes = pontos[i - 1]
    if (antes) distancia += Math.hypot(x - antes[0], y - antes[1])
    const raio = raioInicial + ((raioFinal - raioInicial) * i) / pontos.length
    const alcance = Math.ceil(raio - 0.3)
    for (let b = -alcance; b <= alcance; b++) {
      for (let a = -alcance; a <= alcance; a++) {
        const px = Math.round(x) + a
        const py = Math.round(y) + b
        const na = a / (raio + 0.35)
        const nb = b / (raio + 0.35)
        const borda = na * na + nb * nb
        if (borda > 1 || px < 0 || py < 0 || px >= w || py >= h) continue
        const luz = (na * -0.55 + nb * -0.62 + Math.sqrt(1 - borda) * 0.56) * 0.5 + 0.42
        celulas[py * w + px] = celulaDeBrasa(luz * 9.2 + (limiarBayer(px, py) - 0.5) * 0.9)
        distancias[py * w + px] = distancia
      }
    }
  }
  const percurso: CelulaDoCabo[] = []
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (celulas[y * w + x]) percurso.push({ x, y, distancia: distancias[y * w + x] ?? 0 })
    }
  }
  percurso.sort((a, b) => a.distancia - b.distancia)
  return { w, h, celulas, percurso }
}

const VOLTA_DO_PULSO_MS = 2300

/** Frente de cada pulso, em células a partir da raiz. Um só some quando a cauda dele já saiu do cabo. */
export function posicoesDosPulsos(tMs: number, comprimento: number, quantos: number, cauda: number): readonly number[] {
  const volta = (tMs % VOLTA_DO_PULSO_MS) / VOLTA_DO_PULSO_MS
  return Array.from({ length: quantos }, (_, i) => ((volta + i) / quantos) * (comprimento + cauda))
}

/** Trecho do percurso entre duas distâncias, por busca binária: o pulso só toca nas células dele. */
export function trechoDoCabo(percurso: readonly CelulaDoCabo[], de: number, ate: number): readonly CelulaDoCabo[] {
  const procurar = (alvo: number) => {
    let [inicio, fim] = [0, percurso.length]
    while (inicio < fim) {
      const meio = (inicio + fim) >> 1
      if ((percurso[meio]?.distancia ?? 0) < alvo) inicio = meio + 1
      else fim = meio
    }
    return inicio
  }
  return percurso.slice(procurar(de), procurar(ate))
}
