-- 한장메뉴 Supabase 테이블
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run 을 누르세요.

-- 1) 메뉴판 (수정 링크의 ID로 찾음)
create table if not exists public.menus (
  id text primary key,
  doc jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2) 번역 저장소 (같은 메뉴 이름은 다시 AI를 부르지 않고 재사용)
create table if not exists public.translations (
  key text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);

-- 3) 하루 AI 사용 횟수 (IP는 해시로만 저장)
create table if not exists public.usage (
  ip_hash text not null,
  day date not null,
  count integer not null default 0,
  primary key (ip_hash, day)
);

-- 사용 횟수를 1 올리고 올린 값을 돌려줌 (동시에 요청이 와도 정확하게)
create or replace function public.bump_usage(p_ip text, p_day date)
returns integer
language sql
as $$
  insert into public.usage (ip_hash, day, count)
  values (p_ip, p_day, 1)
  on conflict (ip_hash, day) do update set count = public.usage.count + 1
  returning count;
$$;

-- 보안: 서버(service_role 키)만 접근. 브라우저에서 쓰는 anon 키로는 읽고 쓸 수 없음
alter table public.menus enable row level security;
alter table public.translations enable row level security;
alter table public.usage enable row level security;
revoke execute on function public.bump_usage(text, date) from anon, authenticated;
