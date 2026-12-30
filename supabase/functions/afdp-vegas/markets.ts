export const PROP_MARKETS=["player_pass_yds","player_pass_tds","player_rush_yds","player_reception_yds","player_receptions","player_anytime_td"];
export const EXTRA_PROP_MARKETS=["player_pass_completions","player_pass_attempts","player_pass_interceptions","player_rush_attempts","player_rush_longest","player_reception_longest","player_pass_longest","player_pass_rush_yds","player_rush_reception_yds","player_pass_rush_reception_yds","player_first_td","player_last_td","player_rush_yds_alternate","player_reception_yds_alternate","player_pass_yds_alternate","player_receptions_alternate"];
export function classifySport(s:any):string|null{
 if(s.key==="americanfootball_nfl_super_bowl_winner")return "futures";
 if(!s.key.startsWith("americanfootball_nfl_"))return null;
 const t=String(s.title||"")+" "+String(s.description||"");
 if(/division winner|win (?:the )?division/i.test(t))return "divisions";
 if(/(?:season|regular season) win totals?|team win totals?/i.test(t))return "wintotals";
 if(/\b(?:MVP|most valuable player|offensive player of the year|defensive player of the year|rookie of the year|coach of the year|comeback player of the year)\b/i.test(t))return "awards";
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
