-- Announcements showcase + management
-- Reuses profiles/classes/notifications; does not alter academic or financial logic.

do $$
begin
  create type public.announcement_category as enum ('general', 'academic', 'activity', 'finance', 'event');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.announcement_priority as enum ('normal', 'important', 'urgent');
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.announcement_status as enum ('draft', 'published', 'archived');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  summary text check (summary is null or char_length(summary) <= 280),
  body text not null check (char_length(body) between 1 and 12000),
  cover_url text,
  category public.announcement_category not null default 'general',
  priority public.announcement_priority not null default 'normal',
  status public.announcement_status not null default 'draft',
  publish_at timestamptz not null default now(),
  expires_at timestamptz,
  class_id uuid references public.classes(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint announcements_expiry_after_publish check (expires_at is null or expires_at > publish_at)
);

comment on table public.announcements is
  'ประกาศสถานศึกษา/ห้องเรียน — เผยแพร่ตาม publish_at และซ่อนเมื่อหมดอายุหรือยังไม่ถึงเวลา';
comment on column public.announcements.class_id is
  'null = ประกาศทั้งสถานศึกษา (เฉพาะ Admin) / มีค่า = ประกาศเฉพาะห้องเรียน';
comment on column public.announcements.publish_at is
  'เวลาเผยแพร่จริง ใช้รองรับการตั้งเวลาเผยแพร่ล่วงหน้า';

create index if not exists announcements_feed_idx
  on public.announcements (status, publish_at desc, priority desc);
create index if not exists announcements_author_idx
  on public.announcements (created_by, updated_at desc);
create index if not exists announcements_class_idx
  on public.announcements (class_id, publish_at desc);

drop trigger if exists announcements_touch_updated_at on public.announcements;
create trigger announcements_touch_updated_at
  before update on public.announcements
  for each row execute function public.touch_updated_at();

alter table public.announcements enable row level security;

drop policy if exists announcements_read_live on public.announcements;
create policy announcements_read_live
  on public.announcements for select
  to authenticated
  using (
    status = 'published'
    and publish_at <= now()
    and (expires_at is null or expires_at > now())
    and (class_id is null or public.can_access_class(class_id))
  );

drop policy if exists announcements_read_manage on public.announcements;
create policy announcements_read_manage
  on public.announcements for select
  to authenticated
  using (public.is_admin() or created_by = auth.uid());

drop policy if exists announcements_insert on public.announcements;
create policy announcements_insert
  on public.announcements for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      public.current_role_name() = 'teacher'::public.user_role
      and created_by = auth.uid()
      and class_id is not null
      and public.can_access_class(class_id)
    )
  );

drop policy if exists announcements_update on public.announcements;
create policy announcements_update
  on public.announcements for update
  to authenticated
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

drop policy if exists announcements_delete on public.announcements;
create policy announcements_delete
  on public.announcements for delete
  to authenticated
  using (
    public.is_admin()
    or (
      created_by = auth.uid()
      and class_id is not null
      and public.can_access_class(class_id)
    )
  );

grant select, insert, update, delete on public.announcements to authenticated;

-- Public cover storage. Files are stored under `<auth.uid()>/<uuid>.<ext>`.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'announcement-covers',
  'announcement-covers',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists announcement_covers_read on storage.objects;
create policy announcement_covers_read
  on storage.objects for select
  using (bucket_id = 'announcement-covers');

drop policy if exists announcement_covers_insert on storage.objects;
create policy announcement_covers_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'announcement-covers'
    and (
      public.is_admin()
      or (
        public.current_role_name() = 'teacher'::public.user_role
        and (storage.foldername(name))[1] = auth.uid()::text
      )
    )
  );

drop policy if exists announcement_covers_update on storage.objects;
create policy announcement_covers_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'announcement-covers'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  )
  with check (
    bucket_id = 'announcement-covers'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists announcement_covers_delete on storage.objects;
create policy announcement_covers_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'announcement-covers'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );
