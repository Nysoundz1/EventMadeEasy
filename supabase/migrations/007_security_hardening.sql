-- Comprehensive Database Security Hardening:
-- 1. Restrict column-level SELECT on public.events so anon/authenticated cannot read kiosk_pin or SMS templates
-- 2. Revoke direct anonymous PostgREST INSERT on participants and booking_inquiries (enforce server API validation & throttling)
-- 3. Wrap private.get_my_role() calls in SELECT across RLS policies
-- 4. Add private.rate_limits table + service_role-only public.rate_limit_action RPC for distributed brute-force & spam protection

-- ============================================================================
-- 1. COLUMN-LEVEL & TABLE PRIVILEGE HARDENING
-- ============================================================================
REVOKE ALL ON public.events FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id,
  slug,
  title,
  category,
  description,
  venue,
  start_date,
  end_date,
  banner_url,
  capacity,
  is_published,
  status,
  created_at
) ON public.events TO anon;

GRANT SELECT (
  id,
  slug,
  title,
  category,
  description,
  venue,
  start_date,
  end_date,
  banner_url,
  capacity,
  is_published,
  status,
  created_by,
  created_at
) ON public.events TO authenticated;

GRANT INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;

REVOKE ALL ON public.participants FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.participants TO authenticated;
GRANT ALL ON public.participants TO service_role;

REVOKE ALL ON public.booking_inquiries FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.booking_inquiries TO authenticated;
GRANT ALL ON public.booking_inquiries TO service_role;

REVOKE ALL ON public.sms_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.sms_logs TO authenticated;
GRANT ALL ON public.sms_logs TO service_role;

REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

-- ============================================================================
-- 2. TIGHTEN RLS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS "Profiles select own or admin" ON public.profiles;
CREATE POLICY "Profiles select own or admin"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR (SELECT private.get_my_role()) = 'admin'
  );

DROP POLICY IF EXISTS "Admins can update user profiles" ON public.profiles;
CREATE POLICY "Admins can update user profiles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.get_my_role()) = 'admin')
  WITH CHECK ((SELECT private.get_my_role()) = 'admin');

DROP POLICY IF EXISTS "Authenticated can view published, staff, or owning organizer events" ON public.events;
CREATE POLICY "Authenticated can view published, staff, or owning organizer events"
  ON public.events
  FOR SELECT
  TO authenticated
  USING (
    is_published = true
    OR (SELECT private.get_my_role()) IN ('admin', 'staff')
    OR ((SELECT private.get_my_role()) = 'organizer' AND created_by = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "Admin and staff can insert events" ON public.events;
CREATE POLICY "Admin and staff can insert events"
  ON public.events
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.get_my_role()) IN ('admin', 'staff'));

DROP POLICY IF EXISTS "Admin and staff can update events" ON public.events;
CREATE POLICY "Admin and staff can update events"
  ON public.events
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.get_my_role()) IN ('admin', 'staff'))
  WITH CHECK ((SELECT private.get_my_role()) IN ('admin', 'staff'));

DROP POLICY IF EXISTS "Admin and staff can delete events" ON public.events;
CREATE POLICY "Admin and staff can delete events"
  ON public.events
  FOR DELETE
  TO authenticated
  USING ((SELECT private.get_my_role()) IN ('admin', 'staff'));

-- Remove direct anon inserts on participants & booking_inquiries (must flow through server API routes)
DROP POLICY IF EXISTS "Anon can register online for published active events" ON public.participants;
DROP POLICY IF EXISTS "Authenticated can register online or staff insert participants" ON public.participants;
CREATE POLICY "Admin and staff can insert participants"
  ON public.participants
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.get_my_role()) IN ('admin', 'staff'));

