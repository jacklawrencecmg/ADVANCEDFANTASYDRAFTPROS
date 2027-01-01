import {expect,it} from 'vitest'
import {rosterAdvice} from './advice'
import {leagueMetrics} from '../league-import'
const at='2026-12-26T09:00:00.000Z'
const now=Date.parse(at)
const player={name:'Test QB',tradeVal:3000,pos:'QB'}
const teams=[{ownerId:'own',players:[player]},{ownerId:'other',players:[{...player,tradeVal:6000},{...player,pos:'WR'}]}]
it('uses only the authorized team and rejects stale or unsupported inputs',()=>{
  const metrics=leagueMetrics(teams,['QB','BN'])
  expect(rosterAdvice(metrics,'own','lineup',at,now).message).toContain('3,000')
  expect(rosterAdvice(metrics,'own','trade',at,now).position).toBe('QB')
  expect(rosterAdvice(metrics,null,'lineup',at,now).message).toMatch(/Select your team/)
  expect(rosterAdvice(metrics,'own','lineup',at,now+86400001).message).toMatch(/Refresh/)
  expect(rosterAdvice(leagueMetrics(teams,null),'own','lineup',at,now).message).toMatch(/starting slots/)
})
