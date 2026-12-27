# Plano de refino do site

Data: 2026-12-26. Base: `develop` em `a1bab00`. Termina no `develop`; a ida para o `main` é decisão do Lucas.

**Aprovar este plano só o grava no repositório.** Nenhuma frente é executada junto: cada uma começa numa sessão própria, quando o Lucas abrir.

## Contexto

O site é o portfólio do Lucas e a vitrine do negócio dele. Quem chega costuma ser dono de negócio local, no celular. A página precisa passar profissionalismo, prender a atenção e levar a pessoa a entender o serviço e chamar no WhatsApp. Hoje seis coisas atrapalham: blocos colados, um botão de pausa feio e no lugar errado, o telefone exposto, uma imagem fraca da Belezuura, um mascote que parece parado e textos simplistas.

**Decisões já tomadas pelo Lucas (26/12/2026):**

| Assunto                                                  | Decisão                                         |
| -------------------------------------------------------- | ----------------------------------------------- |
| Tom dos textos                                           | Consultivo e direto                             |
| Site cai inteiro quando um script tardio falha           | Corrigir em PR próprio, logo depois da frente 1 |
| Telefone nos dados que o Google lê                       | Sai também dali (campo `telephone`)             |
| Botão "Copiar número"                                    | Sai                                             |
| Botão "WhatsApp" do cabeçalho vazando entre 768 e 791 px | Entra na frente 1                               |

**Palavras usadas aqui.** _Moldura_: o painel inteiro da rede (`.sinapse-rede-moldura`). _Barra_: a faixa de chaves e botões no alto da moldura. _Palco_: a área do canvas (`.sinapse-rede-palco`). _Doca_: o lugar de descanso do Dendê, à esquerda do sensor. _Sensor_: a grade 12×12. _Conector_: os 3 pinos na lateral esquerda do sensor. _Onda_: a animação que desce do sensor até as saídas. _Ligada/em espera_: estado do painel, que fica ligado 8,5 s depois de cada onda.

---

# Parte 1 — O que você mais pode querer mudar

## 1.1 Aparência

### Espaços (frente 1)

O que falta é respiro entre título e texto. A cedilha do "Ç" desce abaixo da caixa do título: medi 5 px em 390 e 455, 9 px em 768 e **15 px em 1440**. Por isso só devolver os 18 px que já estão no CSS deixaria 3 px livres no computador. Mínimos propostos, medidos de caixa a caixa:

| Entre                                           | Hoje                    | Celular (até 767) | Tablet (768 a 1023) | Computador (1024 ou mais) |
| ----------------------------------------------- | ----------------------- | ----------------- | ------------------- | ------------------------- |
| "SERVIÇOS" e o apoio                            | 0                       | 24                | 28                  | 36                        |
| "TRABALHOS" e o apoio                           | 0 a 4                   | 24                | 28                  | 36                        |
| "CONTATO" e o texto                             | 0                       | 24                | 24                  | 24                        |
| Painel das etapas e "DIRETO, SEM INTERMEDIÁRIO" | 0                       | 64                | 64                  | 90                        |
| Título do topo e o apoio                        | 0 (10 a partir de 1024) | 10                | 14                  | 10                        |
| Legenda e barra da rede                         | 0                       | 6                 | 6                   | 6                         |
| Rede e a frase de estado embaixo dela           | 0                       | 8                 | 8                   | 8                         |
| Chave "Bastidores técnicos" e a descrição       | 0                       | 12                | 12                  | 12                        |
| 404: "Erro 404" e o título                      | 0                       | 12                | 12                  | 12                        |
| 404: texto e botões                             | 0                       | 32                | 32                  | 32                        |

Além da caixa: pelo menos 16 px livres abaixo da tinta da cedilha, em todas as larguras. O resto da página não muda.

### Botão de pausar (frente 2)

**Ideia: a tecla é o ponto final do nome.** Uma tecla quadrada de pixel art, 22×22 desenhada em 2× (44×44 px), 24 px à direita de "DICKMANN", com a base alinhada à base da palavra, em todas as larguras. Sobram de 71 px (em 320) a 757 px (em 1440) ali; a tecla com o vão ocupa 68. Sai da faixa, que passa a correr de ponta a ponta. Só o ícone aparece; o nome "Pausar animações" fica para leitor de tela.

| Estado                         | Desenho                                                                                                                                                                                      |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rodando                        | Tecla alta, com topo claro, lateral e sombra. Ícone de pausa em creme, luz azul acesa e um ponto de luz que dá a volta na borda, devagar                                                     |
| Hover e foco                   | Sobe 1 pixel de arte (2 px), o topo clareia; no foco, contorno dourado de 3 px                                                                                                               |
| Toque                          | Afunda até a placa, no ato                                                                                                                                                                   |
| Pausado                        | Fica afundada, ícone de tocar em dourado, luz apagada. Troca seca, sem animação: tudo congela junto, inclusive ela                                                                           |
| Volta ao movimento             | Única animação: cerca de 400 ms. A tecla salta, o ícone de tocar vira pausa em 5 quadros e uma faísca corre na direção da faixa                                                              |
| Aparelho com "menos movimento" | Tecla rente à placa, sem relevo, com um cadeado pequeno. Diz por que está assim: ao tocar ou focar, um balão mostra "Seu aparelho pede menos movimento". Não finge ser um botão que funciona |

A maquete traz três versões lado a lado: **A. Tecla ponto final** (recomendada), **B. Cubo** que gira um quarto de volta ao retomar, **C. Disjuntor** com alavanca.

### Placa sem número (frente 3)

No lugar dos dígitos, o mostrador vira uma **linha direta**: rótulo "WhatsApp", em letras grandes "Fale direto comigo" e, embaixo, o horário de atendimento. Continua sendo o link, acende em verde no hover e no foco e continua acionando a memória da placa. O botão de copiar sai, e a chave "Bastidores técnicos" fica sozinha na faixa de baixo.

A maquete traz: **A. Linha direta** (recomendada), **B. Tomada**, em que um plugue de pixel encaixa no conector ao ativar, **C. QR em pixels** no computador (a pessoa aponta o celular) com a versão A no celular. A C dá mais trabalho, porque o gerador teria de ser próprio, sem pacote novo.

### Belezuura (frente 4)

O cartão passa a usar a composição nova (computador e celular). Nada mais no cartão muda nesta frente.

## 1.2 O Dendê no comando (frente 5)

Substituída por [O site é o mundo dos Dendês](2026-12-27-mundo-dos-dendes.md).

**A ideia.** Ele mora na doca, em tamanho 2× (52×56 px; hoje são 26×28, e por isso some). Clicou em algo, ele salta até o ponto, faz um gesto com o corpo, e é o gesto que dispara o que acontece na rede. Fica ali em pose de regência até a rede dar a resposta, perto de 1,4 s, e volta para a doca com um salto de até 300 ms, sem gesto. Um clique novo interrompe a regência ou a volta.

**Prazo: 450 ms, no máximo, entre o clique e o efeito.** Hoje são cerca de 1070 ms. O clique responde na hora de outro jeito: a tecla afunda e ele se agacha para sair.

| Momento     | O que se vê                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| 0 a 66 ms   | Agacha, de olho no alvo. A tecla clicada já afundou                                                                       |
| 66 a 300 ms | Salto. Até 120 px de distância, dura 150 ms; acima de 240 px, 234 ms, com duas silhuetas de rastro; no meio, proporcional |
| até 400 ms  | Pousa, achata e golpeia. **O golpe é o efeito**                                                                           |
| depois      | Trava do impacto, poeira e o resto do gesto. O raio, o laço e a estática saem no golpe e são enfeite: não atrasam a rede  |
| 450 ms      | Se o golpe não veio até aqui, a rede age sozinha                                                                          |

### Aonde ele vai e o que faz

| A pessoa                                     | Ele vai para                                                                                    | Gesto (silhueta)                                                      | O gesto dispara                                                                                                                                                                  |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clica numa chave (Site, Sistema, Manutenção) | O alto da tecla, com os pés atrás da borda                                                      | **Pisão**: encolhido no ar, achatado e de pernas abertas na queda     | A tecla, já afundada pelo clique, dá um segundo tranco. Um raio na cor do serviço desce até o conector, o desenho aparece no sensor e a onda começa                              |
| Clica numa das 3 saídas                      | A borda de cima do módulo                                                                       | **Laço**: corpo inclinado para trás, axônio girando acima da cabeça   | O laço sobe até o sensor e puxa a onda para baixo. Quando ela chega, ele a segura e comemora                                                                                     |
| Clica em "Bagunçar" (hoje "Testar ruído")    | O alto do botão                                                                                 | **Arremesso**: corpo torcido, axônio atrás e depois esticado à frente | Um punhado de estática rosa cai no sensor, 2 pixels trocam e a onda recomeça                                                                                                     |
| Clica em "Restaurar"                         | O alto do botão, e se pendura                                                                   | **Persiana**: corpo esticado na vertical, preso pelo alto             | Uma linha azul desce o sensor e devolve o desenho, linha a linha. O botão só some depois do gesto                                                                                |
| Toca num pixel do sensor                     | A moldura do sensor, no lado mais perto do pixel; o axônio alcança o resto, sem tapar o desenho | **Martelo**: curvado, axônio no alto e depois no pixel                | O pixel já mudou no toque. A martelada solda o pixel, acende o bloco 3×3 e solta a onda                                                                                          |
| Arrasta no sensor                            | Logo acima do dedo, e o segue                                                                   | **Patins**: baixo, inclinado na direção do movimento, uma perna atrás | Os pixels mudam sob o dedo, na hora. Ele segue com atraso de até 120 ms, soltando faíscas. Ao soltar o dedo, freia e a onda começa                                               |
| Toca num neurônio                            | Em cima do neurônio, em 1×: ele entra na rede                                                   | **Plugue**: agachado, axônio cravado no neurônio                      | As ligações acendem a partir dali e a etiqueta abre. Ele fica enquanto a etiqueta estiver aberta. Tocar de novo no mesmo, ou agir em outro ponto: ele puxa o plugue e tudo apaga |
| Toca no vazio do painel                      | Não sai do lugar                                                                                | Vira os olhos e dá de ombros                                          | A etiqueta aberta fecha no clique, e ele volta para a doca                                                                                                                       |

**Acionamentos de fora.** Ele responde a todos, sem sair do painel:

- Cartão de serviço (mouse ou teclado; toque no celular continua só levando ao contato): vai à saída daquele serviço e faz o Laço.
- Faixa do topo ("Sites", "Sistemas", "Manutenção"): vai à chave do serviço e faz o Pisão.
- Ciclo automático, quando a seção aparece: ele apresenta as três chaves, de uma para a outra, sem passar pela doca. Uma vez por visita, com o intervalo de hoje entre elas. Qualquer ação da pessoa, inclusive cartão e faixa, cancela o ciclo na hora; a pausa também, e ele não recomeça.
- Se a rede estiver fora da tela quando o pedido chega (caso da faixa), o prazo só começa a contar quando ela aparece, com teto de 1,5 s. Passado o teto, a rede age sem gesto.

