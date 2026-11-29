-- General classroom polls, deliberately separate from the financial voting
-- tables. Votes are only reachable through security-definer RPCs so voter
-- identities are never exposed, even for non-anonymous polls.

create table if not exists public.classroom_polls (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 160),
  description text,
  closes_at timestamptz not null,
  is_anonymous boolean not null default false,
  closed_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint classroom_polls_close_check check (closes_at > created_at)
);

create table if not exists public.classroom_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.classroom_polls(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 120),
  position integer not null default 0,
  unique (poll_id, label)
);

create table if not exists public.classroom_poll_votes (
  poll_id uuid not null references public.classroom_polls(id) on delete cascade,
  option_id uuid not null references public.classroom_poll_options(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (poll_id, voter_id)
);

create index if not exists classroom_polls_class_idx
  on public.classroom_polls (class_id, closes_at desc);
create index if not exists classroom_poll_options_poll_idx
  on public.classroom_poll_options (poll_id, position);
create index if not exists classroom_poll_votes_option_idx
  on public.classroom_poll_votes (option_id);

drop trigger if exists classroom_polls_touch on public.classroom_polls;
create trigger classroom_polls_touch
  before update on public.classroom_polls
  for each row execute function public.touch_updated_at();

create or replace function public.validate_classroom_poll_vote()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.classroom_poll_options o
    where o.id = new.option_id and o.poll_id = new.poll_id
  ) then
    raise exception 'ตัวเลือกไม่ได้อยู่ในโพลนี้';
  end if;
  return new;
end;
$$;

drop trigger if exists classroom_poll_votes_validate on public.classroom_poll_votes;
create trigger classroom_poll_votes_validate
  before insert or update on public.classroom_poll_votes
  for each row execute function public.validate_classroom_poll_vote();

alter table public.classroom_polls enable row level security;
alter table public.classroom_poll_options enable row level security;
alter table public.classroom_poll_votes enable row level security;

revoke all on public.classroom_polls from anon;
revoke all on public.classroom_poll_options from anon;
revoke all on public.classroom_poll_votes from anon;
revoke insert, update, delete on public.classroom_polls from authenticated;
revoke insert, update, delete on public.classroom_poll_options from authenticated;
revoke all on public.classroom_poll_votes from authenticated;
grant select on public.classroom_polls to authenticated;
grant select on public.classroom_poll_options to authenticated;

drop policy if exists classroom_polls_select on public.classroom_polls;
create policy classroom_polls_select on public.classroom_polls
  for select to authenticated
  using (public.is_active_account() and public.can_access_class(class_id));

drop policy if exists classroom_poll_options_select on public.classroom_poll_options;
create policy classroom_poll_options_select on public.classroom_poll_options
  for select to authenticated
  using (
    exists (
      select 1 from public.classroom_polls p
      where p.id = poll_id
        and public.is_active_account()
        and public.can_access_class(p.class_id)
    )
  );

