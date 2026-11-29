-- School-wide events must not be attached to a class. Teachers can only create
-- class-scoped events (enforced by RLS); this check closes the direct-API gap.
alter table public.calendar_events
  add constraint calendar_events_school_scope_check
  check (category <> 'school' or class_id is null);
