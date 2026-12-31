import { describe, expect, it } from 'vitest'
import { generateSeoData, getComparablePlayers } from './seo-data'
import { rankIndependentValues, MODEL_ID } from './afdp-value-intelligence'
import { generateSuperfexRankingPageHtml, generateTePremiumRankingPageHtml, generateIdpOverallRankingPageHtml } from './seo-format-rankings'

const context = { dynasty: true, superflex: false, ppr: 1, tePremium: 0, teams: 12, idp: true }
const player = (name: string, pos: string, std: number, ppr: number) => ({
  name, pos, age: 25, team: 'DET', ktcVal: 100,
  proj: { Standard: std, Half: (std + ppr) / 2, PPR: ppr },
})
const players = [
  player('Test QB', 'QB', 310, 310), player('Test WR', 'WR', 170, 280),
  player('Test TE', 'TE', 150, 245), player('Test DL', 'DL', 97, 97),
  player('Test DB', 'DB', 90, 90), player('Second QB', 'QB', 290, 290),
  { name: 'Unvalued QB', pos: 'QB', age: 25, team: 'DET', ktcVal: 9999 },
]
const shape = (p: {name:string;tradeVal:number;rank:number;posRank:number}) => [p.name,p.tradeVal,p.rank,p.posRank]

describe('canonical AFDP SEO valuation', () => {
  it('matches the independent application estimate and ranks', () => {
    expect(generateSeoData(players).allPlayers.map(shape)).toEqual(rankIndependentValues(players,context).map(shape))
    expect(generateSeoData(players).allPlayers.every(p=>p.valuationModel===MODEL_ID)).toBe(true)
  })
  it('moves with a stored KTC anchor and does not invent a value without a projection', () => {
    const changed = players.map((p,i)=>({...p,ktcVal: i % 2 ? 9000 : 1200}))
    const base = generateSeoData(players).allPlayers
    const next = generateSeoData(changed).allPlayers
    expect(next.map(shape)).not.toEqual(base.map(shape))
    const qb = next.find(p=>p.name==='Test QB')!
    expect(qb.tradeVal).not.toBe(1200)
    expect(next.find(p=>p.name==='Unvalued QB')!.valuationStatus).toBe('unavailable')
  })
  it('retains unavailable player records without treating them as ranked comparisons', () => {
    const d = generateSeoData(players)
    const missing = d.allPlayers.find(p=>p.name==='Unvalued QB')!
    expect(missing.valuationStatus).toBe('unavailable')
    expect(d.topOverall).not.toContain(missing)
    expect(d.topQB).not.toContain(missing)
    expect(getComparablePlayers(missing,d.allPlayers)).toEqual([])
    expect(getComparablePlayers(d.topQB[0],d.allPlayers).map(p=>p.name)).toEqual(['Second QB'])
  })
  it('computes independent format-specific values rather than reusing standard data', () => {
    const d=generateSeoData(players)
    expect(d.superflex.topOverall.map(shape)).toEqual(rankIndependentValues(players,{...context,superflex:true}).filter(p=>p.valuationStatus!=='unavailable').map(shape))
    expect(d.tePremium.topOverall.map(shape)).toEqual(rankIndependentValues(players,{...context,tePremium:.5}).filter(p=>p.valuationStatus!=='unavailable').map(shape))
    expect(d.superflex.topQB[0].tradeVal).toBeGreaterThan(d.topQB[0].tradeVal)
    expect(d.tePremium.topTE[0].tradeVal).toBeGreaterThan(d.topTE[0].tradeVal)
  })
  it('renders the distinct format-specific values and defender-only rankings', () => {
    const d=generateSeoData(players)
    const sf=generateSuperfexRankingPageHtml(d.superflex.topOverall,'','','')
    const te=generateTePremiumRankingPageHtml(d.tePremium.topOverall,'','','')
    const idp=generateIdpOverallRankingPageHtml(d.allPlayers.filter(p=>['DL','LB','DB'].includes(p.pos)&&p.valuationStatus!=='unavailable'),'','','')
    expect(sf).toContain(d.superflex.topQB[0].tradeVal.toLocaleString())
    expect(te).toContain(d.tePremium.topTE[0].tradeVal.toLocaleString())
    expect(idp).toContain('Test DL')
    expect(idp).toContain('Test DB')
    expect(idp).not.toContain('Test QB')
  })
})