**Teclado.** Enter e espaço nas chaves e nos botões, e foco nos cartões, valem como o clique. O contorno de foco fica na frente dele. Quando "Restaurar" some com o foco dentro, o foco vai para "Bagunçar". Sensor e neurônios seguem sem navegação por teclado, como hoje.

### Profundidade

- **Três planos, sempre em escala inteira:** 1× dentro da rede (neurônios), 2× na frente do painel (descanso e quase tudo) e 3× só no alto de um salto acima de 240 px, por até 2 quadros, como se viesse na direção da tela. A passagem de 2× para 1× acontece na descida.
- **Peso:** agacha antes de sair, estica na subida, achata no pouso, com 2 a 4 pixels de poeira e uma trava de 50 a 60 ms no impacto. Quem treme é ele e a tecla. A rede nunca treme.
- **Sombra no chão:** a silhueta dele em pixels, deslocada para baixo e à direita como as sombras do site. Perto do painel fica junto e escura; no ar, afasta e clareia.
- **Na frente e atrás:** só a faixa da borda da tecla e da saída (os 8 px de cima), as etiquetas das camadas e a etiqueta do neurônio passam na frente dele. Fios, neurônios e sensor ficam atrás. Parte da poeira cai na frente, parte atrás.

### Casos difíceis

| Caso                                                                 | Regra                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Outro clique com ele no meio do caminho                              | O último clique manda, e ele muda de rumo no ar, de onde está, sem teletransporte. Cada clique tem o próprio prazo. Nenhum se perde: a mudança pendente é aplicada na hora, sem gesto, e só a última ação solta a onda. Exceção: serviço trocado por outro serviço, em que o primeiro é só substituído                              |
| Clique repetido no mesmo alvo com ele já lá                          | Repete gesto e efeito, sem saltar. "Bagunçar" sorteia 2 pixels novos sobre o desenho limpo, como hoje: não soma                                                                                                                                                                                                                     |
| Arrasto contínuo                                                     | O pixel nunca espera por ele. Vira arrasto ao entrar no segundo pixel. Ele sai da doca no primeiro toque, alcança o dedo em até 300 ms e daí segue com 120 ms de atraso. Dedo parado por 300 ms: ele martela no lugar, sem soltar a onda. O prazo da onda conta a partir de soltar; gesto cancelado pelo navegador vale como soltar |
| Ele não chegou (script falhou, aba em segundo plano, aparelho lento) | O relógio é da rede: aos 450 ms ela faz o efeito sozinha. Se ele chegar depois, faz o gesto sem disparar de novo                                                                                                                                                                                                                    |
| Pausa no meio de uma ação                                            | O resultado final aparece no ato, e ele vai para a doca no mesmo quadro, parado e inteiro. Ao retomar, nada é reencenado                                                                                                                                                                                                            |
| Clique com a página pausada ou em "menos movimento"                  | O resultado final sai no ato, sem onda e sem gesto. Ele continua na doca                                                                                                                                                                                                                                                            |
| Tela girou ou mudou de tamanho no meio                               | Recalcula o alvo; se ele sumiu, volta para a doca                                                                                                                                                                                                                                                                                   |
| Seção saiu da tela                                                   | O efeito acontece, e ele volta sem animação                                                                                                                                                                                                                                                                                         |

A maquete traz três jeitos de viajar, com os mesmos gestos: **A. Salto com peso** (recomendada), **B. Faísca**, em que ele se desfaz, corre pelas trilhas da placa e se refaz no ponto, **C. Axônio-hélice**, em que voa em curva. Prazo, destinos, gestos, pouso, casos difíceis e testes valem para as três. A escala 3× e o rastro só existem na A; se vencer outra, a troca vai para "Desvios" antes do código.

## 1.3 Textos: a página inteira

Regras usadas: diz o que a pessoa ganha, como funciona e o próximo passo; nada fora de `lib/` ou da tabela do §1 da especificação. **⚠ marca frase que interpreta a sua história: confirme ou corte.** "Fica" quer dizer que li e não proponho mudar. Medi o topo e as frases da rede no site; os outros textos ainda não foram medidos em tela.

### Topo

| Onde                           | Hoje                                                                                                                                                        | Proposta                                                                                                                   | Dúvida que responde              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Título (`H1`)                  | Faço o site do seu negócio em Blumenau.                                                                                                                     | Site profissional para o seu negócio em Blumenau.                                                                          | O que é isto, e é para mim?      |
| Apoio                          | Sites, sistemas e manutenção direto com quem constrói. Experiência com negócios locais: presencial a combinar em Blumenau, Indaial e Timbó, ou à distância. | O cliente abre no celular, entende o que você faz e chama no WhatsApp. Você trata direto comigo, da conversa à publicação. | O que eu ganho, e com quem falo? |
| Botão                          | Chamar no WhatsApp                                                                                                                                          | Fica                                                                                                                       | Qual é o próximo passo?          |
| Faixa                          | Front-end, Sites, Sistemas, Manutenção, Blumenau                                                                                                            | Sites, Sistemas, Manutenção, Atendimento direto, Blumenau                                                                  | O que você faz?                  |
| Falas do Dendê                 | oi / clique em LUCAS / chama no WhatsApp / sinapse ativa                                                                                                    | oi, eu sou o Dendê / toque no nome / chama no WhatsApp / bora conversar?                                                   |                                  |
| Nome lido do Dendê             | Dendê pousado no nome: toque para reagir                                                                                                                    | Dendê, o mascote do site: toque para ele reagir                                                                            |                                  |
| Nome lido do efeito das letras | ativar efeito visual de decodificação                                                                                                                       | ver o efeito das letras                                                                                                    |                                  |

Medido com os espaços da frente 1: 3 linhas de título e no máximo 4 de apoio no celular, botão na primeira tela em todos os tamanhos do X1. O título ganha do apoio em área por 17% em 390, 22% em 375, 62% em 412 e 25% em 768. Hoje ele **perde** em 375, 390, 455 e 768.

### Menu e dicas

| Onde                                                                              | Hoje                                                                                                                                                         | Proposta                                                                                                                                                                |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Itens do menu; "Pular para o conteúdo"; abrir e fechar menu                       |                                                                                                                                                              | Fica                                                                                                                                                                    |
| Serviços (gaveta)                                                                 | Rede neural interativa e frentes de trabalho                                                                                                                 | O que eu faço e como cada projeto funciona                                                                                                                              |
| Trabalhos                                                                         | Projetos publicados para abrir agora                                                                                                                         | Uma loja real e projetos para abrir e testar                                                                                                                            |
| Quem                                                                              | Quem constrói e placa de contato em Blumenau                                                                                                                 | Quem atende você e constrói o projeto                                                                                                                                   |
| Perguntas                                                                         | Dúvidas comuns antes de começar                                                                                                                              | Preço, atendimento e o que você precisa ter                                                                                                                             |
| Contato                                                                           | Conversa direta pelo WhatsApp                                                                                                                                | Monte a mensagem e chame no WhatsApp                                                                                                                                    |
| Dicas do Dendê do cabeçalho (topo, serviços, trabalhos, quem, perguntas, contato) | explore as sinapses / arraste no sensor 12×12 / espie os 3 projetos / toque nos 8 chips da RAM / filtre e abra suas dúvidas / monte sua mensagem no WhatsApp | toque no nome para brincar / desenhe e veja a rede reagir / abra os 3 projetos / conheça quem atende você / veja como funciona o preço / monte sua mensagem em 2 toques |

### Serviços

| Onde                 | Hoje                                                                                                            | Proposta                                                                                                                          | Dúvida que responde                |
| -------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Título               | Serviços                                                                                                        | Fica                                                                                                                              |                                    |
| Apoio                | Escolha o que o seu negócio precisa hoje. Cada projeto é feito direto comigo, do planejamento até ir ao ar.     | Um site novo, um sistema para a rotina ou a melhora do que você já tem. Escolha o que parece com o seu caso e veja como funciona. | Qual destes é o meu caso?          |
| Nomes dos 3 serviços | Site institucional ou landing page / Sistema ou painel sob medida / Manutenção e evolução de site que já existe | Fica: é fato do §1 e vai para o Google                                                                                            |                                    |
| Site                 | Carrega rápido, funciona no celular e diz o que você faz e como falar com você.                                 | Uma página rápida no celular, que mostra o que você faz e leva o cliente para a conversa no WhatsApp.                             | O que um site faz por mim?         |
| Sistema              | Um painel ou sistema feito para o jeito que o seu negócio trabalha.                                             | Um painel sob medida para a rotina da sua equipe, no lugar dos controles soltos.                                                  | Serve para a bagunça que eu tenho? |
| Manutenção           | Se o site já existe, eu cuido dele: correções, melhorias e novas páginas.                                       | Seu site já existe e precisa melhorar? Corrijo falhas e crio páginas novas, sem refazer o que funciona bem.                       | Preciso jogar fora o que tenho?    |

"Como funciona na prática" (título fica):

| Serviço e etapa                                            | Hoje                                                                                                      | Proposta                                                                                                                    |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Site: Conversa e proposta                                  | Entendo o seu negócio pelo WhatsApp e monto uma proposta individual para o objetivo da página.            | Você me conta o que oferece e o que quer que o cliente faça na página. Eu envio uma proposta individual para esse objetivo. |
| Site: Construção para o celular                            | Desenho e desenvolvo pensando no celular primeiro, alinhando cada avanço direto com você.                 | Começo pelo celular, onde a maioria dos clientes abre, e alinho cada avanço direto com você.                                |
| Site: Publicação pronta                                    | Coloco no ar, configurado e pronto para levar clientes direto para o seu WhatsApp.                        | Coloco no ar já configurado, com o caminho aberto do cliente até o seu WhatsApp.                                            |
| Sistema: Mapeamento e proposta                             | Entendo a rotina da equipe para reduzir controles soltos e envio uma proposta sob medida.                 | Entendo como a equipe trabalha hoje e onde estão os controles soltos. A proposta sai daí, sob medida.                       |
| Sistema: Telas claras com acompanhamento                   | Construo telas objetivas para quem usa todo dia, alinhando cada etapa direto com você.                    | Construo telas objetivas para quem usa todo dia e alinho cada etapa com você.                                               |
| Sistema: "Entrega testável" vira "Entrega validada no uso" | Publico e valido o funcionamento no dia a dia, pronto para acompanhar o crescimento do negócio.           | Publico e valido o funcionamento no dia a dia de quem vai usar.                                                             |
| Manutenção: Diagnóstico e proposta                         | Avalio o site atual no celular, a velocidade e os pontos de melhoria para enviar uma proposta individual. | Avalio o site no celular, a velocidade e o que pode melhorar. Você recebe uma proposta individual com o que precisa mudar.  |
| Manutenção: Ajustes diretos                                | Corrijo falhas e crio novas páginas sem refazer o que já funciona bem.                                    | Corrijo as falhas e crio as páginas que faltam. O que já funciona bem continua como está.                                   |
| Manutenção: Acompanhamento direto                          | Você conversa e valida cada mudança direto com quem mexe no código, sem intermediário.                    | Você valida cada mudança falando com quem mexe no código, sem intermediário.                                                |

Etapas do atendimento:

| Onde                       | Hoje                                                                                                     | Proposta                                                                                  |
| -------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Título; nomes das 4 etapas | Como funciona do primeiro contato até ir ao ar                                                           | Fica                                                                                      |
| Subtítulo                  | Cada etapa acontece direto comigo pelo WhatsApp, sem intermediário e sem compromisso no orçamento.       | Quatro etapas, todas direto comigo pelo WhatsApp. Pedir o orçamento não gera compromisso. |
| Conversa inicial           | Você me conta pelo WhatsApp o que o seu negócio precisa e tiramos as primeiras dúvidas, sem compromisso. | Você me conta o que o negócio precisa e tira as primeiras dúvidas, sem termos difíceis.   |
| Proposta sob medida        | Avalio o caso e envio uma proposta individual com o escopo e as condições do projeto.                    | Avalio o caso e envio uma proposta individual: o que vai ser feito e em que condições.    |
| Construção acompanhada     | Eu desenvolvo falando direto com você, alinhando cada etapa em português claro.                          | Desenvolvo falando direto com você e explico cada etapa em português claro.               |
| Publicação e entrega       | Coloco no ar, testo no celular e entrego tudo configurado para você usar e compartilhar.                 | Coloco no ar, testo no celular e entrego tudo configurado para você usar e divulgar.      |
| Frase gigante              | Direto, sem intermediário: quem conversa é quem constrói.                                                | Fica: é a promessa central. A ideia sai do apoio do topo e de Quem faz, onde repetia      |

A rede:

| Onde                                 | Hoje                                                                                                                                                                                                  | Proposta                                                                                                                                                            |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Legenda                              | Demonstração interativa da rede neural                                                                                                                                                                | Demonstração interativa: a rede neural reconhece cada serviço pelo desenho.                                                                                         |
| Botões                               | Testar ruído / Restaurar                                                                                                                                                                              | Bagunçar / Restaurar                                                                                                                                                |
| Frase de estado, em repouso          | Demonstração interativa: toque ou arraste nos pixels do sensor 12×12 para testar a rede.                                                                                                              | Toque num serviço ou desenhe nos quadradinhos: a rede tenta reconhecer.                                                                                             |
| Com pixels trocados, ainda reconhece | 3 pixels alterados em Site: rede aponta Site (97%).                                                                                                                                                   | 3 pixels alterados em Site: a rede ainda vê Site (97%).                                                                                                             |
| Com pixels trocados, muda de ideia   | 3 pixels alterados em Site: rede aponta Sistema (58%).                                                                                                                                                | 3 pixels alterados em Site: agora a rede vê Sistema (58%).                                                                                                          |
| Restaurado                           | Sensor restaurado em Site: rede aponta Site (95%).                                                                                                                                                    | Desenho restaurado: a rede reconhece Site (95%).                                                                                                                    |
| Desenhadas no canvas                 | rede 16-28-28-3 / sensor, camadas, saída / sensor 12×12 / toque nos pixels / pooling 4×4 / entrada 16 / oculta 28 (duas vezes) / saída 3 / máx 0,97 / confiança 0,97 / ruído 2 px / ligada, em espera | rede neural / desenho, leitura, resposta / desenho / toque e desenhe / resumo / entrada / camada 1, camada 2 / resposta / máx 97% / certeza 97% / 2 trocados / Fica |
| Etiqueta do neurônio                 | oculta 1 #12 / ativação 0,42 / pesos +5 -3                                                                                                                                                            | camada 1, neurônio 12 / sinal 42% / ligações +5 -3                                                                                                                  |

O detalhe técnico (16-28-28-3, 12×12) continua para quem liga "Bastidores técnicos".

### Trabalhos

| Onde                                                                      | Hoje                                                                                                                                          | Proposta                                                                                                                                          | Dúvida que responde                   |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Apoio                                                                     | Sites e sistemas que já estão no ar. Toque para abrir numa aba nova.                                                                          | Uma loja real de Blumenau e dois projetos demonstrativos, todos no ar. Abra e teste como se fosse um cliente.                                     | Você já fez isso de verdade?          |
| Belezuura, tipo                                                           | Loja virtual de moda feminina e beleza, com coleções e catálogo                                                                               | Fica                                                                                                                                              |                                       |
| Belezuura, destaque                                                       | Cofundador da loja em Blumenau: migração de Wix para Shopify sob medida em 9 meses, sem tirar a loja do ar.                                   | Sou cofundador desta loja. Em 9 meses, conduzi a mudança da Wix para uma Shopify sob medida, sem tirar a loja do ar.                              | Dá para confiar o meu negócio a você? |
| Belezuura, detalhes                                                       | Cofundador da loja virtual de moda feminina e beleza em Blumenau. Migração de Wix para Shopify sob medida em 9 meses, sem tirar a loja do ar. | O que você encontra lá: busca, coleções e catálogo por categoria, no computador e no celular. ⚠ Confirme a lista (tirei da imagem nova).          | O que essa loja tem?                  |
| Mãos de Tesoura, detalhes                                                 | Site pensado para o celular, com apresentação dos serviços, horários e contato direto.                                                        | Mostra os serviços, os horários e o contato direto, pensado para o celular. Serve de exemplo para quem atende com hora marcada.                   | Serve para o meu ramo?                |
| Smash Burger, detalhes                                                    | Cardápio personalizável, carrinho, histórico de pedidos e painel de gestão pensados para celular.                                             | Cardápio personalizável, carrinho, histórico de pedidos e painel de gestão, pensados para o celular. Serve de exemplo para quem vende por pedido. | Serve para o meu ramo?                |
| Tipos dos outros dois, selos, filtros, "Abrir…", "Ver código", "Detalhes" |                                                                                                                                               | Fica                                                                                                                                              |                                       |
| Chamada no fim                                                            | Quer um site ou sistema parecido para o seu negócio?                                                                                          | Viu algo que serviria para o seu negócio? Me conta, e eu avalio o caso.                                                                           | E agora?                              |

### Quem faz

| Onde                                                                               | Hoje                                                                                                                                                                                                                                                                                                         | Proposta                                                                                                                                                                                                                                                                                                   | Dúvida que responde                      |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Abertura                                                                           | Lucas Elias Dickmann, desenvolvedor front-end em Blumenau, SC.                                                                                                                                                                                                                                               | Sou Lucas Elias Dickmann, desenvolvedor front-end em Blumenau, SC. Eu atendo, desenho e construo o seu projeto.                                                                                                                                                                                            | Quem é você?                             |
| Frase em destaque                                                                  | Direto, sem intermediário: quem conversa é quem constrói.                                                                                                                                                                                                                                                    | Antes da tecnologia, foram cerca de 8 anos atendendo negócios locais em Blumenau. ⚠ Sei o que é depender do cliente que chama.                                                                                                                                                                             | Você entende o meu lado?                 |
| Subtítulo                                                                          | Trajetória na prática                                                                                                                                                                                                                                                                                        | De onde vem a experiência                                                                                                                                                                                                                                                                                  |                                          |
| Marco Belezuura                                                                    | Loja virtual de moda e beleza. Conduzi a migração de Wix para Shopify sob medida em 9 meses, sem tirar a loja do ar.                                                                                                                                                                                         | Loja virtual de moda e beleza. ⚠ Aqui eu vivo os dois lados: sou cofundador e sou quem constrói.                                                                                                                                                                                                           | Você já teve o seu negócio?              |
| Marco Tecnologia na região                                                         | Lesco Revestimentos em Itajaí (entrei como estagiário e fui promovido a Desenvolvedor de Sistemas Jr em 26 dias, jun a ago/2025), estágio em front-end na Roos Corporation em Blumenau (out/2024 a jan/2025) e portal de saúde mental do Centro Esperança em Imbituba (feito em dupla, dez/2023 a mai/2024). | Lesco Revestimentos, em Itajaí: entrei como estagiário e em 26 dias fui promovido a Desenvolvedor de Sistemas Jr (jun a ago/2025). Roos Corporation, em Blumenau: estágio em front-end (out/2024 a jan/2025). Centro Esperança, em Imbituba: portal de saúde mental, feito em dupla (dez/2023 a mai/2024). | Tem experiência fora do próprio negócio? |
| Marco Negócios locais                                                              | Atuação como despachante e assessor imobiliário autônomo, atendendo loteadoras e imobiliárias de terrenos.                                                                                                                                                                                                   | Fui despachante e assessor imobiliário autônomo, atendendo loteadoras e imobiliárias de terrenos. ⚠ Foi onde aprendi a explicar assunto complicado para quem precisa decidir.                                                                                                                              | Você fala a minha língua?                |
| Títulos e datas dos marcos; formação; rotas; LinkedIn; coordenadas; falas da placa |                                                                                                                                                                                                                                                                                                              | Fica                                                                                                                                                                                                                                                                                                       |                                          |
| Mostrador                                                                          | (o número)                                                                                                                                                                                                                                                                                                   | Fale direto comigo, com o horário embaixo: Segunda a sexta, das 9h às 12h e das 14h às 17h                                                                                                                                                                                                                 | Quando respondem?                        |
| Descrição da chave                                                                 | Mostra detalhes técnicos de como cada seção foi construída (para quem avalia o código).                                                                                                                                                                                                                      | Para quem avalia o código: mostra como cada seção foi construída.                                                                                                                                                                                                                                          |                                          |

### Perguntas

| Pergunta                                       | Hoje                                                                                                                                                                                                                                                                                           | Proposta                                                                                                                                                                                                                                               |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Título                                         | Perguntas que sempre aparecem                                                                                                                                                                                                                                                                  | Dúvidas antes de chamar                                                                                                                                                                                                                                |
| Não entendo de tecnologia. Tem problema?       | Não. Você me conta do seu negócio e eu cuido da parte técnica. A gente conversa em português claro, sem termos difíceis.                                                                                                                                                                       | Nenhum. Você conhece o seu negócio, e eu cuido da parte técnica. A conversa é em português claro, sem termos difíceis, do começo ao fim.                                                                                                               |
| Quanto custa?                                  | Cada projeto é avaliado na conversa pelo WhatsApp, de acordo com o que o seu negócio precisa — como o tipo de entrega, os recursos e se é um site novo ou melhoria de um que já existe. Sem compromisso: eu entendo o caso e envio uma proposta individual detalhando o escopo e as condições. | Depende do que o seu negócio precisa: o tipo de entrega, os recursos e se é algo novo ou a melhora do que já existe. Você me conta o caso no WhatsApp e recebe uma proposta individual detalhando o escopo e as condições. Pedir não gera compromisso. |
| Você atende fora de Blumenau?                  | Sim. Em Blumenau, Indaial e Timbó, reunião presencial a combinar. Para outras cidades de Santa Catarina e de todo o Brasil, atendo à distância.                                                                                                                                                | Sim. Em Blumenau, Indaial e Timbó, dá para combinar uma reunião presencial. Nas outras cidades de Santa Catarina e de todo o Brasil, atendo à distância, com o mesmo contato direto.                                                                   |
| Como funciona depois que eu chamo no WhatsApp? | A conversa abre direto comigo, sem intermediário. Atendo de (horário): você conta o que o seu negócio precisa e, se fizer sentido avançar, eu preparo uma proposta individual com o escopo e as condições.                                                                                     | Quem responde sou eu, de (horário). Você conta o que precisa, tiramos as dúvidas e, se fizer sentido avançar, eu preparo uma proposta individual com o escopo e as condições.                                                                          |
| O site funciona bem no celular?                | Sim. Eu faço pensando no celular primeiro, porque é onde a maioria dos clientes abre.                                                                                                                                                                                                          | Sim. Eu começo pelo celular, porque é onde a maioria dos clientes abre, e testo nele antes de entregar.                                                                                                                                                |
| Preciso ter domínio e hospedagem antes?        | Não precisa ter antes. Eu oriento o que contratar e deixo tudo configurado.                                                                                                                                                                                                                    | Não. Domínio é o endereço do site, e hospedagem é onde ele fica guardado. Eu oriento o que contratar e deixo tudo configurado.                                                                                                                         |
| Posso mudar textos e fotos depois?             | Sim. No começo definimos o que você vai precisar alterar sozinho e eu preparo o site para isso.                                                                                                                                                                                                | Sim. No começo, definimos juntos o que você quer trocar sozinho, e eu preparo o site para isso.                                                                                                                                                        |
| Filtros e "Montar mensagem no WhatsApp"        |                                                                                                                                                                                                                                                                                                | Fica                                                                                                                                                                                                                                                   |

