-- ============================================================================
-- FindIT. FT UNMUL - Atomic Workflow RPCs
-- Migration: 20261205000002_seed_accounts_and_workflow_rpc.sql
--
-- Run this after 20261205000001_init_findit_schema.sql.
-- Accounts are provisioned through a trusted Supabase Auth admin workflow.
-- ============================================================================

BEGIN;

SET LOCAL search_path = public, auth, extensions;

-- ----------------------------------------------------------------------------
-- 1. REPORT CREATION RPCs
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_create_report(
  p_kind public.report_kind,
  p_name text,
  p_category_name text,
  p_area text,
  p_specific_location text,
  p_occurred_on date,
  p_occurred_time time without time zone,
  p_special_traits text,
  p_photo_path text
)
RETURNS public.reports
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_report public.reports%ROWTYPE;
  v_category_id uuid;
  v_name text := trim(COALESCE(p_name, ''));
  v_category text := trim(COALESCE(p_category_name, ''));
  v_area text := trim(COALESCE(p_area, ''));
  v_location text := trim(COALESCE(p_specific_location, ''));
  v_traits text := trim(COALESCE(p_special_traits, ''));
  v_photo text := NULLIF(trim(COALESCE(p_photo_path, '')), '');
  v_has_match boolean := false;
  v_status public.item_status;
  v_tokens text[];
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND status = 'Aktif' AND role = 'pelapor';

  IF NOT FOUND OR v_profile.role <> 'pelapor' THEN
    RAISE EXCEPTION 'Hanya pelapor aktif yang dapat membuat laporan.';
  END IF;

  IF v_name = '' OR v_category = '' OR v_location = '' OR v_traits = '' THEN
    RAISE EXCEPTION 'Nama barang, kategori, lokasi spesifik, dan ciri khusus wajib diisi.';
  END IF;

  IF p_occurred_on IS NULL OR p_occurred_time IS NULL THEN
    RAISE EXCEPTION 'Tanggal dan waktu kejadian wajib diisi.';
  END IF;

  IF p_kind = 'Barang Ditemukan' AND v_photo IS NULL THEN
    RAISE EXCEPTION 'Foto barang wajib diunggah untuk laporan Barang Ditemukan.';
  END IF;

  IF v_photo IS NOT NULL AND split_part(v_photo, '/', 1) <> auth.uid()::text THEN
    RAISE EXCEPTION 'Foto laporan harus berasal dari folder akun Anda.';
  END IF;

  SELECT id INTO v_category_id
  FROM public.categories
  WHERE lower(name) = lower(v_category)
    AND status = 'Aktif'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kategori aktif tidak ditemukan.';
  END IF;

  IF p_kind = 'Barang Hilang' THEN
    v_tokens := regexp_split_to_array(lower(v_name), '\s+');

    SELECT EXISTS (
      SELECT 1
      FROM public.reports f
      WHERE f.is_active = true
        AND f.kind = 'Barang Ditemukan'
        AND f.status = 'Diterima Satpam'
        AND (
          lower(f.category_name) = lower(v_category)
          OR EXISTS (
            SELECT 1
            FROM unnest(v_tokens) AS tok
            WHERE char_length(tok) >= 3
              AND lower(f.name) LIKE '%' || tok || '%'
          )
        )
    ) INTO v_has_match;

    v_status := CASE WHEN v_has_match THEN 'Ada Kecocokan' ELSE 'Belum Ditemukan' END;
  ELSE
    v_status := 'Menunggu Penyerahan Fisik';
  END IF;

  INSERT INTO public.reports (
    kind,
    name,
    category_id,
    category_name,
    area,
    specific_location,
    occurred_on,
    occurred_time,
    special_traits,
    photo_path,
    reporter_id,
    reporter_name,
    reporter_identifier,
    is_walk_in,
    status,
    is_active
  )
  VALUES (
    p_kind,
    v_name,
    v_category_id,
    v_category,
    v_area,
    v_location,
    p_occurred_on,
    p_occurred_time,
    v_traits,
    v_photo,
    v_profile.id,
    v_profile.full_name,
    v_profile.username,
    false,
    v_status,
    true
  )
  RETURNING * INTO v_report;

  INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
  VALUES (
    v_report.id,
    CASE WHEN p_kind = 'Barang Ditemukan' THEN 'Laporan Temuan Masuk' ELSE 'Laporan Kehilangan Dibuat' END,
    CASE
      WHEN p_kind = 'Barang Ditemukan'
        THEN 'Menunggu penyerahan fisik ke Pos Satpam Dalam.'
      WHEN v_has_match
        THEN 'Sistem menemukan potensi kecocokan dengan barang di Pos Satpam.'
      ELSE 'Laporan aktif dalam pencarian.'
    END,
    v_profile.id
  );

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Pelapor',
    'Buat Laporan ' || p_kind::text,
    v_name || ' di ' || v_location || '.'
  );

  RETURN v_report;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_create_report(public.report_kind, text, text, text, text, date, time without time zone, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_create_report(public.report_kind, text, text, text, text, date, time without time zone, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_create_walkin(
  p_name text,
  p_category_name text,
  p_area text,
  p_specific_location text,
  p_occurred_on date,
  p_occurred_time time without time zone,
  p_walk_in_source text,
  p_locker_code text,
  p_special_traits text,
  p_photo_path text
)
RETURNS public.reports
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_report public.reports%ROWTYPE;
  v_category_id uuid;
  v_name text := trim(COALESCE(p_name, ''));
  v_category text := trim(COALESCE(p_category_name, ''));
  v_area text := trim(COALESCE(p_area, ''));
  v_location text := trim(COALESCE(p_specific_location, ''));
  v_source text := trim(COALESCE(p_walk_in_source, ''));
  v_locker text := trim(COALESCE(p_locker_code, ''));
  v_traits text := trim(COALESCE(p_special_traits, ''));
  v_photo text := NULLIF(trim(COALESCE(p_photo_path, '')), '');
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND status = 'Aktif' AND role = 'satpam';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Satpam aktif yang dapat mencatat temuan walk-in.';
  END IF;

  IF v_name = '' OR v_category = '' OR v_location = '' OR v_source = '' OR v_locker = '' OR v_traits = '' THEN
    RAISE EXCEPTION 'Seluruh data walk-in wajib diisi.';
  END IF;

  IF p_occurred_on IS NULL OR p_occurred_time IS NULL THEN
    RAISE EXCEPTION 'Tanggal dan waktu kejadian wajib diisi.';
  END IF;

  IF v_photo IS NULL THEN
    RAISE EXCEPTION 'Foto barang wajib diunggah untuk dokumentasi Pos Satpam.';
  END IF;

  IF split_part(v_photo, '/', 1) <> auth.uid()::text THEN
    RAISE EXCEPTION 'Foto barang harus berasal dari folder akun Anda.';
  END IF;

  SELECT id INTO v_category_id
  FROM public.categories
  WHERE lower(name) = lower(v_category)
    AND status = 'Aktif'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kategori aktif tidak ditemukan.';
  END IF;

  INSERT INTO public.reports (
    kind,
    name,
    category_id,
    category_name,
    area,
    specific_location,
    occurred_on,
    occurred_time,
    special_traits,
    photo_path,
    reporter_id,
    reporter_name,
    reporter_identifier,
    is_walk_in,
    walk_in_source,
    locker_code,
    received_by_satpam_id,
    received_by_satpam_name,
    status,
    is_active
  )
  VALUES (
    'Barang Ditemukan',
    v_name,
    v_category_id,
    v_category,
    v_area,
    v_location,
    p_occurred_on,
    p_occurred_time,
    v_traits,
    v_photo,
    v_profile.id,
    'Walk-in: ' || v_source,
    'Walk-in Pos Dalam',
    true,
    v_source,
    v_locker,
    v_profile.id,
    v_profile.full_name,
    'Diterima Satpam',
    true
  )
  RETURNING * INTO v_report;

  INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
  VALUES (
    v_report.id,
    'Diterima Pos Satpam (Walk-in)',
    'Dicatat langsung oleh ' || v_profile.full_name || ' dari ' || v_source || ', disimpan di ' || v_locker || '.',
    v_profile.id
  );

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Satpam',
    'Input Walk-in ' || v_report.item_code,
    v_name || ' titipan ' || v_source || ' disimpan di ' || v_locker || '.'
  );

  RETURN v_report;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_create_walkin(text, text, text, text, date, time without time zone, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_create_walkin(text, text, text, text, date, time without time zone, text, text, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. CLAIM SUBMISSION & DECISION RPCs
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_submit_claim(
  p_report_item_id uuid,
  p_lost_report_id uuid,
  p_initial_proof text,
  p_proof_photo_path text
)
RETURNS public.claims
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_item public.reports%ROWTYPE;
  v_claim public.claims%ROWTYPE;
  v_proof text := trim(COALESCE(p_initial_proof, ''));
  v_proof_photo text := NULLIF(trim(COALESCE(p_proof_photo_path, '')), '');
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND status = 'Aktif' AND role = 'pelapor';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Akun tidak aktif atau sesi tidak valid.';
  END IF;

  IF v_proof = '' THEN
    RAISE EXCEPTION 'Bukti kepemilikan wajib diisi.';
  END IF;

  IF v_proof_photo IS NOT NULL
     AND split_part(v_proof_photo, '/', 1) <> auth.uid()::text THEN
    RAISE EXCEPTION 'Foto bukti harus berasal dari folder akun Anda.';
  END IF;

  SELECT * INTO v_item
  FROM public.reports
  WHERE id = p_report_item_id
  FOR UPDATE;

  IF NOT FOUND
     OR v_item.is_active = false
     OR v_item.kind <> 'Barang Ditemukan'
     OR v_item.status NOT IN ('Diterima Satpam', 'Dalam Proses Klaim') THEN
    RAISE EXCEPTION 'Barang tidak dapat diklaim saat ini.';
  END IF;

  IF p_lost_report_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.reports
    WHERE id = p_lost_report_id
      AND reporter_id = auth.uid()
      AND kind = 'Barang Hilang'
      AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Laporan kehilangan tidak ditemukan.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.claims
    WHERE report_item_id = p_report_item_id
      AND claimant_id = auth.uid()
      AND status <> 'Ditolak'
  ) THEN
    RAISE EXCEPTION 'Anda sudah mengajukan klaim aktif untuk barang ini.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.claims
    WHERE report_item_id = p_report_item_id
      AND status = 'Disetujui'
  ) THEN
    RAISE EXCEPTION 'Barang ini sudah memiliki klaim yang disetujui.';
  END IF;

  INSERT INTO public.claims (
    report_item_id,
    lost_report_id,
    claimant_id,
    claimant_name,
    claimant_identifier,
    claimant_whatsapp,
    item_name,
    item_code,
    initial_proof,
    proof_photo_path,
    status
  )
  VALUES (
    p_report_item_id,
    p_lost_report_id,
    v_profile.id,
    v_profile.full_name,
    v_profile.username,
    v_profile.whatsapp,
    v_item.name,
    COALESCE(v_item.item_code, v_item.report_number),
    v_proof,
    v_proof_photo,
    'Menunggu Pemeriksaan'
  )
  RETURNING * INTO v_claim;

  UPDATE public.reports
  SET status = 'Dalam Proses Klaim'
  WHERE id = p_report_item_id
    AND status = 'Diterima Satpam';

  INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
  VALUES (
    p_report_item_id,
    'Pengajuan Klaim Baru',
    'Klaim #' || v_claim.claim_number || ' diajukan oleh ' || v_profile.full_name || '.',
    v_profile.id
  );

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Pelapor',
    'Ajukan Klaim #' || v_claim.claim_number,
    'Mengajukan klaim kepemilikan atas ' || v_item.name || ' (' || COALESCE(v_item.item_code, v_item.report_number) || ').'
  );

  RETURN v_claim;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_submit_claim(uuid, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_submit_claim(uuid, uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_update_claim_additional_info(
  p_claim_id uuid,
  p_additional_info text,
  p_additional_photo_path text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_claim public.claims%ROWTYPE;
  v_info text := trim(COALESCE(p_additional_info, ''));
  v_photo text := NULLIF(trim(COALESCE(p_additional_photo_path, '')), '');
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND status = 'Aktif' AND role = 'pelapor';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Akun tidak aktif atau sesi tidak valid.';
  END IF;

  IF v_info = '' THEN
    RAISE EXCEPTION 'Informasi tambahan wajib diisi.';
  END IF;

  IF v_photo IS NOT NULL AND split_part(v_photo, '/', 1) <> auth.uid()::text THEN
    RAISE EXCEPTION 'Foto tambahan harus berasal dari folder akun Anda.';
  END IF;

  SELECT * INTO v_claim
  FROM public.claims
  WHERE id = p_claim_id
    AND claimant_id = auth.uid()
    AND status = 'Memerlukan Informasi Tambahan'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Klaim tidak ditemukan atau sudah diproses.';
  END IF;

  UPDATE public.claims
  SET
    additional_info = v_info,
    additional_photo_path = v_photo,
    status = 'Menunggu Pemeriksaan'
  WHERE id = p_claim_id;

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Pelapor',
    'Lengkapi Info Klaim #' || v_claim.claim_number,
    'Pelapor mengirim informasi tambahan sesuai catatan petugas Satpam.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_update_claim_additional_info(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_update_claim_additional_info(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_decide_claim(
  p_claim_id uuid,
  p_decision text,
  p_note text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_claim public.claims%ROWTYPE;
  v_item public.reports%ROWTYPE;
  v_note text := trim(COALESCE(p_note, ''));
  v_next_status public.item_status;
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'satpam' AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Satpam aktif yang dapat memverifikasi klaim.';
  END IF;

  SELECT * INTO v_claim
  FROM public.claims
  WHERE id = p_claim_id
  FOR UPDATE;

  IF NOT FOUND OR v_claim.status NOT IN ('Menunggu Pemeriksaan', 'Memerlukan Informasi Tambahan') THEN
    RAISE EXCEPTION 'Klaim tidak ditemukan atau sudah diproses.';
  END IF;

  SELECT * INTO v_item
  FROM public.reports
  WHERE id = v_claim.report_item_id
  FOR UPDATE;

  IF NOT FOUND OR v_item.is_active = false OR v_item.status = 'Sudah Dikembalikan' THEN
    RAISE EXCEPTION 'Barang terkait klaim tidak valid atau sudah tidak aktif.';
  END IF;

  IF p_decision = 'approve' THEN
    IF v_note = '' THEN
      v_note := 'Ciri khusus cocok. Silakan ambil barang di Pos Satpam Dalam dengan membawa KTM/ID Staf/KTP.';
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.claims
      WHERE report_item_id = v_claim.report_item_id
        AND id <> v_claim.id
        AND status = 'Disetujui'
    ) THEN
      RAISE EXCEPTION 'Masih ada klaim lain yang sudah disetujui untuk barang ini.';
    END IF;

    UPDATE public.claims
    SET
      status = 'Disetujui',
      satpam_note = v_note,
      verified_online_by = v_profile.id,
      verified_online_by_name = v_profile.full_name
    WHERE id = v_claim.id;

    UPDATE public.reports
    SET status = 'Menunggu Pengambilan'
    WHERE id = v_claim.report_item_id;

    INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
    VALUES (
      v_claim.report_item_id,
      'Klaim Disetujui Online (Lapis 1)',
      'Klaim #' || v_claim.claim_number || ' oleh ' || v_claim.claimant_name || ' disetujui. Menunggu pengambilan fisik di pos.',
      v_profile.id
    );

    INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
    VALUES (
      v_profile.id,
      v_profile.full_name,
      'Satpam',
      'Setujui Klaim #' || v_claim.claim_number,
      'Klaim ' || v_claim.claim_number || ' disetujui online, masuk antrean Menunggu Pengambilan.'
    );
  ELSIF p_decision = 'request_info' THEN
    IF v_note = '' THEN
      RAISE EXCEPTION 'Catatan permintaan informasi wajib diisi.';
    END IF;

    UPDATE public.claims
    SET
      status = 'Memerlukan Informasi Tambahan',
      satpam_note = v_note,
      verified_online_by = v_profile.id,
      verified_online_by_name = v_profile.full_name
    WHERE id = v_claim.id;

    v_next_status := CASE
      WHEN EXISTS (
        SELECT 1 FROM public.claims
        WHERE report_item_id = v_claim.report_item_id AND status = 'Disetujui'
      ) THEN 'Menunggu Pengambilan'::public.item_status
      WHEN EXISTS (
        SELECT 1 FROM public.claims
        WHERE report_item_id = v_claim.report_item_id
          AND status IN ('Menunggu Pemeriksaan', 'Memerlukan Informasi Tambahan')
      ) THEN 'Dalam Proses Klaim'::public.item_status
      ELSE 'Diterima Satpam'::public.item_status
    END;

    UPDATE public.reports
    SET status = v_next_status
    WHERE id = v_claim.report_item_id;

    INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
    VALUES (
      v_profile.id,
      v_profile.full_name,
      'Satpam',
      'Minta Info Tambahan #' || v_claim.claim_number,
      v_note
    );
  ELSIF p_decision = 'reject' THEN
    IF v_note = '' THEN
      RAISE EXCEPTION 'Alasan penolakan wajib diisi.';
    END IF;

    UPDATE public.claims
    SET
      status = 'Ditolak',
      rejection_reason = v_note,
      verified_online_by = v_profile.id,
      verified_online_by_name = v_profile.full_name
    WHERE id = v_claim.id;

    v_next_status := CASE
      WHEN EXISTS (
        SELECT 1 FROM public.claims
        WHERE report_item_id = v_claim.report_item_id AND status = 'Sudah Dikembalikan'
      ) THEN 'Sudah Dikembalikan'::public.item_status
      WHEN EXISTS (
        SELECT 1 FROM public.claims
        WHERE report_item_id = v_claim.report_item_id AND status = 'Disetujui'
      ) THEN 'Menunggu Pengambilan'::public.item_status
      WHEN EXISTS (
        SELECT 1 FROM public.claims
        WHERE report_item_id = v_claim.report_item_id
          AND status IN ('Menunggu Pemeriksaan', 'Memerlukan Informasi Tambahan')
      ) THEN 'Dalam Proses Klaim'::public.item_status
      ELSE 'Diterima Satpam'::public.item_status
    END;

    IF v_next_status IS DISTINCT FROM v_item.status THEN
      UPDATE public.reports
      SET status = v_next_status
      WHERE id = v_claim.report_item_id;

      INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
      VALUES (
        v_claim.report_item_id,
        'Klaim Ditolak',
        CASE
          WHEN v_next_status = 'Diterima Satpam'
            THEN 'Klaim #' || v_claim.claim_number || ' ditolak. Barang kembali tersedia di Pos Satpam.'
          ELSE 'Klaim #' || v_claim.claim_number || ' ditolak. Barang tetap dalam proses klaim lain.'
        END,
        v_profile.id
      );
    END IF;

    INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
    VALUES (
      v_profile.id,
      v_profile.full_name,
      'Satpam',
      'Tolak Klaim #' || v_claim.claim_number,
      v_note
    );
  ELSE
    RAISE EXCEPTION 'Keputusan klaim tidak valid.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_decide_claim(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_decide_claim(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_complete_pickup(
  p_claim_id uuid,
  p_identity_type public.handover_identity_type,
  p_identity_number text,
  p_recipient_name text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_claim public.claims%ROWTYPE;
  v_item public.reports%ROWTYPE;
  v_identity text := regexp_replace(trim(COALESCE(p_identity_number, '')), '[^A-Za-z0-9]', '', 'g');
  v_identity_last4 text;
  v_recipient text := trim(COALESCE(p_recipient_name, ''));
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'satpam' AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Satpam aktif yang dapat melakukan serah terima.';
  END IF;

  IF char_length(v_identity) < 4 OR v_recipient = '' THEN
    RAISE EXCEPTION 'Nomor identitas dan nama penerima wajib diisi.';
  END IF;

  v_identity_last4 := right(v_identity, 4);

  SELECT * INTO v_claim
  FROM public.claims
  WHERE id = p_claim_id
  FOR UPDATE;

  IF NOT FOUND OR v_claim.status <> 'Disetujui' THEN
    RAISE EXCEPTION 'Klaim belum disetujui untuk proses serah terima.';
  END IF;

  SELECT * INTO v_item
  FROM public.reports
  WHERE id = v_claim.report_item_id
  FOR UPDATE;

  IF NOT FOUND OR v_item.status <> 'Menunggu Pengambilan' THEN
    RAISE EXCEPTION 'Barang tidak berada dalam antrean pengambilan.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.claims
    WHERE report_item_id = v_claim.report_item_id
      AND status = 'Sudah Dikembalikan'
  ) THEN
    RAISE EXCEPTION 'Barang ini sudah pernah diserahkan dan tidak dapat diserahkan ulang.';
  END IF;

  UPDATE public.claims
  SET
    status = 'Sudah Dikembalikan',
    handover_identity_type = p_identity_type,
    handover_identity_last4 = v_identity_last4,
    handover_recipient_name = v_recipient,
    handover_by = v_profile.id,
    handover_by_name = v_profile.full_name,
    handover_at = now()
  WHERE id = v_claim.id;

  UPDATE public.claims
  SET
    status = 'Ditolak',
    rejection_reason = 'Barang telah diserahkan kepada pemilik lain melalui verifikasi Pos Satpam.',
    verified_online_by = COALESCE(verified_online_by, v_profile.id),
    verified_online_by_name = COALESCE(verified_online_by_name, v_profile.full_name)
  WHERE report_item_id = v_claim.report_item_id
    AND id <> v_claim.id
    AND status NOT IN ('Ditolak', 'Sudah Dikembalikan');

  UPDATE public.reports
  SET status = 'Sudah Dikembalikan'
  WHERE id = v_claim.report_item_id;

  INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
  VALUES (
    v_claim.report_item_id,
    'Serah Terima Fisik Selesai (Lapis 2)',
    'Identitas ' || p_identity_type::text || ' diverifikasi untuk ' || v_recipient || ' oleh ' || v_profile.full_name || '.',
    v_profile.id
  );

  IF v_claim.lost_report_id IS NOT NULL THEN
    UPDATE public.reports
    SET status = 'Selesai'
    WHERE id = v_claim.lost_report_id;

    INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
    VALUES (
      v_claim.lost_report_id,
      'Laporan Selesai',
      'Barang telah kembali ke pemilik sah.',
      v_profile.id
    );
  END IF;

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Satpam',
    'Serah Terima ' || COALESCE(v_item.item_code, v_item.report_number),
    'Identitas ' || p_identity_type::text || ' milik ' || v_recipient || ' terverifikasi di Pos.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_complete_pickup(uuid, public.handover_identity_type, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_complete_pickup(uuid, public.handover_identity_type, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_reject_pickup(
  p_claim_id uuid,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_claim public.claims%ROWTYPE;
  v_item public.reports%ROWTYPE;
  v_reason text := trim(COALESCE(p_reason, ''));
  v_next_status public.item_status;
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'satpam' AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Satpam aktif yang dapat memproses penolakan serah terima.';
  END IF;

  IF v_reason = '' THEN
    RAISE EXCEPTION 'Alasan penolakan serah terima wajib diisi.';
  END IF;

  SELECT * INTO v_claim
  FROM public.claims
  WHERE id = p_claim_id
  FOR UPDATE;

  IF NOT FOUND OR v_claim.status <> 'Disetujui' THEN
    RAISE EXCEPTION 'Klaim belum disetujui untuk proses serah terima.';
  END IF;

  SELECT * INTO v_item
  FROM public.reports
  WHERE id = v_claim.report_item_id
  FOR UPDATE;

  UPDATE public.claims
  SET
    status = 'Ditolak',
    rejection_reason = '[Verifikasi Fisik Pos] ' || v_reason,
    verified_online_by = COALESCE(verified_online_by, v_profile.id),
    verified_online_by_name = COALESCE(verified_online_by_name, v_profile.full_name)
  WHERE id = v_claim.id;

  IF FOUND AND v_item.id IS NOT NULL AND v_item.is_active AND v_item.status <> 'Sudah Dikembalikan' THEN
    v_next_status := CASE
      WHEN EXISTS (
        SELECT 1 FROM public.claims
        WHERE report_item_id = v_claim.report_item_id AND status = 'Sudah Dikembalikan'
      ) THEN 'Sudah Dikembalikan'::public.item_status
      WHEN EXISTS (
        SELECT 1 FROM public.claims
        WHERE report_item_id = v_claim.report_item_id AND status = 'Disetujui'
      ) THEN 'Menunggu Pengambilan'::public.item_status
      WHEN EXISTS (
        SELECT 1 FROM public.claims
        WHERE report_item_id = v_claim.report_item_id
          AND status IN ('Menunggu Pemeriksaan', 'Memerlukan Informasi Tambahan')
      ) THEN 'Dalam Proses Klaim'::public.item_status
      ELSE 'Diterima Satpam'::public.item_status
    END;

    IF v_next_status IS DISTINCT FROM v_item.status THEN
      UPDATE public.reports
      SET status = v_next_status
      WHERE id = v_claim.report_item_id;

      INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
      VALUES (
        v_claim.report_item_id,
        'Penyerahan Fisik Ditolak (Lapis 2)',
        CASE
          WHEN v_next_status = 'Diterima Satpam'
            THEN 'Identitas pengambil tidak sesuai (' || v_reason || '). Barang tetap tersimpan di Pos Satpam.'
          ELSE 'Identitas pengambil tidak sesuai (' || v_reason || '). Barang kembali menunggu proses klaim lain.'
        END,
        v_profile.id
      );
    END IF;
  END IF;

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Satpam',
    'Tolak Penyerahan ' || COALESCE(v_item.item_code, v_item.report_number),
    v_reason
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_reject_pickup(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_reject_pickup(uuid, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. SATPAM INCOMING / REPORT REVISION RPCs
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_confirm_handover(
  p_report_id uuid,
  p_locker_code text,
  p_verified_traits_note text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_item public.reports%ROWTYPE;
  v_locker text := trim(COALESCE(p_locker_code, ''));
  v_note text := trim(COALESCE(p_verified_traits_note, ''));
  v_code text;
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'satpam' AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Satpam aktif yang dapat mengonfirmasi penerimaan fisik.';
  END IF;

  IF v_locker = '' THEN
    RAISE EXCEPTION 'Lokasi loker penyimpanan wajib diisi.';
  END IF;

  SELECT * INTO v_item
  FROM public.reports
  WHERE id = p_report_id
  FOR UPDATE;

  IF NOT FOUND
     OR v_item.is_active = false
     OR v_item.kind <> 'Barang Ditemukan'
     OR v_item.status <> 'Menunggu Penyerahan Fisik' THEN
    RAISE EXCEPTION 'Laporan temuan tidak valid atau sudah diproses.';
  END IF;

  UPDATE public.reports
  SET
    locker_code = v_locker,
    satpam_note = NULL,
    special_traits = CASE
      WHEN v_note = '' THEN special_traits
      ELSE special_traits || ' [Catatan Pos: ' || v_note || ']'
    END,
    received_by_satpam_id = v_profile.id,
    received_by_satpam_name = v_profile.full_name,
    status = 'Diterima Satpam'
  WHERE id = p_report_id
  RETURNING item_code INTO v_code;

  INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
  VALUES (
    p_report_id,
    'Diterima Pos Satpam',
    'Fisik diterima oleh ' || v_profile.full_name || ', kode ' || v_code || ', ' || v_locker || '.',
    v_profile.id
  );

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Satpam',
    'Konfirmasi Penerimaan ' || v_code,
    'Fisik ' || v_item.name || ' diterima di ' || v_locker || ', tayang di publik.'
  );

  RETURN v_code;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_confirm_handover(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_confirm_handover(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_request_incoming_info(
  p_report_id uuid,
  p_note text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_item public.reports%ROWTYPE;
  v_note text := trim(COALESCE(p_note, ''));
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'satpam' AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Satpam aktif yang dapat meminta perbaikan laporan.';
  END IF;

  IF v_note = '' THEN
    RAISE EXCEPTION 'Catatan perbaikan wajib diisi.';
  END IF;

  SELECT * INTO v_item
  FROM public.reports
  WHERE id = p_report_id
  FOR UPDATE;

  IF NOT FOUND
     OR v_item.is_active = false
     OR v_item.kind <> 'Barang Ditemukan'
     OR v_item.status <> 'Menunggu Penyerahan Fisik' THEN
    RAISE EXCEPTION 'Laporan temuan tidak valid atau sudah diproses.';
  END IF;

  UPDATE public.reports
  SET satpam_note = v_note
  WHERE id = p_report_id;

  INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
  VALUES (
    p_report_id,
    'Perlu Perbaikan Informasi (Pos Satpam)',
    v_profile.full_name || ' meminta perbaikan laporan: ' || v_note,
    v_profile.id
  );

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Satpam',
    'Minta Perbaikan Barang Masuk #' || v_item.report_number,
    v_note
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_request_incoming_info(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_request_incoming_info(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_update_incoming_info(
  p_report_id uuid,
  p_specific_location text,
  p_special_traits text,
  p_photo_path text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_item public.reports%ROWTYPE;
  v_location text := trim(COALESCE(p_specific_location, ''));
  v_traits text := trim(COALESCE(p_special_traits, ''));
  v_photo text := NULLIF(trim(COALESCE(p_photo_path, '')), '');
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND status = 'Aktif' AND role = 'pelapor';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Akun tidak aktif atau sesi tidak valid.';
  END IF;

  IF v_location = '' OR v_traits = '' THEN
    RAISE EXCEPTION 'Lokasi spesifik dan ciri khusus wajib diisi.';
  END IF;

  IF v_photo IS NOT NULL AND split_part(v_photo, '/', 1) <> auth.uid()::text THEN
    RAISE EXCEPTION 'Foto laporan harus berasal dari folder akun Anda.';
  END IF;

  SELECT * INTO v_item
  FROM public.reports
  WHERE id = p_report_id
    AND reporter_id = auth.uid()
    AND kind = 'Barang Ditemukan'
    AND status = 'Menunggu Penyerahan Fisik'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Laporan temuan tidak valid atau sudah diproses.';
  END IF;

  UPDATE public.reports
  SET
    specific_location = v_location,
    special_traits = v_traits,
    photo_path = COALESCE(v_photo, photo_path),
    satpam_note = NULL
  WHERE id = p_report_id;

  INSERT INTO public.report_timeline_entries (report_id, title, description, created_by)
  VALUES (
    p_report_id,
    'Informasi Laporan Diperbarui Pelapor',
    v_profile.full_name || ' melengkapi data laporan temuan untuk dicek ulang di pos.',
    v_profile.id
  );

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Pelapor',
    'Perbarui Laporan Temuan #' || v_item.report_number,
    'Melengkapi informasi lokasi/ciri khusus untuk verifikasi fisik Pos Satpam.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_update_incoming_info(uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_update_incoming_info(uuid, text, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. ADMIN RPCs
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.rpc_admin_create_account(
  p_full_name text,
  p_username text,
  p_password text,
  p_whatsapp text,
  p_role public.user_role
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_admin public.profiles%ROWTYPE;
  v_user_id uuid := gen_random_uuid();
  v_name text := trim(COALESCE(p_full_name, ''));
  v_username text := trim(COALESCE(p_username, ''));
  v_whatsapp text := trim(COALESCE(p_whatsapp, ''));
  v_email text;
  v_sub_role_label text;
BEGIN
  SELECT * INTO v_admin
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'admin' AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Admin aktif yang dapat membuat akun.';
  END IF;

  IF p_role IS NULL OR p_role NOT IN ('pelapor', 'admin') THEN
    RAISE EXCEPTION 'Peran akun tidak valid.';
  END IF;

  IF char_length(v_name) NOT BETWEEN 2 AND 120 THEN
    RAISE EXCEPTION 'Nama lengkap harus berisi 2-120 karakter.';
  END IF;

  IF v_username !~ '^[a-zA-Z0-9._-]{3,60}$' THEN
    RAISE EXCEPTION 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung (3-60 karakter).';
  END IF;

  IF p_password IS NULL OR char_length(p_password) NOT BETWEEN 8 AND 128 THEN
    RAISE EXCEPTION 'Password harus berisi 8-128 karakter.';
  END IF;

  IF char_length(v_whatsapp) NOT BETWEEN 8 AND 30 THEN
    RAISE EXCEPTION 'Nomor WhatsApp harus berisi 8-30 karakter.';
  END IF;

  v_email := lower(v_username) || '@findit.local';
  v_sub_role_label := CASE
    WHEN p_role = 'admin' THEN 'Admin IT'
    ELSE 'Mahasiswa'
  END;

  IF EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE lower(username) = lower(v_username)
  ) OR EXISTS (
    SELECT 1
    FROM auth.users
    WHERE lower(email) = lower(v_email)
  ) THEN
    RAISE EXCEPTION 'Username "%" sudah digunakan.', v_username;
  END IF;

  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    v_user_id,
    'authenticated',
    'authenticated',
    v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(),
    jsonb_build_object(
      'provider', 'email',
      'providers', jsonb_build_array('email'),
      'role', p_role
    ),
    jsonb_build_object(
      'username', v_username,
      'full_name', v_name,
      'sub_role_label', v_sub_role_label,
      'whatsapp', v_whatsapp
    ),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  INSERT INTO auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  )
  VALUES (
    gen_random_uuid(),
    v_user_id,
    v_user_id::text,
    jsonb_build_object(
      'sub', v_user_id::text,
      'email', v_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
  );

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_admin.id,
    v_admin.full_name,
    'Admin',
    'Tambah Akun ' || v_sub_role_label || ' ' || v_username,
    'Membuat akun ' || v_name || ' dengan peran ' || p_role::text || '.'
  );

  RETURN v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_admin_create_account(text, text, text, text, public.user_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_admin_create_account(text, text, text, text, public.user_role) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_deactivate_report(
  p_report_id uuid,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_item public.reports%ROWTYPE;
  v_reason text := trim(COALESCE(p_reason, ''));
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'admin' AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Admin aktif yang dapat menonaktifkan laporan.';
  END IF;

  IF v_reason = '' THEN
    RAISE EXCEPTION 'Alasan penonaktifan wajib diisi.';
  END IF;

  SELECT * INTO v_item
  FROM public.reports
  WHERE id = p_report_id
  FOR UPDATE;

  IF NOT FOUND OR v_item.is_active = false THEN
    RAISE EXCEPTION 'Laporan tidak ditemukan atau sudah dinonaktifkan.';
  END IF;

  UPDATE public.reports
  SET is_active = false, status = 'Dinonaktifkan', deactivation_reason = v_reason
  WHERE id = p_report_id;

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Admin',
    'Nonaktifkan Laporan #' || v_item.report_number,
    v_reason
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_deactivate_report(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_deactivate_report(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_change_user_status(
  p_user_id uuid,
  p_status public.account_status,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_target public.profiles%ROWTYPE;
  v_reason text := trim(COALESCE(p_reason, ''));
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'admin' AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Admin aktif yang dapat mengubah status akun.';
  END IF;

  IF v_reason = '' THEN
    RAISE EXCEPTION 'Alasan perubahan status wajib diisi.';
  END IF;

  SELECT * INTO v_target
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Akun pengguna tidak ditemukan.';
  END IF;

  IF v_target.id = v_profile.id AND p_status = 'Nonaktif' THEN
    RAISE EXCEPTION 'Tidak dapat menonaktifkan akun Admin yang sedang aktif digunakan.';
  END IF;

  UPDATE public.profiles
  SET status = p_status
  WHERE id = p_user_id;

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Admin',
    CASE WHEN p_status = 'Nonaktif' THEN 'Nonaktifkan' ELSE 'Aktifkan' END || ' Akun ' || v_target.username,
    v_reason
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_change_user_status(uuid, public.account_status, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_change_user_status(uuid, public.account_status, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.rpc_admin_save_satpam(
  p_id uuid,
  p_full_name text,
  p_username text,
  p_password text,
  p_access_level text,
  p_status public.account_status
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_target public.profiles%ROWTYPE;
  v_id uuid := p_id;
  v_name text := trim(COALESCE(p_full_name, ''));
  v_username text := trim(COALESCE(p_username, ''));
  v_password text := trim(COALESCE(p_password, ''));
  v_access text := trim(COALESCE(p_access_level, 'Operasional Pos Satpam Penuh'));
  v_email text;
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid() AND role = 'admin' AND status = 'Aktif';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hanya Admin aktif yang dapat mengelola akun Satpam.';
  END IF;

  IF v_name = '' OR v_username = '' THEN
    RAISE EXCEPTION 'Nama lengkap dan username wajib diisi.';
  END IF;

  IF v_username !~ '^[a-zA-Z0-9._-]{3,60}$' THEN
    RAISE EXCEPTION 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung (3-60 karakter).';
  END IF;

  v_email := lower(v_username) || '@findit.local';

  IF EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE lower(username) = lower(v_username)
      AND (v_id IS NULL OR id <> v_id)
  ) THEN
    RAISE EXCEPTION 'Username "%" sudah digunakan oleh akun lain.', v_username;
  END IF;

  IF v_id IS NULL THEN
    IF v_password = '' THEN
      RAISE EXCEPTION 'Password wajib diisi untuk akun Satpam baru.';
    END IF;

    IF length(v_password) < 8 THEN
      RAISE EXCEPTION 'Password minimal 8 karakter.';
    END IF;

    v_id := gen_random_uuid();

    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change
    )
    VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_id,
      'authenticated',
      'authenticated',
      v_email,
      extensions.crypt(v_password, extensions.gen_salt('bf')),
      now(),
      jsonb_build_object(
        'provider', 'email',
        'providers', jsonb_build_array('email'),
        'role', 'satpam'
      ),
      jsonb_build_object(
        'username', v_username,
        'full_name', v_name,
        'sub_role_label', 'Satpam Dalam',
        'department', 'Pos Satpam Dalam FT Unmul',
        'whatsapp', '081200000000',
        'shift', 'Pos Satpam Dalam FT',
        'access_level', v_access
      ),
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    INSERT INTO auth.identities (
      id,
      user_id,
      provider_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    )
    VALUES (
      gen_random_uuid(),
      v_id,
      v_id::text,
      jsonb_build_object(
        'sub', v_id::text,
        'email', v_email,
        'email_verified', true,
        'phone_verified', false
      ),
      'email',
      now(),
      now(),
      now()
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
      v_id,
      v_username,
      v_name,
      'satpam',
      'Satpam Dalam',
      'Pos Satpam Dalam FT Unmul',
      '081200000000',
      p_status,
      'Pos Satpam Dalam FT',
      v_access
    )
    ON CONFLICT (id) DO UPDATE
    SET
      username = EXCLUDED.username,
      full_name = EXCLUDED.full_name,
      role = 'satpam',
      sub_role_label = 'Satpam Dalam',
      department = 'Pos Satpam Dalam FT Unmul',
      status = EXCLUDED.status,
      shift = EXCLUDED.shift,
      access_level = EXCLUDED.access_level;
  ELSE
    SELECT * INTO v_target
    FROM public.profiles
    WHERE id = v_id
    FOR UPDATE;

    IF NOT FOUND OR v_target.role <> 'satpam' THEN
      RAISE EXCEPTION 'Akun Satpam tidak ditemukan.';
    END IF;

    IF v_password <> '' AND length(v_password) < 8 THEN
      RAISE EXCEPTION 'Password minimal 8 karakter.';
    END IF;

    UPDATE auth.users
    SET
      email = v_email,
      raw_user_meta_data = jsonb_build_object(
        'username', v_username,
        'full_name', v_name,
        'sub_role_label', 'Satpam Dalam',
        'department', 'Pos Satpam Dalam FT Unmul',
        'whatsapp', v_target.whatsapp,
        'shift', 'Pos Satpam Dalam FT',
        'access_level', v_access
      ),
      encrypted_password = CASE
        WHEN v_password = '' THEN encrypted_password
        ELSE extensions.crypt(v_password, extensions.gen_salt('bf'))
      END,
      updated_at = now()
    WHERE id = v_id;

    UPDATE auth.identities
    SET
      identity_data = jsonb_build_object(
        'sub', v_id::text,
        'email', v_email,
        'email_verified', true,
        'phone_verified', false
      ),
      updated_at = now()
    WHERE provider = 'email' AND provider_id = v_id::text;

    UPDATE public.profiles
    SET
      username = v_username,
      full_name = v_name,
      access_level = v_access,
      status = p_status,
      sub_role_label = 'Satpam Dalam',
      shift = 'Pos Satpam Dalam FT'
    WHERE id = v_id;
  END IF;

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, reason_or_note)
  VALUES (
    v_profile.id,
    v_profile.full_name,
    'Admin',
    CASE WHEN p_id IS NULL THEN 'Tambah' ELSE 'Ubah' END || ' Akun Satpam ' || v_username,
    CASE WHEN p_id IS NULL THEN 'Menambahkan' ELSE 'Memperbarui' END || ' petugas ' || v_name || '.'
  );

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_admin_save_satpam(uuid, text, text, text, text, public.account_status) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_admin_save_satpam(uuid, text, text, text, text, public.account_status) TO authenticated;

COMMIT;
