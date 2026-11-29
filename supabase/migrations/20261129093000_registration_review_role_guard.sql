-- review_registration() runs as the caller (a homeroom teacher may approve a
-- pending student), but the legacy role guard only allowed admins to change
-- status. Trust the transaction-local flag set by review_registration for
-- status-only updates; role changes still require an admin.
--
-- auth.uid() IS NULL remains trusted for service-role/migration work, and the
-- last-active-admin protection is unchanged.

create or replace function public.guard_system_role_change()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_actor uuid := auth.uid();
  v_reason text := nullif(btrim(coalesce(current_setting('classroom.role_change_reason', true), '')), '');
  v_review boolean := coalesce(current_setting('app.registration_review', true), '') = 'on';
  v_remaining integer;
begin
  if new.role is not distinct from old.role and new.status is not distinct from old.status then
    return new;
  end if;

  if v_actor is not null
     and not public.is_admin()
     and not (v_review and new.role is not distinct from old.role) then
    raise exception 'เฉพาะผู้ดูแลระบบเท่านั้นที่เปลี่ยน System Role หรือสถานะบัญชีได้';
  end if;

  if old.role = 'admin' and (new.role <> 'admin' or new.status <> 'active') then
    select count(*) into v_remaining
    from public.profiles
    where role = 'admin' and status = 'active' and id <> old.id;

    if v_remaining = 0 then
      raise exception 'ต้องมีผู้ดูแลระบบที่ใช้งานอยู่อย่างน้อย 1 คน จึงจะลดสิทธิ์หรือปิดใช้งานผู้ดูแลระบบคนสุดท้ายไม่ได้';
    end if;
  end if;

  if new.role is distinct from old.role then
    insert into public.system_role_changes (user_id, actor_id, old_role, new_role, reason)
    values (new.id, v_actor, old.role, new.role, v_reason);
  end if;

  return new;
end $function$;
