-- Resource objects are uploaded into a class (or school) folder. The original
-- update policy only checked ownership, which allowed an uploader to move an
-- object into the school-wide folder after upload and bypass the insert policy.
-- Keep teacher updates inside a homeroom folder they actually own.

drop policy if exists class_resources_update on storage.objects;
create policy class_resources_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'class-resources'
    and (
      public.is_admin()
      or (
        owner = auth.uid()
        and public.try_uuid((storage.foldername(name))[1]) is not null
        and public.teacher_has_class(public.try_uuid((storage.foldername(name))[1]))
      )
    )
  )
  with check (
    bucket_id = 'class-resources'
    and (
      public.is_admin()
      or (
        owner = auth.uid()
        and public.try_uuid((storage.foldername(name))[1]) is not null
        and public.teacher_has_class(public.try_uuid((storage.foldername(name))[1]))
      )
    )
  );
