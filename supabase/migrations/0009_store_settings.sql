-- Extra generic fields on the app_settings singleton (0006_store_config created
-- the table with maintenance_mode/maintenance_message). RLS already covers the
-- row (public-read + admin-write), so only columns are added here.
--
-- order_notification_recipients: comma-separated admin emails for order alerts
-- (storage only — no email is sent yet). store_name / contact_email are generic
-- store identity for future SEO/footer use.

alter table public.app_settings
  add column if not exists store_name text,
  add column if not exists contact_email text,
  add column if not exists order_notification_recipients text;
