-- ============================================================================
-- FindIT. FT UNMUL - Complete Supabase PostgreSQL Schema & Security Policies
-- Migration: 20261205000001_init_findit_schema.sql
--
-- Features:
--   1. Custom domain enums matching src/types/findit.ts
--   2. Profiles linked 1:1 with auth.users (zero plaintext passwords)
--   3. Core tables: categories, locations, system_settings, reports,
--      report_timeline_entries, claims, audit_logs
--   4. Auto-numbering sequences & triggers (LPR-xxx, FIT-YYYY-xxx, KLM-xxx)
--   5. Strict Row Level Security (RLS) & privilege escalation protection
--   6. Zero-data-leak public views (public_dashboard_items, public_system_info)
--   7. Anti-fraud matched-items RPC (masks special_traits & photo_path)
--   8. Private Storage bucket (findit-evidence) restricted to <= 3MB JPG/PNG/WEBP
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. EXTENSIONS & ENUMS
-- ----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('pelapor', 'satpam', 'admin');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'account_status') THEN
    CREATE TYPE public.account_status AS ENUM ('Aktif', 'Nonaktif');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_kind') THEN
    CREATE TYPE public.report_kind AS ENUM ('Barang Hilang', 'Barang Ditemukan');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'item_status') THEN
    CREATE TYPE public.item_status AS ENUM (
      'Belum Ditemukan',
      'Ada Kecocokan',
      'Menunggu Penyerahan Fisik',
      'Diterima Satpam',
      'Dalam Proses Klaim',
      'Menunggu Pengambilan',
      'Sudah Dikembalikan',
      'Selesai',
      'Dinonaktifkan',
      'Ditutup'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'claim_status') THEN
    CREATE TYPE public.claim_status AS ENUM (
      'Menunggu Pemeriksaan',
      'Memerlukan Informasi Tambahan',
      'Disetujui',
      'Ditolak',
      'Sudah Dikembalikan'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'handover_identity_type') THEN
    CREATE TYPE public.handover_identity_type AS ENUM ('KTM', 'ID Staf', 'KTP');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'audit_actor_role') THEN
    CREATE TYPE public.audit_actor_role AS ENUM ('Pelapor', 'Satpam', 'Admin');
  END IF;
END
$$;

-- ----------------------------------------------------------------------------
-- 2. SEQUENCES & SHARED TRIGGER HELPERS
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.seq_report_number START WITH 109 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.seq_item_code START WITH 16 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.seq_claim_number START WITH 25 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. PROFILES (1:1 WITH auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL CHECK (char_length(trim(username)) BETWEEN 3 AND 60),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
  role public.user_role NOT NULL DEFAULT 'pelapor',
  sub_role_label text NOT NULL DEFAULT 'Mahasiswa',
  department text,
  whatsapp text NOT NULL CHECK (char_length(trim(whatsapp)) BETWEEN 8 AND 30),
  status public.account_status NOT NULL DEFAULT 'Aktif',
  shift text,
  access_level text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_username_ci
  ON public.profiles (lower(username));

CREATE INDEX IF NOT EXISTS idx_profiles_role_status
  ON public.profiles (role, status);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Helper functions evaluated cleanly in RLS without recursion
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid() AND status = 'Aktif'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND status = 'Aktif'
  );
$$;

-- Prevent non-admin users from escalating their own role, status, or username
CREATE OR REPLACE FUNCTION public.guard_profile_self_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF public.current_user_role() IS DISTINCT FROM 'admin' THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.username IS DISTINCT FROM OLD.username
       OR NEW.sub_role_label IS DISTINCT FROM OLD.sub_role_label
       OR NEW.access_level IS DISTINCT FROM OLD.access_level
       OR NEW.shift IS DISTINCT FROM OLD.shift THEN
      RAISE EXCEPTION 'Unauthorized modification of protected profile fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_self_update ON public.profiles;
CREATE TRIGGER trg_guard_profile_self_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_self_update();

-- Auto-create profile row when a new auth.users record is created
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role public.user_role := 'pelapor';
  v_username text;
