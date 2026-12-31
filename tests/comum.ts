// Viewports e espera dos critérios, usados pelos testes e pelos scripts.
// Não é um arquivo de teste: o Playwright só roda os *.spec.ts.
import type { Page } from '@playwright/test'

export const CELULAR = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
}
// A primeira tela vale também em 375×667 (X1).
export const CELULAR_375 = { ...CELULAR, viewport: { width: 375, height: 667 } }
// Celular largo: a largura do aparelho em que o Lucas confere cada preview.
export const CELULAR_455 = { ...CELULAR, viewport: { width: 455, height: 844 } }
export const DESKTOP = { viewport: { width: 1440, height: 900 } }

// O nome entra em até 440 ms: 40 ms + 2 × 40 ms de espera e 320 ms de decodificação (componentes/Hero.tsx). O
// getAnimations() cobre qualquer animação finita que sobrar.
const ENTRADA_MS = 800

/**
 * Espera a página assentar: hidratação (`data-pronto`), ENTRADA_MS contados dela, nenhuma palavra decodificando
 * e nenhuma animação finita rodando. As infinitas (mascote, marquee) não contam.
 */
export async function esperarEntrada(page: Page): Promise<void> {
  await page.locator('[data-pronto="true"]').waitFor({ state: 'attached' })
  // Contado de quando `data-pronto` aparece aqui, o que nunca é antes da hidratação.
  const fim = (await page.evaluate(() => performance.now())) + ENTRADA_MS
  await page.waitForFunction(
    (limite) =>
      performance.now() >= limite &&
      document.querySelector('[data-decodificando="true"]') === null &&
      document
        .getAnimations()
        .every(
          (animacao) =>
            animacao.playState !== 'running' || animacao.effect?.getComputedTiming().iterations === Infinity,
        ),
    fim,
    { timeout: 20_000 },
  )
}

/** Aperta o play e espera as camadas da arte montarem, o mundo acabar de nascer e a página assentar de novo. */
export async function ligar(page: Page): Promise<void> {
  await page.getByTestId('ligar-animacoes').click()
  await page.locator('[data-modo="ligado"][data-camadas="todas"][data-entrada="fim"]').waitFor({ state: 'attached' })
  // Parado sobre a tecla, o ponteiro passaria por cima de cartões e botões quando o teste rolasse a página.
  await page.mouse.move(0, 0)
  await esperarEntrada(page)
}

/**
 * Anota por onde `data-entrada` passa a partir de agora. O anel dura cerca de um segundo: quem só olha de vez em quando
 * pode chegar depois de ele acabar.
 */
export async function anotarEntrada(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const entradas: string[] = []
    Object.assign(window, { __entradas: entradas })
    const pagina = document.querySelector<HTMLElement>('.sinapse-invol')
    if (!pagina) return
    new MutationObserver(() => entradas.push(pagina.dataset.entrada ?? '')).observe(pagina, {
      attributeFilter: ['data-entrada'],
    })
  })
  return () => page.evaluate(() => (window as unknown as { __entradas: string[] }).__entradas)
}

/** Espera o mundo vermelho aparecer: um worker o prepara depois do play. */
export async function esperarMundo(page: Page): Promise<void> {
  await page.locator('canvas.sinapse-fundo[data-mundo="pronto"]').waitFor({ state: 'attached' })
}

/** Espera dois quadros: a rolagem já foi pintada, e cada Dendê já sabe se entrou na tela ou saiu dela. */
export async function esperarRolagem(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((seguir) => requestAnimationFrame(() => requestAnimationFrame(seguir))))
}

/** Espera a revelação das seções à vista: por alguns quadros, ela desloca textos e botões. */
export async function esperarRevelar(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity),
  )
}

export type TextoDoMain = { visivel: string; porNo: string; oculto: string; h1: number }

/**
 * Texto de `main` fora dos nós aria-hidden (como textContent), o mesmo texto com um espaço entre nós
 * (para separar palavras de elementos vizinhos) e o texto dentro dos nós aria-hidden, com espaços normalizados.
 */
export async function textoDoMain(page: Page): Promise<TextoDoMain> {
  return page.evaluate(() => {
    let visivel = ''
    let porNo = ''
    let oculto = ''
    const andar = (no: Node, dentroOculto: boolean) => {
      if (no.nodeType === Node.TEXT_NODE) {
        const texto = no.textContent ?? ''
        if (dentroOculto) oculto += `${texto} `
        else {
          visivel += texto
          porNo += `${texto} `
        }
        return
      }
      if (!(no instanceof Element) || ['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT'].includes(no.tagName)) return
      const oculta = dentroOculto || no.getAttribute('aria-hidden') === 'true'
      for (const filho of Array.from(no.childNodes)) andar(filho, oculta)
    }
    const main = document.querySelector('main')
    if (main) andar(main, false)
    const normalizar = (texto: string) => texto.replace(/\s+/g, ' ').trim()
    return {
      visivel: normalizar(visivel),
      porNo: normalizar(porNo),
      oculto: normalizar(oculto),
      h1: document.querySelectorAll('h1').length,
    }
  })
}
