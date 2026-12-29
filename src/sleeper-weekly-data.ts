import { providerJson } from "./league-import"

export async function fetchSleeperWeeklyData(base:string,kind:"projections"|"stats",request:typeof fetch=fetch) {
  const state=await providerJson(base,"/state/nfl",request);
  const season=String(state?.season??"");
  const week=Number(state?.display_week??state?.week);
  if(!/^20\d{2}$/.test(season)||!Number.isInteger(week)||week<1||week>18||state?.season_type!=="regular") {
    throw new Error("The provider has not reported a current regular-season NFL week.");
  }
  const payload=await providerJson(base,"/"+kind+"/nfl/"+season+"/"+week+"?season_type=regular",request);
  if(typeof payload!=="object"||payload===null||Array.isArray(payload)) throw new Error("The provider returned an unsupported "+kind+" response.");
  const map:Record<string,{ppr?:number;half?:number;std?:number}>={};
  const data:Record<string,Record<string,unknown>>={};
  for(const [id,raw] of Object.entries(payload)){
    if(!raw||typeof raw!=="object"||Array.isArray(raw))continue;
    const row=raw as Record<string,unknown>;
    const valid=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&(kind==="stats"||v>=0);
    const scoring:{ppr?:number;half?:number;std?:number}={};
    if(valid(row.pts_ppr))scoring.ppr=row.pts_ppr;
    if(valid(row.pts_half_ppr))scoring.half=row.pts_half_ppr;
    if(valid(row.pts_std))scoring.std=row.pts_std;
    if(Object.keys(scoring).length){map[id]=scoring;data[id]=row;}
  }
  if(!Object.keys(map).length) throw new Error("No verified "+kind+" available for "+season+" week "+week+". Existing season values are not updated.");
  return {map,data,week,season,ts:Date.now()};
}
