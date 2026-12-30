import {createClient} from "npm:@supabase/supabase-js@2.39.0";
import {getSupabaseUrl,getSupabaseSecretKey} from "../_shared/supabase-keys.ts";
const origins=["https://fantasydraftpros.com","https://www.fantasydraftpros.com","http://localhost:5173"];
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Access-Control-Allow-Origin":origins.includes(origin)?origin:origins[0],"Access-Control-Allow-Headers":"content-type, apikey, authorization","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
 const reply=(body:any,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({status:"invalid"},405);
 // Do not accept IP addresses from the request JSON or arbitrary forwarded chains.
 const ip=req.headers.get("x-real-ip")||req.headers.get("cf-connecting-ip")||"";
 if(!/^[0-9a-fA-F:.]{3,45}$/.test(ip))return reply({status:"unavailable",reason:"Network identity unavailable."},503);
 try{
   const raw=await req.text();if(raw.length>8192)return reply({status:"invalid"},413);
   const b=JSON.parse(raw);const visitor=b.visitor;
   if(typeof visitor!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitor)||!["status","claim"].includes(b.action))return reply({status:"invalid"},400);
   const fingerprint=b.action==="claim"?b.fingerprint:null;
   if(b.action==="claim"&&(typeof fingerprint!=="string"||!/^[0-9a-f]{64}$/.test(fingerprint)))return reply({status:"invalid"},400);
   const db=createClient(getSupabaseUrl(),getSupabaseSecretKey());
   const {data,error}=await db.rpc("afdp_guest_trade_trial",{p_visitor:visitor,p_ip:ip,p_fingerprint:fingerprint,p_claim:b.action==="claim"});
   if(error||!data)return reply({status:"unavailable"},503);
   return reply(data,data.status==="invalid"?400:data.status==="unavailable"?503:200);
 }catch{return reply({status:"unavailable"},503);}
});
