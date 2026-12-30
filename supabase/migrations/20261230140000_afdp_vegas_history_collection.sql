-- Reuse the existing Vault-backed scheduler secret. Serialize the bounded prop
-- collector instead of launching parallel provider calls against a shared quota.
-- Daily market and score jobs remain unchanged.
select cron.schedule('afdp-vegas-upcoming-props','20 */6 * * *',$job$
select net.http_post(url:='https://wizdxspglxpvvogiivsv.supabase.co/functions/v1/afdp-vegas',headers:=jsonb_build_object('Content-Type','application/json','x-afdp-sync',decrypted_secret),body:='{"mode":"collect"}'::jsonb,timeout_milliseconds:=120000)
from vault.decrypted_secrets where name='afdp_vegas_scheduler';
$job$);
