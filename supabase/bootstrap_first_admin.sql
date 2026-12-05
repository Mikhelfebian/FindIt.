-- Run once from the Supabase SQL Editor as the project owner after creating
-- the intended Auth user. Replace admin@findit.local with that user's email.
-- Do not run this script from the public application or with an end-user role.

BEGIN;

DO $$
DECLARE
  v_admin_id uuid;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE role = 'admin' AND status = 'Aktif'
  ) THEN
    RAISE EXCEPTION 'An active admin already exists; bootstrap is only for the first admin.';
  END IF;

  SELECT id INTO v_admin_id
  FROM auth.users
  WHERE lower(email) = lower('admin@findit.local')
  LIMIT 1;

  IF v_admin_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = v_admin_id
  ) THEN
    RAISE EXCEPTION 'Create the intended Supabase Auth user before running this bootstrap.';
  END IF;

  UPDATE auth.users
  SET raw_app_meta_data =
    COALESCE(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'admin')
  WHERE id = v_admin_id;

  ALTER TABLE public.profiles DISABLE TRIGGER trg_guard_profile_self_update;
  UPDATE public.profiles
  SET role = 'admin'
  WHERE id = v_admin_id;
  ALTER TABLE public.profiles ENABLE TRIGGER trg_guard_profile_self_update;
END
$$;

COMMIT;
