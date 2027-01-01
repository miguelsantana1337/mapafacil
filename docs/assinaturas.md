# Planos do Mapa Fácil

O Pro custa R$ 9,90 por mês ou R$ 59,90 por ano, inclusive nas renovações. O checkout usa cartão e não oferece período de teste. O acesso gratuito permite três projetos ativos e 50 blocos por mapa. O limite técnico do editor continua em 2.000 blocos e 4.000 conexões. O encerramento do Pro preserva os mapas existentes. O banco bloqueia novos projetos e blocos acima da cota.

## Ativação

1. Prepare um ambiente isolado com Supabase e AbacatePay em modo de teste. As prévias Vercel permanecem em demonstração. Faça backup e aplique a migration de planos antes do código da aplicação. O salvamento agora chama a função transacional replace_map. Para reverter, restaure primeiro a versão anterior do aplicativo.
2. Cadastre dois produtos recorrentes em reais, sem teste grátis, cupons ou alterações de preço. Configure ABACATEPAY_MONTHLY com o ID do produto MONTHLY de 990 centavos e ABACATEPAY_ANNUALLY com o ID do produto ANNUALLY de 5990 centavos.
3. No servidor, defina NEXT_PUBLIC_APP_URL com a origem HTTPS, as variáveis públicas do Supabase, SUPABASE_SECRET_KEY, ABACATEPAY_MODE=test e ABACATEPAY_API_KEY. A chave da API precisa consultar produtos e assinaturas, criar e consultar checkouts de assinatura, excluir checkouts pendentes e gerar links para o portal do cliente.
4. Configure o webhook HTTPS em /api/abacatepay para subscription.completed, subscription.renewed, subscription.payment_failed, subscription.cancelled, checkout.refunded e checkout.disputed. Guarde o segredo em ABACATEPAY_WEBHOOK_SECRET. Standard Webhooks usa o segredo iniciado por whsec_. No modelo legado, configure também ABACATEPAY_LEGACY_PUBLIC_KEY conforme a documentação e proteja os logs de URLs com o parâmetro webhookSecret.
5. Execute supabase/tests/plans.sql somente em ambiente de testes. Rode npm run check e, com o servidor local aberto, CHROME_CHANNEL=chrome node scripts/plans-smoke.mjs. Teste em duas contas a criação, duplicação, troca de blocos e retomada do checkout. Simule os dois ciclos, reenvio de eventos, falha de pagamento, cancelamento e expiração. Confirme que o portal permite cancelar a renovação. Confira os registros de entrega do provedor.
6. Apenas após homologação, configure produtos, chaves e webhook independentes de produção e defina ABACATEPAY_MODE=live. Nunca reutilize o banco de testes. A ausência de credenciais mantém o checkout indisponível.

A URL de retorno não concede acesso. Eventos assinados são associados ao checkout da conta e conferidos na API. Se o provedor não informar o fim do período, a aplicação usa o aniversário mensal ou anual do pagamento em UTC. Falhas de renovação não prolongam o período. Reembolsos e disputas bloqueiam o acesso e exigem conferência da recorrência no provedor.

[Assinaturas](https://docs.abacatepay.com/pages/cobrar/assinaturas) · [Segurança dos webhooks](https://docs.abacatepay.com/pages/notificacoes/seguranca) · [Portal](https://docs.abacatepay.com/pages/customer-portal/create)
