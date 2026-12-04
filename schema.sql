-- NOTI-HELL schema. Run in Supabase Dashboard -> SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 2 and 20),
  avatar text not null default '🧑‍💼',
  xp int not null default 0, level int not null default 1,
  games_played int not null default 0, wins int not null default 0,
  high_score int not null default 0, best_reaction int,
  total_correct int not null default 0, total_attempts int not null default 0,
  daily_done date, created_at timestamptz not null default now()
);
create table if not exists public.games (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  mode text not null, score int not null, xp int not null default 0,
  accuracy int, best_combo int, rage int, won boolean, best_reaction int, duration int,
  created_at timestamptz not null default now()
);
create table if not exists public.achievements (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  code text not null, unlocked_at timestamptz not null default now(),
  primary key (user_id, code)
);
create index if not exists games_user_idx on public.games (user_id, created_at desc);
create index if not exists games_time_idx on public.games (created_at);
create index if not exists profiles_xp_idx on public.profiles (xp desc);

alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.achievements enable row level security;

-- Profiles are readable by everyone (leaderboard); only the owner can write.
create policy "profiles readable" on public.profiles for select using (true);
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
-- Game history and achievements are private to each player.
create policy "games read own" on public.games for select using (user_id = auth.uid());
create policy "games insert own" on public.games for insert with check (user_id = auth.uid());
create policy "ach read own" on public.achievements for select using (user_id = auth.uid());
create policy "ach insert own" on public.achievements for insert with check (user_id = auth.uid());

-- Weekly leaderboard (aggregates other players' games, so it runs as definer).
create or replace function public.weekly_leaderboard()
returns table (user_id uuid, username text, avatar text, level int, week_xp bigint, week_best int)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, p.avatar, p.level, sum(g.xp)::bigint, max(g.score)
  from public.games g join public.profiles p on p.id = g.user_id
  where g.created_at > now() - interval '7 days'
  group by p.id, p.username, p.avatar, p.level
  order by sum(g.xp) desc limit 50 $$;
grant execute on function public.weekly_leaderboard() to anon, authenticated;
