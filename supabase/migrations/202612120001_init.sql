create extension if not exists pgcrypto;

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  x_handle text not null unique check (x_handle ~ '^[A-Za-z0-9_]{1,15}$'),
  birth_hash text not null,
  pillars jsonb not null,
  elements jsonb not null,
  mbti text,
  match_mbti boolean not null default false,
  tags text[] not null default '{}',
  match_topics boolean not null default false,
  purpose text not null check (purpose in ('친구', '연애상담 메이트', '덕질 메이트', '그냥 수다')),
  intro text not null default '' check (char_length(intro) <= 40),
  email text not null,
  email_verified boolean not null default false,
  report_count integer not null default 0,
  hidden boolean not null default false,
  access_token_hash text not null,
  verification_token_hash text,
  verification_expires_at timestamptz,
  deletion_token_hash text not null,
  daily_draw_date date,
  daily_draw_count integer not null default 0,
  share_bonus_date date,
  matched_entry_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '90 days')
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.entries(id) on delete cascade,
  target_id uuid not null references public.entries(id) on delete cascade,
  reason text not null check (char_length(reason) between 2 and 300),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_id)
);

create index if not exists entries_queue_idx on public.entries (email_verified, hidden, expires_at, created_at);
create index if not exists entries_deletion_idx on public.entries (expires_at);
create index if not exists reports_target_idx on public.reports (target_id);

alter table public.entries enable row level security;
alter table public.reports enable row level security;
revoke all on public.entries, public.reports from anon, authenticated;

-- Only the trusted daily-rematch Edge Function can invoke the service-role-only cleanup/matching jobs.
create or replace function public.expire_old_entries() returns void language sql security definer set search_path = public as $$
  delete from public.entries where expires_at <= now();
$$;
revoke all on function public.expire_old_entries() from public, anon, authenticated;
grant execute on function public.expire_old_entries() to service_role;

-- Enable pg_cron and pg_net in the Supabase dashboard, then schedule the daily-rematch function
-- with a Vault-held service credential (see README.md). The function performs matching and expiry.

alter table public.entries add column if not exists notification_token_hash text;
alter table public.entries add column if not exists notification_candidate_id uuid references public.entries(id) on delete set null;
alter table public.entries add column if not exists notification_score integer;
alter table public.entries add column if not exists notification_reason text;

create or replace function public.consume_entry_draw(p_entry_id uuid, p_shared_bonus boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare changed_id uuid;
begin
  if p_shared_bonus then
    update public.entries set share_bonus_date = current_date
      where id = p_entry_id and (share_bonus_date is null or share_bonus_date < current_date)
      returning id into changed_id;
  else
    update public.entries
      set daily_draw_count = case when daily_draw_date = current_date then daily_draw_count + 1 else 1 end,
          daily_draw_date = current_date
      where id = p_entry_id and (daily_draw_date is distinct from current_date or daily_draw_count < 1)
      returning id into changed_id;
  end if;
  return changed_id is not null;
end;
$$;
revoke all on function public.consume_entry_draw(uuid, boolean) from public, anon, authenticated;
grant execute on function public.consume_entry_draw(uuid, boolean) to service_role;

create or replace function public.record_entry_match(p_entry_id uuid, p_candidate_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare changed_id uuid;
begin
  update public.entries set matched_entry_ids = array_append(matched_entry_ids, p_candidate_id)
    where id = p_entry_id and p_candidate_id <> all(matched_entry_ids)
    returning id into changed_id;
  return changed_id is not null;
end;
$$;
revoke all on function public.record_entry_match(uuid, uuid) from public, anon, authenticated;
grant execute on function public.record_entry_match(uuid, uuid) to service_role;

create or replace function public.unrecord_entry_match(p_entry_id uuid, p_candidate_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.entries set matched_entry_ids = array_remove(matched_entry_ids, p_candidate_id) where id = p_entry_id;
$$;
revoke all on function public.unrecord_entry_match(uuid, uuid) from public, anon, authenticated;
grant execute on function public.unrecord_entry_match(uuid, uuid) to service_role;

create or replace function public.count_entry_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.entries set report_count = report_count + 1, hidden = (report_count + 1 >= 3) where id = new.target_id;
  return new;
end;
$$;
drop trigger if exists reports_increment_count on public.reports;
revoke all on function public.count_entry_report() from public, anon, authenticated;
grant execute on function public.count_entry_report() to service_role;
create trigger reports_increment_count after insert on public.reports
  for each row execute function public.count_entry_report();
