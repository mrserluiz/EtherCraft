# Arquitetura administrativa — ZioLabs e Eventos (2026-12-20)

## Decisão aprovada
- **Usuários:** somente gerenciamento de jogadores e permissões.
- **ZioLabs:** ambiente administrativo de homologação e ferramentas da Zio. A **Biblioteca da Zio** (importação de diálogos Markdown) foi movida para esta aba. Os laboratórios devem ser agrupados por domínio e evento; primeiro: `Eventos/Natal2026AmigoSecreto`.
- **Eventos:** área abrangente com subabas próprias para **Gerenciar eventos e artigos** e **Amigo Secreto 2026** (painel oficial: ativação, fase, sorteio e participantes). Novos eventos ganham subabas ou seções internas, sem aumentar as abas principais.
- **Decorações festivas:** controles globais de apresentação visual do site.

## Separação de segurança
O laboratório e o evento oficial não compartilham o fluxo de inscrições nem as recompensas. O laboratório de Natal 2026 usa `zio_gift_debug/v56`; o evento oficial usa `eventos/amigo-secreto-2026`. Todas as áreas administrativas devem verificar o perfil `usuarios/{uid}.role == 'admin'` e as regras do Firestore devem reforçar a autorização.

## Pendência de homologação
O botão **Reiniciar laboratório** ainda apresenta `permission-denied` (HTTP 403) ao tentar atualizar o estado `closed` para `cleaning`. Não editar ou excluir manualmente `zio_gift_debug/v56` até confirmar invalidação de presentes antigos no servidor. O evento oficial só deve ser liberado após validar o reinício, o sorteio, a entrega Java/Bedrock e a proteção contra duplicação.

## Arquivos
- `pages/admin.html` — abas principais, subabas e Biblioteca da Zio.
- `js/admin.js` — controle de navegação e autorização.
- `admin/ZioLabs/Eventos-Natal2026AmigoSecreto/index.html` — entrada autenticada.
- `js/modules/amigo-secreto/lab.js` — laboratório e reset.
- `firestore.rules` — regras de segurança.
