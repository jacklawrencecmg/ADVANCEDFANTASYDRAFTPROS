select cron.schedule('afdp-vegas-daily-scores','30 13 * * *',$job$
select net.http_post(url:='https://wizdxspglxpvvogiivsv.supabase.co/functions/v1/afdp-vegas',headers:=jsonb_build_object('Content-Type','application/json','x-afdp-sync',decrypted_secret),body:='{"mode":"scores"}'::jsonb,timeout_milliseconds:=60000)
from vault.decrypted_secrets where name='afdp_vegas_scheduler';
$job$);