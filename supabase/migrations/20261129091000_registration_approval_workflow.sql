-- Student registration approval workflow.
-- Reuses profiles/classes/notifications/activity_logs. Pending applicants are
-- kept out of classroom data until an Admin or the homeroom teacher approves.

do $$
begin
  create type public.registration_status as enum ('pending', 'approved', 'rejected');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.registration_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  applicant_name text not null,
  applicant_email text not null,
  requested_class_id uuid references public.classes(id) on delete set null,
  requested_class_name text,
  status public.registration_status not null default 'pending',
  decided_by uuid references public.profiles(id) on delete set null,
  decided_by_name text,
  decided_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint registration_requests_rejection_reason_check check (
    status <> 'rejected'::public.registration_status
    or (rejection_reason is not null and char_length(btrim(rejection_reason)) between 3 and 500)
  ),
  constraint registration_requests_decision_check check (
    (
      status = 'pending'::public.registration_status
      and decided_at is null
      and decided_by is null
      and decided_by_name is null
      and rejection_reason is null
    )
    or (
      status in ('approved'::public.registration_status, 'rejected'::public.registration_status)
      and decided_at is not null
    )
  )
);

comment on table public.registration_requests is
  'คำขอลงทะเบียนนักเรียน — เป็นทั้งคิวรออนุมัติและประวัติการตัดสินใจแบบ append-only จาก client';
comment on column public.registration_requests.profile_id is
  'โปรไฟล์ผู้สมัคร; เป็น null ได้เมื่อลบบัญชี แต่ snapshot ด้านล่างยังคงประวัติไว้';
comment on column public.registration_requests.requested_class_id is
  'ห้องที่ผู้สมัครขอเข้าเรียน ใช้ตรวจสิทธิ์ครูประจำชั้นที่ฐานข้อมูล ไม่รับค่าจาก client ในขั้นอนุมัติ';
comment on column public.registration_requests.decided_by_name is
  'ชื่อผู้อนุมัติ ณ เวลาตัดสินใจ เก็บไว้แม้บัญชีผู้อนุมัติถูกลบ';

create index if not exists registration_requests_status_created_idx
  on public.registration_requests (status, created_at desc);
create index if not exists registration_requests_class_idx
  on public.registration_requests (requested_class_id, created_at desc);

drop trigger if exists registration_requests_touch_updated_at on public.registration_requests;
create trigger registration_requests_touch_updated_at
  before update on public.registration_requests
  for each row execute function public.touch_updated_at();

alter table public.registration_requests enable row level security;

drop policy if exists registration_requests_select on public.registration_requests;
create policy registration_requests_select
  on public.registration_requests for select
  to authenticated
  using (
    public.is_admin()
    or profile_id = auth.uid()
    or (
      public.current_role_name() = 'teacher'::public.user_role
      and requested_class_id is not null
      and exists (
        select 1
        from public.classes c
        where c.id = requested_class_id
          and c.homeroom_teacher_id = auth.uid()
      )
    )
  );

-- Approval history is read-only for clients. Every write goes through the
-- review_registration() SECURITY DEFINER function below.
grant select on public.registration_requests to authenticated;
revoke insert, update, delete on public.registration_requests from authenticated, anon;
grant select, insert, update, delete on public.registration_requests to service_role;

-- Hardened helpers: every role/class decision now requires an active account.
create or replace function public.current_account_status()
returns public.account_status
language sql
stable
security definer
set search_path to 'public'
as $function$
  select status from public.profiles where id = auth.uid() limit 1;
$function$;

create or replace function public.is_active_account()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select coalesce((select status = 'active' from public.profiles where id = auth.uid() limit 1), false);
$function$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select coalesce(
    (select role = 'admin' and status = 'active' from public.profiles where id = auth.uid() limit 1),
    false
  );
$function$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select coalesce(
    (select role in ('admin', 'teacher') and status = 'active' from public.profiles where id = auth.uid() limit 1),
    false
  );
$function$;

create or replace function public.my_class_id()
returns uuid
language sql
stable
security definer
set search_path to 'public'
as $function$
  select class_id from public.profiles where id = auth.uid() and status = 'active' limit 1;
$function$;

create or replace function public.current_role_name()
returns public.user_role
language sql
stable
security definer
set search_path to 'public'
as $function$
  select role from public.profiles where id = auth.uid() and status = 'active' limit 1;
$function$;

create or replace function public.teacher_has_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select public.is_active_account()
    and exists (
      select 1
      from public.profiles me
      where me.id = auth.uid()
        and me.role in ('admin', 'teacher')
        and me.status = 'active'
    )
    and (
      exists (select 1 from public.classes c where c.id = p_class_id and c.homeroom_teacher_id = auth.uid())
      or exists (select 1 from public.subjects s where s.class_id = p_class_id and s.teacher_id = auth.uid())
    );
$function$;

create or replace function public.can_access_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select public.is_admin()
      or p_class_id = public.my_class_id()
      or public.teacher_has_class(p_class_id);
$function$;


