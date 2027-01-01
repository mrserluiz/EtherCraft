# Pinguim

## Identificação

- **Nome:** Pinguim
- **Nome interno/ID:** `penguin`
- **Categoria:** criatura pacífica
- **Origem:** modelo comunitário oferecido à comunidade, com créditos preservados
- **Status:** planejamento

## Biomas e habitat

- **Dimensão:** Frost Realm
- **Bioma principal:** a definir
- **Biomas secundários:** a definir
- **Condições de spawn:** a definir; deverá considerar áreas geladas adequadas para grupos
- **Estruturas associadas:** a definir

## Conceito visual

- **Descrição:** a definir
- **Referência visual:** modelo comunitário de pinguim, utilizado com créditos
- **Variações:** a definir
- **Tamanho:** a definir

## Comportamento

- **Temperamento:** pacífico
- **Movimentação:** nada e desliza no gelo
- **Interações:** vive em grupos; função especial ainda a definir
- **Animações:** a definir

## Combate

- **Vida:** a definir
- **Dano:** a definir
- **Ataques e habilidades:** a definir
- **Resistências e fraquezas:** a definir

## Recompensas

- **Drops comuns:** a definir
- **Drops raros:** a definir
- **Loot de dungeon:** a definir

## Implementação

- **BetterModel:** a definir
- **Modelo base:** a definir
- **Texturas Java/Bedrock:** a definir
- **Compatibilidade Geyser:** a definir
- **Plugin/datapack responsável:** a definir

### Resposta 1 — Conceito e mecânicas-base

- Será uma criatura pacífica.
- Viverá em grupos.
- Poderá nadar.
- Poderá deslizar no gelo.
- Sua função especial ainda será definida.
- O modelo comunitário oferecido como presente para a comunidade será utilizado, com os devidos créditos.
- Suas mecânicas serão aproveitadas e adaptadas conforme a compatibilidade com o EtherCraft.

## Questionário e decisões

As respostas serão registradas aqui em ordem, preservando as decisões aprovadas.


### Resposta 2 — Habitat

Os pinguins aparecerão em:

- praias congeladas;
- lagos congelados;
- oceanos congelados.

O spawn deverá priorizar regiões com água e gelo, permitindo que eles nadem e deslizem naturalmente.


### Resposta 3 — Tamanho dos grupos

- Os pinguins nascerão em grupos de 3 a 6 indivíduos.
- O sistema deverá controlar a densidade de spawn para evitar superpopulação e impacto de desempenho/lag.


### Resposta 4 — Natação e mergulho

- Os pinguins nadarão muito mais rápido que o jogador.
- Poderão mergulhar e permanecer algum tempo debaixo d’água.
- Após o mergulho, retornarão automaticamente para uma área de gelo ou superfície adequada.


### Resposta 5 — Deslizamento no gelo

- Os pinguins deslizarão naturalmente sobre gelo e gelo compacto.
- O deslizamento será usado como comportamento de brincadeira.
- Também será usado para fugir rapidamente quando forem ameaçados.
- A velocidade e a distância do deslizamento serão validadas durante os testes.


### Resposta 6 — Alimentação

- Os pinguins se alimentarão de peixes vanilla.
- O peixe também será usado para reprodução.
- O peixe poderá atrair pinguins selvagens.


### Resposta 7 — Reprodução e proteção do ovo

- Dois pinguins alimentados com peixe poderão se reproduzir.
- A reprodução gerará um ovo.
- Os pinguins permanecerão sobre o ovo para protegê-lo.
- A hitbox dos pinguins atravessará o ovo, permitindo que fiquem posicionados sobre ele.
- Jogadores e monstros poderão colidir com o ovo e quebrá-lo, seguindo uma lógica semelhante à dos ovos de tartaruga.
- Pinguins que presenciarem um jogador quebrando o ovo ficarão agressivos contra esse jogador.


### Resposta 8 — Chocagem do ovo

- O ovo chocará após um tempo normal, seguindo uma lógica semelhante à do ovo de tartaruga.
- A incubação será mais rápida quando o ovo estiver sobre gelo.
- O tipo de gelo e o multiplicador de velocidade serão definidos nos testes.


### Resposta 9 — Filhote

- O filhote seguirá os pais.
- Será protegido pelo grupo.
- Poderá nadar e deslizar desde pequeno.
- Crescerá no tempo padrão dos filhotes do Minecraft.


### Resposta 10 — Defesa do grupo

- Todo o grupo próximo poderá reagir quando um ovo, filhote ou membro do grupo for atacado.
- Os pinguins não ameaçarão nem atacarão jogadores sem motivo.
- A agressividade será ativada apenas após ataque direto ou quebra de ovo presenciada.
- Depois de alguns segundos, o grupo retornará ao comportamento pacífico.


### Resposta 11 — Mobs hostis

- Fugirão deslizando pelo gelo quando ameaçados.
- Poderão entrar na água e nadar para longe.
- Protegerão ovos e filhotes contra mobs que se aproximarem.
- Ignorarão mobs hostis que estejam distantes e não representem perigo imediato.


### Resposta 12 — Sons

As opções de som permanecem abertas para validação:

- reutilizar sons vanilla de animais;
- usar sons de criaturas aquáticas com pitch alterado;
- combinar sons existentes para criar identidade própria;
- usar áudio do modelo comunitário, caso tenha sido fornecido e seja compatível com a licença.

A decisão final será tomada após estudos e testes sonoros.


### Resposta 13 — Drops

O Pinguim adulto poderá deixar:

- peixe;
- bolas de neve;
- penas.

Todos serão itens vanilla existentes, sem criação de materiais novos para os drops.


### Resposta 14 — Chances dos drops

- **Peixe:** 80%.
- **Bolas de neve:** 50%.
- **Penas:** 80%.


### Resposta 16 — Validação do modelo comunitário

O modelo será validado assim que for recebido. Antes disso, nenhuma alteração será definida. Serão avaliados:

- textura;
- escala;
- pivôs;
- animações;
- compatibilidade com BetterModel;
- compatibilidade Java/Bedrock/Geyser.

Após a análise, decidiremos se será usado exatamente como recebido ou se precisará de ajustes.


### Resposta 17 — Relação com o jogador

- Sem interação, os pinguins normalmente ignorarão os jogadores.
- Poderão se aproximar por curiosidade.
- Seguirão jogadores que estejam segurando peixe.
- Não fugirão automaticamente apenas pela aproximação do jogador.


### Resposta 18 — Comportamento do modelo

A interação com peixe ficará pendente até recebermos o modelo comunitário. Primeiro será validado o comportamento já incluído nele; depois decidiremos se o peixe servirá para alimentação, atração, reprodução ou confiança.

## Pendências

- [ ] Definir conceito final
- [ ] Definir bioma
- [ ] Definir comportamento
- [ ] Definir drops
- [ ] Validar implementação
