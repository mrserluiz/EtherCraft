# Creeper Congelado

## Identificação

- **Nome:** Creeper Congelado
- **Nome interno/ID:** `frozen_creeper`
- **Categoria:** hostil
- **Origem:** criatura própria do EtherCraft
- **Status:** planejamento conceitual

## Biomas e habitat

- **Dimensão:** Frost Realm
- **Bioma principal:** mesmo ambiente de spawn do creeper original; nome oficial do bioma ainda a definir
- **Biomas secundários:** a definir
- **Condições de spawn:** aparecerá normalmente nos locais onde o creeper original poderia surgir
- **Estruturas associadas:** nenhuma definida

## Conceito visual

- **Descrição:** corpo com aparência de neve, mas com textura que lembra pelos, semelhante às cabras. Mantém o formato tradicional do creeper.
- **Elementos distintivos:** possui chifres nas laterais do corpo.
- **Referência visual:** creeper tradicional combinado com neve e características de cabra.
- **Variações:** a definir
- **Tamanho:** semelhante ao creeper original

## Comportamento

- **Temperamento:** hostil
- **Movimentação:** semelhante à do creeper original
- **Interações:** a definir
- **Animações:** animação de aproximação e explosão adaptadas ao congelamento

## Combate

- **Vida:** a definir
- **Dano direto da explosão:** a definir
- **Ataque principal:** explosão semelhante à do creeper original
- **Efeito adicional:** ao explodir, cria no local uma área temporária de congelamento, inspirada na baforada do Dragão Ender
- **Duração do congelamento:** alguns segundos; valor exato a definir
- **Área de efeito:** a definir
- **Blocos:** a explosão destrói blocos como a explosão normal, conforme a configuração definida
- **Resistências e fraquezas:** a definir

## Recompensas

- **Drops comuns:** a definir
- **Drops raros:** a definir
- **Loot de dungeon:** não definido

## Implementação

- **BetterModel:** a definir
- **Modelo base:** Creeper
- **Texturas Java/Bedrock:** a criar
- **Compatibilidade Geyser:** validar efeito visual e área de congelamento no Bedrock
- **Plugin/datapack responsável:** a definir
- **Efeito de congelamento:** avaliar uso de baforada do Dragão Ender ou sistema próprio temporário

## Questionário e decisões

### Resposta 1 — Conceito visual, spawn e explosão

- O corpo lembrará neve, mas terá aparência de pelos, semelhante às cabras.
- O formato continuará sendo o do creeper normal.
- Terá chifres nas laterais do corpo.
- Surgirá normalmente nos locais onde o creeper original aparece.
- Ao explodir, além de destruir blocos, aplicará congelamento no local.
- O congelamento será inspirado na baforada do Dragão Ender e desaparecerá depois de alguns segundos.


### Resposta 2 — Funcionamento do congelamento

- A explosão terá efeito visual de congelamento.
- Criará uma nuvem de baforada congelante no local.
- Aplicará o efeito de congelamento já existente na versão 26.4.
- Jogadores e mobs normais dentro da área serão afetados.
- Criaturas naturalmente geladas do Reino Gelado serão imunes.
- Não haverá transformação de água, neve ou outros blocos próximos.


### Resposta 3 — Intensidade da explosão

- A explosão terá força e dano equivalentes aos do creeper normal.
- O Creeper Congelado não terá uma explosão apenas de congelamento.
- O resultado será: dano normal da explosão + efeito de congelamento.


### Resposta 4 — Drops

- **Pólvora:** 100%, mantendo o drop do creeper normal.
- **Fragmento de gelo / bolas de neve:** 50%.
- **Pelo congelado:** descartado; não será utilizado.
- **Chifre:** 15%, usando o mesmo chifre das cabras para permitir reutilização.
- **Item exclusivo:** não terá.
- **Novas bolas de gelo da versão 26.4:** 25%.


### Resposta 6 — Atributos

O Creeper Congelado manterá integralmente os atributos do creeper normal:

- mesma vida;
- mesmo dano;
- mesma velocidade;
- mesma dificuldade e comportamento de ameaça.

As diferenças ficam restritas à aparência, aos chifres, aos drops adicionais e ao efeito de congelamento após a explosão.


