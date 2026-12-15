# EtherCraft — Eventos e Crônicas do Reino

Registro de planejamento de 14/12/2026. Proposta para desenvolvimento futuro. Manter fora da publicação do site.

## Ideia central

O reino guarda memória do que os jogadores fizeram. O desfecho de um evento pode mudar a próxima missão, as falas dos NPCs e as oportunidades disponíveis. Uma derrota também gera história.

### Exemplo para o primeiro teste

Na sexta-feira, a vila pede ajuda para defender a ponte que abastece o mercado. No domingo, o servidor registra o estado da ponte e encerra a defesa.

| Resultado registrado | Crônica | Consequência possível |
| --- | --- | --- |
| Ponte preservada | A noite em que a ponte resistiu | Uma caravana atravessa a ponte e traz mercadorias especiais. |
| Ponte destruída | A última travessia | A vila pede madeira e pedra para reconstruir a passagem. |
| Evento interrompido por falha técnica | Registro administrativo de interrupção | Reagendar sem atribuir uma derrota aos jogadores. |

Se a reconstrução for concluída, a caravana pode finalmente chegar. A crônica da chegada deve apontar para a defesa e a reconstrução. Assim, quem entrar depois poderá descobrir por que a vila celebra aquela data.

## O que preservar no histórico

- Identificador único de cada realização, separado do identificador do modelo reutilizável de evento.
- Nome, versão das regras, local, início e fim reais, objetivo e resultado apurado pelo servidor.
- Participação, marcos coletivos, recompensas entregues e alterações no mundo.
- Eventos anteriores que motivaram a missão, consequências pendentes e evento que executou cada consequência.
- Texto da crônica, aprovação editorial e situação dos anúncios no site, no Discord e no Minecraft.

Guardar o resultado original mesmo se o modelo for editado depois. Ao retomar uma execução interrompida, conferir o identificador antes de entregar prêmios, publicar mensagens ou criar outra missão. Manter dados privados e registros técnicos separados da narrativa pública.

## Programação combinada

A equipe cria um catálogo com texto e mecânicas. O sorteio escolhe entre eventos compatíveis com o calendário e o estado do mundo.

| Período | Atividade |
| --- | --- |
| Segunda-feira | Selecionar o evento do fim de semana e anunciá-lo no site e no Discord. |
| Terça a quinta | Sortear microeventos surpresa. Pode haver dias sem ocorrência. |
| Sexta a domingo | Realizar o Evento da Semana, registrar o resultado e preparar a crônica. |
| Datas festivas | Priorizar os Especiais de Temporada, como Natal e Páscoa. |

A temporada prevalece em conflitos. A equipe pode permitir coexistência ou cadastrar uma variante temática. Por exemplo, o torneio de pesca pode virar O Mistério dos Peixes Congelados no Natal. Se a temporada bloquear a reconstrução da ponte, manter a consequência pendente até uma janela compatível.

## Fins de semana de minigames

O Evento da Semana também pode ser um minigame no EtherPark. A ideia é reunir os jogadores para se divertir no servidor durante o fim de semana, sem interferir na história do mundo medieval.

- **Rotação inicial** — SkyWars, BedWars, The Walls, Esconde-esconde, Batalha de Construções e Capture a Bandeira.
- **Sugestões para ampliar a rotação** — Corrida de Parkour, Spleef, Corrida de Barcos no Gelo e Corrida de Elytra.
- **Um minigame por fim de semana** — o mesmo jogo pode ter várias partidas de sexta a domingo. Para limitar a carga do servidor, só o jogo escolhido deve manter arenas e tarefas ativas. Ao encerrar o fim de semana, liberar esses recursos.
- **Programação** — anunciar a escolha na segunda-feira pelo site e pelo Discord. A prioridade dos Especiais de Temporada continua valendo.
- **Histórico separado** — guardar resultados e destaques das partidas fora das Crônicas do Reino. Vitórias e derrotas nessa dimensão não alteram a lore medieval nem desencadeiam missões no reino.

### EtherPark — ranking, fichas e prêmios

**O EtherPark é a Dimensão dos Jogos.** Os minigames de fim de semana compartilham a dimensão que já abriga as atrações do parque e os shows. A regra de um jogo ativo por vez vale para a rotação de minigames.

#### Acesso ao EtherPark

O parque permanece fechado e suas atrações ficam inativas até que um evento futuro autorize a reabertura. O encerramento dos minigames não reativa o parque.

- **Durante a semana** — manter o EtherPark inteiro fechado aos jogadores, inclusive o pavilhão. Divulgar a programação de segunda-feira pelo site e pelo Discord.
- **Nos fins de semana de jogos** — liberar somente a área restrita do pavilhão. A entrada, a participação no minigame e o retorno ao mundo medieval devem respeitar esse limite. Manter bloqueada a circulação pelo restante do parque.
- **Ao encerrar o fim de semana** — retornar os participantes ao mundo medieval, fechar o acesso ao pavilhão e liberar os recursos do minigame. Manter brinquedos, shows, efeitos e tarefas das atrações desligados.

