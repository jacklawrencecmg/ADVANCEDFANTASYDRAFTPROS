/**
 * Public league-only ESPN adapter. Private leagues must use an authorized
 * server-side authentication integration; this endpoint never accepts cookies.
 */
const ALLOWED_ORIGINS=new Set(["https://fantasydraftpros.com","https://www.fantasydraftpros.com"]);
addEventListener("fetch",event=>event.respondWith(handleRequest(event.request)));
async function handleRequest(request){
 const origin=request.headers.get("Origin")||"";
 const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin","Cache-Control":"no-store"};
 const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
 if(!ALLOWED_ORIGINS.has(origin))return new Response("Origin not allowed",{status:403});
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(request.method!=="POST")return json({error:"method_not_allowed"},405);
 let body;try{body=await request.json();}catch{return json({error:"invalid_json"},400);}
 if(body.espn_s2||body.swid)return json({error:"private_credentials_not_supported"},400);
 const id=String(body.leagueId||""),year=String(body.year||"");
 if(!/^\d{1,15}$/.test(id)||!/^20\d{2}$/.test(year))return json({error:"invalid_league_or_season"},400);
 const url="https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/"+year+"/segments/0/leagues/"+id+"?view=mRoster&view=mTeam&view=mSettings&view=mMembers";
 let res;try{res=await fetch(url,{headers:{Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(12000)});}catch{return json({error:"upstream_unavailable"},502);}
 if(!res.ok)return json({error:"espn_http_"+res.status},res.status);
 let data;try{data=await res.json();}catch{return json({error:"invalid_provider_response"},502);}
 if(!Array.isArray(data.teams)||data.teams.some(t=>!Array.isArray(t.roster?.entries)))return json({error:"missing_rosters"},502);
 // Do not return members' other personal metadata or any debug records.
 return json({settings:{name:data.settings?.name},members:(data.members||[]).map(m=>({id:m.id,displayName:m.displayName})),teams:data.teams.map(t=>({id:t.id,name:t.name,location:t.location,nickname:t.nickname,primaryOwner:t.primaryOwner,owners:t.owners,record:t.record,roster:{entries:(t.roster?.entries||[]).map(e=>({playerId:e.playerId,playerPoolEntry:{player:{fullName:e.playerPoolEntry?.player?.fullName}}}))}}))});
}
