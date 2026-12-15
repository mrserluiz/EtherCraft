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

O Evento da Semana também pode ser um minigame em outra dimensão. A ideia é reunir os jogadores para se divertir no servidor durante o fim de semana, sem interferir na história do mundo medieval.

- **Rotação inicial** — SkyWars, BedWars, The Walls, Esconde-esconde e Batalha de Construções.
- **Um minigame por fim de semana** — o mesmo jogo pode ter várias partidas de sexta a domingo. Para limitar a carga do servidor, só o jogo escolhido deve manter arenas e tarefas ativas. Ao encerrar o fim de semana, liberar esses recursos.
- **Programação** — anunciar a escolha na segunda-feira pelo site e pelo Discord. A prioridade dos Especiais de Temporada continua valendo.
- **Histórico separado** — guardar resultados e destaques das partidas fora das Crônicas do Reino. Vitórias e derrotas nessa dimensão não alteram a lore medieval nem desencadeiam missões no reino.

Como proposta técnica, isolar inventários e progresso da competição. Ainda falta decidir se haverá recompensas que os jogadores possam levar para o mundo principal.

## Propostas para a integração

- **Administração** cadastra narrativa, objetivos, mecânica, duração, peso no sorteio, intervalo de repetição, jogadores mínimos, recompensas e compatibilidades. Pode agendar, suspender ou encerrar eventos.
- **Maestro e Minecraft** executam as regras, apuram o resultado e registram as consequências.
- **ZioBot** sincroniza o calendário, os avisos e os resultados entre Minecraft, Discord e site.
- **ZioAI** redige falas, anúncios e crônicas com base nos fatos registrados. A equipe define os critérios de vitória, os prêmios e as mudanças permitidas no mundo.
- **Site** apresenta um mural com destaque ativo, programação semanal, calendário, conquistas e Crônicas do Reino. Microeventos surpresa aparecem apenas quando começarem.

## Próxima etapa

Prototipar a defesa da ponte com os três desfechos acima. Simular uma temporada incompatível e uma reinicialização antes da entrega de recompensas. Confirmar que cada resultado gera uma única crônica e que a missão seguinte respeita o histórico.

Ainda falta definir horários, pesos de sorteio, critérios de vitória, duração das consequências e quais crônicas exigem revisão antes da publicação.
