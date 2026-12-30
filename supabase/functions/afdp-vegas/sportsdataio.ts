// SportsDataIO documented NFL BettingFuturesBySeason contract.
// No network or credentials in this normalizer; only validated live prices.
export const SPORTS_DATA_PROVIDER="SportsDataIO";
const eastern=new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
export function easternTimestamp(value:unknown):number|null{
 if(typeof value!=="string")return null;
 // Provider timestamps without offsets are US Eastern, never server-local time.
 if(/(?:Z|[+-]\d\d:\d\d)$/.test(value)){const ms=Date.parse(value);return Number.isFinite(ms)?ms:null;}
 const match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,7}))?$/.exec(value);
 if(!match)return null;
 const [,y,m,d,h,min,sec,fraction=""]=match;
 const utc=Date.UTC(+y,+m-1,+d,+h,+min,+sec,Number(fraction.slice(0,3).padEnd(3,"0")));
 const expected={year:y,month:m,day:d,hour:h,minute:min,second:sec};
 const candidates=[4,5].map(offset=>utc+offset*3600000).filter(ms=>{
  const parts=Object.fromEntries(eastern.formatToParts(ms).map(p=>[p.type,p.value]));
  return Object.entries(expected).every(([key,v])=>parts[key]===v);
 });
 return candidates.length===1?candidates[0]:null; // reject DST ambiguity/gaps
}
export function nflSeason(now=Date.now()){
 const d=new Date(now);return d.getUTCFullYear()-(d.getUTCMonth()<2?1:0);
}
export function sportsDataPath(season:number,group:unknown){
 if(!Number.isInteger(season)||season<2020||season>2100||typeof group!=="string")return null;
 if(group!=="UNGROUPED"&&!/^G\d{1,12}$/.test(group))return null;
 return "BettingFuturesBySeason/"+season+(group==="UNGROUPED"?"":"/"+group);
}
export function classifySportsDataFuture(m:any){
 const label=[m?.Name,m?.BettingBetType].filter(v=>typeof v==="string").join(" ");
 if(/\b(?:division (?:winner|champion)|win (?:the )?division|(?:AFC|NFC) (?:East|West|North|South) (?:winner|champion))\b/i.test(label))return "divisions";
 if(/\b(?:(?:regular )?season (?:team )?wins?|(?:regular )?season win totals?|team win totals?|total (?:regular season )?wins|(?:regular season )?wins (?:over|under))\b/i.test(label))return "wintotals";
 if(/\b(?:MVP|most valuable player|(?:offensive|defensive|comeback) player of the year|(?:offensive |defensive )?rookie of the year|coach of the year|OPOY|DPOY|OROY|DROY|CPOY)\b/i.test(label))return "awards";
 if(/\b(?:super bowl (?:winner|champion)|conference (?:winner|champion)|(?:AFC|NFC) (?:winner|champion)|make (?:the )?playoffs)\b/i.test(label))return "futures";
 return null;
}
export function sportsDataFutures(raw:unknown,season:number,now=Date.now()){
 if(!Array.isArray(raw))throw Error("Invalid SportsDataIO futures response.");
 const result:Record<string,any[]>={futures:[],divisions:[],wintotals:[],awards:[]};
 const advertised=new Set<string>(),seen=new Set<number>();
 for(const e of raw){
  if(e?.Season!==season||e.BettingEventType!=="Future"||!Number.isInteger(e.BettingEventID))continue;
  const end=easternTimestamp(e.StartDate);
  if(end===null||end<=now||!Array.isArray(e.BettingMarkets))continue;
  for(const m of e.BettingMarkets){
   const mode=classifySportsDataFuture(m);
   if(!mode||m.BettingEventID!==e.BettingEventID||!Number.isInteger(m.BettingMarketID))continue;
   advertised.add(mode);
   if(m.AnyBetsAvailable!==true||!Array.isArray(m.BettingOutcomes)||typeof m.Name!=="string"||!m.Name.trim())continue;
   for(const o of m.BettingOutcomes){
    const book=o?.SportsBook,updated=easternTimestamp(o?.Updated),participant=typeof o?.Participant==="string"?o.Participant.trim():"";
    const bookId=book?.SportsbookID??book?.SportsBookID;
    if(o?.IsAvailable!==true||o.Unlisted!=null||o.BettingMarketID!==m.BettingMarketID||!Number.isInteger(o.BettingOutcomeID)||seen.has(o.BettingOutcomeID)||!Number.isInteger(bookId)||typeof book?.Name!=="string"||!book.Name.trim()||!Number.isInteger(o.PayoutAmerican)||Math.abs(o.PayoutAmerican)<100||updated===null||updated>now||!participant)continue;
    const point=o.Value==null?null:o.Value;
    if(point!==null&&(typeof point!=="number"||!Number.isFinite(point)))continue;
    const side=typeof o.BettingOutcomeType==="string"?o.BettingOutcomeType:"";
    if(mode==="wintotals"&&(point===null||!/^(over|under)$/i.test(side)))continue;
    seen.add(o.BettingOutcomeID);
    result[mode].push({eventId:"sdio-"+e.BettingEventID+"-"+m.BettingMarketID,startsAt:new Date(end).toISOString(),home:null,away:null,book:book.Name,bookKey:"sdio-"+bookId,market:mode==="wintotals"?"season_win_total":"outrights",outcome:mode==="wintotals"?(participant.toLowerCase()===side.toLowerCase()?side:participant+" · "+side):participant,player:null,point,price:o.PayoutAmerican,updatedAt:new Date(updated).toISOString(),competition:m.Name,provider:SPORTS_DATA_PROVIDER});
   }
  }
 }
 return {quotes:result,advertised:[...advertised]};
}

