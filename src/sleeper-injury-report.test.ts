import {describe,it,expect,vi} from 'vitest'
import {fetchSleeperInjuries,parseSleeperInjuries} from './sleeper-injury-report'
describe('authorized player injury report',()=>{
  it('uses actual provider fields, normalizes positions and excludes unsupported or inactive entries',()=>{
    const rows=parseSleeperInjuries({
      b:{active:true,team:'DET',position:'DE',full_name:'Beta Player',injury_status:'Questionable'},
      a:{active:true,team:'KC',position:'WR',full_name:'Alpha Player',injury_status:'Out',injury_body_part:'Knee',injury_start_date:'2026-12-27'},
      c:{active:true,team:'BUF',position:'QB',full_name:'No Injury'},
      d:{active:false,team:'BUF',position:'QB',full_name:'Former Player',injury_status:'Out'}
    })
    expect(rows).toEqual([
      {id:'a',name:'Alpha Player',pos:'WR',team:'KC',status:'Out',bodyPart:'Knee',injuryDate:'2026-12-27'},
      {id:'b',name:'Beta Player',pos:'DL',team:'DET',status:'Questionable'}
    ])
  })
  it('rejects empty/outage data rather than claiming a healthy league',async()=>{
    expect(()=>parseSleeperInjuries({})).toThrow('directory unavailable')
    const request=vi.fn().mockResolvedValue(new Response('unavailable',{status:503}))
    await expect(fetchSleeperInjuries('https://licensed.example/v1',request as typeof fetch)).rejects.toThrow('503')
  })
})
