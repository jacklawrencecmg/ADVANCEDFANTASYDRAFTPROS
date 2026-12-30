export const PROP_MARKETS=["player_pass_yds","player_pass_tds","player_rush_yds","player_reception_yds","player_receptions","player_anytime_td"];
export const EXTRA_PROP_MARKETS=["player_pass_completions","player_pass_attempts","player_pass_interceptions","player_rush_attempts","player_rush_longest","player_reception_longest","player_pass_longest_completion","player_pass_rush_yds","player_rush_reception_yds","player_pass_rush_reception_yds","player_rush_tds","player_reception_tds","player_rush_reception_tds","player_pass_rush_reception_tds","player_1st_td","player_last_td","player_tds_over","player_tds","player_sacks","player_solo_tackles","player_tackles_assists","player_assists","player_defensive_interceptions","player_field_goals","player_kicking_points","player_pats","player_pass_yds_q1","player_rush_yds_alternate","player_reception_yds_alternate","player_pass_yds_alternate","player_receptions_alternate"];
// The discovery response is event-specific. Never request arbitrary keys supplied by a client.
export function selectExtraProps(raw:any,eventId:string,credits:number|null){
 if(credits===null||!Number.isFinite(credits)||raw?.id!==eventId||raw?.sport_key!=="americanfootball_nfl"||!Array.isArray(raw.bookmakers))return [];
 const advertised=new Set<string>();
 for(const b of raw.bookmakers)for(const m of (Array.isArray(b?.markets)?b.markets:[]))if(typeof m?.key==="string")advertised.add(m.key);
 return EXTRA_PROP_MARKETS.filter(m=>advertised.has(m)).slice(0,Math.max(0,Math.min(EXTRA_PROP_MARKETS.length,Math.floor(credits)-10)));
}
export function snapshotId(fetchedAt:string,mode:string,event=""){
 // Immutable capture per refresh; same timestamp is idempotent.
 return "afdp_vegas_snapshot_"+new Date(fetchedAt).toISOString()+"_"+mode+(event?"_"+event:"");
}
export function collectionEvents(events:any,now=Date.now()){
 if(!Array.isArray(events))return [];
 return [...new Map(events.filter(e=>typeof e?.id==="string"&&/^[a-f0-9]{32}$/.test(e.id)&&Date.parse(e.startsAt)>now&&Date.parse(e.startsAt)<=now+7*86400000).map(e=>[e.id,e])).values()].sort((a:any,b:any)=>Date.parse(a.startsAt)-Date.parse(b.startsAt));
}
export function classifySport(s:any):string|null{
 if(s?.key==="americanfootball_nfl_super_bowl_winner")return "futures";
 if(typeof s?.key!=="string"||!s.key.startsWith("americanfootball_nfl_"))return null;
 const t=String(s.title||"")+" "+String(s.description||"");
 if(/division (?:winner|champion)|win (?:the )?division/i.test(t))return "divisions";
 if(/(?:season|regular season) win totals?|team win totals?|regular season wins|total (?:regular season )?wins/i.test(t))return "wintotals";
 if(/\b(?:MVP|most valuable player|offensive player of the year|defensive player of the year|rookie of the year|coach of the year|comeback player of the year|offensive rookie of the year|defensive rookie of the year|OPOY|DPOY|OROY|DROY|CPOY)\b/i.test(t))return "awards";
 if(/conference winner|(?:AFC|NFC) champion|make (?:the )?playoffs/i.test(t))return "futures";
 return null;
}
export function normalizeQuotes(events:any,markets:string[],upcoming:boolean,now=Date.now()){
 const quotes:any[]=[];
 if(!Array.isArray(events))return quotes;
 for(const e of events){
   if(!e||typeof e.id!=="string"||!Number.isFinite(Date.parse(e.commence_time))||(upcoming&&Date.parse(e.commence_time)<=now))continue;
   for(const b of (Array.isArray(e.bookmakers)?e.bookmakers:[])){
     if(!b.key||!b.title)continue;
     for(const m of (Array.isArray(b.markets)?b.markets:[])){
       if(!markets.includes(m.key))continue;
       const updated=m.last_update||b.last_update;
       if(!Number.isFinite(Date.parse(updated))||Date.parse(updated)>now+300000)continue;
       for(const o of (Array.isArray(m.outcomes)?m.outcomes:[])){
         if(typeof o.name!=="string"||!o.name||typeof o.price!=="number"||!Number.isFinite(o.price)||Math.abs(o.price)<100)continue;
         if(o.point!==undefined&&(typeof o.point!=="number"||!Number.isFinite(o.point)))continue;
         quotes.push({eventId:e.id,startsAt:e.commence_time,home:e.home_team||null,away:e.away_team||null,book:b.title,bookKey:b.key,market:m.key,outcome:o.name,player:typeof o.description==="string"?o.description:null,point:o.point??null,price:o.price,updatedAt:updated});
       }
     }
   }
 }
 return quotes;
}

