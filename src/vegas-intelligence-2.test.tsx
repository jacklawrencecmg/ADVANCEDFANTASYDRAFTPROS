import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {VegasPlayer} from "./vegas-live";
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
