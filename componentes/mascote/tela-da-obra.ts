// Um canvas em que os Dendês trabalham: guarda o quadro, limpa só o que mudou e envia só isso para a tela.
import { criarQuadro, descarregarRegiao, limparQuadro, limparRegiao, type QuadroDual } from '../pixel/buffer'
import { lerPaletaPixel } from '../pixel/paleta'
import { tonsDoDende, type CorDende } from './cores'
import { criarMancha, manchar, recortarMancha } from './mancha'
import { criarPincel, type Pincel } from './pincel'

/** Canto do canvas em pixels CSS, a partir de quem o contém; tamanho em células; lado de cada célula. */
export type LugarDaTela = {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly k: number
}

/** Liga um canvas. Sem contexto 2D, nada é desenhado e nada quebra. */
export function criarTelaDaObra(canvas: HTMLCanvasElement, cor: CorDende) {
  const ctx = canvas.getContext('2d')
  const paleta = lerPaletaPixel(document.documentElement)
  const tons = tonsDoDende(cor, paleta)
  let quadro: QuadroDual | null = null
  let imagem: ImageData | null = null
  let mancha = criarMancha()

  return {
    /** Põe o canvas no lugar, ou o esconde com `null`. */
    ajustar(lugar: LugarDaTela | null): void {
      canvas.hidden = !lugar || !ctx
      if (!lugar || !ctx) {
        quadro = null
        return
      }
      const { x, y, w, h, k } = lugar
      canvas.style.left = `${x}px`
      canvas.style.top = `${y}px`
      canvas.style.width = `${w * k}px`
      canvas.style.height = `${h * k}px`
      if (quadro?.w === w && quadro.h === h) return
      canvas.width = w
      canvas.height = h
      quadro = criarQuadro(w, h)
      imagem = ctx.createImageData(w, h)
      limparQuadro(quadro, paleta.fundoBaixo, 0)
      mancha = criarMancha()
    },
    /** Troca o desenho inteiro pelo que `desenhar` pinta, com a origem no canto do canvas. */
    pintar<T>(desenhar: (p: Pincel) => T): T | undefined {
      if (!ctx || !quadro || !imagem) return undefined
      const antes = recortarMancha(mancha, quadro.w, quadro.h)
      if (antes) limparRegiao(quadro, antes.x, antes.y, antes.w, antes.h)
      const nova = criarMancha()
      const resposta = desenhar(criarPincel(quadro, paleta, tons, [0, 0], nova))
      const mexida = { ...nova }
      manchar(mexida, mancha.x0, mancha.y0, mancha.x1, mancha.y1)
      mancha = nova
      const suja = recortarMancha(mexida, quadro.w, quadro.h)
      if (suja) {
        descarregarRegiao(quadro, imagem.data, suja.x, suja.y, suja.w, suja.h)
        ctx.putImageData(imagem, 0, 0, suja.x, suja.y, suja.w, suja.h)
      }
      return resposta
    },
  }
}
