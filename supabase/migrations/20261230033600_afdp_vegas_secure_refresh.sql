create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;
do $$ begin
  if not exists (select 1 from vault.secrets where name='afdp_vegas_scheduler') then
    perform vault.create_secret(gen_random_uuid()::text || gen_random_uuid()::text,'afdp_vegas_scheduler','Internal Vegas sync authentication');
  end if;
end $$;
insert into public.odds_cache(id,response,fetched_at)
select 'afdp_vegas_sync_hash',jsonb_build_object('hash',encode(sha256(convert_to(decrypted_secret,'UTF8')),'hex')),now()
from vault.decrypted_secrets where name='afdp_vegas_scheduler'
on conflict(id) do update set response=excluded.response,fetched_at=excluded.fetched_at;
create or replace function public.claim_afdp_vegas_refresh(p_id text,p_seconds integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare claimed text;
begin
 if p_id not like 'afdp_vegas_market_%' or p_seconds not between 10 and 120 then return false; end if;
 insert into public.odds_cache(id,response,fetched_at,refreshing_until) values(p_id,'{}'::jsonb,'1970-01-01',now()+make_interval(secs=>p_seconds))
 on conflict(id) do update set refreshing_until=excluded.refreshing_until
 where public.odds_cache.refreshing_until is null or public.odds_cache.refreshing_until<now()
 returning id into claimed;
 return claimed is not null;
end $$;
revoke all on function public.claim_afdp_vegas_refresh(text,integer) from public,anon,authenticated;
grant execute on function public.claim_afdp_vegas_refresh(text,integer) to service_role;
