# EtherPark — Esconde-esconde de blocos

**Estado:** conceito para protótipo em Java e Bedrock. Integra a [rotação de fim de semana do EtherPark](../eventos-e-cronicas.md).

## Ideia central

Quem se esconde escolhe o disfarce olhando para um bloco da arena por alguns segundos. Quem procura precisa observar o cenário, pois golpear blocos verdadeiros repetidamente custa vida. O jogador escondido continua sendo o alvo. O bloco que o representa deve ser apenas visual, sem interceptar o golpe ou alterar o mapa.

## Como seria uma partida

1. Os escondidos ganham tempo para explorar a arena. Manter a mira sobre um bloco permitido preenche uma barra de progresso. Desviar a mira interrompe a seleção.
2. Ao completar a barra, o jogador fica invisível e assume a aparência do bloco escolhido. Ocultar também nome, itens, armadura e partículas que possam denunciá-lo.
3. O disfarce acompanha o movimento. Depois de alguns segundos parado, ele se alinha à grade do mundo. Ao voltar a andar, passa a acompanhar o jogador novamente.
4. Procuradores acertam os escondidos para causar dano. Um golpe no ar não gera penalidade. Golpes contra blocos reais devem contar uma única vez por ação, mesmo com toque prolongado no celular.
5. Os procuradores vencem se encontrarem e eliminarem todos antes do fim. Os escondidos vencem se pelo menos um sobreviver. Uma regra a testar é transformar eliminados em procuradores.

## Primeiro teste técnico

Nos testes relatados pela equipe, o **Falling Block** ficou visível para jogadores Java e Bedrock. Ainda falta verificar se a entidade intercepta golpes e se acompanha o jogador sem cair, virar bloco ou soltar itens. Comparar com **Block Display**, que não tem hitbox por padrão, caso haja interferência. Validar a aparência pelo Geyser antes de escolher.

Testar a escala vanilla de **0,55** em pé. A altura estimada passa de 1,80 para 0,99 bloco e a largura de 0,60 para 0,33. A diferença de largura pode fazer um golpe na lateral atravessar o disfarce e alcançar uma parede.

**Critério de aceitação:** um golpe válido na área visível do disfarce deve contar uma vez para o jogador escondido e nunca penalizar o procurador. Testar centro, laterais e cantos, com e sem parede atrás, parado e em movimento. Alternar os papéis entre Java e Bedrock. Se necessário, avaliar a mira no servidor contra o volume do disfarce antes de aplicar a penalidade, respeitando alcance e obstáculos.

## Valores propostos para o protótipo

| Parâmetro | Valor inicial |
| --- | --- |
| Participantes | 4 a 24 |
| Preparação | 45 segundos |
| Procura | 5 minutos |
| Mira para copiar | 3 segundos |
| Imobilidade para alinhar | 3 segundos |
| Penalidade por erro | Meio coração |
| Recompensa por encontrar um escondido | Recuperar 1 coração |
| Retorno do procurador após perder toda a vida | 10 segundos |

Comparar a penalidade por erro individual com a perda de vida após uma sequência de erros. Definir um intervalo de proteção contra cobranças repetidas.

## Provocações opcionais

O escondido pode arriscar revelar sua posição para marcar pontos. Testar um intervalo de 30 segundos entre provocações.

| Provocação | Pontos sugeridos |
| --- | ---: |
| Som de galinha | 1 |
| Som de aldeão | 2 |
| Som de explosão | 3 |
| Pequeno fogo de artifício | 5 |
| Revelar a posição por 2 segundos | 10 |

Definir separadamente como a pontuação entra no ranking e quantas fichas a partida concede.

## Integração e encerramento

Começar com Paper, Skript e SkBee. Avaliar a necessidade de código Java após o teste de acertos. Manter as rotinas restritas à arena e aos participantes ativos.

Ao sair, desconectar ou encerrar a rodada, remover o disfarce e restaurar escala, visibilidade, equipamentos e demais estados anteriores. Prever recuperação ao reconectar. Ao fechar a sessão, cancelar as tarefas, liberar a arena e manter as atrações do EtherPark desligadas.
