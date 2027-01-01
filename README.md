# Mapa Fácil

Visual Strategy Builder para transformar ideias, processos e jornadas comerciais em mapas visuais claros.

O modo **Funnel** é um construtor visual totalmente editável. Ele documenta a estrutura de aquisição, relacionamento, venda e pós-venda, mas não é um CRM e não gerencia leads ou oportunidades.

## Stack

- Next.js App Router, React e TypeScript
- Tailwind CSS
- React Flow (`@xyflow/react`)
- Zustand e Zod
- Supabase Auth, PostgreSQL, RLS e Storage
- Vercel

## Desenvolvimento

```bash
npm install
cp .env.example .env.local
npm run dev
```

A aplicação abre em `http://localhost:3000`. O canvas demonstrativo está disponível em `/app/projects/demo` mesmo sem Supabase configurado.

## Variáveis

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Não use chaves secretas com prefixo `NEXT_PUBLIC_`. Uma chave secreta server-side só deve ser adicionada quando houver uma operação administrativa concreta que a exija.

## E-mails de autenticação

O Supabase Auth gera os links de uso único. Os arquivos `supabase/templates/confirmation.html` e `supabase/templates/recovery.html` correspondem a **Confirm signup** e **Reset password** em Authentication → Emails. A aplicação usa `/confirmar` e `/nova-senha`. O código no fragmento do link só é enviado ao servidor quando a pessoa confirma a ação. Mantenha o Site URL igual à origem HTTPS do site e publique as rotas antes de ativar os modelos no painel. Os links antigos continuam aceitos pelo callback.

Para ativar o [Resend via SMTP](https://resend.com/docs/send-with-supabase-smtp), valide primeiro um domínio de envio no Resend. Confira os registros DNS indicados para ele. Desative o rastreamento de cliques nos e-mails de autenticação para preservar os links. Use um remetente do domínio verificado com nome **Mapa Fácil**. Em **SMTP Settings** do Supabase, configure `smtp.resend.com`, porta `465`, usuário `resend` e uma chave exclusiva de envio restrita ao domínio como senha. Guarde-a somente no provedor. O endereço de teste do Resend permite apenas o destinatário da própria conta.

No desenvolvimento, use o Supabase local com confirmação de e-mail habilitada, Site URL local e a caixa de testes Mailpit. Para testar, solicite o cadastro e a recuperação em um navegador e abra cada link em outro. Confira o login com a nova senha, a rejeição da senha antiga e a rejeição do link já usado.

## Banco

As migrations ficam em `supabase/migrations/`. A migration SaaS cria:

- profiles e workspace pessoal automático;
- projects, project_nodes e project_edges;
- templates, versões e assets;
- grants mínimos, RLS e funções privadas de autorização;
- bucket privado `project-assets` com policies por workspace.

Aplicar somente no ambiente correto:

```bash
npx supabase db push
```

As prévias da Vercel (`VERCEL_ENV=preview`) funcionam em modo de demonstração e não usam o Supabase. Valide a persistência em um banco local isolado.

## Qualidade

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Ou execute tudo:

```bash
npm run check
```

## Estrutura

- `src/app/` — rotas públicas, autenticação e área privada
- `src/components/editor/` — canvas, biblioteca e propriedades
- `src/features/editor/` — registry, templates e validação
- `src/features/projects/` — criação, carregamento e autosave
- `src/lib/supabase/` — clientes browser/server e renovação de sessão
- `src/stores/` — estado do editor e undo/redo
- `supabase/` — migrations e seed
- `legacy-static/` — versão anterior preservada para referência

## Fluxo Git

`main` é produção. Mudanças entram por branch e pull request, com Preview Deployment e CI antes do merge.

## Editor visual

A demonstração em `/app/projects/demo?template=launch` abre o mapa de lançamento sem exigir conta. A variante `?template=meta-whatsapp` abre um funil. Exporte o JSON para guardar o desenho da demonstração antes de sair.

- Selecione um bloco para editar, conectar, duplicar ou criar um ramo. No celular, toque em **Blocos** para abrir a biblioteca. Toque em **Conectar** e depois no destino para dispensar o arraste.
- Use duplo clique ou F2 para renomear. Ctrl/⌘ + Enter cria um ramo. Ctrl/⌘ + F busca por título ou descrição. No modo de apresentação, use as setas para navegar e Esc para voltar.
- **Organizar** redistribui o desenho em camadas. A ação pode ser desfeita. Selecione vários blocos com Shift para alinhar e distribuir um grupo.
- **Texto** aceita até 60 linhas de 240 caracteres, com recuo para subtópicos. No funil, cada linha vira uma etapa. A organização de parágrafos usa as frases originais e agrupa termos recorrentes no próprio dispositivo. A sugestão generativa é opcional e exige a API LanguageModel com modelo local já disponível em português. Confira o roteiro antes de adicioná-lo ao desenho.
- **Versões** exibe as 50 versões manuais mais recentes e guarda o estado atual antes de restaurar. Na demonstração, o histórico fica apenas na memória. Projetos autenticados utilizam a tabela project_versions.
- O menu de três pontos contém importação, exportação PNG/JSON e impressão em PDF. A imagem inclui os blocos fora da área visível.

Para verificar a demonstração com Playwright e um servidor local já em execução, use `node scripts/editor-smoke.mjs`. A porta padrão é 3000. Para usar o Chrome instalado em outra porta, execute por exemplo `PORT=3199 CHROME_CHANNEL=chrome node scripts/editor-smoke.mjs`. Para testar o endereço da rede local, defina também `EDITOR_HOST` com o IP do servidor. O teste usa janelas de 1440, 768, 390 e 320 pixels e não grava em nenhuma conta.

## Sincronização de mapas pessoais

Entre na mesma conta em ambos os aparelhos. A lista de projetos verifica mudanças a cada 12 segundos e o editor a cada 7,5 segundos, com consultas adicionais ao voltar para a janela ou recuperar a conexão. As consultas automáticas são suspensas em segundo plano. O editor espera o fim da edição para incorporar alterações externas. O zoom e a posição da tela são independentes em cada aparelho.

A gravação usa a revisão do projeto. Quando outro aparelho salva primeiro, o Mapa Fácil oferece guardar a edição local no histórico antes de abrir a versão da nuvem. Também é possível baixar o JSON. Sem conexão, mantenha a aba aberta até o envio ser confirmado. O rascunho pendente fica apenas na memória.

Após aplicar as migrations no Supabase local, execute `supabase/tests/editor-sync.sql` com psql para verificar permissões, concorrência e reversão de gravações incompletas. Para testar a interface com duas sessões, instale Chromium e WebKit com Playwright, inicie a aplicação com o Supabase local e execute `node --env-file=.env.local scripts/editor-sync-smoke.mjs`. O teste exige cadastro local com confirmação automática e recusa um banco remoto.
