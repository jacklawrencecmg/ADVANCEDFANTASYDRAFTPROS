// @vitest-environment node
import {describe,it,expect} from "vitest";
import {parseSleeperInput,fetchSleeperLeague,manualTeams,normalizeSleeperTeams,sleeperPlayerMap,leagueMetrics} from "./league-import";
import {rankIndependentValues} from "./afdp-value-intelligence";
const players=[{name:"QB One",pos:"QB",age:25,proj:{PPR:320,Standard:320},tradeVal:4000},{name:"WR One",pos:"WR",age:23,proj:{PPR:280,Standard:190},tradeVal:5000},{name:"WR Two",pos:"WR",age:30,proj:{PPR:180,Standard:120},tradeVal:2500}];
const context={dynasty:true,superflex:false,ppr:1,tePremium:0,teams:12,idp:false};
describe("AFDP independent projection model",()=>{
 it("anchors confirmed KTC references, then applies capped FDP flare",()=>{
   const high=rankIndependentValues(players.map(p=>({...p,ktcVal:8000})),context);
   const low=rankIndependentValues(players.map(p=>({...p,ktcVal:1000})),context);
   expect(high.every((p,i)=>p.tradeVal>low[i].tradeVal)).toBe(true);
   expect(high.every(p=>p.tradeVal>=0&&p.tradeVal<=9999)).toBe(true);
   expect(high.find(p=>p.name==="WR One")!.tradeVal).toBeGreaterThan(high.find(p=>p.name==="WR Two")!.tradeVal);
   expect(Math.abs(high.find(p=>p.name==="WR One")!.tradeVal-8000)/8000).toBeLessThanOrEqual(.18);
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

import {simulateRosterTrade} from "./league-import";
describe("connected trade roster impact",()=>{
 const rosters=[{name:"Mine",players:[players[0],players[1]]},{name:"Opponent",players:[players[2]]}];
 it("uses imported ownership and simulates both teams, ranks and lineup",()=>{
  const result=simulateRosterTrade(rosters,0,[players[1]],[players[2]],["QB","WR","BN"]);
  expect(result.userSide).toBe("A");expect(result.impact).toMatchObject({bVal:9000,aVal:6500,delta:-2500,lnB:{sv:9000,bv:0},lnA:{sv:6500,bv:0},prB:{WR:1},prA:{WR:2}});
  expect(simulateRosterTrade(rosters,0,[players[2]],[players[1]],null).userSide).toBe("B");
  expect(rosters[0].players).toHaveLength(2);
 });
 it("does not invent ownership or missing values",()=>{
  expect(simulateRosterTrade(rosters,0,[players[0]],[players[1]],null).impact).toBeNull();
  expect(simulateRosterTrade(rosters,0,[players[0]],[{name:"Unowned",pos:"QB",tradeVal:8000}],null).impact).toBeNull();
  const missing=[{...rosters[0],players:[{...players[0],unvalued:true},players[1]]},rosters[1]];
  expect(simulateRosterTrade(missing,0,[players[1]],[players[2]],null).impact).toBeNull();
 });
 it("withholds league-wide rank when a third roster is incomplete, without discarding verified local impact",()=>{
  const result=simulateRosterTrade([...rosters,{name:"Unknown",players:[{name:"Unknown",pos:"WR",unvalued:true}]}],0,[players[1]],[players[2]],null);
  expect(result.impact).toMatchObject({delta:-2500,prA:null,prB:null,lnA:null,lnB:null});
 });
});

import {tVal} from "./logic";
describe("valuation and trade-context parity",()=>{
 it("uses age in dynasty but not redraft, and applies TE premium",()=>{
  const pool=[{name:"Old",pos:"WR",age:34,proj:{PPR:300,Standard:200}},{name:"Young",pos:"WR",age:22,proj:{PPR:280,Standard:180}},{name:"TE",pos:"TE",age:25,proj:{PPR:220,Standard:140}}];
  expect(rankIndependentValues(pool,context).find(p=>p.name==="Young")!.tradeVal).toBeGreaterThan(rankIndependentValues(pool,context).find(p=>p.name==="Old")!.tradeVal);
  expect(rankIndependentValues(pool,{...context,dynasty:false}).find(p=>p.name==="Old")!.tradeVal).toBeGreaterThan(rankIndependentValues(pool,{...context,dynasty:false}).find(p=>p.name==="Young")!.tradeVal);
  expect(rankIndependentValues(pool,{...context,tePremium:1}).find(p=>p.pos==="TE")!.tradeVal).toBeGreaterThan(rankIndependentValues(pool,context).find(p=>p.pos==="TE")!.tradeVal);
 });
 it("uses the shared total for players, picks and FAAB",()=>{
  expect(tVal([players[0],{pos:"PICK",est:1000}],10,200)).toBe(5100);
 });
});

import {explainIndependentValue} from "./afdp-value-intelligence";
describe("independent AFDP explanation",()=>{
 it("explains actual valuation inputs, marks missing data, and does not represent estimates as market values",()=>{
  const explanation=explainIndependentValue({...players[0],posRank:1},{...context,superflex:true});
  expect(explanation.find(f=>f.label==="Superflex")?.impact).toBe("positive");
  expect(explanation.find(f=>f.label==="Evidence")?.detail).toContain("not a live market price");
  expect(explainIndependentValue({name:"Missing",pos:"WR"},context)[0].label).toBe("Missing projection");
  expect(explainIndependentValue(players[2],{...context,dynasty:false}).find(f=>f.label==="Age trajectory")?.detail).toContain("disabled");
 });
});

describe("league metrics sorting and coverage",()=>{
 it("sorts by verified roster value without disconnecting the team identifier or ranking index",()=>{
  const rows=[{ownerId:"lower",players:[players[2]]},{ownerId:"higher",players:[players[0],players[1]]}];
  const league=leagueMetrics(rows,["QB","WR","BN"]);
  expect(league.teams[0]).toMatchObject({ownerId:"higher",idx:0,overallRank:1,starterRank:1});
  expect(league.teams[1]).toMatchObject({ownerId:"lower",idx:1,overallRank:2,starterRank:2});
  expect(league.avg.totalVal).toBe(5750);
  expect(leagueMetrics(rows,null).starterSlots).toBeNull();
  expect(rows[0].ownerId).toBe("lower");
 });
});

import {offensiveLineup,leagueSlotConfig,normalizeLeaguePosition} from "./league-import";
describe("provider lineup slot semantics",()=>{
 it("preserves restricted flex eligibility and avoids double counting",()=>{
  const p=[{name:"WR",pos:"WR",tradeVal:100},{name:"RB",pos:"RB",tradeVal:90},{name:"TE",pos:"TE",tradeVal:80}];
  expect(offensiveLineup(p,["REC_FLEX","WRRB_FLEX"])).toEqual({starterVal:190,benchVal:80});
  expect(offensiveLineup(p,["REC_FLEX"])).toEqual({starterVal:100,benchVal:170});
  expect(leagueSlotConfig(["QB","QB","IDP_FLEX","BN"]).totalStarters).toBe(2);
  expect(offensiveLineup(p,["UNKNOWN"])).toBeNull();
  expect(["DE","OLB","CB","DEF"].map(normalizeLeaguePosition)).toEqual(["DL","LB","DB","DST"]);
 });
});
