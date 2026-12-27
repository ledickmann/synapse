// Monta o mundo atrás da página: prepara as camadas uma vez e, ao rolar, só as reposiciona.
import { lerPaletaPixel, type PaletaPixel } from '../pixel/paleta'
import { coresDoNeuronio, esquerdaNaTela, topoNaTela, type CamadaNeuronio } from './camadas'
import { CEU_FOLGA, coresDoCeu, desvioDoCeu } from './ceu'
import { colorir } from './cores'
import { BORDA_LEITURA, mascaraDeLeitura, medirTexto, type CaixaDeTexto } from './leitura'
import type { Entrega, Pedido } from './oficina'

const LARGURA_DE_TABLET = 768

type Versao = 'claro' | 'escuro'
type Imagem = Readonly<Record<Versao, HTMLCanvasElement>>
type Neuronio = { readonly camada: Omit<CamadaNeuronio, 'celulas'>; readonly imagem: Imagem }
type CeuPronto = { readonly w: number; readonly h: number; readonly imagem: Imagem }
type Solto = { readonly elemento: HTMLElement; readonly caixa: CaixaDeTexto }
type Recorte = { readonly w: number; readonly h: number; readonly tela: HTMLCanvasElement }

// Ficam entre um play e outro: ligar de novo não prepara tudo outra vez.
let ceuPronto: CeuPronto | null = null
let neuroniosProntos: readonly Neuronio[] = []

function criarTela(w: number, h: number): HTMLCanvasElement {
  const tela = document.createElement('canvas')
  tela.width = w
  tela.height = h
  return tela
}

function revelar(celulas: Uint8Array, w: number, h: number, cores: Uint32Array): HTMLCanvasElement {
  const tela = criarTela(w, h)
  const pixels = new ImageData(w, h)
  colorir(celulas, cores, new Uint32Array(pixels.data.buffer))
  tela.getContext('2d')?.putImageData(pixels, 0, 0)
  return tela
}

function guardar(entrega: Entrega, paleta: PaletaPixel): void {
  if (entrega.parte === 'ceu') {
    const { w, h, celulas } = entrega.ceu
    const pintar = (escuro: boolean) => revelar(celulas, w, h, coresDoCeu(paleta, escuro))
    ceuPronto = { w, h: h - CEU_FOLGA, imagem: { claro: pintar(false), escuro: pintar(true) } }
    return
  }
  const [claras, escuras] = [coresDoNeuronio(paleta, false), coresDoNeuronio(paleta, true)]
  neuroniosProntos = entrega.camadas.map(({ celulas, ...camada }) => ({
    camada,
    imagem: {
      claro: revelar(celulas, camada.w, camada.h, claras),
      escuro: revelar(celulas, camada.w, camada.h, escuras),
    },
  }))
}

/**
 * Liga o mundo numa janela fixa e devolve a limpeza. Só mede a página quando algo muda de tamanho, e parado não
 * redesenha. Sem `anda`, o fundo fica no lugar enquanto a página rola (X4); só o recorte de leitura segue o texto.
 */
