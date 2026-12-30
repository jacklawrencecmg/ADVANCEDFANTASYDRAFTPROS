select cron.schedule('afdp-vegas-daily-markets','5 13 * * *',$job$
select net.http_post(url:='https://wizdxspglxpvvogiivsv.supabase.co/functions/v1/afdp-vegas',headers:=jsonb_build_object('Content-Type','application/json','x-afdp-sync',decrypted_secret),body:=jsonb_build_object('mode',mode),timeout_milliseconds:=60000)
from vault.decrypted_secrets cross join unnest(array['lines','futures','divisions','wintotals','awards','events']) mode where name='afdp_vegas_scheduler';
$job$);
select cron.schedule('afdp-vegas-upcoming-props','20 13 * * *',$job$
select net.http_post(url:='https://wizdxspglxpvvogiivsv.supabase.co/functions/v1/afdp-vegas',headers:=jsonb_build_object('Content-Type','application/json','x-afdp-sync',s.decrypted_secret),body:=jsonb_build_object('mode','props','eventId',e->>'id'),timeout_milliseconds:=60000)
from vault.decrypted_secrets s cross join public.odds_cache c cross join lateral jsonb_array_elements(c.response->'events') e
where s.name='afdp_vegas_scheduler' and c.id='afdp_vegas_market_events'
and (e->>'startsAt')::timestamptz between now() and now()+interval '24 hours'
order by (e->>'startsAt')::timestamptz
limit (select least(16,greatest(0,coalesce((response->>'remaining')::integer,0)-50)/6) from public.odds_cache where id='afdp_vegas_market_events');
$job$);