### Resposta 7 — Modelo e textura

- Será criado um modelo novo no Blockbench.
- O modelo manterá o formato, a silhueta e as proporções reconhecíveis do creeper normal.
- Os chifres serão elementos modelados próprios.
- A textura e os detalhes de neve/pelos serão desenvolvidos especificamente para o EtherCraft.


### Resposta 8 — Animações

O Creeper Congelado manterá exatamente as animações do creeper normal. Não terá animações extras para pelos, neve ou chifres.


### Resposta 9 — Biomas de spawn

O Creeper Congelado poderá surgir naturalmente em todos os biomas gelados do Frost Realm. Os nomes oficiais desses biomas serão vinculados à ficha quando forem confirmados no gerador da dimensão.


### Resposta 10 — Compatibilidade Bedrock/Geyser

Será utilizada uma abordagem híbrida:

- tentar manter o modelo customizado completo no Java e no Bedrock;
- preparar uma versão simplificada caso o modelo completo apresente problemas;
- reduzir ou adaptar efeitos visuais somente quando necessário;
- validar o comportamento real no Bedrock/Geyser antes de fechar a implementação.

A compatibilidade será definida por testes, e não apenas por suposição técnica.


### Resposta 11 — Nuvem de congelamento

- A nuvem deverá descer até a superfície mais próxima, não permanecendo suspensa no ar.
- O funcionamento será baseado na mecânica da baforada do Dragão Ender.
- A implementação reutilizará esse sistema, alterando a cor, a aparência e o efeito para representar congelamento.
- O efeito deverá funcionar de forma temporária e permanecer concentrado no local da explosão.


### Resposta 12 — Imunidade das criaturas geladas

- Criaturas naturalmente geladas continuam recebendo o dano normal da explosão.
- Elas não recebem o efeito de congelamento, lentidão ou qualquer efeito secundário da nuvem.
- A imunidade se aplica somente ao congelamento, não ao dano físico da explosão.


### Resposta 13 — Duração da nuvem

A nuvem de congelamento permanecerá ativa por **5 segundos**.


### Resposta 14 — Raio da nuvem

A nuvem de congelamento terá o mesmo raio da explosão do creeper original. O Creeper Congelado não terá uma área de efeito maior que a explosão normal.


### Resposta 15 — Aplicação contínua

A nuvem funcionará como a baforada do Dragão Ender:

- enquanto o jogador ou mob permanecer dentro da nuvem, continuará recebendo o efeito e o dano contínuo;
- ao sair da área, o efeito deixa de ser reaplicado e desaparece naturalmente;
- o congelamento não será aplicado apenas uma vez;
- criaturas geladas permanecem imunes ao efeito de congelamento, mas recebem o dano normal da explosão inicial.


### Resposta 16 — Dano contínuo

O dano contínuo da nuvem congelante será igual ao dano da baforada do Dragão Ender. Esse valor será usado como referência inicial e poderá ser validado durante os testes de balanceamento.


### Resposta 17 — Forma e comportamento visual

A nuvem funcionará exatamente como a baforada do Dragão Ender, incluindo:

- comportamento visual equivalente;
- partículas animadas;
- permanência concentrada na área da explosão;
- aplicação contínua enquanto o alvo permanecer dentro da nuvem.

A implementação deverá alterar a aparência para uma versão congelante, mantendo a lógica-base da baforada.


### Resposta 18 — Cor da nuvem

A nuvem congelante terá coloração **branco-azulada**, combinando branco de neve com tons azulados de gelo.


### Resposta 19 — Sons

O Creeper Congelado usará exatamente os mesmos sons do creeper normal, sem sons adicionais de vento, gelo ou estalos.


### Resposta 20 — Nome do efeito

Será utilizado o nome oficial do efeito de congelamento já existente na versão 26.4. Não será criado um efeito duplicado ou com nome personalizado.

## Pendências

- [ ] Definir nome interno/ID
- [ ] Confirmar biomas oficiais
- [ ] Definir vida e dano
- [ ] Definir raio e duração do congelamento
- [ ] Definir drops
- [ ] Criar modelo e textura
- [ ] Validar efeito no Java e Bedrock
