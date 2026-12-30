do $$ begin
if not exists(select 1 from vault.secrets where name='afdp_guest_trial_pepper') then perform vault.create_secret(gen_random_uuid()::text||gen_random_uuid()::text,'afdp_guest_trial_pepper','HMAC pepper for free-trial identifiers'); end if;
end $$;
create table if not exists public.afdp_guest_trade_claims (
 visitor_hash text primary key,
 network_hash text not null unique,
 trade_hash text not null,
 claimed_at timestamptz not null default now()
);
alter table public.afdp_guest_trade_claims enable row level security;
revoke all on public.afdp_guest_trade_claims from public,anon,authenticated;
grant select,insert on public.afdp_guest_trade_claims to service_role;
CREATE OR REPLACE FUNCTION public.afdp_guest_trade_trial(p_visitor uuid, p_ip inet, p_fingerprint text, p_claim boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare pepper text; vh text; nh text; th text; prior public.afdp_guest_trade_claims%rowtype; net_key text;
begin
 if p_visitor is null or p_ip is null or (p_claim and (p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$')) then return jsonb_build_object('status','invalid');end if;
 select decrypted_secret into pepper from vault.decrypted_secrets where name='afdp_guest_trial_pepper';
 if pepper is null then return jsonb_build_object('status','unavailable');end if;
 net_key:=case when family(p_ip)=6 then network(set_masklen(p_ip,64))::text else host(p_ip) end;
 vh:=encode(extensions.hmac(p_visitor::text,pepper,'sha256'),'hex');
 nh:=encode(extensions.hmac(net_key,pepper,'sha256'),'hex');
 th:=case when p_claim then encode(extensions.hmac(p_fingerprint,pepper,'sha256'),'hex') else null end;
 if p_claim then
   insert into public.afdp_guest_trade_claims(visitor_hash,network_hash,trade_hash) values(vh,nh,th) on conflict do nothing;
   if found then return jsonb_build_object('status','granted');end if;
 end if;
 select * into prior from public.afdp_guest_trade_claims where visitor_hash=vh;
 if found then
   if p_claim and prior.trade_hash=th then return jsonb_build_object('status','granted','replayed',true);end if;
   return jsonb_build_object('status','used');
 end if;
 if exists(select 1 from public.afdp_guest_trade_claims where network_hash=nh) then return jsonb_build_object('status','used');end if;
 return jsonb_build_object('status',case when p_claim then 'unavailable' else 'available' end);
end $function$
;
revoke all on function public.afdp_guest_trade_trial(uuid,inet,text,boolean) from public,anon,authenticated;
grant execute on function public.afdp_guest_trade_trial(uuid,inet,text,boolean) to service_role;