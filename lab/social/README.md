# Redes Sociais · Instagram @ethercraft.oficial
30/12/2026 · Desenvolvimento isolado · Sem autorização para produção

## Desenvolvimento
Na cópia da branch, abrir pages/admin.html#redes com o login individual de administrador já existente. A demonstração usa uma imagem JPEG local de até 5 MiB (limite escolhido para o protótipo), uma legenda, um rascunho por vez e histórico volátil. Editar cancela a aprovação. A troca de perfil é fictícia. Recarregar descarta tudo. Não há conexão entre a interface e o Worker nesta fase. A entrada padrão do Worker responde 503.

Executar na raiz com Node 24

    node lab/social/test.mjs
    node lab/social/ui-test.mjs

Teste de contrato com verificação, permissões, reserva e histórico em memória. Oito solicitações, incluindo credencial rejeitada, jogador bloqueado, leitura permitida, revogação, revisão desconhecida e duas reservas concorrentes. Teste de interface com DOM simulado. Não mede layout, autenticação real, concorrência distribuída ou cotas consumidas.

## Capacidade e desenho proposto
- [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) permite 100 mil requisições/dia e 10 ms de CPU por requisição. Medir CPU de validação e consumo compartilhado antes de liberar. Parar na cota sem upgrade.
- [KV Free](https://developers.cloudflare.com/kv/platform/limits/) oferece 1 GB, 100 mil leituras e mil gravações em chaves distintas por dia, até 25 MiB por valor. Avaliar somente para JPEG temporário com chave aleatória, TTL, URL HTTPS assinada de curta duração, sem logs da URL, validada pelo Worker a cada leitura. Verificar disponibilidade antes de criar o contêiner. [Consistência eventual](https://developers.cloudflare.com/kv/concepts/how-kv-works/) impede usá-lo para revogação ou deduplicação. Não assumir que comporta Reels.
- [Firestore](https://firebase.google.com/docs/firestore/quotas) compartilha a franquia do site de 50 mil leituras e 20 mil escritas/dia, 1 GiB. Medir saldo antes dos testes. Manter Hosting, Authentication e regras intactos.
- Validar em cada chamada o ID token Firebase, projeto, assinatura, emissor, validade, UID e [revogação da sessão](https://firebase.google.com/docs/auth/admin/manage-sessions). Ler usuarios/{uid}.role e concessões sociais separadas por UID e operação, sem cache. O próprio usuário pode editar outros campos do perfil. Exigir admin e concessão explícita, negar em falhas. Validar em emulador que clientes inclusive admins não gravam concessões, reservas ou auditoria diretamente. Usar identidade de serviço restrita no backend. Só o responsável delegado gerencia concessões. Nunca confiar em UID, conta ou cargo enviados pela interface.
- Restringir origens e métodos, limitar requisições, validar mídia e fixar ID Instagram autorizado. Guardar chaves e tokens somente no backend em segredos Cloudflare, sem valores no repositório, logs, URLs públicas ou respostas. Planejar rotação e revogação antes de conectar. Sem sessão compartilhada.
- Transação Firestore deve conferir permissão e versão aprovada imutável, reservar uma única vez por conta e revisão e registrar UID, hora de servidor, ação, revisão e resultado. Revalidar antes de cada efeito externo. Nunca chamar Meta dentro da transação. Registrar ID do contêiner e resultado. Em timeout incerto, bloquear reenvio até reconciliação, inclusive após reinício.

## Homologação pendente
1. O titular confirma conta profissional Empresa ou Criador. Em [Meta Apps](https://developers.facebook.com/apps/), criar app de desenvolvimento para EtherCraft, configurar [Instagram Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login) e adicionar a conta gerenciada ao app. Não vincular Página por necessidade desta integração. Confirmar Standard Access para conta própria gerenciada e aceitar convite de teste se solicitado.
2. Preparar Worker de homologação separado. Só após existir o endereço HTTPS, cadastrar callback exato /oauth/instagram/callback. Configurar privacidade, exclusão e desautorização conforme painel. Nunca colar segredos no chat. O titular autoriza diretamente na Meta. [OAuth](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login) com state de uso único vinculado ao administrador e troca do código no servidor. Começar com instagram_business_basic e adicionar instagram_business_content_publish no teste de publicação. Conferir consentimento e ID da conta.
3. Testar leitura somente, jogador, admin sem concessão, revogação com sessão aberta, sessão inválida e falha de consulta. Verificar auditoria e ausência de segredos. Somente após autorização específica da imagem e legenda, [publicar](https://developers.facebook.com/documentation/instagram-platform/content-publishing) um JPEG. Conferir processamento do contêiner, ID e link final. Simular repetição e timeout sem repetir envio real. Uma postagem na conta oficial pode ser pública mesmo em desenvolvimento.

## Produção e expansão bloqueadas
Sem merge, deploy, cobrança ou mudança de regras. Após homologação e nova aprovação, avaliar carrosséis, Reels, publicações e [métricas](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights) com instagram_business_manage_insights, comentários com instagram_business_manage_comments e mensagens com instagram_business_manage_messages. Confirmar escopos concedidos, revisão, webhooks assinados, janelas de resposta e limites específicos antes de cada módulo.
