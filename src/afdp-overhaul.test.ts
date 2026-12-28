// @vitest-environment node
import {describe,it,expect} from "vitest";
import {parseSleeperInput,fetchSleeperLeague,manualTeams,normalizeSleeperTeams,sleeperPlayerMap,leagueMetrics} from "./league-import";
import {rankIndependentValues} from "./afdp-value-intelligence";
const players=[{name:"QB One",pos:"QB",age:25,proj:{PPR:320,Standard:320},tradeVal:4000},{name:"WR One",pos:"WR",age:23,proj:{PPR:280,Standard:190},tradeVal:5000},{name:"WR Two",pos:"WR",age:30,proj:{PPR:180,Standard:120},tradeVal:2500}];
const context={dynasty:true,superflex:false,ppr:1,tePremium:0,teams:12,idp:false};
describe("AFDP independent projection model",()=>{
 it("ignores competitor value fields and sorts deterministically",()=>{
   const first=rankIndependentValues(players.map(p=>({...p,ktcVal:9999})),context);
   const second=rankIndependentValues(players.map(p=>({...p,ktcVal:1})),context);
   expect(first.map(p=>p.tradeVal)).toEqual(second.map(p=>p.tradeVal));
   expect(first.every(p=>p.tradeVal>=0&&p.tradeVal<=9999)).toBe(true);
   expect(first.find(p=>p.name==="WR One")!.tradeVal).toBeGreaterThan(first.find(p=>p.name==="WR Two")!.tradeVal);
 });
 it("applies QB scarcity and reports missing evidence",()=>{
   expect(rankIndependentValues(players,{...context,superflex:true}).find(p=>p.pos==="QB")!.tradeVal).toBeGreaterThan(rankIndependentValues(players,context).find(p=>p.pos==="QB")!.tradeVal);
   const missing=rankIndependentValues([{name:"Unknown",pos:"QB"}],context)[0];
   expect(missing.valuationStatus).toBe("unavailable");expect(missing.tradeVal).toBe(0);
 });
});
describe("league connectivity",()=>{
 it("accepts usernames, IDs, and a valid provider URL but rejects lookalikes",()=>{
   expect(parseSleeperInput("abc")).toEqual({username:"abc"});expect(parseSleeperInput("12345678")).toEqual({id:"12345678"});expect(parseSleeperInput("https://sleeper.com/leagues/12345678")).toEqual({id:"12345678"});expect(()=>parseSleeperInput("https://evil.test/leagues/12345678")).toThrow();
 });
 it("fetches all necessary provider resources and retains unknown identities without invented value",async()=>{
   const base="https://example.test/v1";const data:any={"/league/12345678":{league_id:"12345678",sport:"nfl",roster_positions:["QB","WR","BN"]},"/league/12345678/rosters":[{roster_id:1,owner_id:"u1",players:["1","missing"],settings:{wins:3,losses:1}}],"/league/12345678/users":[{user_id:"u1",display_name:"Owner"}],"/players/nfl":{"1":{full_name:"QB One"}}};
   const mock=async(url:any)=>new Response(JSON.stringify(data[String(url).replace(base,"")]),{status:200});
   const r=await fetchSleeperLeague("12345678",base,mock as typeof fetch);
   const teams=normalizeSleeperTeams(r.rosters,r.users,sleeperPlayerMap(players,r.db,{}));
   expect(teams[0].players[0].name).toBe("QB One");expect(teams[0].players[1].unvalued).toBe(true);expect(teams[0].players[1].tradeVal).toBe(0);
   expect(leagueMetrics(teams,r.league.roster_positions).teams[0].unvaluedCount).toBe(1);
 });
 it("rejects incomplete provider results",async()=>{await expect(fetchSleeperLeague("12345678","https://example.test",async()=>new Response("{}",{status:503}))).rejects.toThrow("HTTP 503");});
 it("builds real manual teams, rejects duplicates and unmatched names",()=>{
   const result=manualTeams("## One\nQB One\nWR One\n## Two\nWR Two",players);
   expect(result).toHaveLength(2);expect(leagueMetrics(result,null).teams[0].totalVal).toBe(9000);
   expect(()=>manualTeams("QB One\nQB One",players)).toThrow("Duplicate");
   expect(()=>manualTeams("Fake",players)).toThrow("Unmatched");
 });
});

import {fetchEspnPublicLeague,normalizeEspnTeams} from "./league-import";
describe("authorized ESPN public league adapter",()=>{
 it("does not send private cookies and resolves imported roster entries",async()=>{
   let sent:any;
   const payload={teams:[{id:3,name:"Team",roster:{entries:[{playerPoolEntry:{player:{fullName:"QB One"}}}]},record:{overall:{wins:2,losses:1}}}]};
   const data=await fetchEspnPublicLeague("123","2026","https://example.test",async(_url,init)=>{sent=JSON.parse(String(init?.body));return new Response(JSON.stringify(payload));});
   expect(sent).toEqual({leagueId:"123",year:"2026"});
   expect(normalizeEspnTeams(data,players)[0].players[0].name).toBe("QB One");
 });
});
