import React from 'react'
import {expect,it,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {leagueMetrics} from '../league-import'
import {LeagueReview,teamOutlook} from './League'
const teams=[1,2,3].map(n=>({rosterId:n,name:'Roster '+n,ownerId:'private-'+n,players:[
  {name:'Q'+n,pos:'QB',tradeVal:100*n,age:24},{name:'W'+n,pos:'WR',tradeVal:10*(4-n),age:29}]}))
const metrics=leagueMetrics(teams,['QB','WR','BN'])
it('matches only reciprocal roster needs and suppresses unsupported tiers',()=>{
  expect(teamOutlook(metrics,0)).toMatchObject({tier:'Contender profile',weak:'WR',strength:'QB',partner:'Roster 1'})
  expect(teamOutlook(metrics,2)?.tier).toBe('Rebuild candidate')
  expect(teamOutlook(leagueMetrics(teams,null),0)?.tier).toBe('Lineup unavailable')
  expect(teamOutlook(leagueMetrics([...teams,{players:[{unvalued:true}]}],['QB']),0)).toBeNull()
})
it('keeps team selectors private to paid access and swaps both sides without duplicates',()=>{
  const props={metrics,date:new Date().toISOString(),format:'Dynasty · PPR',track:vi.fn()}
  const {rerender,container}=render(<LeagueReview {...props} paid={false}/>)
  expect(container.innerHTML).toBe('')
  rerender(<LeagueReview {...props} paid/>)
  fireEvent.change(screen.getByLabelText('Roster 1'),{target:{value:'1'}})
  expect(screen.getByLabelText('Roster 2')).toHaveValue('0')
  expect(screen.getByText('Share numbered rankings')).toBeTruthy()
  expect(container.innerHTML).not.toContain('private-')
})
