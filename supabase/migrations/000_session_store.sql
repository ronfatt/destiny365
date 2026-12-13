create table if not exists public.app_sessions(id text primary key,body jsonb not null,revision bigint not null check(revision>0));
alter table public.app_sessions enable row level security;
revoke all on public.app_sessions from public,anon,authenticated;
grant select,insert,update,delete on public.app_sessions to service_role;
