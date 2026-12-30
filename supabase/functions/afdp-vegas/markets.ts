export const PROP_MARKETS=["player_pass_yds","player_pass_tds","player_rush_yds","player_reception_yds","player_receptions","player_anytime_td"];
export function classifySport(s:any):string|null{
 if(s.key==="americanfootball_nfl_super_bowl_winner")return "futures";
 if(!s.key.startsWith("americanfootball_nfl_"))return null;
 const t=String(s.title||"")+" "+String(s.description||"");
 if(/division winner/i.test(t))return "divisions";
 if(/(?:season|regular season) win totals?/i.test(t))return "wintotals";
 if(/\b(?:MVP|most valuable player|offensive player of the year|defensive player of the year|rookie of the year|coach of the year|comeback player of the year)\b/i.test(t))return "awards";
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
