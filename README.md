# Nova Finance

Planilha financeira React preparada para Vercel, Supabase Auth e banco PostgreSQL online.

## Configurar banco e login

1. Crie uma conta em [Supabase](https://supabase.com) e escolha **New project**.
2. Abra **SQL Editor**, crie uma consulta e execute todo o conteúdo de `supabase/schema.sql`.
3. Em **Authentication > Providers > Email**, mantenha o provedor de e-mail ativo e desative a confirmação de e-mail durante a configuração inicial.
4. Em **Authentication > Users > Add user**, crie os usuários, marcando **Auto Confirm User**:
   - `caue@nova-finance.app` — senha `caue123`
   - `lauro@nova-finance.app` — senha `lauro123`
5. Copie `.env.example` para `.env.local`. Em **Project Settings > API**, copie a URL e a chave **anon public** para as variáveis desse arquivo. Nunca exponha a chave `service_role`.

Na planilha, os logins são somente `caue` e `lauro`; o e-mail técnico é gerado internamente.

## Rodar e publicar no Vercel

1. Rode `npm install` e `npm run dev` no computador com Node.js instalado.
2. Envie esta pasta para um repositório GitHub.
3. No [Vercel](https://vercel.com), use **Add New > Project**, importe o repositório e mantenha o preset **Vite**.
4. Em **Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com os mesmos valores do `.env.local`.
5. Clique em **Deploy**.

Receitas, gastos, cartões, contas, categorias, metas, planejamento e configurações ficam no banco online e isolados por usuário pelas políticas RLS do Supabase. As senhas não são armazenadas no navegador.
