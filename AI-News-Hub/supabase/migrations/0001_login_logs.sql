-- Supabase Postgres migration: login logs only.
-- Application business data stays in Cloudflare D1.

create table if not exists public.login_logs (
  id bigint generated always as identity primary key,
  user_id uuid null references auth.users(id) on delete set null,
  email_hash text null,
  event text not null check (event in ('login_success','login_failed','logout','refresh_failed','token_revoked')),
  provider text not null default 'email',
  ip_hash text null,
  user_agent_hash text null,
  reason text null,
  created_at timestamptz not null default now()
);

create index if not exists ix_login_logs_created_at on public.login_logs (created_at desc);
create index if not exists ix_login_logs_user_created on public.login_logs (user_id, created_at desc);
create index if not exists ix_login_logs_event_created on public.login_logs (event, created_at desc);

alter table public.login_logs enable row level security;
revoke all on public.login_logs from anon, authenticated;
grant select on public.login_logs to authenticated;

drop policy if exists "login_logs_select_own" on public.login_logs;
create policy "login_logs_select_own"
  on public.login_logs for select
  to authenticated
  using (user_id = auth.uid());

-- Service role (used only by the Cloudflare Worker server-side) bypasses RLS.
-- There is intentionally no anon or authenticated insert/update/delete policy.

create or replace function public.cleanup_login_logs(retention_days int default 90)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare removed integer;
begin
  if retention_days < 1 or retention_days > 3650 then
    raise exception 'retention_days out of range';
  end if;
  delete from public.login_logs where created_at < now() - make_interval(days => retention_days);
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.cleanup_login_logs(int) from public, anon, authenticated;
grant execute on function public.cleanup_login_logs(int) to service_role;

-- Optional: enable pg_cron if available on the project and schedule:
-- select cron.schedule('cleanup-login-logs', '15 3 * * *', $$select public.cleanup_login_logs(90)$$);
