CREATE OR REPLACE FUNCTION public.get_trade_quota_status(p_user_id uuid)
 RETURNS TABLE(limit_per_day integer, used_count integer, reserved_count integer, remaining_count integer, quota_date text, is_unlimited boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_plan TEXT;
  v_today DATE;
  v_used INT;
  v_reserved INT;
BEGIN
  v_today := (now() AT TIME ZONE 'UTC')::date;

  -- Fetch authoritative plan
  SELECT plan INTO v_plan FROM public.users WHERE id = p_user_id;

  IF v_plan IS NULL THEN
    RETURN QUERY SELECT 0, 0, 0, 0, v_today::TEXT, false;
    RETURN;
  END IF;

  -- Paid users unlimited
  IF v_plan IN ('pro', 'elite') THEN
    RETURN QUERY SELECT 999, 0, 0, 999, v_today::TEXT, true;
    RETURN;
  END IF;

  -- Free users: count SUCCEEDED analyses LIFETIME
  SELECT COUNT(*) INTO v_used
  FROM public.trade_analysis_usage
  WHERE user_id = p_user_id AND status = 'succeeded';

  -- Count active (non-expired) reservations LIFETIME
  SELECT COUNT(*) INTO v_reserved
  FROM public.trade_analysis_usage
  WHERE user_id = p_user_id
    AND status = 'reserved'
    AND expires_at > now();

  -- Registered free accounts have no further AI trials; the guest preview is separate.
  RETURN QUERY SELECT 0, v_used, v_reserved, 0, v_today::TEXT, false;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.reserve_trade_quota(p_user_id uuid, p_request_id uuid, p_request_fingerprint text)
 RETURNS TABLE(success boolean, error_message text, reservation_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_plan TEXT;
  v_today DATE;
  v_succeeded_count INT;
  v_reserved_count INT;
  v_new_id UUID;
  v_lock_key BIGINT;
BEGIN
  -- Get server UTC date (not client clock)
  v_today := (now() AT TIME ZONE 'UTC')::date;

  -- Lifetime quota: serialize all quota admissions for this user,
  -- including requests that cross a UTC date boundary.
  v_lock_key := hashtextextended(p_user_id::text, 0);
  PERFORM pg_advisory_xact_lock(v_lock_key);
  -- Lock is automatically released when the transaction ends.

  -- Fetch authoritative plan from public.users
  SELECT plan INTO v_plan FROM public.users WHERE id = p_user_id;

  IF v_plan IS NULL THEN
    RETURN QUERY SELECT false, 'profile_not_found'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- Paid users (pro, elite) are not quota-limited
  IF v_plan IN ('pro', 'elite') THEN
    RETURN QUERY SELECT true, NULL::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- Check if request_id already exists (idempotency)
  IF EXISTS (
    SELECT 1 FROM public.trade_analysis_usage
    WHERE user_id = p_user_id AND request_id = p_request_id
  ) THEN
    RETURN QUERY SELECT false, 'duplicate_request_id'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- Count successful analyses LIFETIME (all time, not just today)
  SELECT COUNT(*) INTO v_succeeded_count
  FROM public.trade_analysis_usage
  WHERE user_id = p_user_id AND status = 'succeeded';

  -- Count active (non-expired) reservations LIFETIME
  -- Note: reservations auto-expire after 5 minutes, so stale reservations don't block new attempts
  SELECT COUNT(*) INTO v_reserved_count
  FROM public.trade_analysis_usage
  WHERE user_id = p_user_id
    AND status = 'reserved'
    AND expires_at > now();

  -- Registered free accounts have no additional AI analyses.
  IF (v_succeeded_count + v_reserved_count) >= 0 THEN
    RETURN QUERY SELECT false, 'lifetime_limit_reached'::TEXT, NULL::UUID;
    RETURN;
  END IF;

  -- Reserve a slot
  v_new_id := gen_random_uuid();
  INSERT INTO public.trade_analysis_usage (
    id, user_id, quota_date, request_id, request_fingerprint, status, created_at, expires_at
  ) VALUES (
    v_new_id, p_user_id, v_today, p_request_id, p_request_fingerprint, 'reserved', now(), now() + INTERVAL '5 minutes'
  );

  RETURN QUERY SELECT true, NULL::TEXT, v_new_id;
END;
$function$
;
