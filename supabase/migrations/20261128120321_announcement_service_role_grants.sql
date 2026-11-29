-- Keep service-role access aligned with the existing public tables.
-- RLS still applies to end users; service_role bypasses RLS by design for
-- trusted server-side maintenance and Edge Functions.
grant select, insert, update, delete on public.announcements to service_role;
