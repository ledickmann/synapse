// O que as ações desenham: caixas, braços, ferramentas, faíscas e luz pontilhada, num `QuadroDual`.
import { limiarBayer } from '../mundo/ruido'
import { aleatorioSemente, misturarPixel, type QuadroDual } from '../pixel/buffer'
import { misturarRgb, type PaletaPixel, type Rgb } from '../pixel/paleta'
import { celulasDoBraco, contornar, cotoveloPara, OMBRO_D, tracarReta, type Celula, type Ponto } from './bracos'
import type { TonsDende } from './cores'
import { ALTURA_DENDE_32, desenharDende, LARGURA_DENDE_32, type OpcoesDende } from './dende'
import { celulasDaFerramenta, celulasDoDesenho, type Ferramenta } from './ferramentas'
import { criarMancha, manchar, type Mancha } from './mancha'

type OpcoesFaiscas = {
  readonly quantas?: number
  readonly semente?: number
  readonly cores?: readonly Rgb[]
  readonly forca?: number
  /** Linha em que elas param de cair. */
  readonly chao?: number
}

/** Até onde vão, fora do corpo, o contorno e o brilho das pontas da copa. */
const BRILHO_DO_CORPO = 6

export type OpcoesCorpo = Partial<Omit<OpcoesDende, keyof TonsDende>>

type Pintar<T extends readonly unknown[]> = (...args: T) => void

export type Pincel = {
  readonly paleta: PaletaPixel
  /** Cor da energia de quem desenha: azul nos azuis, dourada nos outros. */
  readonly destaque: Rgb
  readonly ponto: Pintar<[x: number, y: number, cor: Rgb, alfa?: number]>
  readonly caixa: Pintar<[x: number, y: number, w: number, h: number, cor: Rgb, alfa?: number]>
  readonly reta: Pintar<[de: Ponto, ate: Ponto, cor: Rgb, alfa?: number]>
  /** Mancha de luz pontilhada, mais densa no meio. */
  readonly halo: Pintar<[x: number, y: number, raio: number, forca: number, cor: Rgb]>
  /** Clarão do golpe em três passos: cheio, aberto e quase apagado. */
  readonly estalo: Pintar<[x: number, y: number, passo: 0 | 1 | 2, cor?: Rgb]>
  /** Faíscas que saltam de um ponto, sobem e caem, `ms` depois do golpe. */
  readonly faiscas: Pintar<[x: number, y: number, ms: number, opcoes?: OpcoesFaiscas]>
  /** Bloco de memória: aceso quando guarda 1, apagado quando guarda 0. */
  readonly bloco: Pintar<[cx: number, cy: number, lado: number, cor?: Rgb, aceso?: boolean, alfa?: number]>
  /** Rastro de um golpe: um arco que se desfaz para trás. Ângulos em graus, com zero para cima. */
  readonly arco: Pintar<[cx: number, cy: number, dentro: number, fora: number, de: number, ate: number, cor: Rgb]>
  /** Braço direito, do ombro até `mao`. O ombro desce com o corpo agachado; a mão, não. */
  readonly braco: Pintar<[mao: Ponto, agachado?: number, cotovelo?: Ponto, ombro?: Ponto]>
  /** Ferramenta girada em `graus`, segura por `mao`. */
  readonly ferramenta: Pintar<[nome: Ferramenta, mao: Ponto, graus: number, punho?: Ponto]>
  /** Desenho parado, sem girar. */
  readonly desenho: Pintar<[nome: Ferramenta, canto: Ponto]>
  /** O corpo de sempre, no canto da origem. */
  readonly corpo: Pintar<[opcoes: OpcoesCorpo]>
  /** O mesmo pincel com a origem em outro lugar: tudo o que ele pinta anda junto. */
  readonly mover: (x: number, y: number) => Pincel
  /** O mesmo pincel virado para o outro lado, em volta do meio do corpo. */
  readonly espelhar: () => Pincel
}

/**
 * Pincel com a origem no canto do corpo do Dendê. O que é pintado por cima apaga a luz de baixo: sem isso, o brilho dos
 * olhos atravessaria a máscara de solda. `mancha` recebe a área pintada.
 */