BEGIN
  -- Trust role ONLY from server-controlled app_metadata (never user-supplied user_metadata)
  IF (NEW.raw_app_meta_data ->> 'role') IN ('pelapor', 'satpam', 'admin') THEN
    v_role := (NEW.raw_app_meta_data ->> 'role')::public.user_role;
  END IF;

  v_username := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'username'), ''),
    split_part(COALESCE(NEW.email, NEW.id::text), '@', 1)
  );

  INSERT INTO public.profiles (
    id,
    username,
    full_name,
    role,
    sub_role_label,
    department,
    whatsapp,
    status,
    shift,
    access_level
  )
  VALUES (
    NEW.id,
    v_username,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), v_username),
    v_role,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'sub_role_label'), ''), 'Mahasiswa'),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'department'), ''),
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'whatsapp'), ''), '081200000000'),
    'Aktif',
    NULLIF(trim(NEW.raw_user_meta_data ->> 'shift'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'access_level'), '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- 4. MASTER DATA & SYSTEM SETTINGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 240),
  status public.account_status NOT NULL DEFAULT 'Aktif',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_name_ci
  ON public.categories (lower(name));

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area text NOT NULL CHECK (area IN ('Ruang Kelas', 'Lab', 'Parkiran', 'Lobby', 'Lainnya')),
  specific_name text NOT NULL CHECK (char_length(trim(specific_name)) BETWEEN 2 AND 120),
  status public.account_status NOT NULL DEFAULT 'Aktif',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_locations_area_name_ci
  ON public.locations (area, lower(specific_name));

DROP TRIGGER IF EXISTS trg_locations_updated_at ON public.locations;
CREATE TRIGGER trg_locations_updated_at
  BEFORE UPDATE ON public.locations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.system_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  system_name text NOT NULL DEFAULT 'FindIT.' CHECK (char_length(trim(system_name)) BETWEEN 2 AND 60),
  service_post_name text NOT NULL DEFAULT 'Pos Satpam Dalam Fakultas Teknik',
  operating_hours text NOT NULL DEFAULT 'Senin - Jumat, 07:30 - 17:00 WITA',
  max_photo_size_mb smallint NOT NULL DEFAULT 3 CHECK (max_photo_size_mb = 3),
  allowed_formats text NOT NULL DEFAULT 'JPG, PNG, WEBP',
  hide_public_sensitive_data boolean NOT NULL DEFAULT true CHECK (hide_public_sensitive_data = true),
  public_security_notice text NOT NULL DEFAULT 'Demi mencegah penyalahgunaan & klaim palsu, detail ciri khusus, lokasi spesifik penemuan, dan foto barang tidak ditampilkan di halaman publik.',
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_system_settings_updated_at ON public.system_settings;
CREATE TRIGGER trg_system_settings_updated_at
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.system_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. REPORTS & TIMELINE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_number text NOT NULL UNIQUE,
  item_code text UNIQUE,
  kind public.report_kind NOT NULL,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 160),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  category_name text NOT NULL CHECK (char_length(trim(category_name)) BETWEEN 2 AND 80),
  area text NOT NULL CHECK (area IN ('Ruang Kelas', 'Lab', 'Parkiran', 'Lobby', 'Lainnya')),
  specific_location text NOT NULL CHECK (char_length(trim(specific_location)) BETWEEN 2 AND 200),
  occurred_on date NOT NULL,
  occurred_time time without time zone NOT NULL,
  special_traits text NOT NULL CHECK (char_length(trim(special_traits)) BETWEEN 3 AND 1000),
  photo_path text,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reporter_name text NOT NULL,
  reporter_identifier text NOT NULL,
  is_walk_in boolean NOT NULL DEFAULT false,
  walk_in_source text,
  locker_code text,
  satpam_note text,
  received_by_satpam_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  received_by_satpam_name text,
  status public.item_status NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  is_spam_suspect boolean NOT NULL DEFAULT false,
  deactivation_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  -- Rule: Barang Ditemukan WAJIB memiliki foto bukti
  CONSTRAINT chk_reports_found_requires_photo
    CHECK (kind <> 'Barang Ditemukan' OR (photo_path IS NOT NULL AND char_length(trim(photo_path)) > 0)),

  -- Rule: Laporan nonaktif harus memiliki alasan penonaktifan
  CONSTRAINT chk_reports_deactivation_reason
    CHECK (is_active = true OR (deactivation_reason IS NOT NULL AND char_length(trim(deactivation_reason)) > 0))
);

