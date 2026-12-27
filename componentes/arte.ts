// A arte da primeira tela num script só: separadas, o Turbopack repetiria em cada camada o que elas dividem, como o
// desenho do Dendê e a lei.
export { TopoDende } from './mascote/TopoDende'
export { PasseioDende } from './mascote/PasseioDende'
export { Voos } from './mascote/Voos'
export { Mundo } from './Mundo'
export { CamadaFx } from './pixel/CamadaFx'

/** A arte das outras seções. Pedida daqui, ela não baixa de novo o que este script já trouxe. */
export const baixarSecoes = () => import('./arte-das-secoes')
