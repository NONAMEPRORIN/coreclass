-- New notification categories for classroom operations.
-- Kept in a separate migration because PostgreSQL commits new enum values at
-- the end of the transaction; later migrations can then safely use them.
alter type public.notification_type add value if not exists 'event';
alter type public.notification_type add value if not exists 'poll';
alter type public.notification_type add value if not exists 'attendance';
alter type public.notification_type add value if not exists 'resource';
