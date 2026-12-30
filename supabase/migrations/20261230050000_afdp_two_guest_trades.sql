-- Retain existing first claims and allow exactly one additional distinct claim.
alter table public.afdp_guest_trade_claims add column if not exists second_trade_hash text, add column if not exists second_network_hash text, add column if not exists second_claimed_at timestamptz;
create index if not exists afdp_guest_second_network_idx on public.afdp_guest_trade_claims(second_network_hash);
CREATE OR REPLACE FUNCTION public.afdp_guest_trade_trial(p_visitor uuid,p_ip inet,p_fingerprint text,p_claim boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
declare pepper text; vh text; nh text; th text; prior public.afdp_guest_trade_claims%rowtype; net_key text; n integer;
begin
 if p_visitor is null or p_ip is null or (p_claim and (p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$')) then return jsonb_build_object('status','invalid');end if;
 select decrypted_secret into pepper from vault.decrypted_secrets where name='afdp_guest_trial_pepper';
 if pepper is null then return jsonb_build_object('status','unavailable');end if;
 net_key:=case when family(p_ip)=6 then network(set_masklen(p_ip,64))::text else host(p_ip) end;
 vh:=encode(extensions.hmac(p_visitor::text,pepper,'sha256'),'hex');
 nh:=encode(extensions.hmac(net_key,pepper,'sha256'),'hex');
 th:=case when p_claim then encode(extensions.hmac(p_fingerprint,pepper,'sha256'),'hex') else null end;
 -- Serialize claim admission across both network columns, including cross-network changes.
 if p_claim then perform pg_advisory_xact_lock(hashtextextended('afdp_guest_trade_trial_v2',0));end if;
 select * into prior from public.afdp_guest_trade_claims where visitor_hash=vh;
 if found then
   n:=case when prior.second_trade_hash is null then 1 else 0 end;
   if p_claim and (prior.trade_hash=th or prior.second_trade_hash=th) then return jsonb_build_object('status','granted','remaining',n,'replayed',true);end if;
   if n=0 then return jsonb_build_object('status','used','remaining',0);end if;
   if exists(select 1 from public.afdp_guest_trade_claims where visitor_hash<>vh and (network_hash=nh or second_network_hash=nh)) then return jsonb_build_object('status','used','remaining',0);end if;
   if not p_claim then return jsonb_build_object('status','available','remaining',1);end if;
   update public.afdp_guest_trade_claims set second_trade_hash=th,second_network_hash=nh,second_claimed_at=now() where visitor_hash=vh and second_trade_hash is null;
   if found then return jsonb_build_object('status','granted','remaining',0);end if;
   return jsonb_build_object('status','used','remaining',0);
 end if;
 if exists(select 1 from public.afdp_guest_trade_claims where network_hash=nh or second_network_hash=nh) then return jsonb_build_object('status','used','remaining',0);end if;
 if not p_claim then return jsonb_build_object('status','available','remaining',2);end if;
 insert into public.afdp_guest_trade_claims(visitor_hash,network_hash,trade_hash) values(vh,nh,th);
 return jsonb_build_object('status','granted','remaining',1);
end $function$;
revoke all on function public.afdp_guest_trade_trial(uuid,inet,text,boolean) from public,anon,authenticated;
grant execute on function public.afdp_guest_trade_trial(uuid,inet,text,boolean) to service_role;
