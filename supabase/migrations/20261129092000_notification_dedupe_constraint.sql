-- The dedupe helper uses ON CONFLICT (user_id, dedupe_key), but the original
-- index was partial (WHERE dedupe_key IS NOT NULL). PostgreSQL cannot infer a
-- partial index from that conflict target, so every notification insert that
-- used the helper failed and was swallowed by an exception handler.
--
-- A full unique index still permits many NULL dedupe keys (NULLS DISTINCT) while
-- making the existing conflict target valid.

drop index if exists public.notifications_dedupe_key;

create unique index notifications_dedupe_key
  on public.notifications (user_id, dedupe_key);
