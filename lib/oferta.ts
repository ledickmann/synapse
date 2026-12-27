// Fatos da oferta (docs/especificacao.md §1). O tom fica nos textos da página, em lib/texto.ts.
import { MUNICIPIO } from './marca'

export type Servico = 'site' | 'sistema' | 'manutencao'

export const SERVICOS: readonly { id: Servico; nome: string }[] = [
  { id: 'site', nome: 'Criação de site' },
  { id: 'sistema', nome: 'Criação de sistema ou painel' },
  { id: 'manutencao', nome: 'Manutenção de site que já existe' },
]

/** Etapa factual exibida na bandeja "Como funciona na prática" de cada serviço. */
export type EtapaPratica = {
  readonly titulo: string
  readonly texto: string
}

/** Fluxo geral de atendimento exibido em `#servicos` (sem preços, prazos numéricos ou promessas fixas — §1/G22). */
export const PROCESSO_ATENDIMENTO: readonly [EtapaPratica, EtapaPratica, EtapaPratica, EtapaPratica] = [
  {
    titulo: 'Conversa inicial',
    texto: 'Você me conta o que o negócio precisa e tira as primeiras dúvidas, sem termos difíceis.',
  },
  {
    titulo: 'Proposta sob medida',
    texto: 'Avalio o caso e envio uma proposta individual: o que vai ser feito e em que condições.',
  },
  {
    titulo: 'Construção acompanhada',
    texto: 'Desenvolvo falando direto com você e explico cada etapa em português claro.',
  },
  {
    titulo: 'Publicação e entrega',
    texto: 'Coloco no ar, testo no celular e entrego tudo configurado para você usar e divulgar.',
  },
]

/** Fluxo prático em 3 etapas por serviço (sem numeração artificial, preços ou prazos — §1/G22). */
export const SERVICOS_PRATICA: Readonly<Record<Servico, readonly [EtapaPratica, EtapaPratica, EtapaPratica]>> = {
  site: [
    {
      titulo: 'Conversa e proposta',
      texto:
        'Você me conta o que oferece e o que quer que o cliente faça na página. Eu envio uma proposta individual para esse objetivo.',
    },
    {
      titulo: 'Construção para o celular',
      texto: 'Começo pelo celular, onde a maioria dos clientes abre, e alinho cada avanço direto com você.',
    },
    {
      titulo: 'Publicação pronta',
      texto: 'Coloco no ar já configurado e testo no celular antes de entregar.',
    },
  ],
  sistema: [
    {
      titulo: 'Mapeamento e proposta',
      texto:
        'Entendo como a equipe trabalha hoje e o que ela controla em caderno, planilha ou mensagem. A proposta sai daí.',
    },
    {
      titulo: 'Telas claras com acompanhamento',
      texto: 'Construo telas objetivas para quem usa todo dia e alinho cada etapa com você.',
    },
    {
      titulo: 'Entrega testada por quem usa',
      texto: 'Publico e confiro o funcionamento com quem vai usar no dia a dia.',
    },
  ],
  manutencao: [
    {
      titulo: 'Diagnóstico e proposta',
      texto:
        'Avalio o site no celular, a velocidade e o que pode melhorar. Você recebe uma proposta individual com o que precisa mudar.',
    },
    {
      titulo: 'Ajustes diretos',
      texto: 'Corrijo as falhas e crio as páginas que faltam. O que já funciona bem continua como está.',
    },
    {
      titulo: 'Acompanhamento direto',
      texto: 'Você aprova cada mudança direto com quem mexe no código.',
    },
  ],
}

/** Municípios vizinhos atendidos com reunião presencial a combinar além de Blumenau. */
export const CIDADES_REGIAO: readonly string[] = ['Indaial', 'Timbó']

/** Formata lista de cidades em português natural ("A, B e C") com acessos indexados checados. */
export function formatarListaCidades(cidades: readonly string[] = CIDADES_REGIAO): string {
  if (cidades.length === 0) return ''
  if (cidades.length === 1) return cidades[0] ?? ''
  const ultima = cidades[cidades.length - 1] ?? ''
  return `${cidades.slice(0, -1).join(', ')} e ${ultima}`
}

export const REGIAO = {
  presencial: `${MUNICIPIO} e região`,
  vale: 'Vale do Itajaí',
  distancia: 'todo o Brasil',
} as const

export const ATENDIMENTO = 'Direto, sem intermediário: quem conversa é quem constrói'
export const DIAS_ATENDIMENTO = 'segunda a sexta'
export const HORAS_ATENDIMENTO = 'das 9h às 12h e das 14h às 17h'
/** Horário confirmado de atendimento direto pelo WhatsApp (docs/especificacao.md §1). */
export const HORARIO_ATENDIMENTO = `${DIAS_ATENDIMENTO}, ${HORAS_ATENDIMENTO}`
export const REUNIAO_PRESENCIAL = true

/** Perfil público verificado no LinkedIn (fonte única usada em `#quem` e `sameAs` do JSON-LD). */
export const PERFIL_LINKEDIN = 'https://linkedin.com/in/lucasdickmann'

/** Anos como despachante e assessor imobiliário, antes da tecnologia. */
export const ANOS_NEGOCIOS_LOCAIS = 8

/** Marco factual da trajetória exibido em `#quem` (dados puros, sem visual — G21). */
export type MarcoTrajetoria = {
  readonly id: string
  readonly periodo: string
  readonly titulo: string
  readonly resumo: string
}

