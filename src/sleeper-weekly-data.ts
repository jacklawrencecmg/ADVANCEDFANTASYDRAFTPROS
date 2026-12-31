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

/** Live CI only. The display week can advance before kickoff. A genuinely empty
 * future week is not an outage, but only if the authorized schedule proves it
 * and the immediately preceding completed week returns verified actual scores.
 * The regular application fetch continues to reject empty data, unchanged.
 */
export async function verifySleeperWeeklyActuals(base:string,request:typeof fetch=fetch,now=Date.now()){
  const {state,season}=await getRegularState(base,request);
  const week=Number(state?.display_week??state?.week);
  if(!Number.isInteger(week)||week<1||week>18)throw Error("The provider has not reported a current regular-season NFL week.");
  const scoringBase=sleeperScoringBase(base);
  const read=(w:number)=>providerJson(scoringBase,"/stats/nfl/"+season+"/"+w+"?season_type=regular",request);
  const payload=await read(week);
  // Do not reinterpret malformed, non-empty, wrong-week or invalid scoring data.
  if(!(Array.isArray(payload)&&payload.length===0)&&!(isRow(payload)&&Object.keys(payload).length===0)){
    const d=normalizeSleeperScoring(payload,"stats",season,week);
    return {season,week,rows:Object.keys(d.map).length,status:"current-actuals-verified"};
  }
  if(week<2)throw Error("No verified stats available and no earlier regular-season week exists.");
  const schedule=await providerJson(scoringBase,"/schedule/nfl/regular/"+season,request);
  const evidence=proveUpcomingWeek(schedule,week,now);
  // No fallback for a started week, incomplete schedule, or postponed prior week.
  const previous=normalizeSleeperScoring(await read(week-1),"stats",season,week-1);
  return {season,week,rows:0,status:"upcoming-week-not-started",verifiedActualWeek:week-1,verifiedActualRows:Object.keys(previous.map).length,...evidence};
}
// Sleeper schedule dates can be NFL calendar dates (YYYY-MM-DD), not kickoff
// instants. NFL's Eastern calendar may still be on the prior date when UTC
// rolls over. Do not assign midnight UTC (or a fabricated kickoff) to a date-
// only game. Allow it only while its entire Eastern calendar day is future.
// Once that day arrives, a pregame label alone is insufficient.
const NFL_CALENDAR_ZONE="America/New_York";
const DAY_MS=86400000;
function easternCalendarDay(now:number){
  const fields=new Intl.DateTimeFormat("en-US",{timeZone:NFL_CALENDAR_ZONE,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(now));
  const part=(key:string)=>fields.find(p=>p.type===key)?.value;
  return Date.parse(part("year")+"-"+part("month")+"-"+part("day")+"T00:00:00Z");
}
function scheduleDateEvidence(date:string){
  const datePart=date.slice(0,10);
  const calendarDay=Date.parse(datePart+"T00:00:00Z");
  if(!Number.isFinite(calendarDay)||new Date(calendarDay).toISOString().slice(0,10)!==datePart)return null;
  if(date===datePart)return {kind:"calendar-day" as const,value:calendarDay};
  // An actual timestamp must declare its offset, otherwise its instant depends
  // on the host timezone. Reject ambiguous timestamp strings.
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(date))return null;
  const instant=Date.parse(date);
  return Number.isFinite(instant)?{kind:"instant" as const,value:instant}:null;
}
export function proveUpcomingWeek(schedule:unknown,week:number,now:number){
  // A complete modern NFL regular-season schedule contains 272 games, 32 teams
  // with 17 games each and at most one game per team per week. Never infer
  // that a week is unplayed from a partial fixture list or an empty stats result.
  if(!Array.isArray(schedule)||schedule.length!==272||!Number.isFinite(now))throw Error("No verified stats available: complete NFL schedule not established.");
  const ids=new Set<string>(),teamCounts=new Map<string,number>(),weeklyTeams=new Set<string>(),weeks=new Set<number>();
  const current:Array<{status:string;date:string}>=[],prior:Array<{status:string;date:string}>=[];
  for(const game of schedule){
    if(!isRow(game)||typeof game.game_id!=="string"||!game.game_id||ids.has(game.game_id)||typeof game.week!=="number"||!Number.isInteger(game.week)||game.week<1||game.week>18||typeof game.home!=="string"||typeof game.away!=="string"||!/^[A-Z]{2,3}$/.test(game.home)||!/^[A-Z]{2,3}$/.test(game.away)||game.home===game.away||typeof game.date!=="string"||!scheduleDateEvidence(game.date)||typeof game.status!=="string")throw Error("No verified stats available: invalid NFL schedule game.");
    ids.add(game.game_id);weeks.add(game.week);
    for(const team of [game.home,game.away]){
      const key=game.week+":"+team;
      if(weeklyTeams.has(key))throw Error("No verified stats available: ambiguous NFL schedule.");
      weeklyTeams.add(key);teamCounts.set(team,(teamCounts.get(team)||0)+1);
    }
    if(game.week===week)current.push({status:game.status.toLowerCase(),date:game.date});
    if(game.week===week-1)prior.push({status:game.status.toLowerCase(),date:game.date});
  }
  if(weeks.size!==18||teamCounts.size!==32||[...teamCounts.values()].some(n=>n!==17)||!current.length||!prior.length)throw Error("No verified stats available: incomplete NFL schedule coverage.");
  // Require a provider pregame status AND a future date; an invalid, started,
  // delayed, canceled or contradictory game must keep the live gate red.
  const calendarNow=easternCalendarDay(now);
  const isFuture=(date:string)=>{
    const evidence=scheduleDateEvidence(date)!;
    const reference=evidence.kind==="calendar-day"?calendarNow:now;
    return evidence.value>reference&&evidence.value<=reference+7*DAY_MS;
  };
  const isRecentPast=(date:string)=>{
    const evidence=scheduleDateEvidence(date)!;
    const reference=evidence.kind==="calendar-day"?calendarNow:now;
    return evidence.value<reference&&evidence.value>=reference-10*DAY_MS;
  };
  if(current.some(g=>!["scheduled","pre","pre_game","not_started","upcoming"].includes(g.status)||!isFuture(g.date)))throw Error("No verified stats available: the current week is not proven unstarted.");
  if(prior.some(g=>!["final","complete","completed","closed"].includes(g.status)||!isRecentPast(g.date)))throw Error("No verified stats available: prior week completion not proven.");
  return {scheduledGames:current.length,completedPriorGames:prior.length,earliestProviderDate:[...current].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))[0].date};
}
