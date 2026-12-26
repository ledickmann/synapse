import { Archivo_Black, Space_Grotesk } from 'next/font/google'

// Display largo e pesado, como o do modelo; só tem o peso 400.
const archivoBlack = Archivo_Black({
  weight: '400',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--fonte-sinapse-display',
})

// Texto: grotesca com desenho técnico e números tabulares, que serve também aos trechos de script.
const spaceGrotesk = Space_Grotesk({
  weight: ['400', '500', '700'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  variable: '--fonte-sinapse-texto',
})

/** Classes do `<html>` que ligam as variáveis `--fonte-sinapse-*`; valem no layout e na tela de erro global. */
export const CLASSES_FONTES = `${archivoBlack.variable} ${spaceGrotesk.variable}`
