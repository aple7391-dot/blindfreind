create table if not exists public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('x', 'instagram')),
  social_handle text not null,
  email text not null,
  purpose text not null check (purpose in ('친구', '연애상담 메이트', '덕질 메이트', '랜덤 인맥')),
  birth_hash text not null,
  pillars jsonb not null,
  elements jsonb not null,
  mbti text,
  gender text,
  status text not null default 'pending' check (status in ('pending', 'matched')),
  pair_id uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '90 days'
);
create index if not exists connection_requests_match_idx
  on public.connection_requests (platform, purpose, created_at)
  where status = 'pending';
create index if not exists connection_requests_expiry_idx on public.connection_requests (expires_at);
alter table public.connection_requests enable row level security;
revoke all on public.connection_requests from anon, authenticated;

create or replace function public.pair_pending_connection(p_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  candidate_id uuid;
  pair_key uuid := gen_random_uuid();
begin
  select other.id into candidate_id
  from public.connection_requests current
  join public.connection_requests other
    on other.platform = current.platform
   and other.purpose = current.purpose
   and other.status = 'pending'
   and other.id <> current.id
   and other.expires_at > now()
  where current.id = p_request_id and current.status = 'pending'
  order by other.created_at
  for update of other skip locked
  limit 1;

  if candidate_id is not null then
    update public.connection_requests set status = 'matched', pair_id = pair_key
      where id in (p_request_id, candidate_id);
  end if;
  return candidate_id;
end;
$$;
revoke all on function public.pair_pending_connection(uuid) from public, anon, authenticated;
grant execute on function public.pair_pending_connection(uuid) to service_role;
