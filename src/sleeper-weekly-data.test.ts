import {describe,it,expect,vi} from 'vitest'
import {fetchSleeperWeeklyData,fetchSleeperSeasonData,sleeperScoringBase,verifySleeperWeeklyActuals,proveUpcomingWeek} from './sleeper-weekly-data'
const state={season:'2026',display_week:17,season_type:'regular'}
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}})
describe('authorized Sleeper weekly data',()=>{
  it('uses live season and week and retains actual zero projections without synthesizing missing formats',async()=>{
    const request=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json({a:{pts_ppr:0,pts_std:12},b:{pts_ppr:8.25},bad:{pts_ppr:'2'},unknown:{}}))
    const result=await fetchSleeperWeeklyData('https://licensed.example/v1','projections',request as typeof fetch)
    expect(request.mock.calls[1][0]).toBe('https://licensed.example/v1/projections/nfl/2026/17?season_type=regular')
    expect(result.map).toEqual({a:{ppr:0,std:12},b:{ppr:8.25}})
    expect(result.week).toBe(17)
  })
  it('rejects missing, empty, and invalid payloads rather than publishing fabricated current values',async()=>{
    for(const payload of [{},[],{bad:{pts_ppr:'3'}},null]){
      const request=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json(payload))
      await expect(fetchSleeperWeeklyData('https://licensed.example/v1','projections',request as typeof fetch)).rejects.toThrow()
    }
  })
  it('does not guess a week or season from missing provider state',async()=>{
    const request=vi.fn().mockResolvedValueOnce(json({season:'2026',season_type:'regular'}))
    await expect(fetchSleeperWeeklyData('https://licensed.example/v1','stats',request as typeof fetch)).rejects.toThrow('current regular-season')
    expect(request).toHaveBeenCalledTimes(1)
  })
  it('preserves real negative and zero fantasy scores for weekly stats',async()=>{
    const request=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json({a:{pts_ppr:-2},b:{pts_ppr:0}}))
    const result=await fetchSleeperWeeklyData('https://licensed.example/v1','stats',request as typeof fetch)
    expect(result.map).toEqual({a:{ppr:-2},b:{ppr:0}})
  })
})

const nested=(id:string,kind:'stat'|'proj',week:number|null,points:Record<string,unknown>,year='2026')=>({player_id:id,category:kind,season:year,season_type:'regular',week,stats:points})
describe('live Sleeper scoring endpoint contract',()=>{
  it('uses the same authorized host outside /v1, calendar week for projections and display week for actuals',async()=>{
    const actualState={...state,week:18}
    const p=vi.fn().mockResolvedValueOnce(json(actualState)).mockResolvedValueOnce(json([nested('123','proj',18,{pts_ppr:11,pts_std:7,pts_half_ppr:9})]))
    const d=await fetchSleeperWeeklyData('https://api.sleeper.app/v1','projections',p as typeof fetch)
    expect(p.mock.calls[1][0]).toBe('https://api.sleeper.app/projections/nfl/2026/18?season_type=regular')
    expect(d.map).toEqual({'123':{ppr:11,half:9,std:7}})
    const a=vi.fn().mockResolvedValueOnce(json(actualState)).mockResolvedValueOnce(json([nested('123','stat',17,{pts_ppr:-2,pts_std:-3,pts_half_ppr:-2.5,rush_yd:5})]))
    const stats=await fetchSleeperWeeklyData('https://api.sleeper.app/v1','stats',a as typeof fetch)
    expect(a.mock.calls[1][0]).toBe('https://api.sleeper.app/stats/nfl/2026/17?season_type=regular')
    expect(stats.map['123'].ppr).toBe(-2)
    expect(stats.data['123'].rush_yd).toBe(5)
  })
  it('rejects mismatched season, week, type and ADP-only rows without manufacturing scores',async()=>{
    const p=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json([
      nested('wrong-year','proj',17,{pts_ppr:99},'2025'),nested('wrong-week','proj',16,{pts_ppr:99}),
      nested('wrong-kind','stat',17,{pts_ppr:99}),nested('adp-only','proj',17,{adp_ppr:12}),nested('negative','proj',17,{pts_ppr:-1}),
      nested('real','proj',17,{pts_ppr:0})
    ]))
    const d=await fetchSleeperWeeklyData('https://api.sleeper.app/v1','projections',p as typeof fetch)
    expect(d.map).toEqual({real:{ppr:0}})
  })
  it('fails ambiguous duplicate scored players',async()=>{
    const request=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json([nested('123','proj',17,{pts_ppr:12}),nested('123','proj',17,{pts_ppr:13})]))
    await expect(fetchSleeperWeeklyData('https://api.sleeper.app/v1','projections',request as typeof fetch)).rejects.toThrow('Duplicate')
  })
  it('fetches regular season totals separately and excludes individual weeks',async()=>{
    const p=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json([nested('123','stat',null,{pts_ppr:200,gp:12}),nested('456','stat',17,{pts_ppr:20})]))
    const d=await fetchSleeperSeasonData('https://api.sleeper.app/v1','stats',p as typeof fetch)
    expect(p.mock.calls[1][0]).toBe('https://api.sleeper.app/stats/nfl/2026?season_type=regular')
    expect(d.map).toEqual({'123':{ppr:200}})
    expect(d.data['123'].gp).toBe(12)
  })
  it('does not rewrite custom authorized proxy routes',()=>{
    expect(sleeperScoringBase('https://licensed.example/v1')).toBe('https://licensed.example/v1')
  })
})