COMMENT ON COLUMN public.reports.occurred_time IS
  'Local wall-clock time in Asia/Makassar (WITA).';

CREATE INDEX IF NOT EXISTS idx_reports_public_active
  ON public.reports (is_active, kind, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_reporter
  ON public.reports (reporter_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.assign_report_codes()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_year text;
BEGIN
  IF NEW.report_number IS NULL OR trim(NEW.report_number) = '' THEN
    NEW.report_number := 'LPR-' || lpad(nextval('public.seq_report_number')::text, 3, '0');
  END IF;

  IF (NEW.is_walk_in = true OR NEW.status = 'Diterima Satpam')
     AND (NEW.item_code IS NULL OR trim(NEW.item_code) = '') THEN
    v_year := to_char(now() AT TIME ZONE 'Asia/Makassar', 'YYYY');
    NEW.item_code := 'FIT-' || v_year || '-' || lpad(nextval('public.seq_item_code')::text, 3, '0');
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reports_assign_codes ON public.reports;
CREATE TRIGGER trg_reports_assign_codes
  BEFORE INSERT OR UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_report_codes();

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.report_timeline_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 140),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 2 AND 500),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_timeline_report_created
  ON public.report_timeline_entries (report_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. CLAIMS (2-LAYER VERIFICATION)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_number text NOT NULL UNIQUE,
  report_item_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE RESTRICT,
  lost_report_id uuid REFERENCES public.reports(id) ON DELETE SET NULL,
  claimant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  claimant_name text NOT NULL,
  claimant_identifier text NOT NULL,
  claimant_whatsapp text NOT NULL,
  item_name text NOT NULL,
  item_code text NOT NULL,
  initial_proof text NOT NULL CHECK (char_length(trim(initial_proof)) BETWEEN 5 AND 1000),
  proof_photo_path text,
  satpam_note text,
  additional_info text,
  additional_photo_path text,
  rejection_reason text,
  status public.claim_status NOT NULL DEFAULT 'Menunggu Pemeriksaan',
  verified_online_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_online_by_name text,
  handover_identity_type public.handover_identity_type,
  handover_identity_last4 text CHECK (
    handover_identity_last4 IS NULL
    OR handover_identity_last4 ~ '^[A-Za-z0-9]{4}$'
  ),
  handover_recipient_name text,
  handover_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  handover_by_name text,
  handover_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT chk_claims_rejection_requires_reason
    CHECK (status <> 'Ditolak' OR (rejection_reason IS NOT NULL AND char_length(trim(rejection_reason)) > 0)),

  CONSTRAINT chk_claims_handover_requires_identity
    CHECK (
      status <> 'Sudah Dikembalikan'
      OR (
        handover_identity_type IS NOT NULL
        AND handover_identity_last4 IS NOT NULL
        AND handover_recipient_name IS NOT NULL
        AND char_length(trim(handover_recipient_name)) > 0
        AND handover_at IS NOT NULL
      )
    )
);

-- Prevent duplicate active claim from same user on same found item
CREATE UNIQUE INDEX IF NOT EXISTS uq_claims_active_per_user_item
  ON public.claims (report_item_id, claimant_id)
  WHERE status <> 'Ditolak';

CREATE UNIQUE INDEX IF NOT EXISTS uq_claims_one_approved_per_item
  ON public.claims (report_item_id)
  WHERE status = 'Disetujui';

