# Toupeira das Neves

## Identificação

- **Nome:** Toupeira das Neves
- **Nome interno/ID:** `snow_mole`
- **Categoria:** criatura pacífica
- **Origem:** a definir
- **Status:** planejamento

## Biomas e habitat

- **Dimensão:** Frost Realm
- **Bioma principal:** biomas gelados com neve fofa
- **Biomas secundários:** a definir
- **Condições de spawn:** dentro ou associada a blocos de neve fofa
- **Estruturas associadas:** a definir

## Conceito visual

- **Descrição:** pequena, branca, do tamanho aproximado de um coelho, com pelos, garras e focinho desenvolvido para viver sob a neve.
- **Referência visual:** a definir
- **Variações:** a definir
- **Tamanho:** aproximadamente do tamanho de um coelho

## Comportamento

- **Temperamento:** pacífica
- **Movimentação:** permanece e se desloca dentro de blocos de neve fofa; evita ficar exposta na superfície
- **Interações:** auxilia jogadores que caem em neve fofa, atuando como criatura de resgate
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

### Resposta 1 — Conceito e função

- Será pequena, aproximadamente do tamanho de um coelho.
- Terá coloração branca.
- Possuirá pelos, garras e focinho.
- Será pacífica.
- Viverá dentro de blocos de neve fofa.
- Sua função será ajudar a salvar jogadores que caírem na neve fofa.
- Não deverá permanecer fora da neve fofa por muito tempo.

## Questionário e decisões

As respostas serão registradas aqui em ordem, preservando as decisões aprovadas.


### Resposta 2 — Mecânica de resgate

- Ao detectar um jogador preso na neve fofa, a Toupeira irá até ele.
- Ela pegará o jogador e o colocará temporariamente em um slot/hitbox de montaria exclusivo, ativado somente durante o resgate.
- Em seguida, levará o jogador até a superfície e o colocará sobre um bloco sólido.
- Depois de concluir o resgate, retornará para dentro da neve fofa.
- Poderá ser atraída para fora da neve usando peixe.
- O jogador poderá localizá-la pelo som enquanto ela estiver dentro da neve fofa.


### Resposta 3 — Superfície, condução e terreno

- Se não houver um bloco sólido seguro imediatamente acima, a Toupeira procurará automaticamente o bloco sólido mais próximo.
- Enquanto procura ou quando necessário, poderá permanecer na superfície da neve fofa com o jogador.
- Um novo item será planejado: vara de pesca combinada com um peixe.
- Com esse item, o jogador poderá controlar a Toupeira por cima da neve fofa, usando uma mecânica semelhante à condução de um barco.
- A Toupeira não gosta de andar em terra.
- Em terra, sua velocidade cairá drasticamente, pois suas patas são adaptadas à neve e não ao solo comum, de forma semelhante às limitações de uma tartaruga fora de seu ambiente.


### Resposta 4 — Item de controle

A condução será feita com uma vara de pesca combinada com um peixe vanilla existente. Não será criado um peixe novo apenas para essa função.


### Resposta 5 — Soltura do jogador

- Durante o resgate automático, a Toupeira soltará o jogador assim que alcançar um bloco sólido seguro.
- Quando estiver sendo controlada com a vara de pesca e o peixe, o jogador poderá desmontar manualmente.


### Resposta 6 — Detecção e domesticação funcional

- A Toupeira detectará automaticamente qualquer jogador próximo que esteja na neve fofa.
- Após receber um peixe, ficará disponível para montaria.
- O jogador poderá montá-la e controlá-la usando a vara de pesca combinada com o peixe, que será um novo item de controle.


### Resposta 7 — Comportamento fora da neve

- Fora da neve fofa, a Toupeira ficará extremamente lenta.
- Ela tentará retornar sozinha ao bloco de neve fofa mais próximo.
- Não receberá dano apenas por estar fora da neve.


### Resposta 8 — Reprodução

A Toupeira das Neves poderá se reproduzir usando peixe vanilla como alimento de reprodução.


### Resposta 9 — Sons

- Serão reutilizados sons de animais já existentes no jogo.
- Sons de coelho ou de outro animal vanilla poderão ser combinados e ter o pitch ajustado.
- A escolha final ficará sujeita a estudos e testes de sons.
- Não será criado áudio novo nesta etapa.


