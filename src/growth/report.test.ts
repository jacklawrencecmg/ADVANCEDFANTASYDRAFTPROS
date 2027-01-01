// @vitest-environment node
import {it,expect} from 'vitest'
import {tradeReport,leagueReport,content,reportLink,openReport,project,summary} from './report'
import {sizes} from './graphic'
const asset={name:"Sample Player",team:'NYJ',pos:'WR',tradeVal:500,token:'private',email:'hidden',ownerId:'secret'}
const pick={name:'2027 1st Early',pos:'PICK',est:7500}
const format='Dynasty · 12 teams · Superflex · 1 PPR'
const report=tradeReport([asset],[pick],10,0,100,format)!
it('projects the approved fields, applies the existing FAAB and verdict formulas and includes all assets',()=>{
  expect(JSON.stringify(report)).not.toMatch(/private|hidden|secret/)
  expect(content(report).title).toBe('Team B Overpays')
  expect(summary(report)).toContain('Gap 6,800')
  expect(summary(report)).toContain('2027 1st Early')
  expect(sizes).toEqual({Social:[1200,630],Square:[1080,1080],Story:[1080,1920]})
})
it('rejects unavailable, malformed, zero-sided and non-finite trades',()=>{
  for(const other of [[],[{...asset,tradeVal:NaN}],[{...asset,valuationStatus:'unavailable'}],[{...asset,name:'<script>'}]]){
    expect(tradeReport(other,[pick],0,0,100,format)).toBeNull()
  }
  expect(()=>project({...report,format:'private league'})).toThrow()
})
it('round trips random, fragment-only bearer links and rejects corrupted or oversized links',async()=>{
  const origin='https://fantasydraftpros.com'
  const link=new URL(await reportLink(report,origin))
  expect(link.href).not.toBe(await reportLink(report,origin))
  expect(link.href.split('#')[0]).toBe(origin+'/reports/')
  expect(await openReport(link.hash)).toEqual(report)
  await expect(openReport(link.hash.slice(0,-9)+'xxxxxxxxx')).rejects.toThrow()
  await expect(openReport('#'+'a'.repeat(30000))).rejects.toThrow()
})
const teams=[2,1].map(rosterId=>({rosterId,totalVal:500,unvaluedCount:0,owner:'hidden',name:'private',players:[asset]}))
it('restricts Sleeper exports to paid users with fresh, distinct and covered rosters',()=>{
  const now=new Date().toISOString()
  expect(leagueReport(teams,now,format,false)).toBeNull()
  expect(leagueReport(teams,'2020-01-01T00:00:00.000Z',format,true)).toBeNull()
  expect(leagueReport([...teams,teams[0]],now,format,true)).toBeNull()
  expect(leagueReport([{...teams[0],unvaluedCount:1},teams[1]],now,format,true)).toBeNull()
  const result=leagueReport(teams,now,format,true)!
  expect(JSON.stringify(result)).not.toMatch(/private|hidden|rosterId|Sample/)
  expect(content(result).groups.flat().every(line=>line.startsWith('#1'))).toBe(true)
})
