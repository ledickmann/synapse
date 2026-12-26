'use client'

import { TelaErro } from '@/componentes/TelaErro'
import { ERRO_TITULO } from '@/lib/texto'
import { CLASSES_FONTES } from './fontes'

/** Falha fora do alcance de `error.tsx`. Substitui o layout, então traz o próprio `<html>`, as fontes e o título. */
export default function ErroGlobal() {
  return (
    <html lang="pt-BR" className={CLASSES_FONTES}>
      <body>
        <title>{ERRO_TITULO}</title>
        <TelaErro />
      </body>
    </html>
  )
}
