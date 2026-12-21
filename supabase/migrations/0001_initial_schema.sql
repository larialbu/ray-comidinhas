-- Migration inicial: Comidinhas da Ray
-- Tabelas: profiles, recipes, weekly_plans, meal_slots, shopping_items, chat_messages

create extension if not exists "pgcrypto";

-- 1. Perfis alimentares
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Ray',
  goal text not null default 'manutencao' check (goal in ('emagrecimento', 'manutencao', 'hipertrofia')),
  daily_kcal_target integer not null default 1900 check (daily_kcal_target > 0),
  daily_protein_target integer not null default 150 check (daily_protein_target > 0),
  weekly_budget_brl numeric(10,2) not null default 250.00 check (weekly_budget_brl >= 0),
  servings_default integer not null default 1 check (servings_default >= 1),
  restrictions jsonb not null default '[]'::jsonb,
  loved_ingredients jsonb not null default '[]'::jsonb,
  avoided_ingredients jsonb not null default '[]'::jsonb,
  kitchen_equipment jsonb not null default '["fogao", "airfryer"]'::jsonb,
  included_meals jsonb not null default '["cafe", "almoco", "jantar"]'::jsonb,
  streak_days integer not null default 0 check (streak_days >= 0),
  updated_at timestamptz not null default now()
);

-- 2. Receitas
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null check (category in ('cafe', 'almoco', 'jantar', 'lanche')),
  prep_time_min integer not null default 15 check (prep_time_min >= 0),
  kcal integer not null default 0 check (kcal >= 0),
  protein_g numeric(8,2) not null default 0,
  carbs_g numeric(8,2) not null default 0,
  fat_g numeric(8,2) not null default 0,
  ingredients jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_recipes_user_id on public.recipes(user_id);

-- 3. Planos semanais
create table if not exists public.weekly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  estimated_food_cost numeric(10,2) not null default 0,
  estimated_checkout_cost numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_weekly_plans_user_week on public.weekly_plans(user_id, week_start desc);

-- 4. Slots de refeições do plano (7 dias)
create table if not exists public.meal_slots (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.weekly_plans(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day_index integer not null check (day_index >= 0 and day_index <= 6),
  slot_date date not null,
  category text not null check (category in ('cafe', 'almoco', 'jantar', 'lanche')),
  status text not null default 'planned' check (status in ('planned', 'done', 'skipped_out'))
);

create index if not exists idx_meal_slots_plan_day on public.meal_slots(plan_id, day_index);
create index if not exists idx_meal_slots_user_id on public.meal_slots(user_id);

-- 5. Itens da lista de compras
create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.weekly_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  aisle text not null default 'Mercearia',
  total_grams numeric(10,2) not null default 0,
  household_measure text not null default '',
  estimated_food_cost numeric(10,2) not null default 0,
  estimated_pack_cost numeric(10,2) not null default 0,
  is_checked boolean not null default false,
  is_manual boolean not null default false
);

create index if not exists idx_shopping_items_plan on public.shopping_items(plan_id);
create index if not exists idx_shopping_items_user_id on public.shopping_items(user_id);

-- 6. Histórico de mensagens do chat
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid references public.weekly_plans(id) on delete set null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_user_created on public.chat_messages(user_id, created_at asc);

-- Habilitar Row Level Security (RLS) em todas as tabelas
alter table public.profiles enable row level security;
alter table public.recipes enable row level security;
alter table public.weekly_plans enable row level security;
alter table public.meal_slots enable row level security;
alter table public.shopping_items enable row level security;
alter table public.chat_messages enable row level security;

-- Políticas RLS: cada usuário acessa apenas seus próprios registros
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "recipes_all_own" on public.recipes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "weekly_plans_all_own" on public.weekly_plans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "meal_slots_all_own" on public.meal_slots for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "shopping_items_all_own" on public.shopping_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "chat_messages_all_own" on public.chat_messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Trigger para criar perfil padrão automaticamente ao cadastrar usuário
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', 'Ray'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