### Contato, rodapé, 404 e Google

| Onde                                                            | Hoje                                                                                                                                                            | Proposta                                                                                                                               |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Texto                                                           | Me conta o que o seu negócio precisa, sem compromisso. Eu respondo direto pelo WhatsApp.                                                                        | Me conta o que o seu negócio precisa. Eu mesmo respondo pelo WhatsApp e digo o próximo passo, sem compromisso.                         |
| Rótulos do montador                                             | Sobre o que vamos conversar (opcional): / Formato da conversa: / Mensagem pronta para o WhatsApp:                                                               | Escolha o assunto (opcional): / Como prefere conversar: / Sua mensagem sai pronta:                                                     |
| Opções; mensagem que vai para o WhatsApp                        |                                                                                                                                                                 | Fica: a mensagem é a voz do cliente, está no §1 e é a base do G4                                                                       |
| Embaixo do botão                                                | Atendimento direto com Lucas pelo WhatsApp, de (horário).                                                                                                       | Respondo de (horário).                                                                                                                 |
| Falas do Dendê, rodapé, assinatura, abertura, trechos de script |                                                                                                                                                                 | Fica                                                                                                                                   |
| 404                                                             | O endereço que você tentou abrir não existe ou foi movido. Volte para a página inicial ou fale direto comigo pelo WhatsApp.                                     | Este endereço não existe ou mudou de lugar. Volte para o início e veja os serviços, ou me chame no WhatsApp.                           |
| Título no Google                                                | Criação de Sites em Blumenau \| Lucas Elias Dickmann                                                                                                            | Fica                                                                                                                                   |
| Descrição no Google                                             | Criação de sites, landing pages e sistemas sob medida em Blumenau, SC. Atendimento direto pelo WhatsApp em Blumenau, Indaial e Timbó, ou à distância no Brasil. | Criação de sites, sistemas e manutenção para negócios em Blumenau, SC. Direto com quem constrói, presencial a combinar ou à distância. |

---

# Parte 2 — Execução

## 2.1 Ordem e motivo

| #   | Frente                        | Branch                      | Por que nesta posição                                                                      |
| --- | ----------------------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| 1   | 1. Espaços e cabeçalho        | `fix/espacos-e-cabecalho`   | Desce o botão do topo em 10 px no celular; os limites do topo só valem medidos depois dela |
| 2   | Rede de segurança dos scripts | `fix/scripts-que-falham`    | A frente 5 acrescenta código tardio; a queda precisa estar resolvida antes                 |
| 3   | 4. Imagem da Belezuura        | `feat/imagem-belezuura`     | Pequena e independente                                                                     |
| 4   | 3. Placa sem número           | `feat/placa-sem-numero`     | Tira textos e testes que a frente 6 não precisa reescrever                                 |
| 5   | 2. Tecla de pausa             | `feat/tecla-de-pausa`       | Fecha a forma do topo antes de medir os textos nele                                        |
| —   | Extra. Dependências em dia    | `build/dependencias-em-dia` | Pedida pelo Lucas em 26/12, fora da sequência: resolve os PRs #27, #38 e #40 (2.10)        |
| 6   | 6. Textos                     | `feat/textos-consultivos`   | Topo e placa já finais; define as frases da rede que a frente 5 usa                        |
| —   | Extra. Imagens dos projetos   | `feat/imagens-dos-projetos` | Pedida pelo Lucas em 27/12, fora da sequência: Smash Burger e Mãos de Tesoura (2.11)       |
| 7   | 5a. Dendê vai ao ponto        | `feat/dende-vai-ao-ponto`   | A maior; depende das linhas 2 (scripts) e 6 (textos) desta tabela                          |
| 8   | 5b. Gestos e profundidade     | `feat/dende-gestos`         | Sobre a 5a aprovada: vídeo aceito pelo Lucas e PR dentro de `develop`                      |

Cada PR vai para `develop`, por squash. A frente seguinte só começa com a anterior dentro de `develop`. A frente extra não muda a sequência: com ela dentro de `develop`, o plano volta à linha 6, a frente 6 (seção 2.8). A das imagens também não: depois dela vem a linha 7.

## 2.2 Como a execução funciona

- Uma frente por vez, cada uma numa sessão nova e com o seu PR. A frente 5 sai em dois. Nada em paralelo nem em worktree: as frentes dividem arquivos, e os ganchos do projeto não acompanham o worktree.
- Cada sessão começa lendo este plano e o `git log` e rodando os testes que já existem.
- As frentes 2, 3 e 5 começam por uma maquete: um HTML em `verificacao/`, que fica fora do git, com duas ou três opções funcionando lado a lado, nas cores e nos sprites do site. O Lucas escolhe, e só então o site muda. O vídeo do que se move vai para a mesma pasta. Na nuvem, mandar os arquivos para ele.
- O teste de aceite vem antes do código e falha antes dele. Teste que já existe só muda em dois casos: o plano mudou a regra que ele prova, ou ele cita um texto ou arquivo que a frente troca, e aí muda só o valor citado. Se outro parecer errado, pare e diga ao Lucas.
- Nas frentes 2, 5 e 6, o pronto é o primeiro rascunho: um subagente que não viu o trabalho critica as capturas, os quadros ou os textos como um especialista exigente, e vem mais uma passada inteira. No máximo duas rodadas. Nas outras, uma passada basta.
- No fim, um subagente que não viu o trabalho confere, contra o código, o bloco inteiro de cada comentário que a frente tocou. Nas medições deste repositório (`evals/`), frase falsa sobreviveu dentro de comentário reescrito pela própria mudança, mesmo com o `/verificar`.
- Rode os testes da frente durante o trabalho. O `/verificar` vem no fim, depois da crítica e da conferência dos comentários; se ele levar a uma correção, rode de novo.
- Se um detalhe fugir do plano sem mudar o resultado combinado, escolha a saída mais conservadora, registre em "Desvios", no fim deste arquivo, e siga. Depois de três tentativas sem passar na mesma verificação, pare e conte o que tentou.
- Decida sozinho só o que é pequeno e fácil de desfazer. Pare e pergunte antes de mudar a arquitetura, trazer tecnologia nova, apagar, publicar ou sair do combinado. No fim, conte o que decidiu sem perguntar.
- O fecho traz os comandos com a saída, as capturas de antes e depois na mesma largura, o vídeo do que se move, o que ficou fraco e o que não deu para conferir. Depois, o Lucas roda `/fechar-fase`.

**Vale para todas:**

- 3D é profundidade desenhada em CSS e Canvas 2D, ao vivo. Sem WebGL, sem biblioteca de 3D. JavaScript: 184 de 200 kB na primeira carga (177 pelo G10) e 97 de 350 depois.
- Regra que muda leva, no mesmo commit: código, teste, `docs/especificacao.md` e a linha em `.claude/skills/verificar/reference.md`.
- Larguras de medida e captura: 320, 375, 390, 412, **455** (o celular do Lucas), 768, 1024, 1280 e 1440. `tests/comum.ts` ganha a constante de 455.
- As linhas citadas são de `a1bab00` e mudam a cada PR: localize o trecho pelo conteúdo.
- As regras de `.claude/rules/` só entram quando um arquivo da pasta delas é aberto. Abra você mesmo os arquivos que o plano cita.
- `GEMINI.md` e `.agent/` são de outra ferramenta: não siga nem atualize.
- Comentários: a preferência global do Lucas é não comentar, e `.claude/rules/codigo.md` pede JSDoc em todo exportado. Aqui: exportado leva JSDoc curto, com contrato e motivo; o resto só se explicar o que o código não mostra.
- O repositório é público: nunca escreva o telefone em plano, teste, captura ou commit. Teste que precisa dele importa de `lib/contato.ts`.
- Windows: use outra `PORTA` se a 3000 estiver ocupada, porque o Playwright reaproveita o servidor que encontrar.

## 2.3 Frente 1 — Espaços e cabeçalho

**Resultado.** Os mínimos da tabela 1.1 valem em todas as larguras, inclusive na 404, e o botão "WhatsApp" do cabeçalho fica dentro da tela de 768 px em diante.

**Causa.** O reset de `app/pagina.css:24-31` (`.sinapse-invol p` e afins) é mais específico que uma classe sozinha e zera margens já escritas: `app/pagina.css:989` (apoio), `:2074` (contato), `:2280` e `:2296` (404); `app/estilos/rede.css:31`, `:101`, `:227`, `:684`; `app/estilos/quem-faz.css:904`. Zerar a especificidade dele devolveu 8 margens no celular e 7 a partir de 1024 px, sem rolagem horizontal. O cabeçalho vaza de 24 px (em 768) a 2 px (em 790), e o teste não vê porque `.sinapse-invol` corta o excesso (`app/pagina.css:111`).

**Arquivos.** `app/pagina.css`, `app/estilos/rede.css`, `tests/site.spec.ts`, `tests/comum.ts`, especificação e `reference.md`.

**Ordem.** 1) Capturas de antes. 2) Teste novo **X8** (vãos, com a tinta da cedilha) em 390, 455, 768 e 1440, mais a 404; e o X1 de largura intermediária (`tests/site.spec.ts:905`) passa a medir a borda direita do botão de 768 a 800. Os dois falham. 3) Reset sem especificidade. 4) Vão maior nos títulos gigantes. 5) Cabeçalho entre 768 e 1023 px: apertar vãos e respiros, sem esconder item e sem baixar de 44 px. 6) Capturas de depois.

**O que pode quebrar.** O botão do topo desce 10 px no celular: sobram 38 px em 375×667 e zero em 320×568 (ali o X1 só exige não cortar). Margem de `p` e `h*` que ninguém percebeu estar escrita: a varredura achou só as da tabela.

**Descartado.** Subir a especificidade de cada classe: conserta os pontos riscados e deixa a armadilha para o próximo texto.

**Prova.** _Teste:_ X8, X1, X3 e G12. _Só o Lucas:_ se o respiro está bom no celular dele. _Só no preview:_ nada.

## 2.4 Rede de segurança dos scripts