export function criarPincel(
  f: QuadroDual,
  paleta: PaletaPixel,
  tons: TonsDende,
  [ox, oy]: Ponto,
  mancha: Mancha = criarMancha(),
  espelhado = false,
): Pincel {
  const ponto = (x: number, y: number, cor: Rgb, alfa = 1) => {
    const coluna = espelhado ? LARGURA_DENDE_32 - 1 - Math.round(x) : Math.round(x)
    const [px, py] = [coluna + ox, Math.round(y) + oy]
    if (px < 0 || py < 0 || px >= f.w || py >= f.h || alfa <= 0) return
    manchar(mancha, px, py, px + 1, py + 1)
    if (alfa >= 1) {
      const i = (py * f.w + px) * 4
      f.lit.fill(0, i, i + 4)
    }
    misturarPixel(f, px, py, cor, alfa * 255)
  }

  const caixa = (x: number, y: number, w: number, h: number, cor: Rgb, alfa = 1) => {
    const [cx, cy, cw, ch] = [x, y, w, h].map(Math.round) as [number, number, number, number]
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) ponto(cx + i, cy + j, cor, alfa)
  }

  const reta = (de: Ponto, ate: Ponto, cor: Rgb, alfa = 1) => {
    for (const [x, y] of tracarReta(de, ate)) ponto(x, y, cor, alfa)
  }

  const comContorno = (celulas: readonly Celula[]) => {
    for (const [x, y] of contornar(celulas)) ponto(x, y, paleta.fundoBaixo, 0.85)
    for (const { x, y, cor } of celulas) ponto(x, y, cor)
  }

  const halo = (x: number, y: number, raio: number, forca: number, cor: Rgb) => {
    const [cx, cy] = [Math.round(x), Math.round(y)]
    for (let b = -raio; b <= raio; b++) {
      for (let a = -raio; a <= raio; a++) {
        const perto = Math.max(0, 1 - Math.hypot(a, b) / (raio + 0.5))
        const valor = perto * perto * forca
        if (valor > limiarBayer(cx + a + ox, cy + b + oy)) ponto(cx + a, cy + b, cor, 0.25 + 0.5 * Math.min(1, valor))
      }
    }
  }

  const estalo = (x: number, y: number, passo: 0 | 1 | 2, cor: Rgb = paleta.dourado) => {
    const raio = [2, 5, 7][passo] ?? 7
    const tom = [paleta.estrela, cor, misturarRgb(cor, paleta.brasa, 0.6)][passo] ?? cor
    halo(x, y, passo === 0 ? 9 : 7, passo === 0 ? 1 : 0.55, cor)
    const comeco = passo === 0 ? 0 : 1 + passo
    for (let d = comeco; d <= raio; d++) {
      if (d === comeco && passo > 0) continue
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        ponto(x + a * d, y + b * d, tom)
    }
    for (let d = comeco; d <= Math.round(raio * 0.72); d++) {
      for (const [a, b] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ] as const)
        ponto(x + a * d, y + b * d, tom)
    }
    if (passo === 0) caixa(x - 1, y - 1, 3, 3, paleta.estrela)
  }

  const faiscas = (
    x: number,
    y: number,
    ms: number,
    {
      quantas = 9,
      semente = 3,
      forca = 1,
      chao = Number.POSITIVE_INFINITY,
      cores = [paleta.estrela, paleta.dourado, paleta.acento, paleta.brasa],
    }: OpcoesFaiscas = {},
  ) => {
    const sorteio = aleatorioSemente(semente)
    for (let i = 0; i < quantas; i++) {
      const angulo = -Math.PI / 2 + (sorteio() - 0.5) * 2.4
      const rapidez = (0.03 + sorteio() * 0.05) * forca
      const dura = 240 + sorteio() * 260
      const grossa = sorteio() < 0.35
      if (ms < 0 || ms > dura) continue
      const vida = ms / dura
      const cor = cores[Math.min(cores.length - 1, Math.floor(vida * cores.length))] ?? paleta.dourado
      const lado = grossa && vida < 0.4 ? 2 : 1
      const queda = 0.00016 * ms * ms
      caixa(
        x + Math.cos(angulo) * rapidez * ms,
        Math.min(chao, y + Math.sin(angulo) * rapidez * ms + queda),
        lado,
        lado,
        cor,
      )
    }
  }

  const bloco = (cx: number, cy: number, lado: number, cor: Rgb = paleta.dourado, aceso = true, alfa = 1) => {
    const [x, y] = [Math.round(cx - lado / 2), Math.round(cy - lado / 2)]
    caixa(x - 1, y - 1, lado + 2, lado + 2, paleta.fundoBaixo, alfa)
    if (!aceso) {
      caixa(x, y, lado, lado, paleta.linha, alfa)
      caixa(x + 1, y + 1, lado - 2, lado - 2, paleta.fundoAlto, alfa)
      return
    }
    caixa(x, y, lado, lado, misturarRgb(cor, paleta.fundo, 0.4), alfa)
    caixa(x, y, lado - 1, lado - 1, cor, alfa)
    caixa(x, y, Math.max(1, lado - 3), 1, paleta.estrela, alfa)
    caixa(x, y, 1, Math.max(1, lado - 3), paleta.estrela, alfa)
  }

  const arco = (cx: number, cy: number, dentro: number, fora: number, de: number, ate: number, cor: Rgb) => {
    for (let y = -fora; y <= fora; y++) {
      for (let x = -fora; x <= fora; x++) {
        const distancia = Math.hypot(x, y)
        if (distancia < dentro || distancia > fora) continue
        const bruto = (Math.atan2(y, x) * 180) / Math.PI + 90
        const angulo = bruto < -90 ? bruto + 360 : bruto
        if (angulo < de || angulo > ate) continue
        const avanco = (angulo - de) / (ate - de)
        const forca = avanco * (1 - Math.abs(distancia - (dentro + fora) / 2) / (fora - dentro))
        const [px, py] = [Math.round(cx + x), Math.round(cy + y)]
        if (forca > limiarBayer(px + ox, py + oy) * 0.8) ponto(px, py, avanco > 0.72 ? paleta.estrela : cor)
      }
    }
  }

  const braco = (mao: Ponto, agachado = 0, cotovelo: Ponto = cotoveloPara(mao), ombro: Ponto = OMBRO_D) =>
    comContorno(celulasDoBraco([[ombro[0], ombro[1] + agachado], cotovelo, mao], tons, paleta))

  return {
    paleta,
    destaque: tons.body === paleta.azul ? paleta.azul : paleta.dourado,
    ponto,
    caixa,
    reta,
    halo,
    estalo,
    faiscas,
    bloco,
    arco,
    braco,
    ferramenta: (nome: Ferramenta, mao: Ponto, graus: number, punho?: Ponto) =>
      comContorno(celulasDaFerramenta(nome, mao, graus, paleta, punho)),
    desenho: (nome: Ferramenta, canto: Ponto) => comContorno(celulasDoDesenho(nome, canto, paleta)),
    corpo: (opcoes: OpcoesCorpo) => {
      const sobra = BRILHO_DO_CORPO
      manchar(mancha, ox - sobra, oy - sobra, ox + LARGURA_DENDE_32 + sobra, oy + ALTURA_DENDE_32 + sobra)
      // Quem espelha olha para o outro lado: o desenho vira com `flip`, mas o olhar é sempre o da tela.
      const virado = espelhado ? ({ flip: true, lookX: opcoes.lookX === 1 ? -1 : opcoes.lookX ? 1 : 0 } as const) : {}
      desenharDende(f, ox, oy, { ...tons, ...opcoes, ...virado })
    },
    mover: (x, y) =>
      criarPincel(
        f,
        paleta,
        tons,
        [ox + (espelhado ? -Math.round(x) : Math.round(x)), oy + Math.round(y)],
        mancha,
        espelhado,
      ),
    espelhar: () => criarPincel(f, paleta, tons, [ox, oy], mancha, !espelhado),
  }
}
