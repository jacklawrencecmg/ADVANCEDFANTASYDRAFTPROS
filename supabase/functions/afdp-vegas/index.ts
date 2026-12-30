import { createClient } from "npm:@supabase/supabase-js@2.39.0";
import { getSupabaseUrl, getSupabaseSecretKey } from "../_shared/supabase-keys.ts";
import { normalizeQuotes, PROP_MARKETS, normalizeScores, selectExtraProps, snapshotId, collectionEvents, futureCoverage, historicalRequest, historicalQuotes, HISTORICAL_MARKETS, providerLeaseId } from "./markets.ts";

import {SPORTS_DATA_PROVIDER,sportsDataPath,sportsDataFutures,nflSeason,sportsDataWeekPath,sportsDataWeeklyQuotes} from "./sportsdataio.ts";

const prefix="afdp_vegas_market_";
const allowed = new Set(["lines","futures","divisions","wintotals","awards","props","events","history","scores"]);
const ttl: Record<string,number> = {lines:30,events:30,futures:360,divisions:360,wintotals:360,awards:360,props:180,scores:720};
const provider="The Odds API";
let remaining:number|null=null;
class ProviderError extends Error { constructor(public status:number){super("Provider HTTP "+status)} }
async function api(path:string,params:Record<string,string>={},onQuota?:(value:number|null)=>void){
  const key=Deno.env.get("THE_ODDS_API"); if(!key)throw new ProviderError(503);
  const url=new URL("https://api.the-odds-api.com/v4/"+path);
  for(const [k,v] of Object.entries({...params,apiKey:key}))url.searchParams.set(k,v);
  const r=await fetch(url,{signal:AbortSignal.timeout(12000)});
  const q=r.headers.get("x-requests-remaining");
  const quota=q!==null&&q.trim()!==""&&Number.isFinite(Number(q))?Number(q):null;
  if(quota!==null)remaining=quota;
  onQuota?.(quota);
  if(!r.ok)throw new ProviderError(r.status);
  return r.json();
}
function payload(mode:string,quotes:any[],extra:any={}){
  return {mode,provider,fetchedAt:new Date().toISOString(),status:quotes.length?"available":"unavailable",quotes,...extra};
}
async function alternativeFutures(mode:string,db:any){
  const key=Deno.env.get("SPORTSDATAIO_API_KEY");
  const group=Deno.env.get("SPORTSDATAIO_SPORTSBOOK_GROUP");
  const season=nflSeason(),path=sportsDataPath(season,group);
  if(!key||!path)return {status:"not_configured",quotes:[]};
  const id=providerLeaseId("sdio_futures",season+"_"+group);
  const old=await db.from("odds_cache").select("response,fetched_at").eq("id",id).maybeSingle();
  if(old.error)throw Error("SportsDataIO cache query");
  const use=(r:any)=>({status:r.status,quotes:(r.quotes?.[mode]||[]).filter((q:any)=>Date.parse(q.startsAt)>Date.now()),advertised:r.advertised?.includes(mode)===true,checkedAt:r.checkedAt});
  if(old.data?.response&&Date.now()-Date.parse(old.data.fetched_at)<3600000)return use(old.data.response);
  const lease=await db.rpc("claim_afdp_vegas_refresh",{p_id:id,p_seconds:120});
  if(lease.error)throw Error("SportsDataIO lease");
  if(!lease.data)return {status:"refreshing",quotes:[]};
  let result:any;
  try{
    const response=await fetch("https://api.sportsdata.io/v3/nfl/odds/json/"+path,{headers:{"Ocp-Apim-Subscription-Key":key,"Accept":"application/json"},signal:AbortSignal.timeout(12000)});
    if(!response.ok)result={status:response.status===401||response.status===403?"not_authorized":"unavailable",quotes:{},advertised:[]};
    else {const normalized=sportsDataFutures(await response.json(),season);result={status:"checked",...normalized};}
  }catch{result={status:"unavailable",quotes:{},advertised:[]};}
  result.checkedAt=new Date().toISOString();
  const written=await db.from("odds_cache").upsert({id,response:result,fetched_at:result.checkedAt,refreshing_until:null});
  if(written.error)throw Error("SportsDataIO cache write");
  return use(result);
}
async function futuresFallback(mode:string,db:any,extra:any){
  const alternate=await alternativeFutures(mode,db);
  const coverage={...extra.coverage,secondary:{provider:SPORTS_DATA_PROVIDER,status:alternate.status,advertised:alternate.advertised,checkedAt:alternate.checkedAt}};
  if(alternate.quotes.length)return payload(mode,alternate.quotes,{...extra,provider:SPORTS_DATA_PROVIDER,status:"available",coverage,reason:undefined});
  return payload(mode,[],{...extra,coverage,reason:alternate.status==="checked"?"No current verified bookmaker prices were returned by either configured feed.":extra.reason});
}
async function refresh(mode:string,event:string,db:any,scheduled=false,historyPage=0){
  if(mode==="history"){
    const {data,error}=await db.from("odds_archive").select("nfl_season,nfl_week,game_date,home_team,away_team,home_spread,away_spread,total,bookmakers_count,source,created_at").eq("source","api").order("created_at",{ascending:false}).limit(1000);
    if(error)throw new Error("archive query");
    const seen=new Set<string>();
    const archive=(data||[]).filter((x:any)=>{const k=[x.nfl_season,x.nfl_week,x.game_date,x.home_team,x.away_team].join("|");if(seen.has(k))return false;seen.add(k);return true;});
    const scoreRows=await db.from("odds_cache").select("response").like("id","afdp_vegas_score_%").limit(1000);
    if(scoreRows.error)throw new Error("scores query");
    const scores=(scoreRows.data||[]).map((x:any)=>x.response);
    const snapshotQuery=()=>db.from("odds_cache").select("id,fetched_at,response").like("id","afdp_vegas_snapshot_%").order("fetched_at",{ascending:false});
    const [props,other]=await Promise.all([snapshotQuery().like("id","%_props_%").range(historyPage*20,historyPage*20+20),snapshotQuery().not("id","like","%_props_%").range(historyPage*20,historyPage*20+20)]);
    if(props.error||other.error)throw new Error("snapshot query");
    const historyHasMore=(props.data?.length||0)>20||(other.data?.length||0)>20;
    const snapshots={data:[...(props.data||[]).slice(0,20),...(other.data||[]).slice(0,20)].sort((a:any,b:any)=>Date.parse(b.fetched_at)-Date.parse(a.fetched_at))};
    const probe=await db.from("odds_cache").select("response,fetched_at").eq("id","afdp_vegas_history_probe").maybeSingle();
    const historyAccess={status:probe.data?.response?.status==="available"?"verified":probe.data?.response?.providerStatus===401||probe.data?.response?.providerStatus===403?"not_authorized":"unverified",checkedAt:probe.data?.fetched_at||null,backfillEnabled:Deno.env.get("AFDP_VEGAS_HISTORY_ENABLED")==="true"};
    // No closing line or outcome implied; archives report precisely what was captured.
    return payload(mode,[],{status:archive.length||snapshots.data?.length?"available":"unavailable",archive,scores,historyPage,historyHasMore,historyAccess,snapshots:(snapshots.data||[]).map((x:any)=>({id:x.id,fetchedAt:x.fetched_at,mode:x.response.mode,source:x.response.source||"captured",provider:x.response.provider||provider,requestedAt:x.response.requestedAt||null,quotes:x.response.quotes||[]})),reason:"Only captured snapshots are shown; missing dates are not reconstructed. Results and closing prices are not verified."});
  }
  let sports:any;
  try{sports=await api("sports",{all:"true"});}catch(e){if(["futures","divisions","wintotals","awards"].includes(mode))return futuresFallback(mode,db,{reason:"Primary odds provider is unavailable."});throw e;}
  if(!Array.isArray(sports))throw new Error("invalid sports response");
  const discovered=sports.filter((x:any)=>x.active&&typeof x.key==="string"&&x.key.startsWith("americanfootball_nfl")).map((x:any)=>({key:x.key,title:x.title,description:x.description}));
  if(mode==="scores"){
    const raw=await api("sports/americanfootball_nfl/scores",{daysFrom:"3"});
    const scores=normalizeScores(raw);
    if(scores.length){const {error}=await db.from("odds_cache").upsert(scores.map((score:any)=>({id:"afdp_vegas_score_"+score.eventId,response:score,fetched_at:new Date().toISOString(),refreshing_until:null})));if(error)throw new Error("score persistence");}
    return payload(mode,[],{status:scores.length?"available":"unavailable",scoreCount:scores.length,remaining,discovered});
  }
  if(mode==="events"){
    const events=await api("sports/americanfootball_nfl/events");
    return payload(mode,[],{status:"available",events:(Array.isArray(events)?events:[]).filter((e:any)=>e.sport_key==="americanfootball_nfl"&&typeof e.id==="string"&&Date.parse(e.commence_time)>Date.now()).map((e:any)=>({id:e.id,home:e.home_team,away:e.away_team,startsAt:e.commence_time})),discovered,remaining});
  }
  if(remaining!==null&&remaining<(scheduled?56:10)){const extra={status:"unavailable",reason:"Provider quota reserve reached.",remaining,discovered};return ["futures","divisions","wintotals","awards"].includes(mode)?futuresFallback(mode,db,extra):payload(mode,[],extra);}
  let quotes:any[]=[];
  let coverage:any=undefined;
  if(mode==="lines"){
    const games=await api("sports/americanfootball_nfl/odds",{regions:"us",markets:"h2h,spreads,totals",oddsFormat:"american"});
    quotes=normalizeQuotes(games,["h2h","spreads","totals"],true);
  } else if(mode==="props"){
    const events=await api("sports/americanfootball_nfl/events");
    const requested=Array.isArray(events)&&events.find((x:any)=>x.id===event&&x.sport_key==="americanfootball_nfl"&&Date.parse(x.commence_time)>Date.now());
    if(!requested)return payload(mode,[],{reason:"No upcoming NFL event matches this selection.",remaining,discovered});
    const data=await api("sports/americanfootball_nfl/events/"+encodeURIComponent(event)+"/odds",{regions:"us",markets:PROP_MARKETS.join(","),oddsFormat:"american"});
    if(data?.id!==event||data?.sport_key!=="americanfootball_nfl")throw new Error("unexpected event");
    quotes=normalizeQuotes([data],PROP_MARKETS,true);
    coverage={requested:PROP_MARKETS,expanded:[],warning:undefined};
    // Discovery costs quota too; never consume the reserved credits for optional markets.
    if(remaining!==null&&remaining>11){
      try{
        const advertised=await api("sports/americanfootball_nfl/events/"+encodeURIComponent(event)+"/markets",{regions:"us"});
        const extra=selectExtraProps(advertised,event,remaining===null?null:remaining-(scheduled?40:0));
        if(extra.length){
          const expanded=await api("sports/americanfootball_nfl/events/"+encodeURIComponent(event)+"/odds",{regions:"us",markets:extra.join(","),oddsFormat:"american"});
          if(expanded?.id!==event||expanded?.sport_key!=="americanfootball_nfl")throw new Error("unexpected event");
          quotes.push(...normalizeQuotes([expanded],extra,true));
          coverage={requested:[...PROP_MARKETS,...extra],expanded:extra,warning:undefined};
        }
      }catch{coverage.warning="Additional prop markets could not be refreshed; standard markets are retained.";}
    }
  } else {
    const marketCoverage=futureCoverage(sports,mode);
    coverage={...marketCoverage,checkedAt:new Date().toISOString()};
    const markets=discovered.filter((s:any)=>marketCoverage.active.includes(s.key));
    if(!markets.length)return futuresFallback(mode,db,{reason:marketCoverage.status==="out_of_season"?"The provider lists this market, but it is not currently active.":"The configured provider does not currently advertise this NFL market.",remaining,discovered,coverage});
    for(const m of markets){
      if(remaining!==null&&remaining<10)break;
      try{const games=await api("sports/"+encodeURIComponent(m.key)+"/odds",{regions:"us",markets:"outrights",oddsFormat:"american"});
      quotes.push(...normalizeQuotes(games,["outrights"],true).map((q:any)=>({...q,competition:m.title})));}catch{coverage.warning="One or more primary futures markets could not be refreshed.";}
    }
    if(!quotes.length)return futuresFallback(mode,db,{remaining,discovered,coverage,reason:"No current bookmaker prices were returned."});
  }
  return payload(mode,quotes,{remaining,discovered,coverage,reason:quotes.length?coverage?.warning:"No current bookmaker prices were returned."});
}
async function cached(mode:string,event:string,db:any,scheduled=false){
  if(mode==="history")return refresh(mode,event,db);
  const id=prefix+mode+(mode==="props"?"_"+event:"");
  const {data:old,error}=await db.from("odds_cache").select("response,fetched_at").eq("id",id).maybeSingle();
  if(error)throw new Error("cache query");
  const age=old?Date.now()-Date.parse(old.fetched_at):Infinity;
  if(age<(ttl[mode]||60)*60000&&old?.response?.mode===mode)return old.response;
  const {data:claimed,error:leaseError}=await db.rpc("claim_afdp_vegas_refresh",{p_id:id,p_seconds:120});
  if(leaseError)throw new Error("lease query");
  if(!claimed)return old?.response?.mode===mode?{...old.response,stale:true}:payload(mode,[],{status:"unavailable",reason:"Refresh in progress. Try again shortly."});
  try{
    const result=await refresh(mode,event,db,scheduled);
    if(result.quotes.length){
      const snap=await db.from("odds_cache").upsert({id:snapshotId(result.fetchedAt,mode,mode==="props"?event:""),response:result,fetched_at:result.fetchedAt,refreshing_until:null},{onConflict:"id",ignoreDuplicates:true});
      if(snap.error)throw new Error("archive write");
    }
    if(result.coverage?.secondary?.status==="refreshing"&&!result.quotes.length){
      await db.from("odds_cache").update({refreshing_until:null}).eq("id",id);
      return result;
    }
    if(!result.quotes.length&&old?.response?.quotes?.length){
      await db.from("odds_cache").update({refreshing_until:new Date(Date.now()+5*60000).toISOString()}).eq("id",id);
      return {...old.response,stale:true,reason:result.reason||"No current bookmaker prices were returned."};
    }
    const {error:writeError}=await db.from("odds_cache").upsert({id,response:result,fetched_at:result.fetchedAt,refreshing_until:null});
    if(writeError)throw new Error("cache write");
    return result;
  }catch(e){
    const reason=e instanceof ProviderError?"Provider request failed (HTTP "+e.status+").":"Provider or storage temporarily unavailable.";
    const result=old?.response?.mode===mode?{...old.response,stale:true,reason}:payload(mode,[],{reason});
    // Retain old timestamp; avoid refreshing it or claiming old quotes are live.
    await db.from("odds_cache").update({refreshing_until:new Date(Date.now()+5*60000).toISOString()}).eq("id",id);
    return result;
  }
}
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Access-Control-Allow-Origin":["https://fantasydraftpros.com","https://www.fantasydraftpros.com","http://localhost:5173"].includes(origin)?origin:"https://fantasydraftpros.com","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Content-Type":"application/json","Cache-Control":"no-store"};
 const reply=(body:any,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"method_not_allowed"},405);
 try{
   const db=createClient(getSupabaseUrl(),getSupabaseSecretKey());
   const sync=req.headers.get("x-afdp-sync");
   if(sync){
     const {data}=await db.from("odds_cache").select("response").eq("id","afdp_vegas_sync_hash").maybeSingle();
     const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(sync)))).map(x=>x.toString(16).padStart(2,"0")).join("");
     if(!data||hash!==data.response.hash)return reply({error:"unauthorized"},401);
   }else{
     const token=req.headers.get("authorization");
     if(!token?.startsWith("Bearer "))return reply({error:"unauthorized"},401);
     const {data:{user},error}=await db.auth.getUser(token.slice(7));
     if(error||!user)return reply({error:"unauthorized"},401);
     const {data:p}=await db.from("users").select("plan,is_admin").eq("id",user.id).maybeSingle();
     if(!p||(!p.is_admin&&!["pro","elite"].includes(p.plan)))return reply({error:"insufficient_entitlement"},403);
   }
   const body=await req.json().catch(()=>({}));
   // Administrative capability check only; no public historical query passthrough.
   if(body.mode==="history_probe"){
     if(!sync)return reply({error:"unauthorized"},403);
     const requested="2026-12-27T16:55:00Z";
     let report:any;
     try{
       const h=await api("historical/sports/americanfootball_nfl/odds",{regions:"us",markets:"spreads",oddsFormat:"american",date:requested});
       const captured=Date.parse(h.timestamp);
       if(!Number.isFinite(captured)||captured>Date.parse(requested)||!Array.isArray(h.data))throw new Error("invalid snapshot");
       const quotes=normalizeQuotes(h.data,["spreads"],false,captured);
       report={status:quotes.length?"available":"unavailable",provider,requested,snapshotAt:h.timestamp,quoteCount:quotes.length,remaining};
       if(quotes.length){
         const {error}=await db.from("odds_cache").upsert({id:"afdp_vegas_snapshot_"+h.timestamp.slice(0,10)+"_historical_spreads",response:{mode:"historical spreads",provider,fetchedAt:h.timestamp,quotes},fetched_at:h.timestamp,refreshing_until:null});
         if(error)throw new Error("archive write");
       }
     }catch(e){report={status:"unavailable",provider,requested,providerStatus:e instanceof ProviderError?e.status:null,reason:"Historical snapshot not available from the configured provider."};}
     await db.from("odds_cache").upsert({id:"afdp_vegas_history_probe",response:report,fetched_at:new Date().toISOString()});
     return reply(report);
   }
   // Explicit, bounded administrative backfill. Disabled until the operator
   // confirms the current provider subscription includes historical odds.
   if(body.mode==="sportsdata_history_week"){
     if(!sync)return reply({error:"unauthorized"},403);
     const season=body.season,week=body.week;
     const key=Deno.env.get("SPORTSDATAIO_API_KEY"),path=sportsDataWeekPath(season,week,Deno.env.get("SPORTSDATAIO_SPORTSBOOK_GROUP"));
     if(!key||Deno.env.get("SPORTSDATAIO_HISTORY_ENABLED")!=="true")return reply({status:"unavailable",reason:"SportsDataIO historical coverage is not enabled."},403);
     if(!path)return reply({error:"invalid_history_week_or_group"},400);
     const id=providerLeaseId("sdio_history_request",season+"_"+week);
     const previous=await db.from("odds_cache").select("response,fetched_at").eq("id",id).maybeSingle();
     if(previous.error)throw Error("SportsDataIO history cache");
     if(previous.data?.response?.status==="available")return reply({...previous.data.response,cached:true});
     if(previous.data?.response&&Date.now()-Date.parse(previous.data.fetched_at)<3600000)return reply({...previous.data.response,cached:true});
     const claim=await db.rpc("claim_afdp_vegas_refresh",{p_id:id,p_seconds:120});
     if(claim.error)throw Error("SportsDataIO history lease");
     if(!claim.data)return reply({status:"unavailable",reason:"Historical request in progress."},409);
     const fetchedAt=new Date().toISOString();
     let report:any={status:"unavailable",provider:SPORTS_DATA_PROVIDER,season,week,quoteCount:0};
     try{
       const r=await fetch("https://api.sportsdata.io/v3/nfl/odds/json/"+path,{headers:{"Ocp-Apim-Subscription-Key":key,"Accept":"application/json"},signal:AbortSignal.timeout(12000)});
       if(!r.ok)report={...report,status:r.status===401||r.status===403?"not_authorized":"unavailable",providerStatus:r.status};
       else{
         const quotes=sportsDataWeeklyQuotes(await r.json(),season,week);
         if(quotes.length){
           const {error}=await db.from("odds_cache").upsert({id:snapshotId(fetchedAt,"sdio_weekly_lines",season+"_"+week),response:{mode:season+" Week "+week+" pregame prices",provider:SPORTS_DATA_PROVIDER,source:"provider weekly pregame prices",fetchedAt,quotes},fetched_at:fetchedAt,refreshing_until:null},{onConflict:"id",ignoreDuplicates:true});
           if(error)throw Error("SportsDataIO history archive");
           report={...report,status:"available",quoteCount:quotes.length};
         }
       }
     }catch{report={...report,status:"unavailable"};}
     const {error}=await db.from("odds_cache").upsert({id,response:report,fetched_at:fetchedAt,refreshing_until:null});
     if(error)throw Error("SportsDataIO history report");
     return reply(report);
   }
   if(body.mode==="history_backfill"){
     if(!sync)return reply({error:"unauthorized"},403);
     const requested=historicalRequest(body.date);
     if(!requested)return reply({error:"invalid_history_date"},400);
     if(Deno.env.get("AFDP_VEGAS_HISTORY_ENABLED")!=="true")return reply({status:"unavailable",reason:"Historical backfill is not enabled for this provider account."},403);
     const requestId=providerLeaseId("history_request",requested);
     const previous=await db.from("odds_cache").select("response").eq("id",requestId).maybeSingle();
     if(previous.error)throw new Error("history request cache");
     if(previous.data?.response?.status==="available")return reply({...previous.data.response,cached:true});
     const claim=await db.rpc("claim_afdp_vegas_refresh",{p_id:requestId,p_seconds:120});
     if(claim.error)throw new Error("history lease");
     if(!claim.data)return reply({status:"unavailable",reason:"Historical request in progress."},409);
     try{
       // The historical endpoint can cost ten credits per market per region.
       // Read current quota from the free sports directory before spending.
       let budget:number|null=null;
       await api("sports",{all:"true"},value=>{budget=value;});
       if(budget===null||budget<80)throw new Error("Historical quota reserve reached.");
       const raw=await api("historical/sports/americanfootball_nfl/odds",{regions:"us",markets:HISTORICAL_MARKETS.join(","),oddsFormat:"american",date:requested});
       const {snapshotAt,quotes}=historicalQuotes(raw,requested);
       const report={status:quotes.length?"available":"unavailable",provider,requested,snapshotAt,quoteCount:quotes.length,remaining};
       if(quotes.length){
         const {error}=await db.from("odds_cache").upsert({id:snapshotId(snapshotAt,"historical_lines"),response:{mode:"historical lines",provider,source:"provider historical snapshot",requestedAt:requested,fetchedAt:snapshotAt,quotes},fetched_at:snapshotAt,refreshing_until:null},{onConflict:"id",ignoreDuplicates:true});
         if(error)throw new Error("historical archive write");
       }
       const {error}=await db.from("odds_cache").upsert({id:requestId,response:report,fetched_at:new Date().toISOString(),refreshing_until:null});
       if(error)throw new Error("historical request write");
       return reply(report);
     }catch(e){
       await db.from("odds_cache").update({refreshing_until:new Date(Date.now()+15*60000).toISOString()}).eq("id",requestId);
       return reply({status:"unavailable",provider,requested,providerStatus:e instanceof ProviderError?e.status:null,reason:"Historical backfill unavailable or quota reserve reached."});
     }
   }
   // Server-only job; cached results and the existing refresh lease avoid duplicate collection.
   if(body.mode==="collect"){
     if(!sync)return reply({error:"unauthorized"},403);
     const report:any[]=[];
     const listing=await cached("events","",db);
     const events=collectionEvents(listing.events);
     // One bounded batch per invocation; choose least recently captured events first.
     const ids=events.map((e:any)=>prefix+"props_"+e.id);
     const rows=ids.length?await db.from("odds_cache").select("id,fetched_at").in("id",ids):{data:[],error:null};
     if(rows.error)throw new Error("collection cache query");
     const timestamps=new Map((rows.data||[]).map((r:any)=>[r.id,Date.parse(r.fetched_at)]));
     events.sort((a:any,b:any)=>Number(timestamps.get(prefix+"props_"+a.id)||0)-Number(timestamps.get(prefix+"props_"+b.id)||0));
     for(const e of events.slice(0,3) as any[]){
       if(remaining!==null&&remaining<56)break;
       try{const r=await cached("props",e.id,db,true);report.push({mode:"props",eventId:e.id,status:r.status,stale:!!r.stale,quotes:r.quotes.length});}
       catch{report.push({mode:"props",eventId:e.id,status:"unavailable"});}
     }
     return reply({provider,remaining,eligibleEvents:events.length,report});
   }
   const mode=body.mode,event=body.eventId||"";
   if(!allowed.has(mode)||(mode==="props"&&!/^[a-f0-9]{32}$/.test(event)))return reply({error:"invalid_market"},400);
   if(mode==="history"){
     const historyPage=body.historyPage??0;
     if(!Number.isInteger(historyPage)||historyPage<0||historyPage>500)return reply({error:"invalid_history_page"},400);
     return reply(await refresh("history","",db,false,historyPage));
   }
   return reply(await cached(mode,event,db));
 }catch{return reply({error:"temporarily_unavailable"},503);}
});

