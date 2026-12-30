import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,it,expect} from "vitest";
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {uiGlyph,uiLabel} from "./pro-icons";
import {injectCoreWebVitals} from "./seo-core-web-vitals-injection";
import {normalizeNews} from "../supabase/functions/afdp-news/news";
describe("AFDP professional UI",()=>{
 it("renders vector icons and retains accessible labels",()=>{
  expect(renderToStaticMarkup(uiGlyph("afdp-icon:news"))).toContain('aria-hidden="true"');
  expect(renderToStaticMarkup(uiLabel("news","Fantasy News"))).toContain("Fantasy News");
  expect(uiGlyph("ordinary text")).toBe("ordinary text");
 });
 it("does not put performance diagnostics into indexed HTML",()=>{
  const dir=mkdtempSync(join(tmpdir(),"afdp-seo-"));
  try{for(let i=0;i<31;i++){const page=join(dir,String(i));mkdirSync(page);writeFileSync(join(page,"index.html"),"<html><body>Player page</body></html>")}
   expect(injectCoreWebVitals(dir)).toEqual({pagesProcessed:31,metricsAdded:0,recommendationsAdded:0});
   for(let i=0;i<31;i++)expect(readFileSync(join(dir,String(i),"index.html"),"utf8")).toBe("<html><body>Player page</body></html>");
  }finally{rmSync(dir,{recursive:true,force:true})}
 });
});
describe("verified news normalization",()=>{
 const now=Date.parse("2026-12-30T18:00:00Z");
 const row={NewsID:1,Title:"Player update",Source:"RotoBaller",Updated:"2026-12-30T11:00:00",Url:"https://example.com/story",Categories:"Injury, NFL",Content:"not licensed for display"};
 it("preserves attribution, converts Eastern timestamps, and omits copied body",()=>{
  const [item]=normalizeNews([row],now);
  expect(item).toEqual({id:"1",title:"Player update",source:"RotoBaller",updatedAt:"2026-12-30T16:00:00.000Z",url:"https://example.com/story",categories:["Injury","NFL"]});
 });
 it("rejects stale, future, missing source, invalid URL and ambiguous timestamps",()=>{
  expect(normalizeNews([{...row,Updated:"2026-12-01T11:00:00"},{...row,Updated:"2026-12-31T11:00:00"},{...row,Source:""},{...row,Url:"javascript:alert(1)"},{...row,Url:"https://user:password@example.com"},{...row,Updated:"invalid"}],now)).toEqual([]);
 });
 it("deduplicates and sorts recent headlines",()=>{
  expect(normalizeNews([row,{...row,Title:"New update",Updated:"2026-12-30T12:00:00"},{...row,NewsID:2}],now).map(x=>x.title)).toEqual(["New update","Player update"]);
  expect(()=>normalizeNews({},now)).toThrow();
 });
});