CREATE INDEX IF NOT EXISTS idx_claims_claimant_status
  ON public.claims (claimant_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_claims_report_status
  ON public.claims (report_item_id, status);

CREATE OR REPLACE FUNCTION public.assign_claim_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.claim_number IS NULL OR trim(NEW.claim_number) = '' THEN
    NEW.claim_number := 'KLM-' || lpad(nextval('public.seq_claim_number')::text, 3, '0');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_claims_assign_number ON public.claims;
CREATE TRIGGER trg_claims_assign_number
  BEFORE INSERT ON public.claims
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_claim_number();

DROP TRIGGER IF EXISTS trg_claims_updated_at ON public.claims;
CREATE TRIGGER trg_claims_updated_at
  BEFORE UPDATE ON public.claims
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.guard_claim_pelapor_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF public.current_user_role() IS DISTINCT FROM 'satpam' THEN
    IF NEW.report_item_id IS DISTINCT FROM OLD.report_item_id
       OR NEW.lost_report_id IS DISTINCT FROM OLD.lost_report_id
       OR NEW.claimant_id IS DISTINCT FROM OLD.claimant_id
       OR NEW.initial_proof IS DISTINCT FROM OLD.initial_proof
       OR NEW.proof_photo_path IS DISTINCT FROM OLD.proof_photo_path
       OR NEW.satpam_note IS DISTINCT FROM OLD.satpam_note
       OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
       OR NEW.verified_online_by IS DISTINCT FROM OLD.verified_online_by
       OR NEW.handover_identity_type IS DISTINCT FROM OLD.handover_identity_type
       OR NEW.handover_identity_last4 IS DISTINCT FROM OLD.handover_identity_last4
       OR NEW.handover_recipient_name IS DISTINCT FROM OLD.handover_recipient_name
       OR NEW.handover_by IS DISTINCT FROM OLD.handover_by
       OR NEW.handover_at IS DISTINCT FROM OLD.handover_at
       OR OLD.status IS DISTINCT FROM 'Memerlukan Informasi Tambahan'
       OR NEW.status NOT IN ('Menunggu Pemeriksaan') THEN
      RAISE EXCEPTION 'Unauthorized modification of claim verification fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_claim_pelapor_update ON public.claims;
CREATE TRIGGER trg_guard_claim_pelapor_update
  BEFORE UPDATE ON public.claims
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_claim_pelapor_update();

-- ----------------------------------------------------------------------------
-- 7. AUDIT LOGS (APPEND-ONLY)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name text NOT NULL,
  actor_role public.audit_actor_role NOT NULL,
  action text NOT NULL CHECK (char_length(trim(action)) BETWEEN 2 AND 160),
  reason_or_note text NOT NULL CHECK (char_length(trim(reason_or_note)) BETWEEN 1 AND 1000),
  iso_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Makassar')::date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_date_role
  ON public.audit_logs (iso_date DESC, actor_role, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_audit_actor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Audit log hanya dapat dibuat oleh pengguna aktif.';
  END IF;

  NEW.actor_id := v_profile.id;
  NEW.actor_name := v_profile.full_name;
  NEW.actor_role := CASE v_profile.role
    WHEN 'pelapor' THEN 'Pelapor'::public.audit_actor_role
    WHEN 'satpam' THEN 'Satpam'::public.audit_actor_role
    WHEN 'admin' THEN 'Admin'::public.audit_actor_role
  END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_set_actor ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_set_actor
  BEFORE INSERT ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_audit_actor();

-- ----------------------------------------------------------------------------
-- 8. ZERO-DATA-LEAK PUBLIC VIEWS & SAFE MATCHING RPC
-- ----------------------------------------------------------------------------
-- Strictly exposes ONLY 3 display columns (+ id & created_at for ordering/key)
CREATE OR REPLACE VIEW public.public_dashboard_items
WITH (security_barrier = true)
AS
SELECT
  r.id,
  r.name,
  r.kind,
  r.status,
  r.created_at
FROM public.reports r
WHERE r.is_active = true
  AND (
    r.kind = 'Barang Hilang'
    OR r.status IN ('Diterima Satpam', 'Dalam Proses Klaim', 'Menunggu Pengambilan')
  );

CREATE OR REPLACE VIEW public.public_system_info
WITH (security_barrier = true)
AS
SELECT
  s.system_name,
  s.service_post_name,
  s.operating_hours,
  s.max_photo_size_mb,
  s.allowed_formats,
  s.hide_public_sensitive_data,
  s.public_security_notice
FROM public.system_settings s
WHERE s.id = 1;

REVOKE ALL ON public.public_dashboard_items FROM PUBLIC;
GRANT SELECT ON public.public_dashboard_items TO anon, authenticated;

REVOKE ALL ON public.public_system_info FROM PUBLIC;
GRANT SELECT ON public.public_system_info TO anon, authenticated;

-- Masked matching lookup for Pelapor so special_traits & photo_path are NEVER leaked
CREATE OR REPLACE FUNCTION public.get_pelapor_matched_found_items(p_lost_report_id uuid)
RETURNS TABLE (
  id uuid,
  item_code text,
  name text,
  category_name text,
  area text,
  status public.item_status,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_lost public.reports%ROWTYPE;
BEGIN
  IF NOT public.is_active_user() THEN
    RETURN;
  END IF;

  SELECT * INTO v_lost
  FROM public.reports
  WHERE reports.id = p_lost_report_id
    AND reports.reporter_id = auth.uid()
    AND reports.kind = 'Barang Hilang'
    AND reports.is_active = true;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    f.id,
    f.item_code,
    f.name,
    f.category_name,
    f.area,
    f.status,
    f.created_at
  FROM public.reports f
  WHERE f.is_active = true
    AND f.kind = 'Barang Ditemukan'
    AND f.status IN ('Diterima Satpam', 'Dalam Proses Klaim')
    AND (
      lower(f.category_name) = lower(v_lost.category_name)
      OR EXISTS (
        SELECT 1
        FROM regexp_split_to_table(lower(v_lost.name), '\s+') AS tok
        WHERE char_length(tok) >= 3
          AND lower(f.name) LIKE '%' || tok || '%'
      )
    )
  ORDER BY f.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_pelapor_matched_found_items(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_pelapor_matched_found_items(uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_timeline_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- PROFILES
DROP POLICY IF EXISTS "profiles_select_self_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_self_or_staff"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.current_user_role() IN ('satpam', 'admin')
  );

DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_self_or_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (
    (id = auth.uid() AND status = 'Aktif')
    OR public.current_user_role() = 'admin'
  )
  WITH CHECK (
    (id = auth.uid() AND status = 'Aktif')
    OR public.current_user_role() = 'admin'
  );

-- CATEGORIES
DROP POLICY IF EXISTS "categories_select_authenticated" ON public.categories;
CREATE POLICY "categories_select_authenticated"
  ON public.categories FOR SELECT
  TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS "categories_admin_manage" ON public.categories;
CREATE POLICY "categories_admin_manage"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- LOCATIONS
DROP POLICY IF EXISTS "locations_select_authenticated" ON public.locations;
CREATE POLICY "locations_select_authenticated"
  ON public.locations FOR SELECT
  TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS "locations_admin_manage" ON public.locations;
CREATE POLICY "locations_admin_manage"
  ON public.locations FOR ALL
  TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- SYSTEM SETTINGS
DROP POLICY IF EXISTS "settings_select_authenticated" ON public.system_settings;
CREATE POLICY "settings_select_authenticated"
  ON public.system_settings FOR SELECT
  TO authenticated
  USING (public.is_active_user());

DROP POLICY IF EXISTS "settings_admin_update" ON public.system_settings;
CREATE POLICY "settings_admin_update"
  ON public.system_settings FOR UPDATE
  TO authenticated
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

-- REPORTS (No anon SELECT; Pelapor sees only own reports; Satpam & Admin see all)
DROP POLICY IF EXISTS "reports_select_owner_or_staff" ON public.reports;
CREATE POLICY "reports_select_owner_or_staff"
  ON public.reports FOR SELECT
  TO authenticated
  USING (
    public.is_active_user()
    AND (
      reporter_id = auth.uid()
      OR public.current_user_role() IN ('satpam', 'admin')
    )
  );

-- TIMELINE ENTRIES
DROP POLICY IF EXISTS "timeline_select_owner_or_staff" ON public.report_timeline_entries;
CREATE POLICY "timeline_select_owner_or_staff"
  ON public.report_timeline_entries FOR SELECT
  TO authenticated
  USING (
    public.is_active_user()
    AND (
      public.current_user_role() IN ('satpam', 'admin')
      OR EXISTS (
        SELECT 1 FROM public.reports r
        WHERE r.id = report_id AND r.reporter_id = auth.uid()
      )
    )
  );

-- CLAIMS
DROP POLICY IF EXISTS "claims_select_owner_or_staff" ON public.claims;
CREATE POLICY "claims_select_owner_or_staff"
  ON public.claims FOR SELECT
  TO authenticated
  USING (
    public.is_active_user()
    AND (
      claimant_id = auth.uid()
      OR public.current_user_role() IN ('satpam', 'admin')
    )
  );

-- AUDIT LOGS (Append-only)
DROP POLICY IF EXISTS "audit_logs_select_admin" ON public.audit_logs;
CREATE POLICY "audit_logs_select_admin"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "audit_logs_insert_authenticated" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_authenticated"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    public.current_user_role() = 'admin'
    AND actor_id = auth.uid()
  );

-- Keep workflow state changes behind the validated SECURITY DEFINER RPCs.
REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT, UPDATE (full_name, whatsapp) ON public.profiles TO authenticated;

REVOKE ALL ON public.categories, public.locations FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories, public.locations TO authenticated;

REVOKE ALL ON public.system_settings FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.system_settings TO authenticated;

REVOKE ALL ON public.reports, public.report_timeline_entries, public.claims, public.audit_logs
  FROM anon, authenticated;
GRANT SELECT ON public.reports, public.report_timeline_entries, public.claims, public.audit_logs
  TO authenticated;
GRANT INSERT ON public.audit_logs TO authenticated;

-- ----------------------------------------------------------------------------
-- 10. SUPABASE STORAGE BUCKET & STRICT UPLOAD POLICIES (<= 3MB, JPG/PNG/WEBP)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'findit-evidence',
  'findit-evidence',
  false,
  3145728,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "evidence_upload_own_folder" ON storage.objects;
CREATE POLICY "evidence_upload_own_folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'findit-evidence'
    AND public.is_active_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "evidence_read_owner_or_staff" ON storage.objects;
CREATE POLICY "evidence_read_owner_or_staff"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'findit-evidence'
    AND public.is_active_user()
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.current_user_role() IN ('satpam', 'admin')
    )
  );

DROP POLICY IF EXISTS "evidence_delete_owner_or_admin" ON storage.objects;
CREATE POLICY "evidence_delete_owner_or_admin"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'findit-evidence'
    AND public.is_active_user()
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.current_user_role() = 'admin'
    )
  );