DROP POLICY IF EXISTS "Participants select for staff or owning organizer" ON public.participants;
CREATE POLICY "Participants select for staff or owning organizer"
  ON public.participants
  FOR SELECT
  TO authenticated
  USING (
    (SELECT private.get_my_role()) IN ('admin', 'staff')
    OR (
      (SELECT private.get_my_role()) = 'organizer'
      AND EXISTS (
        SELECT 1
        FROM public.events e
        WHERE e.id = event_id
          AND e.created_by = (SELECT auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "Admin and staff can update participants" ON public.participants;
CREATE POLICY "Admin and staff can update participants"
  ON public.participants
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.get_my_role()) IN ('admin', 'staff'))
  WITH CHECK ((SELECT private.get_my_role()) IN ('admin', 'staff'));

DROP POLICY IF EXISTS "Admin and staff can delete participants" ON public.participants;
CREATE POLICY "Admin and staff can delete participants"
  ON public.participants
  FOR DELETE
  TO authenticated
  USING ((SELECT private.get_my_role()) IN ('admin', 'staff'));

DROP POLICY IF EXISTS "Admin and staff can view sms logs" ON public.sms_logs;
CREATE POLICY "Admin and staff can view sms logs"
  ON public.sms_logs
  FOR SELECT
  TO authenticated
  USING ((SELECT private.get_my_role()) IN ('admin', 'staff'));

DROP POLICY IF EXISTS "Admin and staff can insert sms logs" ON public.sms_logs;
CREATE POLICY "Admin and staff can insert sms logs"
  ON public.sms_logs
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.get_my_role()) IN ('admin', 'staff'));

DROP POLICY IF EXISTS "Public can submit new booking inquiries" ON public.booking_inquiries;
DROP POLICY IF EXISTS "Admins can view booking inquiries" ON public.booking_inquiries;
CREATE POLICY "Admins can view booking inquiries"
  ON public.booking_inquiries
  FOR SELECT
  TO authenticated
  USING ((SELECT private.get_my_role()) = 'admin');

DROP POLICY IF EXISTS "Admins can update booking inquiries" ON public.booking_inquiries;
CREATE POLICY "Admins can update booking inquiries"
  ON public.booking_inquiries
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.get_my_role()) = 'admin')
  WITH CHECK ((SELECT private.get_my_role()) = 'admin');

DROP POLICY IF EXISTS "Admins can delete booking inquiries" ON public.booking_inquiries;
CREATE POLICY "Admins can delete booking inquiries"
  ON public.booking_inquiries
  FOR DELETE
  TO authenticated
  USING ((SELECT private.get_my_role()) = 'admin');

-- Storage policies on event-banners wrapped in SELECT
DROP POLICY IF EXISTS "Admin and staff can upload event banners" ON storage.objects;
CREATE POLICY "Admin and staff can upload event banners"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'event-banners'
    AND (SELECT private.get_my_role()) IN ('admin', 'staff')
  );

DROP POLICY IF EXISTS "Admin and staff can update event banners" ON storage.objects;
CREATE POLICY "Admin and staff can update event banners"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'event-banners'
    AND (SELECT private.get_my_role()) IN ('admin', 'staff')
  )
  WITH CHECK (
    bucket_id = 'event-banners'
    AND (SELECT private.get_my_role()) IN ('admin', 'staff')
  );

DROP POLICY IF EXISTS "Admin and staff can delete event banners" ON storage.objects;
CREATE POLICY "Admin and staff can delete event banners"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'event-banners'
    AND (SELECT private.get_my_role()) IN ('admin', 'staff')
  );

