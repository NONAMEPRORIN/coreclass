-- Account lifecycle + registration notification types.
-- Kept in a separate migration/transaction so the new enum values can be used
-- by the workflow migration that follows.

alter type public.account_status add value if not exists 'pending' before 'active';
alter type public.notification_type add value if not exists 'registration';
