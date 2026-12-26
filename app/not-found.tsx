import type { Metadata } from 'next'
import { BotaoWhatsApp } from '@/componentes/BotaoWhatsApp'
import { LinkAtivo } from '@/componentes/LinkAtivo'
import { TelaAviso } from '@/componentes/TelaAviso'
import { NOME_COMPLETO } from '@/lib/marca'
import { NAO_ENCONTRADA_CODIGO, NAO_ENCONTRADA_TEXTO, NAO_ENCONTRADA_TITULO, NAO_ENCONTRADA_VOLTAR } from '@/lib/texto'

/** Metadados da página 404 estática (`out/404.html`), sem indexação em buscadores. */
export const metadata: Metadata = {
  title: `${NAO_ENCONTRADA_TITULO} | ${NOME_COMPLETO}`,
  description: NAO_ENCONTRADA_TEXTO,
  robots: { index: false, follow: false },
}

/**
 * Página 404 em português do Brasil exportada como `out/404.html` para o Cloudflare Pages e `scripts/servir.ts`.
 * Mantém a identidade visual da nebulosa em CSS puro (sem JS obrigatório), retorno à página inicial e CTA de WhatsApp.
 */
export default function PaginaNaoEncontrada() {
  return (
    <TelaAviso codigo={NAO_ENCONTRADA_CODIGO} titulo={NAO_ENCONTRADA_TITULO} texto={NAO_ENCONTRADA_TEXTO}>
      <LinkAtivo href="/" className="sinapse-nao-encontrada-voltar">
        {NAO_ENCONTRADA_VOLTAR}
      </LinkAtivo>
      <BotaoWhatsApp testid="whatsapp-404" emitirSelo={false} />
    </TelaAviso>
  )
}
