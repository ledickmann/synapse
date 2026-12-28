// Um canvas da sinapse: o que é parado se desenha uma vez, e por cima dele andam as gotas e o pulso do cabo.
import type { PaletaPixel } from '../pixel/paleta'
import { criarRecortador, type AnelNaTela } from './anel'
import { calcularCabo, comprimentoDoCabo, pintarCabo, posicoesDosPulsos, trechoDoCabo } from './cabo'
import { paraCss } from './cores'
import { estoque, type Imagem } from './estoque'
import type { Montagem } from './montagem'
import { criarEscurecedor, type Quadro, type Recorte, type Recortes } from './recortes'
import { limiarBayer } from './ruido'
import { CHUVA_MS, chuvaEm, coresDaSinapse, gotasEm, rampaQuente, semearGotas, type Gota } from './sinapse'
import { criarTela, revelar } from './tela'

const CHUVA_GOTAS = { poucas: 40, mais: 80 } as const

/** Mancha de luz pontilhada em Bayer, mais densa no meio. */
function pontilharLuz(ctx: CanvasRenderingContext2D, x: number, y: number, raio: number, forca: number) {
  const [cx, cy] = [Math.round(x), Math.round(y)]
  for (let b = -raio; b <= raio; b++) {
    for (let a = -raio; a <= raio; a++) {
      const perto = Math.max(0, 1 - Math.hypot(a, b) / (raio + 0.5))
      const valor = perto * perto * forca
      if (valor <= limiarBayer(cx + a, cy + b)) continue
      ctx.globalAlpha = 0.28 + valor / 2
      ctx.fillRect(cx + a, cy + b, 1, 1)
    }
  }
  ctx.globalAlpha = 1
}

function montarParado({ w, h, terminal, receptor, cabo, nevoa }: Montagem, paleta: PaletaPixel) {
  const pontos = cabo ? calcularCabo(cabo) : []
  const pintado = cabo ? pintarCabo(pontos, { w, h, ...cabo }) : null
  const imagem = (versao: keyof Imagem) => {
    const tela = criarTela(w, h)
    const ctx = tela.getContext('2d')
    if (pintado) {
      ctx?.drawImage(revelar(pintado.celulas, w, h, coresDaSinapse(paleta, versao === 'escuro')), 0, 0)
    }
    const pecas = [
      { lugar: terminal, pronta: estoque.terminais.get(terminal.escala) },
      { lugar: receptor, pronta: receptor ? estoque.receptores.get(receptor.escala) : undefined },
    ]
    for (const { lugar, pronta } of pecas) {
      if (lugar && pronta) ctx?.drawImage(pronta.imagem[versao], lugar.x - pronta.ancoraX, lugar.y - pronta.ancoraY)
    }
    // Atrás de um texto, a névoa some com as gotas (X14).
    if (ctx && versao === 'claro') {
      ctx.fillStyle = paraCss(paleta.acento)
      for (const { x, y, raio, forca } of nevoa) pontilharLuz(ctx, x, y, raio, forca)
    }
    return tela
  }
  return {
    claro: imagem('claro'),
    escuro: imagem('escuro'),
    percurso: pintado?.percurso ?? [],
    comprimento: comprimentoDoCabo(pontos),
  }
}

