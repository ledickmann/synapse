// A memória desta visita: uma só para a página inteira, que nasce de novo a cada carga.
import { passada } from '../rede/modelo'
import { codificarCamposDaRede } from './codificar'
import { focoDaEscrita, type Foco } from './foco'
import { criarMemoria } from './memoria'

export const memoriaDaVisita = criarMemoria()

let ultima: Foco | null = null
memoriaDaVisita.assinar((escritas) => {
  ultima = focoDaEscrita(escritas) ?? ultima
})

/** O último byte que a pessoa mudou, para a placa que chega depois da escrita. */
export const ultimaEscrita = () => ultima

/** Com a arte desligada, a rede volta ao desenho de quem acabou de chegar, e ninguém escreveu nada. */
export function esquecerRede(): void {
  memoriaDaVisita.escrever(codificarCamposDaRede(passada('site', 0, 0)))
  ultima = null
}