**Resultado.** Se um script tardio falhar, a camada dele fica no lugar, parada, e o resto do site segue com textos, links e WhatsApp. Se algo pior quebrar, a tela sai em português, com botão de WhatsApp e de recarregar.

**Hoje.** Bloqueei cada um dos 14 scripts tardios em 390 px: 13 trocam o site por "This page couldn't load". São os `dynamic()` de `Pagina.tsx:21-22`, `Hero.tsx:34`, `Servicos.tsx:36,52,66`, `Trabalhos.tsx:30-31`, `Sobre.tsx:46`, `Memoria.tsx:9`, `Perguntas.tsx:27`, `Contato.tsx:33` e `Cabecalho.tsx:23` (este só a partir de 1024 px). Há ainda dois `import()` sem tratamento, em `pixel/FendaPrisma.tsx:174` e `pixel/HologramaRam.tsx:103`.

**Arquivos.** Os citados, um utilitário novo em `componentes/`, as telas de erro em `app/`, textos em `lib/texto.ts`, testes, especificação e `reference.md`.

**Ordem.** 1) Teste novo **X9**: descobre os scripts tardios na hora (os nomes têm hash), bloqueia um por vez em 390 e em 1440 e exige título, texto e link de WhatsApp de pé. 2) Falha de carga vira o próprio lugar reservado de cada camada. 3) Tela de erro em português.

**O que pode quebrar.** G10 (o utilitário entra na primeira carga: medir) e X3 (o lugar reservado não pode acrescentar palavra visível).

**Descartado.** Só a tela de erro em português: o visitante ainda perderia o site por causa de um enfeite.

**Prova.** _Teste:_ X9, G10 e X3. _Só o Lucas:_ o texto da tela de erro. _Só no preview:_ nada.

## 2.5 Frente 4 — Imagem da Belezuura

**Resultado.** O cartão usa a composição nova nas duas resoluções, e nada aponta para a antiga.

**Arquivos.** `docs/planos/imagens/belezuura-colecoes.webp` (1200×900, 80 kB) e `-640.webp` (640×480, 34 kB) copiadas para `public/trabalhos/` com o mesmo nome; `lib/trabalhos.ts:39-40`; `tests/site.spec.ts:606-608` (só o nome citado). As duas antigas saem de `public/trabalhos/` neste PR: aprovar o plano autoriza essa remoção.

**Por que nome novo.** `/trabalhos/*` fica 7 dias no cache de quem já visitou (`public/_headers`).

**O que pode quebrar.** A imagem já tem moldura própria e vai dentro do cartão, que também tem borda: conferir se não pesa. O `alt` segue o padrão que o teste exige. O dado do Google (`lib/dados-estruturados.ts:99`) acompanha sozinho.

**Descartado.** Trocar o arquivo mantendo o nome: quem já visitou veria a antiga por até uma semana.

**Prova.** _Teste:_ G27, G10 e o de Trabalhos (4:3, variante de 640 no computador); busca no código pelo nome antigo sem resultado. _Só o Lucas:_ o cartão pronto, em 455 e 1440. _Só no preview:_ o cache real do Cloudflare.

## 2.6 Frente 3 — Placa sem número

**Resultado.** Nenhum texto visível, nome acessível, `alt`, `title` ou dado estruturado traz o telefone, em nenhum formato. Ele só existe no link do WhatsApp. Da placa, a pessoa chega ao WhatsApp num toque.

**Arquivos.**

- `componentes/Sobre.tsx`: mostrador (`:376-389`); saem o botão de copiar (`:392-421`), a região de estado (`:444-451`), `copiarTextoSeguro` (`:97-129`) e o pulso `copiado`.
- `componentes/mascote/LeitorDende.tsx`: sai `sinalCopia`. Em `cenas.ts:213`, sai o adereço do carimbo. A pose `carimbo` de `dende.ts` **fica**: a frente 5 a reaproveita no Martelo.
- `lib/texto.ts`: saem as três frases de copiar (`:98-100`) e `numeroFormatado` (`:134-146`). `lib/dados-estruturados.ts`: saem `telephone` (`:114`) e `telefoneE164` (`:28-38`).
- `lib/sprites/catalogo.ts` e `extras.ts`, `componentes/pixel/estados.ts` (contratos E-01), `pixel/fx.ts:16` e `efeitos.ts` (selo `+COPIADO`), `app/estilos/quem-faz.css`, `pixel-ui.css:401-470`, `pagina.css` (bloco de movimento reduzido): sai o que só servia à cópia.
- Testes que mudam porque a regra mudou: X7 (`tests/site.spec.ts:1355`), G29 (`:825`, passa a exigir a ausência do campo), Fase 6 (`:1846-1857`) e o do Lote 2 (`tests/pixel.spec.ts:1132` e `:1214-1216`).
- Especificação: §7 "Modelo", §7 item 6, X7 e G29.

**Ordem.** Maquete, escolha, testes, mostrador, remoções, especificação.

**O que pode quebrar.** A memória da placa acende quando o link está ativo (`Sobre.tsx:368`): manter. A placa fica mais baixa: conferir o alinhamento das duas colunas em 1024 ou mais. "Fale direto comigo" coube em uma linha de 320 a 1440.

**Descartado.** Mascarar parte dos dígitos: continua parecendo um número exposto e não ajuda ninguém.

**Prova.** _Teste:_ X7 novo (nenhuma sequência do telefone fora de `href`, na página e na 404; mostrador em uma linha dentro da placa de 320 a 1440; link igual a `linkWhatsApp()`), G4, G29, X2 e X3. _Só o Lucas:_ o desenho. _Só no preview:_ o teste de resultados avançados do Google no endereço publicado.

## 2.7 Frente 2 — Tecla de pausa

**Resultado.** O desenho e os estados da tabela 1.1. A tecla não encosta na faixa em nenhuma largura, tem pelo menos 44×44 px de toque e aparece na primeira tela.

**Hoje.** Divide a barra com a faixa (`componentes/Hero.tsx:255-281`, `app/pagina.css:779-879`). Com "menos movimento", nasce apertada e o clique não faz nada (`componentes/Pagina.tsx:84-86`).

**Arquivos.** `Hero.tsx`, `Pagina.tsx` (separar "pausado pela pessoa" de "pausado pelo aparelho"), `app/pagina.css`, `pixel-ui.css:82-105`, `lib/sprites/catalogo.ts:82-91` e `:276-300`, `componentes/pixel/botoes.ts`, `lib/texto.ts`. Partir do relevo de `.sinapse-chave-tactil` (`pixel-ui.css:30-56`). Especificação: §2 (controle "integrado à barra do marquee"), X4 e §7 item 3.

**Ordem.** Maquete com os sete estados de cada opção, escolha, testes, tecla, limpeza da faixa.

**O que pode quebrar.** Na ordem do teclado, a tecla passa a vir **antes** da faixa, o que é melhor: a pessoa pausa antes de atravessar o que se move. O X4 hoje chega nela pelo último link da faixa (`tests/site.spec.ts:1203`), e só esse caminho muda. `data-testid="pausar-animacoes"`, o nome acessível e `aria-pressed` ficam: outros sete testes e o `scripts/perf-quadros.ts:101` dependem deles. O balão usa `content: attr(...)`, para não mudar o texto da página (X3). O ponto de luz é animação infinita: precisa parar no X4.

**Descartado.** Cabeçalho: não há espaço em 768. Botão flutuante: ficaria por cima do conteúdo, que é a queixa. Rodapé: sai da primeira tela.

**Prova.** _Teste:_ X4 (mais: distância até a faixa maior que zero e caixa de 44×44 em todas as larguras; congelamento no mesmo quadro; estado "menos movimento" com explicação), X1, X2, G12, Zero Mixels. _Só o Lucas:_ se ficou discreta e bonita, e a volta em vídeo. _Só no preview:_ o toque no celular dele.

## 2.8 Frente 6 — Textos

**Resultado.** A página inteira com os textos aprovados na parte 1.3.

**Arquivos.** `lib/texto.ts`, `lib/oferta.ts`, `lib/trabalhos.ts`, `lib/contato.ts` e `lib/metadados.ts` (inclusive `ULTIMA_ATUALIZACAO_CONTEUDO`, `:28`, que é manual). As frases de estado saem de `componentes/Servicos.tsx:96-108` e as palavras do canvas de `componentes/rede/base.ts` e `desenho.ts` para `lib/texto.ts`. `public/opengraph-image.png` é regerada com `pnpm build && pnpm gerar:og`. Especificação: §7 itens 3 e 4, com o título citado palavra por palavra.

**Testes que citam texto** (muda só o valor): `tests/site.spec.ts:1598` (apoio de Serviços), `:1601` ("Testar ruído"), `:1613` ("sensor 12×12") e `:1638` ("Sensor restaurado"). As outras frases citadas foram mantidas de propósito.

**Ordem.** 1) O Lucas responde às frases ⚠. 2) Teste novo do **G23**: no Chromium, em 375, 390, 412 e 455, o último elemento de LCP é o `h1`. Hoje falha em 375 e 390. 3) Textos. 4) Medir tudo de 320 a 1440. 5) Revisão por quem não escreveu, frase a frase contra `lib/` e §1. 6) Prévia social.

**Limites.** Em 1280×720: 3 linhas de título e 4 de apoio. Frase de estado da rede: no máximo 2 linhas em 320. Descrição do Google: até 165 caracteres.

**O que pode quebrar.** Os textos dos serviços e "Detalhes" também vão para os dados do Google. O título é 10 caracteres maior: conferir a prévia social. "Atendimento direto" alonga a faixa.

**Descartado.** Reescrever também a mensagem do cliente: é a voz de quem chama, e três testes dependem dela.

**Prova.** _Teste:_ G23 novo, X1, X3, G4, G13, G22 e G29. _Só o Lucas:_ cada texto e cada ⚠. _Só no preview:_ a prévia no WhatsApp, que guarda a imagem antiga por um tempo.

## 2.9 Frente 5 — Dendê no comando

Substituída por [O site é o mundo dos Dendês](2026-12-27-mundo-dos-dendes.md).

### Como funciona hoje

- `Servicos.tsx` guarda a última ação e a entrega à `Rede` (`:325-372`). A `Rede` pede o `Operador` por `aoPedirOperador`, que devolve um aviso `aoEncostar` (`Rede.tsx:425`, `Operador.tsx:12-17`).
- `Rede.tsx:420` pula o Dendê se o painel está ligado. O ciclo automático (`:432-446`) liga o painel perto dos 2 s e o mantém ligado até os 14,6 s. Medi em 412, 455 e 1440: com o painel ligado, nenhuma ação o chama; em espera, só chaves e saídas.
- Ruído e restaurar (`Rede.tsx:558-576`), pixel (`:524-555`, `:592-622`) e neurônio (`:599`) nunca o chamam.
- O caminho é um só, de 40 px no celular e 110 no computador (`componentes/rede/geometria.ts:229-236`). Ele vive dentro do palco (`Servicos.tsx:435-454`), e as chaves ficam fora.
- Tempos: 650 ms andando, 180 carregando e 170 até o disparo (`Operador.tsx:19-26`).
- "Restaurar" quebra a barra em 2 linhas de 440 a 520 px e de 560 a 600, e a rede desce 50 a 52 px. Além disso, "Testar ruído" troca de lugar sob o dedo, e a frase de estado muda de 2 para 3 linhas e mexe 18 px em tudo que vem embaixo.

