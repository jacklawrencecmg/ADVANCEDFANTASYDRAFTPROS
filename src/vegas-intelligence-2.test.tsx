import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,it,expect,vi,afterEach} from "vitest";
import {render,screen,fireEvent,cleanup,within} from "@testing-library/react";
import {readFileSync} from "node:fs";
import {VegasPlayer,VegasLive} from "./vegas-live";
import {ev,quote,history} from "./vegas-test-fixtures";
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
const theme={bgCard:"#fff",bgInput:"#eee",border:"#ccc",text:"#000",textSub:"#555"};
const Avatar=({name}:{name:string})=><img alt={name} src="/test-headshot.png"/>;
describe("Vegas headshots and automated collection",()=>{
 it("renders the exact player through the existing Avatar integration",()=>{
  const Avatar=({name}:{name:string})=><img alt={name} src="/test-headshot.png"/>;
  const html=renderToStaticMarkup(<VegasPlayer name="Player A" Avatar={Avatar}/>);
  expect(html).toContain('alt="Player A"');expect(html).toContain('Player A</span>');
  expect(renderToStaticMarkup(<VegasPlayer name="Unknown Player"/>)).not.toContain("<img");
 });
 it("connects both live and historical props to the shared Avatar",()=>{
  const root=readFileSync("afdp.tsx","utf8");
  const live=readFileSync("src/vegas-live.tsx","utf8");
  expect(root).toContain("mode:vegasSubTab,token:user?.token,edgeUrl:EDGE_URL,theme:T,Avatar:Avatar");
  expect(live).toContain("name={q.player} Avatar={Avatar}");
  expect(live).toContain("name={p.player_name} Avatar={Avatar}");
 });
 it("keeps collection restricted to a verified scheduler secret and immutable archives",()=>{
  const edge=readFileSync("supabase/functions/afdp-vegas/index.ts","utf8");
  const sql=readFileSync("supabase/migrations/20261230140000_afdp_vegas_history_collection.sql","utf8");
  expect(edge).toContain('if(!data||hash!==data.response.hash)return reply({error:"unauthorized"},401)');
  expect(edge).toContain('if(body.mode==="collect"){\n     if(!sync)return reply({error:"unauthorized"},403)');
  expect(edge).toContain("ignoreDuplicates:true");
  expect(edge).toContain("range(historyPage*20,historyPage*20+20)");
  expect(edge).toContain("invalid_history_page");
  expect(edge).toContain("selectExtraProps(advertised,event,");
  expect(edge).toContain("standard markets are retained");
  expect(sql).toContain('"mode":"collect"');
  expect(sql).toContain("vault.decrypted_secrets");
 });
});

describe("Vegas 2.0 UI integration",()=>{
 it("shows the provider's expanded market label, exact price and reusable headshot and filters the rows",async()=>{
  vi.stubGlobal("fetch",vi.fn(async(_url,init)=>{
   const body=JSON.parse(init.body);
   const response=body.mode==="events"?{mode:"events",events:ev}:{mode:"props",status:"available",coverage:{requested:["player_pass_yds","player_pass_longest_completion"]},quotes:[quote("event-a","Player A"),{...quote("event-a","Player B","player_pass_longest_completion"),point:36.5,price:125}]};
   return {ok:true,json:async()=>response};
  }));
  render(<VegasLive mode="props" token="test-auth" edgeUrl="https://example.test" theme={theme} Avatar={Avatar}/>);
  const player=await screen.findByText("Player B · Over");
  const row=player.closest("tr")!;
  expect(within(row).getByRole("img",{name:"Player B"})).toBeTruthy();
  expect(within(row).getByText("Longest completion")).toBeTruthy();
  expect(within(row).getByText("36.5")).toBeTruthy();
  expect(within(row).getByText("+125")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Market"),{target:{value:"player_pass_longest_completion"}});
  expect(screen.queryByText("Player A · Over")).toBeNull();
  expect(screen.getByText("Player B · Over")).toBeTruthy();
 });
 it("loads older snapshot pages through an authenticated request and renders historical headshots",async()=>{
  const mock=vi.fn(async(url,init)=>{
   const body=JSON.parse(init.body);
   if(String(url).endsWith("fetch-grade-props"))return {ok:true,json:async()=>({props:[],results:[]})};
   const response=body.mode==="events"?{mode:"events",events:ev}:body.mode==="props"?{mode:"props",quotes:[quote("event-a","Player A")]}:body.historyPage===1?{...history,historyHasMore:false,snapshots:[history.snapshots[1]]}:{...history,historyHasMore:true,snapshots:[history.snapshots[0]]};
   return {ok:true,json:async()=>response};
  });
  vi.stubGlobal("fetch",mock);
  render(<VegasLive mode="props" token="test-auth" edgeUrl="https://example.test" theme={theme} Avatar={Avatar}/>);
  await screen.findByText("Player A · Over");
  fireEvent.click(screen.getByRole("button",{name:"Prior props"}));
  await screen.findByText("Archive Player A · Over");
  fireEvent.click(screen.getByRole("button",{name:"Older snapshots"}));
  const old=await screen.findByText("Archive Player B · Over");
  expect(within(old.closest("tr")!).getByRole("img",{name:"Archive Player B"})).toBeTruthy();
  expect(mock.mock.calls.some(([_url,init])=>JSON.parse(init.body).historyPage===1&&init.headers.Authorization==="Bearer test-auth")).toBe(true);
 });
});
