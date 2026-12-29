import {describe,it,expect,vi} from 'vitest'
import {fetchSleeperWeeklyData,fetchSleeperSeasonData,sleeperScoringBase} from './sleeper-weekly-data'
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
