'use client'

import { TelaErro } from '@/componentes/TelaErro'
import { ERRO_TITULO } from '@/lib/texto'

/**
 * Falha fora do alcance de `error.tsx`. Substitui o layout, então traz o próprio `<html>` e o título. As classes das
 * fontes vêm do `<html>` que está saindo: importá-las aqui poria o CSS delas num segundo arquivo, que atrasa o LCP.
 */
export default function ErroGlobal() {
  return (
    <html lang="pt-BR" className={typeof document === 'undefined' ? undefined : document.documentElement.className}>
      <body>
        <title>{ERRO_TITULO}</title>
        <TelaErro />
      </body>
    </html>
  )
}