#### Controle de carga do servidor

O objetivo do fechamento é reduzir o processamento e o uso de memória. Bloquear a entrada, por si só, deixa aberta a possibilidade de tarefas e regiões continuarem ativas.

- **Fora dos eventos** — após retirar os jogadores e salvar o mundo, descarregar o EtherPark quando os plugins permitirem. Evitar que portais, NPCs, trens ou tarefas agendadas voltem a carregá-lo sem necessidade.
- **Durante os jogos** — carregar sob demanda as regiões (chunks) necessárias ao pavilhão e à modalidade escolhida. Evitar manter regiões das demais atrações carregadas à força. Suspender na origem as rotinas dos brinquedos, da plateia, dos shows e dos efeitos, preservando os serviços usados pelos outros mundos.
- **Ao encerrar** — salvar resultados e fichas, cancelar as tarefas da sessão e liberar as regiões mantidas pelo minigame. Se o mundo não puder ser descarregado, identificar a dependência e manter as atrações inativas.
- **Validação futura** — comparar o tempo por tick (MSPT), os chunks e as entidades carregadas antes, durante e depois do evento, com público semelhante. Verificar se o consumo volta ao patamar inicial e se nenhuma rotina se duplica após reabrir o pavilhão.

#### Pavilhão dos Jogos (nome provisório)

O EtherPark já tem um pavilhão vazio. A proposta é aproveitar essa construção como ponto de encontro e registro dos minigames. Quem chega ao parque poderá consultar o jogo da semana e conhecer a história das competições anteriores.

Sugestões para distribuir as informações no espaço existente:

- **Entrada** — mural com o anúncio de segunda-feira, horários e regras do próximo jogo.
- **Área central** — acesso à modalidade ativa naquele fim de semana.
- **Galeria de campeões** — placares e registros das edições anteriores, com data, modalidade e vencedores. Preservar a galeria mesmo quando as arenas estiverem desligadas.
- **Balcão de fichas** — consulta de saldo e prévia dos prêmios. A troca continua prevista na Loja de Fichas, na volta ao mundo medieval.

A disposição final depende das dimensões e dos acessos do pavilhão.

#### Fichas e recompensas

A inspiração é um fliperama. Quem participa dos minigames no fim de semana ganha fichas e, ao voltar ao mundo medieval, encontra a **Loja de Fichas**. A loja oferece roupas e outros prêmios como benefício extra pela participação. O EtherPark terá um ranking próprio. Os jogadores poderão ganhar fichas nas partidas e trocá-las por prêmios utilizáveis no mundo medieval. A ligação entre os dois mundos acontece pelas recompensas. Os resultados das competições continuam fora da história do reino.

**Fluxo proposto**

1. Ao terminar uma partida válida, registrar o resultado e calcular os pontos do ranking e as fichas ganhas.
2. Manter a pontuação separada do saldo. Gastar fichas não reduz a posição no ranking.
3. Permitir que o jogador acumule fichas entre fins de semana, mesmo quando o minigame mudar.
4. Oferecer um catálogo de prêmios com preço em fichas e indicação de uso no mundo medieval. Manter os inventários das arenas separados e transferir apenas os prêmios resgatados.
5. Registrar cada resgate para que, em caso de desconexão ou inventário cheio, seja possível concluir a entrega sem cobrar ou entregar duas vezes.

**A definir** — critérios de pontuação entre modalidades, períodos do ranking, regras de ganho de fichas, demais prêmios disponíveis e preços. Avaliar o impacto dos prêmios na economia medieval antes de liberar o catálogo.

## Propostas para a integração

- **Administração** cadastra narrativa, objetivos, mecânica, duração, peso no sorteio, intervalo de repetição, jogadores mínimos, recompensas e compatibilidades. Pode agendar, suspender ou encerrar eventos.
- **Maestro e Minecraft** executam as regras, apuram o resultado e registram as consequências.
- **ZioBot** sincroniza o calendário, os avisos e os resultados entre Minecraft, Discord e site.
- **ZioAI** redige falas, anúncios e crônicas com base nos fatos registrados. A equipe define os critérios de vitória, os prêmios e as mudanças permitidas no mundo.
- **Site** apresenta um mural com destaque ativo, programação semanal, calendário, conquistas e Crônicas do Reino. Microeventos surpresa aparecem apenas quando começarem.

## Próxima etapa

Prototipar a defesa da ponte com os três desfechos acima. Simular uma temporada incompatível e uma reinicialização antes da entrega de recompensas. Confirmar que cada resultado gera uma única crônica e que a missão seguinte respeita o histórico.

Ainda falta definir horários, pesos de sorteio, critérios de vitória, duração das consequências e quais crônicas exigem revisão antes da publicação.
