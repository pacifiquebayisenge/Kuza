-- Kuza: één rij per gebruiker met het volledige budget als JSON.
-- Plak dit in Supabase → SQL Editor en klik op Run. Je mag het gerust opnieuw uitvoeren.

create table if not exists public.budgets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

comment on table public.budgets is 'Kuza-budget per gebruiker (zelfde vorm als de lokale back-up).';

-- Row level security: iedereen ziet en wijzigt enkel zijn eigen budget.
alter table public.budgets enable row level security;

drop policy if exists "Eigen budget lezen" on public.budgets;
create policy "Eigen budget lezen" on public.budgets
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Eigen budget aanmaken" on public.budgets;
create policy "Eigen budget aanmaken" on public.budgets
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Eigen budget wijzigen" on public.budgets;
create policy "Eigen budget wijzigen" on public.budgets
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Eigen budget verwijderen" on public.budgets;
create policy "Eigen budget verwijderen" on public.budgets
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Niemand anders dan ingelogde gebruikers krijgt toegang.
revoke all on public.budgets from anon;
grant select, insert, update, delete on public.budgets to authenticated;
