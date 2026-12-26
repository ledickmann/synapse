import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { metadataBase } from '@/lib/metadados'
import { CLASSES_FONTES } from './fontes'
import './globals.css'
import './tokens.css'
import './pagina.css'
import './estilos/mascote.css'
import './estilos/rede.css'
import './estilos/quem-faz.css'
import './estilos/pixel-fx.css'
import './estilos/pixel-ui.css'

// Só o que vale para qualquer rota, até a de 404: título, descrição e canonical ficam em app/page.tsx.
export const metadata: Metadata = {
  metadataBase,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={CLASSES_FONTES}>
      <body>{children}</body>
    </html>
  )
}