create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_review boolean := coalesce(current_setting('app.registration_review', true), '') = 'on';
begin
  -- service role / migration context (no end-user JWT) is trusted
  if auth.uid() is null then
    return new;
  end if;

  -- Only review_registration() sets this transaction-local flag.
  if v_review then
    return new;
  end if;

  if old.status = 'pending' and new.status is distinct from old.status then
    raise exception 'บัญชีที่รออนุมัติต้องดำเนินการผ่านหน้าคำขอลงทะเบียน';
  end if;

  if old.status = 'inactive'
     and new.status = 'active'
     and exists (
       select 1
       from public.registration_requests r
       where r.profile_id = old.id
         and r.status in ('pending', 'rejected')
     ) then
    raise exception 'ไม่สามารถเปิดใช้งานบัญชีที่คำขอลงทะเบียนยังไม่ได้รับการอนุมัติ';
  end if;

  if not public.is_admin() then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.class_id is distinct from old.class_id
       or new.email is distinct from old.email then
      raise exception 'คุณไม่มีสิทธิ์แก้ไขข้อมูลบทบาท สถานะ หรือห้องเรียน';
    end if;
  end if;
  return new;
end $function$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_role public.user_role := 'student';
  v_status public.account_status := 'pending';
  v_name text;
  v_requested_text text;
  v_requested_class_id uuid;
  v_requested_class_name text;
  v_request_id uuid;
  v_provisioned boolean := false;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'ผู้ใช้ใหม่'
  );

  if not exists (select 1 from public.profiles) then
    -- First account bootstraps the installation and must stay usable.
    v_role := 'admin';
    v_status := 'active';
  else
    v_provisioned := coalesce(new.raw_app_meta_data->>'provisioned_by', '') = 'admin';

    if v_provisioned then
      -- app_metadata can only be written with the service role.
      v_status := 'active';
      if new.raw_app_meta_data->>'role' in ('admin', 'teacher', 'student') then
        v_role := (new.raw_app_meta_data->>'role')::public.user_role;
      end if;
      v_requested_text := nullif(new.raw_app_meta_data->>'class_id', '');
    else
      v_role := 'student';
      v_status := 'pending';
      v_requested_text := nullif(new.raw_user_meta_data->>'requested_class_id', '');
    end if;
  end if;

  if v_requested_text is not null then
    begin
      v_requested_class_id := v_requested_text::uuid;
    exception
      when others then v_requested_class_id := null;
    end;

    if v_requested_class_id is not null then
      select c.name into v_requested_class_name
      from public.classes c
      where c.id = v_requested_class_id;

      if not found then
        v_requested_class_id := null;
        v_requested_class_name := null;
      end if;
    end if;
  end if;

  insert into public.profiles (id, email, full_name, role, status, class_id)
  values (
    new.id,
    coalesce(new.email, ''),
    v_name,
    v_role,
    v_status,
    case when v_status = 'active' then v_requested_class_id else null end
  )
  on conflict (id) do nothing;

  if found and v_status = 'pending' then
    insert into public.registration_requests (
      profile_id,
      applicant_name,
      applicant_email,
      requested_class_id,
      requested_class_name
    )
    values (
      new.id,
      v_name,
      coalesce(new.email, ''),
      v_requested_class_id,
      v_requested_class_name
    )
    returning id into v_request_id;

    insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
    values (new.id, 'registration.submitted', 'registration_request', v_request_id, 'ส่งคำขอลงทะเบียน');

    begin
      insert into public.notifications (
        user_id,
        title,
        body,
        type,
        link,
        entity_type,
        entity_id,
        dedupe_key
      )
      select
        p.id,
        'คำขอลงทะเบียนใหม่',
        'นักเรียนใหม่ ' || v_name
          || coalesce(' ห้อง ' || v_requested_class_name, '')
          || ' สมัครเข้าใช้งานและรอการอนุมัติ',
        'registration'::public.notification_type,
        '/registrations?status=pending#request-' || v_request_id::text,
        'registration_request',
        v_request_id,
        'registration_pending:' || new.id::text || ':' || p.id::text
      from public.profiles p
      where p.status = 'active'
        and (
          p.role = 'admin'
          or (
            p.role = 'teacher'
            and v_requested_class_id is not null
            and exists (
              select 1
              from public.classes c
              where c.id = v_requested_class_id
                and c.homeroom_teacher_id = p.id
            )
          )
        )
      on conflict (user_id, dedupe_key) do nothing;
    exception
      when others then
        raise warning 'registration notification failed: %', sqlerrm;
    end;
  end if;

  return new;
end $function$;


-- Public, minimal class list used only by the registration form.
create or replace function public.get_registration_class_options()
returns table (id uuid, name text, grade_level text, room text)
language sql
stable
security definer
set search_path to 'public'
as $function$
  select c.id, c.name, c.grade_level, c.room
  from public.classes c
  order by c.name;
$function$;

revoke all on function public.get_registration_class_options() from public;
grant execute on function public.get_registration_class_options() to anon, authenticated, service_role;

