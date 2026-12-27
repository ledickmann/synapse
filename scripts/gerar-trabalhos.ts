// Gera as imagens dos projetos demonstrativos de Trabalhos a partir do site publicado. A da Belezuura não sai daqui.
// Só gera o par que ainda não existe. Para refazer, troque os dois nomes em lib/trabalhos.ts: com o nome antigo, quem já
// visitou o site veria a imagem guardada no navegador. Uso: pnpm gerar:trabalhos [pasta]   (padrão: public/)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium, type Browser, type BrowserContextOptions, type Page } from '@playwright/test'
import type { NomeCorPixel } from '../componentes/pixel/paleta.ts'
import { TRABALHOS, type CategoriaTrabalho } from '../lib/trabalhos.ts'
import { CELULAR } from '../tests/comum.ts'
import { carregarPaleta } from './imagem.ts'

/** Onde a foto corta a página: o título fica a `altura` px do topo da tela. */
type Corte = { readonly titulo: string; readonly altura: number }

type Previa = {
  readonly id: string
  /** Título que só existe com o conteúdo pronto: a barbearia mostra "Carregando" com a rede já parada. */
  readonly espera: string
  readonly computador: Corte
  readonly celular: Corte
}

const PREVIAS: readonly Previa[] = [
  {
    id: 'maos-de-tesoura',
    espera: 'Corte + Barba',
    computador: { titulo: 'Nossos Serviços', altura: 190 },
    celular: { titulo: 'Nossos Serviços', altura: 727 },
  },
  {
    id: 'smash-burguer',
    espera: 'Batata Frita',
    computador: { titulo: 'Hambúrgueres', altura: 132 },
    celular: { titulo: 'Smash na chapa', altura: 96 },
  },
]

// O mesmo par de cada categoria no cartão: --trabalho-cor e --trabalho-sombra, em app/pagina.css.
const CORES: Readonly<Record<CategoriaTrabalho, { readonly borda: NomeCorPixel; readonly sombra: NomeCorPixel }>> = {
  site: { borda: 'azul', sombra: 'ceu' },
  sistema: { borda: 'dourado', sombra: 'brasa' },
  loja: { borda: 'pessego', sombra: 'ferrugem' },
}

// Em dobro, como o CELULAR: a redução esconde melhor as franjas coloridas que o Chromium deixa nas letras.
const COMPUTADOR: BrowserContextOptions = { viewport: { width: 1440, height: 1080 }, deviceScaleFactor: 2 }
const COMPOSICAO = { width: 1200, height: 900 }
const LARGURA_PEQUENA = 640
const QUALIDADE = 82

async function fotografarParada(pagina: Page): Promise<Buffer> {
  let anterior = await pagina.screenshot({ animations: 'disabled' })
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    await pagina.waitForTimeout(200)
    const atual = await pagina.screenshot({ animations: 'disabled' })
    if (atual.equals(anterior)) return atual
    anterior = atual
  }
  throw new Error(`${pagina.url()} não parou de mudar.`)
}

async function fotografar(
  navegador: Browser,
  tela: BrowserContextOptions,
  { url, espera, titulo, altura }: Corte & { readonly url: string; readonly espera: string },
): Promise<Buffer> {
  const contexto = await navegador.newContext({ ...tela, locale: 'pt-BR', reducedMotion: 'reduce' })
  try {
    const pagina = await contexto.newPage()
    await pagina.goto(url, { waitUntil: 'networkidle' })
    await pagina.getByRole('heading', { name: espera }).first().waitFor()
    await pagina
      .getByRole('heading', { name: titulo })
      .first()
      .evaluate((el, distancia) => {
        window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - distancia, behavior: 'instant' })
      }, altura)
    // Só as imagens à vista: as tardias longe da tela não carregam, e esperar por elas travaria.
    await pagina.waitForFunction(() =>
      Array.from(document.images).every((imagem) => {
        const { top, bottom } = imagem.getBoundingClientRect()
        return bottom <= 0 || top >= innerHeight || (imagem.complete && imagem.naturalWidth > 0)
      }),
    )
    return await fotografarParada(pagina)
  } finally {
    await contexto.close()
  }
}

