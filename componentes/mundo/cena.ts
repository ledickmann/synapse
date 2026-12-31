// O fundo da página: céu e neurônios num canvas fixo. Ao rolar, só muda o lugar de imagens prontas.
import type { PaletaPixel } from '../pixel/paleta'
import { criarRecortador, type AnelNaTela } from './anel'
import { esquerdaNaTela, topoNaTela } from './camadas'
import { desvioDoCeu } from './ceu'
import { ceuCobre, estoque, type Imagem } from './estoque'
import { criarEscurecedor, type Recortes } from './recortes'
import { criarTela } from './tela'

/** Janela em pixels CSS e o tamanho da célula nela. */
export type Janela = { readonly largura: number; readonly altura: number; readonly k: number }

/** Desenha o mundo na janela. Parado, não redesenha: só quando algo mudou de lugar. */
export function criarCena(tela: HTMLCanvasElement, paleta: PaletaPixel) {
  const ctx = tela.getContext('2d')
  const escura = criarTela(1, 1)
  const ctxEscura = escura.getContext('2d')
  const escurecer = criarEscurecedor()
  const recortarPeloAnel = criarRecortador(paleta.dourado)
  let ultimo = ''

  const pintar = (
    destino: CanvasRenderingContext2D,
    versao: keyof Imagem,
    janela: Janela,
    camera: number,
    brilhos: readonly number[] = [],
  ) => {
    const { width: w, height: h } = destino.canvas
    if (!estoque.ceu) return
    destino.drawImage(estoque.ceu.imagem[versao], 0, -desvioDoCeu(camera))
    for (const [i, { camada, imagem }] of estoque.neuronios.entries()) {
      const y = topoNaTela(camada, h, camera)
      if (y <= -camada.h || y >= h) continue
      const x = esquerdaNaTela(camada, w, janela.largura)
      destino.drawImage(imagem[versao], x, y)
      const brilho = brilhos[i] ?? 0
      if (brilho <= 0) continue
      // Somado a ele mesmo, o neurônio acende nas próprias cores.
      destino.globalCompositeOperation = 'lighter'
      destino.globalAlpha = brilho
      destino.drawImage(imagem[versao], x, y)
      destino.globalCompositeOperation = 'source-over'
      destino.globalAlpha = 1
    }
  }

  const ajustar = ({ largura, altura, k }: Janela) => {
    const [w, h] = [Math.ceil(largura / k), Math.ceil(altura / k)]
    if (tela.width === w && tela.height === h) return
    for (const alvo of [tela, escura]) {
      alvo.width = w
      alvo.height = h
    }
    tela.style.width = `${w * k}px`
    tela.style.height = `${h * k}px`
    ultimo = ''
  }

  return {
    /** Esquece o último desenho: a página ou o estoque mudou. */
    invalidar() {
      ultimo = ''
    },
    /** Os neurônios na ordem em que uma cadeia os acende: primeiro os que estão à vista, do mais perto de `ponto`. */
    ordemDaCadeia({ largura, altura, k }: Janela, camera: number, ponto: { readonly x: number; readonly y: number }) {
      const [w, h] = [Math.ceil(largura / k), Math.ceil(altura / k)]
      return estoque.neuronios
        .map(({ camada }, i) => {
          const [x, y] = [
            esquerdaNaTela(camada, w, largura) + camada.raizX,
            topoNaTela(camada, h, camera) + camada.raizY,
          ]
          const aVista = x > 0 && x < w && y > 0 && y < h
          return { i, longe: Math.hypot(x - ponto.x / k, y - ponto.y / k) + (aVista ? 0 : 1e6) }
        })
        .sort((a, b) => a.longe - b.longe)
        .map(({ i }) => i)
    },
    /**
     * `camera` é quanto o mundo andou, em células; `rolagem`, quanto a página rolou, em pixels; `brilhos`, de 0 a 1, o
     * quanto cada neurônio está aceso.
     */
    desenhar(
      janela: Janela,
      camera: number,
      rolagem: number,
      recortes: Recortes,
      anel: AnelNaTela | null,
      brilhos: readonly number[] = [],
    ): boolean {
      const [w, h] = [Math.ceil(janela.largura / janela.k), Math.ceil(janela.altura / janela.k)]
      if (!ctx || !ctxEscura || !ceuCobre({ w, h })) return false
      ajustar(janela)
      const aVista = recortes.em({ x: 0, y: rolagem, w, h, k: janela.k })
      const desenho = [
        desvioDoCeu(camera),
        anel?.raio,
        ...brilhos,
        ...estoque.neuronios.map(({ camada }) => topoNaTela(camada, h, camera)),
        ...aVista.flatMap(({ x, y, tela: { width, height } }) => [x, y, width, height]),
      ].join()
      if (desenho === ultimo) return true
      ultimo = desenho
      pintar(ctx, 'claro', janela, camera, brilhos)
      if (aVista.length > 0) {
        pintar(ctxEscura, 'escuro', janela, camera)
        escurecer(ctx, aVista, escura)
      }
      if (anel) recortarPeloAnel(ctx, { x: 0, y: 0, w, h, k: janela.k }, anel)
      return true
    },
  }
}