create or replace function public.classroom_poll_create(
  p_class_id uuid,
  p_title text,
  p_description text,
  p_closes_at timestamptz,
  p_is_anonymous boolean,
  p_options text[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_poll_id uuid;
  v_clean text[];
  v_option text;
  v_position integer := 0;
  v_raw_count integer;
  v_distinct_count integer;
begin
  if not public.is_active_account() then
    return jsonb_build_object('ok', false, 'message', 'บัญชีของคุณยังไม่พร้อมใช้งาน');
  end if;

  if not (public.is_admin() or public.teacher_has_class(p_class_id)) then
    return jsonb_build_object('ok', false, 'message', 'คุณไม่มีสิทธิ์สร้างโพลในห้องเรียนนี้');
  end if;

  if char_length(trim(coalesce(p_title, ''))) < 3 then
    return jsonb_build_object('ok', false, 'message', 'ชื่อโพลต้องมีอย่างน้อย 3 ตัวอักษร');
  end if;

  if p_closes_at is null or p_closes_at <= now() then
    return jsonb_build_object('ok', false, 'message', 'กำหนดปิดโพลต้องอยู่ในอนาคต');
  end if;

  select count(*), count(distinct lower(trim(opt)))
    into v_raw_count, v_distinct_count
  from unnest(coalesce(p_options, array[]::text[])) as opt
  where trim(opt) <> '';

  if v_raw_count <> v_distinct_count then
    return jsonb_build_object('ok', false, 'message', 'ตัวเลือกโพลต้องไม่ซ้ำกัน');
  end if;

  if v_raw_count < 2 or v_raw_count > 8 then
    return jsonb_build_object('ok', false, 'message', 'โพลต้องมี 2–8 ตัวเลือก');
  end if;

  select array_agg(trim(opt) order by ord)
    into v_clean
  from unnest(p_options) with ordinality as t(opt, ord)
  where trim(opt) <> '';

  insert into public.classroom_polls
    (class_id, title, description, closes_at, is_anonymous, created_by)
  values
    (p_class_id, trim(p_title), nullif(trim(coalesce(p_description, '')), ''), p_closes_at, coalesce(p_is_anonymous, false), auth.uid())
  returning id into v_poll_id;

  foreach v_option in array v_clean loop
    v_position := v_position + 1;
    insert into public.classroom_poll_options (poll_id, label, position)
    values (v_poll_id, v_option, v_position);
  end loop;

  return jsonb_build_object('ok', true, 'poll_id', v_poll_id);
end;
$$;

create or replace function public.classroom_poll_vote(p_poll uuid, p_option uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_poll public.classroom_polls%rowtype;
begin
  if not public.is_active_account() then
    return jsonb_build_object('ok', false, 'message', 'บัญชีของคุณยังไม่พร้อมใช้งาน');
  end if;

  select * into v_poll from public.classroom_polls where id = p_poll for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', 'ไม่พบโพลนี้');
  end if;

  if not public.can_access_class(v_poll.class_id) then
    return jsonb_build_object('ok', false, 'message', 'คุณไม่มีสิทธิ์โหวตในโพลนี้');
  end if;

  if v_poll.closed_at is not null or v_poll.closes_at <= now() then
    return jsonb_build_object('ok', false, 'message', 'โพลนี้ปิดรับคะแนนแล้ว');
  end if;

  if not exists (
    select 1 from public.classroom_poll_options o
    where o.id = p_option and o.poll_id = p_poll
  ) then
    return jsonb_build_object('ok', false, 'message', 'ตัวเลือกไม่ถูกต้อง');
  end if;

  begin
    insert into public.classroom_poll_votes (poll_id, option_id, voter_id)
    values (p_poll, p_option, auth.uid());
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'message', 'คุณโหวตในโพลนี้แล้ว');
  end;

  return jsonb_build_object('ok', true, 'message', 'บันทึกคะแนนโหวตแล้ว');
end;
$$;

create or replace function public.classroom_poll_results(p_poll uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_poll public.classroom_polls%rowtype;
  v_options jsonb;
  v_total integer;
  v_has_voted boolean;
  v_is_closed boolean;
begin
  select * into v_poll from public.classroom_polls where id = p_poll;
  if not found then
    return jsonb_build_object('ok', false, 'message', 'ไม่พบโพลนี้');
  end if;

  if not public.is_active_account() or not public.can_access_class(v_poll.class_id) then
    return jsonb_build_object('ok', false, 'message', 'คุณไม่มีสิทธิ์ดูโพลนี้');
  end if;

  v_is_closed := v_poll.closed_at is not null or v_poll.closes_at <= now();
  v_has_voted := exists (
    select 1 from public.classroom_poll_votes v
    where v.poll_id = p_poll and v.voter_id = auth.uid()
  );
  select count(*) into v_total from public.classroom_poll_votes where poll_id = p_poll;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'label', o.label,
    'position', o.position,
    'votes', (select count(*) from public.classroom_poll_votes v where v.option_id = o.id)
  ) order by o.position), '[]'::jsonb)
  into v_options
  from public.classroom_poll_options o
  where o.poll_id = p_poll;

  return jsonb_build_object(
    'ok', true,
    'poll', jsonb_build_object(
      'id', v_poll.id,
      'class_id', v_poll.class_id,
      'title', v_poll.title,
      'description', v_poll.description,
      'closes_at', v_poll.closes_at,
      'closed_at', v_poll.closed_at,
      'is_anonymous', v_poll.is_anonymous,
      'is_closed', v_is_closed,
      'created_by', v_poll.created_by
    ),
    'has_voted', v_has_voted,
    'total_votes', v_total,
    'options', v_options
  );
end;
$$;

create or replace function public.classroom_poll_close(p_poll uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_poll public.classroom_polls%rowtype;
begin
  select * into v_poll from public.classroom_polls where id = p_poll for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', 'ไม่พบโพลนี้');
  end if;

  if not (public.is_admin() or v_poll.created_by = auth.uid()) then
    return jsonb_build_object('ok', false, 'message', 'คุณไม่มีสิทธิ์ปิดโพลนี้');
  end if;

  update public.classroom_polls
  set closed_at = coalesce(closed_at, now())
  where id = p_poll;

  return jsonb_build_object('ok', true, 'message', 'ปิดโพลแล้ว');
end;
$$;

revoke all on function public.classroom_poll_create(uuid, text, text, timestamptz, boolean, text[]) from public;
revoke all on function public.classroom_poll_vote(uuid, uuid) from public;
revoke all on function public.classroom_poll_results(uuid) from public;
revoke all on function public.classroom_poll_close(uuid) from public;
grant execute on function public.classroom_poll_create(uuid, text, text, timestamptz, boolean, text[]) to authenticated;
grant execute on function public.classroom_poll_vote(uuid, uuid) to authenticated;
grant execute on function public.classroom_poll_results(uuid) to authenticated;
grant execute on function public.classroom_poll_close(uuid) to authenticated;



