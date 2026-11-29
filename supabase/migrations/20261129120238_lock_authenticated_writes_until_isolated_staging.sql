-- Safe-mode lock: authenticated application sessions are read-only on the shared
-- Khairunnisa Supabase project until a separate staging project is provisioned.
-- This does not delete or alter any existing records. service_role and postgres
-- privileges are intentionally not changed.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM authenticated;
