// Raio de um ponto a outro: uma linha quebrada ao meio várias vezes, com ramos e um clarão na chegada.
import { limiarBayer } from '../mundo/ruido'
import { aleatorioSemente } from '../pixel/buffer'
import { misturarRgb, type Rgb } from '../pixel/paleta'
import { tracarReta, type Ponto } from './bracos'
import type { Pincel } from './pincel'

function quebrar(sorteio: () => number, de: Ponto, ate: Ponto, desvio: number, vezes: number): readonly Ponto[] {
  let pontos: readonly Ponto[] = [de, ate]
  let folga = desvio
  for (let vez = 0; vez < vezes; vez++) {
    pontos = pontos.flatMap((ponto, i): readonly Ponto[] => {
      const antes = pontos[i - 1]
      if (!antes) return [ponto]
      const [dx, dy] = [ponto[0] - antes[0], ponto[1] - antes[1]]
      const comprimento = Math.hypot(dx, dy) || 1
      const fora = (sorteio() - 0.5) * 2 * folga
      const meio: Ponto = [
        (antes[0] + ponto[0]) / 2 - (dy / comprimento) * fora,
        (antes[1] + ponto[1]) / 2 + (dx / comprimento) * fora,
      ]
      return [meio, ponto]
    })
    folga *= 0.52
  }
  return pontos
}

const cobrir = (pontos: readonly Ponto[]) =>
  pontos.slice(1).flatMap((ponto, i) => tracarReta(pontos[i] ?? ponto, ponto))

/** Desenha o raio. A mesma semente dá o mesmo raio. */
export function desenharRaio(p: Pincel, de: Ponto, ate: Ponto, cor: Rgb, semente: number): void {
  const { estrela, fundo } = p.paleta
  const sorteio = aleatorioSemente(semente)
  const comprimento = Math.hypot(ate[0] - de[0], ate[1] - de[1])
  const rumo = Math.atan2(ate[1] - de[1], ate[0] - de[0])
  const tronco = quebrar(sorteio, de, ate, Math.min(12, comprimento * 0.13), 5)
  const ramos = Array.from({ length: 4 }, () => {
    const raiz = tronco[Math.floor(tronco.length * (0.18 + sorteio() * 0.6))] ?? de
    const angulo = rumo + (sorteio() < 0.5 ? -1 : 1) * (0.5 + sorteio() * 0.7)
    const alcance = Math.min(26, comprimento * (0.12 + sorteio() * 0.16))
    const ponta: Ponto = [raiz[0] + Math.cos(angulo) * alcance, raiz[1] + Math.sin(angulo) * alcance]
    return cobrir(quebrar(sorteio, raiz, ponta, alcance * 0.2, 3))
  })
  const caminho = cobrir(tronco)
  caminho.forEach(([x, y], i) => {
    if (i % 10 === 0) p.halo(x, y, 7, 0.5, cor)
  })
  const sombra = misturarRgb(cor, fundo, 0.5)
  for (const [x, y] of caminho) {
    if (limiarBayer(x, y) >= 0.7) continue
    p.caixa(x - 2, y, 5, 1, sombra)
    p.caixa(x, y - 2, 1, 5, sombra)
  }
  for (const [x, y] of ramos.flat()) p.ponto(x, y, cor)
  for (const [x, y] of caminho) {
    p.caixa(x - 1, y, 3, 1, cor)
    p.caixa(x, y - 1, 1, 3, cor)
  }
  for (const [x, y] of caminho) p.ponto(x, y, estrela)
  p.halo(ate[0], ate[1], 9, 1, cor)
  for (let k = 0; k < 9; k++) {
    const angulo = sorteio() * Math.PI * 2
    const longe = 3 + sorteio() * 8
    p.ponto(ate[0] + Math.cos(angulo) * longe, ate[1] + Math.sin(angulo) * longe, sorteio() < 0.5 ? estrela : cor)
  }
}
