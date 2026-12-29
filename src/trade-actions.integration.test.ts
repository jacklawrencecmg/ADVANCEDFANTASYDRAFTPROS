// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { tVal } from "./logic";

function setup() {
  const source=readFileSync(new URL("../afdp.tsx",import.meta.url),"utf8");
  const code=source.slice(source.indexOf("  function resetTradeResult(){"),source.indexOf("  var tradeContext=useMemo"));
  const player={name:"Test QB",pos:"QB",tradeVal:4000,age:27};
  const pick={name:"2027 2nd Round",pos:"PICK",est:1000,tradeVal:1000};
  const persisted: Record<string,string>={};
  const ctx:any={tradePool:[player,pick],tradeA:[],tradeB:[],tradeAddPending:null,canonicalTradeTotal:tVal,budget:200,analyzed:true,tradeSaved:false,tvA:4000,tvB:1050,faabA:0,faabB:5,scoring:"Dynasty",format:"PPR",leagueType:"Dynasty",sfMode:false,idpMode:false,teams:12,tePremium:0,customPPRVal:1,tradeHistory:[],generateRequestId:()=>"test-id",verdict:()=>({sub:"Team B wins"}),localStorage:{setItem:(k:string,v:string)=>persisted[k]=v}};
  for(const prop of ["Analyzed","TradeSaved","TradeSaveError","AiAnalysis","CounterOffer","AiSuggestions","TradeAddPending","TradeHistory","Tab","TradeA","TradeB"]){
    const key=prop[0].toLowerCase()+prop.slice(1);
    ctx["set"+prop]=(v:any)=>ctx[key]=typeof v==="function"?v(ctx[key]):v;
  }
  vm.createContext(ctx);vm.runInContext(code,ctx);
  return {ctx,player,pick,persisted};
}
describe("production trade actions",()=>{
  it("adds players and picks to the chosen side without duplicating the same asset",()=>{
    const {ctx,player,pick}=setup();
    ctx.addToTrade(player);expect(ctx.tradeAddPending).toBe(player);
    ctx.confirmAddToSide("A");expect(ctx.tradeA).toHaveLength(1);expect(ctx.tab).toBe("trade");
    ctx.addToTrade(player);ctx.confirmAddToSide("B");expect(ctx.tradeB).toHaveLength(0);
    ctx.addToTrade(pick);ctx.confirmAddToSide("B");expect(ctx.tradeB).toHaveLength(1);
  });
  it("persists actual assets, values and FAAB and refuses to claim success if storage fails",()=>{
    const {ctx,player,pick,persisted}=setup();
    ctx.addToTrade(player);ctx.confirmAddToSide("A");ctx.addToTrade(pick);ctx.confirmAddToSide("B");
    ctx.analyzed=true;ctx.saveCurrentTrade();expect(ctx.tradeSaved).toBe(true);
    const record=JSON.parse(persisted.fdp_th_v1)[0];
    expect(record.sideA[0].val).toBe(4000);expect(record.sideB[0].val).toBe(1000);expect(record.faabB).toBe(5);
    ctx.tradeSaved=false;ctx.localStorage.setItem=()=>{throw Error("quota")};ctx.saveCurrentTrade();
    expect(ctx.tradeSaved).toBe(false);expect(ctx.tradeSaveError).toMatch(/could not be saved/);
  });
});