/** Trajetória verificada de Lucas Elias Dickmann, sem jargão técnico nem dados inventados. */
export const TRAJETORIA: readonly MarcoTrajetoria[] = [
  {
    id: 'belezuura',
    periodo: 'Desde nov/2025',
    titulo: `Cofundador da Belezuura (${MUNICIPIO})`,
    resumo:
      'Loja virtual de moda e beleza. Eu desenvolvo e corrijo a parte da loja que o cliente vê e usa, desde a mudança para a Shopify até hoje.',
  },
  {
    id: 'tecnologia-regiao',
    periodo: 'Dez/2023 a ago/2025',
    titulo: 'Experiência em tecnologia na região',
    resumo:
      'Lesco Revestimentos, em Itajaí: entrei como estagiário e em 26 dias fui promovido a Desenvolvedor de Sistemas Jr (jun a ago/2025). Roos Corporation, em Blumenau: estágio em front-end (out/2024 a jan/2025). Centro Esperança, em Imbituba: portal de saúde mental, feito em dupla (dez/2023 a mai/2024).',
  },
  {
    id: 'negocios-locais',
    periodo: '2015 a 2022',
    titulo: `Cerca de ${ANOS_NEGOCIOS_LOCAIS} anos com negócios locais em ${MUNICIPIO}`,
    resumo:
      'Fui despachante e assessor imobiliário autônomo. Atendia loteadoras, imobiliárias, advogados e clientes particulares. Eu explicava as regras do registro de imóveis em linguagem simples. Hoje explico tecnologia do mesmo jeito.',
  },
]

// PENDENTE (docs/especificacao.md §6): anos de experiência em tecnologia. Enquanto for null, a frase não aparece.
export const ANOS_EXPERIENCIA: number | null = null

/** Formação confirmada pela UNIVALI. Até a colação, traz a previsão e não diz "formado" (§6 da especificação). */
export const FORMACAO: string =
  'Formação Acadêmica: Superior em Tecnologia em Análise e Desenvolvimento de Sistemas pela UNIVALI (Universidade do Vale do Itajaí), com conclusão prevista para fev/2027'

/** Linhas condicionais do "Sobre mim", só com os dados confirmados. */
export function linhasCondicionais(): string[] {
  const linhas: string[] = []
  if (ANOS_EXPERIENCIA !== null) linhas.push(`Trabalho com sites há ${ANOS_EXPERIENCIA} anos.`)
  if (FORMACAO.trim() !== '') linhas.push(FORMACAO)
  return linhas
}

/** Categoria temática usada no filtro progressivo das perguntas frequentes. */
export type CategoriaPergunta = 'comecar' | 'atendimento' | 'tecnico'

/** Item factual de pergunta e resposta da seção de dúvidas frequentes (§6). */
export type Pergunta = {
  readonly pergunta: string
  readonly resposta: string
  readonly categoria: CategoriaPergunta
  readonly ponteContato?: boolean
}

/** Perguntas frequentes factuais exibidas na seção de dúvidas. */
export const PERGUNTAS: readonly Pergunta[] = [
  {
    pergunta: 'Não entendo de tecnologia. Tem problema?',
    resposta:
      'Nenhum. Você conhece o seu negócio, e eu cuido da parte técnica. A conversa é em português claro, sem termos difíceis, do começo ao fim.',
    categoria: 'comecar',
    ponteContato: true,
  },
  {
    pergunta: 'Quanto custa?',
    resposta:
      'Depende do que o seu negócio precisa: quantas páginas, se tem agenda, loja ou painel, e se é algo novo ou a melhora do que já existe. Você me conta o caso no WhatsApp e recebe uma proposta individual, com o que vai ser feito e em que condições. Pedir não gera compromisso.',
    categoria: 'comecar',
    ponteContato: true,
  },
  {
    pergunta: `Você atende fora de ${MUNICIPIO}?`,
    resposta: `Sim. Em ${formatarListaCidades([MUNICIPIO, ...CIDADES_REGIAO])}, dá para combinar uma reunião presencial. Nas outras cidades de Santa Catarina e de ${REGIAO.distancia}, atendo à distância, com o mesmo contato direto.`,
    categoria: 'atendimento',
  },
  {
    pergunta: 'Como funciona depois que eu chamo no WhatsApp?',
    resposta: `Quem responde sou eu, de ${HORARIO_ATENDIMENTO}. Você conta o que precisa, tiramos as dúvidas e, se fizer sentido avançar, eu preparo uma proposta individual, com o que vai ser feito e em que condições.`,
    categoria: 'atendimento',
    ponteContato: true,
  },
  {
    pergunta: 'E depois da entrega, com quem eu falo?',
    resposta:
      'Comigo, no mesmo WhatsApp. O que está incluído depois da entrega vem escrito na proposta. Se quiser mudar ou acrescentar algo mais tarde, eu avalio e envio uma nova proposta.',
    categoria: 'atendimento',
  },
  {
    pergunta: 'O site funciona bem no celular?',
    resposta: 'Sim. Eu começo pelo celular, porque é onde a maioria dos clientes abre, e testo nele antes de entregar.',
    categoria: 'tecnico',
  },
  {
    pergunta: 'Preciso ter domínio e hospedagem antes?',
    resposta:
      'Não. Domínio é o endereço do site, e hospedagem é onde ele fica guardado. Eu oriento o que contratar e deixo tudo configurado.',
    categoria: 'tecnico',
  },
  {
    pergunta: 'O domínio fica no meu nome?',
    resposta: 'Sim. O domínio, que é o endereço do site, é registrado no seu nome, e você fica com todos os acessos.',
    categoria: 'tecnico',
  },
  {
    pergunta: 'Posso mudar textos e fotos depois?',
    resposta: 'Sim. No começo, definimos juntos o que você quer trocar sozinho, e eu preparo o site para isso.',
    categoria: 'tecnico',
  },
]
