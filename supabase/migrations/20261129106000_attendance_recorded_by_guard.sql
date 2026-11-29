-- Prevent a teacher from attributing attendance edits to another staff member
-- through the direct REST API. Admins may still correct on behalf of staff.
drop policy if exists attendance_records_insert on public.attendance_records;
create policy attendance_records_insert on public.attendance_records
  for insert to authenticated
  with check (
    (
      public.is_admin()
      or (
        public.teacher_has_class(class_id)
        and exists (
          select 1 from public.profiles p
          where p.id = student_id
            and p.role = 'student'
            and p.class_id = class_id
        )
      )
    )
    and (public.is_admin() or recorded_by = auth.uid())
  );

drop policy if exists attendance_records_update on public.attendance_records;
create policy attendance_records_update on public.attendance_records
  for update to authenticated
  using (
    public.is_admin()
    or (
      public.teacher_has_class(class_id)
      and exists (
        select 1 from public.profiles p
        where p.id = student_id
          and p.role = 'student'
          and p.class_id = class_id
      )
    )
  )
  with check (
    (
      public.is_admin()
      or (
        public.teacher_has_class(class_id)
        and exists (
          select 1 from public.profiles p
          where p.id = student_id
            and p.role = 'student'
            and p.class_id = class_id
        )
      )
    )
    and (public.is_admin() or recorded_by = auth.uid())
  );
