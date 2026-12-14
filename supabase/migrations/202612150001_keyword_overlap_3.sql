-- 12/14 사용자 결정: "키워드가 3개 이상 겹치는 사람을 메일로 알려드려요"
-- 키워드 = 관심 장르 + 찾는 사이. 내 키워드가 3개 미만이면 내 키워드 수만큼 겹치면 돼요 (0개면 조건 없음).
create or replace function public.genre_need(p_tags text[])
returns int language sql immutable as $$
  select least(3, coalesce(cardinality(p_tags), 0));
$$;
