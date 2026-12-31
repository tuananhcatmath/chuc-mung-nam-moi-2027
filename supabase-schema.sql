-- Optional Supabase schema for shared public New Year 2027 wishes & leaderboard.
-- Run this in Supabase SQL Editor after signing in and creating a project.

create table if not exists public.wishes_2027 (
  id bigint generated always as identity primary key,
  sender_name text not null check (char_length(sender_name) between 1 and 40),
  wish_text text not null check (char_length(wish_text) between 1 and 140),
  created_at timestamptz not null default now()
);

create table if not exists public.game_scores_2027 (
  id bigint generated always as identity primary key,
  player_name text not null check (char_length(player_name) between 1 and 40),
  score integer not null check (score >= 0 and score <= 200),
  rank_title text not null,
  created_at timestamptz not null default now()
);

alter table public.wishes_2027 enable row level security;
alter table public.game_scores_2027 enable row level security;

-- Public read access
create policy "Public can read wishes"
  on public.wishes_2027 for select using (true);

create policy "Public can post wishes"
  on public.wishes_2027 for insert with check (true);

create policy "Public can read leaderboard"
  on public.game_scores_2027 for select using (true);

create policy "Public can submit scores"
  on public.game_scores_2027 for insert with check (true);

create index if not exists idx_wishes_created_at on public.wishes_2027 (created_at desc);
create index if not exists idx_scores_top on public.game_scores_2027 (score desc, created_at asc);
