-- A class-scoped announcement must never become school-wide when its class is
-- deleted. Cascade the announcement instead of nulling class_id.
alter table public.announcements drop constraint if exists announcements_class_id_fkey;
alter table public.announcements
  add constraint announcements_class_id_fkey
  foreign key (class_id) references public.classes(id) on delete cascade;