-- ----------------------------------------------------------------------------
-- 11. INITIAL MASTER DATA SEED (CATEGORIES & LOCATIONS FT UNMUL)
-- ----------------------------------------------------------------------------
INSERT INTO public.categories (name, description, status) VALUES
  ('Elektronik & Gadget', 'Laptop, smartphone, tablet, powerbank, TWS, flashdisk, dan kabel charger.', 'Aktif'),
  ('Dokumen & Identitas', 'KTM, KTP, SIM, dompet, kartu ATM, dan berkas akademik.', 'Aktif'),
  ('Kunci & Akses', 'Kunci motor, kunci mobil, kunci kos, gantungan kunci, dan kartu akses.', 'Aktif'),
  ('Perlengkapan Kuliah & Lab', 'Kalkulator ilmiah, modul praktikum, jas lab, dan alat gambar teknik.', 'Aktif'),
  ('Aksesoris & Pribadi', 'Jam tangan, kacamata, botol minum, jaket, helm, dan payung.', 'Aktif')
ON CONFLICT DO NOTHING;

INSERT INTO public.locations (area, specific_name, status) VALUES
  ('Ruang Kelas', 'Gedung C - Ruang C201', 'Aktif'),
  ('Ruang Kelas', 'Gedung C - Ruang C304', 'Aktif'),
  ('Ruang Kelas', 'Gedung D - Ruang Kuliah D102', 'Aktif'),
  ('Lab', 'Lab Komputer Teknik Informatika Lt. 2', 'Aktif'),
  ('Lab', 'Lab Mekanika Tanah & Struktur Sipil', 'Aktif'),
  ('Lab', 'Lab Sistem Tenaga & Elektronika', 'Aktif'),
  ('Parkiran', 'Parkiran Motor Fakultas Teknik', 'Aktif'),
  ('Parkiran', 'Parkiran Mobil Dekanat FT', 'Aktif'),
  ('Lobby', 'Lobby Utama Gedung Dekanat FT Unmul', 'Aktif'),
  ('Lobby', 'Selasar Kantin & Gazebo Teknik', 'Aktif'),
  ('Lainnya', 'Mushola Fakultas Teknik Unmul', 'Aktif')
ON CONFLICT DO NOTHING;

COMMIT;