### Resposta 10 — Vida e proteção

- A Toupeira terá mais vida do que um coelho, por exercer uma função de resgate.
- Será protegida contra sufocamento e danos causados pela neve fofa.
- Não poderá morrer naturalmente dentro do próprio habitat.


### Resposta 11 — Dano de jogadores

Jogadores poderão atacar a Toupeira das Neves normalmente. Ela não será invulnerável contra dano de jogadores; sua proteção se limita aos perigos naturais da neve fofa.


### Resposta 12 — Defesa e relação com mobs

- Quando ameaçada, a Toupeira fugirá para dentro da neve fofa.
- Permanecerá pacífica e ignorará a presença dos demais mobs hostis.
- O único mob que terá hostilidade específica contra ela será o Esqueleto Errante.
- Não terá ataque próprio; sua defesa será fugir e retornar ao habitat.


### Resposta 13 — Esqueleto Errante

- O Esqueleto Errante atacará a Toupeira normalmente quando estiver ao alcance.
- A Toupeira poderá escapar entrando na neve fofa.
- O Esqueleto Errante não terá capacidade especial de persegui-la ou atacá-la enquanto estiver escondida dentro do bloco.


### Resposta 14 — Filhotes e cuidado materno

- Filhotes gerados na superfície procurarão a neve fofa junto com a mãe.
- Permanecerão algum tempo acompanhando a mãe e crescerão dentro da neve fofa.
- Filhotes criados fora da neve fofa sofrerão dano gradual e morrerão se não forem levados ao habitat adequado.
- A mãe ficará brava e demonstrará preocupação, mas não atacará o jogador.
- Enquanto o filhote estiver fora da neve, a mãe andará de um lado para o outro de forma inquieta e emitirá rosnados.


### Resposta 15 — Aparência do filhote

- O filhote será mais fofo e terá um modelo próprio, seguindo a lógica visual de bebês do Minecraft.
- Será uma versão menor da Toupeira adulta.
- Terá coloração mais clara.
- Terá poucos pelos em comparação com a forma adulta.


### Resposta 16 — Crescimento e sobrevivência

- O filhote crescerá no tempo padrão de filhotes do Minecraft.
- Terá um modelo próprio durante a fase de filhote.
- Precisará permanecer dentro da neve fofa para sobreviver, pois necessita estar gelado.
- Fora da neve fofa, sofrerá dano gradual conforme definido na mecânica dos filhotes.


### Correção — Resistência fora da neve

- Apenas os filhotes sofrerão dano gradual quando estiverem fora da neve fofa.
- A Toupeira adulta terá resistência suficiente para sobreviver fora da neve.
- Mesmo adulta, continuará extremamente lenta em terra e tentará retornar ao habitat.


### Resposta 17 — Spawn natural

A Toupeira das Neves nascerá naturalmente dentro de blocos de neve fofa. Ela não dependerá de ninhos ou estruturas especiais para aparecer.


### Resposta 18 — Densidade e movimentação na neve

- O tamanho dos grupos será dinâmico, variando de 1 a 5 Toupeiras.
- A quantidade dependerá do volume e da continuidade dos blocos de neve fofa disponíveis.
- Áreas maiores e conectadas poderão sustentar grupos maiores.
- As Toupeiras poderão nadar e realizar escavações através da neve fofa.
- O spawn deverá considerar o espaço de neve disponível para evitar superpopulação.


### Resposta 19 — Travessia da neve

- A Toupeira atravessará e nadará pela neve fofa sem alterar ou remover os blocos.
- Essa capacidade será exclusiva da criatura.
- Jogadores continuarão sujeitos à mecânica normal da neve fofa e não poderão atravessá-la dessa forma.


### Resposta 20 — Visibilidade e semi-domesticação

- A Toupeira permanecerá dentro da neve fofa, mas poderá ser vista por um jogador que entre nesse bloco.
- Ao detectar um jogador preso, tentará removê-lo da neve por instinto de resgate.
- Poderá ser atraída com peixe e receber uma forma de semi-domesticação funcional.
- Não será domesticada naturalmente como um animal tradicional.
- Mesmo sem domesticação completa, o jogador poderá montá-la e atravessar áreas de neve fofa.
- A montaria funcionará de maneira semelhante a um barco ou ao lavagante do Nether.