/** Liga um canvas à montagem dele. */
export function criarFio(tela: HTMLCanvasElement, montagem: Montagem, paleta: PaletaPixel) {
  const { w, h, k, gotas, cabo } = montagem
  let { x, y, presa } = montagem
  const ctx = tela.getContext('2d')
  const base = criarTela(w, h)
  const ctxBase = base.getContext('2d')
  const escurecer = criarEscurecedor()
  const recortarPeloAnel = criarRecortador(null)
  const parado = montarParado(montagem, paleta)
  const quente = rampaQuente(paleta).map(paraCss)
  const acento = paraCss(paleta.acento)
  const sementes = semearGotas(gotas.quantas)
  let chuva: { readonly desdeMs: number; readonly sementes: ReturnType<typeof semearGotas> } | null = null
  let recortes: readonly Recorte[] = []
  let chaveDosRecortes: string | null = null

  tela.width = w
  tela.height = h
  tela.className = 'sinapse-cabos-tela'
  tela.dataset.fio = montagem.nome
  tela.style.width = `${w * k}px`
  tela.style.height = `${h * k}px`

  const mover = (nova: Pick<Montagem, 'x' | 'y' | 'presa'>) => {
    ;({ x, y, presa } = nova)
    tela.style.position = presa ? 'sticky' : 'absolute'
    tela.style.left = presa ? '' : `${x}px`
    tela.style.marginLeft = presa ? `${x}px` : ''
    tela.style.top = `${presa ? presa.alto : y}px`
  }
  mover(montagem)

  /** Onde o canto do canvas está na página: a peça presa acompanha a rolagem até o fim do trilho dela. */
  const altoNaPagina = (rolagem: number) => (presa ? Math.min(rolagem + presa.alto, presa.trilho - h * k) : y)
  const escondida = (cx: number, cy: number) =>
    recortes.some((r) => cx >= r.x && cy >= r.y && cx < r.x + r.tela.width && cy < r.y + r.tela.height)

  const comporBase = (textos: Recortes, rolagem: number) => {
    const quadro: Quadro = { x, y: altoNaPagina(rolagem), w, h, k }
    const novos = textos.em(quadro)
    const chave = novos.map((r) => [r.x, r.y, r.tela.width, r.tela.height].join()).join(';')
    if (chave === chaveDosRecortes || !ctxBase) return false
    chaveDosRecortes = chave
    recortes = novos
    ctxBase.clearRect(0, 0, w, h)
    ctxBase.drawImage(parado.claro, 0, 0)
    escurecer(ctxBase, novos, parado.escuro)
    return true
  }

  const pingar = (caindo: readonly Gota[]) => {
    if (!ctx) return
    for (const gota of caindo) {
      const [gx, gy] = [gotas.x + gota.x, gotas.y + gota.y]
      if (escondida(gx, gy)) continue
      ctx.fillStyle = quente[gota.tom] ?? acento
      ctx.fillRect(gx, gy, gota.grande ? 2 : 1, 1)
      if (!gota.grande) continue
      ctx.fillStyle = quente[3] ?? acento
      ctx.fillRect(gx, gy + 1, 2, 1)
    }
  }

  const chover = (tMs: number) => {
    if (!chuva || tMs < chuva.desdeMs) return
    const ms = tMs - chuva.desdeMs
    if (ms >= CHUVA_MS) {
      chuva = null
      delete tela.dataset.chuva
      return
    }
    tela.dataset.chuva = ''
    pingar(chuvaEm(ms, chuva.sementes, gotas.largura, gotas.queda))
  }

  const pulsar = (tMs: number) => {
    if (!ctx || !cabo) return
    for (const frente of posicoesDosPulsos(tMs, parado.comprimento, cabo.pulsos, cabo.cauda)) {
      for (const celula of trechoDoCabo(parado.percurso, frente - cabo.cauda, frente)) {
        if (escondida(celula.x, celula.y)) continue
        const forca = 1 - (frente - celula.distancia) / cabo.cauda
        const tom = forca * 5.6 + (limiarBayer(celula.x, celula.y) - 0.5) * 0.8
        ctx.fillStyle = quente[Math.min(5, Math.max(0, Math.floor(tom)))] ?? acento
        ctx.fillRect(celula.x, celula.y, 1, 1)
      }
      const [ponta] = trechoDoCabo(parado.percurso, frente - 1, frente)
      if (!ponta || escondida(ponta.x, ponta.y)) continue
      ctx.fillStyle = acento
      pontilharLuz(ctx, ponta.x, ponta.y, cabo.halo, 0.95)
    }
  }

  return {
    /** Leva o canvas a outro lugar da página sem redesenhar a sinapse. */
    mover,
    /** Está na tela, com uma folga para não acender só depois de aparecer? */
    aVista(rolagem: number, alturaDaTela: number): boolean {
      const alto = altoNaPagina(rolagem) - rolagem
      return alto < alturaDaTela + 80 && alto + h * k > -80
    },
    /** Meio da boca do terminal, na janela. */
    boca(rolagem: number) {
      return { x: x + gotas.x * k, y: altoNaPagina(rolagem) - rolagem + gotas.y * k }
    },
    /** Uma carga chega em `desdeMs`: quanto maior a `forca`, de 0 a 1, mais gotas ela solta. */
    chover(desdeMs: number, forca: number) {
      chuva = { desdeMs, sementes: semearGotas(Math.round(CHUVA_GOTAS.poucas + forca * CHUVA_GOTAS.mais)) }
    },
    /** A página mudou: os recortes são refeitos no próximo desenho. */
    invalidar() {
      chaveDosRecortes = null
    },
    /** Refaz a parte parada se algum texto entrou ou saiu da frente. Diz se mudou. */
    acompanhar: comporBase,
    desenhar(tMs: number, rolagem: number, anel: AnelNaTela | null) {
      if (!ctx) return
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(base, 0, 0)
      pingar(gotasEm(tMs, sementes, gotas.largura, gotas.queda))
      chover(tMs)
      pulsar(tMs)
      if (anel) recortarPeloAnel(ctx, { x, y: altoNaPagina(rolagem) - rolagem, w, h, k }, anel)
    },
  }
}

export type Fio = ReturnType<typeof criarFio>
