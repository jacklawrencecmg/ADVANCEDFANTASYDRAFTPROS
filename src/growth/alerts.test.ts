import {expect,it} from 'vitest'
import {collectAlerts,emptyAlerts,readAlerts} from './alerts'
import type {Snapshot} from './market'
const current:Snapshot={
  at:'2026-12-29T00:00:00.000Z',day:'2026-12-29',source:'verified source',context:'Dynasty',model:'test model',season:'2026',
  points:[{id:'1',value:900,name:'Player A',pos:'RB',status:'projection estimate'}]
}
const previous:Snapshot={...current,at:'2026-12-22T00:00:00.000Z',day:'2026-12-22',points:current.points.map(p=>({...p,value:500}))}
it('requires opt in, a matching model date and a player on the watchlist',()=>{
  const off=emptyAlerts()
  const enabled={...off,preferences:{...off.preferences,enabled:true}}
  expect(collectAlerts(off,current,[previous],['Player A'])).toBe(off)
  expect(collectAlerts(enabled,current,[previous],[])).toBe(enabled)
  expect(collectAlerts(enabled,current,[{...previous,source:'other'}],['Player A'])).toBe(enabled)
  expect(collectAlerts(enabled,current,[previous],['Player A']).history[0]).toMatchObject({delta:400,slug:'player-a',date:current.at})
})
it('does not duplicate alert history and isolates stored preferences by key',()=>{
  const state=emptyAlerts()
  state.preferences.enabled=true
  const first=collectAlerts(state,current,[previous],['Player A'])
  expect(collectAlerts(first,current,[previous],['Player A'])).toBe(first)
  localStorage.setItem('account1',JSON.stringify(first))
  expect(readAlerts(localStorage,'account1')).toEqual(first)
  expect(readAlerts(localStorage,'account2')).toEqual(emptyAlerts())
})