### Resposta 21 — Controle da montaria

O controle será igual ao de um porco ou lavagante:

- o jogador monta na Toupeira;
- utiliza a vara de pesca combinada com peixe;
- direciona a criatura pela ferramenta de controle;
- a Toupeira atravessa a neve fofa como uma montaria adaptada ao ambiente.


### Resposta 22 — Velocidade e profundidade da montaria

- A Toupeira será mais rápida que um barco enquanto estiver sendo montada.
- A montaria funcionará somente acima da neve fofa.
- Ela não mergulhará na neve junto com o jogador.
- O comportamento será semelhante ao do lavagante nesse aspecto: permanece na superfície durante a condução.


### Resposta 23 — Alimentação e crescimento

- O peixe vanilla servirá para reprodução, controle da montaria e atração de Toupeiras selvagens.
- Bolas de Gelo da 26.4 poderão ser dadas aos filhotes para acelerar o crescimento.
- As Bolas de Gelo da 26.4 também impedirão que o filhote morra enquanto estiver fora da neve fofa.
- Um dente-de-leão dourado dado a um filhote fará com que ele seja considerado adulto imediatamente.
- Após usar o dente-de-leão dourado, o filhote manterá o modelo visual de bebê até que a atualização visual de crescimento seja aplicada.


### Correção — Dente-de-leão dourado

- O filhote que receber dente-de-leão dourado será considerado adulto pela lógica do jogo.
- O modelo de bebê permanecerá permanentemente, mesmo com o estado adulto.
- Esse filhote perderá exclusivamente o dano por permanecer fora da neve fofa.
- Os demais filhotes continuarão sofrendo dano fora da neve e dependerão dela para sobreviver.


### Resposta 25 — Pedras de gelo

As Bolas de Gelo da 26.4 serão representadas por um item vanilla existente. Não será criado um item novo pelo CraftEngine para essa função.


### Correção — Item oficial da versão 26.4

O item usado nos filhotes será a **Bola de Gelo (Ice Ball)**, adicionada na versão 26.4. Ela será reutilizada como item vanilla para acelerar o crescimento e proteger filhotes fora da neve fofa, sem criar um item novo no CraftEngine.


### Resposta 27 — Som dentro da neve

- O som da Toupeira será ouvido apenas a curta distância.
- O som poderá variar conforme a profundidade da neve fofa em que ela estiver.
- A variação ajudará a indicar a proximidade da criatura sem revelar sua localização de muito longe.


### Resposta 28 — Animações

A Toupeira terá:

- animação de andar;
- animação de nadar/escavar pela neve;
- animação parada;
- animação de montaria.

O resgate não terá uma animação exclusiva. A criatura reutilizará as animações de natação e caminhada, enquanto o jogador será colocado simplesmente sobre as costas da Toupeira.


### Resposta 29 — Drops

- A Toupeira não terá drops comuns ou materiais derivados do corpo.
- Poderá deixar a **Bola de Gelo da 26.4** como drop.
- Peixe não será drop, mantendo sua função exclusiva de atração, reprodução e controle.


### Correção — Drops adicionais

- Peixe será um drop da Toupeira das Neves.
- Também poderá deixar couro de coelho renomeado para **Couro Nevado**.
- A Bola de Gelo da 26.4 permanece como drop planejado.


### Resposta 30 — Chances dos drops

- **Peixe:** 80%.
- **Couro Nevado:** 60%.
- **Bola de Gelo da 26.4:** 30%.


### Resposta 31 — Função do Couro Nevado

O **Couro Nevado** terá exatamente as mesmas funções do couro de coelho vanilla. A alteração será apenas de nome e identidade visual.


### Resposta 33 — Compatibilidade Java/Bedrock

A Toupeira será validada completamente nas duas plataformas antes da finalização, incluindo:

- modelo e textura;
- travessia da neve fofa;
- resgate de jogadores;
- montaria e controle com vara de peixe;
- sons;
- comportamento dos filhotes;
- drops e itens relacionados.

A ficha só será marcada como finalizada depois dos testes Java e Bedrock/Geyser.

## Pendências

- [ ] Definir conceito final
- [ ] Definir bioma
- [ ] Definir comportamento
- [ ] Definir drops
- [ ] Validar implementação