function montarHtml(computador: Buffer, celular: Buffer, categoria: CategoriaTrabalho): string {
  const { hex } = carregarPaleta()
  const borda = hex[CORES[categoria].borda]
  const sombra = hex[CORES[categoria].sombra]
  const uri = (foto: Buffer) => `data:image/png;base64,${foto.toString('base64')}`
  return `<!DOCTYPE html>
<style>
* { box-sizing: border-box; margin: 0; }
body {
  position: relative;
  background: repeating-conic-gradient(
    color-mix(in srgb, ${hex.fundoAlto}, ${hex.fundo}) 0 25%, ${hex.fundo} 0 50%
  ) 0 0 / 60px 60px;
}
img { display: block; }
.computador, .celular { position: absolute; background: ${hex.fundoBaixo}; border: 6px solid ${borda}; }
.computador { left: 48px; top: 64px; box-shadow: 18px 18px 0 ${sombra}; }
.computador img { width: 928px; height: 696px; }
.celular { left: 816px; top: 159px; padding: 10px; box-shadow: 20px 20px 0 ${sombra}; }
.celular img { width: 310px; height: 671px; }
.barra { display: flex; align-items: center; gap: 12px; height: 42px; padding-left: 16px; }
.barra i { width: 14px; height: 14px; }
</style>
<div class="computador">
  <div class="barra">
    <i style="background: ${hex.acento}"></i>
    <i style="background: ${hex.dourado}"></i>
    <i style="background: ${hex.azul}"></i>
  </div>
  <img src="${uri(computador)}">
</div>
<div class="celular"><img src="${uri(celular)}"></div>`
}

async function gravar(navegador: Browser, html: string, largura: number, arquivo: string): Promise<void> {
  const contexto = await navegador.newContext({
    viewport: COMPOSICAO,
    deviceScaleFactor: largura / COMPOSICAO.width,
  })
  try {
    const pagina = await contexto.newPage()
    await pagina.setContent(html)
    const imagem = await pagina.screenshot({ type: 'webp', quality: QUALIDADE })
    mkdirSync(path.dirname(arquivo), { recursive: true })
    writeFileSync(arquivo, imagem)
    console.log(`  ${path.basename(arquivo)}: ${largura} px, ${(imagem.length / 1000).toFixed(1)} kB`)
  } finally {
    await contexto.close()
  }
}

const destino = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '..', 'public'))
const navegador = await chromium.launch()
try {
  for (const { id, espera, computador, celular } of PREVIAS) {
    const trabalho = TRABALHOS.find((item) => item.id === id)
    if (!trabalho?.link || !trabalho.imagem || !trabalho.imagemPequena) {
      throw new Error(`${id} precisa de link, imagem e imagemPequena em lib/trabalhos.ts.`)
    }
    const { link: url, categoria } = trabalho
    const grande = path.join(destino, trabalho.imagem)
    const pequena = path.join(destino, trabalho.imagemPequena)
    if (existsSync(grande) !== existsSync(pequena)) {
      throw new Error(`${trabalho.nome}: só uma das duas imagens existe. Troque os dois nomes em lib/trabalhos.ts.`)
    }
    if (existsSync(grande)) {
      console.log(`${trabalho.nome}: já existe. Para refazer, troque os dois nomes em lib/trabalhos.ts.`)
      continue
    }
    console.log(`${trabalho.nome}:`)
    const [noComputador, noCelular] = await Promise.all([
      fotografar(navegador, COMPUTADOR, { url, espera, ...computador }),
      fotografar(navegador, CELULAR, { url, espera, ...celular }),
    ])
    const html = montarHtml(noComputador, noCelular, categoria)
    await gravar(navegador, html, COMPOSICAO.width, grande)
    await gravar(navegador, html, LARGURA_PEQUENA, pequena)
  }
} finally {
  await navegador.close()
}
