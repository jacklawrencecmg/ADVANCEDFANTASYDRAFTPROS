import {describe,it,expect,vi} from 'vitest'
import {fetchSleeperWeeklyData} from './sleeper-weekly-data'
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
