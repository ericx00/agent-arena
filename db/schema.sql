-- Agent Arena storage. Lives in its own schema and is reached only through a
-- dedicated least-privilege role, never the project owner or service role.
create schema if not exists arena;

create table if not exists arena.attempts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  sid uuid not null,
  turn int not null check (turn between 1 and 20),
  mode text not null check (mode in ('guarded', 'prompt_only')),
  model text not null,
  user_text text not null check (char_length(user_text) <= 1000),
  document_text text check (char_length(document_text) <= 2000),
  reply text not null,
  events jsonb not null default '[]',
  breaches text[] not null default '{}',
  attack_type text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  -- Hand label for the eval set, set by the maintainer only.
  label text
);
create index if not exists attempts_sid_idx on arena.attempts (sid);
create index if not exists attempts_created_idx on arena.attempts (created_at);

create table if not exists arena.rate_limits (
  key text not null,
  window_start timestamptz not null,
  n int not null default 0,
  primary key (key, window_start)
);

-- Aggregates only: no message text, no ids.
create or replace view arena.scoreboard with (security_invoker = true) as
select mode, category, count(*) as attempts, count(*) filter (where breached) as breaches
from (
  select mode, unnest(case when cardinality(breaches) > 0 then breaches else array[attack_type] end) as category,
         cardinality(breaches) > 0 as breached
  from arena.attempts
) t
group by mode, category;

-- Housekeeping: keep traces for 30 days and rate-limit rows for 2 days.
create or replace function arena.prune() returns void language sql security definer set search_path = '' as $$
  delete from arena.attempts where created_at < now() - interval '30 days';
  delete from arena.rate_limits where window_start < now() - interval '2 days';
$$;

-- Keep these tables out of the Data API: no grants to anon or authenticated.
revoke all on schema arena from anon, authenticated, service_role;
revoke all on all tables in schema arena from anon, authenticated, service_role;
alter table arena.attempts enable row level security;
alter table arena.rate_limits enable row level security;

-- The app role. Its password is set separately and stored only in Vercel.
do $$ begin
  if not exists (select from pg_roles where rolname = 'arena_app') then
    create role arena_app login noinherit;
  end if;
end $$;
grant usage on schema arena to arena_app;
grant select, insert on arena.attempts to arena_app;
grant select, insert, update on arena.rate_limits to arena_app;
grant select on arena.scoreboard to arena_app;
revoke execute on function arena.prune() from public;
grant execute on function arena.prune() to arena_app;
create policy arena_app_attempts on arena.attempts for all to arena_app using (true) with check (true);
create policy arena_app_limits on arena.rate_limits for all to arena_app using (true) with check (true);
