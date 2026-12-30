-- SPEC 07: solo los juegos activos forman parte del catálogo.

alter table public.games
  add column active boolean not null default false;

update public.games set active = true where id = 'rocas';

-- `create or replace` conserva los permisos de la vista. `security_invoker`
-- hay que repetirlo para que no se pierda.
create or replace view public.game_stats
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
where g.active
group by g.id;
