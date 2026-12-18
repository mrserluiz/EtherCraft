# Amigo Secreto 2026 — regras Firestore
Adicionar os blocos abaixo **dentro** de match /databases/{database}/documents nas regras atuais do projeto ethercraft-378c3. Não substituir as regras existentes. Verificar se não existem matches abrangentes que concedam acesso adicional (as permissões são OR). Confirmar que usuários comuns não podem alterar seu próprio role. Testar no simulador antes de publicar.

```
match /eventos/amigo-secreto-2026 {
  function adminEvento() {
    return request.auth != null && get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.role == 'admin';
  }
  allow get: if true;
  allow create, update: if adminEvento();
  match /participantes/{uid} {
    function dono() { return request.auth != null && request.auth.uid == uid; }
    function evento() { return get(/databases/$(database)/documents/eventos/amigo-secreto-2026).data; }
    allow get: if dono() || adminEvento();
    allow list: if adminEvento();
    allow create: if dono() && evento().ativo == true && evento().fase == 'inscricoes'
      && request.resource.data.keys().hasOnly(['nick','finalizado','inscritoEm'])
      && request.resource.data.keys().hasAll(['nick','finalizado','inscritoEm'])
      && request.resource.data.nick is string && request.resource.data.nick.size() > 0
      && request.resource.data.nick == get(/databases/$(database)/documents/usuarios/$(uid)).data.minecraftNick
      && request.resource.data.finalizado == false && request.resource.data.inscritoEm == request.time;
    allow update: if adminEvento() || (dono() && evento().ativo == true && evento().fase == 'presentes'
      && resource.data.sorteadoUid is string && resource.data.finalizado == false
      && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['escolha','item','mensagem','finalizado'])
      && request.resource.data.finalizado == true
      && request.resource.data.escolha in ['CAPACETE','PEITORAL','CALÇA','BOTA','ESPADA','PICARETA','LANÇA','MARTELO']
      && request.resource.data.item is string && request.resource.data.item.size() > 0 && request.resource.data.item.size() <= 64
      && request.resource.data.mensagem is string && request.resource.data.mensagem.size() > 0 && request.resource.data.mensagem.size() <= 500);
  }
}
```

Evento desativado quando documento ausente. Fluxo: ativar inscrições, fechar inscrições na fase sorteio, realizar sorteio definitivo, presentes, encerrado. Sorteio em ciclo aleatório sem autosorteio nem duplicação, até 499 inscritos (limite adicional de tamanho de transação pode aplicar). Não reabrir inscrições durante sorteio; usar uma única sessão administrativa. Não há entrega automática no Minecraft. Testar duas contas, acesso anônimo, usuário comum, administrador, evento desativado, sorteio concorrente e finalização. Regras ainda não publicadas pelo assistente.
