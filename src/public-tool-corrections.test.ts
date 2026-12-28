import { describe, expect, it } from "vitest";
import { eligibleRookies, keeperRecommendations, matchupInputs, simulateMatchup } from "./public-tool-corrections";
import { tVal } from "./logic";

describe("public tool regressions", () => {
  const allen={name:"Josh Allen",pos:"QB",proj:{PPR:432,Half:432,Standard:432},tradeVal:9100};
  const burrow={name:"Joe Burrow",pos:"QB",proj:{PPR:388,Half:388,Standard:388},tradeVal:8200};
  it("reports realistic per-game estimates rather than season sums",()=>{
    const inputs=matchupInputs([allen,burrow],"PPR",{});
    expect(inputs.points[0]).toBeCloseTo(432/17);
    expect(inputs.points[1]).toBeCloseTo(388/17);
    expect(inputs.source).toContain("not a current-week forecast");
  });
  it("uses a complete fresh weekly feed, including legitimate zero points",()=>{
    const now=100000;
    const inputs=matchupInputs([allen,burrow],"PPR",{"Josh Allen":"1","Joe Burrow":"2"},{map:{"1":{ppr:22.3},"2":{ppr:0}},week:17,season:"2026",ts:now},now);
    expect(inputs.points).toEqual([22.3,0]);
    expect(inputs.source).toContain("Week 17");
  });
  it("does not mix real weekly values with stale or missing data",()=>{
    const now=100000000;
    const inputs=matchupInputs([allen,burrow],"PPR",{"Josh Allen":"1"},{map:{"1":{ppr:22.3}},week:17,season:"2026",ts:now},now);
    expect(inputs.points[0]).toBeCloseTo(432/17);
    const stale=matchupInputs([allen],"PPR",{"Josh Allen":"1"},{map:{"1":{ppr:22.3}},week:17,season:"2026",ts:0},now);
    expect(stale.points[0]).toBeCloseTo(432/17);
  });
  it("rejects missing season data rather than inventing zero",()=>{
    expect(matchupInputs([{name:"Missing",pos:"QB"}],"PPR",{}).missing).toEqual(["Missing"]);
  });
  it("assigns equal chance to exact ties",()=>{
    const r=simulateMatchup([20],[20],()=>0.5);
    expect(r.winPctA).toBe(50);expect(r.winPctB).toBe(50);
    expect(r.projA).toBe(20);
  });
  it("keeper summaries reconcile actual selected rows and flat default cost",()=>{
    const result=keeperRecommendations([{name:"B",pos:"RB",tradeVal:6000},{name:"A",pos:"WR",tradeVal:8000},{name:"C",pos:"TE",tradeVal:500}],3,1000);
    expect(result.rows.map(r=>r.player.name)).toEqual(["A","B"]);
    expect(result.totalCost).toBe(2000);
    expect(result.totalValue).toBe(14000);
    expect(result.rows.reduce((n,r)=>n+r.net,0)).toBe(result.totalValue-result.totalCost);
  });
  it("does not substitute global rankings for an empty roster",()=>{
    expect(keeperRecommendations([],3,1000)).toEqual({rows:[],totalValue:0,totalCost:0});
  });
  it("restricts a rookie draft to the selected class and IDP setting",()=>{
    const players=[{name:"A",pos:"RB",note:"2026 pick 1-03",tradeVal:8000},{name:"B",pos:"LB",note:"2026 #4",tradeVal:6600},{name:"C",pos:"RB",note:"2025 pick 4-01; 2026 starting RB",tradeVal:9000}];
    expect(eligibleRookies(players,false).map(p=>p.name)).toEqual(["A"]);
    expect(eligibleRookies(players,true).map(p=>p.name)).toEqual(["A","B"]);
  });
  it("restores the established FAAB conversion in the production calculation",()=>{
    expect(tVal([{pos:"RB",tradeVal:5000},{pos:"PICK",est:3000,tradeVal:3090}],50,200)).toBe(8500);
  });
});
