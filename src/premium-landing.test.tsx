import React from "react";
import {render,screen,fireEvent,waitFor,cleanup} from "@testing-library/react";
import {afterEach,beforeEach,describe,it,expect,vi} from "vitest";
import {webcrypto} from "node:crypto";
import {PremiumLanding,tradeVerdict} from "./premium-landing";
beforeEach(()=>{localStorage.clear();vi.stubGlobal("crypto",webcrypto);});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
const theme={bgCard:"#fff",bgInput:"#eee",border:"#ccc",text:"#000",textSub:"#555"};
const pool=[{name:"Player Alpha",pos:"QB",tradeVal:400},{name:"Player Beta",pos:"RB",tradeVal:300}];
function mount(user:any=null, status="available",claim="granted"){
 const onSignup=vi.fn(),onSignin=vi.fn(),onUpgrade=vi.fn(),onResult=vi.fn();
 const f=vi.fn(async(_u:any,init:any)=>{const b=JSON.parse(init.body);return {ok:true,json:async()=>({status:b.action==="status"?status:claim})} as any});
 vi.stubGlobal("fetch",f);
 render(<PremiumLanding theme={theme} pool={pool} budget={100} scoring="Dynasty" totals={(p,faab)=>p.reduce((s,x)=>s+x.tradeVal,faab)} edgeUrl="https://example.test" user={user} showTrial={true} onSignup={onSignup} onSignin={onSignin} onUpgrade={onUpgrade} onResult={onResult}/>);
 return {f,onSignup,onSignin,onUpgrade,onResult};
}
async function choose(){
 await screen.findByRole("button",{name:"Analyze my free trade"});
 fireEvent.change(screen.getByLabelText("Team A search"),{target:{value:"Alpha"}});fireEvent.click(screen.getByRole("button",{name:"Player Alpha · QB"}));
 fireEvent.change(screen.getByLabelText("Team B search"),{target:{value:"Beta"}});fireEvent.click(screen.getByRole("button",{name:"Player Beta · RB"}));
}
describe("Single guest trade and paid tool access",()=>{
 it("allows one server-authorized guest analysis and then closes the builder",async()=>{const {f,onResult,onSignup}=mount();await choose();expect(screen.queryByText("400")).toBeNull();fireEvent.click(screen.getByRole("button",{name:"Analyze my free trade"}));expect(await screen.findByText("Your free analysis has been used.")).toBeTruthy();expect(screen.getByText("Team A overpays")).toBeTruthy();expect(screen.queryByLabelText("Team A search")).toBeNull();expect(onResult).toHaveBeenCalledTimes(1);expect(f.mock.calls.filter(([,i])=>JSON.parse(i.body).action==="claim")).toHaveLength(1);fireEvent.click(screen.getByRole("button",{name:"Create account"}));expect(onSignup).toHaveBeenCalledOnce();});
 it("does not reveal an analysis when browser/network claim is refused",async()=>{const {onResult}=mount(null,"available","used");await choose();fireEvent.click(screen.getByRole("button",{name:"Analyze my free trade"}));expect(await screen.findByText(/already used the free analysis/)).toBeTruthy();expect(screen.queryByText("Team A overpays")).toBeNull();expect(onResult).not.toHaveBeenCalled();});
 it("blocks a new browser when server indicates network already used",async()=>{mount(null,"used");expect(await screen.findByText("Your free analysis has been used.")).toBeTruthy();expect(screen.queryByRole("button",{name:"Analyze my free trade"})).toBeNull();});
 it("free registered account sees paid options instead of another trial",()=>{const {f,onUpgrade}=mount({plan:"free"});expect(screen.queryByRole("button",{name:"Analyze my free trade"})).toBeNull();fireEvent.click(screen.getByRole("button",{name:"Choose Pro"}));expect(onUpgrade).toHaveBeenCalledWith("pro");expect(f).not.toHaveBeenCalled();});
 it("retains both paid options",()=>{const {onUpgrade}=mount({plan:"free"});fireEvent.click(screen.getByRole("button",{name:"Choose Elite"}));expect(onUpgrade).toHaveBeenCalledWith("elite");});
 it("uses existing fair-trade threshold",()=>{expect(tradeVerdict(100,95)).toBe("Fair Trade");expect(tradeVerdict(90,120)).toBe("Team B overpays");});
});