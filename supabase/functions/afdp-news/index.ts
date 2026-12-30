import {createClient} from "npm:@supabase/supabase-js@2.39.0";
import {getSupabaseUrl,getSupabaseSecretKey} from "../_shared/supabase-keys.ts";
import {normalizeNews} from "./news.ts";
const id="afdp_vegas_market_news_sdio_v1";
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Access-Control-Allow-Origin":["https://fantasydraftpros.com","https://www.fantasydraftpros.com","http://localhost:5173"].includes(origin)?origin:"https://fantasydraftpros.com","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Content-Type":"application/json","Cache-Control":"no-store"};
 const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"method_not_allowed"},405);
 try{
  const db=createClient(getSupabaseUrl(),getSupabaseSecretKey());
  const token=req.headers.get("authorization");
  if(!token?.startsWith("Bearer "))return reply({error:"unauthorized"},401);
  const {data:{user},error}=await db.auth.getUser(token.slice(7));
  if(error||!user)return reply({error:"unauthorized"},401);
  const {data:p}=await db.from("users").select("plan,is_admin").eq("id",user.id).maybeSingle();
  if(!p||(!p.is_admin&&!["pro","elite"].includes(p.plan)))return reply({error:"insufficient_entitlement"},403);
  const key=Deno.env.get("SPORTSDATAIO_API_KEY");
  if(Deno.env.get("SPORTSDATAIO_NEWS_ENABLED")!=="true"||!key)return reply({status:"not_configured",headlines:[]});
  const old=await db.from("odds_cache").select("response,fetched_at").eq("id",id).maybeSingle();
  if(old.error)return reply({status:"unavailable",headlines:[]},503);
  if(old.data?.fetched_at&&Date.now()-Date.parse(old.data.fetched_at)<6*3600000)return reply(old.data.response);
  const lease=await db.rpc("claim_afdp_vegas_refresh",{p_id:id,p_seconds:120});
  if(lease.error||!lease.data)return reply({status:"refreshing",headlines:[]});
  let result;
  const checkedAt=new Date().toISOString();
  try{
   const r=await fetch("https://api.sportsdata.io/v3/nfl/news-rotoballer/json/RotoBallerPremiumNews",{headers:{"Ocp-Apim-Subscription-Key":key},signal:AbortSignal.timeout(12000)});
   if(!r.ok)result={status:r.status===401||r.status===403?"not_authorized":"unavailable",checkedAt,headlines:[]};
   else{const headlines=normalizeNews(await r.json());result={status:headlines.length?"available":"empty",checkedAt,headlines};}
  }catch{result={status:"unavailable",checkedAt,headlines:[]};}
  const written=await db.from("odds_cache").upsert({id,response:result,fetched_at:checkedAt,refreshing_until:null});
  return written.error?reply({status:"unavailable",headlines:[]},503):reply(result);
 }catch{return reply({status:"unavailable",headlines:[]},503);}
});
