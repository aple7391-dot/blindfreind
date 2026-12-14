-- 관심 장르로 랜덤 연결 짝 찾기
-- 규칙: 내가 고른 장르 수 N개면 max(1, N-2)개 이상 겹쳐야 해요. 두 사람 모두 자기 기준을 넘어야 연결돼요.
--   예) 디자이너·트친·파딱·게임(4개) → 2개 이상 (디자이너·트친만 겹쳐도 OK)
--   한쪽이라도 장르를 안 골랐으면 그쪽 기준은 0 (장르 조건 없음)
alter table public.connection_requests add column if not exists interests text[] not null default '{}';

create or replace function public.genre_need(p_tags text[])
returns int language sql immutable as $$
  select case when coalesce(cardinality(p_tags), 0) = 0 then 0 else greatest(1, cardinality(p_tags) - 2) end;
$$;

create or replace function public.genre_overlap(a text[], b text[])
returns text[] language sql immutable as $$
  select coalesce(array(select unnest(a) intersect select unnest(b)), '{}');
$$;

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
   and cardinality(public.genre_overlap(current.interests, other.interests)) >= public.genre_need(current.interests)
   and cardinality(public.genre_overlap(current.interests, other.interests)) >= public.genre_need(other.interests)
  where current.id = p_request_id and current.status = 'pending'
  order by cardinality(public.genre_overlap(current.interests, other.interests)) desc, other.created_at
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