export function normalizeScores(events:any){
 if(!Array.isArray(events))return [];
 return events.flatMap(e=>{
  if(!e||e.completed!==true||typeof e.id!=="string"||!Number.isFinite(Date.parse(e.commence_time))||!Array.isArray(e.scores))return [];
  const read=(team:string)=>{const s=e.scores.find((x:any)=>x.name===team)?.score;return typeof s==="string"&&/^\d+$/.test(s)?Number(s):null;};
  const home=read(e.home_team),away=read(e.away_team);
  if(home===null||away===null)return [];
  return [{eventId:e.id,home:e.home_team,away:e.away_team,homeScore:home,awayScore:away,startsAt:e.commence_time,updatedAt:e.last_update}];
 });
}
export function settleGameQuote(q:any,s:any){
 if(!s||q.eventId!==s.eventId||q.home!==s.home||q.away!==s.away||!Number.isFinite(s.homeScore)||!Number.isFinite(s.awayScore)||!Number.isFinite(q.point))return "Unverified";
 if(q.market==="spreads"&&[s.home,s.away].includes(q.outcome)){const margin=(q.outcome===s.home?s.homeScore-s.awayScore:s.awayScore-s.homeScore)+q.point;return margin>0?"Covers":margin<0?"Does not cover":"Push";}
 if(q.market==="totals"&&["Over","Under"].includes(q.outcome)){const margin=s.homeScore+s.awayScore-q.point;return margin===0?"Push":((margin>0)===(q.outcome==="Over"))?"Wins":"Loses";}
 return "Unverified";
}

export const FUTURE_MODES=["futures","divisions","wintotals","awards"] as const;
// Report inactive advertised categories separately from unsupported categories.
// Only explicitly active NFL outrights can be requested.
export function futureCoverage(sports:unknown,mode:string){
 const matching=Array.isArray(sports)?sports.filter(s=>s?.has_outrights===true&&classifySport(s)===mode):[];
 const keys=(list:any[])=>[...new Set<string>(list.map(s=>s.key))].sort();
 const active=keys(matching.filter(s=>s.active===true));
 const inactive=keys(matching.filter(s=>s.active===false));
 return {active,inactive,status:active.length?"advertised":inactive.length?"out_of_season":"not_advertised"};
}
export const HISTORICAL_MARKETS=["h2h","spreads","totals"];
export function historicalRequest(date:unknown,now=Date.now()){
 // Single explicitly dated snapshot; no arbitrary provider paths or date ranges.
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(date))return null;
 const ms=Date.parse(date);
 if(!Number.isFinite(ms)||new Date(ms).toISOString()!==(date.includes(".")?date:date.replace("Z",".000Z"))||ms>now-300000||ms<now-366*86400000)return null;
 return new Date(ms).toISOString();
}
export function historicalQuotes(raw:any,requested:string){
 const date=Date.parse(requested),snapshot=Date.parse(raw?.timestamp);
 if(!Number.isFinite(date)||!Number.isFinite(snapshot)||snapshot>date||date-snapshot>600000||!Array.isArray(raw?.data))throw Error("Invalid historical snapshot timestamp or response.");
 // Preserve exact bookmaker update and odds; omit in-progress games and any
 // quote whose update postdates the provider's archive timestamp.
 const quotes=normalizeQuotes(raw.data.filter((e:any)=>e?.sport_key==="americanfootball_nfl"),HISTORICAL_MARKETS,true,snapshot).filter(q=>Date.parse(q.updatedAt)<=snapshot);
 return {snapshotAt:new Date(snapshot).toISOString(),quotes};
}


// Production claim_afdp_vegas_refresh only accepts this private cache namespace.
export function providerLeaseId(kind:"sdio_futures"|"sdio_history_request"|"history_request",key:string){return "afdp_vegas_market_"+kind+"_"+key;}
