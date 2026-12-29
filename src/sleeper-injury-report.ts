import { providerJson, normalizeLeaguePosition } from "./league-import"
export type InjuryStatusRow={id:string;name:string;pos:string;team:string;status:string;bodyPart?:string;injuryDate?:string}
export function parseSleeperInjuries(db:unknown):InjuryStatusRow[]{
  if(!db||typeof db!=="object"||Array.isArray(db)||!Object.keys(db).length)throw Error("Provider player directory unavailable.");
  const rows:InjuryStatusRow[]=[];
  for(const [id,raw] of Object.entries(db)){
    if(!raw||typeof raw!=="object"||Array.isArray(raw))continue;
    const p=raw as Record<string,unknown>;
    if(p.active!==true||typeof p.team!=="string"||!p.team||typeof p.injury_status!=="string"||!p.injury_status.trim())continue;
    if(typeof p.position!=="string")continue;
    const pos=normalizeLeaguePosition(p.position);
    if(!["QB","RB","WR","TE","DL","LB","DB","K"].includes(pos))continue;
    const name=typeof p.full_name==="string"?p.full_name:[p.first_name,p.last_name].filter(v=>typeof v==="string").join(" ");
    if(!name.trim())continue;
    rows.push({id,name,pos,team:p.team,status:p.injury_status.trim(),...(typeof p.injury_body_part==="string"&&p.injury_body_part.trim()?{bodyPart:p.injury_body_part}:{}),...(typeof p.injury_start_date==="string"&&/^\d{4}-\d{2}-\d{2}/.test(p.injury_start_date)?{injuryDate:p.injury_start_date.slice(0,10)}:{})});
  }
  return rows.sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
}
export async function fetchSleeperInjuries(base:string,request:typeof fetch=fetch){
  const db=await providerJson(base,"/players/nfl",request);
  return {rows:parseSleeperInjuries(db),retrievedAt:new Date().toISOString(),source:"Sleeper player directory"};
}
