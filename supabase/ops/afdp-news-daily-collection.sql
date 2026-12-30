-- Production runbook for this project: provision one scoped scheduler credential
-- and schedule daily collection. Never return or store plaintext in GitHub.
-- Existing paid request authentication and all existing Vegas schedules are unchanged.
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'afdp_news_scheduler','AFDP daily news collector')
where not exists (select 1 from vault.secrets where name='afdp_news_scheduler');
insert into public.odds_cache(id,response,fetched_at,refreshing_until)
select 'afdp_news_sync_hash',jsonb_build_object('hash',encode(extensions.digest(decrypted_secret,'sha256'),'hex')),now(),null
from vault.decrypted_secrets where name='afdp_news_scheduler'
on conflict(id) do update set response=excluded.response,fetched_at=excluded.fetched_at,refreshing_until=null;
select cron.schedule('afdp-news-daily-collection','15 13 * * *',$job$
select net.http_post(url:='https://wizdxspglxpvvogiivsv.supabase.co/functions/v1/afdp-news',headers:=jsonb_build_object('Content-Type','application/json','x-afdp-news-sync',decrypted_secret),body:='{"mode":"collect"}'::jsonb,timeout_milliseconds:=120000)
from vault.decrypted_secrets where name='afdp_news_scheduler';
$job$);
