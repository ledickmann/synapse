// Paleta fixa para os testes puros: os desenhos não podem depender do que `app/tokens.css` tiver no dia.
import { hexParaRgb, type PaletaPixel } from '../componentes/pixel/paleta.ts'

const HEX = {
  fundoBaixo: '#04101d',
  fundo: '#071a30',
  fundoAlto: '#0f3a5c',
  ceu: '#1f7fb0',
  azul: '#5ad2f0',
  linha: '#1d5a85',
  poeira: '#8aa0b8',
  acento: '#ff8a2a',
  brasa: '#d9471a',
  pessego: '#ffb37a',
  dourado: '#ffd166',
  rosa: '#ff6b9d',
  estrela: '#fff6e0',
  ferrugem: '#7a2e18',
  marrom: '#2e1912',
  texto: '#fff1d6',
  textoSuave: '#d9b88a',
  logoLetra: '#fbfbfb',
  logoAcento: '#bcef40',
  whatsapp: '#25d366',
  whatsappEscuro: '#128c7e',
} as const

const rgb = {
  fundoBaixo: hexParaRgb(HEX.fundoBaixo),
  fundo: hexParaRgb(HEX.fundo),
  fundoAlto: hexParaRgb(HEX.fundoAlto),
  ceu: hexParaRgb(HEX.ceu),
  azul: hexParaRgb(HEX.azul),
  linha: hexParaRgb(HEX.linha),
  poeira: hexParaRgb(HEX.poeira),
  acento: hexParaRgb(HEX.acento),
  brasa: hexParaRgb(HEX.brasa),
  pessego: hexParaRgb(HEX.pessego),
  dourado: hexParaRgb(HEX.dourado),
  rosa: hexParaRgb(HEX.rosa),
  estrela: hexParaRgb(HEX.estrela),
  ferrugem: hexParaRgb(HEX.ferrugem),
  marrom: hexParaRgb(HEX.marrom),
  texto: hexParaRgb(HEX.texto),
  textoSuave: hexParaRgb(HEX.textoSuave),
  logoLetra: hexParaRgb(HEX.logoLetra),
  logoAcento: hexParaRgb(HEX.logoAcento),
  whatsapp: hexParaRgb(HEX.whatsapp),
  whatsappEscuro: hexParaRgb(HEX.whatsappEscuro),
}

export const PALETA_TESTE: PaletaPixel = { ...rgb, rgb, hex: HEX }
