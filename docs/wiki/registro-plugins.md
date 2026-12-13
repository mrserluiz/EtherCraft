# Caderno editorial do EtherCraft

Revisão de 13/12/2026. Registro público de trabalho. Não incluir dados de jogadores, segredos ou arquivos de configuração completos.

| Plugin | Fontes e escopo | O que conferir no servidor |
|---|---|---|
| [Theosis](https://github.com/KinkinxD12/Theosis-Releases/wiki) | [Estações de trabalho](https://github.com/KinkinxD12/Theosis-Releases/wiki/Crafting-and-Stations), [gemas](https://github.com/KinkinxD12/Theosis-Releases/wiki/Gems), [raridades](https://github.com/KinkinxD12/Theosis-Releases/wiki/Loot-and-Rarities). Histórico local da 1.1 com modo ARCANE. | Confirmar build ativa, módulos, custos, limites, receitas, nomes traduzidos e remoção em item de teste. |
| [AeternumSeasons](https://github.com/kinkinxd12/aeternum-seasons/wiki) | Calendário, agricultura, migração, eventos e dimensões. Histórico local da 4.7. | Validar duração, eventos ativos, comandos de jogador e exceções por mundo. |
| AeternumCustomPortal | Histórico de testes do EtherCraft. Purgatório com blocos de fungos do Nether e pederneira. Reino Gelado com gelo azul e quartzo arremessado. | Rever portal-types.yaml na próxima atualização e testar ida e volta nas duas edições. Aether em desenvolvimento, fora do catálogo público. |
| BreweryX | Dois textos de taverna preexistentes. | Conferir receitas locais e efeitos. |
| VeinMiner, AutoItemInActionbar, Accessory, CrazyEnchantments, EtherRaceSystem, EtherLove | Fila de revisão. | Comparar cada versão com a configuração local antes de publicar detalhes. |

## Índice de leitura

- [Bebidas no caldeirão](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#caldeirao-da-taverna)
- [Envelhecimento em barril](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#envelhecimento-em-barril)
- [Como ler uma relíquia](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-raridade)
- [Bigorna Arcana](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-bigorna)
- [Como encaixar uma gema](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-gemas)
- [Como subir o grau de uma gema](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-fusao)
- [Núcleo de Encaixe](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-nucleo)
- [Remover uma gema](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-remocao)
- [Cinzel Arcano e ressonância](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-cinzel)
- [Despertar um equipamento](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-despertar)
- [Como obter pó arcano](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-po)
- [Tomos de extração](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#theosis-tomos)
- [Calendário do reino](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-calendario)
- [Plantio de primavera](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-primavera)
- [Cultivo no verão](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-verao)
- [Colheitas de outono](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-outono)
- [A despensa de inverno](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-inverno)
- [Onde procurar animais](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-migracao)
- [Lua de Sangue](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-lua)
- [Onda de calor](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-calor)
- [Frente fria](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-frio)
- [Purgatório](https://mrserluiz.github.io/EtherCraft/pages/wiki/dimensoes.html#heat-realm)
- [Portal do Purgatório](https://mrserluiz.github.io/EtherCraft/pages/wiki/dimensoes.html#portal-purgatorio)
- [Reino Gelado](https://mrserluiz.github.io/EtherCraft/pages/wiki/dimensoes.html#frost-realm)
- [Portal do Reino Gelado](https://mrserluiz.github.io/EtherCraft/pages/wiki/dimensoes.html#portal-gelado)
- [O caminho de volta](https://mrserluiz.github.io/EtherCraft/pages/wiki/dimensoes.html#regresso-portal)

## Caderno rural

Conferido no JAR 4.7 distribuído, em fauna.yml e crops.yml. Os modelos de 5 × 5 são sugestões. Validar os valores ativos no painel e testar com os dois pais sob cobertura. A mensagem antiga de morte no inverno diverge do padrão kill_unsheltered desativado.

- [Como montar um celeiro](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-celeiro)
- [Reprodução no estábulo](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-reproducao)
- [Como construir uma estufa](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-estufa)
- [Plantio fora de época](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-colheita)
- [Descanso dos cavalos](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-cavalos)
- [Produtos do celeiro](https://mrserluiz.github.io/EtherCraft/pages/wiki/mecanicas.html#as-produtos)

Ícones ilustrativos de itens do jogo via [PrismarineJS](https://github.com/PrismarineJS/minecraft-assets/tree/master/data/1.20.2/items).

## Para atualizar

Atualize o JSON em data/wiki e confira a pesquisa e a página do livro. Textos editados no Firestore têm prioridade sobre IDs iguais, exceto os modelos antigos de dimensão. Mantenha IDs estáveis. Diferencie o padrão do autor das regras locais e valide operações irreversíveis com itens descartáveis.