### Resultado

Tudo da parte 1.2, com a moldura, a rede e os cartões parados no lugar.

### Peças

| Peça                              | O que precisa ser verdade                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Camada do Dendê**               | Cobre a moldura inteira, acima da barra e do palco e abaixo da `CamadaFx`, `aria-hidden`, sem capturar toque. Pode vazar acima da moldura, sobre a legenda, sem mexer no layout; no celular, sobre "Bagunçar", ele tapa parte das chaves, e isso é aceito. O canvas é pequeno (sugestão: 64×56 de arte) e se move por `transform`, em px inteiros. Um canvas do tamanho do painel foi descartado: até 1240×766 px redesenhados por quadro, num celular de 2021 |
| **Pedido**                        | Toda ação gera um pedido com número crescente, tipo, serviço (se houver), ponto de destino em coordenadas da moldura e cor. Vale para chave, botão, saída, pixel, arrasto, neurônio, vazio, cartão, faixa e ciclo                                                                                                                                                                                                                                              |
| **Prazo**                         | Fica na `Rede`, não no Dendê. O efeito acontece uma vez só, no que vier primeiro: o golpe (até 400 ms) ou os 450 ms. Os 50 ms de folga evitam que um quadro perdido troque um pelo outro                                                                                                                                                                                                                                                                       |
| **Efeito**                        | É a mudança de estado da rede, medida no instante em que ela começa. Chave e saída: o desenho do serviço entra e a onda começa. "Bagunçar": os 2 pixels trocam. "Restaurar": a primeira linha volta. Pixel e fim de arrasto: a onda começa. Neurônio: a etiqueta abre ou fecha                                                                                                                                                                                 |
| **No clique, sem esperar**        | Tecla afundada, `aria-pressed`, `data-lendo` (X5) e o pixel sob o dedo, com "Restaurar" aparecendo junto. A frase de estado e o painel ligado mudam no efeito                                                                                                                                                                                                                                                                                                  |
| **Coreografia**                   | Módulo puro em `componentes/rede/`, sem React nem DOM: dado o pedido, a origem e o tempo, devolve posição, escala, pose, sombra e se já golpeou. Testável no Node, como `atuacao.ts` hoje                                                                                                                                                                                                                                                                      |
| **Gestos**                        | Desenhados com `desenharDende` (`componentes/mascote/dende.ts:385`), que já tem agachar, copa com atraso, axônio, passo, espelho e as poses `espreguicar` e `carimbo`. Poses novas entram ali                                                                                                                                                                                                                                                                  |
| **O que voa fora do canvas dele** | Raio, punhado de estática, laço, linha azul e rastro usam a `CamadaFx`, já em pixels 2× sobre a tela inteira. Tipos novos em `componentes/pixel/fx.ts` e `efeitos.ts` (o cabeçalho de `fx.ts` diz 6 efeitos, e são 8: corrigir)                                                                                                                                                                                                                                |
| **Relógio**                       | `registrarTarefaRelogio` (`componentes/pixel/relogio.ts:178`): 30 quadros por segundo em ação, 8 em repouso, zero em pausa                                                                                                                                                                                                                                                                                                                                     |
| **Oclusão**                       | Os retângulos que ficam na frente (tecla, saídas, etiquetas) são apagados do canvas dele, alinhados à grade da escala. Sem segundo canvas                                                                                                                                                                                                                                                                                                                      |
| **Doca**                          | A base desenhada em `componentes/rede/base.ts:235-250` cresce para o tamanho 2×. Em 320 px há cerca de 70 px livres à esquerda do sensor, e ele ocupa 52                                                                                                                                                                                                                                                                                                       |

### Nada sai do lugar

- Abaixo de 640 px, a barra tem sempre duas linhas: chaves em cima, ações embaixo. "Bagunçar" fica fixo à esquerda, e "Restaurar" aparece à direita dele. A partir de 640, uma linha, com "Bagunçar" fixo na ponta direita e "Restaurar" à esquerda dele.
- A frase de estado reserva 2 linhas até 767 px e 1 linha acima disso. Meça as frases já aprovadas em 768; se alguma passar de uma linha, reserve 2 em vez de mexer no texto.

### Sinais para os testes (nomes sugeridos)

No `.sinapse-operador`: `data-estado` (`parado`, `saindo`, `voando`, `agindo`, `voltando`), `data-gesto` (`pisao`, `laco`, `arremesso`, `persiana`, `martelo`, `patins`, `plugue`, `ombros` e, só na 5a, `golpe`), a posição dos pés e da ponta do axônio e `data-alvo` (`chave:site`, `acao:ruido`, `pixel:4:7`, `neuronio:1:12`, `saida:sistema`). No palco: `data-acao`, `data-acao-por` (`dende`, `prazo` ou, com a página parada, `imediato`) e `data-acao-ms`. Não use `data-efeito`: é o seletor do X2.

### Divisão

**5a. Vai ao ponto.** Maquete e escolha do jeito de viajar. Barra e frase estáveis. Camada, pedido, prazo e coreografia. Todas as ações o levam até o ponto. Prontos de verdade: peso, sombra, poeira do pouso, Pisão com o raio, Laço com o laço, e a borda da tecla e da saída na frente dele. As outras ações usam um golpe simples, igual para todas, que se declara `golpe`. O vazio só fecha a etiqueta. Casos difíceis e teclado resolvidos.

**5b. Gestos e profundidade.** Arremesso com a estática, Persiana com a linha azul, Martelo, Patins, Plugue e dar de ombros. Etiquetas na frente dele, salto em 3× e rastro. Folha de silhuetas e vídeo final. Não tem maquete nova: o jeito de viajar já foi escolhido na 5a.

Se a 5b atrasar, a 5a sozinha já cumpre "ele vai até o ponto e resolve".

### Arquivos

`componentes/Rede.tsx`, `Operador.tsx`, `Servicos.tsx`, `componentes/rede/atuacao.ts`, `geometria.ts`, `base.ts` e módulos novos em `componentes/rede/`; `componentes/mascote/dende.ts`; `componentes/pixel/fx.ts`, `efeitos.ts`, `CamadaFx.tsx`; `app/estilos/rede.css:110-166`, `:227-239`, `:253-307`; `scripts/folha-contato.ts`; testes; especificação: §7 "Técnica" e item 4, X4, X5 e critérios novos. `Rede.tsx` já tem 803 linhas, e a regra do projeto pede para extrair: tire o prazo e os pedidos para módulos próprios em vez de somar ali.

### Ordem da 5a

1. Testes que já existem, para ter a base, e `pnpm verificar:perf-quadros` de antes.
2. Maquete em `verificacao/maquetes/dende.html`, com a geometria de 455 e de 1440, os três jeitos de viajar e os gestos Pisão, Laço e Martelo. O `scripts/laboratorio.ts` já mostra como desenhar os sprites reais num HTML. Vídeo junto. Parar para a escolha.
3. Testes X10 e X11, falhando.
4. Barra e frase estáveis (X11 passa).
5. Coreografia pura, com teste no Node.
6. Pedido e prazo na `Rede`, sem a condição da linha 420.
7. Camada e viagem, casos difíceis, ciclo automático, cartões e faixa.
8. Vídeo em 455 e 1440, crítica, segunda passada.

### Ordem da 5b

1. Testes que já existem.
2. Folha de silhuetas dos seis gestos que faltam (`pnpm verificar:folhas`, coluna SIL). Mandar ao Lucas e esperar o aceite: é barato mudar ali e caro depois.
3. X10 com os gestos finais e o teste de diferença entre silhuetas, falhando.
4. Gestos, um por vez, cada um com o efeito dele na `CamadaFx`.
5. Etiquetas na frente, 3× e rastro.
6. Vídeo com todas as ações em 455 e 1440, crítica, segunda passada.

### Testes

- **X10 — cada ação aciona o Dendê.** Em 390 e 455 com toque e em 1440 com mouse, com o painel ligado e em espera, para as 3 chaves, 3 saídas, Bagunçar, Restaurar, tocar no pixel, arrastar e tocar no neurônio: alvo e gesto certos; `data-acao-por="dende"`; no máximo 500 ms entre o evento e o efeito, medidos no relógio da página (450 do prazo mais um quadro de folga do CI); e, no instante do efeito, os pés a no máximo 48 px do ponto. O teste calcula o ponto pela caixa do alvo na página, nunca pelo destino que o código escolheu; no sensor, vale o ponto da moldura mais perto do pixel, com a ponta do axônio a até 12 px dele. No arrasto, o pixel muda em até 100 ms. Também: Enter numa chave; "Restaurar" pelo teclado, com o foco indo para "Bagunçar"; o ciclo automático; cartão e faixa em 1440, com a faixa medida a partir da entrada da rede na tela; dois cliques seguidos em alvos diferentes; clique com a página pausada (`imediato`); e o script do `Operador` bloqueado (`prazo`).
  - _Tamanho:_ esperar os 8,5 s do painel em todas as combinações levaria mais de 4 minutos. Todas as ações nos dois estados só em 390; em 455 e 1440, todas com o painel ligado e uma de cada tipo em espera.
  - _Na 5a_, o gesto só é exigido em chaves e saídas; nas outras vale `golpe`. _Na 5b_, todos os gestos finais.
- **X11 — nada sai do lugar.** Inteiro já na 5a. De 320 a 1440, incluindo 440, 480, 520, 560, 600 e 640: palco, altura da moldura, primeiro cartão e botão "Bagunçar" não se movem mais que 0,5 px em nenhuma ação.
- **X4 e G7.** Pausar com ele no ar: resultado final aplicado, duas capturas iguais, zero `rAF`.
- **`tests/pixel.spec.ts`.** Os testes do Operador (`:541` e `:866`) mudam porque a regra mudou (tamanho 76×46 e 5 estágios). Os novos provam que as poses cabem no quadro, são determinísticas e têm silhuetas diferentes entre si: pelo menos 25% dos pixels em qualquer par de gestos (na 5a, só Pisão e Laço).
- **Desempenho.** O `pnpm verificar:perf-quadros` só mede o topo da página: nenhuma mediana piora mais de 10%. Para a rede, um script descartável com a CPU 4× mais lenta conta os quadros e as tarefas longas durante cada ação, antes e depois; o resultado vai no fecho.
- **Continuam:** X2, X5, X6, Zero Mixels, orçamento de `rAF`, G10 e a "Fase 4" (`tests/site.spec.ts:1585`).

### O que pode quebrar

- O X5 exige `data-lendo` em 500 ms e vencedora em 5 s: `data-lendo` continua no clique.
- O teste do sensor clica em (metade da largura, 82) do canvas: a geometria do sensor não muda.
- Passar o mouse depressa pelos três cartões gera três pedidos: vale a regra do último clique.
- Clarões: até 3 por segundo (WCAG 2.3.1). O laboratório já mede.
- De pé no alto da tecla, ele cobre a legenda acima dela enquanto rege. O rótulo da tecla clicada continua legível, porque só os pés passam atrás da borda.

### Descartado