-- ============================================================================
-- 3. DISTRIBUTED RATE LIMITER (PRIVATE SCHEMA + SERVICE_ROLE-ONLY RPC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS private.rate_limits (
  key text PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 0,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  blocked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE private.rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE private.rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE private.rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.rate_limit_action(
  p_key text,
  p_action text,
  p_max_attempts integer,
  p_window_seconds integer,
  p_block_seconds integer DEFAULT 0
)
RETURNS TABLE (
  allowed boolean,
  remaining integer,
  retry_after_seconds integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := now();
  v_attempts integer;
  v_window_start timestamptz;
  v_blocked_until timestamptz;
  v_is_blocked boolean;
BEGIN
  IF p_key IS NULL OR char_length(trim(p_key)) = 0 OR p_max_attempts <= 0 OR p_window_seconds <= 0 THEN
    RETURN QUERY SELECT true, GREATEST(0, COALESCE(p_max_attempts, 1)), 0;
    RETURN;
  END IF;

  IF random() < 0.02 THEN
    DELETE FROM private.rate_limits
    WHERE updated_at < v_now - interval '24 hours';
  END IF;

  IF p_action = 'reset' THEN
    DELETE FROM private.rate_limits WHERE key = p_key;
    RETURN QUERY SELECT true, p_max_attempts, 0;
    RETURN;
  END IF;

  IF p_action = 'check' THEN
    SELECT rl.attempts, rl.window_started_at, rl.blocked_until
    INTO v_attempts, v_window_start, v_blocked_until
    FROM private.rate_limits rl
    WHERE rl.key = p_key;

    IF v_blocked_until IS NOT NULL AND v_blocked_until > v_now THEN
      RETURN QUERY SELECT
        false,
        0,
        GREATEST(1, ceil(extract(epoch FROM (v_blocked_until - v_now)))::integer);
      RETURN;
    END IF;

    IF v_window_start IS NULL
      OR v_window_start + make_interval(secs => p_window_seconds) <= v_now
      OR (v_blocked_until IS NOT NULL AND v_blocked_until <= v_now)
    THEN
      RETURN QUERY SELECT true, p_max_attempts, 0;
      RETURN;
    END IF;

    RETURN QUERY SELECT
      (v_attempts < p_max_attempts),
      GREATEST(0, p_max_attempts - v_attempts),
      CASE
        WHEN v_attempts >= p_max_attempts THEN
          GREATEST(1, ceil(extract(epoch FROM ((v_window_start + make_interval(secs => p_window_seconds)) - v_now)))::integer)
        ELSE 0
      END;
    RETURN;
  END IF;

  -- 'hit' (records a failure; blocks on >= p_max_attempts) or 'consume' (counts usage; blocks on > p_max_attempts)
  INSERT INTO private.rate_limits (key, attempts, window_started_at, blocked_until, updated_at)
  VALUES (
    p_key,
    1,
    v_now,
    CASE
      WHEN p_action = 'hit' AND p_max_attempts <= 1 AND p_block_seconds > 0
        THEN v_now + make_interval(secs => p_block_seconds)
      ELSE NULL
    END,
    v_now
  )
  ON CONFLICT (key) DO UPDATE SET
    attempts = CASE
      WHEN private.rate_limits.blocked_until IS NOT NULL AND private.rate_limits.blocked_until > v_now
        THEN private.rate_limits.attempts
      WHEN private.rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now
        OR (private.rate_limits.blocked_until IS NOT NULL AND private.rate_limits.blocked_until <= v_now)
        THEN 1
      ELSE private.rate_limits.attempts + 1
    END,
    window_started_at = CASE
      WHEN private.rate_limits.blocked_until IS NOT NULL AND private.rate_limits.blocked_until > v_now
        THEN private.rate_limits.window_started_at
      WHEN private.rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now
        OR (private.rate_limits.blocked_until IS NOT NULL AND private.rate_limits.blocked_until <= v_now)
        THEN v_now
      ELSE private.rate_limits.window_started_at
    END,
    blocked_until = CASE
      WHEN private.rate_limits.blocked_until IS NOT NULL AND private.rate_limits.blocked_until > v_now
        THEN private.rate_limits.blocked_until
      WHEN p_block_seconds > 0 AND (
        CASE
          WHEN private.rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= v_now
            OR (private.rate_limits.blocked_until IS NOT NULL AND private.rate_limits.blocked_until <= v_now)
            THEN 1
          ELSE private.rate_limits.attempts + 1
        END
      ) >= CASE WHEN p_action = 'hit' THEN p_max_attempts ELSE p_max_attempts + 1 END
        THEN v_now + make_interval(secs => p_block_seconds)
      ELSE NULL
    END,
    updated_at = v_now
  RETURNING
    private.rate_limits.attempts,
    private.rate_limits.window_started_at,
    private.rate_limits.blocked_until
  INTO v_attempts, v_window_start, v_blocked_until;

  v_is_blocked := (v_blocked_until IS NOT NULL AND v_blocked_until > v_now)
    OR (p_action = 'consume' AND v_attempts > p_max_attempts)
    OR (p_action = 'hit' AND v_attempts >= p_max_attempts);

  IF v_is_blocked THEN
    RETURN QUERY SELECT
      false,
      0,
      GREATEST(
        1,
        ceil(
          extract(
            epoch FROM (
              COALESCE(
                v_blocked_until,
                v_window_start + make_interval(secs => p_window_seconds)
              ) - v_now
            )
          )
        )::integer
      );
    RETURN;
  END IF;

  RETURN QUERY SELECT true, GREATEST(0, p_max_attempts - v_attempts), 0;
END;
$$;

REVOKE ALL ON FUNCTION public.rate_limit_action(text, text, integer, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_limit_action(text, text, integer, integer, integer) TO service_role;