export function sportsDataWeekPath(season:unknown,week:unknown,group:unknown,now=Date.now()){
 if(typeof season!=="number"||!Number.isInteger(season)||season<nflSeason(now)-1||season>nflSeason(now)||typeof week!=="number"||!Number.isInteger(week)||week<1||week>18||!sportsDataPath(season,group))return null;
 return group==="UNGROUPED"?"GameOddsByWeek/"+season+"REG/"+week:"PreGameOddsByWeek/"+season+"REG/"+week+"/"+group;
}
// Latest available pregame prices, not a timestamped snapshot or closing line.
export function sportsDataWeeklyQuotes(raw:unknown,season:number,week:number,now=Date.now()){
 if(!Array.isArray(raw))throw Error("Invalid SportsDataIO weekly response.");
 const latest=new Map<string,any>();
 for(const g of raw){
  const kickoff=easternTimestamp(g?.DateTime);
  if(g?.Season!==season||g.SeasonType!==1||g.Week!==week||!Number.isInteger(g.ScoreId)||kickoff===null||kickoff>=now||!["Final","F/OT"].includes(g.Status)||typeof g.HomeTeamName!=="string"||!g.HomeTeamName.trim()||typeof g.AwayTeamName!=="string"||!g.AwayTeamName.trim()||!Array.isArray(g.PregameOdds))continue;
  for(const o of g.PregameOdds){
   const update=easternTimestamp(o?.Updated);
   if(o?.ScoreId!==g.ScoreId||String(o.OddType).toLowerCase()!=="pregame"||!Number.isInteger(o.SportsbookId)||typeof o.Sportsbook!=="string"||!o.Sportsbook.trim()||update===null||update>kickoff)continue;
   const entries=[["h2h",g.HomeTeamName,null,o.HomeMoneyLine],["h2h",g.AwayTeamName,null,o.AwayMoneyLine],["spreads",g.HomeTeamName,o.HomePointSpread,o.HomePointSpreadPayout],["spreads",g.AwayTeamName,o.AwayPointSpread,o.AwayPointSpreadPayout],["totals","Over",o.OverUnder,o.OverPayout],["totals","Under",o.OverUnder,o.UnderPayout]];
   for(const [market,outcome,point,price] of entries){
    if(!Number.isInteger(price)||Math.abs(price)<100||(market!=="h2h"&&(typeof point!=="number"||!Number.isFinite(point))))continue;
    const q={eventId:"sdio-game-"+g.ScoreId,startsAt:new Date(kickoff).toISOString(),home:g.HomeTeamName,away:g.AwayTeamName,book:o.Sportsbook,bookKey:"sdio-"+o.SportsbookId,market,outcome,player:null,point,price,updatedAt:new Date(update).toISOString(),provider:SPORTS_DATA_PROVIDER};
    const id=[q.eventId,q.bookKey,market,outcome].join("|");
    if(!latest.has(id)||Date.parse(latest.get(id).updatedAt)<update)latest.set(id,q);
   }
  }
 }
 return [...latest.values()];
}