describe("schedule-aware live actual-stat gate",()=>{
 const now=Date.parse("2026-12-30T15:00:00Z");
 // Synthetic complete 32-team/272-game schedule, with one split bye round.
 // No mock rows are used in live CI.
 function schedule(){
  const teams=Array.from({length:32},(_,i)=>String.fromCharCode(65+Math.floor(i/26),65+i%26));
  const games:any[]=[];
  for(let round=0;round<17;round++){
    for(let i=0;i<16;i++){
      const week=round===0?(i<8?1:2):round+2;
      const date=new Date(Date.parse("2026-09-10T20:00:00Z")+(week-1)*604800000).toISOString();
      games.push({game_id:round+"-"+i,week,home:teams[i],away:teams[31-i],date,status:week<17?"final":"scheduled"});
    }
    teams.splice(1,0,teams.pop()!);
  }
  return games;
 }
 it("allows an empty future week only with complete schedule evidence and verified previous-week scores",async()=>{
  const request=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json([])).mockResolvedValueOnce(json(schedule())).mockResolvedValueOnce(json([nested("123","stat",16,{pts_ppr:3})]));
  expect(await verifySleeperWeeklyActuals("https://api.sleeper.app/v1",request as typeof fetch,now)).toMatchObject({week:17,rows:0,status:"upcoming-week-not-started",verifiedActualWeek:16,verifiedActualRows:1,scheduledGames:16,completedPriorGames:16});
  expect(request.mock.calls[3][0]).toContain("/stats/nfl/2026/16?");
 });
 it("uses actual current-week records normally with no fallback",async()=>{
  const request=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json([nested("123","stat",17,{pts_ppr:0})]));
  expect(await verifySleeperWeeklyActuals("https://api.sleeper.app/v1",request as typeof fetch,now)).toMatchObject({week:17,rows:1,status:"current-actuals-verified"});
  expect(request).toHaveBeenCalledTimes(2);
 });
 it("fails on incomplete schedules, started games, unfinished prior games and duplicate games",()=>{
  expect(()=>proveUpcomingWeek(schedule().slice(1),17,now)).toThrow();
  for(const change of ["started","prior unfinished","duplicate","past kickoff"]){
   const data=schedule();
   if(change==="started")data.find(g=>g.week===17).status="in_progress";
   if(change==="prior unfinished")data.find(g=>g.week===16).status="scheduled";
   if(change==="duplicate")data[1].game_id=data[0].game_id;
   if(change==="past kickoff")data.find(g=>g.week===17).date="2026-12-29T20:00:00Z";
   expect(()=>proveUpcomingWeek(data,17,now)).toThrow();
  }
 });
 it("still rejects malformed current stats and empty or wrong-week previous actual stats",async()=>{
  for(const payload of [[],[nested("123","stat",17,{pts_ppr:10})]]){
   const request=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json([])).mockResolvedValueOnce(json(schedule())).mockResolvedValueOnce(json(payload));
   await expect(verifySleeperWeeklyActuals("https://api.sleeper.app/v1",request as typeof fetch,now)).rejects.toThrow("No verified stats");
  }
  const request=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json([{player_id:"123",stats:{pts_ppr:10}}]));
  await expect(verifySleeperWeeklyActuals("https://api.sleeper.app/v1",request as typeof fetch,now)).rejects.toThrow("No verified stats");
  expect(request).toHaveBeenCalledTimes(2);
 });
 it("treats date-only fixtures as future Eastern calendar dates across UTC rollover without assuming kickoff",async()=>{
  const fixtures=schedule();
  for(const game of fixtures){
   if(game.week===17){game.date="2026-12-31";game.status="pre_game";}
   if(game.week===16){game.date="2026-12-28";game.status="complete";}
  }
  const beforeEasternMidnight=Date.parse("2026-12-31T04:59:59Z");
  const request=vi.fn().mockResolvedValueOnce(json(state)).mockResolvedValueOnce(json([])).mockResolvedValueOnce(json(fixtures)).mockResolvedValueOnce(json([nested("123","stat",16,{pts_ppr:0})]));
  expect(await verifySleeperWeeklyActuals("https://api.sleeper.app/v1",request as typeof fetch,beforeEasternMidnight)).toMatchObject({week:17,rows:0,status:"upcoming-week-not-started",verifiedActualWeek:16,verifiedActualRows:1,earliestProviderDate:"2026-12-31"});
  expect(()=>proveUpcomingWeek(fixtures,17,Date.parse("2026-12-31T05:00:00Z"))).toThrow("not proven unstarted");
  expect(()=>proveUpcomingWeek(fixtures,17,Date.parse("2027-01-01T12:00:00Z"))).toThrow("not proven unstarted");
  fixtures.find(g=>g.week===17).status="in_progress";
  expect(()=>proveUpcomingWeek(fixtures,17,beforeEasternMidnight)).toThrow("not proven unstarted");
 });
 it("never treats an explicit elapsed instant or an ambiguous timestamp as a future calendar date",()=>{
  const fixtures=schedule();
  const game=fixtures.find(g=>g.week===17);
  game.date="2026-12-31T03:00:00Z";
  expect(()=>proveUpcomingWeek(fixtures,17,Date.parse("2026-12-31T04:00:00Z"))).toThrow("not proven unstarted");
  game.date="2026-12-31T20:00:00";
  expect(()=>proveUpcomingWeek(fixtures,17,Date.parse("2026-12-30T15:00:00Z"))).toThrow("invalid NFL schedule game");
  game.date="2026-02-30";
  expect(()=>proveUpcomingWeek(fixtures,17,Date.parse("2026-12-30T15:00:00Z"))).toThrow("invalid NFL schedule game");
 });
 it("requires prior date-only fixtures to have completed before the Eastern calendar day",()=>{
  const fixtures=schedule();
  fixtures.find(g=>g.week===16).date="2026-12-30";
  expect(()=>proveUpcomingWeek(fixtures,17,Date.parse("2026-12-31T04:00:00Z"))).toThrow("prior week completion not proven");
 });

});