- Ele ficar na doca e lançar magia de longe: é mais simples, mas não cumpre "ir até o ponto", e de longe ninguém liga o gesto ao clique.
- O efeito esperar a chegada, sem prazo: um aparelho lento faria o clique parecer quebrado.
- Correr a pé até o ponto: a 400 px de distância, não cabe em 450 ms sem parecer teletransporte.

### Prova

**Pronto da 5a e da 5b:** testes passando, `/verificar` limpo, vídeo aceito pelo Lucas e PR em `develop`.

_Teste:_ os acima. _Só o Lucas:_ se dá para entender que foi ele, se está bonito e se não cansa, em vídeo e no celular. _Só no preview:_ a fluidez no aparelho real; o teste local não reproduz um celular intermediário.

## 2.10 Frente extra — Dependências em dia

**Resultado.** Os PRs #27, #38 e #40 resolvidos e fora da lista. O Dependabot passa a abrir PR só uma vez por mês, e o release-please, só quando o Lucas pedir.

**Depois dela.** O plano volta ao ponto em que parou: linha 6 da tabela 2.1, frente 6 (seção 2.8), que começa com o Lucas respondendo às frases ⚠.

| PR  | O que é                         | Decisão                          | Motivo                                                                                                        |
| --- | ------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| #27 | `next` de 16.5.1 para 16.5.3    | Entra nesta frente, e o PR fecha | Corrige oito avisos de segurança. Um atinge o build deste site, que baixa as fontes do Google com o Turbopack |
| #38 | 8 pacotes de desenvolvimento    | Entra nesta frente, e o PR fecha | Dois são do Next e precisam subir com ele. Os outros seis são ferramentas                                     |
| #40 | Versão 1.2.0, do release-please | Fecha                            | Só serve na hora de publicar. Nada se perde: o próximo traz tudo o que entrou desde a 1.1.0                   |

**Causas e correções.**

- **PR de versão sempre aberto.** O release-please o refazia, com os checks, a cada merge que mudava as notas da versão, mesmo sem ninguém querer publicar. Ele passa a nascer quando o Lucas roda o workflow `release-please`, na hora de publicar.
- **Dois PRs para o mesmo arquivo.** O Dependabot separava produção e desenvolvimento, e a família do Next caía em dois PRs. A cada segunda-feira com versão nova, e a cada conflito, eles se refaziam e rodavam os checks de novo. Passa a ser um PR por mês, com tudo o que é minor e patch.
- **Merge travado.** Os dois robôs empurram o commit e editam a descrição do PR quase juntos. Cada evento disparava o check `titulo` no mesmo commit, e o workflow cancelava uma das execuções. O GitHub [só olha a mais recente](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks): no #40, ela era a cancelada, e o merge travou. O check deixa de ser cancelado.

**Arquivos.** `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.github/dependabot.yml`, `.github/workflows/titulo-pr.yml` e `release-please.yml`, `CONTRIBUTING.md`, `docs/especificacao.md` (§3), `docs/decisoes/0001-licenca-branches-e-versoes.md` (decisão 3) e `.claude/skills/fechar-fase/SKILL.md`.

**De onde veio cada escolha.** Das fontes da Anthropic lidas, nenhuma diz o que fazer com PR parado do Dependabot. A decisão de cada PR é do Claude, com estes princípios:

- Corrigir o processo que gerou o problema, e não só o resultado ([migrações com o Claude Code](https://claude.com/resources/articles/ai-code-migration)): além das versões, mudaram as regras dos dois robôs e o check do título.
- A solução mais simples que resolve ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)): opções que as ferramentas já têm, sem script nem fluxo novo. Um PR só com as atualizações compatíveis é como o [`connect-rust`](https://github.com/anthropics/connect-rust/blob/main/.github/dependabot.yml), da Anthropic, faz. Abrir a versão à mão, também: no [`claude-agent-sdk-python`](https://github.com/anthropics/claude-agent-sdk-python#release-workflow), alguém dispara o workflow, e ele abre o PR.
- Fechar PR parado e dar à mudança um jeito de se conferir ([dicas da equipe do Claude Code](https://support.claude.com/en/articles/14554000-claude-code-power-user-tips)).
- Ler o que o Dependabot propõe antes do merge: o fluxo de exemplo do [Claude Security](https://code.claude.com/docs/en/claude-security) deixa os PRs dele passarem sem varredura.

**Descartado.** Pular o `ci` no PR de versão: um check obrigatório passaria sem rodar. Merge automático: o merge é do Lucas. Manter o Dependabot semanal: a correção chega antes, mas sobra um PR toda semana. O preço do mensal é esperar cerca de um mês pela correção que a auditoria do CI não acusa: a que ainda não chegou à base do GitHub e toda a que for abaixo de `high`.

**Prova.** _Antes de cada mudança:_ o aceite falhava no ponto que ela resolve: Next dentro dos avisos, nove pacotes atrasados, as mesmas atualizações em dois PRs, check obrigatório que podia terminar cancelado, Dependabot semanal e PR de versão aberto no push. _Depois:_ passa, com os testes inteiros em cada troca de pacote e 18 telas idênticas às de antes, em nove larguras e com movimento reduzido. _No #40:_ refazer a execução cancelada levou o PR de bloqueado a liberado, no mesmo commit. _Só depois do merge:_ o push em `develop` não abrir PR de versão, e o Dependabot abrir um PR só no mês.

## 2.11 Frente extra — Imagens do Smash Burger e da Mãos de Tesoura

**Resultado.** Os três cartões de Trabalhos mostram o projeto no computador e no celular, com a composição da Belezuura.

**Composição, medida na imagem da Belezuura (1200×900).** Fundo xadrez de 30 px. Janela do computador de 940×750 em (48, 64), com borda de 6 px, barra escura de 42 px e três luzes. Celular de 342×702 em (816, 159), por cima do canto direito. Sombra chapada de 18 px na janela e 20 no celular. A borda da Belezuura é pêssego, a cor da categoria dela no site; aqui, azul na Mãos de Tesoura e dourado no Smash Burger.

**Telas.** Tiradas dos sites publicados, em 1440 e 390, só para leitura: os repositórios dos dois projetos ficam fora. O Smash Burger já está no ar com o visual novo, verde-claro. O Lucas aprova as duas imagens antes de elas entrarem no site.

**Arquivos.** Quatro imagens novas em `public/trabalhos/` (1200×900 e 640×480 de cada projeto) e os caminhos em `lib/trabalhos.ts`. As quatro antigas saem no mesmo PR, com o sim do Lucas. O gerador da imagem da Belezuura não ficou guardado; o desta frente fica em `scripts/`, como o `gerar-og.ts`, porque os dois projetos ainda vão mudar.

**Por que nome novo.** O mesmo motivo da 2.5: `/trabalhos/*` fica 7 dias no cache de quem já visitou.

**O que pode quebrar.** A tela da barbearia é quase preta e pode sumir no cartão, que também é escuro. O peso: a Belezuura tem 80 e 34 kB, contra 44 e 19 da barbearia e 59 e 31 do Smash Burger hoje.

**Prova.** _Teste:_ G27, G10 e o de Trabalhos (4:3, variante de 640 no computador); busca no código pelos nomes antigos sem resultado. _Só o Lucas:_ os dois cartões prontos, em 455 e 1440. _Só no preview:_ o cache real do Cloudflare.

---

# Parte 3 — O que não bate

| Onde                                   | O que diz                                               | O que é                                                                                                                                                                      |
| -------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pedido, frente 1                       | A cedilha entra de 3 a 13 px                            | Medi 15 px em 1440: devolver a margem do CSS não basta                                                                                                                       |
| Especificação, G23                     | O LCP é o `h1`                                          | Só em 412, onde o Lighthouse mede. Em 375 e 390 é o texto de apoio. Em 768, 1024 e 1440, o último é o nome "Dickmann", depois do efeito das letras; esse caso fica como está |
| Especificação, §7 item 4               | Chaves e saídas acionam o Dendê                         | Só com o painel em espera                                                                                                                                                    |
| Pedido, frente 5                       | A rede desce quando "Restaurar" aparece                 | Sim, e há mais dois deslocamentos: o botão vizinho anda, e a frase de estado muda 18 px                                                                                      |
| `reference.md:38` da skill `verificar` | `ENTRADA_MS` de 3 000 ms                                | São 800 (`tests/comum.ts:17`). Corrigir na frente 1                                                                                                                          |
| `componentes/pixel/fx.ts:1`            | 6 efeitos                                               | São 8. Corrigir na frente 5                                                                                                                                                  |
| Preferência global e regra do projeto  | Não comentar, contra JSDoc em todo exportado            | Resolvido em 2.2; diga se preferir outro caminho                                                                                                                             |
| `docs/planos/`                         | O plano vai para o git                                  | A pasta está no `.git/info/exclude` desta máquina: sem `git add -f`, os arquivos ficam de fora sem aviso                                                                     |
| `docs/auditoria/`                      | Contém o telefone                                       | Está fora do git. Não adicionar                                                                                                                                              |
| README e decisão 0002                  | `main` é a produção, em `https://dlk-systems.pages.dev` | Nenhuma versão chegou ao `main`, e o endereço responde 404 em 27/12/2026. Só os previews estão no ar                                                                         |

# Parte 4 — O que fica com você, em ordem

1. Aprovar este plano ou marcar mudanças, principalmente na parte 1.
2. Responder às frases ⚠ (3 em Quem faz, 1 em Trabalhos). Pode ser até a frente 6.
3. Fazer o push da branch do plano e o merge do PR em `develop`. O repositório é público: o plano e os prints ficam visíveis (o número está coberto).
4. A cada frente: abrir a sessão, escolher na maquete (3, 2 e 5), rodar `/fechar-fase`, fazer push, PR e merge.
5. Aprovar o cartão da Belezuura no celular e no computador, a tecla de pausa, a placa, cada texto e os vídeos do Dendê.
6. Conferir cada preview no seu celular.
7. Decidir quando o `develop` vai para o `main`: rodar o workflow `release-please` em Actions, fazer o merge do PR de versão que ele abre e, logo depois, abrir um PR de `develop` para `main`. Depois disso, pedir ao WhatsApp a prévia nova pelo depurador de compartilhamento da Meta.

# Ao aprovar

1. Branch `docs/plano-de-refino`, a partir de `develop`.
2. Gravar este plano em `docs/planos/2026-12-26-plano-de-refino.md`. As três imagens já estão em `docs/planos/imagens/`.
3. `git add -f` nos quatro arquivos, commit `docs: registra o plano de refino do site` e conferência com `git show --stat` de que os quatro entraram.
4. Parar. Nenhuma frente começa nesta sessão.

Push, que é do Lucas: `git push -u origin docs/plano-de-refino`

Frase que abre a primeira frente, depois do merge: _"Leia `docs/planos/2026-12-26-plano-de-refino.md` inteiro e execute a frente 1 (seção 2.3), seguindo as regras da seção 2.2. Pare no fim dela."_

# Desvios

Cada frente registra aqui o que fugiu do plano, com data e motivo.

**Frente 1 (2026-12-26)**

- **O vão de SERVIÇOS e TRABALHOS é fluido, sem degraus.** Com 24 px fixos até 767, sobrariam 15,5 px sob a cedilha em 767, e o mínimo é 16. O vão cresce com a janela: 24 px até 600, 30,7 em 768 e 36 a partir de 900. Os mínimos da tabela 1.1 continuam valendo.
- **O cabeçalho só aperta de 768 a 863 px, e não até 1023.** Ele já cabia inteiro a partir de 832 px, ou de 847 com a barra de rolagem do Windows. De 864 em diante, ficou como estava.
- **O texto do cabeçalho ganhou `text-rendering: geometricPrecision` nessa faixa.** O Chromium do Linux, que é o do CI, arredonda a largura de cada letra: sem isso, o botão passava 23 px do respiro em 768 mesmo com os vãos apertados.
- **O X1 mede de 768 a 880 px e contra o respiro do cabeçalho, não só contra a borda da tela.** Em 768, o botão passava 24 px da tela, mas 64 px do respiro. Medir só a borda aceitaria o botão colado nela.
- **Correção da causa em 2.3.** O teste antigo não via o vazamento porque o cabeçalho é fixo, e não porque `.sinapse-invol` corta o excesso: sem o corte, a rolagem continua igual.
- **Correção de medida.** A cedilha desce 16 px em 1440, e não 15.

**Rede de segurança dos scripts, seção 2.4 (2026-12-26)**

- **São 15 scripts tardios em 390 px e 16 em 1440, e não 14.** O 15º é o desenho da Fenda, que só é pedido com foco ou mouse num trabalho. Os que derrubavam o site continuam sendo 13 em 390, e são 14 em 1440.
- **A reserva do Operador responde à rede.** Com o painel em espera, a rede só solta a onda depois que o Dendê encosta no conector: sem o script dele, a chave clicada nunca elegia o serviço. A reserva responde na hora. A frente 5 pode trocar isso pelo prazo de 450 ms.
- **São duas telas de erro com o mesmo desenho.** `app/error.tsx` cobre a página, e `app/global-error.tsx`, o que quebra acima dela. A segunda substitui o layout e reaproveita as classes de fonte que ele deixou no `<html>`: importar as fontes ali punha o CSS delas num segundo arquivo e atrasava o LCP simulado em uns 280 ms.
- **A 404 e a tela de erro dividem a moldura** (`componentes/TelaAviso.tsx`). A marcação da 404 ficou idêntica.
- **Limite do Next.** Se quem falhar for o roteador dele, a tela continua a embutida, em inglês. O Next não deixa trocar essa.
- **Script inicial que falha não precisou de nada.** Recusados um a um, os 11 deixaram o HTML do servidor de pé, com título e WhatsApp.

**Frente 3, placa sem número (2026-12-26)**

- **O Lucas escolheu a B, Tomada, e não a A recomendada.** O mostrador é `componentes/LinhaDireta.tsx`: a trilha da memória termina num conector, e o cabo do plugue dá a volta na frase. No toque não há encaixe: ele é só para mouse e teclado.
- **A placa ficou mais alta, e não mais baixa.** O horário e a volta do cabo ocupam mais do que a cópia liberou: de 542 para 589 px em 455, de 618 para 628 em 1024 e de 589 para 635 em 1440. No computador, segue mais baixa que a coluna de texto.
- **O horário quebra entre os dias e as horas.** Em 390 e em 1024 ele não cabe numa linha, e a quebra livre cortava um intervalo no meio. Em `lib/oferta.ts`, `HORARIO_ATENDIMENTO` passou a juntar `DIAS_ATENDIMENTO` e `HORAS_ATENDIMENTO`; o texto é o mesmo.
- **A chave "Bastidores técnicos" ocupa só a largura do rótulo.** Esticada na faixa inteira, competiria com o link.
- **Saiu também o que só a cópia usava por baixo:** o ramo de 4 quadros e o laço `one-shot` de `componentes/pixel/estados.ts`, e quatro letras da fonte dos selos.
- **O X7 mede também 320, 412 e 455 px**, com um teste por largura.

**Frente 2, tecla de pausa (2026-12-26)**

- **O Lucas escolheu a A, Tecla ponto final.** Ela é `componentes/TeclaPausa.tsx`, com o desenho em `app/estilos/tecla-pausa.css`.
- **A crítica mudou seis detalhes da maquete.** A tecla ganhou um contorno escuro, porque o céu tem pixels das mesmas cores. Pausada com o mouse em cima, a borda acende em azul, e o dourado fica só no ícone e no foco. O ponto de luz corre mais rápido atrás da capa e dá a volta em 6,1 s, e não em 7,6. A faísca se abre em duas ao bater na faixa, no lugar de um clarão em degradê. O triângulo e o cadeado foram redesenhados.
- **A tecla afunda pelo `pointerdown`, e não por `:active`.** No toque, o Chromium atrasa o `:active`, e num toque rápido ele só liga quando o dedo solta.
- **A tecla se apoia na linha de base real do nome, e não numa medida em `em`.** A fonte do nome tem uma métrica no Windows e outra nos demais sistemas: com medida fixa, a tecla desceria de 1 a 2 px no celular.
- **O balão vira de lado a partir de 640 px.** Alinhado à direita, cobria o último N do nome, que é da mesma cor.
- **A faixa cobre qualquer monitor por largura mínima, sem mais uma cópia das palavras.** Sem o botão, sobraria um vazio no fim da volta acima de 2041 px; antes, isso já acontecia acima de uns 2280.
- **Pausar no ato pegou também o que estava fora da tela.** As seções ainda não vistas faziam a entrada de 420 ms depois do clique.
- **Retomar não refaz a entrada do nome.** Ela recomeçava do zero e apagaria a tecla no meio do salto. A decodificação em 0 e 1 continua.
- **Saíram `SPRITE_PAUSA` e `SPRITE_REPRODUZIR`.** Os dois ícones são as pontas da tira de 5 quadros da volta.
- **Com "menos movimento", a tecla declara `aria-disabled`**, além do `aria-pressed` que o plano manda manter. A explicação vai também na descrição acessível.

**Frente extra, dependências em dia (2026-12-27)**

- **O Lighthouse foi à 13.9.1, e não à 13.9.0 do #38.** A 13.9.1 já tinha passado do prazo de espera de 3 dias e abriria outro PR na rodada seguinte.
- **Só o #40 foi fechado à mão.** Segundos depois do merge do #48, o Dependabot fechou sozinho o #27 e o #38. A previsão era fechar os três à mão, porque o nome do grupo mudou, e estava errada.
- **O PR de versão e o do Dependabot mudaram de ritmo a pedido do Lucas.** Ele pediu que esses PRs não voltem a aparecer. Isso mudou a decisão 3 da 0001.
- **A versão exata não estava valendo.** O pnpm 12 ignora o `save-exact` do `.npmrc`, e um `pnpm add` comum gravava `^`. A regra passou para o `saveExact` do `pnpm-workspace.yaml`.

**Frente 6, textos (2026-12-27)**

- **Onde a parte 1.3 e `lib/` divergem, vale `lib/`.** O Lucas revisou os textos com base numa pesquisa e aprovou um a um. O título ficou o de antes, "Faço o site do seu negócio em Blumenau.": com o apoio mais curto, ele já é o elemento de LCP. As perguntas passaram de 7 para 9.
- **O G23 falhava também em 455, e não só em 375 e 390.** O teste cobre essas larguras e 412. Fora delas, o LCP pode ser outro texto. Em celular alto, como 412×915, é o apoio de Serviços: com o topo mais curto, ele entra na primeira tela.
- **Mais três testes citavam texto trocado:** o nome acessível das palavras do nome, a resposta de "Quanto custa?" e o horário embaixo do botão do Contato. Mudou só o valor citado.
- **"Atendimento direto", na faixa, leva a Quem faz.** O plano não dizia o destino. Ele herdou o de "Front-end", que saiu.
- **Os cartões de serviço dividem as linhas da grade.** Com os nomes novos, só o terceiro ocupa duas linhas em 1440, e a barra "Como funciona na prática" dele descia 31 px em relação às outras. Virou regra do X8.
- **O balão do Dendê desce em tela estreita ou baixa.** O cabeçalho já cobria de 3 a 7 px dele em 320×568, 1280×720 e 1366×768. Com "oi", passava; com "oi, eu sou o Dendê", cortava a frase. Virou regra do X8.
- **Parágrafo não termina mais com uma palavra sozinha**, onde o navegador aceita `text-wrap: pretty`. "Blumenau, SC", "Eu atendo", "Eu mesmo" e cada intervalo do horário do Contato levam espaço fixo, para não quebrar no meio.
- **A etiqueta curta da rede em 320 px saiu.** Ela existia para o rótulo antigo, mais largo, e escreveria "ruído". Com as palavras novas, "144 trocados", o pior caso, cabe com 31 px de sobra.
- **O sinal do neurônio para em 100%.** Conforme o desenho, a ativação passa de 1, e "sinal 140%" não diria nada a ninguém.
- **O texto alternativo da prévia e a descrição do manifesto usam a frase aprovada para o Google.** Os dois ainda diziam "landing pages e sistemas sob medida".
- **O visual do Smash Burger já mudou no ar.** A imagem do cartão ficou antiga. As imagens estavam fora desta frente.
- **Três textos aprovados mudaram depois da revisão, com o aval do Lucas.** O cartão da Mãos de Tesoura perdeu "Serve de exemplo para quem atende com hora marcada." até o agendamento funcionar. "O site e o domínio ficam no meu nome?" virou "O domínio fica no meu nome?", porque a resposta só garante o domínio e os acessos. A formação ganhou "com conclusão prevista para fev/2027", para não parecer concluída.

**Frente extra, imagens dos projetos (2026-12-27)**

- **Na barbearia, a janela mostra os serviços, e não a primeira tela.** Quase preta, a primeira tela sumia no cartão, como a 2.11 previa. No Smash Burger, a janela mostra a lista de hambúrgueres. Nos dois, como na Belezuura, a primeira tela fica no celular.
- **O gerador só cria o par que ainda não existe.** Para refazer um, trocam-se os dois nomes em `lib/trabalhos.ts` e roda-se `pnpm gerar:trabalhos`. Com um nome só trocado, ele para com erro. Assim, o nome novo que o cache pede não depende de ninguém lembrar.
- **A moldura virou teste.** "Imagens", em `tests/site.spec.ts`, exige a borda na cor do cartão nas três imagens, nos dois tamanhos.
- **O G10 não mede o peso destas imagens.** Elas são tardias, e ele não rola a página: deu 390 kB antes e depois. Em 390 px, as três somadas foram de 183 para 210 kB.
- **Correção de medida.** O celular da imagem da Belezuura tem 703 px de altura, e não 702.
- **Falta calibrar o Lighthouse local antes da frente 5a.** Ele simula um celular bem mais lento que o do PageSpeed, e em 27/12 reprovou por isso uma página que lá tirou 100 em Desempenho. Nas três últimas medidas da frente 6, o TBT ficou entre 338 e 490 ms, contra o limite de 300; no PageSpeed, foi 0. Aqui, a redução da CPU é fixa em 4 vezes (`scripts/lighthouse.mjs` e §4 da especificação); a do PageSpeed é de 1,2, ajustada à máquina dele (`core/config/lr-mobile-config.js`, no pacote do Lighthouse). A medida local também oscila: minutos antes, a mesma branch deu de 138 a 428 ms.
