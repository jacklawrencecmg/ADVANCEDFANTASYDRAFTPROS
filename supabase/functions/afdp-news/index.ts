import {createClient} from "npm:@supabase/supabase-js@2.39.0";
import {getSupabaseUrl,getSupabaseSecretKey} from "../_shared/supabase-keys.ts";
import {normalizeNews} from "./news.ts";
import {collectPlayerUpdates,dailyReportFresh,retainPlayerSnapshot,type PlayerReport} from "./player-updates.ts";
import {sportsDataPath,nflSeason} from "../afdp-vegas/sportsdataio.ts";
const editorialId="afdp_vegas_market_news_sdio_v1";
const playerId="afdp_vegas_market_news_sleeper_daily_v1";
const probeId="afdp_news_provider_probe";
const newsUrl="https://api.sportsdata.io/v3/nfl/news-rotoballer/json/RotoBallerPremiumNews";
const newsKey=()=>Deno.env.get("SPORTSDATAIO_NEWS_API_KEY")||Deno.env.get("SPORTSDATAIO_API_KEY");
async function load(db:any,id:string){const r=await db.from("odds_cache").select("response,fetched_at").eq("id",id).maybeSingle();if(r.error)throw Error("cache read");return r.data;}
async function save(db:any,id:string,response:any){const r=await db.from("odds_cache").upsert({id,response,fetched_at:new Date().toISOString(),refreshing_until:null});if(r.error)throw Error("cache write");}
async function claim(db:any,id:string){const r=await db.rpc("claim_afdp_vegas_refresh",{p_id:id,p_seconds:120});if(r.error)throw Error("cache lease");return r.data===true;}
async function players(db:any):Promise<PlayerReport>{
 const old=(await load(db,playerId))?.response as PlayerReport|undefined;
 if(dailyReportFresh(old))return old!;
 if(!await claim(db,playerId))return old?.snapshot?{...old,status:"refreshing",stale:true}:{status:"refreshing"};
 const report=retainPlayerSnapshot(await collectPlayerUpdates(),old);
 await save(db,playerId,report);
 return report;
}
async function editorial(db:any){
 const key=newsKey();
 if(Deno.env.get("SPORTSDATAIO_NEWS_ENABLED")!=="true"||!key)return {status:"not_configured",headlines:[]};
 const old=await load(db,editorialId);
 if(old?.fetched_at&&old.response?.status&&Date.now()-Date.parse(old.fetched_at)<6*3600000)return old.response;
 if(!await claim(db,editorialId))return {status:"refreshing",headlines:[]};
 let result;
 const checkedAt=new Date().toISOString();
 try{
  const r=await fetch(newsUrl,{headers:{"Ocp-Apim-Subscription-Key":key},signal:AbortSignal.timeout(12000)});
  if(!r.ok)result={status:r.status===401||r.status===403?"not_authorized":"unavailable",checkedAt,headlines:[]};
  else{const headlines=normalizeNews(await r.json());result={status:headlines.length?"available":"empty",checkedAt,headlines};}
 }catch{result={status:"unavailable",checkedAt,headlines:[]};}
 await save(db,editorialId,result);
 return result;
}
// An operator-requested technical entitlement probe. Does not persist or publish
// provider articles and never enables commercial display based on HTTP success.
async function probe(db:any){
 const key=newsKey(),oddsKey=Deno.env.get("SPORTSDATAIO_API_KEY");
 const group=Deno.env.get("SPORTSDATAIO_SPORTSBOOK_GROUP");
 const result:Record<string,unknown>={checkedAt:new Date().toISOString(),newsKeyConfigured:!!key,oddsKeyConfigured:!!oddsKey,groupConfigured:!!group,groupValid:!!sportsDataPath(nflSeason(),group),newsDisplayEnabled:Deno.env.get("SPORTSDATAIO_NEWS_ENABLED")==="true",historyEnabled:Deno.env.get("SPORTSDATAIO_HISTORY_ENABLED")==="true",newsTechnicalStatus:"not_configured",newsDisplayRights:"unverified"};
 if(key){
  try{
   const r=await fetch(newsUrl,{headers:{"Ocp-Apim-Subscription-Key":key},signal:AbortSignal.timeout(12000)});
   result.newsHttpStatus=r.status;
   if(!r.ok)result.newsTechnicalStatus=r.status===401||r.status===403?"not_authorized":"unavailable";
   else{const raw=await r.json();result.newsTechnicalStatus=Array.isArray(raw)?"endpoint_accessible":"invalid_response";}
  }catch{result.newsTechnicalStatus="unavailable";}
 }
 await save(db,probeId,result);
 return result;
}
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Access-Control-Allow-Origin":["https://fantasydraftpros.com","https://www.fantasydraftpros.com","http://localhost:5173"].includes(origin)?origin:"https://fantasydraftpros.com","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Content-Type":"application/json","Cache-Control":"no-store"};
 const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"method_not_allowed"},405);
 try{
  const db=createClient(getSupabaseUrl(),getSupabaseSecretKey());
  const body=await req.json().catch(()=>({}));
  const sync=req.headers.get("x-afdp-news-sync");
  if(sync){
   const {data,error}=await db.from("odds_cache").select("response").eq("id","afdp_news_sync_hash").maybeSingle();
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(sync)))).map(x=>x.toString(16).padStart(2,"0")).join("");
   if(error||!data||data.response.hash!==hash)return reply({error:"unauthorized"},401);
   if(body.mode==="probe")return reply(await probe(db));
   if(body.mode!=="collect")return reply({error:"invalid_mode"},400);
   const [updates,headlines]=await Promise.all([players(db),editorial(db)]);
   return reply({status:updates.status,checkedAt:updates.checkedAt,injuryCount:updates.snapshot?.injuries.length??null,addCount:updates.snapshot?.adds?.length??null,dropCount:updates.snapshot?.drops?.length??null,editorialStatus:headlines.status,headlineCount:headlines.headlines.length});
  }
  if(body.mode==="collect"||body.mode==="probe")return reply({error:"unauthorized"},403);
  const token=req.headers.get("authorization");
  if(!token?.startsWith("Bearer "))return reply({error:"unauthorized"},401);
  const {data:{user},error}=await db.auth.getUser(token.slice(7));
  if(error||!user)return reply({error:"unauthorized"},401);
  const {data:p}=await db.from("users").select("plan,is_admin").eq("id",user.id).maybeSingle();
  if(!p||(!p.is_admin&&!["pro","elite"].includes(p.plan)))return reply({error:"insufficient_entitlement"},403);
  const [updates,headlines]=await Promise.all([players(db),editorial(db)]);
  return reply({...headlines,playerUpdates:updates});
 }catch{return reply({status:"unavailable",headlines:[]},503);}
});
