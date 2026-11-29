-- Unified calendar events. Timetable and assignment deadlines stay in their
-- existing tables and are merged into the calendar read model in the app.

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  description text,
  category text not null default 'class'
    check (category in ('school', 'class', 'exam', 'meeting', 'activity', 'other')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  location text,
  class_id uuid references public.classes(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calendar_events_time_check check (ends_at > starts_at)
);

create index if not exists calendar_events_range_idx
  on public.calendar_events (starts_at, ends_at);
create index if not exists calendar_events_class_idx
  on public.calendar_events (class_id, starts_at);

drop trigger if exists calendar_events_touch on public.calendar_events;
create trigger calendar_events_touch
  before update on public.calendar_events
  for each row execute function public.touch_updated_at();

alter table public.calendar_events enable row level security;
grant select, insert, update, delete on public.calendar_events to authenticated;

drop policy if exists calendar_events_select on public.calendar_events;
create policy calendar_events_select on public.calendar_events
  for select to authenticated
  using (
    public.is_active_account()
    and (class_id is null or public.can_access_class(class_id))
  );

drop policy if exists calendar_events_insert on public.calendar_events;
create policy calendar_events_insert on public.calendar_events
  for insert to authenticated
  with check (
    public.is_admin()
    or (
      public.current_role_name() = 'teacher'
      and created_by = auth.uid()
      and class_id is not null
      and public.can_access_class(class_id)
    )
  );

drop policy if exists calendar_events_update on public.calendar_events;
create policy calendar_events_update on public.calendar_events
  for update to authenticated
  using (
    public.is_admin()
    or (
      created_by = auth.uid()
      and class_id is not null
      and public.can_access_class(class_id)
    )
  )
  with check (
    public.is_admin()
    or (
      created_by = auth.uid()
      and class_id is not null
      and public.can_access_class(class_id)
    )
  );

drop policy if exists calendar_events_delete on public.calendar_events;
create policy calendar_events_delete on public.calendar_events
  for delete to authenticated
  using (
    public.is_admin()
    or (
      created_by = auth.uid()
      and class_id is not null
      and public.can_access_class(class_id)
    )
  );