export function montarMundo(janela: HTMLElement, tela: HTMLCanvasElement, anda: boolean): () => void {
  const ctx = tela.getContext('2d', { alpha: false })
  const main = document.querySelector('main')
  if (!ctx || !main) return () => {}

  const paleta = lerPaletaPixel(document.documentElement)
  const escura = criarTela(1, 1)
  const leitura = criarTela(1, 1)
  const ctxEscura = escura.getContext('2d', { alpha: false })
  const ctxLeitura = leitura.getContext('2d')
  const recortes = new WeakMap<HTMLElement, Recorte>()
  let soltos: readonly Solto[] = []
  let k = 0
  let [w, h, largura] = [0, 0, 0]
  let quadro = 0
  let medirAntes = false
  let ultimoDesenho = ''
  let oficina: Worker | null = null

  const pintar = (destino: CanvasRenderingContext2D, versao: Versao, camera: number) => {
    if (!ceuPronto) return
    destino.drawImage(ceuPronto.imagem[versao], 0, -desvioDoCeu(camera))
    for (const { camada, imagem } of neuroniosProntos) {
      const y = topoNaTela(camada, h, camera)
      if (y > -camada.h && y < h) destino.drawImage(imagem[versao], esquerdaNaTela(camada, w, largura), y)
    }
  }

  const recorteDe = ({ elemento, caixa }: Solto): Recorte => {
    // Uma célula a mais: o texto raramente começa no começo de uma.
    const rw = Math.ceil(caixa.w / k) + 1 + BORDA_LEITURA * 2
    const rh = Math.ceil(caixa.h / k) + 1 + BORDA_LEITURA * 2
    const pronto = recortes.get(elemento)
    if (pronto?.w === rw && pronto.h === rh) return pronto
    const cheio = Uint32Array.of(0, 0xffffffff)
    const recorte = { w: rw, h: rh, tela: revelar(mascaraDeLeitura(rw, rh), rw, rh, cheio) }
    recortes.set(elemento, recorte)
    return recorte
  }

  const medirSoltos = () => {
    soltos = Array.from(document.querySelectorAll<HTMLElement>('[data-solto]')).flatMap((elemento) => {
      const caixa = medirTexto(elemento)
      return caixa ? [{ elemento, caixa }] : []
    })
  }

  const desenhar = () => {
    quadro = 0
    if (k === 0 || !ctxEscura || !ctxLeitura) return
    if (medirAntes) {
      medirAntes = false
      medirSoltos()
    }
    const rolagem = Math.max(0, window.scrollY)
    const camera = anda ? rolagem / k : 0
    const aVista = soltos.flatMap((solto) => {
      const x = Math.floor(solto.caixa.x / k) - BORDA_LEITURA
      const y = Math.floor((solto.caixa.y - rolagem) / k) - BORDA_LEITURA
      if (y >= h || y + solto.caixa.h / k + BORDA_LEITURA * 2 < 0) return []
      return [{ x, y, tela: recorteDe(solto).tela }]
    })
    const desenho = [
      w,
      h,
      desvioDoCeu(camera),
      ...neuroniosProntos.map(({ camada }) => topoNaTela(camada, h, camera)),
      ...aVista.flatMap(({ x, y, tela: { width, height } }) => [x, y, width, height]),
    ].join()
    if (desenho === ultimoDesenho) return
    ultimoDesenho = desenho

    pintar(ctx, 'claro', camera)
    if (aVista.length === 0) return
    pintar(ctxEscura, 'escuro', camera)
    ctxLeitura.globalCompositeOperation = 'source-over'
    ctxLeitura.clearRect(0, 0, w, h)
    for (const recorte of aVista) ctxLeitura.drawImage(recorte.tela, recorte.x, recorte.y)
    ctxLeitura.globalCompositeOperation = 'source-in'
    ctxLeitura.drawImage(escura, 0, 0)
    ctx.drawImage(leitura, 0, 0)
  }

  const agendar = () => {
    if (quadro === 0) quadro = requestAnimationFrame(desenhar)
  }

  const mostrar = (novaLargura: number, novoK: number, novoW: number, novoH: number) => {
    if (tela.width !== novoW || tela.height !== novoH || k !== novoK) {
      for (const alvo of [tela, escura, leitura]) {
        alvo.width = novoW
        alvo.height = novoH
      }
      tela.style.width = `${novoW * novoK}px`
      tela.style.height = `${novoH * novoK}px`
    }
    largura = novaLargura
    k = novoK
    w = novoW
    h = novoH
    medirAntes = true
    ultimoDesenho = ''
    if (quadro !== 0) cancelAnimationFrame(quadro)
    desenhar()
    if (neuroniosProntos.length > 0) tela.dataset.mundo = 'pronto'
  }

  const medirJanela = () => {
    const [larguraNova, alturaNova] = [janela.clientWidth, janela.clientHeight]
    if (larguraNova < 16 || alturaNova < 16) return
    const kNovo = larguraNova < LARGURA_DE_TABLET ? 2 : 3
    const wNovo = Math.ceil(larguraNova / kNovo)
    const hNovo = Math.ceil(alturaNova / kNovo)
    oficina?.terminate()
    const aoAvancar = () => mostrar(larguraNova, kNovo, wNovo, hNovo)
    const cabe = ceuPronto !== null && ceuPronto.w >= wNovo && ceuPronto.h >= hNovo
    if (cabe) aoAvancar()
    const pedido: Pedido = {
      ceu: cabe ? null : { w: Math.max(wNovo, ceuPronto?.w ?? 0), h: Math.max(hNovo, ceuPronto?.h ?? 0) },
      neuronios: neuroniosProntos.length === 0,
    }
    if (!pedido.ceu && !pedido.neuronios) return
    oficina = new Worker(new URL('./oficina.ts', import.meta.url), { type: 'module' })
    oficina.addEventListener('message', ({ data }: MessageEvent<Entrega>) => {
      guardar(data, paleta)
      aoAvancar()
      if (data.parte === 'neuronios' || !pedido.neuronios) oficina?.terminate()
    })
    // Sem a oficina, a página fica no marrom liso, com tudo legível (X9).
    oficina.addEventListener('error', (evento) => {
      evento.preventDefault()
      tela.dataset.mundo = 'falhou'
    })
    oficina.postMessage(pedido)
  }

  const olharJanela = new ResizeObserver(medirJanela)
  olharJanela.observe(janela)
  // Pergunta aberta, detalhes ou filtro mudam a altura de `main` e o lugar dos textos abaixo.
  const olharPagina = new ResizeObserver(() => {
    medirAntes = true
    agendar()
  })
  olharPagina.observe(main)
  window.addEventListener('scroll', agendar, { passive: true })

  return () => {
    oficina?.terminate()
    olharJanela.disconnect()
    olharPagina.disconnect()
    window.removeEventListener('scroll', agendar)
    if (quadro !== 0) cancelAnimationFrame(quadro)
  }
}
