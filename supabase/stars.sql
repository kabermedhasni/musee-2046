-- The visitors' sky. Run once in the Supabase SQL editor.
-- Only the site's server touches this table, with the secret key: RLS is on and there is no policy,
-- so the public (anon) key can neither read nor write it.

create table public.stars (
  id uuid primary key default gen_random_uuid(),
  hope text not null check (char_length(hope) between 3 and 140),
  title text not null check (char_length(title) <= 32),
  label text not null check (char_length(label) <= 320),
  remembered integer not null default 0,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  hidden boolean not null default false -- tick it in the Table editor to take a star down
);
alter table public.stars enable row level security;
-- Newer projects grant nothing by default: the server's secret key (service_role) needs these. anon gets nothing.
grant select, insert, update on public.stars to service_role;

-- "Je m'en souviens": one atomic increment.
create function public.remember_star(star_id uuid) returns void
language sql security invoker set search_path = '' as $$
  update public.stars set remembered = remembered + 1, last_seen = now() where id = star_id and not hidden;
$$;
revoke execute on function public.remember_star(uuid) from public, anon, authenticated;
grant execute on function public.remember_star(uuid) to service_role;
