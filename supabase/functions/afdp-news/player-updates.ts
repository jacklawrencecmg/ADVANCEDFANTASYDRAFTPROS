export type PlayerUpdate={id:string;name:string;pos:string;team:string;status?:string;bodyPart?:string;count?:number};
export type PlayerSnapshot={retrievedAt:string;source:"Sleeper";injuries:PlayerUpdate[];adds:PlayerUpdate[]|null;drops:PlayerUpdate[]|null};
export type PlayerReport={status:"available"|"partial"|"unavailable"|"refreshing";checkedAt?:string;snapshot?:PlayerSnapshot;stale?:boolean};
const positions:Record<string,string>={QB:"QB",RB:"RB",FB:"RB",WR:"WR",TE:"TE",K:"K",DE:"DL",DT:"DL",NT:"DL",DL:"DL",EDGE:"DL",LB:"LB",ILB:"LB",OLB:"LB",MLB:"LB",CB:"DB",S:"DB",FS:"DB",SS:"DB",DB:"DB"};
function text(v:unknown,max=120){return typeof v==="string"?v.trim().slice(0,max):""}
export function playerDirectory(raw:unknown){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid player directory");
 const players=new Map<string,PlayerUpdate>(),injuries:PlayerUpdate[]=[];
 for(const [id,value] of Object.entries(raw)){
  if(!value||typeof value!=="object"||Array.isArray(value))continue;
  const p=value as Record<string,unknown>;
  const name=text(p.full_name)||[text(p.first_name),text(p.last_name)].filter(Boolean).join(" ");
  const pos=positions[text(p.position,10)],team=text(p.team,4);
  if(p.active!==true||!name||!pos||!team||!/^\d+$/.test(id))continue;
  const base={id,name,pos,team};players.set(id,base);
  const status=text(p.injury_status,60),bodyPart=text(p.injury_body_part,80);
  if(status)injuries.push({...base,status,...(bodyPart?{bodyPart}:{})});
 }
 if(players.size===0)throw Error("No valid active players");
 return {players,injuries:injuries.sort((a,b)=>a.name.localeCompare(b.name))};
}
export function normalizeTrends(raw:unknown,players:Map<string,PlayerUpdate>){
 if(!Array.isArray(raw))throw Error("Invalid trending report");
 const seen=new Set<string>(),rows:PlayerUpdate[]=[];
 for(const r of raw){
  if(!r||typeof r.player_id!=="string"||!Number.isSafeInteger(r.count)||r.count<=0||seen.has(r.player_id))continue;
  const p=players.get(r.player_id);if(!p)continue;
  seen.add(r.player_id);rows.push({...p,count:r.count});
 }
 if(raw.length>0&&rows.length===0)throw Error("No valid trending players");
 return rows.sort((a,b)=>(b.count||0)-(a.count||0)).slice(0,20);
}
export async function collectPlayerUpdates(request:typeof fetch=fetch,now=Date.now()):Promise<PlayerReport>{
 const base="https://api.sleeper.app/v1/players/nfl";
 const get=async(path:string)=>{const r=await request(base+path,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error("Sleeper unavailable");return r.json()};
 const checkedAt=new Date(now).toISOString();
 try{
  const [directory,adds,drops]=await Promise.allSettled([get(""),get("/trending/add?lookback_hours=24&limit=20"),get("/trending/drop?lookback_hours=24&limit=20")]);
  if(directory.status!=="fulfilled")return {status:"unavailable",checkedAt};
  const {players,injuries}=playerDirectory(directory.value);
  const trend=(result:PromiseSettledResult<unknown>)=>{try{return result.status==="fulfilled"?normalizeTrends(result.value,players):null}catch{return null}};
  const a=trend(adds),d=trend(drops);
  return {status:a&&d?"available":"partial",checkedAt,snapshot:{retrievedAt:checkedAt,source:"Sleeper",injuries,adds:a,drops:d}};
 }catch{return {status:"unavailable",checkedAt}}
}
export function retainPlayerSnapshot(next:PlayerReport,old?:PlayerReport):PlayerReport{
 return next.snapshot||!old?.snapshot?next:{...next,snapshot:old.snapshot,stale:true};
}
export function dailyReportFresh(report:PlayerReport|undefined,now=Date.now()){
 if(!report?.checkedAt)return false;
 const checked=Date.parse(report.checkedAt);
 if(!Number.isFinite(checked)||checked>now)return false;
 return report.status==="available"?report.checkedAt.slice(0,10)===new Date(now).toISOString().slice(0,10):now-checked<2*3600000;
}
