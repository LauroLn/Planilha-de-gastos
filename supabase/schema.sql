-- Execute este arquivo no SQL Editor do seu projeto Supabase.
-- Cada usuário autenticado só pode acessar a própria planilha.
create table if not exists public.finance_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.finance_states enable row level security;

drop policy if exists "Users read their own finance state" on public.finance_states;
create policy "Users read their own finance state"
  on public.finance_states for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users create their own finance state" on public.finance_states;
create policy "Users create their own finance state"
  on public.finance_states for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own finance state" on public.finance_states;
create policy "Users update their own finance state"
  on public.finance_states for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