create or replace function public.review_registration(
  p_request_id uuid,
  p_decision text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_actor public.profiles%rowtype;
  v_request public.registration_requests%rowtype;
  v_applicant public.profiles%rowtype;
  v_decision text := lower(btrim(coalesce(p_decision, '')));
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_decided_at timestamptz := now();
begin
  if auth.uid() is null then
    raise exception 'registration_unauthorized';
  end if;

  select * into v_actor from public.profiles where id = auth.uid();
  if not found
     or v_actor.status <> 'active'::public.account_status
     or v_actor.role not in ('admin'::public.user_role, 'teacher'::public.user_role) then
    raise exception 'registration_forbidden';
  end if;

  -- Serialize concurrent Admin/teacher decisions for the same request.
  select * into v_request
  from public.registration_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'registration_not_found';
  end if;
  if v_request.status <> 'pending'::public.registration_status then
    raise exception 'registration_already_resolved';
  end if;
  if v_decision not in ('approved', 'rejected') then
    raise exception 'registration_invalid_decision';
  end if;

  -- Teacher authority comes from classes.homeroom_teacher_id in the database,
  -- never from a class ID supplied by the browser.
  if v_actor.role = 'teacher'::public.user_role then
    if v_request.requested_class_id is null
       or not exists (
         select 1
         from public.classes c
         where c.id = v_request.requested_class_id
           and c.homeroom_teacher_id = v_actor.id
       ) then
      raise exception 'registration_forbidden_class';
    end if;
  end if;

  if v_decision = 'rejected'
     and (v_reason is null or char_length(v_reason) < 3) then
    raise exception 'registration_reason_required';
  end if;

  if v_request.profile_id is null then
    raise exception 'registration_applicant_missing';
  end if;

  select * into v_applicant from public.profiles where id = v_request.profile_id;
  if not found or v_applicant.status <> 'pending'::public.account_status then
    raise exception 'registration_already_resolved';
  end if;

  perform set_config('app.registration_review', 'on', true);

  if v_decision = 'approved' then
    update public.profiles
    set status = 'active'::public.account_status,
        class_id = v_request.requested_class_id,
        updated_at = v_decided_at
    where id = v_request.profile_id;

    update public.registration_requests
    set status = 'approved'::public.registration_status,
        decided_by = v_actor.id,
        decided_by_name = v_actor.full_name,
        decided_at = v_decided_at,
        rejection_reason = null,
        updated_at = v_decided_at
    where id = v_request.id;
  else
    update public.profiles
    set status = 'inactive'::public.account_status,
        class_id = null,
        updated_at = v_decided_at
    where id = v_request.profile_id;

    update public.registration_requests
    set status = 'rejected'::public.registration_status,
        decided_by = v_actor.id,
        decided_by_name = v_actor.full_name,
        decided_at = v_decided_at,
        rejection_reason = v_reason,
        updated_at = v_decided_at
    where id = v_request.id;
  end if;

  begin
    insert into public.notifications (
      user_id,
      title,
      body,
      type,
      link,
      entity_type,
      entity_id,
      dedupe_key
    )
    values (
      v_request.profile_id,
      case
        when v_decision = 'approved' then 'คำขอลงทะเบียนได้รับการอนุมัติ'
        else 'คำขอลงทะเบียนไม่ได้รับการอนุมัติ'
      end,
      case
        when v_decision = 'approved' then 'บัญชีของคุณเปิดใช้งานแล้ว เข้าใช้งานระบบได้ตามปกติ'
        else 'กรุณาเข้าสู่ระบบเพื่อดูสถานะและเหตุผลจากผู้ตรวจสอบ'
      end,
      'registration'::public.notification_type,
      case when v_decision = 'approved' then '/dashboard' else '/pending' end,
      'registration_request',
      v_request.id,
      'registration_decision:' || v_request.profile_id::text
    )
    on conflict (user_id, dedupe_key) do nothing;
  exception
    when others then
      raise warning 'registration decision notification failed: %', sqlerrm;
  end;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    v_actor.id,
    case when v_decision = 'approved' then 'registration.approved' else 'registration.rejected' end,
    'registration_request',
    v_request.id,
    case
      when v_decision = 'approved' then 'อนุมัติคำขอลงทะเบียนของ ' || v_request.applicant_name
      else 'ปฏิเสธคำขอลงทะเบียนของ ' || v_request.applicant_name
    end || coalesce(' ห้อง ' || v_request.requested_class_name, '')
  );

  return jsonb_build_object(
    'ok', true,
    'request_id', v_request.id,
    'profile_id', v_request.profile_id,
    'status', v_decision,
    'decided_at', v_decided_at
  );
end $function$;

revoke all on function public.review_registration(uuid, text, text) from public;
grant execute on function public.review_registration(uuid, text, text) to authenticated, service_role;


alter table public.profiles
  alter column status set default 'pending'::public.account_status;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or (
      public.is_active_account()
      and (
        public.is_staff()
        or role = 'teacher'::public.user_role
        or class_id = public.my_class_id()
      )
    )
  );

drop policy if exists announcements_read_live on public.announcements;
create policy announcements_read_live
  on public.announcements for select
  to authenticated
  using (
    public.is_active_account()
    and status = 'published'
    and publish_at <= now()
    and (expires_at is null or expires_at > now())
    and (class_id is null or public.can_access_class(class_id))
  );

