# Avisos de Natal
Use um processo Node 22 confiável fora do GitHub Pages. Publique firestore.rules. Configure Application Default Credentials em ambiente privado, com acesso ao Firestore e envio FCM do projeto ethercraft-378c3. Nunca salve credenciais no site ou repositório.

Na pasta server/natal-push execute `npm install`. Após o jogador se cadastrar pelo botão, feche o app e execute `node index.js --teste UID` com o UID Firebase do testador. Confirme o recebimento no celular e o destino ao tocar. A aceitação pelo FCM não confirma entrega. Para produção mantenha uma instância de `npm start` online. O último aparelho cadastrado em cada conta recebe o aviso. Uma nova inscrição no push substitui o registro anterior. Remova os registros natalPush2026 depois do evento.

Teste manual independente do processo Node: use o botão Copiar token de teste e cole somente no campo de teste de notificação do Firebase Messaging, sem publicar campanha.