-- Class resource center backed by a private Supabase Storage bucket. Database
-- rows carry visibility; files are served through short-lived signed URLs.

create or replace function public.try_uuid(p_value text)
returns uuid
language plpgsql
immutable
set search_path = public
as $$
begin
  return p_value::uuid;
exception when others then
  return null;
end;
$$;

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  description text,
  category text not null default 'document'
    check (category in ('document', 'image', 'link', 'other')),
  class_id uuid references public.classes(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  file_path text,
  external_url text,
  file_name text,
  mime_type text,
  file_size bigint check (file_size is null or file_size between 0 and 20971520),
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint resources_source_check check (
    (file_path is not null and external_url is null)
    or (file_path is null and external_url is not null)
  )
);

create index if not exists resources_class_idx
  on public.resources (class_id, created_at desc);
create index if not exists resources_subject_idx
  on public.resources (subject_id, created_at desc);
create index if not exists resources_category_idx
  on public.resources (category, created_at desc);

create or replace function public.validate_resource_subject()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_subject_class uuid;
begin
  if new.subject_id is not null then
    select class_id into v_subject_class from public.subjects where id = new.subject_id;
    if v_subject_class is null or v_subject_class is distinct from new.class_id then
      raise exception 'วิชาต้องอยู่ในห้องเรียนเดียวกับแหล่งเรียนรู้';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists resources_validate_subject on public.resources;
create trigger resources_validate_subject
  before insert or update on public.resources
  for each row execute function public.validate_resource_subject();

drop trigger if exists resources_touch on public.resources;
create trigger resources_touch
  before update on public.resources
  for each row execute function public.touch_updated_at();

alter table public.resources enable row level security;
grant select, insert, update, delete on public.resources to authenticated;

drop policy if exists resources_select on public.resources;
create policy resources_select on public.resources
  for select to authenticated
  using (
    public.is_active_account()
    and (class_id is null or public.can_access_class(class_id))
  );

drop policy if exists resources_insert on public.resources;
create policy resources_insert on public.resources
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

drop policy if exists resources_update on public.resources;
create policy resources_update on public.resources
  for update to authenticated
  using (
    public.is_admin()
    or (created_by = auth.uid() and class_id is not null and public.can_access_class(class_id))
  )
  with check (
    public.is_admin()
    or (created_by = auth.uid() and class_id is not null and public.can_access_class(class_id))
  );

drop policy if exists resources_delete on public.resources;
create policy resources_delete on public.resources
  for delete to authenticated
  using (
    public.is_admin()
    or (created_by = auth.uid() and class_id is not null and public.can_access_class(class_id))
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'class-resources',
  'class-resources',
  false,
  20971520,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'text/csv',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif'
  ]::text[]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists class_resources_read on storage.objects;
create policy class_resources_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'class-resources'
    and public.is_active_account()
    and (
      (storage.foldername(name))[1] = 'school'
      or (
        public.try_uuid((storage.foldername(name))[1]) is not null
        and public.can_access_class(public.try_uuid((storage.foldername(name))[1]))
      )
    )
  );

drop policy if exists class_resources_insert on storage.objects;
create policy class_resources_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'class-resources'
    and (
      public.is_admin()
      or (
        public.current_role_name() = 'teacher'
        and public.try_uuid((storage.foldername(name))[1]) is not null
        and public.teacher_has_class(public.try_uuid((storage.foldername(name))[1]))
      )
    )
  );

drop policy if exists class_resources_update on storage.objects;
create policy class_resources_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'class-resources'
    and (public.is_admin() or owner = auth.uid())
  )
  with check (
    bucket_id = 'class-resources'
    and (public.is_admin() or owner = auth.uid())
  );

drop policy if exists class_resources_delete on storage.objects;
create policy class_resources_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'class-resources'
    and (public.is_admin() or owner = auth.uid())
  );

revoke all on function public.try_uuid(text) from public;
grant execute on function public.try_uuid(text) to authenticated;

