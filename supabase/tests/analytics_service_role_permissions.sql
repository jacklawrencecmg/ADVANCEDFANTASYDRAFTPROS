-- Run against a migrated AFDP database; read-only catalog assertions.
DO $$
DECLARE f regprocedure;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.reserve_trade_quota(uuid,uuid,text)'::regprocedure,
    'public.finalize_trade_quota(uuid,uuid,boolean,jsonb)'::regprocedure,
    'public.get_trade_quota_status(uuid)'::regprocedure,
    'public.get_trade_analysis_result(uuid,uuid,text)'::regprocedure,
    'public.begin_billing_reconciliation(text,text)'::regprocedure,
    'public.finalize_reconciliation(text,text,text,bigint,uuid,text,boolean,text,text,text,text,text)'::regprocedure,
    'public.upsert_stripe_event(text,text,bigint,uuid,text,text,jsonb,text,text,text,text,text,text)'::regprocedure,
    'public.claim_trial_for_user(uuid)'::regprocedure
  ] LOOP
    IF has_function_privilege('anon', f, 'EXECUTE')
       OR has_function_privilege('authenticated', f, 'EXECUTE')
       OR NOT has_function_privilege('service_role', f, 'EXECUTE') THEN
      RAISE EXCEPTION 'Unexpected API access for %', f;
    END IF;
  END LOOP;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.analytics_events'::regclass)
     OR has_table_privilege('anon', 'public.analytics_events', 'SELECT')
     OR has_table_privilege('authenticated', 'public.analytics_events', 'SELECT')
     OR NOT has_table_privilege('anon', 'public.analytics_events', 'INSERT')
     OR NOT has_table_privilege('service_role', 'public.analytics_events', 'SELECT') THEN
    RAISE EXCEPTION 'Unexpected analytics permissions';
  END IF;
END $$;
