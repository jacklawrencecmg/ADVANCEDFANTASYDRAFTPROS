import {expect,it} from 'vitest'
import {acquisition, funnel, publicPath, sourceOf} from './events'
it('rotates inactive sessions and retains only bounded public attribution',()=>{
  const landing = acquisition(localStorage,'/players/a/','https://google.com/?q=secret','https://app.test',1)
  const next = acquisition(localStorage,'/private/bob','https://app.test/','https://app.test',5)
  expect(next).toMatchObject({session:landing.session,source:'organic',landing:'/players/a/',path:'other'})
  expect(JSON.stringify(next)).not.toMatch(/bob|secret/)
  expect(acquisition(localStorage,'/reports/','','',1800005).session).not.toBe(next.session)
  expect(publicPath('/reports/token/')).toBe('other')
  expect(sourceOf('https://reddit.com.evil.test','')).toBe('referral')
})
it('deduplicates replays, ignores anonymous and spoofed payment events, and counts returning browsers',()=>{
  const event = (session:string,eventId:string,event_type='page_view')=>({visitor_id:'v',event_type,event_data:{session,eventId,landing:'/',source:'social'}})
  const result=funnel([event('a','1'),event('a','2'),event('b','3'),{...event('c','4'),visitor_id:'anonymous'},
    event('a','5','growth_signup_session'),event('a','5','growth_signup_session'),event('a','6','paid')])
  expect(result).toEqual({sessions:2,visitors:1,returning:1,signups:1,sources:[['social',2]],pages:[['/',2]],features:[['growth_signup_session',1]]})
})
