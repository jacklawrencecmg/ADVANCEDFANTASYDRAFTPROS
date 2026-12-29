import { providerJson } from "./league-import"

type DataKind="projections"|"stats";
type Scoring={ppr?:number;half?:number;std?:number};
type Rows={map:Record<string,Scoring>;data:Record<string,Record<string,unknown>>};
const isRow=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);

// The authorized Sleeper host exposes scoring data outside the league API's /v1.
// Keep custom licensed proxy paths untouched; never redirect to another host.
export function sleeperScoringBase(base:string){
  const url=new URL(base);
  if(url.protocol==="https:"&&["api.sleeper.app","api.sleeper.com"].includes(url.hostname)&&/^\/v1\/?$/.test(url.pathname)&&!url.search&&!url.hash&&!url.username&&!url.password)return url.origin;
  return base;
}

export function normalizeSleeperScoring(payload:unknown,kind:DataKind,season:string,week:number|null):Rows{
  if(!isRow(payload)&&!Array.isArray(payload))throw Error("The provider returned an unsupported "+kind+" response.");
  const map:Rows["map"]={};
  const data:Rows["data"]={};
  const entries=Array.isArray(payload)?payload.map(row=>[isRow(row)?row.player_id:null,row]):Object.entries(payload);
  for(const [id,raw] of entries){
    if(typeof id!=="string"||!/^[A-Za-z0-9_-]{1,64}$/.test(id)||Object.prototype.hasOwnProperty.call(Object.prototype,id)||!isRow(raw))continue;
    let row=raw;
    if(Array.isArray(payload)){
      // The nested response includes explicit season, week and dataset identity.
      if(String(raw.season)!==season||raw.season_type!=="regular"||(week===null?raw.week!=null:Number(raw.week)!==week)||raw.category!==(kind==="stats"?"stat":"proj")||!isRow(raw.stats))continue;
      row=raw.stats;
    }
    const valid=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&(kind==="stats"||v>=0);
    const scoring:Scoring={};
    if(valid(row.pts_ppr))scoring.ppr=row.pts_ppr;
    if(valid(row.pts_half_ppr))scoring.half=row.pts_half_ppr;
    if(valid(row.pts_std))scoring.std=row.pts_std;
    if(Object.keys(scoring).length){
      // Ambiguous duplicate scored rows must not silently overwrite a player's result.
      if(Object.prototype.hasOwnProperty.call(map,id))throw Error("Duplicate scored player rows from the provider.");
      map[id]=scoring;data[id]=row;
    }
  }
  if(!Object.keys(map).length)throw Error("No verified "+kind+" available for "+season+(week===null?" season":" week "+week)+". Existing season values are not updated.");
  return {map,data};
}

async function getRegularState(base:string,request:typeof fetch){
  const state=await providerJson(base,"/state/nfl",request);
  const season=String(state?.season??"");
  if(!/^20\d{2}$/.test(season)||state?.season_type!=="regular")throw Error("The provider has not reported a current regular-season NFL week.");
  return {state,season};
}
export async function fetchSleeperWeeklyData(base:string,kind:DataKind,request:typeof fetch=fetch){
  const {state,season}=await getRegularState(base,request);
  // League display week represents the latest published actual scoring period;
  // projections refer to the provider's current/upcoming calendar week.
  const week=Number(kind==="projections"?(state?.week??state?.display_week):(state?.display_week??state?.week));
  if(!Number.isInteger(week)||week<1||week>18)throw Error("The provider has not reported a current regular-season NFL week.");
  const payload=await providerJson(sleeperScoringBase(base),"/"+kind+"/nfl/"+season+"/"+week+"?season_type=regular",request);
  return {...normalizeSleeperScoring(payload,kind,season,week),week,season,ts:Date.now()};
}

export async function fetchSleeperSeasonData(base:string,kind:DataKind,request:typeof fetch=fetch){
  const {season}=await getRegularState(base,request);
  const payload=await providerJson(sleeperScoringBase(base),"/"+kind+"/nfl/"+season+"?season_type=regular",request);
  return {...normalizeSleeperScoring(payload,kind,season,null),season,ts:Date.now()};
}
