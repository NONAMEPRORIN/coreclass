-- Classroom attendance: one record per student per day, writable only by
-- staff who can access the class. Students can read only their own history.

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  attendance_date date not null,
  status text not null default 'present'
    check (status in ('present', 'absent', 'late', 'excused')),
  note text,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_records_student_day_key unique (student_id, attendance_date)
);

create index if not exists attendance_records_class_date_idx
  on public.attendance_records (class_id, attendance_date desc);
create index if not exists attendance_records_student_date_idx
  on public.attendance_records (student_id, attendance_date desc);

drop trigger if exists attendance_records_touch on public.attendance_records;
create trigger attendance_records_touch
  before update on public.attendance_records
  for each row execute function public.touch_updated_at();

alter table public.attendance_records enable row level security;
grant select, insert, update, delete on public.attendance_records to authenticated;

drop policy if exists attendance_records_select on public.attendance_records;
create policy attendance_records_select on public.attendance_records
  for select to authenticated
  using (
    public.is_admin()
    or public.teacher_has_class(class_id)
    or (public.is_active_account() and student_id = auth.uid())
  );

drop policy if exists attendance_records_insert on public.attendance_records;
create policy attendance_records_insert on public.attendance_records
  for insert to authenticated
  with check (
    public.is_admin()
    or (
      public.teacher_has_class(class_id)
      and exists (
        select 1
        from public.profiles p
        where p.id = student_id
          and p.role = 'student'
          and p.class_id = class_id
      )
    )
  );

drop policy if exists attendance_records_update on public.attendance_records;
create policy attendance_records_update on public.attendance_records
  for update to authenticated
  using (
    public.is_admin()
    or (
      public.teacher_has_class(class_id)
      and exists (
        select 1
        from public.profiles p
        where p.id = student_id
          and p.role = 'student'
          and p.class_id = class_id
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.teacher_has_class(class_id)
      and exists (
        select 1
        from public.profiles p
        where p.id = student_id
          and p.role = 'student'
          and p.class_id = class_id
      )
    )
  );

drop policy if exists attendance_records_delete on public.attendance_records;
create policy attendance_records_delete on public.attendance_records
  for delete to authenticated
  using (public.is_admin() or public.teacher_has_class(class_id));

-- Students explicitly must never be able to write attendance.
revoke insert, update, delete on public.attendance_records from anon;
