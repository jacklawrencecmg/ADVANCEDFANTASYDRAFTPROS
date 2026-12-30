import {describe,it,expect} from "vitest";
import {normalizeQuotes,classifySport,PROP_MARKETS,normalizeScores,settleGameQuote} from "../supabase/functions/afdp-vegas/markets";
const now=Date.parse("2026-12-29T20:00:00Z");
const market=(name:string,price:number,point:number)=>({key:"player_pass_yds",last_update:"2026-12-29T19:59:00Z",outcomes:[{name:"Over",description:name,price,point}]});
const event={id:"event",commence_time:"2027-01-01T00:00:00Z",home_team:"Home",away_team:"Away",bookmakers:[{key:"a",title:"Book A",markets:[market("Player A",-110,225.5)]},{key:"b",title:"Book B",markets:[market("Player A",105,230.5)]}]};
describe("Verified Vegas quotes",()=>{
 it("preserves each exact player, line, book, price and timestamp instead of merging unrelated prices",()=>{
 const q=normalizeQuotes([event],PROP_MARKETS,true,now);
 expect(q).toHaveLength(2);expect(q[0]).toMatchObject({player:"Player A",point:225.5,price:-110,book:"Book A",home:"Home",away:"Away",updatedAt:"2026-12-29T19:59:00Z"});expect(q[1]).toMatchObject({point:230.5,price:105,book:"Book B"});
 });
 it("rejects started games, unknown markets, invalid timestamps or prices",()=>{
 expect(normalizeQuotes([{...event,commence_time:"2026-12-28"}],PROP_MARKETS,true,now)).toEqual([]);
 expect(normalizeQuotes([event],["h2h"],true,now)).toEqual([]);
 expect(normalizeQuotes([{...event,bookmakers:[{key:"a",title:"A",markets:[{...market("P",0,1),last_update:"invalid"}]}]}],PROP_MARKETS,true,now)).toEqual([]);
 });
 it("does not assume divisions, awards or win total coverage from generic NFL or Super Bowl listings",()=>{
 expect(classifySport({key:"americanfootball_nfl",title:"NFL"})).toBeNull();
 expect(classifySport({key:"americanfootball_nfl_super_bowl_winner",title:"NFL Super Bowl Winner"})).toBe("futures");
 expect(classifySport({key:"americanfootball_nfl_unknown",title:"NFL"})).toBeNull();
 expect(classifySport({key:"americanfootball_nfl_test",title:"NFL Division Winner"})).toBe("divisions");
 });
});
describe("Verified score settlement",()=>{
 const base={id:"game",completed:true,commence_time:"2026-12-27T20:00:00Z",home_team:"Home",away_team:"Away",scores:[{name:"Home",score:"30"},{name:"Away",score:"20"}]};
 it("accepts only completed provider scores, rejects missing teams and nonnumeric scores",()=>{expect(normalizeScores([base,{...base,completed:false},{...base,scores:[{name:"Home",score:"30"}]}])).toHaveLength(1);});
 it("settles exact event and exact quote, including pushes",()=>{const s=normalizeScores([base])[0];const q={eventId:"game",home:"Home",away:"Away",market:"spreads",outcome:"Home",point:-3};expect(settleGameQuote(q,s)).toBe("Covers");expect(settleGameQuote({...q,point:-10},s)).toBe("Push");expect(settleGameQuote({...q,point:-12},s)).toBe("Does not cover");expect(settleGameQuote({...q,market:"totals",outcome:"Over",point:49},s)).toBe("Wins");expect(settleGameQuote({...q,market:"totals",outcome:"Under",point:49},s)).toBe("Loses");expect(settleGameQuote({...q,eventId:"different"},s)).toBe("Unverified");expect(settleGameQuote(q,undefined)).toBe("Unverified");});
});