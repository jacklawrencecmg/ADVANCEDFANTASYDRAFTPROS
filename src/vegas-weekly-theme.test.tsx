import React from "react";
import {render,screen,fireEvent,cleanup,within,waitFor} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
import {readFileSync} from "node:fs";
import {VegasLive} from "./vegas-live";
import {ev,quote,history} from "./vegas-test-fixtures";
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
const theme={bgCard:"#fff",bgInput:"#eee",border:"#ccc",text:"#000",textSub:"#555"};
const Avatar=({name}:{name:string})=><img alt={name} src="/test-headshot.png"/>;
function mount(snapshots:any[]=[],more=false){
 const f=vi.fn(async(url,init)=>{
  const body=JSON.parse(init.body);
  if(String(url).endsWith("fetch-grade-props"))return {ok:true,json:async()=>({props:[],results:[]})};
  return {ok:true,json:async()=>body.mode==="events"?{mode:"events",events:ev}:body.mode==="props"?{mode:"props",quotes:[quote("event-a","Upcoming Player")]}:{...history,snapshots,historyHasMore:more}};
 });
 vi.stubGlobal("fetch",f);
 render(<VegasLive mode="props" token="test-auth" edgeUrl="https://example.test" theme={theme} Avatar={Avatar}/>);
 return f;
}
async function prior(){
 await screen.findByText("Upcoming Player · Over");
 fireEvent.click(screen.getByRole("button",{name:"Prior props"}));
 return await screen.findByLabelText("Archived week or snapshot");
}
describe("2026 weekly player props and Electric surfaces",()=>{
 it("offers all 16 weeks even when no snapshots exist, and fetches the selected week's stored outcomes",async()=>{
  const f=mount();const select=await prior();
  for(let n=1;n<=16;n++)expect(within(select).getByRole("option",{name:"2026 Week "+n})).toBeTruthy();
  fireEvent.change(select,{target:{value:"2026-1"}});
  expect(await screen.findByRole("heading",{name:"Week 1 Player Props"})).toBeTruthy();
  expect(await screen.findByText(/No verified archived player-prop prices for Week 1\./)).toBeTruthy();
  await waitFor(()=>expect(f.mock.calls.some(([url,init])=>String(url).endsWith("fetch-grade-props")&&JSON.parse(init.body).week===1&&JSON.parse(init.body).season===2026&&JSON.parse(init.body).fetch_only===true)).toBe(true));
  expect(screen.queryByText("Upcoming Player · Over")).toBeNull();
 });
 it("filters mixed snapshots by actual game week rather than capture date, retaining source and headshot",async()=>{
  const snapshots=[{id:"mixed",mode:"props",fetchedAt:"2026-12-20T12:00:00Z",provider:"Licensed feed",quotes:[
   {...quote("week16","Week Sixteen Player"),startsAt:"2026-12-25T01:15:00Z"},
   {...quote("week15","Week Fifteen Player"),startsAt:"2026-12-20T20:00:00Z"},
   {...quote("bad","Invalid Date Player"),startsAt:"invalid"},
   {...quote("next","Next Season Player"),startsAt:"2027-09-10T20:00:00Z"}]}];
  mount(snapshots);const select=await prior();
  fireEvent.change(select,{target:{value:"2026-16"}});
  const player=await screen.findByText("Week Sixteen Player · Over");
  const row=player.closest("tr")!;
  expect(within(row).getByText("Licensed feed")).toBeTruthy();
  expect(within(row).getByRole("img",{name:"Week Sixteen Player"})).toBeTruthy();
  expect(screen.queryByText("Week Fifteen Player · Over")).toBeNull();
  expect(screen.queryByText("Next Season Player · Over")).toBeNull();
  expect(screen.queryByText("Invalid Date Player · Over")).toBeNull();
  fireEvent.change(select,{target:{value:"2026-15"}});
  expect(await screen.findByText("Week Fifteen Player · Over")).toBeTruthy();
  expect(screen.queryByText("Week Sixteen Player · Over")).toBeNull();
 });
 it("keeps the selected week while browsing older captures and explicitly indicates incomplete page coverage",async()=>{
  const f=mount([],true);const select=await prior();
  fireEvent.change(select,{target:{value:"2026-7"}});
  expect(await screen.findByText(/on this snapshot page/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button",{name:"Older snapshots"}));
  await waitFor(()=>expect(f.mock.calls.some(([,i])=>JSON.parse(i.body).historyPage===1)).toBe(true));
  expect((select as HTMLSelectElement).value).toBe("2026-7");
 });
 it("uses shared theme tokens for all seven market containers, tables, sub-navigation and game cards",()=>{
  const css=readFileSync("styles.css","utf8"),source=readFileSync("src/vegas-live.tsx","utf8");
  for(const name of ["afdp-vegas-panel","afdp-vegas-mode","afdp-vegas-game-card","afdp-vegas-table","afdp-vegas-stored"]){expect(css).toContain("."+name);expect(source).toContain('className="'+name+'"');}
  expect(css).toContain(".afdp-workspace .afdp-odds-navigation");
  expect(css).toContain("var(--afdp-card-gradient)");
  expect(css).toContain("var(--afdp-action-gradient)");
  expect(css).toContain("var(--afdp-workspace-inset)");
 });
});
