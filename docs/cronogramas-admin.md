# Cronogramas do EtherCraft

Abra a área administrativa e selecione **Cronogramas**. A primeira importação usa o JSON privado entregue separadamente. Nenhuma tarefa vai no bundle público. As marcações são compartilhadas entre administradores e acompanhadas em tempo real. Os IDs são estáveis; reimportar não redefine tarefas existentes.

## Publicação

1. Compare as regras Firestore implantadas com `firestore.rules`. Se existirem alterações fora do Git, incorpore somente o bloco `/adminCronogramas/{taskId}` sem desfazer essas alterações.
2. Publique as regras no projeto EtherCraft e, em seguida, publique a compilação do Hosting de acordo com [o procedimento existente](hosting-ethercraft.md). O script de Hosting não atualiza as regras.
3. Acesse `/pages/admin.html#cronogramas` como administrador e importe o arquivo privado. Marque uma tarefa, recarregue, confira em outra sessão de administrador e desmarque. Confirme separadamente que jogador comum não consegue ler nem editar os registros.

Em caso de erro de permissão, deixe o painel bloqueado e confira projeto, regra e conta. Não disponibilize o JSON em `data/` ou em outro caminho público.
