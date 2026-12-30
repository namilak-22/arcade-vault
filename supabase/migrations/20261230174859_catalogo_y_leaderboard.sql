-- SPEC 06: catálogo de juegos y puntuaciones.

create table public.games (
  id          text primary key,
  title       text not null,
  short       text not null,
  long        text not null,
  cat         text not null check (cat in ('ARCADE', 'PUZZLE', 'SHOOTER', 'VERSUS')),
  cover       text not null,
  color       text not null check (color in ('cyan', 'magenta', 'yellow', 'green')),
  sort_order  smallint not null unique
);

create table public.scores (
  id          bigint generated always as identity primary key,
  game_id     text not null references public.games (id),
  name        text not null check (char_length(name) between 1 and 10),
  score       integer not null check (score between 0 and 9999999),
  created_at  timestamptz not null default now()
);

create index scores_ranking_idx on public.scores (game_id, score desc, created_at);

create view public.game_stats
with (security_invoker = true)
as
select
  g.id,
  g.title,
  g.short,
  g.long,
  g.cat,
  g.cover,
  g.color,
  g.sort_order,
  max(s.score)          as best,
  count(s.id)::integer  as plays
from public.games g
left join public.scores s on s.game_id = g.id
group by g.id;

alter table public.games enable row level security;
alter table public.scores enable row level security;

create policy "Lectura pública de juegos"
  on public.games for select
  to anon, authenticated
  using (true);

create policy "Lectura pública de puntuaciones"
  on public.scores for select
  to anon, authenticated
  using (true);

-- Los permisos se declaran explícitamente: no se depende de los del proyecto.
revoke all on public.games, public.scores, public.game_stats from anon, authenticated;
revoke all on sequence public.scores_id_seq from anon, authenticated;

grant select on public.games, public.scores, public.game_stats to anon, authenticated;

grant select, insert, update, delete on public.games, public.scores to service_role;
grant select on public.game_stats to service_role;
