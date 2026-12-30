import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {describe,it,expect,vi} from "vitest";
import {collectPlayerUpdates,dailyReportFresh,retainPlayerSnapshot,playerDirectory,normalizeTrends} from "../supabase/functions/afdp-news/player-updates";
import {DailyPlayerUpdates} from "./news-desk";
import {providerLeaseId} from "../supabase/functions/afdp-vegas/markets";
const now=Date.parse("2026-12-30T15:00:00Z");
const directory={"1":{active:true,full_name:"Test Player",position:"WR",team:"DET",injury_status:"Questionable",injury_body_part:"Ankle"},"2":{active:true,full_name:"Second Player",position:"QB",team:"DET"}};
const fetcher=(failDrops=false)=>vi.fn(async(url:any)=>new Response(JSON.stringify(String(url).includes("/drop")?[]:String(url).includes("/add")?[{player_id:"1",count:50}]:directory),{status:failDrops&&String(url).includes("/drop")?503:200}));
describe("daily player intelligence",()=>{
 it("collects documented Sleeper directory and 24-hour adds/drops without inventing headlines",async()=>{
  const request=fetcher(),report=await collectPlayerUpdates(request as any,now);
  expect(request).toHaveBeenCalledTimes(3);expect(report.status).toBe("available");
  expect(report.snapshot).toMatchObject({source:"Sleeper",retrievedAt:"2026-12-30T15:00:00.000Z",injuries:[{id:"1",status:"Questionable",bodyPart:"Ankle"}],adds:[{id:"1",count:50}],drops:[]});
  expect(dailyReportFresh(report,now+3600000)).toBe(true);
  expect(dailyReportFresh(report,Date.parse("2026-12-31T00:00:00Z"))).toBe(false);
 });
 it("distinguishes a missing trend feed from an empty feed and retries partial reports",async()=>{
  const result=await collectPlayerUpdates(fetcher(true) as any,now);
  expect(result.status).toBe("partial");expect(result.snapshot?.drops).toBeNull();
  expect(dailyReportFresh(result,now+2*3600000)).toBe(false);
 });
 it("rejects malformed profiles and trend records",()=>{
  expect(()=>playerDirectory({bogus:{}})).toThrow();
  const {players}=playerDirectory(directory);
  expect(()=>normalizeTrends([{player_id:"1",count:-3}],players)).toThrow();
  expect(normalizeTrends([{player_id:"1",count:5},{player_id:"1",count:8}],players)).toHaveLength(1);
 });
 it("retains the previous snapshot with explicit staleness after an outage",async()=>{
  const old=await collectPlayerUpdates(fetcher() as any,now);
  const retained=retainPlayerSnapshot({status:"unavailable",checkedAt:new Date(now+86400000).toISOString()},old);
  expect(retained.stale).toBe(true);expect(retained.snapshot?.retrievedAt).toBe(old.checkedAt);
  const html=renderToStaticMarkup(<DailyPlayerUpdates report={retained} playerName="Test Player"/>);
  expect(html).toContain("last successful snapshot; not verified current");expect(html).toContain("Questionable");
  expect(html).not.toContain("Second Player");
 });
 it("keeps scheduler and subscription probes inaccessible to public callers",()=>{
  const edge=readFileSync("supabase/functions/afdp-news/index.ts","utf8"),sql=readFileSync("supabase/ops/afdp-news-daily-collection.sql","utf8");
  expect(edge).toContain('data.response.hash!==hash');
  expect(edge).toContain('if(body.mode==="collect"||body.mode==="probe")return reply({error:"unauthorized"},403)');
  expect(edge).toContain('newsDisplayRights:"unverified"');
  expect(edge).toContain('Deno.env.get("SPORTSDATAIO_NEWS_ENABLED")!=="true"');
  expect(sql).toContain("vault.decrypted_secrets");expect(sql).toContain("'15 13 * * *'");
  expect(sql).toContain("extensions.gen_random_bytes(32)");
 });
});
describe("Vegas private lease namespace",()=>{
 it("uses the production RPC's accepted prefix for all added provider requests",()=>{
  for(const [k,key] of [["sdio_futures","2026_G1100"],["sdio_history_request","2026_16"],["history_request","2026-12-28T12:00:00.000Z"]] as const)expect(providerLeaseId(k,key)).toBe("afdp_vegas_market_"+k+"_"+key);
  const edge=readFileSync("supabase/functions/afdp-vegas/index.ts","utf8");
  expect(edge).toContain('providerLeaseId("sdio_futures",season+"_"+group)');
  expect(edge).toContain('providerLeaseId("sdio_history_request",season+"_"+week)');
  expect(edge).toContain('providerLeaseId("history_request",requested)');
  expect(edge).toContain('result.coverage?.secondary?.status==="refreshing"');
 });
});
