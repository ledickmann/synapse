// Compilador puro de sprites declarativos: funde células contíguas da mesma cor em um único `<path d="...">`
// por token, eliminando costuras subpixel (hairline seams) em Retina e reduzindo nós DOM em até 80% (G21).

import type { CamadaPathSprite, SpritePixel } from './tipos'

type Retangulo = {
  x: number
  y: number
  w: number
  h: number
}

const CACHE_COMPILADO = new WeakMap<SpritePixel, readonly (readonly CamadaPathSprite[])[]>()

function extrairRetangulosSimbolo(grade: readonly string[], simbolo: string): Retangulo[] {
  const porLinha: Retangulo[] = []

  for (let y = 0; y < grade.length; y++) {
    const linha = grade[y]
    if (linha === undefined) continue
    let x = 0
    while (x < linha.length) {
      if (linha[x] !== simbolo) {
        x += 1
        continue
      }
      const inicio = x
      while (x < linha.length && linha[x] === simbolo) x += 1
      porLinha.push({ x: inicio, y, w: x - inicio, h: 1 })
    }
  }

  // Funde faixas verticais com exatamente o mesmo `x` e `w` em retângulos maiores.
  const fundidos: Retangulo[] = []
  for (const atual of porLinha) {
    const anterior = fundidos.find((r) => r.x === atual.x && r.w === atual.w && r.y + r.h === atual.y)
    if (anterior !== undefined) {
      anterior.h += 1
    } else {
      fundidos.push({ ...atual })
    }
  }
  return fundidos
}

function retangulosParaPathD(retangulos: readonly Retangulo[]): string {
  const partes: string[] = []
  for (const r of retangulos) {
    partes.push(`M${r.x} ${r.y}h${r.w}v${r.h}h-${r.w}Z`)
  }
  return partes.join('')
}

function compilarQuadro(grade: readonly string[], sprite: SpritePixel): readonly CamadaPathSprite[] {
  const simbolos = Object.keys(sprite.paleta)
  const camadas: CamadaPathSprite[] = []

  for (const simbolo of simbolos) {
    if (simbolo === '.' || simbolo.length !== 1) continue
    const token = sprite.paleta[simbolo]
    if (token === undefined) continue
    const retangulos = extrairRetangulosSimbolo(grade, simbolo)
    if (retangulos.length === 0) continue
    camadas.push({
      simbolo,
      token,
      d: retangulosParaPathD(retangulos),
    })
  }

  return camadas
}

/**
 * Compila todos os quadros de um `SpritePixel` em camadas `<path>` fundidas por cor,
 * memoizando o resultado por identidade do objeto em `WeakMap`.
 */
export function compilarSprite(sprite: SpritePixel): readonly (readonly CamadaPathSprite[])[] {
  const existente = CACHE_COMPILADO.get(sprite)
  if (existente !== undefined) return existente

  const compilados = sprite.quadros.map((grade) => compilarQuadro(grade, sprite))
  CACHE_COMPILADO.set(sprite, compilados)
  return compilados
}

/** Retorna as camadas compiladas de um quadro específico (com fallback seguro para o quadro `0`). */
export function camadasDoQuadro(sprite: SpritePixel, quadro = 0): readonly CamadaPathSprite[] {
  const todos = compilarSprite(sprite)
  if (todos.length === 0) return []
  const idx = Number.isFinite(quadro) ? Math.abs(Math.trunc(quadro)) % todos.length : 0
  return todos[idx] ?? todos[0] ?? []
}
